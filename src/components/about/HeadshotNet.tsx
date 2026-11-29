"use client";
import { useEffect, useRef, useState } from "react";
import { anchorMorph, headshotGather } from "@/lib/net-morph";
import type { FlatNetRenderer } from "@/lib/parallax-net/flat-renderer";

// WebGL net behind the About headshot: Vanta NET flattened to 2D, looping in place and gliding with the pointer
// Its own renderer and clock, apart from RouteBackground's nets, so neither disturbs the other through a page change
// Net morph: its band is the spot a route net leaving for About gathers into; meanwhile its own points wait gathered behind the photo, then spread out to their homes
export function HeadshotNet({ className }: { className: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [ready, setReady] = useState(false);  // Hidden until a renderer exists; without WebGL2 only the photo shows

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        let cancelled = false;
        let renderer: FlatNetRenderer | null = null;
        const unanchor = anchorMorph(canvas);  // The band's center is the photo's, where a gathering route net aims

        // Own chunk, fetched only on About
        import("@/lib/parallax-net/flat-renderer").then(({ createFlatNetRenderer }) => {
            if (cancelled) return;
            renderer = createFlatNetRenderer(canvas);
            // Follows a morph that's running; with none, its amount is already null, so the net loops as usual from the next frame
            renderer?.gather(headshotGather);
            setReady(renderer !== null);
        });

        return () => {
            cancelled = true;
            unanchor();
            renderer?.destroy();
        };
    }, []);

    // size-full : A canvas doesn't stretch to its insets like a div, it would size to its pixel buffer instead
    // morph-gather:opacity-0 : Hidden through the morph's gather, while the photo still rises in over the points gathered behind it
    // morph:transition-none : Shows at once as the spread starts, its points still behind the photo, rather than fading in as they spread
    // reveal-after leave:opacity-0 leave:scroll-leave : Through a scroll leave, fades out on the leave's timing as its band's second beat, since it spread after the photo rose, so it goes first and the photo follows
    return (
        <canvas
            ref={canvasRef}
            aria-hidden
            className={`${className} pointer-events-none size-full text-parallax-net-about transition-opacity duration-500 ease-in-out motion-reduce:transition-none morph-gather:opacity-0 morph:transition-none reveal-after leave:opacity-0 leave:scroll-leave ${ready ? "opacity-100" : "opacity-0"}`}
        />
    );
}
