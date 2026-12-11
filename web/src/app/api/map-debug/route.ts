import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * 地图输入调试回传（只在开发服务器上可用）：地图页加 ?debug=1 后，面板里的「发送」把采集到的
 * 滚轮 / 手势 / 触摸事件 POST 到这里，按行追加到 web/.debug/map-input.jsonl，供本机分析调优。
 */
export async function POST(request: Request) {
    if (process.env.NODE_ENV === "production") return new Response("disabled", { status: 403 });
    const body = await request.text();
    if (body.length > 5_000_000) return new Response("too large", { status: 413 });
    let parsed: unknown;
    try {
        parsed = JSON.parse(body);
    } catch {
        return new Response("bad json", { status: 400 });
    }
    const dir = path.join(process.cwd(), ".debug");
    await mkdir(dir, { recursive: true });
    const line = JSON.stringify({ receivedAt: new Date().toISOString(), ...(parsed as object) });
    await appendFile(path.join(dir, "map-input.jsonl"), line + "\n", "utf8");
    return Response.json({ ok: true });
}
