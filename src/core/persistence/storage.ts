import { MachineState } from '../machine/types';
import { Snapshot } from '../machine/effects';
import { INITIAL_STATE } from '../machine/constants';

const STORAGE_KEY = 'task-continuity-probe:snapshot:v1';

export function saveSnapshot(snapshot: Snapshot): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (e) {
        console.error('Failed to save snapshot', e);
    }
}

export function loadSnapshot(): MachineState {
    if (typeof window === 'undefined') return INITIAL_STATE;

    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return INITIAL_STATE;

        const snapshot = JSON.parse(raw) as Snapshot;

        // Basic validation
        if (snapshot.version !== 1 || !snapshot.state || !snapshot.state.kind) {
            return INITIAL_STATE;
        }

        return snapshot.state;
    } catch (e) {
        console.error('Failed to load snapshot', e);
        return INITIAL_STATE;
    }
}

export function clearSnapshot(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY);
}
