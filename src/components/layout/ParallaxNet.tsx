"use client";
import { useEffect, useRef, useState } from "react";
import { useNetMorph } from "@/lib/hooks/useNetMorph";
import { netGather } from "@/lib/net-morph";
import type { NetRenderer } from "@/lib/parallax-net/renderer";
import type { NetVariant } from "@/lib/parallax-net/scene";

// The renderer reads the net's color back from the canvas' CSS color, so each variant styles it with its own token
const netColor = {
    default: "text-parallax-net",
    dark:    "text-parallax-net-dark",
} as const satisfies Record<NetVariant, string>;

// WebGL net layer of RouteBackground: Vanta NET redrawn on a bare canvas, one instance per variant
// Every variant draws one shared motion, so the net fading in picks up the spin and camera exactly where the last one was
// The renderer is imported on the first visit and then kept, so pages without the net never download it and coming back resumes the same net
// Leaving for About, the net stays drawn through the net morph's gather, pulling its points into the headshot as they fade out on the morph's Net Fade knobs (morph-net-fade)
export function ParallaxNet({ variant, active, className }: { variant: NetVariant; active: boolean; className: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rendererRef = useRef<NetRenderer | null>(null);
    const [ready, setReady] = useState(false);  // Hidden until a renderer exists; without WebGL2 only the gradient shows
    const morph = useNetMorph();
    const gathering = morph.phase === "gather" && morph.from === variant;
    const shown = active || gathering;          // Drawn and visible

    // Leads the shared motion while its route shows this net
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!active || !canvas) return;
        let cancelled = false;

        if (rendererRef.current) {
            rendererRef.current.play();
        } else {
            // Own chunk, fetched only once a route with the net is shown; shared by both variants
            import("@/lib/parallax-net/renderer").then(({ createNetRenderer }) => {
                if (cancelled) return;
                rendererRef.current = createNetRenderer(canvas, variant);
                rendererRef.current?.play();
                setReady(rendererRef.current !== null);
            });
        }

        // Hands the motion to the next net but keeps drawing it, so both canvases show the same frame through the crossfade, and a gather starts from where the net was
        return () => {
            cancelled = true;
            rendererRef.current?.pause();
        };
    }, [active, variant]);

    // Pulls the points into the About headshot as the gather runs; the morph's timer hands them back by itself, played back if the route changes again mid-gather
    useEffect(() => {
        if (gathering) rendererRef.current?.gather(netGather);
    }, [gathering]);

    // A morph cut short for a route without this net: a fade still waiting out its delay starts at once, as the route's crossfade would, instead of holding the net up over the new page
    //* Needed because the cut leaves the fade's end value at 0, so the browser keeps the running transition, delay and all, rather than starting a new one
    //* Runs as every morph ends too, where it's harmless: the points are held behind the photo by then, and a crossfade has no delay to skip
    useEffect(() => {
        const canvas = canvasRef.current;
        if (morph.phase || active || !canvas) return;

        for (const fade of canvas.getAnimations()) {
            const delay = fade.effect?.getTiming().delay ?? 0;
            if (typeof fade.currentTime === "number" && fade.currentTime < delay) fade.currentTime = delay;
        }
    }, [morph.phase, active]);

    // Once hidden, stops drawing and frees the canvas' GPU memory as the fade-out ends; showing again mid-fade cancels it, rejecting the promise
    // A finished gather fades out here too, its points still held on the anchor behind the photo, until the morph's fade ends
    useEffect(() => {
        const canvas = canvasRef.current;
        const renderer = rendererRef.current;
        if (shown || !canvas || !renderer) return;
        let live = true;

        Promise.all(canvas.getAnimations().map((animation) => animation.finished)).then(
            () => {
                if (live) renderer.release();
            },
            () => {},
        );

        return () => {
            live = false;
        };
    }, [shown]);

    // RouteBackground never unmounts in production; this covers dev remounts (Fast Refresh, Strict Mode)
    useEffect(
        () => () => {
            rendererRef.current?.destroy();
            rendererRef.current = null;
        },
        [],
    );

    // size-full : A canvas doesn't stretch to its insets like a div, it would size to its pixel buffer instead
    // intro:opacity-0 : Held back through the first-load intro (the renderer still loads behind it); IntroGate's release starts the usual fade
    // morph:morph-net-fade : Through a net morph, fades the points and lines out on the Net Fade knobs from the gather's first frame, while the gather still draws them; the net not leaving is already hidden, so only the leaving one fades
    return (
        <canvas
            ref={canvasRef}
            className={`${className} size-full ${netColor[variant]} morph:morph-net-fade ${shown && ready ? "opacity-100 intro:opacity-0" : "opacity-0"}`}
        />
    );
}
