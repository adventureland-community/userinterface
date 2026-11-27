/**
 * Prism-style scrolling combat text on stock AL `d_text`.
 *
 * Live /comm hits go through map-parented `d_text` (not `d_text_new`).
 * When enabled we spawn entity-parented floaters with modern juice
 * (rise ease, spawn pop, magnitude scale, stack lift, two-stage fade)
 * plus Prism SCT noise control: rapid same-target merge and combined crits.
 */

import { findEntityById } from "./al";
import { getSettings } from "../lib/settings";
import {
  syntheticFloatersFromHit,
  type HitLike,
} from "../lib/combatTextSynth";
import {
  FLOAT_STACK_GAP_WORLD,
  applyFloatStackLift,
  floatAlpha,
  floatArcOffsetX,
  floatJitterX,
  floatPopScale,
  floatRiseOffset,
  nextFloatArcXDist,
  resolveFloatScale,
} from "../lib/floatTextMotion";
import {
  CRIT_PAIR_WINDOW_MS,
  FLOATER_MERGE_WINDOW_MS,
  formatCritFloater,
  formatMergedFloater,
  isCritMultiplierLabel,
  parseMergeableFloater,
} from "../lib/floaterMerge";
import {
  FLOAT_TEXT_LIFE_MS,
  combatTextStylePatch,
  floatTextTint,
} from "../lib/floatTextStyle";

export type DTextArgs = {
  color?: string;
  size?: string | number;
  y?: number;
  offset?: number;
  s?: string;
  dont_animate?: boolean;
  parent?: { addChild?: (c: unknown) => void };
  from?: unknown;
  scale?: number;
  kind?: string;
};

type FloaterMeta = {
  id: string;
  bornAt: number;
  followX: number;
  followY: number;
  jitterX: number;
  /** NameplateSCT-style lateral arc distance (signed). */
  arcXDist: number;
  stackLift: number;
  baseScale: number;
  qualityScale: number;
  /** Resolved SCT color key (`damage`, `crit`, hex, …). */
  color?: string;
  /** Running signed total for rapid-hit merge (Prism EffectRuntime). */
  mergeAmount?: number;
};

type PendingCrit = {
  label: string;
  atMs: number;
  args?: DTextArgs;
  flushId: number;
};

type FloaterText = {
  text?: string;
  x: number;
  y: number;
  alpha: number;
  visible?: boolean;
  scale?:
    | { x?: number; y?: number; set?: (x: number, y: number) => void }
    | { x: number; y: number };
  style?: Record<string, unknown> | null;
  anchor?: { set?: (x: number, y: number) => void };
  parentGroup?: unknown;
  displayGroup?: unknown;
  type?: string;
  last_fade?: Date;
  anim_time?: number;
  disp_m?: number;
  roundPixels?: boolean;
  updateText?: () => void;
  destroy?: (opts?: { texture?: boolean; baseTexture?: boolean }) => void;
  parent?: { removeChild?: (c: FloaterText) => void } | null;
  __ecuCombat?: FloaterMeta;
};

type EntityLike = {
  texts?: FloaterText[];
  addChild?: (c: FloaterText) => void;
  _destroyed?: boolean;
  name_tag?: unknown;
  hp_bar?: unknown;
  mscale?: number;
  aheight?: number;
  height?: number;
  type?: string;
  real_x?: number;
  real_y?: number;
  x?: number;
  y?: number;
};

type DTextFn = (message: string, x: unknown, y?: unknown, args?: DTextArgs) => void;
type DTextNewFn = (message: string, entity: EntityLike, args?: DTextArgs) => void;
type StepDTextsFn = (entity: EntityLike, add?: number) => void;

