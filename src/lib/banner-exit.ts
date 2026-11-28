// A corner banner sliding off its page and back again (BannerText, through BannerExit)
// React removes the banner along with its page, so a copy taken as it unmounts slides back out its side in its place
//   watchBanner : follows a mounted banner; its cleanup runs as the banner unmounts, while it's still in place, takes a copy, and slides it out once the banner is gone
//                 A banner mounting while a copy is still on its way out takes over from it
// The exit is the entrance played in reverse on the same knobs (animate-banner-out-left and -right in globals.css), so the banner leaves exactly the way it came in
// That also lets either slide turn around mid-way: starting one as far from its end as the other had got puts the banner in the same spot

export type BannerSide = "left" | "right";

// Full class names enables Tailwind's scanner to find them
const slides = {
    left:  "animate-banner-out-left",
    right: "animate-banner-out-right",
} as const satisfies Record<BannerSide, string>;

// Start of the entrance keyframes' names (animate-intro-banner-left and -right), telling an entrance apart from the accent clock
const ENTRANCE = "intro-banner-in";

interface Departure {
    copy:     HTMLElement;              // The banner as it last looked
    place:    string;                   // Its corner's insets, so the copy sits exactly where the banner did
    side:     BannerSide;
    times:    (CSSNumberish | null)[];  // Its accent animations' times as it left, in document order, so the copy's accent flows on from the same frame
    entrance: number | null;            // How far into its entrance it had slid, in ms; null once it had none, resting in its corner
}

// A copy on its way out
interface Exit {
    layer: HTMLElement;
    slide: Animation;
}

let leaving: Exit | null = null;

// Follows a mounted banner; returns the cleanup that slides its copy out
// Its animations are held as they start, outside any commit, so leaving only reads their times: reading them fresh would restyle the page mid-commit, before the next page's morph styles are on
export function watchBanner(banner: HTMLElement, place: string, side: BannerSide): () => void {
    // The banner is back, so a copy still sliding out goes at once, and the banner slides in from where the copy had got to
    //* Moved in a microtask: after the commit, so reading the banner's entrance restyles a finished page, and still before it paints
    const behind = clearBannerExit();
    if (behind !== null) queueMicrotask(() => resumeEntrance(banner, behind));

    let clocks: Animation[] = [];
    let delay = 0;  // The entrance's delay, which its time counts but its slide doesn't
    const capture = () => {
        clocks = banner.getAnimations({ subtree: true });
        delay = clocks.find(isEntrance)?.effect?.getTiming().delay ?? delay;
    };
    // Once its first styles are in, and again whenever an animation starts later, as the accent clock does once an entrance ends
    const frameId = requestAnimationFrame(capture);
    banner.addEventListener("animationstart", capture);

    return () => {
        cancelAnimationFrame(frameId);
        banner.removeEventListener("animationstart", capture);
        const entranceTime = clocks.find(isEntrance)?.currentTime;  // null once the entrance has been dropped for the accent clock
        const departure: Departure = {
            copy:     banner.cloneNode(true) as HTMLElement,
            place,
            side,
            times:    clocks.filter((clock) => !isEntrance(clock)).map((clock) => clock.currentTime),
            entrance: typeof entranceTime === "number" ? Math.max(entranceTime - delay, 0) : null,
        };
        // Played once the commit ends, and only if it took the banner off the page; a dev remount (Strict Mode, Fast Refresh) leaves it connected
        queueMicrotask(() => {
            if (!banner.isConnected) playExit(departure);
        });
    };
}

// Removes a copy still sliding out; returns how much of its slide was left, in ms, which is how far into its entrance the same spot is, or null with no copy
function clearBannerExit(): number | null {
    if (!leaving) return null;
    const { layer, slide } = leaving;
    const left = Math.max(lengthOf(slide) - Number(slide.currentTime), 0);
    layer.remove();
    leaving = null;
    return left;
}

// Slides out the copy of a banner that has left the page; under reduced motion the banner just goes
function playExit({ copy, place, side, times, entrance }: Departure) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    clearBannerExit();

    // The mover takes the banner's corner and text size, so the slide's distance, its width plus 1.5em past its inset, resolves just as it does on the banner
    // The copy rides inside it in flow, keeping the accent clock on its own element running
    const mover = document.createElement("div");
    mover.className = `absolute ${place} text-banner ${slides[side]}`;
    copy.style.position = "static";
    mover.append(copy);

    // Fixed to the window, as the banner's page was, and over the new page; only a picture of the banner that left, so it takes no pointer, focus, or screen reader
    const layer = document.createElement("div");
    layer.className = "pointer-events-none fixed inset-0";
    layer.setAttribute("aria-hidden", "true");
    layer.inert = true;
    layer.append(mover);
    document.body.append(layer);

    // With no slide to end it, as when a knob holds a value CSS can't read, the copy would stay over the new page for good
    const [slide] = mover.getAnimations();
    if (!slide) {
        layer.remove();
        return;
    }
    leaving = { layer, slide };

    // Mid-entrance, the banner turns around from where it is, rather than leaving from its corner
    if (entrance !== null) slide.currentTime = Math.max(lengthOf(slide) - entrance, 0);

    // The copy's animations restarted as it went in
    //   An entrance of its own, as during the first-load intro, is finished, leaving all movement to the mover
    //   The rest, the accent clock, each pick up at the banner's time
    const restarted = copy.getAnimations({ subtree: true });
    restarted.filter(isEntrance).forEach((animation) => animation.finish());
    restarted
        .filter((animation) => !isEntrance(animation))
        .forEach((animation, i) => {
            const time = times[i];
            if (time !== null && time !== undefined) animation.currentTime = time;
        });

    // Leaves the page once the slide ends
    mover.addEventListener("animationend", (event) => {
        if (event.target !== mover) return;
        layer.remove();
        if (leaving?.layer === layer) leaving = null;
    });
}

// Puts a returning banner's entrance as far in as the copy it replaces had left to go, past any delay, so it turns around without a jump
function resumeEntrance(banner: HTMLElement, into: number) {
    for (const animation of banner.getAnimations()) {
        if (isEntrance(animation)) animation.currentTime = (animation.effect?.getTiming().delay ?? 0) + into;
    }
}

function isEntrance(animation: Animation): boolean {
    return animation instanceof CSSAnimation && animation.animationName.startsWith(ENTRANCE);
}

// One pass of a slide, in ms, without any delay
function lengthOf(slide: Animation): number {
    return Number(slide.effect?.getTiming().duration) || 0;
}
