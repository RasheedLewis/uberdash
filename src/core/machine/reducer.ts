import { Event, MachineState } from './types';
import { Effect } from './effects';
import { THRESHOLDS } from './constants';

type ReduceResult = { next: MachineState; effects: Effect[] };

export function reduce(prev: MachineState, event: Event): ReduceResult {
    // 1. Idempotency Check
    if (prev.ctx.lastEventId === event.eventId) {
        return { next: prev, effects: [] };
    }

    let next = prev;
    const effects: Effect[] = [];

    // Helper to emit persistence and logging
    const transition = (newState: MachineState, summary: string) => {
        // Update context with last event ID
        newState.ctx.lastEventId = event.eventId;

        // Log
        effects.push({
            type: 'LOG_TRANSITION',
            entry: {
                at: event.at,
                prev: prev.kind,
                next: newState.kind,
                eventType: event.type,
                summary,
            },
        });

        // Persist
        effects.push({
            type: 'PERSIST_SNAPSHOT',
            snapshot: {
                version: 1,
                state: newState,
                savedAt: event.at,
            },
        });

        return { next: newState, effects };
    };

    // State Transitions
    switch (prev.kind) {
        case 'IDLE':
            if (event.type === 'START_TASK') {
                return transition(
                    {
                        kind: 'ACTIVE',
                        ctx: {
                            ...prev.ctx,
                            taskId: event.taskId,
                            confidence: 1.0,
                            motion: 'stopped',
                            interruption: undefined,
                        },
                    },
                    'Task started'
                );
            }
            break;

        case 'ACTIVE':
            switch (event.type) {
                case 'CONFIDENCE_UPDATE':
                    if (event.value < THRESHOLDS.CONF_LOW) {
                        return transition(
                            {
                                kind: 'UNCERTAIN',
                                ctx: {
                                    ...prev.ctx,
                                    confidence: event.value,
                                    lastStableState: 'ACTIVE',
                                },
                            },
                            'Confidence dropped below threshold'
                        );
                    }
                    else {
                        return transition({ ...prev, ctx: { ...prev.ctx, confidence: event.value } }, 'Confidence updated');
                    }
                case 'MOTION_UPDATE':
                    return transition({ ...prev, ctx: { ...prev.ctx, motion: event.value } }, 'Motion updated');
                case 'SYSTEM_DETECTS_ARRIVAL':
                    if (prev.ctx.confidence >= THRESHOLDS.CONFIRM_GATE || prev.ctx.motion === 'stopped') {
                        return transition(
                            {
                                kind: 'CONFIRM_REQUIRED',
                                ctx: { ...prev.ctx, pendingConfirm: true },
                                pending: { reason: 'Arrival detected' }
                            },
                            'Arrival detected, confirmation required'
                        );
                    }
                    break;
                case 'INTERRUPT':
                    return transition(
                        {
                            kind: 'INTERRUPTED',
                            ctx: { ...prev.ctx, lastStableState: 'ACTIVE' },
                            interruption: { kind: event.kind, at: event.at, snapshotId: event.eventId },
                        },
                        'Interrupted from ACTIVE'
                    );
                case 'CANCEL_TASK':
                    return transition({
                        kind: 'IDLE',
                        ctx: { ...prev.ctx, taskId: null }
                    }, 'Task cancelled');
            }
            break;

        case 'UNCERTAIN':
            switch (event.type) {
                case 'CONFIDENCE_UPDATE':
                    if (event.value > THRESHOLDS.CONF_HIGH) {
                        return transition(
                            {
                                kind: 'ACTIVE',
                                ctx: { ...prev.ctx, confidence: event.value, lastStableState: 'UNCERTAIN' }
                            },
                            'Confidence restored'
                        );
                    } else {
                        return transition({ ...prev, ctx: { ...prev.ctx, confidence: event.value } }, 'Confidence updated');
                    }
                case 'INTERRUPT':
                    return transition(
                        {
                            kind: 'INTERRUPTED',
                            ctx: { ...prev.ctx, lastStableState: 'UNCERTAIN' },
                            interruption: { kind: event.kind, at: event.at, snapshotId: event.eventId },
                        },
                        'Interrupted from UNCERTAIN'
                    );
                case 'CANCEL_TASK':
                    return transition({
                        kind: 'IDLE',
                        ctx: { ...prev.ctx, taskId: null }
                    }, 'Task cancelled');
                case 'SYSTEM_DETECTS_ARRIVAL':
                    if (prev.ctx.confidence >= THRESHOLDS.CONFIRM_GATE || prev.ctx.motion === 'stopped') {
                        return transition(
                            {
                                kind: 'CONFIRM_REQUIRED',
                                ctx: { ...prev.ctx, pendingConfirm: true },
                                pending: { reason: 'Arrival detected' }
                            },
                            'Arrival detected while UNCERTAIN'
                        );
                    }
                    break;
            }
            break;

        case 'CONFIRM_REQUIRED':
            switch (event.type) {
                case 'USER_CONFIRM':
                    const confirmEffects: Effect[] = [
                        {
                            type: 'SCHEDULE_TIMER',
                            timerId: 'ack-timer',
                            ms: 800,
                            event: { type: 'COMPLETE_ACK', eventId: 'ack-' + event.eventId, at: 0 }
                        }
                    ];
                    // We need to merge with transition logic, but transition() helper handles effects internally.
                    // Let's manually constructing the return to include the effect.

                    const nextState: MachineState = {
                        kind: 'CONFIRMED',
                        ctx: { ...prev.ctx, pendingConfirm: false, lastEventId: event.eventId },
                        completedAt: event.at
                    };

                    effects.push(...confirmEffects);
                    return transition(nextState, 'User confirmed');
                case 'USER_REJECT':
                    return transition(
                        {
                            kind: 'UNCERTAIN',
                            ctx: { ...prev.ctx, pendingConfirm: false }
                        },
                        'User rejected'
                    );
                case 'CONFIDENCE_UPDATE':
                    if (event.value < THRESHOLDS.CONF_LOW) {
                        return transition(
                            {
                                kind: 'UNCERTAIN',
                                ctx: { ...prev.ctx, confidence: event.value, pendingConfirm: false }
                            },
                            'Confidence dropped during confirmation'
                        );
                    }
                    break;
                case 'INTERRUPT':
                    return transition(
                        {
                            kind: 'INTERRUPTED',
                            ctx: { ...prev.ctx, pendingConfirm: true },
                            interruption: { kind: event.kind, at: event.at, snapshotId: event.eventId },
                        },
                        'Interrupted from CONFIRM_REQUIRED'
                    );
                case 'CANCEL_TASK':
                    return transition({
                        kind: 'IDLE',
                        ctx: { ...prev.ctx, taskId: null }
                    }, 'Task cancelled');
            }
            break;

        case 'INTERRUPTED':
            if (event.type === 'RESUME') {
                const { ctx } = prev;
                if (ctx.taskId) {
                    if (ctx.pendingConfirm) {
                        return transition(
                            { kind: 'CONFIRM_REQUIRED', ctx, pending: { reason: 'Resumed with pending confirm' } },
                            'Resumed to CONFIRM_REQUIRED'
                        );
                    } else if (ctx.confidence < THRESHOLDS.CONF_LOW) {
                        return transition({ kind: 'UNCERTAIN', ctx }, 'Resumed to UNCERTAIN');
                    } else {
                        return transition({ kind: 'ACTIVE', ctx }, 'Resumed to ACTIVE');
                    }
                } else {
                    return transition({ kind: 'IDLE', ctx }, 'Resumed to IDLE');
                }
            }
            break;

        case 'CONFIRMED':
            if (event.type === 'COMPLETE_ACK') {
                return transition({ kind: 'IDLE', ctx: { ...prev.ctx, taskId: null } }, 'Confirmed and acknowledged');
            }
            break;
    }

    // Default: if no transition matched, return previous state but update lastEventId (noop)
    if (prev.ctx.lastEventId !== event.eventId) {
        // We log ignored events too for debugging
        effects.push({
            type: 'LOG_TRANSITION',
            entry: {
                at: event.at,
                prev: prev.kind,
                next: prev.kind,
                eventType: event.type,
                summary: 'Event ignored or no-op',
            },
        });
        // We also persist on every event? The spec says "every transition (recommended)".
        // Let's stick to persisting when we touch the state.
        // But we MUST update lastEventId to prevent reprocessing.
        return { next: { ...prev, ctx: { ...prev.ctx, lastEventId: event.eventId } }, effects };
    }

    return { next: prev, effects: [] };
}

function len(arr: any[]) { return arr.length; } // Helper
