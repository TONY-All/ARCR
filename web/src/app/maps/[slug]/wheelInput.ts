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
 *
 * 鼠标平滑照游戏 UMapWidget（AngelScript Pioneer.UI.Ingame.Map.MapWidget，0.2.137.147 字节码）：
 * 输入只改 TargetMapScale / TargetPanPosition，Tick 里
 *   CurrentMapScale = Lerp(CurrentMapScale, TargetMapScale, DeltaTime × PanAndZoomBlendSpeed)
 *   CurrentPanPosition = Lerp(CurrentPanPosition, TargetPanPosition, DeltaTime × PanAndZoomBlendSpeed)
 * PanAndZoomBlendSpeed = 8（MapWidgetConstants）。这里鼠标滚轮缩放和鼠标拖动都按同样的方式追目标；
 * 触控板的滑动 / 捏合本身由系统做了平滑，仍然跟手直接生效。
 */
const BLEND_SPEED = 8;
/**
 * 收尾最低缩放速度（级 / 秒）。纯指数逼近的拖尾很长（剩 1 级时要约 0.8 秒才进 0.002 级），
 * 而最后几百毫秒每帧只挪零点几像素、肉眼只看到图标在抖。剩余量 × 8 低于这个速度后改为匀速走完，
 * 一次滚动的收尾从约 700 ms 缩到约 300 ms，终点不跳。
 */
const MIN_ZOOM_SPEED = 0.6;

/**
 * 图标不取整：Leaflet 的 Marker.update 把位置 round() 到整数像素，而瓦片层按小数像素缩放，
 * 缩放收尾时底图每帧挪零点几像素、图标却一格一格跳 1 像素，看起来就是图标在抖。
 * （latLngToLayerPoint 本身也取整）。改成小数像素定位后图标和底图同步移动（像素原点仍取整，图标与瓦片共用它，不会错开）。
 */