type CombatTextHost = Window & {
  d_text?: DTextFn;
  d_text_new?: DTextNewFn;
  step_d_texts?: StepDTextsFn;
  remove_sprite?: (sprite: FloaterText) => void;
  get_x?: (sprite: EntityLike) => number;
  get_y?: (sprite: EntityLike) => number;
  get_height?: (sprite: EntityLike) => number;
  sfx?: (name: string, x?: number, y?: number) => void;
  start_filter?: (sprite: FloaterText, fx: string) => void;
  draw_trigger?: (fn: () => void) => void;
  socket?: {
    on?: (event: string, fn: (data: HitLike) => void) => void;
    off?: (event: string, fn: (data: HitLike) => void) => void;
  };
  PIXI?: {
    Text?: new (text: string, style?: Record<string, unknown>) => FloaterText;
    Point?: new (x: number, y: number) => { x: number; y: number };
  };
  SZ?: { font?: string; normal?: number; [k: string]: unknown };
  text_quality?: number;
  text_layer?: unknown;
  use_layers?: boolean;
  map?: { addChild?: (c: FloaterText) => void };
  paused?: boolean;
  no_graphics?: boolean;
  mode?: { dom_tests_pixi?: number; use_new_d_texts?: boolean };
  colors?: Record<string, string>;
  pixel_fonts?: {
    defer?: (message: string, again: () => void) => boolean;
  };
  __ecuCombatTextInstalled?: boolean;
  __ecuDTextStock?: DTextFn;
  __ecuDTextNewStock?: DTextNewFn;
  __ecuStepDTextsStock?: StepDTextsFn;
};

let installed = false;
let stockDText: DTextFn | null = null;
let stockDTextNew: DTextNewFn | null = null;
let stockStepDTexts: StepDTextsFn | null = null;
let pollId: number | null = null;
let reassertId: number | null = null;
let floaterSeq = 0;
const orphanFloaters = new Set<FloaterText>();
let orphanRaf = 0;
/** AL emits crit label then damage in the same draw_trigger — pair them. */
const pendingCritByEntity = new WeakMap<object, PendingCrit>();
let pendingCritFlushSeq = 0;
let hitSynthBound = false;
let socketPollId: number | null = null;

function host(): CombatTextHost {
  return window as CombatTextHost;
}

export function isCombatTextEnabled(): boolean {
  return getSettings().combatTextEnabled !== false;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object";
}

function nextFloaterId(): string {
  floaterSeq += 1;
  return "ecu-ft-" + floaterSeq;
}

function textQuality(): number {
  const q = host().text_quality;
  return typeof q === "number" && q > 0 ? q : 1;
}

function destroyFloater(text: FloaterText): void {
  const w = host();
  orphanFloaters.delete(text);
  try {
    if (typeof w.remove_sprite === "function") w.remove_sprite(text);
    else text.parent?.removeChild?.(text);
  } catch {
    /* ignore */
  }
  try {
    text.destroy?.({ texture: true, baseTexture: true });
  } catch {
    /* ignore */
  }
}

function setScale(text: FloaterText, s: number): void {
  const scale = text.scale as
    | { x?: number; y?: number; set?: (x: number, y: number) => void }
    | undefined;
  if (!scale) return;
  if (typeof scale.set === "function") {
    scale.set(s, s);
    return;
  }
  scale.x = s;
  scale.y = s;
}

function applyMotion(text: FloaterText, nowMs: number): boolean {
  const meta = text.__ecuCombat;
  if (!meta) return false;
  const age = nowMs - meta.bornAt;
  if (age >= FLOAT_TEXT_LIFE_MS) {
    destroyFloater(text);
    return true;
  }
  const t = Math.min(1, Math.max(0, age / FLOAT_TEXT_LIFE_MS));
  const rise = floatRiseOffset(t);
  const arcX = floatArcOffsetX(t, meta.arcXDist);
  text.x = Math.round(meta.followX + meta.jitterX + arcX);
  text.y = Math.round(meta.followY - rise - meta.stackLift);
  const s = meta.baseScale * meta.qualityScale * floatPopScale(age);
  setScale(text, s);
  text.alpha = floatAlpha(t);
  return false;
}

function stackEntriesFrom(
  texts: FloaterText[] | undefined,
): FloaterMeta[] {
  const out: FloaterMeta[] = [];
  if (!texts) return out;
  for (let i = 0; i < texts.length; i++) {
    const meta = texts[i]?.__ecuCombat;
    if (meta) out.push(meta);
  }
  return out;
}

function ensureEntityTexts(entity: EntityLike): FloaterText[] {
  if (!entity.texts) entity.texts = [];
  return entity.texts;
}

function entityHeadLocalY(entity: EntityLike): number {
  const w = host();
  let y =
    typeof w.get_height === "function"
      ? -w.get_height(entity)
      : -((entity.aheight || entity.height || 0) as number);
  if (entity.name_tag || entity.hp_bar) y -= 12;
  return y;
}

