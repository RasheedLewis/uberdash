# Task Continuity Probe (UberDash)

### A state-first exploration of interruption-resilient interfaces for high-cognitive-load environments.

![Status](https://img.shields.io/badge/Status-Prototype-blue) ![Coverage](https://img.shields.io/badge/Coverage-100%25-green) ![Stack](https://img.shields.io/badge/Tech-Next.js_|_TypeScript_|_State_Machine-black)

---

## ✦ The Problem
In-motion workers (drivers, couriers) are forced to repeatedly switch contexts between the physical world and digital interfaces. Traditional apps assume sustained attention, leading to **distraction**, **friction**, and **safety risks** when that attention is fragmented.

## ✦ The Solution: "Calm Continuity"
This prototype explores a **Task Continuity System** that treats motion, location, and confidence as continuous inputs, and UI as a conditional output. Instead of shouting for attention, the system remains silent until it detects **Uncertainty**.

> **"The best interface is no interface, until you actually need one."**

---

## 🏗 Architecture
The system is built on a strict, event-driven state machine that decouples **Business Logic** from **UI Rendering**.

### Core State Machine
The application logic is a pure, deterministic reducer that transitions between 6 distinct states based on sensor inputs and user signals.

```mermaid
graph LR
    IDLE --> ACTIVE
    ACTIVE --> UNCERTAIN
    UNCERTAIN --> ACTIVE
    ACTIVE --> CONFIRM_REQUIRED
    UNCERTAIN --> CONFIRM_REQUIRED
    CONFIRM_REQUIRED --> CONFIRMED
    CONFIRMED --> IDLE
    ANY --> INTERRUPTED
    INTERRUPTED --> RESUME
```

| State | Description | Visual Output |
| :--- | :--- | :--- |
| **IDLE** | System waiting for task | *Silence* (Dark) |
| **ACTIVE** | Task in progress, high confidence | *Silence* (Dark) |
| **UNCERTAIN** | Context lost or low confidence | **Peripheral Guidance Overlay** (Scarlet Wedge) |
| **CONFIRM** | Irreversible action detected | **Confirmation Prompt** (Modal) |
| **CONFIRMED** | Action verified | **Subtle Checkmark** (800ms) |
| **INTERRUPTED** | System backgrounded/killed | *Silence* (Resumes context on return) |

---

## 🎨 Design Philosophy
### 1. Heuristic Confidence
We do not show navigation instructions by default. We track a "Confidence Score" (0.0 - 1.0).
- **> 0.70 (High)**: The user knows where they are. Show nothing.
- **< 0.55 (Low)**: The user is lost. Fade in **Peripheral Guidance**.

### 2. Peripheral Guidance
When uncertain, we avoid reading. The "Guidance Overlay" is an abstract scarlet wedge anchored to the viewport edge. It provides orientation (visual cues) without requiring foveal focus (text reading).

### 3. Interruption as a Feature
Mobile apps are killed, backgrounded, and interrupted constantly.
- **Soft Interruption**: App backgrounded. State is frozen.
- **Hard Interruption**: App killed. State is persisted to `localStorage`.
- **Resilience**: On resume, the system reconstructs the exact context (including pending confirmations) automatically.

---

## 🛠 Engineering Highlights
- **Type-Safe Core**: 100% TypeScript with strict strict mode.
- **Pure Reducer**: Business logic is isolated in `src/core/machine/reducer.ts`, testable without React.
- **Zero-Runtime Errors**: State transitions are mathematically guarded. Impossible states are unrepresentable.
- **Instrumentation**: Built-in "Probe Shell" dev-tools to manipulate inputs (Confidence, Motion, Interruption) and visualize state transitions in real-time.

---

## 🚀 Running the Probe

1. **Clone & Install**
   ```bash
   git clone [repo]
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```

3. **Open the Probe**
   Navigate to `http://localhost:3000/probe`

### How to Test
1. **Start Task**: Click "Start" in the Probe Controls.
2. **Simulate Uncertainty**: Drag the "Confidence" slider down to `0.4`. Watch the **Guidance Overlay** fade in.
3. **Trigger Arrival**: Click "Trigger Arrival".
4. **Test Resilience**: Click "Hard Interrupt". Refresh the page. Click "Resume App". The system remembers where you were.

---

## 📂 Project Structure
```
src/
├── app/probe/       # The Probe Shell (UI harness)
├── core/
│   ├── machine/     # Pure State Machine (Reducer, Types, Guards)
│   ├── persistence/ # LocalStorage adapter
│   └── instrumentation/ # Logging & Debugging
├── ui/
│   ├── surfaces/    # dumb UI components (Silence, Overlay, Confirm)
│   └── layout/      # Shell layout
└── hooks/           # React glue code
```

---

*Concept & Engineering by [Rasheed Lewis]*