let markerPatched = false;
function patchMarkerSubpixel(L: typeof Leaflet) {
    if (markerPatched) return;
    markerPatched = true;
    type M = Leaflet.Marker & { _icon?: HTMLElement; _map?: Leaflet.Map; _latlng: Leaflet.LatLng; _setPos(p: Leaflet.Point): void };
    L.Marker.include({
        update(this: M) {
            // latLngToLayerPoint 内部也会 _round()，这里直接 project − 像素原点
            if (this._icon && this._map) this._setPos(this._map.project(this._latlng).subtract(this._map.getPixelOrigin()));
            return this;
        },
    });
    // 瓦片层同理：GridLayer._setZoomTransform 把每一级的平移 round() 了，缩放中整层底图会相对图标错开最多半像素
    type G = Leaflet.GridLayer & { _map: Leaflet.Map & { _getNewPixelOrigin(c: Leaflet.LatLng, z: number): Leaflet.Point } };
    type Level = { el: HTMLElement; origin: Leaflet.Point; zoom: number };
    L.GridLayer.include({
        _setZoomTransform(this: G, level: Level, center: Leaflet.LatLng, zoom: number) {
            const scale = this._map.getZoomScale(zoom, level.zoom);
            const translate = level.origin.multiplyBy(scale).subtract(this._map._getNewPixelOrigin(center, zoom));
            L.DomUtil.setTransform(level.el, translate, scale);
        },
    });
}
export function installWheelInput(m: Leaflet.Map, L: typeof Leaflet): () => void {
    patchMarkerSubpixel(L);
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
    /**
     * 以屏幕点 p 为锚缩放到 target。锚点每帧按「当前实际显示的视图」反推：Leaflet 把像素原点取整，
     * 用显示出来的状态反推能让下一帧的取整和这一帧对上（实测比整串滚轮固定锚点少一半以上的 1 像素来回跳）。
     * 新中心每帧都夹在 maxBounds 内，缩小到边缘时过程中就贴边，收尾时没有 moveend 的回弹。
     * 不用 Leaflet 的 _limitCenter：它对 1 像素以内的偏差不处理、偏移量还会取整，逐帧调用时会来回跳。
     */
    const zoomAround = (target: number, p: Leaflet.Point | null) => {
        const z = im._limitZoom(target);
        if (z === m.getZoom()) return;
        const size = m.getSize();
        const half = size.divideBy(2);
        const at = p ?? half;
        const ll = m.containerPointToLatLng(at);
        let centerPx = m.project(ll, z).subtract(at.subtract(half));
        const mb = m.options.maxBounds;
        if (mb) {
            // 不取整的夹边：地图比视口小的那一维居中，否则把中心夹在 [边 + 半屏, 边 − 半屏]
            const llb = L.latLngBounds(mb as Leaflet.LatLngBoundsLiteral);
            const a = m.project(llb.getNorthWest(), z), b = m.project(llb.getSouthEast(), z);
            const fit = (c: number, lo: number, hi: number, h: number) =>
                hi - lo <= 2 * h ? (lo + hi) / 2 : Math.min(hi - h, Math.max(lo + h, c));
            centerPx = L.point(fit(centerPx.x, Math.min(a.x, b.x), Math.max(a.x, b.x), half.x),
                fit(centerPx.y, Math.min(a.y, b.y), Math.max(a.y, b.y), half.y));
        }
        const center = m.unproject(centerPx, z);
        im._stop();
        im._move(center, z);
        zoomChanged = true;
        window.clearTimeout(endTimer);
        endTimer = window.setTimeout(() => { im._moveEnd(zoomChanged); zoomChanged = false; }, 150);
    };

    // ---- 鼠标平滑：目标缩放 / 剩余平移量，每帧按 dt × 8 逼近 ----
    let tz: number | null = null;          // 鼠标滚轮的目标缩放级
    let zAnchor: Leaflet.Point | null = null;
    let rem: [number, number] = [0, 0];    // 鼠标拖动尚未走完的平移（像素）
    let smoothRaf = 0;
    let lastFrame = 0;
    const clampInside = () => {
        const mb = m.options.maxBounds;
        if (!mb) return false;
        const before = m.getCenter();
        m.panInsideBounds(mb, { animate: false });
        return !m.getCenter().equals(before);
    };
    const smoothStep = (now: number) => {
        const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 1 / 60;
        lastFrame = now;
        const a = Math.min(1, dt * BLEND_SPEED);
        let busy = false;
        if (tz !== null) {
            const z = m.getZoom();
            const d = tz - z, step = Math.max(Math.abs(d) * a, MIN_ZOOM_SPEED * dt);
            const next = Math.abs(d) <= step ? tz : z + Math.sign(d) * step;
            zoomAround(next, zAnchor);
            if (next === tz || m.getZoom() !== next) tz = null; // 到达或被上下限挡住
            else busy = true;
        }
        if (rem[0] || rem[1]) {
            const step: [number, number] = Math.hypot(rem[0], rem[1]) < 0.5 ? rem : [rem[0] * a, rem[1] * a];
            m.panBy(L.point(step[0], step[1]), { animate: false });
            rem = [rem[0] - step[0], rem[1] - step[1]];
            if (clampInside()) rem = [0, 0];
            if (rem[0] || rem[1]) busy = true;
        }
        smoothRaf = busy ? requestAnimationFrame(smoothStep) : 0;
        if (!busy) lastFrame = 0;
    };
    const kick = () => { if (!smoothRaf) smoothRaf = requestAnimationFrame(smoothStep); };

    // 鼠标拖动：拦下 Leaflet 自带拖拽（只拦鼠标，触摸仍走 Leaflet），按目标平滑
    let drag: { x: number; y: number; moved: boolean } | null = null;
    const onMouseDown = (e: MouseEvent) => {
        if (e.button !== 0) return;
        const t = e.target as HTMLElement;
        if (t.closest(".leaflet-control")) return;
        e.stopPropagation();
        drag = { x: e.clientX, y: e.clientY, moved: false };
        el.classList.add("is-dragging");
    };
    const onMouseMove = (e: MouseEvent) => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 3) return;
        drag.moved = true;
        rem = [rem[0] - dx, rem[1] - dy];
        drag.x = e.clientX; drag.y = e.clientY;
        kick();
    };
    const onMouseUp = () => {
        if (!drag) return;
        const moved = drag.moved;
        drag = null;
        el.classList.remove("is-dragging");
        if (moved) {
            // 拖动松手后吞掉这次 click，免得点中标记或关掉详情
            const swallow = (ev: MouseEvent) => { ev.stopPropagation(); ev.preventDefault(); };
            el.addEventListener("click", swallow, { capture: true, once: true });
            window.setTimeout(() => el.removeEventListener("click", swallow, { capture: true }), 0);
        }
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
            // 鼠标滚轮：每格（120）半级，平滑追目标
            const step = Math.max(-1, Math.min(1, (-e.deltaY * px) / 200));
            tz = Math.max(m.getMinZoom(), Math.min(m.getMaxZoom(), (tz ?? m.getZoom()) + step));
            zAnchor = anchor;
            kick();
            return;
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
    el.addEventListener("mousedown", onMouseDown, { capture: true });
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    el.addEventListener("gesturestart", onGestureStart);
    el.addEventListener("gesturechange", onGestureChange);
    el.addEventListener("gestureend", onGestureEnd);
    return () => {
        if (raf) cancelAnimationFrame(raf);
        if (smoothRaf) cancelAnimationFrame(smoothRaf);
        window.clearTimeout(endTimer);
        el.removeEventListener("mousedown", onMouseDown, { capture: true });
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        el.removeEventListener("wheel", onWheel);
        el.removeEventListener("gesturestart", onGestureStart);
        el.removeEventListener("gesturechange", onGestureChange);
        el.removeEventListener("gestureend", onGestureEnd);
    };
}
