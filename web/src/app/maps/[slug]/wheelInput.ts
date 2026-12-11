import type * as Leaflet from "leaflet";

/**
 * 地图的滚轮 / 触控板输入（取代 Leaflet 自带的 scrollWheelZoom）。
 *
 * 依据：用户在 Mac 触控板上采集的输入（?debug=1，2026-12-11）：
 * - 双指滑动是一串 deltaMode=0、ctrlKey=false 的小幅 wheel（|deltaY| 多为 2–30，最大 108），
 *   约 8 ms 一条，松手后还有约 2 秒惯性尾巴；wheelDeltaY = −3 × deltaY。
 *   Leaflet 把它们全当成缩放，两次滑动就从 1.4 级放到 3.6 级 → 这就是「交互很奇怪」。
 * - 鼠标滚轮每格 wheelDeltaY = ±120（Windows 实测 deltaY = ±100 / ±200）。
 * - 双指捏合在 Chrome / Firefox 里是 ctrlKey=true 的 wheel；Safari 另发 gesturestart / gesturechange。
 *
 * - 只看单条事件分不开：触控板快速滑动时也会出现 deltaY = −40、wheelDeltaY = 120 的事件（采集里 17 条），
 *   与 Mac 鼠标一格完全相同。所以按「流」判断：距上一条 wheel 不到 150 ms 的沿用上一条的判定
 *   （采集里流内最大间隔 90 ms），新的一串才按第一条判定；触控板滑动的第一条都是 |deltaY| 很小的非 120 倍数。
 *
 * 规则：捏合 → 跟手连续缩放；鼠标滚轮 → 按格缩放；触控板滑动 → 平移。
 */
export function installWheelInput(m: Leaflet.Map, L: typeof Leaflet): () => void {
    const el = m.getContainer();
    let pendZoom = 0;
    let pendPan: [number, number] = [0, 0];
    let anchor: Leaflet.Point | null = null;
    let raf = 0;
    let gesture: { z0: number } | null = null;
    let lastT = -Infinity;
    let lastMouse = false;

    // setZoom / setZoomAround({ animate: false }) 会走 _resetView → viewprereset，瓦片层收到后清空全部瓦片，
    // 新一级没加载完之前就是空白。改用 Leaflet 自己捏合缩放用的 _move：只发 zoom / move，
    // 瓦片层保留旧一级的瓦片拉伸显示，新一级加载好才替换；停下 150 ms 后再 _moveEnd 收尾。
    type Internal = Leaflet.Map & {
        _move(center: Leaflet.LatLng, zoom: number): Leaflet.Map;
        _moveEnd(zoomChanged: boolean): Leaflet.Map;
        _limitZoom(z: number): number;
        _stop(): void;
    };
    const im = m as Internal;
    let endTimer = 0;
    let zoomChanged = false;
    const zoomAround = (target: number, p: Leaflet.Point | null) => {
        const z = im._limitZoom(target);
        if (z === m.getZoom()) return;
        const size = m.getSize();
        const at = p ?? size.divideBy(2);
        const ll = m.containerPointToLatLng(at);
        const centerPx = m.project(ll, z).subtract(at.subtract(size.divideBy(2)));
        im._stop();
        im._move(m.unproject(centerPx, z), z);
        zoomChanged = true;
        window.clearTimeout(endTimer);
        endTimer = window.setTimeout(() => { im._moveEnd(zoomChanged); zoomChanged = false; }, 150);
    };

    const flush = () => {
        raf = 0;
        if (pendZoom) {
            const target = m.getZoom() + pendZoom;
            pendZoom = 0;
            zoomAround(target, anchor);
        }
        if (pendPan[0] || pendPan[1]) {
            m.panBy(L.point(pendPan[0], pendPan[1]), { animate: false });
            pendPan = [0, 0];
            // 触控板平移不经过拖拽，maxBoundsViscosity 管不到，这里手动夹回地图范围内
            const mb = m.options.maxBounds;
            if (mb) m.panInsideBounds(mb, { animate: false });
        }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(flush); };

    const STREAM_MS = 150;
    const classify = (e: WheelEvent) => {
        const fresh = e.timeStamp - lastT >= STREAM_MS;
        lastT = e.timeStamp;
        if (fresh) lastMouse = isMouseWheel(e);
        return lastMouse;
    };
    const isMouseWheel = (e: WheelEvent) => {
        if (e.deltaMode !== 0) return true; // 按行 / 按页滚动：只有鼠标
        const wdy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
        if (typeof wdy === "number" && wdy !== 0) return wdy % 120 === 0 && e.deltaX === 0;
        // 没有 wheelDeltaY 的浏览器（Firefox）：大步长、无横向分量的当鼠标
        return e.deltaX === 0 && Math.abs(e.deltaY) >= 50;
    };

    const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        anchor = L.point(e.clientX - rect.left, e.clientY - rect.top);
        const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1;
        if (e.ctrlKey) {
            lastT = e.timeStamp;
            if (gesture) return; // Safari 已用 gesture 事件处理捏合
            // 捏合：deltaY 每 100 缩放 1 级（Chrome 捏合单条 |deltaY| 约 1–10）
            pendZoom += (-e.deltaY * px) / 100;
        } else if (classify(e)) {
            // 鼠标滚轮：每格（120）半级
            pendZoom += Math.max(-1, Math.min(1, (-e.deltaY * px) / 200));
        } else {
            pendPan[0] += e.deltaX * px;
            pendPan[1] += e.deltaY * px;
        }
        schedule();
    };

    const onGestureStart = (e: Event) => {
        e.preventDefault();
        gesture = { z0: m.getZoom() };
    };
    const onGestureChange = (e: Event) => {
        e.preventDefault();
        const g = e as Event & { scale: number; clientX?: number; clientY?: number };
        if (!gesture) gesture = { z0: m.getZoom() };
        const rect = el.getBoundingClientRect();
        if (typeof g.clientX === "number" && typeof g.clientY === "number") anchor = L.point(g.clientX - rect.left, g.clientY - rect.top);
        pendZoom = gesture.z0 + Math.log2(g.scale) - m.getZoom();
        schedule();
    };
    const onGestureEnd = (e: Event) => {
        e.preventDefault();
        gesture = null;
    };

    m.scrollWheelZoom.disable();
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("gesturestart", onGestureStart);
    el.addEventListener("gesturechange", onGestureChange);
    el.addEventListener("gestureend", onGestureEnd);
    return () => {
        if (raf) cancelAnimationFrame(raf);
        window.clearTimeout(endTimer);
        el.removeEventListener("wheel", onWheel);
        el.removeEventListener("gesturestart", onGestureStart);
        el.removeEventListener("gesturechange", onGestureChange);
        el.removeEventListener("gestureend", onGestureEnd);
    };
}
