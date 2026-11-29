import { useCallback, useEffect, useRef, useState } from "react";
import { morphing, subscribeMorph } from "@/lib/net-morph";
import { leaving, subscribeLeave } from "@/lib/scroll-leave";

// Hands one ScrollReveal part to the spy: onReveal runs once, on the first frame its top has risen to the trigger line or the page can't scroll any further; returns the cleanup
export type RevealOnScroll = (element: Element, onReveal: () => void) => () => void;

// Which section the page has scrolled to, for ScrollNet, and which of its ScrollReveal parts the scroll has reached
//   current: the last section whose top has risen to the trigger line (--scroll-reveal-line down the window); the last one too once the page can't scroll any further, so a short final section still counts
//   reveal: registers a part; each measure reveals every waiting part whose top has risen to the same line, or all of them once the page can't scroll any further, so a short final part still shows
//     A part leaves the spy as it reveals, so one revealed once stays revealed for the visit, and the parts already shown cost nothing to measure
//     Held through a net morph, so nothing reveals until the headshot net has spread out, however far the window reaches
//     Held through a scroll leave too, so scrolling while the page fades out reveals nothing new
// Measured at most once a frame: on scroll, on resize, whenever the page's height changes, as late fonts and images push the sections down, whenever a part registers,
//   as a net morph changes phase or ends, and as a scroll leave starts or is cancelled
// State is only set inside those frames, never during the effect itself
//* sections must keep one identity across renders, like the page data it comes from; a new array every render would restart the spy
export function useScrollSpy(sections: readonly { id: string }[]): { current: number; reveal: RevealOnScroll } {
    const [current, setCurrent] = useState(0);
    const waiting = useRef(new Map<Element, () => void>());  // Parts the scroll hasn't reached yet, each with its reveal
    // The running spy's frame request; a no-op until its effect starts, whose first measure takes in every part registered before it
    const request = useRef(() => {});

    // One function for the whole visit, so the context holding it never changes
    const reveal = useCallback<RevealOnScroll>((element, onReveal) => {
        waiting.current.set(element, onReveal);
        request.current();  // A part that mounts later, already past the line, reveals on the next frame
        return () => {
            waiting.current.delete(element);
        };
    }, []);

    useEffect(() => {
        const root = document.documentElement;
        const elements = sections.map(({ id }) => document.getElementById(id));
        const parts = waiting.current;
        let frameId = 0;

        function measure() {
            frameId = 0;
            // Read on every measure, so retuning the line in globals.css applies from the next scroll; registered, so it always reads back as a percentage
            const line = (parseFloat(getComputedStyle(root).getPropertyValue("--scroll-reveal-line")) / 100) * window.innerHeight;
            const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 1;

            let next = 0;
            elements.forEach((element, i) => {
                if (element && element.getBoundingClientRect().top <= line) next = i;
            });
            if (atEnd) next = elements.length - 1;
            setCurrent(next);

            // Waits out a net morph or a scroll leave; the morph's end, or the leave's cancel, measures again at once
            if (morphing() || leaving()) return;

            // Same line and same end as the sections; each reveal only queues its part's render, so every read here stays on the one layout
            for (const [element, onReveal] of parts) {
                if (atEnd || element.getBoundingClientRect().top <= line) {
                    parts.delete(element);
                    onReveal();
                }
            }
        }

        function requestMeasure() {
            frameId ||= requestAnimationFrame(measure);
        }

        request.current = requestMeasure;
        const resizeObserver = new ResizeObserver(requestMeasure);
        resizeObserver.observe(root);  // Reports right away, so the first measure lands on the first frame
        window.addEventListener("scroll", requestMeasure, { passive: true });
        window.addEventListener("resize", requestMeasure, { passive: true });
        const unsubscribeMorph = subscribeMorph(requestMeasure);
        const unsubscribeLeave = subscribeLeave(requestMeasure);

        return () => {
            request.current = () => {};
            resizeObserver.disconnect();
            window.removeEventListener("scroll", requestMeasure);
            window.removeEventListener("resize", requestMeasure);
            unsubscribeMorph();
            unsubscribeLeave();
            cancelAnimationFrame(frameId);
        };
    }, [sections]);

    return { current, reveal };
}
