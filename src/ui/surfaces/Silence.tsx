
interface SilenceProps {
    active?: boolean;
}

export function Silence({ active }: SilenceProps) {
    if (!active) return null;

    return (
        <div className="absolute bottom-8 right-96">
            <span className="text-zinc-400 font-medium text-sm tracking-wider uppercase">
                Active
            </span>
        </div>
    );
}
