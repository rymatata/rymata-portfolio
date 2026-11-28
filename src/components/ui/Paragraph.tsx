import { ScrollReveal } from "@/components/layout/ScrollNet";
import { AccentStack } from "@/components/ui/AccentText";

// Body text for every page; Magra at text-paragraph (24 px of the frame, or of the capped frame inside about-scale, floored at 1rem), spaced 22 px of 28 from whatever precedes it
// Accents are bold only here; AccentText itself keeps the weight around it
// reveal : inside a ScrollNet, the paragraph is its own ScrollReveal, hidden until the scroll first brings it to the line, then rising in (reveal-rise), like the Education paragraphs
export function Paragraph({ reveal = false, children }: { reveal?: boolean; children: React.ReactNode }) {
    return (
        <AccentStack
            as={reveal ? RevealParagraph : "p"}
            glow="paragraph"
            className="font-magra text-paragraph text-white not-first:mt-paragraph [&_.text-accent-gradient]:font-bold"
        >
            {children}
        </AccentStack>
    );
}

// The paragraph's own <p> as its ScrollReveal, rather than a wrapper around it, so it stays a sibling of the paragraphs around it and keeps not-first's spacing
// Kept here, not in AccentText, so only pages with revealing paragraphs load ScrollNet's client code
function RevealParagraph({ className, children }: { className: string; children: React.ReactNode }) {
    return (
        <ScrollReveal
            as="p"
            className={`reveal-rise ${className}`}
        >
            {children}
        </ScrollReveal>
    );
}
