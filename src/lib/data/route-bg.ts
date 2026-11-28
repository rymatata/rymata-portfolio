import type { Route } from "next";
import type { NetVariant } from "@/lib/parallax-net/scene";

// Background layer states to be rendered by RouteBackground
/*
*   gradient: The full-screen gradient
*       default  (Home and Contact):    Base radial gradient only
*       dark     (Projects and Resume): Opaque pre-darkened gradient over the base
*       about    (About):               Opaque About layer over the base
*   net: 3D net of dots and lines over the gradient that shifts with the pointer; null shows none
*       default  (Home):                Its own NET, CAMERA, and color
*       dark     (Projects and Resume): Its own NET, CAMERA, and a fainter color
*   gather: Whether the net leaving for this route gathers into the page's headshot (the net morph, lib/net-morph.ts) instead of fading out
*       true     (About):               The last route's net converges into the headshot photo, then the headshot net spreads out from behind it
*/
export type BackgroundGradient = "default" | "dark" | "about";

export interface Background {
    gradient: BackgroundGradient;
    net: NetVariant | null;
    gather: boolean;
}

// Routing a background to every path
//* "satisfies Record<Route, ...>": Turns a missing or misspelled route into a type error
export const routeBackgrounds = {
    "/":         { gradient: "default", net: "default", gather: false },
    "/about":    { gradient: "about",   net: null,      gather: true },
    "/projects": { gradient: "dark",    net: "dark",    gather: false },
    "/resume":   { gradient: "dark",    net: "dark",    gather: false },
    "/contact":  { gradient: "default", net: null,      gather: false },
} as const satisfies Record<Route, Background>;

const fallbackBackground: Background = { gradient: "default", net: null, gather: false };

// Unknown paths fall back to the default background
export function getBackground(pathname: string): Background {
    return (routeBackgrounds as Record<string, Background>)[pathname] ?? fallbackBackground;
}