function resolveColorName(args?: DTextArgs): string | undefined {
  if (!args || args.color == null) return undefined;
  const c = String(args.color);
  // Stock hit path uses `"red"`; treat as damage for scale/tint.
  if (c === "red") return "damage";
  if (c === "green") return "heal";
  return c;
}

function sizeBoostFromArgs(args?: DTextArgs): number {
  if (args?.size === "huge") return 1.35;
  if (args?.size === "large") return 1.2;
  return 1;
}

function computeBaseScale(
  message: string,
  colorName: string | undefined,
  args?: DTextArgs,
): number {
  const importance = resolveFloatScale({
    scale: args?.scale,
    kind: args?.kind || (colorName === "crit" ? "crit" : undefined),
    color: colorName,
    text: message,
  });
  // Explicit scale (Prism crit ~1.65 / NameplateSCT critsScale 1.5) already
  // carries size — don't also multiply stock `size: "huge"`.
  if (typeof args?.scale === "number" && args.scale > 0) return importance;
  return importance * sizeBoostFromArgs(args);
}

function isCritish(
  colorName: string | undefined,
  args?: DTextArgs,
  message?: string,
): boolean {
  if (args?.kind === "crit" || colorName === "crit") return true;
  if (message && / \d+(\.\d+)?X$/i.test(message)) return true;
  return false;
}

function makeArcXDist(
  colorName: string | undefined,
  args?: DTextArgs,
  message?: string,
): number {
  return nextFloatArcXDist({
    crit: isCritish(colorName, args, message),
  });
}

function stackGapForScale(baseScale: number): number {
  return Math.round(FLOAT_STACK_GAP_WORLD * Math.max(1, Math.min(2.2, baseScale)));
}

function headLocalY(
  entity: EntityLike,
  colorName: string | undefined,
  args?: DTextArgs,
): number {
  let y = entityHeadLocalY(entity);
  if (
    colorName === "stun" ||
    colorName === "freeze" ||
    colorName === "burn" ||
    colorName === "crit" ||
    colorName === "sneak" ||
    colorName === "supershot" ||
    colorName === "quickpunch" ||
    colorName === "mentalburst" ||
    colorName === "poison"
  ) {
    y -= 6;
  }
  if (typeof args?.y === "number") y -= args.y;
  if (typeof args?.offset === "number") y += args.offset;
  return y;
}

function refreshFloaterText(text: FloaterText, next: string): void {
  text.text = next;
  if (typeof text.updateText === "function") {
    try {
      text.updateText();
    } catch {
      /* ignore */
    }
  }
}

function createFloaterText(
  message: string,
  colorName: string | undefined,
  args: DTextArgs | undefined,
  mergeAmount?: number,
): FloaterText | null {
  const w = host();
  const Text = w.PIXI && w.PIXI.Text;
  if (typeof Text !== "function") return null;

  const msg = String(message ?? "");
  const tint = floatTextTint(colorName);
  const q = textQuality();
  const fontSize = 14 * q;
  const style = combatTextStylePatch(tint, fontSize);
  const text = new Text(msg, style) as FloaterText;
  text.type = "text";
  text.alpha = 1;
  text.roundPixels = true;
  text.anchor?.set?.(0.5, 1);
  if (w.use_layers && w.text_layer) {
    text.parentGroup = text.displayGroup = w.text_layer;
  } else if (w.text_layer) {
    text.displayGroup = w.text_layer;
  }

  const id = nextFloaterId();
  const baseScale = computeBaseScale(msg, colorName, args);
  const parsed =
    typeof mergeAmount === "number" ? null : parseMergeableFloater(msg);
  text.__ecuCombat = {
    id,
    bornAt: performance.now(),
    followX: 0,
    followY: 0,
    jitterX: floatJitterX(id),
    arcXDist: makeArcXDist(colorName, args, msg),
    stackLift: 0,
    baseScale,
    qualityScale: q > 1 ? 1 / q : 1,
    color: colorName,
    ...(typeof mergeAmount === "number"
      ? { mergeAmount }
      : parsed
        ? { mergeAmount: parsed.amount }
        : {}),
  };
  // Keep stock fade fields inert if something else inspects them.
  text.last_fade = new Date();
  text.anim_time = 1000;
  text.disp_m = 0;
  if (typeof text.updateText === "function") {
    try {
      text.updateText();
    } catch {
      /* ignore */
    }
  }
  return text;
}

