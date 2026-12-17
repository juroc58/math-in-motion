"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { InteractiveCard, InteractiveSlider } from "@/lib/types";
import { cn } from "@/lib/utils";
import ManimMedia from "@/components/ManimMedia";

const PLOT_WIDTH = 340;
const PLOT_HEIGHT = 200;
const CENTER_Y = PLOT_HEIGHT / 2;

interface InteractivePlotCardProps {
  card: InteractiveCard;
}

function stopPropagation(e: React.TouchEvent | React.MouseEvent) {
  e.stopPropagation();
}

/* ------------------------------------------------------------------ */
/* Slider defaults per variant (used only if the card omits sliders)  */
/* ------------------------------------------------------------------ */

const VARIANT_SLIDERS: Record<string, InteractiveSlider[]> = {
  "sine-wave": [
    { id: "amp", label: "Amplitude", unit: "A", min: 0.2, max: 2.0, step: 0.1, value: 1.0 },
    { id: "freq", label: "Frequency", unit: "f (Hz)", min: 0.5, max: 4.0, step: 0.1, value: 1.0 },
  ],
  "vector-addition": [
    { id: "aMag", label: "Vector A mag", unit: "units", min: 1, max: 5, step: 0.5, value: 3 },
    { id: "aAng", label: "Vector A angle", unit: "°", min: 0, max: 90, step: 5, value: 30 },
    { id: "bMag", label: "Vector B mag", unit: "units", min: 1, max: 5, step: 0.5, value: 2 },
    { id: "bAng", label: "Vector B angle", unit: "°", min: 0, max: 90, step: 5, value: 60 },
  ],
  "projectile-motion": [
    { id: "speed", label: "Launch speed", unit: "m/s", min: 5, max: 30, step: 1, value: 15 },
    { id: "angle", label: "Launch angle", unit: "°", min: 0, max: 90, step: 5, value: 45 },
  ],
  "airfoil-flow": [
    { id: "aoa", label: "Angle of attack", unit: "°", min: -5, max: 15, step: 1, value: 8 },
    { id: "thickness", label: "Thickness", unit: "%", min: 6, max: 20, step: 1, value: 12 },
    { id: "camber", label: "Camber", unit: "%", min: 0, max: 8, step: 1, value: 2 },
  ],
};

function resolveSliders(card: InteractiveCard): InteractiveSlider[] {
  if (card.sliders && card.sliders.length) return card.sliders;
  return VARIANT_SLIDERS[card.variant] ?? VARIANT_SLIDERS["sine-wave"];
}

/** Read a slider's live value from state, falling back to its configured default. */
function sliderValue(
  values: Record<string, number>,
  sliders: InteractiveSlider[],
  id: string,
  def: number,
) {
  if (id in values) return values[id];
  const s = sliders.find((s) => s.id === id);
  return s !== undefined ? s.value : def;
}

/* ------------------------------------------------------------------ */
/* Math helpers                                                       */
/* ------------------------------------------------------------------ */

const degToRad = (d: number) => (d * Math.PI) / 180;
const G = 9.81; // m/s^2

/* ------------------------------------------------------------------ */
/* Variant renderers (read live values from `values` state)           */
/* ------------------------------------------------------------------ */

