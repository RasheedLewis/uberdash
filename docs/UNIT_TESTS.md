Below is the **complete unit-test matrix** your agent should write against the locked state machine.

It’s organized as:

1. **Every event type** (inputs/actions) that must be tested
2. **Every output state** that must be reachable/validated
3. **All transitions to test** (the canonical “Given state + event → next state” cases), including **guarded branches** and **no-op/idempotency** cases.

---

## 1) Event types the unit tests must cover

These are the **only** events your reducer accepts (from the locked spec). Your test suite must include at least one test for each event type, and more for those with branching.

### User / External events

* `START_TASK(taskId)`
* `CANCEL_TASK()`
* `CONFIDENCE_UPDATE(value: 0..1)`
* `MOTION_UPDATE('moving' | 'stopped')`
* `SYSTEM_DETECTS_ARRIVAL()`
* `USER_CONFIRM()`
* `USER_REJECT()`
* `INTERRUPT(kind: 'soft' | 'hard')`
* `RESUME(kind: 'soft' | 'hard')`
* `COMPLETE_ACK()` *(or timer event if you model it explicitly)*

### Determinism / infrastructure

* **Idempotency** via repeated `eventId` (duplicate events must be ignored)

---

## 2) Output states the unit tests must validate

Your reducer must be able to produce and validate invariants for each:

* `IDLE`
* `ACTIVE`
* `UNCERTAIN`
* `CONFIRM_REQUIRED`
* `CONFIRMED`
* `INTERRUPTED`

For each state, tests should also validate the **state invariants** (e.g., `taskId` null in `IDLE`, overlay state mapping handled at UI layer, pending confirmation behavior, etc.) as appropriate.

---

## 3) Full transition list the unit tests must cover

### A. From `IDLE`

1. `IDLE + START_TASK(taskId) → ACTIVE`
2. `IDLE + CONFIDENCE_UPDATE(any) → IDLE` (ignored/no-op)
3. `IDLE + MOTION_UPDATE(any) → IDLE` (ignored/no-op)
4. `IDLE + INTERRUPT(soft) → IDLE` (no-op)
5. `IDLE + INTERRUPT(hard) → IDLE` (no-op)
6. *(Optional robustness)* `IDLE + CANCEL_TASK → IDLE` (no-op)

---

### B. From `ACTIVE`

7. `ACTIVE + CONFIDENCE_UPDATE(c >= CONF_LOW) → ACTIVE` (stay)
8. `ACTIVE + CONFIDENCE_UPDATE(c < CONF_LOW) → UNCERTAIN`
9. `ACTIVE + MOTION_UPDATE(moving) → ACTIVE` (context updates only)
10. `ACTIVE + MOTION_UPDATE(stopped) → ACTIVE` (context updates only)
11. `ACTIVE + SYSTEM_DETECTS_ARRIVAL` with guard **pass** → `CONFIRM_REQUIRED`

* guard pass if `confidence >= CONFIRM_GATE` **OR** `motion == 'stopped'`

12. `ACTIVE + SYSTEM_DETECTS_ARRIVAL` with guard **fail** → `ACTIVE` (no-op)
13. `ACTIVE + INTERRUPT(soft) → INTERRUPTED`
14. `ACTIVE + INTERRUPT(hard) → INTERRUPTED`
15. `ACTIVE + CANCEL_TASK → IDLE`

---

### C. From `UNCERTAIN`

16. `UNCERTAIN + CONFIDENCE_UPDATE(c <= CONF_HIGH) → UNCERTAIN` (stay)
17. `UNCERTAIN + CONFIDENCE_UPDATE(c > CONF_HIGH) → ACTIVE`
18. `UNCERTAIN + SYSTEM_DETECTS_ARRIVAL` with guard **pass** → `CONFIRM_REQUIRED`
19. `UNCERTAIN + SYSTEM_DETECTS_ARRIVAL` with guard **fail** → `UNCERTAIN` (or stay)
20. `UNCERTAIN + INTERRUPT(soft) → INTERRUPTED`
21. `UNCERTAIN + INTERRUPT(hard) → INTERRUPTED`
22. `UNCERTAIN + CANCEL_TASK → IDLE`
23. *(Optional robustness)* `UNCERTAIN + MOTION_UPDATE(any) → UNCERTAIN` (context updates only)

---

### D. From `CONFIRM_REQUIRED`

