import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runMeterQuery } from "../src/meters/meterQuery";
import type { EntityLike } from "../src/host/globals";

const player = (name: string, party: string | undefined, pdps: number): EntityLike =>
  ({ id: name, name, type: "character", player: true, party, pdps, ctype: "warrior" }) as any;

describe("PDPS by party", () => {
  it("groups players under their party, bigger party first, ranks restarting", () => {
    const result = runMeterQuery(
      { kind: "snapshot", mode: "pdps" },
      {
        entities: [
          player("earthWar", "earthWar", 100),
          player("earthPri", "earthWar", 300),
          player("Cow", "Cow", 50),
          player("Steak", "Cow", 900),
          player("Solo", undefined, 10),
          player("Idle", "Cow", 0),
        ],
      },
    );
    assert.equal(result.kind, "ranked");
    const rows = (result as any).rows;
    assert.deepEqual(
      rows.map((r: any) => [r.id, r.rank ?? null, r.value]),
      [
        ["__party__Cow", null, 950],
        ["Steak", 1, 900],
        ["Cow", 2, 50],
        ["__party__earthWar", null, 400],
        ["earthPri", 1, 300],
        ["earthWar", 2, 100],
        ["__party__Solo", null, 10],
        ["Solo", 1, 10],
      ],
    );
    // bars are relative to the party's top player
    assert.equal(rows[2].barMax, 900);
    assert.equal(rows[5].barMax, 300);
  });
});
