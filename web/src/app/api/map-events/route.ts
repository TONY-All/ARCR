import { getEventFeed } from "@/lib/map-events/server";

export const dynamic = "force-dynamic";

/** 地图事件排期（页面每分钟刷新用）。数据见 lib/map-events/server.ts。 */
export async function GET() {
    const feed = await getEventFeed();
    return Response.json(feed, { headers: { "Cache-Control": "public, max-age=30" } });
}
