"use client";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useScrollSpy, type RevealOnScroll } from "@/lib/hooks/useScrollSpy";
import { SCROLL_NET, SCROLL_NET_SHADE, scrollNetLayout, type ScrollNetLayout, type ScrollNetSection } from "@/lib/scroll-net";
import { mountLeave } from "@/lib/scroll-leave";

// The page's sections, which each ScrollSection reads for its label, and the spy's reveal, which each ScrollReveal hands its element to
const ScrollNetContext = createContext<{ sections: readonly ScrollNetSection[]; reveal: RevealOnScroll } | null>(null);

// The enclosing ScrollSection's gate, which holds its parts back while its lead part (an About title) is still entering
const ScrollGateContext = createContext<Gate | null>(null);

// Holds a section's parts until its lead part's entrances finish
//   hold : a lead part closes the gate as it registers; holding again changes nothing, so a ref attached twice is harmless
//   open : the lead part's entrances have finished; runs every part queued so far, and every later one runs at once
//   after : runs a part's reveal now unless the gate is held and still closed, otherwise queues it for open
// A section with no lead never holds, so its parts reveal as soon as the scroll reaches them
type Gate = { hold: () => void; open: () => void; after: (run: () => void) => void };
function createGate(): Gate {
    let held = false;
    let opened = false;
    const queued: (() => void)[] = [];
    return {
        hold: () => {
            held = true;
        },
        open: () => {
            opened = true;
            queued.splice(0).forEach((run) => run());
        },
        after: (run) => {
            if (held && !opened) queued.push(run);
            else run();
        },
    };
}

