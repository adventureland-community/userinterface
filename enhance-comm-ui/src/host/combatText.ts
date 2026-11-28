/**
 * Prism-style scrolling combat text on stock AL `d_text`.
 *
 * Live /comm hits go through map-parented `d_text` (not `d_text_new`).
 * When enabled we spawn entity-parented floaters with modern juice
 * (rise ease, spawn pop, magnitude scale, stack lift, two-stage fade)
 * plus Prism SCT noise control: rapid same-target merge and combined crits.
 */

import { findEntityById } from "./al";
import { getSettings, patchSettings } from "../lib/settings";
import {
  syntheticFloatersFromHit,
  type HitLike,
} from "../lib/combatTextSynth";
import {
  COMBAT_TEXT_BASE_SIZE_REF,
  COMBAT_TEXT_CLUMP_MERGE_RADIUS,
  COMBAT_TEXT_PREFS_CURRENT,
  isCombatTextSmallHit,
  normalizeCombatTextPrefs,
  pushCombatTextAvg,
  type CombatTextAvgState,
  type CombatTextPrefs,
} from "../lib/combatTextSettings";
import {
  FLOAT_ARC_CROWD_RADIUS,
  FLOAT_STACK_GAP_WORLD,
  applyFloatStackLift,
  bumpFloaterBornAtOnMerge,
  floatAlpha,
  floatFountainOffset,
  floatJitterX,
  floatMotionProgress,
  floatPackYOffset,
  floatPopScale,
  nextFloatArcShape,
  nextFloatArcXDist,
  resolveFloatScale,
  type FloatArcShape,
} from "../lib/floatTextMotion";
import {
  CRIT_PAIR_WINDOW_MS,
  FLOATER_MERGE_WINDOW_MS,
  formatCritFloater,
  formatMergedFloater,
  isCritMultiplierLabel,
  isEmphaticCombatLabel,
  isStatusCombatColor,
  parseMergeableFloater,
  resolveFloaterMotionLane,
  sameFloaterMergeLane,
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
  /** NameplateSCT fountain Y anchors (peak + fall-back). */
  arcShape: FloatArcShape;
  stackLift: number;
  baseScale: number;
  qualityScale: number;
  /** Resolved SCT color key (`damage`, `crit`, hex, …). */
  color?: string;
  /** Running signed total for rapid-hit merge (Prism EffectRuntime). */
  mergeAmount?: number;
  /** Extra alpha from prefs / off-target (baked at spawn). */
  alphaMul: number;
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
  id?: unknown;
  name?: unknown;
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
  /** Live conditions — burn intensity at `s.burned.intensity`. */
  s?: Record<string, { intensity?: number; ms?: number } | undefined>;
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
  character?: { target?: unknown; id?: unknown };
  pixel_fonts?: {
    defer?: (message: string, again: () => void) => boolean;
  };
  __ecuCombatTextInstalled?: boolean;
  __ecuCombatText?: EcuCombatTextApi;
  __ecuDTextStock?: DTextFn;
  __ecuDTextNewStock?: DTextNewFn;
  __ecuStepDTextsStock?: StepDTextsFn;
  entities?: Record<string, EntityLike> | EntityLike[];
};

