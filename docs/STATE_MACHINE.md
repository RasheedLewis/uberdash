Below is the **canonical state machine spec** for the Task Continuity Probe. This is the thing your agent should implement *exactly* (and reject PRs that deviate).

---

# Task Continuity Probe — State Machine v1

## State Set

These are the **only** allowed states:

* `IDLE` — no active task
* `ACTIVE` — task in progress, confidence is sufficient, **no UI required**
* `UNCERTAIN` — task in progress, confidence insufficient, **guidance UI required**
* `CONFIRM_REQUIRED` — system believes an irreversible transition is imminent/complete, **explicit user confirmation required**
* `CONFIRMED` — confirmation received, task completed (short-lived state)
* `INTERRUPTED` — app/session interruption occurred; must reconcile and resume

> Note: I split “confirmed” into `CONFIRM_REQUIRED` (needs user action) and `CONFIRMED` (completed) because it makes UI and reasoning cleaner.

---

## Inputs (Signals)

All inputs are represented as **events** (even continuous signals are discretized into “changed” events).

### External Signals

* `CONFIDENCE_UPDATE(value: number 0..1)`
* `MOTION_UPDATE(value: 'moving' | 'stopped')`
* `INTERRUPT(kind: 'soft' | 'hard')`
* `RESUME(kind: 'soft' | 'hard')`

### User Actions

* `START_TASK(taskId: string)`
* `CANCEL_TASK()`
* `USER_CONFIRM()`
* `USER_REJECT()` (rare; provides an explicit recovery path)
* `COMPLETE_ACK()` (optional: used to return to IDLE after showing completion)

---

## Derived Variables (Context)

Context is not a state; it’s **data** attached to state.

* `taskId: string | null`
* `confidence: number` (0..1)
* `motion: 'moving' | 'stopped'`
* `lastStableState: 'ACTIVE' | 'UNCERTAIN' | null`
* `lastEventId: string` (for idempotency)
* `interruption: { kind, at, snapshotId } | null`

---

## Thresholds (Constants)

Pick numbers now so behavior is deterministic:

* `CONF_LOW = 0.55`  → below this you are `UNCERTAIN`
* `CONF_HIGH = 0.70` → above this you can return to `ACTIVE`

This hysteresis prevents jitter.

Optional:

* `CONFIRM_GATE = 0.85` → only allow `CONFIRM_REQUIRED` when confidence is high (or user is stopped)

---

## State Invariants (Hard Rules)

These must always be true:

### `IDLE`

* `taskId === null`
* UI: none (except “Start task” control in prototype shell)

### `ACTIVE`

* `taskId !== null`
* UI: **none**
* Guidance hidden

### `UNCERTAIN`

* `taskId !== null`
* UI: **peripheral guidance overlay visible**

### `CONFIRM_REQUIRED`

* `taskId !== null`
* UI: **single explicit confirmation prompt**
* No other UI

### `CONFIRMED`

* `taskId !== null`
* UI: optional brief acknowledgement (can be silent)
* Must transition to `IDLE` quickly

### `INTERRUPTED`

* `taskId` may be null or not (depends on hard interrupt)
* UI: none OR minimal “Restoring…” in debug overlay only
* Must transition out on `RESUME`

---

## Transition Table (Canonical)

### From `IDLE`

* on `START_TASK(taskId)` → `ACTIVE`

  * actions: set `taskId`, initialize `confidence=1.0`, `motion='stopped'`, clear interruption

* on `CONFIDENCE_UPDATE` / `MOTION_UPDATE` → stay `IDLE` (ignored)

* on `INTERRUPT` → stay `IDLE` (no-op)

---

### From `ACTIVE`

* on `CONFIDENCE_UPDATE(c)`:

  * if `c < CONF_LOW` → `UNCERTAIN`

    * actions: set `lastStableState='ACTIVE'`
  * else stay `ACTIVE` (update confidence)

* on `INTERRUPT(kind)` → `INTERRUPTED`

  * actions: persist snapshot, set interruption metadata, set `lastStableState='ACTIVE'`

* on `CANCEL_TASK()` → `IDLE`

  * actions: clear task context

* on `MOTION_UPDATE` → stay `ACTIVE` (update motion)

* on (optional) `SYSTEM_DETECTS_ARRIVAL` → `CONFIRM_REQUIRED`

  * guard: `confidence >= CONFIRM_GATE` OR `motion == 'stopped'`
  * actions: record pending confirmation reason

---

### From `UNCERTAIN`

* on `CONFIDENCE_UPDATE(c)`:

  * if `c > CONF_HIGH` → `ACTIVE`

    * actions: set `lastStableState='UNCERTAIN'`
  * else stay `UNCERTAIN` (update confidence)

