Below is the **canonical UI Surface Specification v1** for the Task Continuity Probe.
This is **binding**: the agent should implement *exactly* these surfaces and **reject any additional UI**.

---

# Task Continuity Probe — UI Surfaces v1 (Locked)

## Core Principle (Non-Negotiable)

> **UI is an output of state, not a place.**

There is **no navigation**, **no home**, **no dashboard**, and **no persistent chrome**.
If a surface exists, it exists **only because the state requires it**.

---

## Surface Inventory (Complete)

There are **exactly four** surfaces in the entire prototype:

1. **Silence** (no UI)
2. **Peripheral Guidance Overlay**
3. **Confirmation Prompt**
4. **Debug / Instrumentation Overlay** (developer-only)

Nothing else is allowed.

---

## Surface ↔ State Mapping (Strict)

| State              | Surface Shown                |
| ------------------ | ---------------------------- |
| `IDLE`             | Silence                      |
| `ACTIVE`           | Silence                      |
| `UNCERTAIN`        | Peripheral Guidance Overlay  |
| `CONFIRM_REQUIRED` | Confirmation Prompt          |
| `CONFIRMED`        | Silence (optional brief ack) |
| `INTERRUPTED`      | Silence (debug overlay only) |

If a surface appears outside its mapped state, it is a bug.

---

## 1. Silence (Intentional Absence)

### States

* `IDLE`
* `ACTIVE`
* `CONFIRMED` (after brief acknowledgement)
* `INTERRUPTED` (user-facing)

### What the user sees

* **Nothing** related to the system
* No banners
* No placeholders
* No empty states
* No hints

This absence is **the primary design signal**.

### What may exist (prototype shell only)

* A minimal “Start Task” control (outside the system)
* This control must not persist once a task starts

If you feel tempted to “fill the space,” don’t.

---

## 2. Peripheral Guidance Overlay

### State

* `UNCERTAIN` **only**

### Purpose

Restore confidence **without demanding attention**.

### Visual Form

* Single abstract indicator (e.g., arrow, wedge, line)
* Anchored to **periphery**, not center
* Monochrome with optional scarlet accent for *active* direction
* No text if possible; one short label if unavoidable

### Placement

* Edge-aligned (top-left, top-right, or bottom edge)
* Never centered
* Never modal
* Never blocks content

### Behavior

* **Appears** when entering `UNCERTAIN`
* **Updates** subtly with confidence changes
* **Dissolves** when leaving `UNCERTAIN`
* No dismissal action

### Motion

* Fade / dissolve only
* No slide-in theatrics
* No pulsing or looping

### Hard Prohibitions

* ❌ No instructions (“Turn left now”)
* ❌ No progress indicators
* ❌ No confirmation buttons
* ❌ No stacking with other UI

If it explains *what* to do instead of *where attention should go*, it’s too much.

---

## 3. Confirmation Prompt

### State

* `CONFIRM_REQUIRED` **only**

### Purpose

Require **explicit user agency** at irreversible transitions.

### Visual Form

* Minimal prompt
* One clear question or statement
* One primary action
* One secondary (reject) action (optional but recommended)

### Example Copy (Canonical Pattern)

* Title: **Confirm arrival**
* Primary action: **Confirm**
* Secondary action: **Not yet**

No explanatory paragraphs.
No reassurance language.

### Placement

* Centered or near-center
* Floating panel (not full-screen)
* Blocks other system UI (because none should exist)

### Behavior

* Appears immediately on entering `CONFIRM_REQUIRED`
* Disappears on:

  * `USER_CONFIRM`
  * `USER_REJECT`
  * confidence dropping below threshold

### Motion

* Fade in
* Fade out
* No bounce, no scale theatrics

### Hard Prohibitions

* ❌ No stacking confirmations
* ❌ No timeout auto-confirm
* ❌ No hidden dismissal gestures
* ❌ No background UI

If confirmation can be skipped accidentally, the surface is wrong.

---

## 4. Debug / Instrumentation Overlay (Developer-Only)

### Visibility

* Hidden by default
* Toggled via keyboard shortcut or dev flag
* Never shown in screenshots unless explicitly labeled

### Purpose

Provide **evidence**, not UX.

### Content (Mandatory)

* Current state
* Last transition
* Confidence value
* Motion value
* Interruption status
* Pending confirmation flag

### Visual Style

* Plain text
* Monospace
* No branding
* No animation

This overlay exists to:

* validate the system
* capture engineering screenshots
* support the case study

It must never influence user-facing design decisions.

---

## Cross-Surface Rules (Very Important)

### 1. Mutual Exclusivity

Only **one** user-facing surface may be visible at a time.

If two surfaces overlap, something is broken.

---

### 2. No Persistence

No surface persists beyond its required state.

No “lingering UI.”
No manual dismissal.

---

### 3. No Navigation

There are:

* no routes
* no tabs
* no menus
* no history

The system has **states**, not screens.

---

### 4. No Decorative UI

No shadows, cards, gradients, illustrations, or icons added for aesthetics.

If a visual element does not convey **state**, remove it.

---

## Accessibility (Surface-Specific)

* All surfaces must be perceivable without color
* Confirmation prompt must be keyboard-operable
* Peripheral overlay must not rely on fine detail
* Reduced-motion preference respected

---

## Acceptance Checklist — UI Surfaces

Before marking UI complete, the agent must answer **yes** to all:

* Does the UI disappear more often than it appears?
* Is guidance peripheral, not central?
* Is confirmation explicit and unambiguous?
* Can the system be understood with the debug overlay alone?
* Would removing one surface make the system worse?

If any answer is “no,” revise.

---

## What This Locks In for the Case Study

* **Silence** → proves restraint
* **Overlay only on uncertainty** → proves conditional visibility
* **Explicit confirmation** → proves trust & agency
* **No navigation** → proves systems-over-screens thinking

This is the backbone of your *Design* section.

---
