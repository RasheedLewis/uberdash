import { useEffect, useState, useRef, useCallback } from 'react';
import { MachineState, Event } from '../core/machine/types';
import { reduce } from '../core/machine/reducer';
import { INITIAL_STATE } from '../core/machine/constants';
import { loadSnapshot, saveSnapshot, clearSnapshot } from '../core/persistence/storage';
import { addLogEntry } from '../core/instrumentation/log';
import { Effect } from '../core/machine/effects';

export function useMachine() {
    const [state, setState] = useState<MachineState>(INITIAL_STATE);
    const [isHydrated, setIsHydrated] = useState(false);
    const timers = useRef<Record<string, NodeJS.Timeout>>({});

    // Hydrate on mount
    useEffect(() => {
        const loaded = loadSnapshot();
        setState(loaded);
        setIsHydrated(true);
    }, []);

    const runEffects = useCallback((effects: Effect[]) => {
        effects.forEach(effect => {
            switch (effect.type) {
                case 'PERSIST_SNAPSHOT':
                    saveSnapshot(effect.snapshot);
                    break;
                case 'LOG_TRANSITION':
                    addLogEntry(effect.entry);
                    break;
                case 'SCHEDULE_TIMER':
                    if (timers.current[effect.timerId]) {
                        clearTimeout(timers.current[effect.timerId]);
                    }
                    timers.current[effect.timerId] = setTimeout(() => {
                        dispatch(effect.event);
                    }, effect.ms);
                    break;
                case 'CANCEL_TIMER':
                    if (timers.current[effect.timerId]) {
                        clearTimeout(timers.current[effect.timerId]);
                        delete timers.current[effect.timerId];
                    }
                    break;
            }
        });
    }, []);

    const dispatch = useCallback((partialEvent: Omit<Event, 'eventId' | 'at'>) => {
        const event: Event = {
            ...partialEvent,
            eventId: crypto.randomUUID(),
            at: Date.now(),
        } as Event;

        setState(prev => {
            const { next, effects } = reduce(prev, event);
            // Run effects asynchronously (after render logic, though here we call immediately since they are side effects)
            // Ideally use useEffect for effects, but for this synchronous reducer pattern, running here is fine
            // provided they don't trigger immediate state updates synchronously in a loop.
            // Timers invoke dispatch which schedules state update.
            // Persistence/Log are sync/external.

            // We run effects immediately.
            runEffects(effects);

            return next;
        });
    }, [runEffects]);

    const reset = useCallback(() => {
        clearSnapshot();
        setState(INITIAL_STATE);
    }, []);

    return { state, dispatch, isHydrated, reset };
}
