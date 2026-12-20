import type { CSSProperties, ReactNode } from "react";
interface GlassCardProps {
    children: ReactNode;
    className?: string;
    blur?: number;
    tint?: string;
    style?: CSSProperties;
}

export function GlassCard({
    children,
    className = "",
    blur = 16,
    tint = "rgba(255, 255, 255, 0.14)",
    style,
}: GlassCardProps) {
    return (
        <div
            className={`rounded-2xl border border-white/25 p-6 shadow-xl ${className}`}
            style={{
                backgroundColor: tint,
                backdropFilter: `blur(${blur}px) saturate(140%)`,
                WebkitBackdropFilter: `blur(${blur}px) saturate(140%)`,
                ...style,
            }}
        >
            {children}
        </div>
    );
}