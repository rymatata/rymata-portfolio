"use client";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { ParallaxNet } from "@/components/layout/ParallaxNet";
import { getBackground } from "@/lib/data/route-bg";
import { cancelMorph, startMorph } from "@/lib/net-morph";

// Gradients can't animate, so the layers stay stacked and fade with opacity instead
const fadeLayer = "absolute inset-0 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none";

export function RouteBackground() {
    const pathname = usePathname();
    const { gradient, net } = getBackground(pathname);
    const previousRef = useRef(pathname);

    // Net morph: the net leaving for a route that gathers it (About) converges into that page's headshot instead of fading; any other route change ends a morph still running
    //* A layout effect, and RouteBackground sits ahead of the page in the root layout, so this runs before anything on the new page measures it:
    //*   the page's first styles already see data-morph, so nothing the morph hides ever starts out visible and fades away
    useLayoutEffect(() => {
        const previous = previousRef.current;
        if (previous === pathname) return;
        previousRef.current = pathname;

        const from = getBackground(previous).net;
        if (from && getBackground(pathname).gather) startMorph(from);
        else cancelMorph();
    }, [pathname]);

    return (
        // Base layer: always visible, shown alone for the "default" gradient
        <div
            aria-hidden
            className="fixed inset-0 -z-10 bg-default"
        >
            {/* "dark" gradient : "default" pre-darkened by 55% black as its own OKLAB gradient */}
            <div className={`${fadeLayer} bg-default-dark ${gradient === "dark" ? "opacity-100" : "opacity-0"}`} />

            {/* "about" gradient */}
            <div className={`${fadeLayer} bg-about ${gradient === "about" ? "opacity-100" : "opacity-0"}`} />

            {/* Nets : One WebGL net per variant over the gradients, all drawing one shared spin and camera; each draws only while shown */}
            {/** Home <-> Projects/Resume crossfades the two nets in lockstep from where the last one was; Projects <-> Resume keeps the same net running **/}
            {/** Home/Projects/Resume -> About keeps the leaving net drawn through the morph's gather, pulling its points into the headshot as they fade out on the morph's Net Fade knobs (morph-net-fade); the gradients above crossfade as usual **/}
            <ParallaxNet
                variant="default"
                active={net === "default"}
                className={fadeLayer}
            />
            <ParallaxNet
                variant="dark"
                active={net === "dark"}
                className={fadeLayer}
            />
        </div>
    );
}