24. `CONFIRM_REQUIRED + USER_CONFIRM → CONFIRMED`
25. `CONFIRM_REQUIRED + USER_REJECT → UNCERTAIN`
26. `CONFIRM_REQUIRED + CONFIDENCE_UPDATE(c < CONF_LOW) → UNCERTAIN` (prompt dissolves)
27. `CONFIRM_REQUIRED + CONFIDENCE_UPDATE(c >= CONF_LOW) → CONFIRM_REQUIRED` (stay)
28. `CONFIRM_REQUIRED + INTERRUPT(soft) → INTERRUPTED` (must preserve “pending confirmation”)
29. `CONFIRM_REQUIRED + INTERRUPT(hard) → INTERRUPTED` (must preserve “pending confirmation”)
30. `CONFIRM_REQUIRED + CANCEL_TASK → IDLE`

---

### E. From `CONFIRMED`

You must test whichever completion-exit mechanism you implement:

**If you use `COMPLETE_ACK`:**
31. `CONFIRMED + COMPLETE_ACK → IDLE`

**If you use a timer event (e.g., `TIMER_ELAPSED`):**
31-alt. `CONFIRMED + TIMER_ELAPSED → IDLE`

Also recommended:
32. `CONFIRMED + CANCEL_TASK → IDLE` (idempotent escape hatch)

---

### F. From `INTERRUPTED`

You must test **all resume branches**.

33. `INTERRUPTED + RESUME` where snapshot restore fails → `IDLE`

When restore succeeds, branch by restored context:

34. `INTERRUPTED + RESUME` with `pendingConfirm = true` → `CONFIRM_REQUIRED`
35. `INTERRUPTED + RESUME` with `pendingConfirm = false` and `confidence < CONF_LOW` → `UNCERTAIN`
36. `INTERRUPTED + RESUME` with `pendingConfirm = false` and `confidence >= CONF_LOW` → `ACTIVE`

Also test that non-resume events don’t move state:
37. `INTERRUPTED + CONFIDENCE_UPDATE(any) → INTERRUPTED` (ignored/queued)
38. `INTERRUPTED + MOTION_UPDATE(any) → INTERRUPTED` (ignored/queued)
39. `INTERRUPTED + USER_CONFIRM/REJECT → INTERRUPTED` (ignored)
40. `INTERRUPTED + CANCEL_TASK → INTERRUPTED` *(or define explicit behavior; if you allow cancel during interrupted, then test that branch instead)*

> If you want cancel to work during `INTERRUPTED`, explicitly define it; otherwise tests should enforce “ignored while interrupted.”

---

## 4) Cross-cutting tests (must-have)

### Idempotency (event replay)

41. For any non-trivial transition (pick 2–3), repeat the same event with the same `eventId` and assert:

* state unchanged on second application
* no duplicate effects emitted

Examples:

* `ACTIVE + CONFIDENCE_UPDATE(low)` repeated → stays `UNCERTAIN` after first, no change after second
* `CONFIRM_REQUIRED + USER_CONFIRM` repeated → first goes `CONFIRMED`, second no change

### Hysteresis stability (prevents jitter)

42. Starting `ACTIVE`, apply confidence oscillation:

* drop below `CONF_LOW` → `UNCERTAIN`
* then set to a value between `CONF_LOW` and `CONF_HIGH` → stays `UNCERTAIN`
* then exceed `CONF_HIGH` → returns `ACTIVE`

### Guard correctness (`SYSTEM_DETECTS_ARRIVAL`)

43. `ACTIVE` with `confidence < CONFIRM_GATE` and `motion = moving` → arrival does **not** trigger confirmation
44. `ACTIVE` with `motion = stopped` (even if confidence low-ish) → arrival triggers confirmation (if you allow this by guard)

### Interruption preserves pending confirmation

45. `CONFIRM_REQUIRED + INTERRUPT + RESUME` → returns to `CONFIRM_REQUIRED` (not `ACTIVE`)

---

## Optional but high-value effect tests (if your reducer emits effects)

If your reducer returns `{ next, effects }`, test the presence/absence of effects on key transitions:

* `PERSIST_SNAPSHOT` emitted on state-kind changes and/or interrupts
* `LOG_TRANSITION` emitted on every event and/or transition
* `SCHEDULE_TIMER` emitted on entry to `CONFIRMED` (if using timer exit)

(These are secondary to state correctness, but great for preventing regressions.)
