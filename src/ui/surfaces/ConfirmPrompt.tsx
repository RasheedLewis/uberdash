import { motion } from 'framer-motion';
import { Event } from '../../core/machine/types';

interface ConfirmPromptProps {
    dispatch: (event: Event) => void;
}

export function ConfirmPrompt({ dispatch }: ConfirmPromptProps) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 flex items-center justify-center bg-black/40 z-50"
        >
            <div className="bg-white p-6 rounded-lg shadow-xl max-w-sm w-full text-center space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Confirm arrival</h2>

                <div className="flex flex-col gap-3">
                    <button
                        onClick={() => dispatch({ type: 'USER_CONFIRM', at: Date.now(), eventId: '' })}
                        className="w-full py-4 bg-black text-white font-semibold rounded-md active:scale-95 transition-transform"
                    >
                        Confirm
                    </button>
                    <button
                        onClick={() => dispatch({ type: 'USER_REJECT', at: Date.now(), eventId: '' })}
                        className="w-full py-3 text-gray-500 font-medium active:text-gray-900 transition-colors"
                    >
                        Not yet
                    </button>
                </div>
            </div>
        </motion.div>
    );
}
