
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

export function Confirmed() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center pointer-events-none"
        >
            <div className="flex flex-col items-center gap-2">
                <div className="p-3 bg-zinc-900 rounded-full border border-zinc-800">
                    <Check className="w-6 h-6 text-zinc-500" />
                </div>
                <span className="text-zinc-600 text-sm font-medium tracking-wide">Confirmed</span>
            </div>
        </motion.div>
    );
}
