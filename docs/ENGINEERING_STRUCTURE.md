Below is the **Engineering Structure v1** for the Task Continuity Probe: code organization, state/reducer pattern, effects, persistence, and instrumentation. This is designed to be **deterministic, demoable, and case-study friendly**.

---

# Task Continuity Probe — Engineering Structure v1 (Locked)

## Goals

* Deterministic state machine (`reduce(prev, event) -> next`)
* UI is a pure projection of state
* Effects are explicit, testable, and separate
* Persistence supports interruption + recovery
* Instrumentation is first-class (for evidence)

---

## Tech Choice (for this prototype)

* Next.js (App Router) + TypeScript (strict)
* No backend required
* Persistence via `localStorage` (web) or IndexedDB if needed (but default localStorage is fine)
* Optional: `zod` for runtime validation of persisted state/events (recommended)

This is a probe. Keep it simple and rigorous.

---

## Directory Structure (Canonical)

```
/src
  /app
    /probe
      page.tsx                    # Demo shell; no business logic
  /core
    machine/
      types.ts                    # State, Event, Context types
      constants.ts                # thresholds, enums
      reducer.ts                  # pure reducer
      guards.ts                   # guard helpers for transitions
      effects.ts                  # effect type + creators
      index.ts                    # exports
    persistence/
      schema.ts                   # (optional) zod schemas
      storage.ts                  # load/save snapshot
    instrumentation/
      log.ts                      # event/state log store
      selectors.ts                # derived view models
  /ui
    surfaces/
      Silence.tsx                 # renders nothing
      GuidanceOverlay.tsx         # UNCERTAIN only
      ConfirmPrompt.tsx           # CONFIRM_REQUIRED only
      DebugOverlay.tsx            # dev only
    layout/
      ProbeShell.tsx              # contains toggles/sliders
  /hooks
    useMachine.ts                 # machine runner (reducer + effects)
    usePersistence.ts             # wiring for load/save
    useHotkeys.ts                 # debug toggle
```

**Hard rule:** UI components never import persistence or reducer internals directly. They consume `viewModel` from selectors/hooks.

---

## Domain Types (Locked)

### `State` (discriminated union)

```ts
type MachineState =
  | { kind: 'IDLE'; ctx: Ctx }
  | { kind: 'ACTIVE'; ctx: Ctx }
  | { kind: 'UNCERTAIN'; ctx: Ctx }
  | { kind: 'CONFIRM_REQUIRED'; ctx: Ctx; pending: { reason: string } }
  | { kind: 'CONFIRMED'; ctx: Ctx; completedAt: number }
  | { kind: 'INTERRUPTED'; ctx: Ctx; interruption: { kind: 'soft' | 'hard'; at: number; snapshotId: string } };
```

### `Event` (discriminated union)

```ts
type Event =
  | { type: 'START_TASK'; taskId: string; eventId: string; at: number }
  | { type: 'CANCEL_TASK'; eventId: string; at: number }
  | { type: 'CONFIDENCE_UPDATE'; value: number; eventId: string; at: number }
  | { type: 'MOTION_UPDATE'; value: 'moving' | 'stopped'; eventId: string; at: number }
  | { type: 'SYSTEM_DETECTS_ARRIVAL'; eventId: string; at: number }
  | { type: 'USER_CONFIRM'; eventId: string; at: number }
  | { type: 'USER_REJECT'; eventId: string; at: number }
  | { type: 'INTERRUPT'; kind: 'soft' | 'hard'; eventId: string; at: number }
  | { type: 'RESUME'; kind: 'soft' | 'hard'; eventId: string; at: number }
  | { type: 'COMPLETE_ACK'; eventId: string; at: number };
```

### `Ctx` (context)

```ts
type Ctx = {
  taskId: string | null;
  confidence: number; // 0..1
  motion: 'moving' | 'stopped';
  lastStableState: 'ACTIVE' | 'UNCERTAIN' | null;
  pendingConfirm: boolean;
  lastEventId: string | null;
};
```

---

## Reducer + Effects Pattern (Mandatory)

### Reducer signature

```ts
type ReduceResult = { next: MachineState; effects: Effect[] };

function reduce(prev: MachineState, event: Event): ReduceResult;
```

### Rules

1. **Reducer is pure**: no IO, no timers, no random
2. **All side effects are emitted** as `effects[]`
3. **Idempotency**: if `event.eventId === ctx.lastEventId`, return `{ next: prev, effects: [] }`
4. **All transitions explicit** per the state table you locked

