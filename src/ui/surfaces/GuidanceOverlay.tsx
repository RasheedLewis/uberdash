import { motion } from 'framer-motion';

export function GuidanceOverlay() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="fixed top-1/2 right-96 -translate-y-1/2 pr-4 pointer-events-none"
        >
            {/* Abstract Wedge - Scarlet */}
            <svg width="24" height="48" viewBox="0 0 24 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M24 0L0 24L24 48V0Z" fill="#E11900" />
            </svg>
        </motion.div>
    );
}

