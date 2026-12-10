"use client";
import React from "react";
import { cn } from "./cn";

/* ==========================================================================
   Standard button group: related buttons in a row, 12px apart (DESIGN.md 8.6).
   The MD3 press expansion is gone: ARC has no shape or size change on press
   (DESIGN.md 7.2). The gap keeps the 4px glow rings of neighbours apart.
   (ConnectedButtonGroup, for choosing among options, is in Segmented.tsx.)
   ========================================================================== */

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
}

export function ButtonGroup({ className, children, ...rest }: ButtonGroupProps) {
    return (
        <div role="group" className={cn("inline-flex shrink-0 items-center gap-3", className)} {...rest}>
            {children}
        </div>
    );
}

export default ButtonGroup;
