import { getG } from "./al";
import { skillDisplayName } from "../lib/gameIcon";

let known: { projectiles: unknown; words: Set<string> } | undefined;

/** STAB!, PUNCH!, PURIFIED!, in English and in the client's language */
function readWords(projectiles: Record<string, any>): string[] {
  const { phrase } = window as any;
  return Object.entries(projectiles).flatMap(([id, projectile]) => {
    const word: string | undefined = projectile?.hit_text?.[0];
    if (!word) return [];
    const local = phrase?.definition?.("projectile", id, "hit_text.0", word);
    return [word, String(local ?? word)];
  });
}

/** A skill's own shout, which the client draws right before the number. */
export function isHitWord(message: string): boolean {
  const projectiles = (getG() as any)?.projectiles;
  if (!projectiles) return false;
  if (known?.projectiles !== projectiles) {
    known = { projectiles, words: new Set(readWords(projectiles)) };
  }
  return known!.words.has(message);
}

/** One cast, a projectile for each target: 3-Shot, 5-Shot, Fan of Knives, Controlled Mana Burst. */
export function isVolleySkill(skill: string): boolean {
  // G does not flag the last one.
  return skill === "cburst" || !!(getG() as any)?.skills?.[skill]?.multi;
}

/** The skill's name as a shout (CLEAVE!); nothing for plain attacks. */
export function skillWord(skill: string | undefined): string | undefined {
  if (!skill || skill === "attack" || !(getG() as any)?.skills?.[skill]) return undefined;
  return skillDisplayName(skill).toUpperCase() + "!";
}
