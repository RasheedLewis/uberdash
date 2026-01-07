import { MachineState } from '../../core/machine/types';
import { LogEntry } from '../../core/machine/effects';

interface DebugOverlayProps {
    state: MachineState;
    logs: LogEntry[];
}

export function DebugOverlay({ state, logs }: DebugOverlayProps) {
    const lastLog = logs[logs.length - 1];

    return (
        <div className="fixed top-4 left-4 bg-black/80 text-green-400 p-4 rounded text-xs font-mono max-w-sm pointer-events-none z-[100]">
            <div className="space-y-2">
                <div>
                    <span className="text-gray-500">STATE:</span>{' '}
                    <span className="font-bold text-white">{state.kind}</span>
                </div>

                <div>
                    <span className="text-gray-500">CONFIDENCE:</span>{' '}
                    {state.ctx.confidence.toFixed(2)}
                </div>

                <div>
                    <span className="text-gray-500">MOTION:</span>{' '}
                    {state.ctx.motion}
                </div>

                {state.ctx.taskId && (
                    <div>
                        <span className="text-gray-500">TASK:</span>{' '}
                        {state.ctx.taskId}
                    </div>
                )}

                {('pending' in state) && (
                    <div>
                        <span className="text-gray-500 text-yellow-400">PENDING CONFIRM</span>
                    </div>
                )}

                {('interruption' in state) && (
                    <div>
                        <span className="text-gray-500 text-red-400">INTERRUPTED ({state.interruption?.kind})</span>
                    </div>
                )}

                <div className="pt-2 border-t border-white/20">
                    <div className="text-gray-500 mb-1">LAST TRANSITION:</div>
                    {lastLog ? (
                        <div>
                            <div className="text-white">{lastLog.prev} → {lastLog.next}</div>
                            <div className="text-gray-400">{lastLog.eventType}</div>
                            <div className="text-gray-500 italic">{lastLog.summary}</div>
                        </div>
                    ) : (
                        <div className="text-gray-600">None</div>
                    )}
                </div>
            </div>
        </div>
    );
}
