Below is the **Probe Shell UI v1**—the outer frame that lets you **drive the system deliberately** without contaminating the actual UX you’re studying.

This shell is **not part of the system**.
It is a **test harness**.

---

# Task Continuity Probe — Shell UI v1 (Locked)

## Purpose (Be Precise)

The Probe Shell exists to:

* inject **controlled signals** into the state machine
* simulate **real-world uncertainty**
* demonstrate **interruption + recovery**
* expose **evidence** for your case study

It must **never** be confused with user-facing design.

---

## Hard Separation Rule

> **Shell UI ≠ System UI**

* The shell is always visually distinct
* The shell is allowed to look “developer-ish”
* The shell must never overlap or blend with system surfaces

If a recruiter mistakes the shell for product UI, the shell has failed.

---

## Shell Placement

### Desktop

* Fixed panel on the **right side**
* Narrow width (≈ 280–320px)
* Full-height
* Scrollable if needed

### Mobile

* Bottom sheet
* Collapsed by default
* Expandable via clear “Controls” label

The shell must never steal focus from the system surfaces.

---

## Shell Visual Style (Intentionally Plain)

* Neutral background (slightly lighter/darker than main background)
* No brand color (no scarlet)
* Monospace labels preferred
* No animation
* No shadows or cards

Think: **internal QA tool**, not UI kit.

---

## Shell Sections (Canonical)

```
[ Task Controls ]
[ Signal Inputs ]
[ Interruption Controls ]
[ Debug Toggles ]
```

Exactly four sections. No more.

---

## 1. Task Controls

### Purpose

Start, cancel, and reset the task.

### Controls

* **Start Task**

  * Dispatches `START_TASK`
  * Disabled unless state = `IDLE`

* **Cancel Task**

  * Dispatches `CANCEL_TASK`
  * Enabled in all non-IDLE states

* **Reset System** (dev-only)

  * Clears persistence
  * Forces `IDLE`
  * Clearly marked as destructive

### Visual Notes

* Buttons are flat
* No emphasis styling
* Order matters: Start → Cancel → Reset

---

## 2. Signal Inputs

### Purpose

Simulate unreliable real-world signals.

### Controls (Mandatory)

#### Confidence Slider

* Range: 0.0 → 1.0
* Step: 0.01
* Live dispatches `CONFIDENCE_UPDATE`
* Visible numeric readout

This is your **primary lever**.

---

#### Motion Toggle

* `moving` / `stopped`
* Dispatches `MOTION_UPDATE`
* Default: `stopped`

Label it plainly. No icons.

---

### Behavioral Rules

* Sliders/toggles may update state rapidly
* The system must remain stable under rapid input
* No debouncing unless absolutely required (log if added)

---

## 3. Interruption Controls

### Purpose

Demonstrate resilience and recovery.

### Controls

* **Soft Interrupt**

  * Dispatches `INTERRUPT(kind: 'soft')`
  * Simulates backgrounding

* **Hard Interrupt**

  * Dispatches `INTERRUPT(kind: 'hard')`
  * Simulates OS kill / reload

* **Resume**

  * Dispatches `RESUME`
  * Only enabled in `INTERRUPTED`

### Visual Notes

* Group these clearly
* Label consequences (“Simulates app background”)

This section generates your **Engineering evidence**.

---

## 4. Debug Toggles

### Purpose

Expose proof without polluting UX.

### Toggles

* **Show Debug Overlay**

  * Toggles the instrumentation overlay
  * Off by default

* *(Optional)* **Pause Timers**

  * Freezes `CONFIRMED → IDLE` auto-transition
  * Useful for screenshots

### Visual Notes

* Clearly marked as developer-only
* Never shown in public screenshots without label

---

## Interaction Rules (Shell)

* Shell interactions **must not animate**
* Shell does not respond to state transitions visually
* Shell is always subordinate to the system

If the shell feels “nice,” you’ve overdesigned it.

---

## Accessibility

* Fully keyboard operable
* Labels always visible
* No reliance on color
* Clear focus states

Remember: this is a tool, not an experience.

---

## What This Shell Enables (Direct Mapping)

| Shell Feature      | Case Study Section      |
| ------------------ | ----------------------- |
| Confidence slider  | The System / The Design |
| Motion toggle      | The System              |
| Interrupt / Resume | The Engineering         |
| Debug overlay      | Engineering evidence    |
| Reset              | Repeatable demos        |

This is why the shell exists.

---

## What the Recruiter Sees (Important)

When you demo this live or via video:

* The shell reads as **engineering rigor**
* The system UI reads as **intentional restraint**
* The separation signals **maturity**

They will *not* think:

> “This is ugly.”

They will think:

> “This person knows how to isolate variables.”

---

## Acceptance Checklist — Probe Shell UI

Before marking the shell complete:

* Is it visually distinct from system UI?
* Can all states be reached deliberately?
* Can interruption + recovery be demonstrated live?
* Can screenshots cleanly exclude the shell?
* Does removing the shell break the system? (It shouldn’t.)

If any answer is “no,” revise.

---

## You Are Now Ready to Build

At this point, you have:

* ✔ State machine locked
* ✔ UI surfaces locked
* ✔ Engineering structure locked
* ✔ Probe shell locked

This is a **complete, buildable spec**.

---
