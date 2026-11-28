"use client";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { watchBanner, type BannerSide } from "@/lib/banner-exit";

// Nothing to listen for: whether React is hydrating only ever differs between that render and the ones after it
const noSubscribe = () => () => {};

// Lets a corner banner slide off its page and back again
//   Leaving : as its page unmounts, a copy of it slides back out its side, over the next page (lib/banner-exit.ts)
//   Return  : mounted by a route change, it plays its entrance again (banner-arrive: in BannerText); the page's own load leaves that to the first-load intro
// A layout effect, so its cleanup runs as the page unmounts, while the banner is still in place to be copied
// contents : the wrapper adds no box, so the banner keeps its corner
export function BannerExit({ place, side, children }: { place: string; side: BannerSide; children: React.ReactNode }) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const hydrating = useSyncExternalStore(noSubscribe, () => false, () => true);  // React reads the server's answer only while hydrating the loaded page
    const [arriving, setArriving] = useState(!hydrating);                          // Kept from the first render, and dropped once the entrance ends

    useLayoutEffect(() => {
        const banner = wrapperRef.current?.firstElementChild;
        if (!(banner instanceof HTMLElement)) return;
        return watchBanner(banner, place, side);
    }, [place, side]);

    // Dropping the mark hands the banner's animation back to its accent clock, just as the first-load intro ending does
    //* Only the banner's own animation counts: its entrance, as the accent clock never ends
    function endArrival(event: React.AnimationEvent<HTMLDivElement>) {
        if (event.target === event.currentTarget.firstElementChild) setArriving(false);
    }

    return (
        <div
            ref={wrapperRef}
            className="contents"
            data-banner-arrive={arriving ? "" : undefined}
            onAnimationEnd={endArrival}
        >
            {children}
        </div>
    );
}
