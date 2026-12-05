'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

// Simplified world continent outlines [lon, lat] for crisp orthographic 3D projection.
const CONTINENTS = [
  // North America
  [[-168, 65], [-145, 70], [-125, 70], [-95, 72], [-78, 62], [-55, 52], [-65, 44], [-75, 35], [-81, 25], [-90, 29], [-97, 26], [-96, 19], [-84, 10], [-78, 9], [-88, 15], [-105, 20], [-115, 31], [-124, 41], [-130, 54], [-152, 60], [-168, 65]],
  // Greenland
  [[-52, 60], [-42, 61], [-22, 71], [-20, 81], [-48, 82], [-66, 76], [-52, 60]],
  // South America
  [[-78, 9], [-68, 12], [-50, 1], [-35, -6], [-38, -15], [-42, -23], [-54, -34], [-65, -42], [-68, -54], [-74, -52], [-73, -38], [-71, -18], [-81, -5], [-78, 9]],
  // UK & Ireland
  [[-6, 50], [1.5, 51], [1.5, 53], [-2, 58], [-6, 57], [-10, 53], [-6, 50]],
  // Europe
  [[-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [9, 54], [12, 58], [5, 61], [16, 69], [28, 71], [42, 67], [55, 67], [52, 52], [38, 46], [28, 41], [23, 37], [15, 38], [12, 44], [5, 43], [-2, 37], [-9, 37]],
  // Africa
  [[-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [25, 32], [33, 31], [43, 12], [51, 12], [44, 2], [40, -10], [35, -25], [28, -33], [18, -35], [14, -22], [12, -6], [8, 4], [-8, 5], [-17, 15]],
  // Middle East & Asia
  [[28, 41], [42, 42], [52, 38], [62, 54], [75, 72], [105, 76], [140, 72], [170, 66], [162, 55], [142, 52], [135, 42], [128, 35], [122, 30], [114, 22], [108, 16], [104, 2], [98, 16], [92, 21], [88, 22], [80, 13], [77, 8], [72, 20], [67, 24], [58, 25], [56, 23], [48, 29], [43, 13], [35, 29], [33, 35], [28, 41]],
  // Indonesia / Maritime SE Asia
  [[96, 5], [105, -6], [116, -8], [118, 1], [108, 2], [96, 5]],
  [[120, 1], [128, -3], [135, -5], [140, -3], [134, 2], [120, 1]],
  // Japan
  [[130, 32], [136, 34], [141, 38], [144, 44], [140, 42], [134, 36], [130, 32]],
  // Australia
  [[114, -22], [122, -16], [131, -12], [137, -15], [142, -11], [149, -20], [153, -28], [149, -37], [139, -35], [129, -32], [115, -34], [114, -22]],
];

const CITY_LIGHTS = [
  { lat: 23.8, lon: 90.3, w: 1.4 }, // Dhaka
  { lat: 22.3, lon: 91.8, w: 1.0 }, // Chattogram
  { lat: 22.6, lon: 88.4, w: 1.1 }, // Kolkata
  { lat: 28.6, lon: 77.2, w: 1.2 }, // Delhi
  { lat: 19.1, lon: 72.9, w: 1.2 }, // Mumbai
  { lat: 1.35, lon: 103.8, w: 1.2 }, // Singapore
  { lat: 3.14, lon: 101.7, w: 1.0 }, // KL
  { lat: 13.7, lon: 100.5, w: 1.0 }, // Bangkok
  { lat: 35.7, lon: 139.7, w: 1.3 }, // Tokyo
  { lat: 31.2, lon: 121.5, w: 1.2 }, // Shanghai
  { lat: 22.3, lon: 114.2, w: 1.1 }, // Hong Kong
  { lat: 25.2, lon: 55.3, w: 1.2 }, // Dubai
  { lat: 24.7, lon: 46.7, w: 1.0 }, // Riyadh
  { lat: 51.5, lon: -0.12, w: 1.4 }, // London
  { lat: 48.8, lon: 2.35, w: 1.2 }, // Paris
  { lat: 52.5, lon: 13.4, w: 1.1 }, // Berlin
  { lat: 52.3, lon: 4.9, w: 1.0 }, // Amsterdam
  { lat: 59.3, lon: 18.1, w: 0.9 }, // Stockholm
  { lat: 40.7, lon: -74.0, w: 1.4 }, // NYC
  { lat: 37.7, lon: -122.4, w: 1.1 }, // SF
  { lat: 43.6, lon: -79.4, w: 1.0 }, // Toronto
  { lat: -23.5, lon: -46.6, w: 1.1 }, // Sao Paulo
  { lat: -33.9, lon: 151.2, w: 1.0 }, // Sydney
  { lat: 30.0, lon: 31.2, w: 1.1 }, // Cairo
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

  return { x, y, visible: cosC >= 0, depth: cosC };
}

export function GlobeStage({ events = [], onSelect, activeRegion = 'Bangladesh' }) {
  const canvasRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const rotRef = useRef({ lon: 90.3, lat: 22, targetLon: 90.3, targetLat: 22, dragging: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    const focus = REGION_FOCUS[activeRegion] || REGION_FOCUS.Bangladesh;
    rotRef.current.targetLon = focus.lon;
    rotRef.current.targetLat = Math.max(-45, Math.min(55, focus.lat * 0.75));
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, rect.width || 520);
      const height = Math.max(320, rect.height || 520);

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Smoothly ease toward selected region + gentle idle drift
      if (!rotRef.current.dragging) {
        rotRef.current.lon += (rotRef.current.targetLon - rotRef.current.lon) * 0.04;
        rotRef.current.lat += (rotRef.current.targetLat - rotRef.current.lat) * 0.04;
        if (!reducedMotion) {
          rotRef.current.targetLon += 0.035;
        }
      }

      const cx = width / 2;
      const cy = height / 2 - 10;
      const radius = Math.min(width, height) * 0.37 * zoom;
      const cLat = (rotRef.current.lat * Math.PI) / 180;
      const cLon = (rotRef.current.lon * Math.PI) / 180;

      // Outer cyan atmospheric halo
      const outerHalo = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.38);
      outerHalo.addColorStop(0, 'rgba(34, 211, 238, 0.24)');
      outerHalo.addColorStop(0.55, 'rgba(14, 165, 233, 0.09)');
      outerHalo.addColorStop(1, 'rgba(4, 9, 17, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.38, 0, Math.PI * 2);
      ctx.fill();

      // Earth sphere base gradient
      const oceanGrad = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.32, radius * 0.1, cx, cy, radius);
      oceanGrad.addColorStop(0, '#0f304f');
      oceanGrad.addColorStop(0.55, '#071c33');
      oceanGrad.addColorStop(1, '#030b16');
      ctx.fillStyle = oceanGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Clip interior of Earth sphere for continents, grid, and city lights
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Subtle wireframe latitude/longitude lines
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.11)';
      ctx.lineWidth = 0.75;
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

      // Draw landmasses
      ctx.fillStyle = 'rgba(28, 65, 96, 0.78)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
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

      // City light clusters
      for (const city of CITY_LIGHTS) {
        const p = project(city.lat, city.lon, cLat, cLon, radius, cx, cy);
        if (!p.visible) continue;
        const glowR = 5.5 * city.w * zoom;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.9)');
        g.addColorStop(0.4, 'rgba(251, 146, 60, 0.4)');
        g.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active focus hotspot crimson radar pulse (like UK in video 00:02–00:06)
      const focus = REGION_FOCUS[activeRegion] || REGION_FOCUS.Bangladesh;
      const fp = project(focus.lat, focus.lon, cLat, cLon, radius, cx, cy);
      if (fp.visible) {
        const pulse = (tick % 90) / 90;
        ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - pulse) * 0.85})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, 6 + pulse * 26, 0, Math.PI * 2);
        ctx.stroke();

        const hotGrad = ctx.createRadialGradient(fp.x, fp.y, 1, fp.x, fp.y, 16);
        hotGrad.addColorStop(0, 'rgba(248, 113, 113, 0.95)');
        hotGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.45)');
        hotGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = hotGrad;
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live DB threat nodes on the globe
      for (const ev of events.slice(0, 18)) {
        const ep = project(ev.latitude ?? 23.8, ev.longitude ?? 90.3, cLat, cLon, radius, cx, cy);
        if (!ep.visible) continue;
        const color =
          ev.riskLevel === 'critical' || ev.riskLevel === 'high'
            ? '#ef4444'
            : ev.riskLevel === 'medium' || ev.riskLevel === 'mid'
              ? '#f59e0b'
              : '#22d3ee';
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Atmospheric inner rim highlight
      const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
      rimGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      rimGrad.addColorStop(0.85, 'rgba(34, 211, 238, 0.16)');
      rimGrad.addColorStop(1, 'rgba(125, 211, 252, 0.65)');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Dotted orbital satellite mesh rings around the globe (like 00:06–00:13)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.24, radius * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(0.62);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.15, radius * 0.78, 0, 0, Math.PI * 2);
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
    <div className="relative flex min-h-[300px] flex-1 items-center justify-center sm:min-h-[350px]">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Interactive 3D threat radar globe focused on ${activeRegion}. ${events.length} stored events plotted.`}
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
        className="h-[300px] w-full max-w-[520px] cursor-grab active:cursor-grabbing sm:h-[350px]"
      />

      {/* Top focus badge */}
      <div className="pointer-events-none absolute top-2 flex items-center gap-2 rounded-full border border-white/10 bg-[#06111f]/75 px-3 py-1 text-[11px] text-slate-300 backdrop-blur-md">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" aria-hidden="true" />
        <span>Focus: <strong className="font-semibold text-white">{activeRegion}</strong></span>
      </div>

      {/* Bottom-right zoom controls (+ / -) matching video */}
      <div className="absolute bottom-3 right-2 z-30 flex flex-col gap-1.5 sm:right-4">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.32, Number((z + 0.1).toFixed(2))))}
          aria-label="Zoom in globe"
          className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-[#071322]/85 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.78, Number((z - 0.1).toFixed(2))))}
          aria-label="Zoom out globe"
          className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-[#071322]/85 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
