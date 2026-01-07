import { Ctx, MachineState } from './types';

export const THRESHOLDS = {
    CONF_LOW: 0.55,
    CONF_HIGH: 0.70,
    CONFIRM_GATE: 0.85,
};

export const INITIAL_CONTEXT: Ctx = {
    taskId: null,
    confidence: 1.0,
    motion: 'stopped',
    lastStableState: null,
    pendingConfirm: false,
    lastEventId: null,
};

export const INITIAL_STATE: MachineState = {
    kind: 'IDLE',
    ctx: INITIAL_CONTEXT,
};
