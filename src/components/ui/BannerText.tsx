import { AccentStack } from "@/components/ui/AccentText";
import { BannerExit } from "@/components/ui/BannerExit";
import type { BannerSide } from "@/lib/banner-exit";

// Full class names enables Tailwind's scanner to find them
// place : the corner's insets, which the copy that slides out as its page unmounts takes too
// side  : the edge it slides in from, on the first load and each return to its page, and back out by; right-side banners align their lines to that edge
const corners = {
    "top-left":     { place: "top-banner left-banner",     side: "left" },
    "top-right":    { place: "top-banner right-banner",    side: "right" },
    "bottom-left":  { place: "bottom-banner left-banner",  side: "left" },
    "bottom-right": { place: "bottom-banner right-banner", side: "right" },
} as const satisfies Record<string, { place: string; side: BannerSide }>;
export type BannerCorner = keyof typeof corners;

// The one entrance, switched on by the first-load intro (intro:) or by a route change bringing the banner back (banner-arrive:)
const sides = {
    left:  "intro:motion-safe:animate-intro-banner-left banner-arrive:motion-safe:animate-intro-banner-left",
    right: "text-right intro:motion-safe:animate-intro-banner-right banner-arrive:motion-safe:animate-intro-banner-right",
} as const satisfies Record<BannerSide, string>;

// Each layer's box is trimmed to the cap height and last baseline, as trimming skips the grid itself
//* Comprised of Client Components: BannerExit, which slides a copy of the banner out as its page unmounts, and the banner back in as the route returns to it
export function BannerText({ corner, children }: { corner: BannerCorner; children: React.ReactNode }) {
    const { place, side } = corners[corner];
    return (
        <BannerExit
            place={place}
            side={side}
        >
            <AccentStack
                as="h1"
                glow="banner"
                className={`absolute ${place} ${sides[side]} font-reddit-sans italic text-banner text-white drop-shadow-banner *:[text-box:trim-both_cap_alphabetic]`}
            >
                {children}
            </AccentStack>
        </BannerExit>
    );
}
