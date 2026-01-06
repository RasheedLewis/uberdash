Perfect. We’re going to define this **so tightly** that:

* you can build it in **2–3 weeks**
* it produces **real evidence** for the case study
* it cannot sprawl
* every artifact maps directly to the spine you already wrote

This is not an MVP.
This is a **system probe**.

---

# Prototype Definition — Task Continuity System

## Prototype Name (Working)

**Task Continuity Probe**

(Not product-y. Reads like internal research.)

---

## Core Question This Prototype Answers

> **Can a task be modeled as continuous state and expressed with UI only when confidence drops—while surviving interruption?**

Everything else is out of scope.

---

## Non-Goals (Lock These In)

The prototype is **not** trying to:

* solve delivery logistics
* be production-ready
* use real AR glasses
* look polished
* support many tasks
* impress visually

If a feature does not help answer the core question, it is excluded.

---

## Platform Choice (Strong Recommendation)

### Build this as a **mobile-first web prototype** (Next.js / React)

**Why**

* Fast iteration
* Easy state inspection
* Easy interruption simulation
* Easy capture of diagrams + visuals
* Same mental model as mobile systems

You are proving **systems thinking**, not SDK mastery.

(You can later rebuild a subset natively if you want.)

---

## System Scope (Exact)

### One Task Only

Example task:

> “Navigate to destination and confirm arrival”

This keeps the system legible.

---

## State Model (Mandatory)

Define this **explicitly** in code and docs.

### States

```ts
IDLE
ACTIVE
UNCERTAIN
CONFIRMED
INTERRUPTED
```

### Transitions

* `START_TASK → ACTIVE`
* `CONFIDENCE_DROP → UNCERTAIN`
* `CONFIRM → CONFIRMED`
* `INTERRUPT → INTERRUPTED`
* `RESUME → ACTIVE | UNCERTAIN`
* `COMPLETE → IDLE`

**Rules**

* All transitions are explicit
* No implicit UI-driven state changes
* Every transition is logged

This diagram becomes your **System visual**.

---

## Inputs (Simulated, Not Real)

You do **not** need real sensors.

### Required Inputs

* **Confidence level** (0–1 slider or toggle)
* **Motion state** (moving / stopped)
* **Interruption event** (background / resume button)

These simulate:

* GPS drift
* orientation loss
* real-world interruption

If the system works with fake inputs, the logic is sound.

---

## Outputs (UI Surfaces)

### 1. Peripheral Guidance Overlay

* Appears only in `UNCERTAIN`
* Minimal arrow / indicator
* No dashboard
* No persistent chrome

### 2. Confirmation Prompt

* Appears only at `CONFIRMED`
* Single explicit action
* No modal stack

### 3. Silence

* `ACTIVE` and `IDLE` show **nothing**
* This absence is intentional

This is where restraint is proven.

---

## UI Rules (Hard Constraints)

* No home screen
* No menu
* No navigation
* No tabs
* No cards
* No scrolling UI

If you add a screen, you’ve broken the prototype.

---

## Interruption Handling (Critical)

You must implement **at least two** interruption cases:

1. **Soft interruption**

   * App “backgrounded” (simulated)
   * Resume without loss of state

2. **Hard interruption**

   * State reset attempt
   * Recovery path restores task context

The recovery path is part of the system—not an error.

This generates your **Engineering** section evidence.

---

## Logging & Instrumentation (Do Not Skip)

The prototype must visibly log:

* current state
* last transition
* active inputs
* last interruption

This can be:

* a dev overlay
* a collapsible debug panel

This is **not user-facing UI**—it’s proof.

Screenshots of this become **Engineering visuals**.

---

## Deliverables This Prototype Must Produce

When done, you should have:

### 1. One State Diagram

* Inputs → State → Outputs
* Clean, legible, printable

### 2. Three UI Visuals

* Silence state (nothing visible)
* Uncertain state (guidance visible)
* Confirmation state

### 3. One Interruption Flow

* Before interruption
* After resume
* Same state, same task

These map **exactly** to the case study sections you wrote.

---

## Timebox (Important)

**Maximum:** 2–3 weeks
If it takes longer, scope has leaked.

This is a probe, not a product.

---

## Success Criteria (Be Ruthless)

The prototype succeeds if:

* You can explain it in under 5 minutes
* You can demonstrate an interruption live
* The UI disappears more than it appears
* The system makes sense without visuals
* The case study now describes *real behavior*

If any of those fail, refine the system—not the UI.

---

## What This Unlocks Immediately

Once this exists, you can truthfully say:

* “This system was built and tested”
* “These failure modes were observed”
* “These tradeoffs were necessary”

That elevates the portfolio from **speculative** to **evidenced**.

---