/**
 * Prism rapid-hit merge: same entity + color within FLOATER_MERGE_WINDOW_MS
 * collapses to `-total (+last)`.
 */
function tryMergeIntoExisting(
  list: FloaterText[],
  message: string,
  colorName: string | undefined,
  args: DTextArgs | undefined,
  nowMs: number,
): boolean {
  const parsed = parseMergeableFloater(message);
  if (!parsed) return false;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const live = list[i];
    const meta = live?.__ecuCombat;
    if (!live || !meta) continue;
    if (meta.color !== colorName) continue;
    if (typeof meta.mergeAmount !== "number") continue;
    const age = nowMs - meta.bornAt;
    if (age < 0 || age > FLOATER_MERGE_WINDOW_MS) continue;

    meta.mergeAmount += parsed.amount;
    const next = formatMergedFloater(meta.mergeAmount, parsed.amount);
    meta.bornAt = nowMs;
    meta.baseScale = Math.max(
      meta.baseScale,
      computeBaseScale(next, colorName, args),
    );
    refreshFloaterText(live, next);
    live.alpha = 1;
    setScale(live, meta.baseScale * meta.qualityScale * floatPopScale(0));
    return true;
  }
  return false;
}

function clearPendingCrit(entity: object): void {
  const pending = pendingCritByEntity.get(entity);
  if (!pending) return;
  pendingCritByEntity.delete(entity);
}

function stashPendingCrit(
  entity: EntityLike,
  label: string,
  args?: DTextArgs,
): void {
  clearPendingCrit(entity);
  pendingCritFlushSeq += 1;
  const flushId = pendingCritFlushSeq;
  const atMs = performance.now();
  pendingCritByEntity.set(entity, { label, atMs, args, flushId });
  window.setTimeout(() => {
    const pending = pendingCritByEntity.get(entity);
    if (!pending || pending.flushId !== flushId) return;
    pendingCritByEntity.delete(entity);
    // Unpaired multiplier (no damage crumb) — still show it.
    spawnOnEntityFresh(pending.label, entity, {
      ...pending.args,
      color: "crit",
      scale: pending.args?.scale ?? 1.65,
      size: pending.args?.size ?? "huge",
    });
  }, CRIT_PAIR_WINDOW_MS);
}

function spawnOnEntityFresh(
  message: string,
  entity: EntityLike,
  args?: DTextArgs,
): void {
  const w = host();
  const colorName = resolveColorName(args);
  const text = createFloaterText(message, colorName, args);
  if (!text || !text.__ecuCombat) return;

  const meta = text.__ecuCombat;
  meta.followX = 0;
  meta.followY = headLocalY(entity, colorName, args);

  const list = ensureEntityTexts(entity);
  applyFloatStackLift(
    stackEntriesFrom(list),
    meta.followX,
    meta.followY,
    stackGapForScale(meta.baseScale),
  );

  text.x = Math.round(meta.followX + meta.jitterX);
  text.y = Math.round(meta.followY);
  setScale(text, meta.baseScale * meta.qualityScale);

  entity.addChild?.(text);
  list.splice(0, 0, text);

  if (args?.s && typeof w.sfx === "function") {
    w.sfx(args.s, text.x, text.y);
  }
}

function spawnOnEntity(
  message: string,
  entity: EntityLike,
  args?: DTextArgs,
): void {
  const w = host();
  if (w.no_graphics || w.paused || entity._destroyed) return;
  if (
    w.pixel_fonts &&
    typeof w.pixel_fonts.defer === "function" &&
    w.pixel_fonts.defer(message, () => spawnOnEntity(message, entity, args))
  ) {
    return;
  }
  if (w.mode && w.mode.dom_tests_pixi) return;

  const msg = String(message ?? "");
  const colorName = resolveColorName(args);
  const now = performance.now();

  // AL order: crit label (`2X`) then damage (`-288`) in the same draw_trigger.
  if (isCritMultiplierLabel(msg) && colorName === "crit") {
    stashPendingCrit(entity, msg.trim(), args);
    return;
  }

  const parsed = parseMergeableFloater(msg);
  const pending = pendingCritByEntity.get(entity);
  if (
    parsed &&
    parsed.amount < 0 &&
    pending &&
    now - pending.atMs <= CRIT_PAIR_WINDOW_MS
  ) {
    clearPendingCrit(entity);
    const combined = formatCritFloater(parsed.amount, pending.label);
    spawnOnEntityFresh(combined, entity, {
      ...args,
      color: "crit",
      scale: 1.65,
      size: args?.size || pending.args?.size || "huge",
      kind: "crit",
    });
    return;
  }

  const list = ensureEntityTexts(entity);
  if (tryMergeIntoExisting(list, msg, colorName, args, now)) return;

  spawnOnEntityFresh(msg, entity, args);
}