* on `INTERRUPT(kind)` → `INTERRUPTED`

  * actions: persist snapshot, set interruption metadata, set `lastStableState='UNCERTAIN'`

* on `CANCEL_TASK()` → `IDLE`

* on (optional) `SYSTEM_DETECTS_ARRIVAL` → `CONFIRM_REQUIRED`

  * guard: typically require user stopped OR confidence high enough
  * rationale: do not prompt confirm while uncertain unless forced

---

### From `CONFIRM_REQUIRED`

* on `USER_CONFIRM()` → `CONFIRMED`

  * actions: mark completed, record completion timestamp

* on `USER_REJECT()` → `UNCERTAIN`

  * actions: keep task active; show guidance; optionally lower confidence

* on `CONFIDENCE_UPDATE(c)`:

  * if `c < CONF_LOW` → `UNCERTAIN` (prompt dissolves)
  * else stay `CONFIRM_REQUIRED`

* on `INTERRUPT(kind)` → `INTERRUPTED`

  * actions: persist snapshot incl. “pending confirmation”

* on `CANCEL_TASK()` → `IDLE`

---

### From `CONFIRMED`

* on entry: (optional) start short timer or require explicit `COMPLETE_ACK()`
* on `COMPLETE_ACK()` → `IDLE`
* on (if no ack) `TIMER_ELAPSED(800ms)` → `IDLE`

---

### From `INTERRUPTED`

* on `RESUME(kind)`:

  * if recovered snapshot includes `taskId`:

    * if `confidence < CONF_LOW` → `UNCERTAIN`
    * else if pending confirmation → `CONFIRM_REQUIRED`
    * else → `ACTIVE`
  * else → `IDLE`
  * actions: clear interruption metadata, restore context, emit `RESTORED` debug log event

* on any other event → stay `INTERRUPTED` (queue or ignore)

---

## Idempotency + Determinism Rules

Your agent should implement these as guardrails:

1. **Single reducer**: `nextState = reduce(prevState, event)`
2. **No side effects in reducer** (effects emitted separately)
3. **All transitions idempotent**: repeated events (same `eventId`) do nothing
4. **Persistence**: persist `{state, context}` on every transition (or at least on interruption + state changes)

---

## Mermaid Diagram (Paste Into Docs / README)

```mermaid
stateDiagram-v2
  [*] --> IDLE

  IDLE --> ACTIVE: START_TASK

  ACTIVE --> UNCERTAIN: CONFIDENCE_UPDATE < CONF_LOW
  UNCERTAIN --> ACTIVE: CONFIDENCE_UPDATE > CONF_HIGH

  ACTIVE --> CONFIRM_REQUIRED: SYSTEM_DETECTS_ARRIVAL [conf>=CONFIRM_GATE || motion=stopped]
  UNCERTAIN --> CONFIRM_REQUIRED: SYSTEM_DETECTS_ARRIVAL [conf>=CONFIRM_GATE || motion=stopped]

  CONFIRM_REQUIRED --> CONFIRMED: USER_CONFIRM
  CONFIRM_REQUIRED --> UNCERTAIN: USER_REJECT
  CONFIRM_REQUIRED --> UNCERTAIN: CONFIDENCE_UPDATE < CONF_LOW

  CONFIRMED --> IDLE: COMPLETE_ACK / TIMER

  ACTIVE --> INTERRUPTED: INTERRUPT
  UNCERTAIN --> INTERRUPTED: INTERRUPT
  CONFIRM_REQUIRED --> INTERRUPTED: INTERRUPT
  INTERRUPTED --> ACTIVE: RESUME [restored && conf>=CONF_LOW && !pendingConfirm]
  INTERRUPTED --> UNCERTAIN: RESUME [restored && conf<CONF_LOW]
  INTERRUPTED --> CONFIRM_REQUIRED: RESUME [restored && pendingConfirm]
  INTERRUPTED --> IDLE: RESUME [!restored]

  ACTIVE --> IDLE: CANCEL_TASK
  UNCERTAIN --> IDLE: CANCEL_TASK
  CONFIRM_REQUIRED --> IDLE: CANCEL_TASK
```

---

## What This Enables (Directly Maps to Your Case Study)

* **Silence** (`ACTIVE`) → proves restraint
* **Guidance appears only on uncertainty** (`UNCERTAIN`) → proves conditional visibility
* **Explicit confirmation at irreversible transitions** (`CONFIRM_REQUIRED`) → proves trust/agency
* **Interrupt/resume** (`INTERRUPTED`) → proves real-world reliability

---
