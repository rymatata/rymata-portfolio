import { AboutIntro } from "@/components/about/AboutIntro";
import { Education } from "@/components/about/Education";
import { Experience } from "@/components/about/Experience";
import { TechnicalSkills } from "@/components/about/TechnicalSkills";
import { ScrollNet } from "@/components/layout/ScrollNet";
import { aboutSections } from "@/lib/data/about";

// Table of contents: each section is its own component, stacked in the centered About column (w-about)
// ScrollNet wraps the page: one point per entry of aboutSections, and every section after the intro reveals in parts as the scroll first reaches each one
// py-about pads the column equally above the headshot and below the last section, so the page ends with the same breathing room it starts with
// about-scale : paragraph text inside reads the capped frame px, so, like every other About size, it stops growing once the column reaches max-content-width in globals.css
// overflow-x-clip : a piece waiting to slide in from the right, like the Education degree, sits past the column's edge, which on narrow windows would widen the page;
//   clip, unlike hidden, makes no scroll container, so the page still scrolls as one and nothing escapes vertically
export default function AboutPage() {
    return (
        <ScrollNet sections={aboutSections}>
            <main className="about-scale overflow-x-clip px-4 py-about">
                <h1 className="sr-only">About</h1>
                <div className="mx-auto w-about">
                    <AboutIntro />
                    <Education />
                    <Experience />
                    <TechnicalSkills />
                </div>
            </main>
        </ScrollNet>
    );
}