function spawnOnMap(
  message: string,
  x: number,
  y: number,
  args?: DTextArgs,
): void {
  const w = host();
  if (w.no_graphics || w.paused) return;
  if (
    w.pixel_fonts &&
    typeof w.pixel_fonts.defer === "function" &&
    w.pixel_fonts.defer(message, () => spawnOnMap(message, x, y, args))
  ) {
    return;
  }
  if (w.mode && w.mode.dom_tests_pixi) return;

  const msg = String(message ?? "");
  const colorName = resolveColorName(args);
  const now = performance.now();

  // Map-space rapid merge by color + nearby position.
  const parsed = parseMergeableFloater(msg);
  if (parsed) {
    for (const live of orphanFloaters) {
      const meta = live.__ecuCombat;
      if (!meta) continue;
      if (meta.color !== colorName) continue;
      if (typeof meta.mergeAmount !== "number") continue;
      const age = now - meta.bornAt;
      if (age < 0 || age > FLOATER_MERGE_WINDOW_MS) continue;
      const dx = meta.followX - x;
      const dy = meta.followY - y;
      if (dx * dx + dy * dy > 18 * 18) continue;
      meta.mergeAmount += parsed.amount;
      const next = formatMergedFloater(meta.mergeAmount, parsed.amount);
      meta.bornAt = now;
      meta.baseScale = Math.max(
        meta.baseScale,
        computeBaseScale(next, colorName, args),
      );
      refreshFloaterText(live, next);
      live.alpha = 1;
      setScale(live, meta.baseScale * meta.qualityScale * floatPopScale(0));
      return;
    }
  }

  const text = createFloaterText(msg, colorName, args);
  if (!text || !text.__ecuCombat) return;

  let yy = y;
  if (typeof args?.y === "number") yy -= args.y;
  if (typeof args?.offset === "number") yy += args.offset;

  const meta = text.__ecuCombat;
  meta.followX = x;
  meta.followY = yy;

  const orphans: FloaterMeta[] = [];
  for (const live of orphanFloaters) {
    if (live.__ecuCombat) orphans.push(live.__ecuCombat);
  }
  applyFloatStackLift(
    orphans,
    meta.followX,
    meta.followY,
    stackGapForScale(meta.baseScale),
  );

  text.x = Math.round(meta.followX + meta.jitterX);
  text.y = Math.round(meta.followY);
  setScale(text, meta.baseScale * meta.qualityScale);

  const parent = args?.parent || w.map;
  parent?.addChild?.(text);
  orphanFloaters.add(text);
  ensureOrphanTicker();

  if (args?.s && typeof w.sfx === "function") {
    w.sfx(args.s, text.x, text.y);
  }
}

function tickOrphans(nowMs: number): void {
  if (orphanFloaters.size === 0) return;
  const dead: FloaterText[] = [];
  for (const text of orphanFloaters) {
    if (applyMotion(text, nowMs)) dead.push(text);
  }
  for (let i = 0; i < dead.length; i++) orphanFloaters.delete(dead[i]!);
}

function ensureOrphanTicker(): void {
  if (orphanRaf) return;
  const loop = () => {
    orphanRaf = 0;
    tickOrphans(performance.now());
    if (orphanFloaters.size > 0) {
      orphanRaf = window.requestAnimationFrame(loop);
    }
  };
  orphanRaf = window.requestAnimationFrame(loop);
}

function wrappedDTextNew(
  message: string,
  entity: EntityLike,
  args?: DTextArgs,
): void {
  if (!isCombatTextEnabled()) {
    stockDTextNew?.(message, entity, args);
    return;
  }
  spawnOnEntity(message, entity, args);
}

