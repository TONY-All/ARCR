"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import LocalizedLink from "@/components/LocalizedLink";
import BrandLogo from "@/components/common/BrandLogo";
import { Icon, IconButton, cn } from "@/components/md3";
import { mdClose, mdHome } from "@/components/md3/icons";
import { useI18n } from "@/contexts/I18nContext";
import { stripRouteLocale } from "@/lib/locale-routing";
import { md3EffectsDefault, md3SpatialDefault, reducedMotionFade } from "@/lib/motion";
import { NAV_GROUPS, NAV_GROUP_LABEL_KEYS, NAV_ITEM_LABEL_KEYS } from "@/lib/navigation";
import { useOverlay } from "@/components/md3/useOverlay";

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
    isDesktopCollapsed: boolean;
}

/* Navigation items (DESIGN.md 9.1): no glow, hover only brightens the text;
   the current page gets a 2px fg pill frame, the same language as tabs. */
const NAV_ITEM_STATE = {
    active: "text-ar-fg ring-2 ring-inset ring-ar-fg",
    idle: "text-ar-fg-muted hover:text-ar-fg",
};

interface SidebarLinkProps {
    href: string;
    label: string;
    icon?: string;
    active: boolean;
    reserved?: boolean;
    reservedLabel: string;
    onClick?: () => void;
}

/** Expanded item: 40px pill, uppercase UI type, optional "reserved" tag. */
function SidebarLink({ href, label, icon, active, reserved, reservedLabel, onClick }: SidebarLinkProps) {
    return (
        <LocalizedLink
            href={href}
            prefetch={false}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
            className={cn(
                "focus-ring flex h-10 items-center gap-3 rounded-ar-pill px-4 type-ar-subheader",
                "transition-colors duration-ar-micro ease-ar-standard",
                active ? NAV_ITEM_STATE.active : NAV_ITEM_STATE.idle,
            )}
        >
            {icon && <Icon path={icon} size={20} />}
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {reserved && (
                // A hollow marker instead of a text tag: uppercase UI type leaves no
                // room for both in a 276px rail (EN/JA labels were truncated).
                <span title={reservedLabel} className="flex shrink-0 items-center">
                    <span aria-hidden className="size-2 rounded-full ring-[1.5px] ring-inset ring-ar-fg-muted" />
                    <span className="sr-only">{reservedLabel}</span>
                </span>
            )}
        </LocalizedLink>
    );
}

