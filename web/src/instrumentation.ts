/** 服务端启动时开始定时拉取地图事件排期（只在 Node 运行时）。 */
export async function register() {
    if (process.env.NEXT_RUNTIME !== "nodejs") return;
    const { startPolling } = await import("@/lib/map-events/server");
    startPolling();
}