/** Overlay / verify harness drives ECU SCT through this (not a parallel sim). */
export type EcuCombatTextApi = {
  installed: boolean;
  getPrefs: () => CombatTextPrefs;
  patchPrefs: (partial: Partial<CombatTextPrefs>) => CombatTextPrefs;
  setEnabled: (on: boolean) => void;
  setFocusTarget: (id: string | null) => void;
  ensureEntity: (id: string, x?: number, y?: number) => EntityLike | null;
  float: (text: string, targetId: string, args?: DTextArgs) => void;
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
/** Fallback avg for map-space crumbs (no entity). */
let globalHitAvg: CombatTextAvgState = { avg: 0, n: 0, atMs: 0 };
/** Per-target recent dig average — magnitude scale is relative to this. */
const hitAvgByEntity = new WeakMap<object, CombatTextAvgState>();
/** Per-target burn intensity average — burn tick size tracks fire strength. */
const burnIntensityAvgByEntity = new WeakMap<object, CombatTextAvgState>();

function pushEntityHitAvg(
  entity: object | null | undefined,
  amount: number,
  nowMs: number,
): CombatTextAvgState {
  if (!entity) {
    globalHitAvg = pushCombatTextAvg(globalHitAvg, amount, nowMs);
    return globalHitAvg;
  }
  const prev = hitAvgByEntity.get(entity) || { avg: 0, n: 0, atMs: 0 };
  const next = pushCombatTextAvg(prev, amount, nowMs);
  hitAvgByEntity.set(entity, next);
  return next;
}

function pushBurnIntensityAvg(
  entity: object,
  intensity: number,
  nowMs: number,
): CombatTextAvgState {
  const prev = burnIntensityAvgByEntity.get(entity) || {
    avg: 0,
    n: 0,
    atMs: 0,
  };
  const next = pushCombatTextAvg(prev, intensity, nowMs);
  burnIntensityAvgByEntity.set(entity, next);
  return next;
}

function host(): CombatTextHost {
  return window as CombatTextHost;
}

export function isCombatTextEnabled(): boolean {
  return getSettings().combatTextEnabled !== false;
}

function combatTextPrefs(): CombatTextPrefs {
  return getSettings().combatText || COMBAT_TEXT_PREFS_CURRENT;
}

function mergeWindowMs(): number {
  const ms = combatTextPrefs().mergeWindowMs;
  return typeof ms === "number" && ms > 0 ? ms : FLOATER_MERGE_WINDOW_MS;
}

function entityKey(entity: EntityLike): string {
  if (entity.id != null && entity.id !== "") return String(entity.id);
  if (entity.name != null && entity.name !== "") return String(entity.name);
  return "";
}

function isOffTargetEntity(entity: EntityLike): boolean {
  const prefs = combatTextPrefs();
  if (!prefs.offTargetEnabled) return false;
  const focus = host().character?.target;
  if (focus == null || focus === "") return false;
  const key = entityKey(entity);
  if (!key) return false;
  return key !== String(focus);
}

function floaterChannel(
  colorName: string | undefined,
  kind?: string,
): "damage" | "heal" | "mp" {
  if (colorName === "mp") return "mp";
  if (
    colorName === "heal" ||
    colorName === "hp" ||
    colorName === "green" ||
    kind === "heal"
  ) {
    return "heal";
  }
  return "damage";
}

function shouldShowChannel(channel: "damage" | "heal" | "mp"): boolean {
  const p = combatTextPrefs();
  if (channel === "heal") return p.showHeal !== false;
  if (channel === "mp") return p.showMp !== false;
  return p.showDamage !== false;
}

function parseAmountFromMessage(message: string): number {
  const m = String(message).match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 0;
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
  const path = floatFountainOffset(
    floatMotionProgress(t),
    meta.arcXDist,
    meta.arcShape,
  );
  text.x = Math.round(meta.followX + meta.jitterX + path.x);
  text.y = Math.round(meta.followY - path.rise - meta.stackLift);
  const s = meta.baseScale * meta.qualityScale * floatPopScale(age);
  setScale(text, s);
  text.alpha = floatAlpha(t) * (meta.alphaMul ?? 1);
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

type SpawnScaleOpts = {
  offTarget?: boolean;
  smallHit?: boolean;
  /** Recent dig average for this target (relative magnitude). */
  hitAvg?: number;
  /** Burned condition intensity — size burn ticks vs recent intensity. */
  burnIntensity?: number;
  burnIntensityAvg?: number;
};

type PendingBurnTick = {
  damage: number;
  intensity: number;
  atMs: number;
};

/** Stock paints burn ticks as `color: "red"` — match hit.source === "burn". */
const pendingBurnByTarget = new Map<string, PendingBurnTick>();
const PENDING_BURN_MS = 80;

function readBurnIntensity(entity: EntityLike | null | undefined): number {
  const n = entity?.s?.burned?.intensity;
  return typeof n === "number" && n > 0 ? n : 0;
}

function stashPendingBurnTick(data: HitLike): void {
  if (String(data.source ?? "") !== "burn") return;
  if (data.evade || data.miss || data.avoid) return;
  const targetId = data.id != null && data.id !== "" ? String(data.id) : "";
  if (!targetId) return;
  const damage = Math.round(Math.abs(Number(data.damage)));
  if (!(damage > 0)) return;
  const ent = findEntityById(targetId) as EntityLike | undefined;
  const intensity = readBurnIntensity(ent);
  if (!(intensity > 0)) return;
  pendingBurnByTarget.set(targetId, {
    damage,
    intensity,
    atMs: performance.now(),
  });
}

function takePendingBurnTick(
  entity: EntityLike,
  damage: number,
  nowMs: number,
): PendingBurnTick | null {
  const key = entityKey(entity);
  if (!key) return null;
  const pending = pendingBurnByTarget.get(key);
  if (!pending) return null;
  pendingBurnByTarget.delete(key);
  if (nowMs - pending.atMs > PENDING_BURN_MS) return null;
  if (Math.abs(pending.damage - Math.round(Math.abs(damage))) > 0) return null;
  return pending;
}

function computeBaseScale(
  message: string,
  colorName: string | undefined,
  args?: DTextArgs,
  opts?: SpawnScaleOpts,
): number {
  const prefs = combatTextPrefs();
  const critish = isCritish(colorName, args, message);
  // Prefer prefs.critsScale when embiggenCrits; else drop explicit crit embiggen.
  let scaleArgs = args;
  if (critish && prefs.embiggenCrits === false && args?.scale != null) {
    scaleArgs = { ...args, scale: undefined };
  } else if (
    critish &&
    prefs.embiggenCrits &&
    (args?.scale == null || args.scale === 1.65)
  ) {
    scaleArgs = { ...args, scale: prefs.critsScale };
  }
  const lane = resolveFloaterMotionLane({
    color: colorName,
    kind: args?.kind,
    text: message,
  });
  const status =
    lane === "vertical" ||
    isEmphaticCombatLabel(message) ||
    isStatusCombatColor(colorName);
  const burnIntensity =
    typeof opts?.burnIntensity === "number" && opts.burnIntensity > 0
      ? opts.burnIntensity
      : 0;
  const importance = resolveFloatScale({
    scale: scaleArgs?.scale,
    kind:
      scaleArgs?.kind ||
      (burnIntensity
        ? "burn"
        : status
          ? "status"
          : colorName === "crit"
            ? "crit"
            : undefined),
    color: burnIntensity ? "burn" : colorName,
    text: message,
    status: status && !burnIntensity,
    avg: burnIntensity
      ? opts?.burnIntensityAvg
      : opts?.hitAvg,
    magnitudeAmount: burnIntensity || undefined,
  });
  // Explicit scale (Prism crit / NameplateSCT critsScale) already carries size —
  // don't also multiply stock `size: "huge"`.
  let scale =
    typeof scaleArgs?.scale === "number" && scaleArgs.scale > 0
      ? importance
      : importance * sizeBoostFromArgs(scaleArgs);
  // NameplateSCT formatting.size relative to pre-knob ECU size (14).
  scale *= prefs.baseSize / COMBAT_TEXT_BASE_SIZE_REF;
  if (opts?.offTarget) scale *= prefs.offTargetSize;
  if (opts?.smallHit) scale *= prefs.smallHitsScale;
  return scale;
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

type ArcCrowd = {
  /** Nearby mobs + live crumbs — widens arc distance. */
  crowd: number;
  /** Local Y band so packed targets don't share one SCT column. */
  packY: number;
};

/**
 * Pack pressure + vertical slot from world-Y order among neighbours.
 * Same-tile kobolds still get distinct rows via stable id order.
 */
function measureArcCrowd(entity: EntityLike): ArcCrowd {
  const bag = host().entities as
    | Record<string, EntityLike>
    | EntityLike[]
    | undefined;
  if (!bag) return { crowd: 0, packY: 0 };

  const all: EntityLike[] = Array.isArray(bag) ? bag : Object.values(bag);
  const origin = entityWorldXY(entity);
  const r2 = FLOAT_ARC_CROWD_RADIUS * FLOAT_ARC_CROWD_RADIUS;
  const pack: { ent: EntityLike; y: number; id: string }[] = [
    {
      ent: entity,
      y: origin.y,
      id: entity.id != null ? String(entity.id) : "",
    },
  ];
  for (let i = 0; i < all.length; i++) {
    const other = all[i];
    if (!other || other === entity || other._destroyed) continue;
    if (typeof other.addChild !== "function") continue;
    const p = entityWorldXY(other);
    const dx = p.x - origin.x;
    const dy = p.y - origin.y;
    if (dx * dx + dy * dy > r2) continue;
    pack.push({
      ent: other,
      y: p.y,
      id: other.id != null ? String(other.id) : "",
    });
  }

  pack.sort((a, b) => {
    if (a.y !== b.y) return a.y - b.y;
    if (a.id < b.id) return -1;
    if (a.id > b.id) return 1;
    return 0;
  });
  let index = 0;
  for (let i = 0; i < pack.length; i++) {
    if (pack[i]!.ent === entity) {
      index = i;
      break;
    }
  }
  // Width follows other targets only — solo / one neighbour keeps a short arc.
  return {
    crowd: Math.max(0, pack.length - 1),
    packY: floatPackYOffset(index, pack.length),
  };
}

function motionLaneFor(
  colorName?: string,
  args?: DTextArgs,
  message?: string,
) {
  return resolveFloaterMotionLane({
    color: colorName,
    kind: args?.kind,
    text: message,
  });
}

function makeArcXDist(
  crowd = 0,
  colorName?: string,
  args?: DTextArgs,
  message?: string,
): number {
  return nextFloatArcXDist({
    crowd,
    lane: motionLaneFor(colorName, args, message),
  });
}

function makeArcShape(
  colorName?: string,
  args?: DTextArgs,
  message?: string,
): FloatArcShape {
  return nextFloatArcShape({
    lane: motionLaneFor(colorName, args, message),
  });
}

function stackGapForScale(baseScale: number): number {
  return Math.round(FLOAT_STACK_GAP_WORLD * Math.max(1, Math.min(2.2, baseScale)));
}

function headLocalY(
  entity: EntityLike,
  colorName: string | undefined,
  args?: DTextArgs,
  message?: string,
): number {
  let y = entityHeadLocalY(entity);
  if (
    isEmphaticCombatLabel(message) ||
    isStatusCombatColor(colorName) ||
    colorName === "crit"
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
  opts?: SpawnScaleOpts & { mergeAmount?: number; crowd?: number },
): FloaterText | null {
  const w = host();
  const Text = w.PIXI && w.PIXI.Text;
  if (typeof Text !== "function") return null;

  const prefs = combatTextPrefs();
  const msg = String(message ?? "");
  const tint = floatTextTint(colorName);
  const q = textQuality();
  const fontSize = prefs.baseSize * q;
  const style = combatTextStylePatch(tint, fontSize);
  const text = new Text(msg, style) as FloaterText;
  text.type = "text";
  text.roundPixels = true;
  text.anchor?.set?.(0.5, 1);
  if (w.use_layers && w.text_layer) {
    text.parentGroup = text.displayGroup = w.text_layer;
  } else if (w.text_layer) {
    text.displayGroup = w.text_layer;
  }

  let alphaMul = prefs.alpha;
  if (opts?.offTarget) alphaMul *= prefs.offTargetAlpha;
  alphaMul = Math.max(0.05, Math.min(1, alphaMul));

  const id = nextFloaterId();
  const baseScale = computeBaseScale(msg, colorName, args, opts);
  const mergeAmount = opts?.mergeAmount;
  const parsed =
    typeof mergeAmount === "number" ? null : parseMergeableFloater(msg);
  text.__ecuCombat = {
    id,
    bornAt: performance.now(),
    followX: 0,
    followY: 0,
    jitterX: floatJitterX(id),
    arcXDist: makeArcXDist(opts?.crowd ?? 0, colorName, args, msg),
    arcShape: makeArcShape(colorName, args, msg),
    stackLift: 0,
    baseScale,
    qualityScale: q > 1 ? 1 / q : 1,
    color: colorName,
    alphaMul,
    ...(typeof mergeAmount === "number"
      ? { mergeAmount }
      : parsed
        ? { mergeAmount: parsed.amount }
        : {}),
  };
  text.alpha = alphaMul;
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

function entityWorldXY(entity: EntityLike): { x: number; y: number } {
  const w = host();
  const x =
    typeof w.get_x === "function"
      ? w.get_x(entity)
      : typeof entity.real_x === "number"
        ? entity.real_x
        : typeof entity.x === "number"
          ? entity.x
          : 0;
  const y =
    typeof w.get_y === "function"
      ? w.get_y(entity)
      : typeof entity.real_y === "number"
        ? entity.real_y
        : typeof entity.y === "number"
          ? entity.y
          : 0;
  return { x, y };
}

function listNearbyEntities(entity: EntityLike): EntityLike[] {
  const bag = host().entities as
    | Record<string, EntityLike>
    | EntityLike[]
    | undefined;
  if (!bag) return [];
  const all: EntityLike[] = Array.isArray(bag) ? bag : Object.values(bag);
  const origin = entityWorldXY(entity);
  const r2 = COMBAT_TEXT_CLUMP_MERGE_RADIUS * COMBAT_TEXT_CLUMP_MERGE_RADIUS;
  const out: EntityLike[] = [];
  for (let i = 0; i < all.length; i++) {
    const other = all[i];
    if (!other || other === entity || other._destroyed) continue;
    if (typeof other.addChild !== "function") continue;
    const p = entityWorldXY(other);
    const dx = p.x - origin.x;
    const dy = p.y - origin.y;
    if (dx * dx + dy * dy <= r2) out.push(other);
  }
  return out;
}

/**
 * Prism rapid-hit merge: same color within merge window → `-total (+last)`.
 * Same entity first; then other entities inside clump radius (stacked packs).
 */
function tryMergeIntoExisting(
  list: FloaterText[],
  message: string,
  colorName: string | undefined,
  args: DTextArgs | undefined,
  nowMs: number,
  hitAvg = 0,
): boolean {
  const parsed = parseMergeableFloater(message);
  if (!parsed) return false;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const live = list[i];
    const meta = live?.__ecuCombat;
    if (!live || !meta) continue;
    if (!sameFloaterMergeLane(meta.color, colorName)) continue;
    if (typeof meta.mergeAmount !== "number") continue;
    const age = nowMs - meta.bornAt;
    if (age < 0 || age > mergeWindowMs()) continue;

    meta.mergeAmount += parsed.amount;
    const next = formatMergedFloater(meta.mergeAmount, parsed.amount);
    // Keep fountain progress — resetting bornAt snapped crumbs back to spawn.
    meta.bornAt = bumpFloaterBornAtOnMerge(
      meta.bornAt,
      nowMs,
      FLOAT_TEXT_LIFE_MS,
    );
    meta.baseScale = Math.max(
      meta.baseScale,
      computeBaseScale(next, colorName, args, { hitAvg }),
    );
    refreshFloaterText(live, next);
    live.alpha = meta.alphaMul ?? 1;
    setScale(live, meta.baseScale * meta.qualityScale * floatPopScale(0));
    return true;
  }
  return false;
}

/**
 * Same-entity merge always; neighbour clump merge when prefs.clumpMerge.
 */
function tryMergeClump(
  entity: EntityLike,
  message: string,
  colorName: string | undefined,
  args: DTextArgs | undefined,
  nowMs: number,
  hitAvg = 0,
): boolean {
  if (
    tryMergeIntoExisting(
      ensureEntityTexts(entity),
      message,
      colorName,
      args,
      nowMs,
      hitAvg,
    )
  ) {
    return true;
  }
  if (!combatTextPrefs().clumpMerge) return false;
  const nearby = listNearbyEntities(entity);
  for (let i = 0; i < nearby.length; i++) {
    const other = nearby[i]!;
    if (
      tryMergeIntoExisting(
        ensureEntityTexts(other),
        message,
        colorName,
        args,
        nowMs,
        hitAvg,
      )
    ) {
      return true;
    }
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
  opts?: SpawnScaleOpts,
): void {
  const w = host();
  const burn =
    typeof opts?.burnIntensity === "number" && opts.burnIntensity > 0;
  const colorName = burn ? "burn" : resolveColorName(args);
  const list = ensureEntityTexts(entity);
  const crowd = measureArcCrowd(entity);
  const text = createFloaterText(message, colorName, args, {
    ...opts,
    crowd: crowd.crowd,
  });
  if (!text || !text.__ecuCombat) return;

  const meta = text.__ecuCombat;
  meta.followX = 0;
  // Pack Y: world-Y order among neighbours so stacked mobs don't share a column.
  meta.followY = headLocalY(entity, colorName, args, message) + crowd.packY;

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
  let colorName = resolveColorName(args);
  const channel = floaterChannel(colorName, args?.kind);
  if (!shouldShowChannel(channel)) return;

  const prefs = combatTextPrefs();
  const now = performance.now();
  const offTarget = isOffTargetEntity(entity);
  const parsedAmt = parseAmountFromMessage(msg);
  const critish = isCritish(colorName, args, msg);
  let smallHit = false;
  let hitAvg = 0;
  let burnIntensity = 0;
  let burnIntensityAvg = 0;
  const burnTick =
    channel === "damage" && parsedAmt > 0
      ? takePendingBurnTick(entity, parsedAmt, now)
      : null;
  if (burnTick) {
    colorName = "burn";
    burnIntensity = burnTick.intensity;
    burnIntensityAvg = pushBurnIntensityAvg(entity, burnIntensity, now).avg;
  }
  if (channel === "damage" && parsedAmt > 0) {
    if (prefs.hideHitsThreshold > 0 && parsedAmt < prefs.hideHitsThreshold) {
      return;
    }
    const avgState = pushEntityHitAvg(entity, parsedAmt, now);
    hitAvg = avgState.avg;
    // Burn size tracks intensity; don't also shrink as a "small dig".
    smallHit = burnTick
      ? false
      : isCombatTextSmallHit(parsedAmt, hitAvg, critish);
  }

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
    spawnOnEntityFresh(
      combined,
      entity,
      {
        ...args,
        color: "crit",
        scale: 1.65,
        size: args?.size || pending.args?.size || "huge",
        kind: "crit",
      },
      { offTarget, smallHit, hitAvg },
    );
    return;
  }

  const spawnArgs = burnTick
    ? { ...args, color: "burn", kind: "burn" }
    : args;
  if (tryMergeClump(entity, msg, colorName, spawnArgs, now, hitAvg)) return;

  spawnOnEntityFresh(msg, entity, spawnArgs, {
    offTarget,
    smallHit,
    hitAvg,
    burnIntensity,
    burnIntensityAvg,
  });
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
  const channel = floaterChannel(colorName, args?.kind);
  if (!shouldShowChannel(channel)) return;
  const now = performance.now();

  // Map-space rapid merge by lane + nearby position.
  const parsed = parseMergeableFloater(msg);
  if (parsed) {
    for (const live of orphanFloaters) {
      const meta = live.__ecuCombat;
      if (!meta) continue;
      if (!sameFloaterMergeLane(meta.color, colorName)) continue;
      if (typeof meta.mergeAmount !== "number") continue;
      const age = now - meta.bornAt;
      if (age < 0 || age > mergeWindowMs()) continue;
      const dx = meta.followX - x;
      const dy = meta.followY - y;
      if (dx * dx + dy * dy > 18 * 18) continue;
      meta.mergeAmount += parsed.amount;
      const next = formatMergedFloater(meta.mergeAmount, parsed.amount);
      meta.bornAt = bumpFloaterBornAtOnMerge(
        meta.bornAt,
        now,
        FLOAT_TEXT_LIFE_MS,
      );
      const mapAvg = pushEntityHitAvg(null, Math.abs(parsed.amount), now);
      meta.baseScale = Math.max(
        meta.baseScale,
        computeBaseScale(next, colorName, args, { hitAvg: mapAvg.avg }),
      );
      refreshFloaterText(live, next);
      live.alpha = meta.alphaMul;
      setScale(live, meta.baseScale * meta.qualityScale * floatPopScale(0));
      return;
    }
  }

  const mapAmt = parseAmountFromMessage(msg);
  let mapHitAvg = 0;
  if (floaterChannel(colorName, args?.kind) === "damage" && mapAmt > 0) {
    mapHitAvg = pushEntityHitAvg(null, mapAmt, now).avg;
  }
  const text = createFloaterText(msg, colorName, args, {
    crowd: orphanFloaters.size,
    hitAvg: mapHitAvg,
  });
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
  // Stash before draw_trigger so the matching stock d_text can tint/scale.
  stashPendingBurnTick(data);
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

function ensureHarnessEntity(
  id: string,
  x = 0,
  y = 0,
): EntityLike | null {
  const existing = findEntityById(id) as EntityLike | undefined;
  if (existing && typeof existing.addChild === "function") return existing;

  const w = host();
  const PIXI = w.PIXI as
    | {
        Container?: new () => {
          addChild?: (c: FloaterText) => void;
          position?: { set?: (xx: number, yy: number) => void };
        };
      }
    | undefined;
  if (typeof PIXI?.Container !== "function") return null;

  const node = new PIXI.Container();
  const ent = node as unknown as EntityLike & {
    position?: { set?: (xx: number, yy: number) => void };
  };
  ent.id = id;
  ent.name = id;
  ent.texts = [];
  ent.real_x = x;
  ent.real_y = y;
  ent.x = x;
  ent.y = y;
  ent.aheight = 40;
  ent.position?.set?.(x, y);
  w.map?.addChild?.(ent as unknown as FloaterText);

  const bag = w.entities;
  if (bag && !Array.isArray(bag)) {
    (bag as Record<string, EntityLike>)[id] = ent;
  } else if (Array.isArray(bag)) {
    (bag as EntityLike[]).push(ent);
  } else {
    (w as { entities?: Record<string, EntityLike> }).entities = { [id]: ent };
  }
  return ent;
}

function installCombatTextApi(): void {
  const w = host();
  w.__ecuCombatText = {
    installed: true,
    getPrefs: () => combatTextPrefs(),
    patchPrefs: (partial) => {
      const next = normalizeCombatTextPrefs({
        ...combatTextPrefs(),
        ...partial,
      });
      patchSettings({ combatText: next });
      return next;
    },
    setEnabled: (on) => {
      patchSettings({ combatTextEnabled: !!on });
    },
    setFocusTarget: (id) => {
      const next = id == null || id === "" ? undefined : id;
      const ch = w.character as { target?: unknown } | undefined;
      if (ch) {
        ch.target = next;
        return;
      }
      (w as { character?: { target?: unknown } }).character = { target: next };
    },
    ensureEntity: ensureHarnessEntity,
    float: (text, targetId, args) => {
      const ent = ensureHarnessEntity(String(targetId));
      if (!ent) return;
      const dText = w.d_text;
      // Stock overload: d_text(msg, entity, args) — third arg is args.
      if (typeof dText === "function") dText(text, ent, args as unknown as number);
      else spawnOnEntity(text, ent, args);
    },
  };
}

/** Install once: wrap stock d_text / step_d_texts when they appear. */
export function installCombatText(): void {
  if (installed) return;
  installed = true;
  const w = host();
  w.__ecuCombatTextInstalled = true;
  installCombatTextApi();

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
  delete w.__ecuCombatText;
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
  globalHitAvg = { avg: 0, n: 0, atMs: 0 };
  pendingBurnByTarget.clear();
  installed = false;
}
