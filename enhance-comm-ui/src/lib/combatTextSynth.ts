/**
 * Hit fields stock never turns into `d_text` — ECU synthesizes SCT crumbs.
 *
 * Already covered by stock (do not duplicate):
 * - HP `damage` / `heal` / crit label / evade / miss / goldsteal / dreturn
 * - Guardian's Oath redirected HP (`disappearing_text` on the guardian)
 */

export type HitLike = {
  id?: unknown;
  hid?: unknown;
  evade?: unknown;
  miss?: unknown;
  avoid?: unknown;
  heal?: unknown;
  damage?: unknown;
  /** Hit tag — `"burn"` for G.conditions.burned ticks; skill key for attacks. */
  source?: unknown;
  /** Server flag for true AoE (cleave / shadowstrike) — not multishot. */
  aoe?: unknown;
  mp_damage?: unknown;
  /** Aether Shield MP restore on the hit target. */
  mp_restored?: unknown;
  /** Guardian's Oath MP restore on the guardian. */
  guardian_mp?: unknown;
  guardian?: unknown;
  lifesteal?: unknown;
  manasteal?: unknown;
  shield_reaction?: unknown;
};

/**
 * Whether a socket `hit` belongs in the compact AoE pack total.
 * Matches meter `deriveChannel` AoE bucket: `aoe` flag or `cleave` source.
 * Ranger 3shot/5shot hit many targets but never set `aoe` on the server.
 */
export function hitQualifiesForAoePack(data: HitLike | null | undefined): boolean {
  if (!data) return false;
  if (data.aoe) return true;
  return String(data.source ?? "") === "cleave";
}

export type SyntheticFloater = {
  /** Entity id to parent the floater on. */
  targetId: string;
  text: string;
  /** SCT color key (`mp`, `heal`, …). */
  color: string;
  kind?: string;
};

function positiveInt(raw: unknown): number {
  const n = Math.abs(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n);
}

function idString(raw: unknown): string {
  if (raw == null || raw === "") return "";
  return String(raw);
}

/**
 * Pure: map a socket `hit` into synthetic floaters.
 * Mana Shield absorb → blue `-N` on the target (Kaiechi suggestion).
 * Aether Shield / Oath MP restore → blue `+N` on the shielded / guardian.
 * Lifesteal / manasteal → green/blue `+N` on the attacker.
 */
export function syntheticFloatersFromHit(data: HitLike | null | undefined): SyntheticFloater[] {
  if (!data) return [];
  if (data.evade || data.miss || data.avoid) return [];
  // Heals are their own path; never invent MP crumbs from them.
  if (data.heal !== undefined && data.heal !== null) return [];

  const out: SyntheticFloater[] = [];
  const targetId = idString(data.id);
  const actorId = idString(data.hid);

  const mpDmg = positiveInt(data.mp_damage);
  if (targetId && mpDmg > 0) {
    out.push({
      targetId,
      text: "-" + mpDmg,
      color: "mp",
      kind: "status",
    });
  }

  const mpRestored = positiveInt(data.mp_restored);
  if (targetId && mpRestored > 0) {
    out.push({
      targetId,
      text: "+" + mpRestored,
      color: "mp",
      kind: "status",
    });
  }

  const guardianId = idString(data.guardian);
  const guardianMp = positiveInt(data.guardian_mp);
  if (guardianId && guardianMp > 0) {
    out.push({
      targetId: guardianId,
      text: "+" + guardianMp,
      color: "mp",
      kind: "status",
    });
  }

  const life = positiveInt(data.lifesteal);
  if (actorId && life > 0) {
    out.push({
      targetId: actorId,
      text: "+" + life,
      color: "lifesteal",
      kind: "lifesteal",
    });
  }

  const mana = positiveInt(data.manasteal);
  if (actorId && mana > 0) {
    out.push({
      targetId: actorId,
      text: "+" + mana,
      color: "mp",
      kind: "status",
    });
  }

  return out;
}