function wrappedDText(
  message: string,
  x: unknown,
  y?: unknown,
  args?: DTextArgs,
): void {
  if (!isCombatTextEnabled()) {
    stockDText?.(message, x, y, args);
    return;
  }
  const w = host();
  if (w.mode && w.mode.dom_tests_pixi) return;
  if (w.no_graphics || w.paused) return;
  if (isObject(x) && (x as EntityLike)._destroyed) return;

  if (isObject(x)) {
    const entity = x as EntityLike;
    // Match stock: entity + use_new_d_texts → d_text_new; otherwise still
    // prefer entity parenting so floaters follow the target (Prism SCT).
    if (entity.type && w.mode && w.mode.use_new_d_texts) {
      wrappedDTextNew(message, entity, (y as DTextArgs) || undefined);
      return;
    }
    if (typeof entity.addChild === "function") {
      spawnOnEntity(message, entity, (y as DTextArgs) || undefined);
      return;
    }
    // Point-like `{x,y}` (e.g. avoid crumb) — map space.
    const gx =
      typeof w.get_x === "function"
        ? w.get_x(entity)
        : typeof entity.real_x === "number"
          ? entity.real_x
          : typeof entity.x === "number"
            ? entity.x
            : 0;
    const gy =
      typeof w.get_y === "function"
        ? w.get_y(entity)
        : typeof entity.real_y === "number"
          ? entity.real_y
          : typeof entity.y === "number"
            ? entity.y
            : 0;
    const h = (entity.aheight || entity.height || 14) as number;
    let yy = gy - h - ((entity.hp_bar && 15) || 2);
    if (entity.mscale === 2) yy += 14;
    spawnOnMap(message, gx, yy, (y as DTextArgs) || undefined);
    return;
  }

  spawnOnMap(
    message,
    typeof x === "number" ? x : 0,
    typeof y === "number" ? y : 0,
    args,
  );
}

function wrappedStepDTexts(entity: EntityLike, add?: number): void {
  if (!entity || !entity.texts || !entity.texts.length) return;

  const now = performance.now();
  const toRemove: number[] = [];
  let hasStock = false;

  for (let i = 0; i < entity.texts.length; i++) {
    const text = entity.texts[i];
    if (!text) continue;
    if (text.__ecuCombat) {
      if (applyMotion(text, now)) toRemove.push(i);
      continue;
    }
    hasStock = true;
  }

  for (let i = toRemove.length - 1; i >= 0; i--) {
    entity.texts.splice(toRemove[i]!, 1);
  }

  if (hasStock && stockStepDTexts) {
    // Stock step mutates + may destroy remaining non-ECU texts.
    stockStepDTexts(entity, add);
  }
}

function isOurDText(fn: unknown): boolean {
  return fn === wrappedDText;
}

function isOurDTextNew(fn: unknown): boolean {
  return fn === wrappedDTextNew;
}

function isOurStep(fn: unknown): boolean {
  return fn === wrappedStepDTexts;
}

function tryBind(): boolean {
  const w = host();
  let bound = false;

  if (typeof w.d_text === "function") {
    if (isOurDText(w.d_text)) {
      stockDText = w.__ecuDTextStock || stockDText;
      bound = true;
    } else {
      stockDText = w.d_text;
      w.__ecuDTextStock = w.d_text;
      w.d_text = wrappedDText;
      bound = true;
    }
  }

  if (typeof w.d_text_new === "function") {
    if (isOurDTextNew(w.d_text_new)) {
      stockDTextNew = w.__ecuDTextNewStock || stockDTextNew;
    } else {
      stockDTextNew = w.d_text_new;
      w.__ecuDTextNewStock = w.d_text_new;
      w.d_text_new = wrappedDTextNew;
    }
    bound = true;
  }

  if (typeof w.step_d_texts === "function") {
    if (isOurStep(w.step_d_texts)) {
      stockStepDTexts = w.__ecuStepDTextsStock || stockStepDTexts;
    } else {
      stockStepDTexts = w.step_d_texts;
      w.__ecuStepDTextsStock = w.step_d_texts;
      w.step_d_texts = wrappedStepDTexts;
    }
    bound = true;
  }

  return bound && typeof w.d_text === "function";
}

