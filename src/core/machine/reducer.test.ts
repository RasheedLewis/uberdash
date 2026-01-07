import { reduce } from './reducer';
import { INITIAL_STATE, THRESHOLDS } from './constants';
import { Event, MachineState } from './types';

// Helper to create events
const createEvent = (type: Event['type'], payload: Partial<Event> = {}): Event => ({
    type,
    eventId: payload.eventId || 'evt-' + Math.random(),
    at: payload.at || Date.now(),
    ...payload
} as Event);

describe('Reducer Test Matrix', () => {

    // --- A. IDLE State ---
    describe('A. From IDLE', () => {
        it('1. IDLE + START_TASK -> ACTIVE', () => {
            const { next } = reduce(INITIAL_STATE, createEvent('START_TASK', { taskId: 'task-1' }));
            expect(next.kind).toBe('ACTIVE');
            expect(next.ctx.taskId).toBe('task-1');
        });

        it('2. IDLE + CONFIDENCE_UPDATE -> IDLE (ignored)', () => {
            const { next } = reduce(INITIAL_STATE, createEvent('CONFIDENCE_UPDATE', { value: 0.5 }));
            expect(next.kind).toBe('IDLE');
        });

        it('3. IDLE + MOTION_UPDATE -> IDLE (ignored)', () => {
            const { next } = reduce(INITIAL_STATE, createEvent('MOTION_UPDATE', { value: 'moving' }));
            expect(next.kind).toBe('IDLE');
        });

        it('4. IDLE + INTERRUPT(soft) -> IDLE (ignored)', () => {
            const { next } = reduce(INITIAL_STATE, createEvent('INTERRUPT', { kind: 'soft' }));
            expect(next.kind).toBe('IDLE');
        });

        it('6. IDLE + CANCEL_TASK -> IDLE (ignored)', () => {
            const { next } = reduce(INITIAL_STATE, createEvent('CANCEL_TASK'));
            expect(next.kind).toBe('IDLE');
        });
    });

    // --- B. ACTIVE State ---
    describe('B. From ACTIVE', () => {
        const activeState: MachineState = {
            kind: 'ACTIVE',
            ctx: { ...INITIAL_STATE.ctx, taskId: 'task-1', confidence: 1.0, motion: 'stopped' }
        };

        it('7. ACTIVE + CONFIDENCE_UPDATE(high) -> ACTIVE', () => {
            const { next } = reduce(activeState, createEvent('CONFIDENCE_UPDATE', { value: 0.9 }));
            expect(next.kind).toBe('ACTIVE');
            expect(next.ctx.confidence).toBe(0.9);
        });

        it('8. ACTIVE + CONFIDENCE_UPDATE(low) -> UNCERTAIN', () => {
            const { next } = reduce(activeState, createEvent('CONFIDENCE_UPDATE', { value: THRESHOLDS.CONF_LOW - 0.1 }));
            expect(next.kind).toBe('UNCERTAIN');
        });

        it('9. ACTIVE + MOTION_UPDATE(moving) -> ACTIVE', () => {
            const { next } = reduce(activeState, createEvent('MOTION_UPDATE', { value: 'moving' }));
            expect(next.kind).toBe('ACTIVE');
            expect(next.ctx.motion).toBe('moving');
        });

        it('11. ACTIVE + ARRIVAL (pass: high confidence) -> CONFIRM_REQUIRED', () => {
            const state = { ...activeState, ctx: { ...activeState.ctx, confidence: THRESHOLDS.CONFIRM_GATE + 0.1, motion: 'moving' as const } };
            const { next } = reduce(state, createEvent('SYSTEM_DETECTS_ARRIVAL'));
            expect(next.kind).toBe('CONFIRM_REQUIRED');
        });

        it('11. ACTIVE + ARRIVAL (pass: stopped) -> CONFIRM_REQUIRED', () => {
            const state = { ...activeState, ctx: { ...activeState.ctx, confidence: 0.1, motion: 'stopped' as const } };
            const { next } = reduce(state, createEvent('SYSTEM_DETECTS_ARRIVAL'));
            expect(next.kind).toBe('CONFIRM_REQUIRED');
        });

        it('12. ACTIVE + ARRIVAL (fail) -> ACTIVE', () => {
            const state = { ...activeState, ctx: { ...activeState.ctx, confidence: 0.5, motion: 'moving' as const } };
            const { next } = reduce(state, createEvent('SYSTEM_DETECTS_ARRIVAL'));
            expect(next.kind).toBe('ACTIVE');
        });

        it('13. ACTIVE + INTERRUPT -> INTERRUPTED', () => {
            const { next } = reduce(activeState, createEvent('INTERRUPT', { kind: 'soft' }));
            expect(next.kind).toBe('INTERRUPTED');
        });

        it('15. ACTIVE + CANCEL_TASK -> IDLE', () => {
            const { next } = reduce(activeState, createEvent('CANCEL_TASK'));
            expect(next.kind).toBe('IDLE');
        });
    });

    // --- C. UNCERTAIN State ---
    describe('C. From UNCERTAIN', () => {
        const uncertainState: MachineState = {
            kind: 'UNCERTAIN',
            ctx: { ...INITIAL_STATE.ctx, taskId: 'task-1', confidence: 0.4, motion: 'moving' }
        };

        it('16. UNCERTAIN + CONFIDENCE(medium) -> UNCERTAIN', () => {
            const { next } = reduce(uncertainState, createEvent('CONFIDENCE_UPDATE', { value: 0.5 }));
            expect(next.kind).toBe('UNCERTAIN');
        });

        it('17. UNCERTAIN + CONFIDENCE(high) -> ACTIVE', () => {
            const { next } = reduce(uncertainState, createEvent('CONFIDENCE_UPDATE', { value: THRESHOLDS.CONF_HIGH + 0.1 }));
            expect(next.kind).toBe('ACTIVE');
        });

        it('18. UNCERTAIN + ARRIVAL (pass: stopped) -> CONFIRM_REQUIRED', () => {
            const state = { ...uncertainState, ctx: { ...uncertainState.ctx, motion: 'stopped' as const } };
            const { next } = reduce(state, createEvent('SYSTEM_DETECTS_ARRIVAL'));
            expect(next.kind).toBe('CONFIRM_REQUIRED');
        });

        it('19. UNCERTAIN + ARRIVAL (fail) -> UNCERTAIN', () => {
            const state = { ...uncertainState, ctx: { ...uncertainState.ctx, motion: 'moving' as const, confidence: 0.5 } };
            const { next } = reduce(state, createEvent('SYSTEM_DETECTS_ARRIVAL'));
            expect(next.kind).toBe('UNCERTAIN');
        });

        it('20. UNCERTAIN + INTERRUPT -> INTERRUPTED', () => {
            const { next } = reduce(uncertainState, createEvent('INTERRUPT', { kind: 'soft' }));
            expect(next.kind).toBe('INTERRUPTED');
        });

        it('22. UNCERTAIN + CANCEL -> IDLE', () => {
            const { next } = reduce(uncertainState, createEvent('CANCEL_TASK'));
            expect(next.kind).toBe('IDLE');
        });
    });

    // --- D. CONFIRM_REQUIRED State ---
    describe('D. From CONFIRM_REQUIRED', () => {
        const confirmState: MachineState = {
            kind: 'CONFIRM_REQUIRED',
            ctx: { ...INITIAL_STATE.ctx, taskId: 'task-1', pendingConfirm: true },
            pending: { reason: 'Arrival' }
        };

        it('24. CONFIRM_REQUIRED + USER_CONFIRM -> CONFIRMED', () => {
            const { next } = reduce(confirmState, createEvent('USER_CONFIRM'));
            expect(next.kind).toBe('CONFIRMED');
            expect(next.ctx.pendingConfirm).toBe(false);
        });

        it('25. CONFIRM_REQUIRED + USER_REJECT -> UNCERTAIN', () => {
            const { next } = reduce(confirmState, createEvent('USER_REJECT'));
            expect(next.kind).toBe('UNCERTAIN');
            expect(next.ctx.pendingConfirm).toBe(false);
        });

        it('26. CONFIRM_REQUIRED + CONFIDENCE(low) -> UNCERTAIN', () => {
            const { next } = reduce(confirmState, createEvent('CONFIDENCE_UPDATE', { value: THRESHOLDS.CONF_LOW - 0.1 }));
            expect(next.kind).toBe('UNCERTAIN');
        });

        it('27. CONFIRM_REQUIRED + CONFIDENCE(high) -> CONFIRM_REQUIRED', () => {
            const { next } = reduce(confirmState, createEvent('CONFIDENCE_UPDATE', { value: 0.9 }));
            expect(next.kind).toBe('CONFIRM_REQUIRED');
        });

        it('28. CONFIRM_REQUIRED + INTERRUPT -> INTERRUPTED (preserve pending)', () => {
            const { next } = reduce(confirmState, createEvent('INTERRUPT', { kind: 'soft' }));
            expect(next.kind).toBe('INTERRUPTED');
            expect(next.ctx.pendingConfirm).toBe(true);
        });
    });

    // --- E. CONFIRMED State ---
    describe('E. From CONFIRMED', () => {
        const confirmedState: MachineState = {
            kind: 'CONFIRMED',
            ctx: { ...INITIAL_STATE.ctx, taskId: 'task-1' },
            completedAt: Date.now()
        };

        it('31. CONFIRMED + COMPLETE_ACK -> IDLE', () => {
            const { next } = reduce(confirmedState, createEvent('COMPLETE_ACK'));
            expect(next.kind).toBe('IDLE');
            expect(next.ctx.taskId).toBeNull();
        });
    });

    // --- F. INTERRUPTED State ---
    describe('F. From INTERRUPTED', () => {
        const interruptedState: MachineState = {
            kind: 'INTERRUPTED',
            ctx: { ...INITIAL_STATE.ctx, taskId: 'task-1', confidence: 1.0 },
            interruption: { kind: 'soft', at: 0, snapshotId: 'snap-1' }
        };

        it('33. INTERRUPTED + RESUME (no task) -> IDLE', () => {
            const state = { ...interruptedState, ctx: { ...INITIAL_STATE.ctx, taskId: null } };
            const { next } = reduce(state, createEvent('RESUME'));
            expect(next.kind).toBe('IDLE');
        });

        it('34. INTERRUPTED + RESUME (pendingConfirm) -> CONFIRM_REQUIRED', () => {
            const state = { ...interruptedState, ctx: { ...interruptedState.ctx, pendingConfirm: true } };
            const { next } = reduce(state, createEvent('RESUME'));
            expect(next.kind).toBe('CONFIRM_REQUIRED');
        });

        it('35. INTERRUPTED + RESUME (low conf) -> UNCERTAIN', () => {
            const state = { ...interruptedState, ctx: { ...interruptedState.ctx, confidence: 0.3 } };
            const { next } = reduce(state, createEvent('RESUME'));
            expect(next.kind).toBe('UNCERTAIN');
        });

        it('36. INTERRUPTED + RESUME (high conf) -> ACTIVE', () => {
            const { next } = reduce(interruptedState, createEvent('RESUME'));
            expect(next.kind).toBe('ACTIVE');
        });

        it('37. INTERRUPTED + CONFIDENCE -> INTERRUPTED (ignored)', () => {
            const { next } = reduce(interruptedState, createEvent('CONFIDENCE_UPDATE', { value: 0.5 }));
            expect(next.kind).toBe('INTERRUPTED');
        });
    });

    // --- 4. Cross-cutting ---
    describe('4. Cross-cutting', () => {
        it('41. Idempotency: Duplicate eventId is ignored', () => {
            const event = createEvent('CONFIDENCE_UPDATE', { value: 0.2, eventId: 'dup-1' });

            // ACTIVE -> UNCERTAIN
            const active = { kind: 'ACTIVE', ctx: { ...INITIAL_STATE.ctx, taskId: 't1', confidence: 1.0 } } as MachineState;
            const res1 = reduce(active, event);
            expect(res1.next.kind).toBe('UNCERTAIN');

            // Apply same event to result
            // Manually ensure the state has the lastEventId
            const stateWithId = res1.next;
            const res2 = reduce(stateWithId, event);

            // Should be exactly the same object if using object identity for no-op, 
            // or at least deep equal. The spec says "return previous state".
            // Our reducer logs transition, so if it no-ops it returns { next: prev, effects: [] }
            expect(res2.next).toBe(stateWithId);
            expect(res2.effects).toHaveLength(0);
        });

        it('42. Hysteresis: ACTIVE -> Low -> Medium (Uncertain) -> High (Active)', () => {
            let state: MachineState = { kind: 'ACTIVE', ctx: { ...INITIAL_STATE.ctx, taskId: 't1', confidence: 1.0 } };

            // Drop to Low
            state = reduce(state, createEvent('CONFIDENCE_UPDATE', { value: 0.4 })).next;
            expect(state.kind).toBe('UNCERTAIN');

            // Rise to Medium (between Low and High)
            state = reduce(state, createEvent('CONFIDENCE_UPDATE', { value: 0.6 })).next;
            expect(state.kind).toBe('UNCERTAIN'); // STAYS Uncertain

            // Rise to High
            state = reduce(state, createEvent('CONFIDENCE_UPDATE', { value: 0.9 })).next;
            expect(state.kind).toBe('ACTIVE');
        });

        it('43. Guard: ACTIVE + Low Conf + Moving -> NO ARRIVAL', () => {
            const state: MachineState = {
                kind: 'ACTIVE',
                ctx: { ...INITIAL_STATE.ctx, taskId: 't1', confidence: 0.5, motion: 'moving' }
            };
            const { next } = reduce(state, createEvent('SYSTEM_DETECTS_ARRIVAL'));
            expect(next.kind).toBe('ACTIVE'); // No change
        });

        it('45. Interruption preserves pending confirmation', () => {
            // CONFIRM_REQUIRED -> INTERRUPT -> RESUME -> CONFIRM_REQUIRED
            const start: MachineState = { kind: 'CONFIRM_REQUIRED', ctx: { ...INITIAL_STATE.ctx, taskId: 't1', pendingConfirm: true }, pending: { reason: 'x' } };
            const interrupted = reduce(start, createEvent('INTERRUPT', { kind: 'soft' })).next;
            expect(interrupted.kind).toBe('INTERRUPTED');

            const resumed = reduce(interrupted, createEvent('RESUME')).next;
            expect(resumed.kind).toBe('CONFIRM_REQUIRED');
        });

        it('46. Regression: ACTIVE -> Hard Interrupt -> RESUME -> ACTIVE', () => {
            // Setup ACTIVE state
            const active: MachineState = { kind: 'ACTIVE', ctx: { ...INITIAL_STATE.ctx, taskId: 't1', confidence: 1.0 } };

            // Hard Interrupt
            const interrupted = reduce(active, createEvent('INTERRUPT', { kind: 'hard' })).next;
            expect(interrupted.kind).toBe('INTERRUPTED');
            expect(interrupted.interruption?.kind).toBe('hard');

            // Resume
            const resumed = reduce(interrupted, createEvent('RESUME', { kind: 'soft' })).next;
            expect(resumed.kind).toBe('ACTIVE');
        });
    });

});


