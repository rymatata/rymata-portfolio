"use client";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { holdForLeave } from "@/lib/scroll-leave";

// Client Component of SideNav that reads what page the user is currently on
// Every route is static, so the default prefetch already loads each full page once the link is in view
// Leaving a page with an exit (About), the click is held while the page fades its content out, then pushed once it's gone (lib/scroll-leave.ts)
//* onNavigate only runs for in-app navigations, so a modifier-key click still opens a new tab or window, leaving the page as it is
export function NavLink({ href, className, children }: { href: Route; className: string; children: React.ReactNode }) {
    const isActive = usePathname() === href;
    const router = useRouter();

    return (
        // aria-current announces the active page to screen readers AND doubles as the styling hook
        <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={className}
            onNavigate={(event) => {
                if (holdForLeave(href, () => router.push(href))) event.preventDefault();
            }}
        >
            {children}
        </Link>
    );
}