function reassertWrap(): void {
  const w = host();
  if (typeof w.d_text === "function" && !isOurDText(w.d_text)) tryBind();
  if (typeof w.d_text_new === "function" && !isOurDTextNew(w.d_text_new)) {
    tryBind();
  }
  if (typeof w.step_d_texts === "function" && !isOurStep(w.step_d_texts)) {
    tryBind();
  }
}

function fullyBound(): boolean {
  const w = host();
  return (
    typeof w.d_text === "function" &&
    isOurDText(w.d_text) &&
    typeof w.step_d_texts === "function" &&
    isOurStep(w.step_d_texts)
  );
}

function emitSyntheticFloaters(data: HitLike): void {
  if (!isCombatTextEnabled()) return;
  const w = host();
  if (w.no_graphics || w.paused) return;
  const crumbs = syntheticFloatersFromHit(data);
  if (!crumbs.length) return;
  const dText = w.d_text;
  if (typeof dText !== "function") return;

  for (let i = 0; i < crumbs.length; i++) {
    const crumb = crumbs[i]!;
    const ent = findEntityById(crumb.targetId) as EntityLike | undefined;
    if (!ent || typeof ent.addChild !== "function" || ent._destroyed) continue;
    dText(crumb.text, ent, {
      color: crumb.color,
      kind: crumb.kind,
    });
  }
}

function onHitSynthetic(data: HitLike): void {
  const w = host();
  const run = () => emitSyntheticFloaters(data);
  // Match stock hit FX timing (same draw_trigger as d_text damage).
  if (typeof w.draw_trigger === "function") w.draw_trigger(run);
  else run();
}

function tryBindHitSynth(): boolean {
  const w = host();
  if (hitSynthBound) return true;
  const socket = w.socket;
  if (!socket || typeof socket.on !== "function") return false;
  socket.on("hit", onHitSynthetic);
  hitSynthBound = true;
  return true;
}

/** Install once: wrap stock d_text / step_d_texts when they appear. */
export function installCombatText(): void {
  if (installed) return;
  installed = true;
  const w = host();
  w.__ecuCombatTextInstalled = true;

  tryBind();
  tryBindHitSynth();
  reassertId = window.setInterval(reassertWrap, 5000);

  if (!fullyBound()) {
    const started = Date.now();
    pollId = window.setInterval(() => {
      tryBind();
      if (fullyBound() || Date.now() - started > 60000) {
        if (pollId != null) {
          window.clearInterval(pollId);
          pollId = null;
        }
      }
    }, 250);
  }

  if (!hitSynthBound) {
    const started = Date.now();
    socketPollId = window.setInterval(() => {
      if (tryBindHitSynth() || Date.now() - started > 60000) {
        if (socketPollId != null) {
          window.clearInterval(socketPollId);
          socketPollId = null;
        }
      }
    }, 250);
  }
}

/** Test / harness reset. */
export function __resetCombatTextForTests(): void {
  const w = host();
  if (isOurDText(w.d_text) && stockDText) w.d_text = stockDText;
  if (isOurDTextNew(w.d_text_new) && stockDTextNew) {
    w.d_text_new = stockDTextNew;
  }
  if (isOurStep(w.step_d_texts) && stockStepDTexts) {
    w.step_d_texts = stockStepDTexts;
  }
  stockDText = null;
  stockDTextNew = null;
  stockStepDTexts = null;
  delete w.__ecuDTextStock;
  delete w.__ecuDTextNewStock;
  delete w.__ecuStepDTextsStock;
  delete w.__ecuCombatTextInstalled;
  if (pollId != null) {
    window.clearInterval(pollId);
    pollId = null;
  }
  if (reassertId != null) {
    window.clearInterval(reassertId);
    reassertId = null;
  }
  if (orphanRaf) {
    window.cancelAnimationFrame(orphanRaf);
    orphanRaf = 0;
  }
  if (socketPollId != null) {
    window.clearInterval(socketPollId);
    socketPollId = null;
  }
  const sock = w.socket;
  if (hitSynthBound && sock && typeof sock.off === "function") {
    sock.off("hit", onHitSynthetic);
  }
  hitSynthBound = false;
  orphanFloaters.clear();
  floaterSeq = 0;
  pendingCritFlushSeq = 0;
  installed = false;
}