// Site scrollbar for pages that scroll, standing in for the hidden native one: one column of the headshot net's dots, a point per section, each drifting in place
// Fixed at the window's left center and as tall as the headshot net (h-scroll-net); the current section's point is lit, the rest rest dimmed (opacity-scroll-point)
// Wraps the page, so each ScrollReveal inside it stays hidden until the scroll first brings it to the same line that lights the points; every entrance and every point's change share scroll-reveal's clock
// Each point links to its section: a click glides there through html's scroll-behavior and moves focus into it, leaving the URL as it is
// Net morph: the column waits hidden until the headshot net has spread out, then slides in from the window's left edge (reveal-from-left); invisible meanwhile, so its hidden points take no clicks
// Scroll leave: marks its page as one with an exit, so a NavLink click first fades the page's content out in reverse reveal order (lib/scroll-leave.ts)
//   The column slides back out to the left with the exit's first step, taking no clicks meanwhile
//* sections must keep one identity across renders, like the page data it comes from
export function ScrollNet({ sections, children }: { sections: readonly ScrollNetSection[]; children: React.ReactNode }) {
    const { current, reveal } = useScrollSpy(sections);

    // A layout effect, so its cleanup lifts an exit's data-leave in the same commit that removes the page, as Back or Forward leave mid-exit, before the next page paints
    useLayoutEffect(() => mountLeave(), []);
    const svgRef = useRef<SVGSVGElement>(null);
    const shadeId = useId();
    const { width, top, spacing } = scrollNetLayout(sections.length);
    const { height, dotRadius, lineWidth } = SCROLL_NET;
    const home = (i: number) => top + i * spacing;
    const share = (length: number) => `${(length / height) * 100}%`;  // A viewBox length as a share of the box's height
    // One value for the visit, so a point lighting re-renders no section or part
    const context = useMemo(() => ({ sections, reveal }), [sections, reveal]);

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        return trackDrift(svg, scrollNetLayout(sections.length));
    }, [sections.length]);

    return (
        <ScrollNetContext value={context}>
            {/* Height from h-scroll-net and width from the column's own ratio, so the svg fills the box exactly */}
            {/* Centered by inset-y-0 and my-auto rather than a translate, leaving translate to its entrance */}
            <nav
                aria-label="Sections"
                className="fixed inset-y-0 left-scroll-net z-10 my-auto h-scroll-net reveal-from-left morph:invisible leave:pointer-events-none"
                style={{ aspectRatio: `${width} / ${height}` }}
            >
                {/* Drawn in text-scroll-net: the lines stroke it and the shading scales it */}
                {/* overflow-visible : keeps the anti-aliased rim of a dot at the far side of its loop */}
                <svg
                    ref={svgRef}
                    aria-hidden
                    viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
                    className="size-full overflow-visible text-scroll-net drop-shadow-scroll-net"
                >
                    <defs>
                        <radialGradient
                            id={shadeId}
                            fx={SCROLL_NET_SHADE.fx}
                            fy={SCROLL_NET_SHADE.fy}
                            cx={SCROLL_NET_SHADE.cx}
                            cy={SCROLL_NET_SHADE.cy}
                            r={SCROLL_NET_SHADE.r}
                        >
                            {/* The attribute's plain net color stands in wherever relative colors aren't supported, leaving a dot unshaded rather than black */}
                            {SCROLL_NET_SHADE.stops.map(({ offset, shade }) => (
                                <stop
                                    key={offset}
                                    offset={offset}
                                    stopColor="currentColor"
                                    style={{ stopColor: `rgb(from currentColor calc(r * ${shade}) calc(g * ${shade}) calc(b * ${shade}))` }}
                                />
                            ))}
                        </radialGradient>
                    </defs>

                    {/* Lines between neighbors run rim to rim, so a dimmed point never shows a line through it; trackDrift carries their ends with the dots */}
                    {sections.slice(1).map((section, i) => (
                        <line
                            key={section.id}
                            x1={0}
                            y1={home(i) + dotRadius}
                            x2={0}
                            y2={home(i + 1) - dotRadius}
                            stroke="currentColor"
                            strokeWidth={lineWidth}
                            vectorEffect="non-scaling-stroke"
                        />
                    ))}

                    {/* Points over the lines, as the nets paint their dots last */}
                    {sections.map((section, i) => (
                        <circle
                            key={section.id}
                            cx={0}
                            cy={home(i)}
                            r={dotRadius}
                            fill={`url(#${shadeId})`}
                            className={`scroll-reveal ${i === current ? "opacity-100" : "opacity-scroll-point"}`}
                        />
                    ))}
                </svg>

                {/* One hit target per point, a spacing tall and centered on its home, so the targets tile the column without overlapping yet cover a dot anywhere on its loop */}
                <ol className="absolute inset-0">
                    {sections.map((section, i) => (
                        <li
                            key={section.id}
                            className="absolute left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2"
                            style={{ top: share(home(i) + height / 2), height: share(spacing) }}
                        >
                            <a
                                href={`#${section.id}`}
                                aria-current={i === current ? "true" : undefined}
                                onClick={(event) => jump(event, section.id)}
                                className="group flex size-full items-center justify-center outline-none"
                            >
                                <span className="sr-only">{section.label}</span>
                                {/* Focus ring drawn tight around the point instead of the whole target */}
                                <span
                                    aria-hidden
                                    className="size-1/3 rounded-full outline-white group-focus-visible:outline-2"
                                />
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>
            {children}
        </ScrollNetContext>
    );
}

// One section of a ScrollNet page: the target its point jumps to; what's inside reveals part by part through ScrollReveal, so the section itself never hides
// tabIndex -1 lets a point's jump move focus into it without adding it to the tab order; outline-none, as it's a jump target, not a control
// Named by its title when aria-labelledby points to one, otherwise by its ScrollNet label
// Owns one gate for the visit, so a lead part inside it (an About title) holds the section's other parts until its own entrances finish; each section's gate is its own, so one title never holds back another section
export function ScrollSection({ id, className = "", children, ...props }: React.ComponentProps<"section"> & { id: string }) {
    const context = useContext(ScrollNetContext);
    const [gate] = useState(createGate);
    const label = context?.sections.find((section) => section.id === id)?.label;
    return (
        <section
            {...props}
            id={id}
            tabIndex={-1}
            aria-label={props["aria-label"] ?? (props["aria-labelledby"] ? undefined : label)}
            className={`outline-none ${className}`}
        >
            <ScrollGateContext value={gate}>{children}</ScrollGateContext>
        </section>
    );
}

// One part of a ScrollNet page that waits for the scroll: data-hidden until its top first rises to the line that lights the points, or the page can't scroll any further
// Only the trigger; the reveal-* utilities on it or inside it pick how each piece enters, so one trigger can play several entrances, like an Experience entry's divider and then its two columns
// A trigger that doesn't move itself starts its entrances right as its top crosses; one that does, like a rising paragraph, is measured where it waits, as a hidden section always was
// Server-rendered hidden, so nothing flashes before hydration; never hidden outside a ScrollNet, and under reduced motion its entrances never hide
// Its element registers through a ref callback, whose returned cleanup lets the spy go of it on unmount, so the union of tags needs no typed ref
// lead : this part leads its ScrollSection, as an About title does; it holds the section's gate, so every other part in the section waits, even once the scroll reaches it, until this part's entrances finish
//   Finished is read from the browser, not computed: once revealed, the part waits on every finite animation and transition inside it, so any title length or retuned token stays exact
//   Infinite ones, like the title's accent clock, never finish, so they're left out; under reduced motion nothing finite runs, and the gate opens at once
// Any other part inside a ScrollSection passes its reveal through the gate, so it shows the moment both the scroll and its section's lead allow
// Each part is one step of the page's exit (data-leave-part): once revealed and in view, it leaves in the reverse order it came in, its own pieces played back on the Scroll Leave knobs
export function ScrollReveal({ as: Tag = "div", lead = false, className, children }: {
    as?: "div" | "li" | "p"; lead?: boolean; className?: string; children: React.ReactNode;
}) {
    const context = useContext(ScrollNetContext);
    const gate = useContext(ScrollGateContext);
    const [revealed, setRevealed] = useState(false);
    const elementRef = useRef<HTMLElement | null>(null);
    const reveal = context?.reveal;
    const watch = useCallback(
        (element: HTMLElement | null) => {
            elementRef.current = element;
            if (!element || !reveal) return undefined;
            if (lead) gate?.hold();
            const show = () => setRevealed(true);
            return reveal(element, lead || !gate ? show : () => gate.after(show));
        },
        [reveal, gate, lead],
    );

    // Opens the gate once the lead's entrances end; reading the animations flushes styles, so the ones its reveal just started are already listed
    useEffect(() => {
        const element = elementRef.current;
        if (!lead || !revealed || !gate || !element) return;
        let live = true;
        const finite = element.getAnimations({ subtree: true }).filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
        void Promise.allSettled(finite.map((animation) => animation.finished)).then(() => {
            if (live) gate.open();
        });
        return () => {
            live = false;
        };
    }, [lead, revealed, gate]);
    return (
        <Tag
            ref={watch}
            data-hidden={context && !revealed ? "" : undefined}
            data-leave-part={context ? "" : undefined}
            className={className}
        >
            {children}
        </Tag>
    );
}

// A plain click glides to the section and hands it focus, as a native jump to #id would, but leaves the URL and history alone
// A click with a modifier key falls through to the browser, so the link still opens in a new tab or window
function jump(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const section = document.getElementById(id);
    if (!section || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    section.focus({ preventScroll: true });
    // A glide through html's scroll-behavior, a cut under reduced motion; the section's scroll-margin sets where it stops
    section.scrollIntoView({ block: "start" });
}

// Loops each point through its home, as the headshot net's dots loop around theirs, carrying both ends of every line with it; returns the cleanup
// Each loop passes through its home at time 0, where the server drew the point, so the drift starts without a jump
// Writes the svg's geometry directly; React's props stay on the homes, so a re-render never overwrites a frame
// Runs only while on screen without a reduced-motion preference; holding still, every point rests on its home
function trackDrift(svg: SVGSVGElement, layout: ScrollNetLayout): () => void {
    const { drift, driftRate, dotRadius } = SCROLL_NET;
    // A new loop for every point on every visit, spread as buildFlatScene spreads the headshot net's
    const dots = Array.from(svg.querySelectorAll("circle"), (element, i) => ({
        element,
        home: layout.top + i * layout.spacing,
        angle: Math.random() * 2 * Math.PI,
        spin: Math.random() * 4 - 2,
        x: 0,
        y: 0,
    }));
    const lines = Array.from(svg.querySelectorAll("line"), (element, i) => ({ element, from: dots[i], to: dots[i + 1] }));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let time = 0;  // Seconds of drift so far
    let visible = false;
    let moving = false;
    let frameId = 0;
    let lastFrame = 0;

    const intersectionObserver = new IntersectionObserver((entries) => {
        visible = entries.at(-1)?.isIntersecting ?? visible;
        updateMotion();
    });

    function updateMotion() {
        if (reducedMotion.matches) rest();

        const next = visible && !reducedMotion.matches;
        if (next === moving) return;
        moving = next;
        cancelAnimationFrame(frameId);
        frameId = 0;
        if (moving) {
            lastFrame = 0;
            frameId = requestAnimationFrame(frame);
        }
    }

    function frame(now: number) {
        // Capped, so coming back to a background tab doesn't jump
        const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
        lastFrame = now;
        time += delta;
        draw();
        frameId = requestAnimationFrame(frame);
    }

    function rest() {
        time = 0;
        draw();
    }

    // Moves each point along its loop, then runs each line between its two points' rims
    function draw() {
        for (const dot of dots) {
            const turn = dot.angle + dot.spin * driftRate * time;
            dot.x = drift * (Math.cos(turn) - Math.cos(dot.angle));
            dot.y = dot.home + drift * (Math.sin(turn) - Math.sin(dot.angle));
            dot.element.setAttribute("cx", dot.x.toFixed(2));
            dot.element.setAttribute("cy", dot.y.toFixed(2));
        }

        for (const { element, from, to } of lines) {
            if (!from || !to) continue;
            const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
            const rimX = ((to.x - from.x) / length) * dotRadius;
            const rimY = ((to.y - from.y) / length) * dotRadius;
            element.setAttribute("x1", (from.x + rimX).toFixed(2));
            element.setAttribute("y1", (from.y + rimY).toFixed(2));
            element.setAttribute("x2", (to.x - rimX).toFixed(2));
            element.setAttribute("y2", (to.y - rimY).toFixed(2));
        }
    }

    intersectionObserver.observe(svg);  // Reports right away, starting the drift if on screen
    reducedMotion.addEventListener("change", updateMotion);

    return () => {
        intersectionObserver.disconnect();
        reducedMotion.removeEventListener("change", updateMotion);
        cancelAnimationFrame(frameId);
        rest();  // Back on the homes the props hold, so a remount (Fast Refresh, Strict Mode) starts where the server drew them
    };
}
