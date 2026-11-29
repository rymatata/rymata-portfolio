import Image from "next/image";
import { HeadshotNet } from "@/components/about/HeadshotNet";
import { Tilt } from "@/components/ui/Tilt";
import { headshot } from "@/lib/data/about";

// About page's opening visual: the photo over a band of connected dots, drawn by a flat parallax net
// The net stays inside it, so nothing around it clips the net
// Net morph: the photo rises in over the route net's gathering points (animate-morph-rise), covering them before the headshot net spreads out from behind it
// Scroll leave: the band is one step of the exit (data-leave-part), played back in the morph's reverse; the net fades out first, as its second beat, then the photo sinks out a beat later (leave-rise)
//* Comprised of Client Components: HeadshotNet, Tilt
export function Headshot() {
    return (
        <div
            data-leave-part
            className="relative mx-auto aspect-948/225.5 w-headshot mb-11"
        >
            <HeadshotNet className="absolute inset-0" />

            {/* As tall as the band and centered on it; object-top keeps the face in the upper half of the circle */}
            {/* preload : Likely the page's largest paint, so it's fetched with the HTML rather than when it's laid out */}
            {/* The rise sits on the photo inside the tilt, since the tilt area's -translate-x-1/2 already holds the translate property the rise animates; its scroll leave sinks it back out the same way */}
            <Tilt
                falloff={18}
                amplitude={6}
                className="absolute top-0 left-1/2 aspect-square h-full -translate-x-1/2"
            >
                <div className="relative size-full overflow-hidden rounded-full drop-shadow-headshot morph:animate-morph-rise leave-rise">
                    <Image
                        src={headshot.src}
                        alt={headshot.alt}
                        fill
                        preload
                        sizes="(max-width: 1050px) 48vw, 24vw"
                        className="object-top object-cover scale-105 translate-x-0.5"
                    />
                </div>
            </Tilt>
        </div>
    );
}
