import { LogEntry } from '../machine/effects';

let logs: LogEntry[] = [];
let listeners: Array<() => void> = [];

export function addLogEntry(entry: LogEntry) {
    logs.push(entry);
    notify();
}

export function getLogs(): LogEntry[] {
    return [...logs]; // copy
}

export function clearLogs() {
    logs = [];
    notify();
}

export function subscribeToLogs(callback: () => void) {
    listeners.push(callback);
    return () => {
        listeners = listeners.filter(l => l !== callback);
    };
}

function notify() {
    listeners.forEach(l => l());
}
