/** Ended effects keep their place in the row while a theme animates them out. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keepLeaving } from "../src/ui/hooks/useLeavingEffects";

const effects = (ids: string) => ids.split("").map((id) => ({ id }));
const idsOf = (shown: { effect: { id: string }; leftAt?: number }[]) =>
  shown.map((s) => (s.leftAt == null ? s.effect.id : `-${s.effect.id}`)).join("");

describe("leaving effects", () => {
  const row = keepLeaving([], effects("abc"), 0, 200);

  it("keeps an ended effect in place until its exit is over", () => {
    const left = keepLeaving(row, effects("acd"), 1000, 200);
    assert.equal(idsOf(left), "a-bcd");
    const later = keepLeaving(left, effects("acd"), 1199, 200);
    assert.equal(idsOf(later), "a-bcd");
    assert.equal(idsOf(keepLeaving(later, effects("acd"), 1200, 200)), "acd");
  });

  it("takes back an effect that returns", () => {
    const left = keepLeaving(row, effects("ac"), 1000, 200);
    assert.equal(idsOf(keepLeaving(left, effects("abc"), 1100, 200)), "abc");
  });

  it("drops it at once without an exit animation", () => {
    assert.equal(idsOf(keepLeaving(row, effects("ac"), 1000, 0)), "ac");
  });
});
