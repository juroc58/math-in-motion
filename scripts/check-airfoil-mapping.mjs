/**
 * scripts/check-airfoil-mapping.mjs
 *
 * Dev-only check that the airfoil slider values match the real thickness and
 * camber ratios of the mapped Joukowski outline. Mirrors the mapping in
 * src/components/InteractivePlotCard.tsx (joukowskiCore + mapCircle).
 *
 * Usage: node scripts/check-airfoil-mapping.mjs
 */

const TOLERANCE_PCT = 1.5;
const OUTLINE_POINTS = 7200;
const BINS = 400;

const cdiv = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [
    (a[0] * b[0] + a[1] * b[1]) / d,
    (a[1] * b[0] - a[0] * b[1]) / d,
  ];
};

function mappedOutline(thickness, camber) {
  const m = thickness * 0.0087;
  const h = camber * 0.0227;
  const a = Math.hypot(1 + m, h);
  const z0 = [-m, h];
  const pts = [];
  for (let i = 0; i < OUTLINE_POINTS; i++) {
    const th = (i / OUTLINE_POINTS) * 2 * Math.PI;
    const z = [z0[0] + a * Math.cos(th), z0[1] + a * Math.sin(th)];
    const iz = cdiv([1, 0], z);
    pts.push([z[0] + iz[0], z[1] + iz[1]]);
  }
  return pts;
}

/** Measure real thickness (% chord) and max camber (% chord) from an outline. */
function measure(thickness, camber) {
  const pts = mappedOutline(thickness, camber);
  let xmin = Infinity;
  let xmax = -Infinity;
  let ymin = Infinity;
  let ymax = -Infinity;
  let le = pts[0];
  let te = pts[0];

  for (const p of pts) {
    if (p[0] < xmin) {
      xmin = p[0];
      le = p;
    }
    if (p[0] > xmax) {
      xmax = p[0];
      te = p;
    }
    if (p[1] < ymin) ymin = p[1];
    if (p[1] > ymax) ymax = p[1];
  }

  const chord = xmax - xmin;
  const thicknessPct = ((ymax - ymin) / chord) * 100;

  const upper = Array(BINS).fill(-Infinity);
  const lower = Array(BINS).fill(Infinity);
  for (const p of pts) {
    const idx = Math.min(
      BINS - 1,
      Math.max(0, Math.floor(((p[0] - xmin) / chord) * BINS)),
    );
    if (p[1] > upper[idx]) upper[idx] = p[1];
    if (p[1] < lower[idx]) lower[idx] = p[1];
  }

  let maxCamber = 0;
  for (let i = 0; i < BINS; i++) {
    if (!Number.isFinite(upper[i]) || !Number.isFinite(lower[i])) continue;
    const x = xmin + ((i + 0.5) / BINS) * chord;
    const t = (x - le[0]) / (te[0] - le[0]);
    const chordLineY = le[1] + t * (te[1] - le[1]);
    const midlineY = (upper[i] + lower[i]) / 2;
    maxCamber = Math.max(maxCamber, Math.abs(midlineY - chordLineY));
  }
  const camberPct = (maxCamber / chord) * 100;

  return { thicknessPct, camberPct };
}

const checks = [
  // thickness endpoints and default, with default camber
  { kind: "thickness", thickness: 6, camber: 2, expected: 6 },
  { kind: "thickness", thickness: 12, camber: 2, expected: 12 },
  { kind: "thickness", thickness: 20, camber: 2, expected: 20 },
  // camber endpoints and default, with default thickness
  { kind: "camber", thickness: 12, camber: 0, expected: 0 },
  { kind: "camber", thickness: 12, camber: 2, expected: 2 },
  { kind: "camber", thickness: 12, camber: 8, expected: 8 },
];

let failed = 0;
for (const c of checks) {
  const { thicknessPct, camberPct } = measure(c.thickness, c.camber);
  const actual = c.kind === "thickness" ? thicknessPct : camberPct;
  const diff = Math.abs(actual - c.expected);
  const ok = diff <= TOLERANCE_PCT;
  if (!ok) failed++;
  console.log(
    `${ok ? "✓" : "✖"} ${c.kind} (thickness=${c.thickness}, camber=${c.camber}): expected ${c.expected}%, measured ${actual.toFixed(2)}% (Δ ${diff.toFixed(2)} pp)`,
  );
}

if (failed > 0) {
  console.error(`\n${failed} airfoil mapping check(s) failed.`);
  process.exit(1);
}
console.log(`\n✓ Airfoil mapping matches slider values within ${TOLERANCE_PCT} percentage points.`);
