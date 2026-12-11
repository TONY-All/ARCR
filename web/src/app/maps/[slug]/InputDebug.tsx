"use client";

import React, { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

/**
 * 地图输入调试（?debug=1）：在地图容器上以捕获阶段记录滚轮、Safari 手势、触摸、指针事件，
 * 以及 Leaflet 的缩放 / 平移事件，用来分析 Mac 触控板等设备的输入特征。
 * 「发送」写到开发服务器的 web/.debug/map-input.jsonl；「复制」放进剪贴板。
 */
type Row = Record<string, string | number | boolean | null>;

const MAX = 20000;

export default function InputDebug({ host, getMap }: { host: React.RefObject<HTMLDivElement | null>; getMap: () => Leaflet.Map | null }) {
    const rows = useRef<Row[]>([]);
    const t0 = useRef(0);
    const [count, setCount] = useState(0);
    const [last, setLast] = useState<string[]>([]);
    const [status, setStatus] = useState("");
    const [note, setNote] = useState("");

    useEffect(() => {
        const el = host.current;
        if (!el) return;
        t0.current = performance.now();
        const ts = () => Math.round((performance.now() - t0.current) * 10) / 10;
        const zoom = () => {
            const m = getMap();
            return m ? Math.round(m.getZoom() * 1000) / 1000 : null;
        };
        const push = (r: Row) => {
            if (rows.current.length >= MAX) return;
            rows.current.push(r);
        };
        let tick = 0;
        const refresh = () => {
            if (tick) return;
            tick = window.setTimeout(() => {
                tick = 0;
                setCount(rows.current.length);
                setLast(rows.current.slice(-6).map((r) => Object.entries(r).map(([k, v]) => `${k}=${v}`).join(" ")));
            }, 200);
        };

        const onWheel = (e: WheelEvent) => {
            const legacy = e as WheelEvent & { wheelDeltaY?: number; wheelDelta?: number };
            push({
                ev: "wheel", t: ts(), dx: e.deltaX, dy: e.deltaY, dz: e.deltaZ, mode: e.deltaMode,
                ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey,
                wdy: legacy.wheelDeltaY ?? null, wd: legacy.wheelDelta ?? null, z: zoom(),
            });
            refresh();
        };
        const onGesture = (e: Event) => {
            const g = e as Event & { scale?: number; rotation?: number };
            push({ ev: e.type, t: ts(), scale: g.scale ?? null, rot: g.rotation ?? null, z: zoom() });
            refresh();
        };
        const onTouch = (e: TouchEvent) => {
            push({ ev: e.type, t: ts(), n: e.touches.length, z: zoom() });
            refresh();
        };
        const onPointer = (e: PointerEvent) => {
            push({ ev: e.type, t: ts(), type: e.pointerType, btn: e.button, z: zoom() });
            refresh();
        };
        const opt = { capture: true, passive: true } as const;
        el.addEventListener("wheel", onWheel, opt);
        for (const g of ["gesturestart", "gesturechange", "gestureend"]) el.addEventListener(g, onGesture, opt);
        for (const g of ["touchstart", "touchend"] as const) el.addEventListener(g, onTouch, opt);
        for (const g of ["pointerdown", "pointerup"] as const) el.addEventListener(g, onPointer, opt);

        const m = getMap();
        const mapEvents = ["zoomstart", "zoomend", "movestart", "moveend"];
        const onMap = (e: Leaflet.LeafletEvent) => {
            push({ ev: `map.${e.type}`, t: ts(), z: zoom() });
            refresh();
        };
        for (const n of mapEvents) m?.on(n, onMap);

        push({ ev: "start", t: 0, ua: navigator.userAgent, dpr: window.devicePixelRatio, w: window.innerWidth, h: window.innerHeight, z: zoom() });
        refresh();
        return () => {
            el.removeEventListener("wheel", onWheel, opt);
            for (const g of ["gesturestart", "gesturechange", "gestureend"]) el.removeEventListener(g, onGesture, opt);
            for (const g of ["touchstart", "touchend"] as const) el.removeEventListener(g, onTouch, opt);
            for (const g of ["pointerdown", "pointerup"] as const) el.removeEventListener(g, onPointer, opt);
            for (const n of mapEvents) m?.off(n, onMap);
            if (tick) window.clearTimeout(tick);
        };
    }, [host, getMap]);

    const payload = () => JSON.stringify({ page: location.pathname, note, rows: rows.current });
    const send = async () => {
        setStatus("发送中…");
        try {
            const r = await fetch("/api/map-debug/", { method: "POST", headers: { "content-type": "application/json" }, body: payload() });
            setStatus(r.ok ? `已发送 ${rows.current.length} 条` : `发送失败 ${r.status}`);
        } catch (err) {
            setStatus(`发送失败 ${String(err)}`);
        }
    };
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(payload());
            setStatus("已复制");
        } catch {
            setStatus("复制失败（http 下浏览器可能不允许，改用发送）");
        }
    };
    const clear = () => {
        rows.current = [];
        t0.current = performance.now();
        setCount(0);
        setLast([]);
        setStatus("已清空");
    };

    return (
        <div className="ar-map-debug" role="region" aria-label="输入调试">
            <div className="ar-map-debug__head">
                <strong>输入调试</strong>
                <span>{count} 条</span>
                <button type="button" onClick={send}>发送</button>
                <button type="button" onClick={copy}>复制</button>
                <button type="button" onClick={clear}>清空</button>
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="备注：刚才做了什么（比如：双指上下滑、双指捏合）" />
            <pre>{last.join("\n")}</pre>
            {status && <p>{status}</p>}
        </div>
    );
}
