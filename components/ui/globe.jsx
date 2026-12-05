'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Simplified world continent polygons [lon, lat] for crisp editorial orthographic projection.
const CONTINENTS = [
  [[-168, 65], [-145, 70], [-125, 70], [-95, 72], [-78, 62], [-55, 52], [-65, 44], [-75, 35], [-81, 25], [-90, 29], [-97, 26], [-96, 19], [-84, 10], [-78, 9], [-88, 15], [-105, 20], [-115, 31], [-124, 41], [-130, 54], [-152, 60], [-168, 65]],
  [[-52, 60], [-42, 61], [-22, 71], [-20, 81], [-48, 82], [-66, 76], [-52, 60]],
  [[-78, 9], [-68, 12], [-50, 1], [-35, -6], [-38, -15], [-42, -23], [-54, -34], [-65, -42], [-68, -54], [-74, -52], [-73, -38], [-71, -18], [-81, -5], [-78, 9]],
  [[-6, 50], [1.5, 51], [1.5, 53], [-2, 58], [-6, 57], [-10, 53], [-6, 50]],
  [[-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [9, 54], [12, 58], [5, 61], [16, 69], [28, 71], [42, 67], [55, 67], [52, 52], [38, 46], [28, 41], [23, 37], [15, 38], [12, 44], [5, 43], [-2, 37], [-9, 37]],
  [[-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [25, 32], [33, 31], [43, 12], [51, 12], [44, 2], [40, -10], [35, -25], [28, -33], [18, -35], [14, -22], [12, -6], [8, 4], [-8, 5], [-17, 15]],
  [[28, 41], [42, 42], [52, 38], [62, 54], [75, 72], [105, 76], [140, 72], [170, 66], [162, 55], [142, 52], [135, 42], [128, 35], [122, 30], [114, 22], [108, 16], [104, 2], [98, 16], [92, 21], [88, 22], [80, 13], [77, 8], [72, 20], [67, 24], [58, 25], [56, 23], [48, 29], [43, 13], [35, 29], [33, 35], [28, 41]],
  [[96, 5], [105, -6], [116, -8], [118, 1], [108, 2], [96, 5]],
  [[120, 1], [128, -3], [135, -5], [140, -3], [134, 2], [120, 1]],
  [[130, 32], [136, 34], [141, 38], [144, 44], [140, 42], [134, 36], [130, 32]],
  [[114, -22], [122, -16], [131, -12], [137, -15], [142, -11], [149, -20], [153, -28], [149, -37], [139, -35], [129, -32], [115, -34], [114, -22]],
];

const HUBS = [
  { lat: 23.8, lon: 90.3 }, // Dhaka
  { lat: 22.3, lon: 91.8 }, // Chattogram
  { lat: 22.6, lon: 88.4 }, // Kolkata
  { lat: 28.6, lon: 77.2 }, // Delhi
  { lat: 1.35, lon: 103.8 }, // Singapore
  { lat: 3.14, lon: 101.7 }, // Kuala Lumpur
  { lat: 25.2, lon: 55.3 }, // Dubai
  { lat: 51.5, lon: -0.12 }, // London
  { lat: 40.7, lon: -74.0 }, // New York
  { lat: 35.7, lon: 139.7 }, // Tokyo
];

const REGION_FOCUS = {
  Bangladesh: { lat: 23.8, lon: 90.3 },
  Dhaka: { lat: 23.8, lon: 90.3 },
  'United Kingdom': { lat: 53.5, lon: -2.0 },
  'United States': { lat: 39.8, lon: -98.5 },
  Canada: { lat: 56.1, lon: -106.3 },
  Germany: { lat: 51.1, lon: 10.4 },
  Sweden: { lat: 60.1, lon: 18.6 },
  India: { lat: 22.5, lon: 78.9 },
  Singapore: { lat: 1.35, lon: 103.8 },
  Malaysia: { lat: 3.14, lon: 101.69 },
  UAE: { lat: 25.2, lon: 55.27 },
  'Saudi Arabia': { lat: 24.7, lon: 46.67 },
  France: { lat: 46.2, lon: 2.2 },
  Netherlands: { lat: 52.1, lon: 5.29 },
  Norway: { lat: 60.4, lon: 8.46 },
};

function project(latDeg, lonDeg, centerLatRad, centerLonRad, radius, cx, cy) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const dLon = lon - centerLonRad;

  const cosC =
    Math.sin(centerLatRad) * Math.sin(lat) +
    Math.cos(centerLatRad) * Math.cos(lat) * Math.cos(dLon);

  const x = cx + radius * Math.cos(lat) * Math.sin(dLon);
  const y =
    cy -
    radius * (Math.cos(centerLatRad) * Math.sin(lat) - Math.sin(centerLatRad) * Math.cos(lat) * Math.cos(dLon));

  return { x, y, visible: cosC >= 0 };
}

export function Globe({ events = [], onSelect, activeRegion = 'Bangladesh' }) {
  const canvasRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const rotRef = useRef({ lon: 90.3, lat: 20, targetLon: 90.3, targetLat: 20, dragging: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    const focus = REGION_FOCUS[activeRegion] || REGION_FOCUS.Bangladesh;
    rotRef.current.targetLon = focus.lon;
    rotRef.current.targetLat = Math.max(-45, Math.min(55, focus.lat * 0.72));
  }, [activeRegion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tick = 0;

    const render = () => {
      const isDark = document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark';
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(260, rect.width || 440);
      const height = Math.max(260, rect.height || 340);

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      if (!rotRef.current.dragging) {
        rotRef.current.lon += (rotRef.current.targetLon - rotRef.current.lon) * 0.045;
        rotRef.current.lat += (rotRef.current.targetLat - rotRef.current.lat) * 0.045;
        if (!reducedMotion) {
          rotRef.current.targetLon += 0.03;
        }
      }

      const cx = width / 2;
      const cy = height / 2 - 8;
      const radius = Math.min(width, height) * 0.4 * zoom;
      const cLat = (rotRef.current.lat * Math.PI) / 180;
      const cLon = (rotRef.current.lon * Math.PI) / 180;

      // Editorial palette tokens — no neon, no purple
      const sphereBg = isDark ? '#121614' : '#EFECE4';
      const sphereStroke = isDark ? 'rgba(247, 245, 240, 0.22)' : 'rgba(12, 15, 13, 0.22)';
      const gridStroke = isDark ? 'rgba(247, 245, 240, 0.08)' : 'rgba(12, 15, 13, 0.09)';
      const landFill = isDark ? 'rgba(247, 245, 240, 0.12)' : 'rgba(12, 15, 13, 0.11)';
      const landStroke = isDark ? 'rgba(247, 245, 240, 0.28)' : 'rgba(12, 15, 13, 0.30)';
      const hubFill = isDark ? '#FBBF24' : '#A85D00';
      const safeColor = isDark ? '#34D399' : '#157F4C';
      const cautionColor = isDark ? '#FBBF24' : '#A85D00';
      const dangerColor = isDark ? '#F87171' : '#B91C1C';

      // Base globe circle
      ctx.fillStyle = sphereBg;
      ctx.strokeStyle = sphereStroke;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // 1px editorial latitude/longitude lines
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 0.8;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = project(lat, lon, cLat, cLon, radius, cx, cy);
          if (p.visible) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -85; lat <= 85; lat += 5) {
          const p = project(lat, lon, cLat, cLon, radius, cx, cy);
          if (p.visible) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Continents
      ctx.fillStyle = landFill;
      ctx.strokeStyle = landStroke;
      ctx.lineWidth = 0.9;
      for (const poly of CONTINENTS) {
        ctx.beginPath();
        let hasVisible = false;
        poly.forEach(([lon, lat], i) => {
          const p = project(lat, lon, cLat, cLon, radius, cx, cy);
          if (p.visible) hasVisible = true;
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        if (hasVisible) {
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Regional hub markers
      for (const hub of HUBS) {
        const p = project(hub.lat, hub.lon, cLat, cLon, radius, cx, cy);
        if (!p.visible) continue;
        ctx.fillStyle = hubFill;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stored event nodes
      for (const ev of events.slice(0, 18)) {
        const ep = project(ev.latitude ?? 23.8, ev.longitude ?? 90.3, cLat, cLon, radius, cx, cy);
        if (!ep.visible) continue;
        const color =
          ev.riskLevel === 'critical' || ev.riskLevel === 'high'
            ? dangerColor
            : ev.riskLevel === 'medium' || ev.riskLevel === 'mid'
              ? cautionColor
              : safeColor;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active focus marker (signal danger ring)
      const focus = REGION_FOCUS[activeRegion] || REGION_FOCUS.Bangladesh;
      const fp = project(focus.lat, focus.lon, cLat, cLon, radius, cx, cy);
      if (fp.visible) {
        if (!reducedMotion) {
          const pulse = (tick % 90) / 90;
          ctx.strokeStyle = isDark
            ? `rgba(248, 113, 113, ${(1 - pulse) * 0.75})`
            : `rgba(185, 28, 28, ${(1 - pulse) * 0.75})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, 5 + pulse * 18, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = dangerColor;
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Subtle dashed orbital ellipses (1px editorial rules)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.26);
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.2, radius * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
      tick += 1;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [events, activeRegion, zoom]);

  return (
    <div className="relative flex min-h-[280px] w-full flex-1 items-center justify-center sm:min-h-[340px]">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Interactive regional radar globe focused on ${activeRegion}. ${events.length} stored events plotted.`}
        onPointerDown={(e) => {
          rotRef.current.dragging = true;
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
        }}
        onPointerMove={(e) => {
          if (!rotRef.current.dragging) return;
          const dx = e.clientX - rotRef.current.lastX;
          const dy = e.clientY - rotRef.current.lastY;
          rotRef.current.lastX = e.clientX;
          rotRef.current.lastY = e.clientY;
          rotRef.current.lon -= dx * 0.45;
          rotRef.current.targetLon = rotRef.current.lon;
          rotRef.current.lat = Math.max(-55, Math.min(55, rotRef.current.lat + dy * 0.35));
          rotRef.current.targetLat = rotRef.current.lat;
        }}
        onPointerUp={() => { rotRef.current.dragging = false; }}
        onPointerLeave={() => { rotRef.current.dragging = false; }}
        onClick={() => {
          if (events[0]) onSelect?.(events[0]);
        }}
        className="h-[280px] w-full max-w-[460px] cursor-grab active:cursor-grabbing sm:h-[340px]"
      />

      <div className="pointer-events-none absolute top-2 flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-[var(--signal-danger)]" aria-hidden="true" />
        <span>Focus: <strong className="font-semibold text-foreground">{activeRegion}</strong></span>
      </div>

      <div className="absolute bottom-3 right-2 z-30 flex flex-col gap-1 sm:right-3">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
          aria-label="Zoom in globe"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
          aria-label="Zoom out globe"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
