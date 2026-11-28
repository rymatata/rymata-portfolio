import { useSyncExternalStore } from "react";
import { IDLE_MORPH, getMorph, subscribeMorph, type Morph } from "@/lib/net-morph";

// The running net morph, for components that render by it, like ParallaxNet keeping its canvas up while it gathers
// Idle on the server and through hydration, since a morph only ever starts on a route change in the browser
export function useNetMorph(): Morph {
    return useSyncExternalStore(subscribeMorph, getMorph, getServerMorph);
}

function getServerMorph(): Morph {
    return IDLE_MORPH;
}
