import { Fragment } from "react";
import { accentPhase } from "@/components/ui/AccentText";

// The two letter-by-letter entrances SplitText can play; each picks its stagger, its letter animation, and whether it carries the accent
//   flip : each letter swings up from lying flat on an expo-out ease, rippling out from the text's center (animate-split-flip)
//   fade : each letter fades in on a back-out ease, sweeping from the text's start, as its slice of the flowing accent gradient before settling on the text color (animate-split-fade)
// fromCenter : a letter's --split-step is its distance in letters from the text's center, otherwise its index from the start
// accent : the letters' wrapper declares the accent image (accent-image) with this text's phase and runs the accent clock, as no AccentStack wraps it; --split-count tells each letter's split-accent animation how wide to lay its slice
// Every letter animation is gated by not-in-data-hidden, so inside a hidden ScrollReveal it waits for that part to reveal, and motion-safe, so reduced motion shows plain text
const effects = {
    flip: {
        fromCenter: true,
        accent: false,
        letter: "origin-bottom motion-safe:not-in-data-hidden:animate-split-flip",
    },
    fade: {
        fromCenter: false,
        accent: true,
        letter: "bg-clip-text motion-safe:not-in-data-hidden:animate-split-fade",
    },
} as const;
export type SplitEffect = keyof typeof effects;

// Letter-by-letter entrance, ported from React Bits' SplitText with only its chars split and two of its effects; without gsap, its other effects, triggers, loop, hover effects, mask, or callbacks
//   flip : the Technical Skills name pill, whenever its skill changes
//   fade : every About section title, as the title reveals
// Each letter is an inline-block span, since a transform and a glyph-clipped background both need a box; the animation multiplies its --split-step into its delay
// Words stay whitespace-nowrap, so long text wraps only at its spaces; spaces aren't letters, so they neither animate nor count toward the stagger
// Letters inherit the surrounding color, so the host sets it, like the name pill's and the section titles' text-white; the fade's accent crossfades into it
// Screen readers get one plain copy and skip the letters, which they would otherwise name one by one, as "E d u c a t i o n"
// Keyed by its text, so new text remounts every letter and restarts the animation, even mid-way
//* Plays once on mount, or once its ScrollReveal reveals; a part never goes back to data-hidden during a visit (a scroll leave only fades it out, and a cancel fades it back in), so a title never replays while the page stays open
//* A host that wants nothing on first paint renders its plain text until the text changes
export function SplitText({ text, effect }: { text: string; effect: SplitEffect }) {
    const { fromCenter, accent, letter } = effects[effect];
    const words = text.split(" ").map((word) => Array.from(word));
    const count = words.flat().length;
    const center = (count - 1) / 2;
    return (
        <span key={text}>
            <span className="sr-only">{text}</span>
            <span
                aria-hidden
                className={accent ? "accent-image animate-accent motion-reduce:animate-none" : undefined}
                style={accent ? ({ ...accentPhase(text), "--split-count": count } as React.CSSProperties) : undefined}
            >
                {words.map((letters, w) => {
                    const start = words.slice(0, w).flat().length;  // Letters in the words before this one
                    return (
                        <Fragment key={w}>
                            {w > 0 && " "}
                            <span className="whitespace-nowrap">
                                {letters.map((char, l) => (
                                    <span
                                        key={l}
                                        className={`inline-block ${letter}`}
                                        style={{ "--split-step": fromCenter ? Math.abs(start + l - center) : start + l } as React.CSSProperties}
                                    >
                                        {char}
                                    </span>
                                ))}
                            </span>
                        </Fragment>
                    );
                })}
            </span>
        </span>
    );
}
