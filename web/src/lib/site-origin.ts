const DEFAULT_SITE_ORIGIN = "https://arcr.cc";

function parseHttpOrigin(value: string | undefined): URL | null {
    if (!value) return null;
    try {
        const url = new URL(value);
        if (
            (url.protocol !== "http:" && url.protocol !== "https:")
            || url.username
            || url.password
            || url.pathname !== "/"
            || url.search
            || url.hash
        ) {
            return null;
        }
        return url;
    } catch {
        return null;
    }
}

export function getCanonicalOrigin(): string {
    const configured = parseHttpOrigin(process.env.NEXT_PUBLIC_SITE_DOMAIN);
    if (configured && (process.env.NODE_ENV !== "production" || configured.protocol === "https:")) {
        return configured.origin;
    }
    return DEFAULT_SITE_ORIGIN;
}

export function isAllowedPublicHost(hostname: string): boolean {
    const normalized = hostname.trim().toLowerCase().replace(/\.$/, "");
    if (!normalized) return false;

    const configuredHosts = (process.env.PUBLIC_HOST_ALLOWLIST ?? "")
        .split(",")
        .map((host) => host.trim().toLowerCase().replace(/\.$/, ""))
        .filter(Boolean);
    const canonicalHostname = new URL(getCanonicalOrigin()).hostname.toLowerCase();
    if (normalized === canonicalHostname || configuredHosts.includes(normalized)) return true;

    if (
        normalized === "localhost"
        || normalized === "127.0.0.1"
        || normalized === "0.0.0.0"
        || normalized === "::1"
        || normalized.endsWith(".e2b.app")
        || normalized.endsWith(".e2b.dev")
    ) {
        return true;
    }

    return process.env.NODE_ENV !== "production";
}
