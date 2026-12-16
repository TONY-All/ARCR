/**
 * 本地开发用：从资源根目录读 /assets/<版本>/… 文件。
 * 线上由 Traefik 把 /assets/<版本>/ 分流到独立的静态资源服务（见 arcr-deploy），这里在生产构建中直接 404。
 * 资源根默认 ../../arcr-assets（相对 web/），可用 ARCR_ASSETS_DIR 覆盖。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

const ASSETS_ROOT = path.resolve(/* turbopackIgnore: true */ process.env.ARCR_ASSETS_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), "..", "..", "arcr-assets"));
const TYPES: Record<string, string> = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".json": "application/json",
    ".glb": "model/gltf-binary",
    ".ktx2": "image/ktx2",
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
    if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });
    const parts = (await params).path;
    const file = path.resolve(ASSETS_ROOT, ...parts);
    if (!file.startsWith(ASSETS_ROOT + path.sep)) return new Response(null, { status: 404 });
    try {
        const body = await readFile(file);
        return new Response(body, {
            headers: {
                "Content-Type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
                "Cache-Control": "no-cache",
            },
        });
    } catch {
        return new Response(null, { status: 404 });
    }
}
