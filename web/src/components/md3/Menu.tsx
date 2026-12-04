"use client";
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import LocalizedLink from "@/components/LocalizedLink";
import { usePathname } from "next/navigation";
import { cn, withOverrides } from "./cn";
import { Icon } from "./Icon";
import { mdCheck } from "./icons";
import { isKeyboardEventComposing } from "@/lib/shortcuts";
import { OverlayParentContext, useOverlay } from "./useOverlay";

/* ==========================================================================
   Menu (DESIGN.md 8.7): anchored popup list on a dark layer-3 surface, 8
   corners, a faint 1px line and the overlay halo; fades in with a 4px drop.
   Uses a portal + fixed positioning so it escapes overflow:hidden parents.
   ========================================================================== */

export interface MenuItemDef {
    key: string;
    label: React.ReactNode;
    icon?: string;
    trailing?: React.ReactNode;
    selected?: boolean;
    disabled?: boolean;
    /** Render this item as a native localized navigation link. */
    href?: string;
    preFetch?: boolean;
    ariaCurrent?: React.AriaAttributes["aria-current"];
    onSelect?: () => void;
    /** Render a divider before this item. */
    dividerBefore?: boolean;
}

export interface MenuProps {
    /** Render the anchor. Receives props to spread onto the trigger button. */
    anchor: (props: {
        ref: React.Ref<HTMLButtonElement>;
        onClick: () => void;
        "aria-haspopup": "menu";
        "aria-expanded": boolean;
        "aria-controls": string;
    }) => React.ReactNode;
    items: ReadonlyArray<MenuItemDef>;
    align?: "start" | "end";
    /** Match the menu width to the anchor (for select-style menus). */
    matchAnchorWidth?: boolean;
    className?: string;
}