---

## Effect System (Locked)

Effects are how you keep the reducer pure.

```ts
type Effect =
  | { type: 'PERSIST_SNAPSHOT'; snapshot: Snapshot }
  | { type: 'LOG_TRANSITION'; entry: LogEntry }
  | { type: 'SCHEDULE_TIMER'; ms: number; timerId: string; event: Event } // for CONFIRMED -> IDLE
  | { type: 'CANCEL_TIMER'; timerId: string };
```

### Effect execution

Implemented in a single place (machine runner), not scattered across UI.

---

## Persistence (Locked)

### Snapshot shape

```ts
type Snapshot = {
  version: 1;
  state: MachineState;
  savedAt: number;
};
```

### When to persist

* On **every transition** (recommended)
* At minimum:

  * on entering `INTERRUPTED`
  * on leaving `INTERRUPTED`
  * on any state kind change

### Storage keys

* `task-continuity-probe:snapshot:v1`

### Recovery behavior

* On app load, call `loadSnapshot()`
* If present:

  * hydrate machine state
  * render from hydrated state immediately
* If invalid:

  * discard and start `IDLE`

Optional (recommended):

* use `zod` to validate snapshot schema at load.

---

## Machine Runner (Locked)

Implement a hook that owns the machine:

```ts
function useMachine() {
  const [state, dispatch] = useReducer(reducerWrapper, initialState);

  // reducerWrapper executes reduce(), then queues effects to effect runner
  // effect runner:
  // - persistence
  // - logging
  // - timers
  // - emits no domain decisions
}
```

### Dispatch rules

* All UI controls dispatch events
* UI never directly sets state
* All events must have `eventId` + `at`

Provide a helper:

```ts
dispatchEvent({ type: 'CONFIDENCE_UPDATE', value })
```

which auto-attaches `eventId` and `at`.

---

## Instrumentation (First-Class)

### LogEntry

```ts
type LogEntry = {
  at: number;
  prev: MachineState['kind'];
  next: MachineState['kind'];
  eventType: Event['type'];
  summary: string; // short
};
```

### Logging requirements

* Log every event, even if no transition occurs
* Log every transition with prev/next
* Store log in memory + (optional) session storage for demo continuity

### Debug overlay requirements

Must display:

* current state kind
* context fields
* last event type
* last transition
* confidence + motion
* pending confirmation
* snapshot last saved time

The debug overlay is **not** a surface. It is proof.

---

## UI Integration (Locked)

UI may only render based on `state.kind`:

* `IDLE` → Silence + “Start Task” control in shell
* `ACTIVE` → Silence
* `UNCERTAIN` → `GuidanceOverlay`
* `CONFIRM_REQUIRED` → `ConfirmPrompt`
* `CONFIRMED` → Silence (optional 800ms ack)
* `INTERRUPTED` → Silence (debug only)

### View model selectors (recommended)

Create selectors so UI doesn’t read context raw:

```ts
function selectSurface(state: MachineState): 'silence' | 'guidance' | 'confirm';
function selectGuidanceModel(state: MachineState): { direction: number; intensity: number } | null;
function selectConfirmModel(state: MachineState): { title: string; primary: string; secondary: string } | null;
```

---

## Testing Strategy (Minimal but Locked)

Write unit tests for the reducer:

* `IDLE + START_TASK -> ACTIVE`
* `ACTIVE + CONFIDENCE_UPDATE(low) -> UNCERTAIN`
* `UNCERTAIN + CONFIDENCE_UPDATE(high) -> ACTIVE`
* `CONFIRM_REQUIRED + USER_CONFIRM -> CONFIRMED -> IDLE (timer)`
* interruption:

  * `ACTIVE + INTERRUPT -> INTERRUPTED`
  * `INTERRUPTED + RESUME -> ACTIVE/UNCERTAIN/CONFIRM_REQUIRED` based on context

Tests must not require DOM.

---

## Performance & Simplicity Constraints

* No external state libraries (Redux, Zustand) unless necessary
* No backend calls
* No authentication
* No analytics
* No routing complexity

If a tool does not improve determinism or evidence capture, exclude it.

---

## Acceptance Checklist — Engineering Structure

Before declaring “engineering locked,” the agent must confirm:

* Reducer is pure and deterministic
* Effects are centralized and typed
* Persistence supports interruption + recovery
* UI renders solely from `state.kind`
* Logs show every event and transition
* Unit tests cover core transitions

If any is missing, the system is not complete.

---
