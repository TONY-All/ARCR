import type React from "react";

interface MainLayoutProps {
    children: React.ReactNode;
}

/**
 * Marks a page as living in the app frame. The frame itself (top bar,
 * sidebar, footer, overlays) is AppFrame, mounted once by AppShell in the
 * root layout so it survives navigation; this only wraps the page.
 *
 * The wrapper is the first element of the page segment, a plain block at the
 * top of the content: Next.js scrolls a new page to the top only when that
 * element starts above the viewport, and a sticky toolbar as the first child
 * would be skipped in favour of whatever follows it.
 */
export default function MainLayout({ children }: MainLayoutProps) {
    return <div data-page-root>{children}</div>;
}
