export type Ctx = {
    taskId: string | null;
    confidence: number; // 0..1
    motion: 'moving' | 'stopped';
    lastStableState: 'ACTIVE' | 'UNCERTAIN' | null;
    pendingConfirm: boolean;
    lastEventId: string | null;
    interruption?: {
        kind: 'soft' | 'hard';
        at: number;
        snapshotId: string;
    };
};

export type MachineState =
    | { kind: 'IDLE'; ctx: Ctx }
    | { kind: 'ACTIVE'; ctx: Ctx }
    | { kind: 'UNCERTAIN'; ctx: Ctx }
    | { kind: 'CONFIRM_REQUIRED'; ctx: Ctx; pending: { reason: string } }
    | { kind: 'CONFIRMED'; ctx: Ctx; completedAt: number }
    | { kind: 'INTERRUPTED'; ctx: Ctx; interruption: { kind: 'soft' | 'hard'; at: number; snapshotId: string } };

export type Event =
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
