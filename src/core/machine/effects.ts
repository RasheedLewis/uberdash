import { Event, MachineState } from './types';

export type Snapshot = {
    version: 1;
    state: MachineState;
    savedAt: number;
};

export type LogEntry = {
    at: number;
    prev: MachineState['kind'];
    next: MachineState['kind'];
    eventType: Event['type'];
    summary: string;
};

export type Effect =
    | { type: 'PERSIST_SNAPSHOT'; snapshot: Snapshot }
    | { type: 'LOG_TRANSITION'; entry: LogEntry }
    | { type: 'SCHEDULE_TIMER'; ms: number; timerId: string; event: Event }
    | { type: 'CANCEL_TIMER'; timerId: string };
