import { ScrollReveal, ScrollSection } from "@/components/layout/ScrollNet";
import { SplitText } from "@/components/ui/SplitText";
import type { AboutSectionId } from "@/lib/data/about";

// Shared container for every About section: 100 px below it and an optional title
// A ScrollSection, so id anchors it and its ScrollNet point; each section reveals its own content in parts, through ScrollReveal
// scroll-mt-about stops a jump to it the page's top padding below the window's top, so the intro lands at the very top
// The title starts on the second column of grid-about, indenting it past the content's edge; its padding builds the 65 px title band
// The title is the section's first part: its ScrollReveal sits at the section's very top and never moves, so it triggers on the same frame the section's point lights
//   Inside it, the heading rises in (reveal-rise) while SplitText's fade plays letter by letter through the accent; the part stays revealed for the visit, so it plays only once
//   It's the section's lead part, so nothing else in the section reveals until the rise and every letter's fade have finished; a section without a title reveals its parts by scroll alone
export function AboutSection({ id, title, className = "", children }: {
    id: AboutSectionId; title?: string; className?: string; children: React.ReactNode;
}) {
    const titleId = title && `${id}-title`;
    return (
        <ScrollSection
            id={id}
            aria-labelledby={titleId}
            className={`scroll-mt-about pb-about-section ${className}`}
        >
            {title && (
                <ScrollReveal
                    lead
                    className="grid-about"
                >
                    <h2
                        id={titleId}
                        className="col-span-11 col-start-2 mb-about-title py-about-title-band font-magra text-about-title text-white drop-shadow-elevation reveal-rise"
                    >
                        <SplitText
                            text={title}
                            effect="fade"
                        />
                    </h2>
                </ScrollReveal>
            )}
            {children}
        </ScrollSection>
    );
}
