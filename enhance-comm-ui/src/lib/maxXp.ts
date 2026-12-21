import { getG } from "../host/al";
import type { EntityLike } from "../host/globals";

/** Soft sync omits max_xp; G.levels[level] is the same table the server uses. */
export function resolveMaxXp(entity: EntityLike): number | undefined {
  if (entity.max_xp != null && entity.max_xp > 0) return entity.max_xp;
  const level = entity.level;
  if (level == null) return undefined;
  const cap = getG()?.levels?.[String(level)];
  return typeof cap === "number" && cap > 0 ? cap : undefined;
}