export function Menu({ anchor, items, align = "start", matchAnchorWidth, className }: MenuProps) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState<{ top: number; left: number; right: number; width: number; flipUp: boolean } | null>(null);
    const anchorRef = useRef<HTMLButtonElement>(null);
    const [activeKey, setActiveKey] = useState(() => items.find((item) => !item.disabled)?.key);
    const closeMenu = useCallback(() => {
        setOpen(false);
        anchorRef.current?.focus();
    }, []);
    const { overlayRef: menuRef, overlayContext, onFocusCapture, isTopOverlay } = useOverlay(open, closeMenu, { syncHistory: false, modal: false });

    useEffect(() => {
        // Route changes should never leave a portaled menu open.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setOpen(false);
    }, [pathname]);
    const menuId = useId();
    const tabStopKey = items.some((item) => item.key === activeKey && !item.disabled) ? activeKey : items.find((item) => !item.disabled)?.key;

    const place = useCallback(() => {
        const el = anchorRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const spaceBelow = window.innerHeight - r.bottom;
        const flipUp = spaceBelow < 240 && r.top > spaceBelow;
        const maxMenuWidth = matchAnchorWidth ? Math.max(r.width, 280) : 280;
        setPos({
            top: flipUp ? r.top : r.bottom,
            left: Math.max(8, Math.min(r.left, window.innerWidth - maxMenuWidth - 8)),
            right: Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - maxMenuWidth - 8)),
            width: r.width,
            flipUp,
        });
    }, [matchAnchorWidth]);

    useLayoutEffect(() => {
        if (!open) return;
        place();
        const onScroll = () => place();
        window.addEventListener("resize", onScroll);
        window.addEventListener("scroll", onScroll, true);
        return () => {
            window.removeEventListener("resize", onScroll);
            window.removeEventListener("scroll", onScroll, true);
        };
    }, [open, place]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => {
            if (!isTopOverlay()) return;
            const t = e.target as Node;
            if (menuRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
            setOpen(false);
        };
        document.addEventListener("pointerdown", onDown);
        return () => document.removeEventListener("pointerdown", onDown);
    }, [open, menuRef, isTopOverlay]);

    const onMenuKeyDown = (e: React.KeyboardEvent) => {
        if (!isTopOverlay() || !e.currentTarget.contains(e.target as Node) || e.defaultPrevented || isKeyboardEventComposing(e.nativeEvent)) return;
        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            closeMenu();
            return;
        }
        if (e.key === "Tab") {
            e.stopPropagation();
            closeMenu();
            return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
        e.preventDefault();
        const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled]):not([aria-disabled="true"])') ?? []);
        if (!nodes.length) return;
        const idx = nodes.indexOf(document.activeElement as HTMLElement);
        const next =
            e.key === "Home" ? 0 : e.key === "End" ? nodes.length - 1 : idx < 0 ? (e.key === "ArrowDown" ? 0 : nodes.length - 1) : (idx + (e.key === "ArrowDown" ? 1 : -1) + nodes.length) % nodes.length;
        nodes[next]?.focus();
    };

    return (
        <>
            {anchor({
                ref: anchorRef,
                onClick: () => {
                    setActiveKey(items.find((item) => !item.disabled)?.key);
                    setOpen((v) => !v);
                },
                "aria-haspopup": "menu",
                "aria-expanded": open,
                "aria-controls": menuId,
            })}
            {open &&
                pos &&
                createPortal(
                    <OverlayParentContext.Provider value={overlayContext}>
                    <div
                        ref={menuRef}
                        onFocusCapture={onFocusCapture}
                        id={menuId}
                        role="menu"
                        tabIndex={-1}
                        onKeyDown={onMenuKeyDown}
                        className={withOverrides(
                            "md3-menu-enter fixed z-[300] max-h-[min(60vh,420px)] min-w-[112px] max-w-[280px] overflow-y-auto rounded-ar-md border border-ar-line-faint bg-ar-layer-3 p-1 text-ar-fg shadow-ar-overlay",
                            className,
                        )}
                        style={{
                            top: pos.flipUp ? undefined : pos.top + 4,
                            bottom: pos.flipUp ? window.innerHeight - pos.top + 4 : undefined,
                            left: align === "start" ? pos.left : undefined,
                            right: align === "end" ? pos.right : undefined,
                            minWidth: matchAnchorWidth ? pos.width : undefined,
                            maxWidth: matchAnchorWidth ? Math.max(pos.width, 280) : undefined,
                            transformOrigin: pos.flipUp ? "bottom" : "top",
                        }}
                    >
                        {items.map((item) => (
                            <React.Fragment key={item.key}>
                                {item.dividerBefore && <div role="separator" className="-mx-1 my-1 h-px bg-ar-line-faint" />}
                                {(() => {
                                    const content = (
                                        <>
                                            {item.icon ? (
                                                <Icon path={item.icon} size={20} className={item.selected ? "" : "text-ar-fg-muted"} />
                                            ) : item.selected !== undefined ? (
                                                <span className="w-5">{item.selected && <Icon path={mdCheck} size={20} />}</span>
                                            ) : null}
                                            <span className="min-w-0 flex-1 truncate">{item.label}</span>
                                            {item.trailing && <span className="type-ar-caption text-ar-fg-muted">{item.trailing}</span>}
                                        </>
                                    );
                                    const itemClassName = cn(
                                        // 36 high, 4 corners; hover and the keyboard highlight are layer 4, the
                                        // selected item gets a 2px amber bar on its leading edge. No glow (too dense).
                                        "relative flex h-9 w-full items-center gap-3 rounded-ar-sm px-3 text-left type-ar-details outline-none",
                                        "transition-colors duration-ar-micro ease-ar-standard hover:bg-ar-layer-4 focus-visible:bg-ar-layer-4",
                                        item.selected
                                            ? "text-ar-fg before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-ar-complementary"
                                            : "text-ar-fg-subtle hover:text-ar-fg focus-visible:text-ar-fg",
                                        item.disabled ? "pointer-events-none opacity-40" : "cursor-pointer",
                                    );
                                    const commonProps = {
                                        role: item.selected === undefined ? "menuitem" : "menuitemradio",
                                        tabIndex: item.disabled ? -1 : item.key === tabStopKey ? 0 : -1,
                                        onFocus: () => setActiveKey(item.key),
                                        "aria-checked": item.selected === undefined ? undefined : item.selected,
                                    } as const;
                                    if (item.href) {
                                        return (
                                            <LocalizedLink
                                                href={item.href}
                                                prefetch={item.preFetch}
                                                aria-current={item.ariaCurrent}
                                                aria-disabled={item.disabled || undefined}
                                                {...commonProps}
                                                className={itemClassName}
                                                onClick={(event) => {
                                                    if (item.disabled) {
                                                        event.preventDefault();
                                                        return;
                                                    }
                                                    item.onSelect?.();
                                                    setOpen(false);
                                                }}
                                            >
                                                {content}
                                            </LocalizedLink>
                                        );
                                    }
                                    return (
                                        <button
                                            type="button"
                                            disabled={item.disabled}
                                            {...commonProps}
                                            className={itemClassName}
                                            onClick={() => {
                                                item.onSelect?.();
                                                closeMenu();
                                            }}
                                        >
                                            {content}
                                        </button>
                                    );
                                })()}
                            </React.Fragment>
                        ))}
                    </div>
                    </OverlayParentContext.Provider>,
                    document.body,
                )}
        </>
    );
}

export default Menu;
