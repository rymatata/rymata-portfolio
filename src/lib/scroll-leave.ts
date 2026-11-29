import { morphing } from "@/lib/net-morph";

// Scroll leave: a ScrollNet page (About) fading its content out before a NavLink takes the visitor to another route, in the reverse order its scroll reveal brought it in
//   NavLink holds the navigation (holdForLeave), the page plays its exit, and only then does the route change, so the next page's background, banner, and SideNav change just as they do between any other pages
//   The exit is the reveal played back: data-leave on <html> sends every reveal-* piece back to where it waited (globals.css), on the faster Scroll Leave knobs
//   Each part in view gets a step, counted from the bottom of the window up, which staggers its pieces' delay; parts out of view hide at once, and the navigation waits only on the ones in view
// Only SideNav clicks are held; Back and Forward leave at once, as Next's router handles them itself, and drop any exit still running as the page unmounts
// Skipped under reduced motion, and while a net morph into the page still runs, where the page navigates at once, as it always has
// Kept apart from ScrollNet, so NavLink reads it on every page without loading ScrollNet's client code
export const LEAVE_ATTR = "data-leave";

// Marks one step of the exit: every ScrollReveal part, plus the pieces of a page that wait on no scroll, like the About intro and headshot
const PART = "[data-leave-part]";

let mounted = 0;           // ScrollNet pages mounted; a dev remount (Strict Mode, Fast Refresh) briefly counts two
let active = false;        // Whether an exit is running
let run = 0;               // Counts exits and cancels, so a stale exit's end never navigates
const listeners = new Set<() => void>();

export function subscribeLeave(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function leaving(): boolean {
    return active;
}

// Marks a page with an exit as mounted; returns the cleanup, which drops an exit still running as the page unmounts
//* Called from a layout effect, so the cleanup lifts data-leave in the same commit that removes the page, before the next page paints
export function mountLeave(): () => void {
    mounted++;
    return () => {
        mounted--;
        cancelLeave();
    };
}

// Takes over a NavLink's navigation while a page with an exit is mounted; returns whether it did, so the link prevents its own navigation
//   The current route : cancels a running exit, every piece transitioning back in from where it got to; with none running, the link keeps its usual behavior
//   An exit already running : the first destination stays, so a later click is ignored
//   Otherwise the exit starts, and navigate runs once every piece in view has left
export function holdForLeave(href: string, navigate: () => void): boolean {
    if (href === window.location.pathname) {
        if (!active) return false;
        cancelLeave();
        return true;
    }
    if (active) return true;
    if (!mounted || morphing() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;

    startLeave(navigate);
    return true;
}

// Steps every revealed part in view, bottom up, and switches the exit on; navigates once their transitions end
function startLeave(navigate: () => void) {
    const current = ++run;
    // A hidden part never revealed, so it has nothing to play back
    const parts = Array.from(document.querySelectorAll<HTMLElement>(`${PART}:not([data-hidden])`))
        .filter(inView)
        .reverse();
    parts.forEach((part, step) => part.style.setProperty("--leave-step", String(step)));
    update(true);

    // Reading the animations brings styles up to date, so the transitions data-leave just started are already listed; infinite ones, like the accent clock, are animations, not transitions
    const transitions = parts.flatMap((part) => part.getAnimations({ subtree: true })).filter((animation) => animation instanceof CSSTransition);
    void Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
        if (current === run) navigate();
    });
}

// Ends a running exit early; does nothing while none runs
// Cancelled transitions reject their finished promise, which the exit's allSettled absorbs, and the run check keeps it from navigating
function cancelLeave() {
    if (!active) return;
    run++;
    document.querySelectorAll<HTMLElement>(PART).forEach((part) => part.style.removeProperty("--leave-step"));
    update(false);
}

function update(next: boolean) {
    active = next;
    const root = document.documentElement;
    if (next) root.setAttribute(LEAVE_ATTR, "");
    else root.removeAttribute(LEAVE_ATTR);
    listeners.forEach((listener) => listener());
}

// Whether any of the part shows in the window
function inView(part: Element): boolean {
    const box = part.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
}
