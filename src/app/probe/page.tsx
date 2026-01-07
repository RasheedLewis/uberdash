"use client";

import { useMachine } from '../../hooks/useMachine';
import { Silence } from '../../ui/surfaces/Silence';
import { GuidanceOverlay } from '../../ui/surfaces/GuidanceOverlay';
import { ConfirmPrompt } from '../../ui/surfaces/ConfirmPrompt';
import { Confirmed } from '../../ui/surfaces/Confirmed';
import { DebugOverlay } from '../../ui/surfaces/DebugOverlay';
import { ProbeShell } from '../../ui/layout/ProbeShell';
import { useEffect, useState } from 'react';
import { getLogs, subscribeToLogs } from '../../core/instrumentation/log';
import { LogEntry } from '../../core/machine/effects';

export default function ProbePage() {
    const { state, dispatch, isHydrated, reset } = useMachine();
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [showDebug, setShowDebug] = useState(false);

    // Subscribe to logs
    useEffect(() => {
        setLogs(getLogs());
        const unsubscribe = subscribeToLogs(() => {
            setLogs(getLogs());
        });
        return unsubscribe;
    }, []);

    // Hydration check
    if (!isHydrated) return null;



    return (
        <main className="w-full h-screen bg-zinc-950 relative overflow-hidden">
            {/* 1. The System Surface */}
            <div className="absolute inset-0 z-10 pointer-events-none">
                {/* We need pointer-events-auto for interactive elements inside the surface */}
                <div className="w-full h-full [&>*]:pointer-events-auto">
                    {state.kind === 'CONFIRM_REQUIRED' ? (
                        <ConfirmPrompt dispatch={dispatch} />
                    ) : state.kind === 'UNCERTAIN' ? (
                        <GuidanceOverlay />
                    ) : state.kind === 'CONFIRMED' ? (
                        <Confirmed />
                    ) : (
                        <Silence active={state.kind === 'ACTIVE'} />
                    )}
                </div>
            </div>

            {/* 2. Debug Overlay (Dev Only) */}
            {showDebug && <DebugOverlay state={state} logs={logs} />}

            {/* 3. Probe Shell (Test Harness) */}
            <ProbeShell
                state={state}
                dispatch={dispatch}
                reset={reset}
                showDebug={showDebug}
                setShowDebug={setShowDebug}
            />
        </main>
    );
}
