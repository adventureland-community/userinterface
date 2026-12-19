/**
 * Party-chip outline priority: aggro > fear/CC tint > observing > selected.
 */
export function chipOutlineColor(opts: {
  hasAggro: boolean;
  controlTint?: string;
  observed: boolean;
  selected: boolean;
}): string | undefined {
  if (opts.hasAggro) return "#e05555";
  if (opts.controlTint) return opts.controlTint;
  if (opts.observed) return "#e13758";
  if (opts.selected) return "#fff";
  return undefined;
}

export function chipOutline(
  opts: Parameters<typeof chipOutlineColor>[0],
): string | undefined {
  const color = chipOutlineColor(opts);
  return color && `1px solid ${color}`;
}
