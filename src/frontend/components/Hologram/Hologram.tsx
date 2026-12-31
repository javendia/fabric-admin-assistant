import { useEffect, useRef } from "react";
import type { AssistantState } from "../../types.js";
import { createHologram, type HologramInstance } from "./createHologram.js";
import fabricLogo from "./fabric-logo.svg";

interface HologramProps {
    mode?: AssistantState;
    className?: string;
}

export function Hologram({ mode = 'idle', className }: HologramProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const hologramRef = useRef<HologramInstance | null>(null);

    useEffect(() => {
        if (!canvasRef.current) return;
        const hologram = createHologram(canvasRef.current, { logo: fabricLogo });
        hologramRef.current = hologram;
        
        return () => {
            hologram.destroy();
            hologramRef.current = null;
        };
    }, []);

    useEffect(() => {
        hologramRef.current?.setMode(mode);
    }, [mode])

    return <canvas ref={canvasRef} className={className} />;
}