function renderSineWave(values: Record<string, number>, sliders: InteractiveSlider[]) {
  const amp = sliderValue(values, sliders, "amp", 1);
  const freq = sliderValue(values, sliders, "freq", 1);
  const count = 200;
  const pts: string[] = [];
  for (let i = 0; i <= count; i++) {
    const x = (i / count) * 2;
    const y = CENTER_Y - amp * 40 * Math.sin(2 * Math.PI * freq * x);
    const px = (x / 2) * PLOT_WIDTH;
    pts.push(`${px.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <>
      <line
        x1={0}
        y1={CENTER_Y}
        x2={PLOT_WIDTH}
        y2={CENTER_Y}
        className="stroke-zinc-300 dark:stroke-zinc-800"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        className="stroke-teal-600 dark:stroke-teal-400"
        strokeWidth={2.5}
        points={pts.join(" ")}
      />
      {[0, 1, 2].map((t) => (
        <g key={t}>
          <line
            x1={(t / 2) * PLOT_WIDTH}
            y1={CENTER_Y - 6}
            x2={(t / 2) * PLOT_WIDTH}
            y2={CENTER_Y}
            className="stroke-zinc-400"
            strokeWidth={1}
          />
          <text
            x={(t / 2) * PLOT_WIDTH}
            y={PLOT_HEIGHT - 8}
            fontSize={10}
            className="fill-zinc-500 dark:fill-zinc-400"
            textAnchor="middle"
          >
            {t}s
          </text>
        </g>
      ))}
    </>
  );
}

const readoutSineWave = (
  values: Record<string, number>,
  sliders: InteractiveSlider[],
) => {
  const amp = sliderValue(values, sliders, "amp", 1);
  const freq = sliderValue(values, sliders, "freq", 1);
  return (
    <>
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400">
        Amplitude:
      </span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        {amp.toFixed(2)} A
      </span>{" "}
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400 mx-1">|</span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        {freq.toFixed(2)} Hz
      </span>
    </>
  );
};

function renderVectorAddition(values: Record<string, number>, sliders: InteractiveSlider[]) {
  const aMag = sliderValue(values, sliders, "aMag", 3);
  const aAng = degToRad(sliderValue(values, sliders, "aAng", 30));
  const bMag = sliderValue(values, sliders, "bMag", 2);
  const bAng = degToRad(sliderValue(values, sliders, "bAng", 60));
  const scale = 38;

  const ox = 70;
  const oy = PLOT_HEIGHT - 40;
  const ax = ox + aMag * scale * Math.cos(aAng);
  const ay = oy - aMag * scale * Math.sin(aAng);
  const bx = ax + bMag * scale * Math.cos(bAng);
  const by = ay - bMag * scale * Math.sin(bAng);

  const rx = bx;
  const ry = by;

  return (
    <>
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
          <polygon points="0,0 7,3.5 0,7" fill="#94a3b8" />
        </marker>
      </defs>
      {/* axes */}
      <line x1={40} y1={oy} x2={PLOT_WIDTH - 10} y2={oy} className="stroke-zinc-300 dark:stroke-zinc-800" strokeWidth={1} />
      <line x1={ox} y1={PLOT_HEIGHT - 10} x2={ox} y2={40} className="stroke-zinc-300 dark:stroke-zinc-800" strokeWidth={1} />
      {/* resultant */}
      <line
        x1={ox}
        y1={oy}
        x2={rx}
        y2={ry}
        className="stroke-emerald-500 dark:stroke-emerald-400"
        strokeWidth={3}
        markerEnd="url(#arrow)"
      />
      {/* vector A */}
      <line
        x1={ox}
        y1={oy}
        x2={ax}
        y2={ay}
        className="stroke-blue-500 dark:stroke-blue-400"
        strokeWidth={2.5}
        markerEnd="url(#arrow)"
      />
      {/* vector B */}
      <line
        x1={ax}
        y1={ay}
        x2={bx}
        y2={by}
        className="stroke-rose-500 dark:stroke-rose-400"
        strokeWidth={2.5}
        markerEnd="url(#arrow)"
      />
      {/* labels */}
      <text x={ox - 10} y={oy + 16} fontSize={10} className="fill-zinc-500 dark:fill-zinc-400" textAnchor="end">
        O
      </text>
      <text x={ax} y={ay - 6} fontSize={10} className="fill-blue-600 dark:fill-blue-400 text-center">
        A
      </text>
      <text x={bx} y={by - 6} fontSize={10} className="fill-rose-600 dark:fill-rose-400 text-center">
        B
      </text>
      <text x={rx} y={ry - 14} fontSize={10} className="fill-emerald-600 dark:fill-emerald-400 text-center font-semibold">
        R
      </text>
    </>
  );
}

const readoutVectorAddition = (
  values: Record<string, number>,
  sliders: InteractiveSlider[],
) => {
  const aMag = sliderValue(values, sliders, "aMag", 3);
  const aAng = degToRad(sliderValue(values, sliders, "aAng", 30));
  const bMag = sliderValue(values, sliders, "bMag", 2);
  const bAng = degToRad(sliderValue(values, sliders, "bAng", 60));

  const rx = aMag * Math.cos(aAng) + bMag * Math.cos(bAng);
  const ry = aMag * Math.sin(aAng) + bMag * Math.sin(bAng);
  const mag = Math.hypot(rx, ry).toFixed(2);
  const angle = (Math.atan2(ry, rx) * 180 / Math.PI).toFixed(1);

  return (
    <>
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400">
        Resultant ≈
      </span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        {mag} units @ {angle}°
      </span>
    </>
  );
};

function renderProjectileMotion(values: Record<string, number>, sliders: InteractiveSlider[]) {
  const v = sliderValue(values, sliders, "speed", 15);
  const theta = degToRad(sliderValue(values, sliders, "angle", 45));
  const vx = v * Math.cos(theta);
  const vy = v * Math.sin(theta);
  const tFlight = (2 * vy) / G;
  const range = vx * tFlight;
  const apexT = vy / G;
  const apexH = vy * apexT - 0.5 * G * apexT * apexT;

  const scaleX = 3.2; // px per m
  const scaleY = 3.2;
  const ox = 50;
  const oy = PLOT_HEIGHT - 30;

  const count = 120;
  const pts: string[] = [];
  for (let i = 0; i <= count; i++) {
    const t = (i / count) * tFlight;
    const x = ox + vx * t * scaleX;
    const y = oy - (vy * t - 0.5 * G * t * t) * scaleY;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const rangeX = ox + range * scaleX;
  const apexX = ox + vx * apexT * scaleX;
  const apexY = oy - apexH * scaleY;

  return (
    <>
      <defs>
        <marker id="pArrow" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
          <polygon points="0,0 7,3.5 0,7" fill="#94a3b8" />
        </marker>
      </defs>
      <line x1={40} y1={oy} x2={PLOT_WIDTH - 10} y2={oy} className="stroke-zinc-300 dark:stroke-zinc-800" strokeWidth={1} />
      <polyline
        fill="none"
        className="stroke-teal-600 dark:stroke-teal-400"
        strokeWidth={2}
        points={pts.join(" ")}
      />
      {/* launch velocity vector */}
      <line
        x1={ox}
        y1={oy}
        x2={ox + vx * 12}
        y2={oy - vy * 12}
        className="stroke-teal-600 dark:stroke-teal-400"
        strokeWidth={2}
        markerEnd="url(#pArrow)"
        opacity={0.6}
      />
      {/* range marker */}
      <line x1={rangeX} y1={oy - 6} x2={rangeX} y2={oy + 6} className="stroke-emerald-500 dark:stroke-emerald-400" strokeWidth={2} />
      <text x={rangeX} y={oy + 20} fontSize={10} className="fill-emerald-600 dark:fill-emerald-400 text-center">
        R
      </text>
      {/* apex marker */}
      <circle cx={apexX} cy={apexY} r={4} fill="#f59e0b" />
      <text x={apexX} y={apexY - 8} fontSize={9} className="fill-amber-600 dark:fill-amber-400 text-center font-semibold">
        A
      </text>
      <text x={40} y={oy + 18} fontSize={10} className="fill-zinc-500 dark:fill-zinc-400">
        0 m
      </text>
    </>
  );
}

const readoutProjectile = (
  values: Record<string, number>,
  sliders: InteractiveSlider[],
) => {
  const v = sliderValue(values, sliders, "speed", 15);
  const theta = degToRad(sliderValue(values, sliders, "angle", 45));
  const vy = v * Math.sin(theta);
  const tFlight = (2 * vy) / G;
  const range = (v * Math.cos(theta)) * tFlight;
  const apexH = (vy * vy) / (2 * G);
  return (
    <>
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400">
        Range:
      </span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        {range.toFixed(1)} m
      </span>{" "}
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400 mx-1">|</span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        {apexH.toFixed(1)} m
      </span>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Joukowski airfoil + RK2 particle tracer (ported from reference)     */
/* ------------------------------------------------------------------ */

type Complex = [number, number];

const AF_W = 680;
const AF_H = 340;
const AF_S = 64;
const AF_WD = AF_W / AF_S;
const AF_HD = AF_H / AF_S;
const AF_TRAIL = 24;

const cm = (a: Complex, b: Complex): Complex => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const cdiv = (a: Complex, b: Complex): Complex => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [
    (a[0] * b[0] + a[1] * b[1]) / d,
    (a[1] * b[0] - a[0] * b[1]) / d,
  ];
};
function csqrt(a: Complex): Complex {
  const r = Math.hypot(a[0], a[1]);
  const re = Math.sqrt((r + a[0]) / 2);
  let im = Math.sqrt(Math.max(0, (r - a[0]) / 2));
  if (a[1] < 0) im = -im;
  return [re, im];
}

interface AirfoilGeometry {
  al: number;
  a: number;
  G: number;
  z0: Complex;
  cx: number;
  cy: number;
  L: number;
  Cl: number;
  foilPath: string;
  lift: { x: number; y1: number; y2: number; dir: number; len: number };
  stag: { x: number; y: number };
}

interface Particle {
  x: number;
  y: number;
  t: number[];
}

function joukowskiCore(aoaDeg: number, thickness: number, camber: number) {
  const al = (aoaDeg * Math.PI) / 180;
  const m = thickness * 0.0087;
  const h = camber * 0.0227;
  const a = Math.hypot(1 + m, h);
  const beta = Math.asin(h / a);
  const z0: Complex = [-m, h];
  // Kutta condition: circulation set so flow leaves the trailing edge smoothly.
  const G = 4 * Math.PI * a * Math.sin(al + beta);
  return { al, m, h, a, beta, z0, G };
}

function mapCircle(a: number, z0: Complex) {
  const pts: Complex[] = [];
  let xmin = 1e9;
  let xmax = -1e9;
  let ymin = 1e9;
  let ymax = -1e9;
  for (let i = 0; i < 720; i++) {
    const th = (i / 720) * 2 * Math.PI;
    const z: Complex = [z0[0] + a * Math.cos(th), z0[1] + a * Math.sin(th)];
    const iz = cdiv([1, 0], z);
    const q: Complex = [z[0] + iz[0], z[1] + iz[1]];
    pts.push(q);
    if (q[0] < xmin) xmin = q[0];
    if (q[0] > xmax) xmax = q[0];
    if (q[1] < ymin) ymin = q[1];
    if (q[1] > ymax) ymax = q[1];
  }
  return { pts, xmin, xmax, ymin, ymax };
}

function joukowskiCl(aoaDeg: number, thickness: number, camber: number) {
  const { a, z0, G } = joukowskiCore(aoaDeg, thickness, camber);
  const { xmin, xmax } = mapCircle(a, z0);
  const L = xmax - xmin;
  return (2 * G) / L;
}

function computeAirfoil(
  aoaDeg: number,
  thickness: number,
  camber: number,
): AirfoilGeometry {
  const { al, a, beta, z0, G } = joukowskiCore(aoaDeg, thickness, camber);
  const { pts, xmin, xmax, ymin, ymax } = mapCircle(a, z0);
  const cx = (xmin + xmax) / 2;
  const cy = (ymin + ymax) / 2;
  const L = xmax - xmin;
  const Cl = (2 * G) / L;

  const toScreen = (p: Complex): Complex => [
    AF_W / 2 + p[0] * AF_S,
    AF_H / 2 - p[1] * AF_S,
  ];
  const toWind = (zt: Complex): Complex => {
    const dx = zt[0] - cx;
    const dy = zt[1] - cy;
    return [
      Math.cos(al) * dx + Math.sin(al) * dy,
      -Math.sin(al) * dx + Math.cos(al) * dy,
    ];
  };

  // Airfoil outline in screen coordinates.
  let d = "";
  pts.forEach((q, i) => {
    const s = toScreen(toWind(q));
    d += (i ? "L" : "M") + s[0].toFixed(1) + " " + s[1].toFixed(1);
  });
  const foilPath = d + "Z";

  // Lift arrow at the quarter chord.
  const qc = toScreen(toWind([xmin + L * 0.25, cy]));
  const len = Math.max(-100, Math.min(100, Cl * 35));
  const dir = len >= 0 ? -1 : 1;
  const y2 = qc[1] + dir * Math.abs(len);

  // Front stagnation point: minimum of |dw/dz'| on the circle, away from the
  // trailing edge.
  let best = 1e9;
  let bt = 0;
  for (let i = 0; i < 1440; i++) {
    const th = (i / 1440) * 2 * Math.PI;
    const dd = Math.abs(
      Math.atan2(Math.sin(th + beta), Math.cos(th + beta)),
    );
    if (dd < 0.35) continue;
    const zp: Complex = [a * Math.cos(th), a * Math.sin(th)];
    const zp2 = cm(zp, zp);
    const t1 = cdiv([a * a * Math.cos(al), a * a * Math.sin(al)], zp2);
    const t2 = cdiv([0, G / (2 * Math.PI)], zp);
    const mg = Math.hypot(
      Math.cos(al) - t1[0] + t2[0],
      -Math.sin(al) - t1[1] + t2[1],
    );
    if (mg < best) {
      best = mg;
      bt = th;
    }
  }
  const zs: Complex = [z0[0] + a * Math.cos(bt), z0[1] + a * Math.sin(bt)];
  const iz = cdiv([1, 0], zs);
  const ss = toScreen(toWind([zs[0] + iz[0], zs[1] + iz[1]]));

  return {
    al,
    a,
    G,
    z0,
    cx,
    cy,
    L,
    Cl,
    foilPath,
    lift: { x: qc[0], y1: qc[1], y2, dir, len },
    stag: { x: ss[0], y: ss[1] },
  };
}

/** Velocity at a wind-frame point; null if inside the airfoil. */
function vel(px: number, py: number, geo: AirfoilGeometry): Complex | null {
  const { al, a, G, z0, cx, cy } = geo;
  const ca = Math.cos(al);
  const sa = Math.sin(al);
  const zt: Complex = [cx + ca * px - sa * py, cy + sa * px + ca * py];
  const z2 = cm(zt, zt);
  const sq = csqrt([z2[0] - 4, z2[1]]);
  const za: Complex = [(zt[0] + sq[0]) / 2, (zt[1] + sq[1]) / 2];
  const zb: Complex = [(zt[0] - sq[0]) / 2, (zt[1] - sq[1]) / 2];
  const z =
    Math.hypot(za[0] - z0[0], za[1] - z0[1]) >=
    Math.hypot(zb[0] - z0[0], zb[1] - z0[1])
      ? za
      : zb;
  const zp: Complex = [z[0] - z0[0], z[1] - z0[1]];
  if (Math.hypot(zp[0], zp[1]) < a * 1.002) return null;
  const zp2 = cm(zp, zp);
  const t1 = cdiv([a * a * ca, a * a * sa], zp2);
  const t2 = cdiv([0, G / (2 * Math.PI)], zp);
  const dw: Complex = [ca - t1[0] + t2[0], -sa - t1[1] + t2[1]];
  const zz = cm(z, z);
  const iz = cdiv([1, 0], zz);
  const V = cdiv(dw, [1 - iz[0], -iz[1]]);
  const u = V[0];
  const v = -V[1];
  return [u * ca + v * sa, v * ca - u * sa];
}

function spawnParticle(p: Particle, init: boolean) {
  p.x = init
    ? (Math.random() - 0.5) * AF_WD
    : -AF_WD / 2 - Math.random() * 0.1;
  p.y = (Math.random() - 0.5) * AF_HD;
  p.t = [];
}

/** Advance all particles by one RK2 step of size k. */
function stepParticles(P: Particle[], geo: AirfoilGeometry, k: number) {
  for (const p of P) {
    const v1 = vel(p.x, p.y, geo);
    if (!v1) {
      spawnParticle(p, false);
      continue;
    }
    const m1 = Math.hypot(v1[0], v1[1]);
    const f = m1 > 3 ? 3 / m1 : 1;
    const v2 = vel(
      p.x + (v1[0] * f * k) / 2,
      p.y + (v1[1] * f * k) / 2,
      geo,
    );
    if (!v2) {
      spawnParticle(p, false);
      continue;
    }
    const m2 = Math.hypot(v2[0], v2[1]);
    const f2 = m2 > 3 ? 3 / m2 : 1;
    p.x += v2[0] * f2 * k;
    p.y += v2[1] * f2 * k;
    p.t.push(p.x, p.y);
    if (p.t.length > AF_TRAIL * 2) p.t.splice(0, 2);
    if (p.x > AF_WD / 2 + 0.1 || Math.abs(p.y) > AF_HD / 2 + 0.2) {
      spawnParticle(p, false);
    }
  }
}

/** Draw all current particle trails once. */
function drawParticleTrails(tr: CanvasRenderingContext2D, P: Particle[]) {
  tr.clearRect(0, 0, AF_W, AF_H);
  tr.lineWidth = 1.3;
  tr.lineCap = "round";
  for (let c = 0; c < 3; c++) {
    tr.strokeStyle = "rgba(240,244,250," + (0.12 + c * 0.2) + ")";
    tr.beginPath();
    for (const p of P) {
      const n = p.t.length / 2;
      if (n < 3) continue;
      const s = Math.floor((c * (n - 1)) / 3);
      const e = Math.floor(((c + 1) * (n - 1)) / 3) + 1;
      for (let i = s; i <= e && i < n; i++) {
        const sx = AF_W / 2 + p.t[i * 2] * AF_S;
        const sy = AF_H / 2 - p.t[i * 2 + 1] * AF_S;
        if (i === s) tr.moveTo(sx, sy);
        else tr.lineTo(sx, sy);
      }
    }
    tr.stroke();
  }
}

const HEATMAP_CELL = 6;
const HEATMAP_W = Math.ceil(AF_W / HEATMAP_CELL);
const HEATMAP_H = Math.ceil(AF_H / HEATMAP_CELL);
let heatmapCanvas: HTMLCanvasElement | null = null;

function getHeatmapCanvas() {
  if (!heatmapCanvas) {
    heatmapCanvas = document.createElement("canvas");
    heatmapCanvas.width = HEATMAP_W;
    heatmapCanvas.height = HEATMAP_H;
  }
  return heatmapCanvas;
}

/** Offscreen speed heatmap, scaled up onto the background canvas. */
function drawHeatmap(
  bg: CanvasRenderingContext2D,
  geo: AirfoilGeometry,
  showSpeedColors: boolean,
) {
  const off = getHeatmapCanvas();
  const oc = off.getContext("2d");
  if (!oc) return;
  const img = oc.createImageData(HEATMAP_W, HEATMAP_H);
  for (let j = 0; j < HEATMAP_H; j++) {
    for (let i = 0; i < HEATMAP_W; i++) {
      const px = ((i + 0.5) * HEATMAP_CELL - AF_W / 2) / AF_S;
      const py = (AF_H / 2 - (j + 0.5) * HEATMAP_CELL) / AF_S;
      const v = vel(px, py, geo);
      const k = (j * HEATMAP_W + i) * 4;
      let r = 11;
      let g = 19;
      let b = 32;
      let alpha = 255;
      if (v === null) {
        alpha = 0;
      } else if (showSpeedColors) {
        const s = Math.hypot(v[0], v[1]);
        if (s < 1) {
          // Slower than wind: high pressure (warm amber).
          const t = Math.min(1, (1 - s) * 1.1);
          r += (245 - 11) * t;
          g += (158 - 19) * t;
          b += (11 - 32) * t;
        } else {
          // Faster than wind: low pressure (electric sky-blue).
          const t = Math.min(1, (s - 1) / 0.7);
          r += (56 - 11) * t;
          g += (189 - 19) * t;
          b += (248 - 32) * t;
        }
      }
      img.data[k] = r;
      img.data[k + 1] = g;
      img.data[k + 2] = b;
      img.data[k + 3] = alpha;
    }
  }
  oc.putImageData(img, 0, 0);
  bg.fillStyle = "#0b1320";
  bg.fillRect(0, 0, AF_W, AF_H);
  bg.imageSmoothingEnabled = true;
  bg.imageSmoothingQuality = "high";
  bg.globalAlpha = 0.75;
  bg.drawImage(off, 0, 0, AF_W, AF_H);
  bg.globalAlpha = 1;
}

function AirfoilSimulation({
  values,
  sliders,
}: {
  values: Record<string, number>;
  sliders: InteractiveSlider[];
}) {
  const [showSpeedColors, setShowSpeedColors] = useState(true);

  const aoaDeg = sliderValue(values, sliders, "aoa", 8);
  const thickness = sliderValue(values, sliders, "thickness", 12);
  const camber = sliderValue(values, sliders, "camber", 2);

  // Keep the latest slider values in a ref; apply them to geometry at most
  // once per animation frame by cancelling any pending frame on each change.
  const latestParamsRef = useRef({ aoa: aoaDeg, thickness, camber });
  const [appliedParams, setAppliedParams] = useState({
    aoa: aoaDeg,
    thickness,
    camber,
  });
  const paramsRafRef = useRef<number | null>(null);

  useEffect(() => {
    latestParamsRef.current = { aoa: aoaDeg, thickness, camber };
    paramsRafRef.current = requestAnimationFrame(() => {
      paramsRafRef.current = null;
      const latest = latestParamsRef.current;
      setAppliedParams((prev) =>
        prev.aoa === latest.aoa &&
        prev.thickness === latest.thickness &&
        prev.camber === latest.camber
          ? prev
          : latest,
      );
    });
    return () => {
      if (paramsRafRef.current !== null) {
        cancelAnimationFrame(paramsRafRef.current);
        paramsRafRef.current = null;
      }
    };
  }, [aoaDeg, thickness, camber]);

  const geo = useMemo(
    () =>
      computeAirfoil(
        appliedParams.aoa,
        appliedParams.thickness,
        appliedParams.camber,
      ),
    [appliedParams],
  );

  const bgRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<{
    bg: CanvasRenderingContext2D;
    tr: CanvasRenderingContext2D;
  } | null>(null);
  const geoRef = useRef<AirfoilGeometry>(geo);
  const particlesRef = useRef<Particle[]>([]);
  const particleCountRef = useRef<number>(650);

  // HiDPI-aware canvas setup once on mount.
  useEffect(() => {
    const bg = bgRef.current;
    const fx = fxRef.current;
    if (!bg || !fx) return;
    particleCountRef.current =
      window.innerWidth < 500 || (navigator.hardwareConcurrency ?? 8) <= 4
        ? 300
        : 650;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    bg.width = AF_W * dpr;
    bg.height = AF_H * dpr;
    fx.width = AF_W * dpr;
    fx.height = AF_H * dpr;
    const bgCtx = bg.getContext("2d");
    const trCtx = fx.getContext("2d");
    if (!bgCtx || !trCtx) return;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    trCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxRef.current = { bg: bgCtx, tr: trCtx };
  }, []);

  // Recompute geometry / reset particles / redraw heatmap on input change.
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    geoRef.current = geo;
    const P = particlesRef.current;
    for (let i = 0; i < particleCountRef.current; i++) {
      let p = P[i];
      if (!p) {
        p = { x: 0, y: 0, t: [] };
        P[i] = p;
      }
      spawnParticle(p, true);
    }
    drawHeatmap(ctx.bg, geo, showSpeedColors);
    ctx.tr.clearRect(0, 0, AF_W, AF_H);

    // With reduced motion, pre-step particles and draw a static snapshot once.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 0; i < 60; i++) {
        stepParticles(P, geo, (1 / 60) * 1.8);
      }
      drawParticleTrails(ctx.tr, P);
    }
  }, [geo, showSpeedColors]);

  // RK2 particle tracer; cancels on unmount, pauses off-screen, and stays
  // static when the user prefers reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = stageRef.current;
    if (!stage) return;
    let rafId: number | null = null;
    let inView = true;
    let last = performance.now();

    const frame = (now: number) => {
      rafId = null;
      const ctx = ctxRef.current;
      const geoNow = geoRef.current;
      if (ctx && geoNow) {
        const dt = Math.min(0.04, (now - last) / 1000);
        last = now;
        stepParticles(particlesRef.current, geoNow, dt * 1.8);
        drawParticleTrails(ctx.tr, particlesRef.current);
      } else {
        last = now;
      }
      if (inView) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (rafId === null) {
        last = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inView = entry.isIntersecting;
          if (inView) start();
          else stop();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(stage);
    start();

    return () => {
      stop();
      observer.disconnect();
    };
  }, []);

  const showLift = Math.abs(geo.lift.len) >= 6;
  const liftLabelY = Math.min(
    AF_H - 8,
    Math.max(28, geo.lift.y2 + (geo.lift.dir < 0 ? 16 : 6)),
  );
  const stagLabelX = Math.max(186, geo.stag.x - 16);
  const stagLabelY = Math.min(
    AF_H - 12,
    Math.max(26, geo.stag.y + (geo.stag.y > AF_H / 2 ? 26 : -12)),
  );

  return (
    <div className="w-full">
      <div
        ref={stageRef}
        className="relative w-full max-w-[340px] mx-auto aspect-[2/1] rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-[#0b1320]"
      >
        <canvas ref={bgRef} className="absolute inset-0 w-full h-full" />
        <canvas ref={fxRef} className="absolute inset-0 w-full h-full" />
        <svg
          viewBox={`0 0 ${AF_W} ${AF_H}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
          role="img"
          aria-label="Airfoil in moving air"
        >
          <path
            d={geo.foilPath}
            fill="#0f766e"
            stroke="#38bdf8"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          {showLift && (
            <g>
              <line
                x1={geo.lift.x}
                y1={geo.lift.y1}
                x2={geo.lift.x}
                y2={geo.lift.y2}
                stroke="#5eead4"
                strokeWidth={5}
                strokeLinecap="round"
              />
              <path
                d={`M${geo.lift.x} ${geo.lift.y2 + geo.lift.dir * 3}l-10 ${-geo.lift.dir * 15}h20z`}
                fill="#5eead4"
              />
              <text
                x={geo.lift.x + 14}
                y={liftLabelY}
                fill="#5eead4"
                fontSize={24}
                fontWeight={600}
                fontFamily="system-ui,sans-serif"
              >
                L
              </text>
            </g>
          )}
          <circle
            cx={geo.stag.x}
            cy={geo.stag.y}
            r={7}
            fill="#fbbf24"
            stroke="#0b1320"
            strokeWidth={2.5}
          />
          <text
            x={stagLabelX}
            y={stagLabelY}
            textAnchor="end"
            fill="#fbbf24"
            fontSize={22}
            fontFamily="system-ui,sans-serif"
          >
            stagnation point
          </text>
          <text
            x={16}
            y={38}
            fill="#aab0bd"
            fontSize={22}
            fontFamily="system-ui,sans-serif"
          >
            Wind
          </text>
          <line
            x1={16}
            y1={58}
            x2={84}
            y2={58}
            stroke="#aab0bd"
            strokeWidth={3}
          />
          <path d="M84 58l-13-7v14z" fill="#aab0bd" />
        </svg>
      </div>

      {/* Compact legend + speed-colour toggle */}
      <div className="mt-1 max-w-[340px] mx-auto flex items-center justify-between gap-2 text-[0.62rem] text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-2 min-h-[16px]">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span
              className="inline-block w-2 h-2 rounded-sm"
              style={{ backgroundColor: "#f59e0b" }}
            />
            Slower (high P)
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span
              className="inline-block w-2 h-2 rounded-sm"
              style={{ backgroundColor: "#38bdf8" }}
            />
            Faster (low P)
          </span>
        </div>
        <label className="inline-flex items-center gap-1 cursor-pointer select-none whitespace-nowrap">
          <input
            type="checkbox"
            checked={showSpeedColors}
            onChange={(e) => setShowSpeedColors(e.target.checked)}
            data-no-swipe
            onTouchStart={stopPropagation}
            onTouchMove={stopPropagation}
            onTouchEnd={stopPropagation}
            className="w-3 h-3 accent-teal-600 dark:accent-teal-400"
          />
          Speed colours
        </label>
      </div>

      {Math.abs(aoaDeg) > 12 && (
        <p className="mt-1 max-w-[340px] mx-auto text-[0.65rem] text-amber-500">
          Beyond about 12 to 16° a real wing stalls and lift collapses. This
          smooth-flow model does not capture that, so the lift shown here is too
          high.
        </p>
      )}
    </div>
  );
}

const readoutAirfoil = (
  values: Record<string, number>,
  sliders: InteractiveSlider[],
) => {
  const aoaDeg = sliderValue(values, sliders, "aoa", 8);
  const thickness = sliderValue(values, sliders, "thickness", 12);
  const camber = sliderValue(values, sliders, "camber", 2);
  const cl = joukowskiCl(aoaDeg, thickness, camber).toFixed(2);
  return (
    <>
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400">
        AoA:
      </span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        {aoaDeg.toFixed(0)}°
      </span>{" "}
      <span className="text-[0.7rem] text-zinc-500 dark:text-zinc-400 mx-1">|</span>{" "}
      <span className="text-teal-600 dark:text-teal-400 font-semibold">
        C_L ≈ {cl}
      </span>
    </>
  );
};

const variantRender: Record<string, (values: Record<string, number>, sliders: InteractiveSlider[]) => React.ReactNode> = {
  "sine-wave": renderSineWave,
  "vector-addition": renderVectorAddition,
  "projectile-motion": renderProjectileMotion,
};

const variantReadout: Record<string, (values: Record<string, number>, sliders: InteractiveSlider[]) => React.ReactNode> = {
  "sine-wave": readoutSineWave,
  "vector-addition": readoutVectorAddition,
  "projectile-motion": readoutProjectile,
  "airfoil-flow": readoutAirfoil,
};

export default function InteractivePlotCard({ card }: InteractivePlotCardProps) {
  const sliders = resolveSliders(card);
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(sliders.map((s) => [s.id, s.value]))
  );

  const setSlider = useCallback(
    (id: string, value: number) => {
      setValues((prev) => ({ ...prev, [id]: value }));
    },
    []
  );

  const renderVariant = variantRender[card.variant] ?? variantRender["sine-wave"];
  const readoutVariant = variantReadout[card.variant] ?? variantReadout["sine-wave"];

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-3 sm:gap-4 text-zinc-900 dark:text-zinc-100">
      <div className="flex items-start gap-3">
        <div className="flex shrink-0 items-center justify-center w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 text-sm font-semibold">
          📉
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold tracking-tight">{card.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {card.description}
          </p>
        </div>
      </div>

      {/* Live readout bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
        <div className="flex gap-3 text-sm font-mono text-zinc-500 dark:text-zinc-400">
          {readoutVariant(values, sliders)}
        </div>
      </div>

      {/* SVG simulation wrapped so pointer/touch drags stay inside and don't
          bubble up to the vertical snap scroller. The airfoil variant renders
          its own stateful component with the compact legend/toggle. */}
      {card.variant === "airfoil-flow" ? (
        <AirfoilSimulation values={values} sliders={sliders} />
      ) : (
        <div
          className="w-full max-w-[340px] mx-auto touch-none h-40 sm:h-56"
          onTouchStart={stopPropagation}
          onTouchMove={stopPropagation}
          onTouchEnd={stopPropagation}
        >
          <svg
            width={PLOT_WIDTH}
            height={PLOT_HEIGHT}
            viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`}
            className="block w-full h-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
            aria-label={card.title}
            role="img"
          >
            {renderVariant(values, sliders)}
          </svg>
          <p className="mt-2 text-[0.7rem] text-zinc-500 dark:text-zinc-400 text-center">
            Drag a slider — the simulation redraws instantly. Touching the sliders won’t
            swipe to the next card.
          </p>
        </div>
      )}

      {/* Sliders — touch-friendly, scroll-safe. Three or more sliders use a
          compact two-column grid so the card still fits on 100dvh phones. */}
      <div
        className={cn(
          "mt-3 sm:mt-4",
          sliders.length >= 3
            ? "grid grid-cols-2 gap-x-3 gap-y-2"
            : "space-y-2 sm:space-y-3",
        )}
      >
        {sliders.map((s, i) => {
          const val = values[s.id];
          const pct = ((val - s.min) / (s.max - s.min)) * 100;
          const compact = sliders.length >= 3;
          const decimals = s.step >= 1 ? 0 : 2;
          return (
            <div
              key={s.id}
              className={cn("space-y-0.5", compact && i === 0 && "col-span-2")}
            >
              <div
                className={cn(
                  "flex justify-between",
                  compact ? "text-[0.7rem]" : "text-xs",
                )}
              >
                <label className="font-medium text-zinc-700 dark:text-zinc-300">
                  {s.label}
                </label>
                <span className="font-mono text-teal-600 dark:text-teal-400">
                  {val.toFixed(decimals)} {s.unit}
                </span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={val}
                onChange={(e) => setSlider(s.id, Number(e.target.value))}
                data-no-swipe
                onTouchStart={stopPropagation}
                onTouchMove={stopPropagation}
                onTouchEnd={stopPropagation}
                style={{ "--pct": `${pct}%` } as unknown as React.CSSProperties}
                className={cn(
                  "w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-teal-600 dark:accent-teal-400 touch-none",
                )}
              />
            </div>
          );
        })}
      </div>

      {card.mediaUrl && (
        <div className="mt-4">
          <ManimMedia
            mediaUrl={card.mediaUrl}
            mediaType={card.mediaType}
            mediaAlt={card.mediaAlt}
          />
        </div>
      )}
    </div>
  );
}