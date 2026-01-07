import { MachineState, Event } from '../../core/machine/types';
import clsx from 'clsx';
import { RotateCcw, Play, X, Zap, Pause, Activity, Eye, EyeOff } from 'lucide-react';

type DistributiveOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never;

interface ProbeShellProps {
    state: MachineState;
    dispatch: (event: DistributiveOmit<Event, 'eventId' | 'at'>) => void;
    reset: () => void;
    showDebug: boolean;
    setShowDebug: (show: boolean) => void;
}

export function ProbeShell({ state, dispatch, reset, showDebug, setShowDebug }: ProbeShellProps) {
    const isIdle = state.kind === 'IDLE';
    const isInterrupted = state.kind === 'INTERRUPTED';

    return (
        <div className="fixed top-0 right-0 h-full w-80 bg-gray-50 border-l border-gray-200 overflow-y-auto p-4 flex flex-col gap-8 shadow-xl z-[90]">
            {/* Header */}
            <div>
                <h1 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-1">Probe Controls</h1>
                <div className="text-xs text-gray-500 font-mono">v1.0.0</div>
            </div>

            {/* 1. Task Controls */}
            <section className="space-y-3">
                <h2 className="text-xs font-bold uppercase text-gray-400">Task</h2>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        disabled={!isIdle}
                        onClick={() => dispatch({ type: 'START_TASK', taskId: 'order-123' })}
                        className={clsx(
                            "flex items-center justify-center gap-2 px-3 py-2 rounded border text-sm font-medium transition-colors",
                            isIdle ? "bg-white border-gray-300 hover:bg-gray-100 text-gray-700" : "bg-gray-100 border-gray-100 text-gray-300 cursor-not-allowed"
                        )}
                    >
                        <Play size={14} /> Start
                    </button>
                    <button
                        disabled={isIdle}
                        onClick={() => dispatch({ type: 'CANCEL_TASK' })}
                        className={clsx(
                            "flex items-center justify-center gap-2 px-3 py-2 rounded border text-sm font-medium transition-colors",
                            !isIdle ? "bg-white border-gray-300 hover:bg-gray-100 text-gray-700" : "bg-gray-100 border-gray-100 text-gray-300 cursor-not-allowed"
                        )}
                    >
                        <X size={14} /> Cancel
                    </button>
                </div>
                <button
                    onClick={reset}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-sm font-medium transition-colors"
                >
                    <RotateCcw size={14} /> Reset System
                </button>
            </section>

            {/* 2. Signal Inputs */}
            <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase text-gray-400">Signals</h2>

                {/* Confidence */}
                <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium text-gray-600">
                        <span>Confidence</span>
                        <span className="font-mono">{state.ctx.confidence.toFixed(2)}</span>
                    </div>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={state.ctx.confidence}
                        onChange={(e) => dispatch({ type: 'CONFIDENCE_UPDATE', value: parseFloat(e.target.value) })}
                        className="w-full cursor-pointer accent-black"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                        <span>0.0</span>
                        <span>0.55</span>
                        <span>0.70</span>
                        <span>1.0</span>
                    </div>
                </div>

                {/* Motion */}
                <div className="space-y-2">
                    <div className="text-xs font-medium text-gray-600">Motion</div>
                    <div className="flex bg-gray-200 rounded p-1">
                        <button
                            onClick={() => dispatch({ type: 'MOTION_UPDATE', value: 'stopped' })}
                            className={clsx(
                                "flex-1 py-1 text-xs font-medium rounded transition-all",
                                state.ctx.motion === 'stopped' ? "bg-white shadow text-black" : "text-gray-500 hover:text-gray-700"
                            )}
                        >
                            Stopped
                        </button>
                        <button
                            onClick={() => dispatch({ type: 'MOTION_UPDATE', value: 'moving' })}
                            className={clsx(
                                "flex-1 py-1 text-xs font-medium rounded transition-all",
                                state.ctx.motion === 'moving' ? "bg-white shadow text-black" : "text-gray-500 hover:text-gray-700"
                            )}
                        >
                            Moving
                        </button>
                    </div>
                </div>

                {/* Arrival Trigger */}
                <button
                    onClick={() => dispatch({ type: 'SYSTEM_DETECTS_ARRIVAL' })}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium transition-colors text-gray-700"
                >
                    <Activity size={14} /> Trigger Arrival
                </button>
            </section>

            {/* 3. Interruption Controls */}
            <section className="space-y-3">
                <h2 className="text-xs font-bold uppercase text-gray-400">Interruption</h2>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        disabled={isInterrupted}
                        onClick={() => dispatch({ type: 'INTERRUPT', kind: 'soft' })}
                        className="flex flex-col items-center justify-center gap-1 p-2 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Pause size={14} className="text-gray-500" />
                        <span className="text-xs font-medium text-gray-700">Soft</span>
                    </button>
                    <button
                        disabled={isInterrupted}
                        onClick={() => dispatch({ type: 'INTERRUPT', kind: 'hard' })}
                        className="flex flex-col items-center justify-center gap-1 p-2 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Zap size={14} className="text-gray-500" />
                        <span className="text-xs font-medium text-gray-700">Hard</span>
                    </button>
                </div>

                {isInterrupted && (
                    <button
                        onClick={() => dispatch({ type: 'RESUME', kind: 'soft' })} // Kind doesn't matter for resume event really
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-black text-white hover:bg-gray-800 text-sm font-medium transition-colors"
                    >
                        <Play size={14} /> Resume App
                    </button>
                )}
            </section>

            {/* 4. Debug Toggles */}
            <section className="space-y-3 pt-4 border-t border-gray-200">
                <h2 className="text-xs font-bold uppercase text-gray-400">Debug</h2>
                <button
                    onClick={() => setShowDebug(!showDebug)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium transition-colors text-gray-700"
                >
                    <span className="flex items-center gap-2">
                        {showDebug ? <Eye size={14} /> : <EyeOff size={14} />}
                        Overlay
                    </span>
                    <span className={clsx("w-2 h-2 rounded-full", showDebug ? "bg-green-500" : "bg-gray-300")} />
                </button>
            </section>

        </div>
    );
}