/** Collapsed rail item: a 24px icon in a 40px circle, framed when current. */
function SidebarRailLink({ href, label, icon, active }: Pick<SidebarLinkProps, "href" | "label" | "icon" | "active">) {
    return (
        <LocalizedLink
            href={href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            title={label}
            className={cn(
                "focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                "transition-colors duration-ar-micro ease-ar-standard",
                active ? NAV_ITEM_STATE.active : NAV_ITEM_STATE.idle,
            )}
        >
            <Icon path={icon ?? mdHome} size={24} />
        </LocalizedLink>
    );
}

export default function Sidebar({ isOpen, onClose, isDesktopCollapsed }: SidebarProps) {
    const pathname = usePathname() || "/";
    const { t } = useI18n();
    const reduced = useReducedMotion();
    const { overlayRef } = useOverlay(isOpen, onClose, { syncHistory: false });

    const internalPath = stripRouteLocale(pathname).internalPath.replace(/\/$/, "") || "/";

    const isActive = (href: string) => {
        const clean = href.replace(/\/$/, "") || "/";
        if (clean === "/") return internalPath === "/";
        return internalPath === clean || internalPath.startsWith(clean + "/");
    };

    const reservedLabel = t("common.placeholder.badge");
    const groupTitleClass = "flex items-center gap-2 px-4 pb-1 pt-2 type-ar-h6 text-ar-fg-muted";

    return (
        <>
            {/* Desktop: docked glass pane under the top bar, edged on the right. */}
            {/* Width follows html[data-sidebar]; it only animates while a toggle sets html[data-sidebar-animating]. */}
            <aside
                aria-label="Primary navigation"
                data-sidebar-pane
                className={cn(
                    "fixed bottom-0 left-0 top-[var(--app-bar-h)] z-40 hidden flex-col overflow-hidden lg:flex",
                    "w-[var(--sidebar-w)] border-r border-ar-line-faint bg-[var(--md3-glass-tint)]",
                    "[-webkit-backdrop-filter:var(--md3-glass-blur)] [backdrop-filter:var(--md3-glass-blur)]",
                )}
            >
                <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
                    {isDesktopCollapsed ? (
                        <div className="flex flex-col items-center gap-2">
                            <SidebarRailLink
                                href="/"
                                icon={mdHome}
                                label={t("layout.breadcrumb.home")}
                                active={isActive("/")}
                            />
                            <span aria-hidden="true" className="my-1 h-px w-8 bg-ar-line-faint" />
                            {NAV_GROUPS.flatMap((group) => group.items).map((item) => (
                                <SidebarRailLink
                                    key={item.href}
                                    href={item.href}
                                    icon={item.iconPath}
                                    label={t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                    active={isActive(item.href)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <SidebarLink
                                href="/"
                                icon={mdHome}
                                label={t("layout.breadcrumb.home")}
                                active={isActive("/")}
                                reservedLabel={reservedLabel}
                            />

                            {NAV_GROUPS.map((group) => (
                                <div key={group.href} className="space-y-1">
                                    <div className={groupTitleClass}>
                                        {t(NAV_GROUP_LABEL_KEYS[group.href] ?? group.href)}
                                    </div>
                                    {group.items.map((item) => (
                                        <SidebarLink
                                            key={item.href}
                                            href={item.href}
                                            icon={item.iconPath}
                                            label={t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                            active={isActive(item.href)}
                                            reserved={item.reserved}
                                            reservedLabel={reservedLabel}
                                        />
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </aside>

            {/* Mobile: modal navigation drawer sliding in from the left edge. */}
            <AnimatePresence>
                {isOpen && (
                    <div className="fixed inset-0 z-[75] lg:hidden">
                        <motion.div
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={reduced ? reducedMotionFade : md3EffectsDefault}
                            onClick={onClose}
                            className="absolute inset-0 bg-ar-backdrop"
                        />
                        <motion.aside
                            ref={overlayRef}
                            role="dialog"
                            aria-modal="true"
                            aria-label="Mobile navigation"
                            tabIndex={-1}
                            initial={reduced ? { opacity: 0 } : { x: "-100%" }}
                            animate={reduced ? { opacity: 1 } : { x: 0 }}
                            exit={reduced ? { opacity: 0 } : { x: "-100%" }}
                            transition={reduced ? reducedMotionFade : md3SpatialDefault}
                            className="glass-thick relative flex h-full w-72 max-w-[85vw] flex-col rounded-r-ar-lg text-ar-fg outline-none"
                        >
                            <div className="flex h-[var(--app-bar-h)] shrink-0 items-center justify-between border-b border-ar-line-faint pl-4 pr-2">
                                <LocalizedLink
                                    href="/"
                                    onClick={onClose}
                                    aria-label={t("layout.nav.home")}
                                    className="focus-ring flex h-10 items-center rounded-ar-pill px-1"
                                >
                                    <BrandLogo className="h-5 w-auto text-ar-fg" />
                                </LocalizedLink>
                                <IconButton
                                    icon={mdClose}
                                    label={t("common.action.close")}
                                    onClick={onClose}
                                />
                            </div>

                            <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
                                <SidebarLink
                                    href="/"
                                    icon={mdHome}
                                    label={t("layout.breadcrumb.home")}
                                    active={isActive("/")}
                                    reservedLabel={reservedLabel}
                                    onClick={onClose}
                                />
                                {NAV_GROUPS.map((group) => (
                                    <div key={group.href} className="space-y-1">
                                        <div className={groupTitleClass}>
                                            {group.iconPath && <Icon path={group.iconPath} size={16} />}
                                            <span>{t(NAV_GROUP_LABEL_KEYS[group.href] ?? group.href)}</span>
                                        </div>
                                        {group.items.map((item) => (
                                            <SidebarLink
                                                key={item.href}
                                                href={item.href}
                                                icon={item.iconPath}
                                                label={t(NAV_ITEM_LABEL_KEYS[item.href] ?? item.href)}
                                                active={isActive(item.href)}
                                                reserved={item.reserved}
                                                reservedLabel={reservedLabel}
                                                onClick={onClose}
                                            />
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
