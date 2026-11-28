import { INTRO_ATTR } from "@/lib/intro";
import type { NetGather } from "@/lib/parallax-net/renderer";
import type { NetVariant } from "@/lib/parallax-net/scene";

// Net morph: the route net handing itself to the About headshot as Home, Projects, or Resume changes to About, in two phases
//   gather : the leaving route net pulls every point into the photo's center, as the photo rises in over them and the net fades out on its own knobs (morph-net-fade in globals.css)
//   spread : the headshot net pushes its points out from behind the photo to their homes; the rest of About waits for it to end
// The attribute on <html> switches on every morph: style (see globals.css); RouteBackground starts and cancels the morph as the route changes
// Timed by the browser: each phase is a Web Animation with no target, on its tokens in globals.css, and each net reads its eased progress every frame
// Kept apart from lib/parallax-net, so the pages read it without loading any WebGL code
export const MORPH_ATTR = "data-morph";

export type MorphPhase = "gather" | "spread";

// The running morph; a new object on every change, so useSyncExternalStore (useNetMorph) sees each one
export interface Morph {
    phase: MorphPhase | null;  // null while no morph runs
    from:  NetVariant | null;  // The route net gathering into the headshot
}

export const IDLE_MORPH: Morph = { phase: null, from: null };

let morph = IDLE_MORPH;
let gatherTimer: Animation | null = null;
let spreadTimer: Animation | null = null;
let run = 0;                         // Counts morphs and cancels, so a stale phase's end never advances a newer one
let anchor: Element | null = null;   // The headshot band, registered by HeadshotNet
let anchored = false;                // Whether spot has been measured yet
const spot = { x: 0, y: 0 };         // The anchor's center, in window px; outlives the anchor, so a gather played back after About unmounts still starts there
const listeners = new Set<() => void>();

export function subscribeMorph(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getMorph(): Morph {
    return morph;
}

export function morphing(): boolean {
    return morph.phase !== null;
}

// Starts a morph from the route net the last route showed
// Skipped under reduced motion, and while the first-load intro still holds the net back, since there's no net on screen to gather; About then shows at once, as it always has
export function startMorph(from: NetVariant) {
    cancelMorph();
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || root.hasAttribute(INTRO_ATTR)) return;

    // The attribute lands before anything reads style: reading the tokens brings the whole page's styles up to date, so the new page has to be styled with the morph already on
    const current = ++run;
    update({ phase: "gather", from });
    const style = getComputedStyle(root);
    gatherTimer = phaseTimer(style, "gather");

    // A cancel plays the gather back, which still resolves its finished promise, so each step first checks that its morph is still the one running
    gatherTimer.finished
        .then(() => {
            if (current !== run) return;
            spreadTimer = phaseTimer(style, "spread");
            update({ phase: "spread", from });
            return spreadTimer.finished;
        })
        .then(
            () => {
                if (current !== run) return;
                spreadTimer = null;
                update(IDLE_MORPH);
            },
            () => {},  // A cancelled spread rejects its finished promise
        );
}

// Ends a running morph early, as the route changes again; does nothing while none runs
// The gather plays back from wherever it got to, so a route net still on screen eases its points back out the way they came; the spread just stops, as its page is gone
export function cancelMorph() {
    if (!morph.phase) return;
    run++;
    gatherTimer?.reverse();
    spreadTimer?.cancel();
    spreadTimer = null;
    update(IDLE_MORPH);
}

// The leaving route net's gather (ParallaxNet)
//   amount : the gather timer's eased progress; held at 1 through the spread, so the fading route canvas keeps every point behind the photo, and null once a cancel has played it back
//   anchor : the headshot band's center, measured on every frame, so the points follow the photo if the page scrolls
export const netGather: NetGather = {
    amount: () => progress(gatherTimer),
    anchor: () => {
        if (anchor?.isConnected) {
            const box = anchor.getBoundingClientRect();
            spot.x = box.left + box.width / 2;
            spot.y = box.top + box.height / 2;
            anchored = true;
        }
        return anchored ? spot : null;
    },
};

// The headshot net's gather into its own photo (HeadshotNet): all the way in through the gather, so its points wait behind the photo, then let out as the spread runs; null once no morph runs
export function headshotGather(): number | null {
    if (morph.phase === "gather") return 1;
    if (morph.phase === "spread") return 1 - (progress(spreadTimer) ?? 1);
    return null;
}

// Registers the headshot band as the spot a gathering route net aims at; returns the cleanup
export function anchorMorph(element: Element): () => void {
    anchor = element;
    return () => {
        if (anchor === element) anchor = null;
    };
}

function update(next: Morph) {
    morph = next;
    const root = document.documentElement;
    if (next.phase) root.setAttribute(MORPH_ATTR, next.phase);
    else root.removeAttribute(MORPH_ATTR);
    listeners.forEach((listener) => listener());
}

// One phase's clock: a target-less animation on that phase's duration and ease, so it styles nothing and its progress eases exactly as CSS would
// Holds its end once done (fill forwards), but not its start, so a gather played back to the beginning reads as over (null)
function phaseTimer(style: CSSStyleDeclaration, phase: MorphPhase): Animation {
    // Registered as <time>, so the duration always reads back in seconds; the ease reads back as written
    const duration = parseFloat(style.getPropertyValue(`--morph-${phase}-duration`)) * 1000 || 0;
    const easing = style.getPropertyValue(`--morph-${phase}-ease`).trim() || "linear";
    let effect: KeyframeEffect;
    try {
        effect = new KeyframeEffect(null, null, { duration, easing, fill: "forwards" });
    } catch {
        effect = new KeyframeEffect(null, null, { duration, fill: "forwards" });  // An ease the browser can't parse falls back to linear rather than breaking the page change
    }
    const timer = new Animation(effect, document.timeline);
    timer.play();
    return timer;
}

// A timer's eased progress, or null once it's out of effect: cancelled, or played back to its start
function progress(timer: Animation | null): number | null {
    return timer?.effect?.getComputedTiming().progress ?? null;
}
