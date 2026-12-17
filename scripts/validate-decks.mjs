/**
 * scripts/validate-decks.mjs
 *
 * Validates every JSON deck definition in content/decks/*.json against the
 * Math in Motion deck/card schema. Exits non-zero if any deck is invalid so it
 * can be used as a CI gate (`npm run validate:decks`).
 *
 * Usage: node scripts/validate-decks.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DECKS_DIR = path.join(ROOT, "content", "decks");
const PUBLIC_DIR = path.join(ROOT, "public");

const VALID_TYPES = ["intuition", "formula", "interactive", "quiz"];
const VALID_VARIANTS = ["sine-wave", "vector-addition", "projectile-motion", "airfoil-flow"];

// Slider ids each interactive variant reads. Keep in sync with
// VARIANT_SLIDERS in src/components/InteractivePlotCard.tsx.
const VARIANT_SLIDER_IDS = {
  "airfoil-flow": ["aoa", "thickness", "camber"],
  "sine-wave": ["amp", "freq"],
  "vector-addition": ["aMag", "aAng", "bMag", "bAng"],
  "projectile-motion": ["speed", "angle"],
};

let errorCount = 0;
let warningCount = 0;

function error(msg) {
  console.error(`✖ ${msg}`);
  errorCount++;
}

function warn(msg) {
  console.warn(`⚠ ${msg}`);
  warningCount++;
}

function requireField(obj, key, context) {
  if (obj[key] === undefined || obj[key] === null || obj[key] === "") {
    error(`${context}: missing required field "${key}"`);
    return false;
  }
  return true;
}

function isString(v) {
  return typeof v === "string";
}

function validateSlider(s, i, context) {
  const required = ["id", "label", "unit", "min", "max", "step", "value"];
  for (const k of required) {
    if (s[k] === undefined) {
      error(`${context}: slider #${i} missing field "${k}"`);
    }
  }
  if (isString(s.id) && s.id.trim() === "") {
    error(`${context}: slider #${i} has empty "id"`);
  }
  if (typeof s.min !== "number" || typeof s.max !== "number" || s.min >= s.max) {
    error(`${context}: slider #${i} invalid min/max`);
  }
  if (
    typeof s.value === "number" &&
    typeof s.min === "number" &&
    typeof s.max === "number" &&
    (s.value < s.min || s.value > s.max)
  ) {
    warn(
      `${context}: slider #${i} ("${s.id}") value ${s.value} is outside [${s.min}, ${s.max}]`,
    );
  }
  if (
    s.step !== undefined &&
    (typeof s.step !== "number" || !(s.step > 0))
  ) {
    warn(`${context}: slider #${i} ("${s.id}") step ${s.step} must be positive`);
  }
}

function validateCard(card, idx, deckSlug) {
  const ctx = `deck "${deckSlug}" card #${idx} (id="${card.id ?? "<missing>"}")`;

  if (!isString(card.id) || card.id.trim() === "") {
    error(`${ctx}: missing or empty "id"`);
  }
  if (!isString(card.type) || !VALID_TYPES.includes(card.type)) {
    error(`${ctx}: invalid or missing "type" (expected one of ${VALID_TYPES.join(", ")})`);
    return; // can't validate further without a valid type
  }
  if (!isString(card.title) || card.title.trim() === "") {
    error(`${ctx}: missing or empty "title"`);
  }

  switch (card.type) {
    case "intuition": {
      for (const f of ["hook", "takeaway"]) {
        if (!isString(card[f]) || card[f].trim() === "") {
          error(`${ctx}: missing or empty "${f}"`);
        }
      }
      break;
    }
    case "formula": {
      if (!isString(card.equation) || card.equation.trim() === "") {
        error(`${ctx}: missing or empty "equation"`);
      }
      if (!Array.isArray(card.variables) || card.variables.length === 0) {
        error(`${ctx}: "variables" must be a non-empty array`);
      } else {
        card.variables.forEach((v, vi) => {
          const vc = `${ctx} variable #${vi}`;
          if (!isString(v.symbol) || v.symbol.trim() === "") {
            error(`${vc}: missing or empty "symbol"`);
          }
          if (!isString(v.meaning) || v.meaning.trim() === "") {
            error(`${vc}: missing or empty "meaning"`);
          }
        });
      }
      break;
    }
    case "interactive": {
      if (!isString(card.variant) || !VALID_VARIANTS.includes(card.variant)) {
        error(`${ctx}: invalid or missing "variant" (expected one of ${VALID_VARIANTS.join(", ")})`);
      }
      if (!Array.isArray(card.sliders) || card.sliders.length === 0) {
        error(`${ctx}: "sliders" must be a non-empty array`);
      } else {
        card.sliders.forEach((s, i) => validateSlider(s, i, ctx));
        const expectedIds = VARIANT_SLIDER_IDS[card.variant];
        if (expectedIds) {
          const actualIds = card.sliders.map((s) => s.id).filter(isString);
          const missing = expectedIds.filter((id) => !actualIds.includes(id));
          const unknown = actualIds.filter((id) => !expectedIds.includes(id));
          if (missing.length > 0) {
            error(
              `${ctx}: missing slider id(s) for "${card.variant}": ${missing.join(", ")}`,
            );
          }
          if (unknown.length > 0) {
            error(
              `${ctx}: unknown slider id(s) for "${card.variant}": ${unknown.join(", ")}`,
            );
          }
        }
      }
      break;
    }
    case "quiz": {
      if (!isString(card.question) || card.question.trim() === "") {
        error(`${ctx}: missing or empty "question"`);
      }
      if (!Array.isArray(card.options) || card.options.length === 0) {
        error(`${ctx}: "options" must be a non-empty array`);
      } else {
        card.options.forEach((o, i) => {
          const qc = `${ctx} option #${i}`;
          if (!isString(o.id) || o.id.trim() === "") {
            error(`${qc}: missing or empty "id"`);
          }
          if (!isString(o.text) || o.text.trim() === "") {
            error(`${qc}: missing or empty "text"`);
          }
        });
        const correctIds = card.options.map((o) => o.id);
        if (!isString(card.correctId) || !correctIds.includes(card.correctId)) {
          error(`${ctx}: "correctId" "${card.correctId}" does not match any option id`);
        }
      }
      if (!isString(card.explanation) || card.explanation.trim() === "") {
        error(`${ctx}: missing or empty "explanation"`);
      }
      break;
    }
  }

  // Optional media asset existence check
  if (card.mediaUrl && String(card.mediaUrl).startsWith("/media/")) {
    const assetPath = path.join(PUBLIC_DIR, String(card.mediaUrl).slice(1));
    if (!fs.existsSync(assetPath)) {
      error(`${ctx}: mediaUrl "${card.mediaUrl}" does not exist at ${assetPath}`);
    }
  }
}

function validateDeck(deck, file) {
  const ctx = `deck file "${file}"`;
  if (!deck) {
    error(`${ctx}: failed to parse JSON`);
    return;
  }
  for (const f of ["id", "slug", "title", "cards"]) {
    requireField(deck, f, ctx);
  }
  for (const key of Object.keys(deck)) {
    if (key.startsWith("_")) {
      warn(`${ctx}: unknown top-level key "${key}" starts with "_"`);
    }
  }
  if (!Array.isArray(deck.cards) || deck.cards.length === 0) {
    error(`${ctx}: "cards" must be a non-empty array`);
    return;
  }
  // slug should match filename (without .json)
  const expectedSlug = path.basename(file, ".json");
  if (deck.slug !== expectedSlug) {
    warn(`${ctx}: slug "${deck.slug}" does not match filename "${expectedSlug}"`);
  }
  // Check for duplicate card ids
  const seenIds = new Set();
  deck.cards.forEach((c, i) => {
    validateCard(c, i, deck.slug);
    if (c.id) {
      if (seenIds.has(c.id)) {
        error(`${ctx}: duplicate card id "${c.id}"`);
      }
      seenIds.add(c.id);
    }
  });
  // Warn if a deck's quiz answers cluster in one option position.
  const quizPositions = deck.cards
    .filter((c) => c.type === "quiz" && Array.isArray(c.options))
    .map((c) => c.options.findIndex((o) => o.id === c.correctId))
    .filter((i) => i >= 0);
  if (quizPositions.length >= 3) {
    const positionCounts = new Map();
    for (const pos of quizPositions) {
      positionCounts.set(pos, (positionCounts.get(pos) || 0) + 1);
    }
    for (const [pos, count] of positionCounts) {
      if (count > quizPositions.length / 2) {
        warn(
          `${ctx}: ${count} of ${quizPositions.length} quizzes have the correct answer in position ${pos + 1}`,
        );
      }
    }
  }
}

function main() {
  if (!fs.existsSync(DECKS_DIR)) {
    error(`decks directory not found: ${DECKS_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(DECKS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  if (files.length === 0) {
    warn(`no deck files found in ${DECKS_DIR}`);
  }

  for (const file of files) {
    const fullPath = path.join(DECKS_DIR, file);
    let raw;
    try {
      raw = fs.readFileSync(fullPath, "utf8");
    } catch (err) {
      error(`${file}: could not read file (${err.message})`);
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      error(`${file}: invalid JSON (${err.message})`);
      continue;
    }
    validateDeck(parsed, file);
  }

  console.log(`\nValidated ${files.length} deck file(s).`);
  if (errorCount === 0 && warningCount === 0) {
    console.log("✓ All decks valid.");
    process.exit(0);
  }
  console.log(
    `\n${errorCount} error(s), ${warningCount} warning(s) found.`,
  );
  process.exit(1);
}

main();
