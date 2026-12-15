/**
 * Observed-character bank moves via o:command → bank_retrieve / bank_store.
 * Item API (not gold bank_withdraw / bank_deposit). If the character is not on
 * the pack’s vault floor, CODE smart_moves to `bank` first, then to the floor
 * (`bank_b` / `bank_u`) when needed.
 */

import { emitObserverCommand } from "../al";
import { showBatchProgressToast } from "../../ui/chrome/batchProgressToast";
import { commLogText, wrapCommandScript } from "../commandScript";
import { refreshObservedInventory } from "../inventory";
import { resolveInvSlotJs } from "../gearCommands";
import type { ItemFingerprint } from "../mail/types";
import { ensureBankSnapshot } from "./bankCache";

/** Pack id → vault map (subset of stock bank_packs; gold/shells ignored). */
const PACK_MAP_FALLBACK: Record<string, string> = {
  items0: "bank",
  items1: "bank",
  items2: "bank",
  items3: "bank",
  items4: "bank",
  items5: "bank",
  items6: "bank",
  items7: "bank",
  items8: "bank_b",
  items9: "bank_b",
  items10: "bank_b",
  items11: "bank_b",
  items12: "bank_b",
  items13: "bank_b",
  items14: "bank_b",
  items15: "bank_b",
  items16: "bank_b",
  items17: "bank_b",
  items18: "bank_b",
  items19: "bank_b",
  items20: "bank_b",
  items21: "bank_b",
  items22: "bank_b",
  items23: "bank_b",
  items24: "bank_u",
  items25: "bank_u",
  items26: "bank_u",
  items27: "bank_u",
  items28: "bank_u",
  items29: "bank_u",
  items30: "bank_u",
  items31: "bank_u",
  items32: "bank_u",
  items33: "bank_u",
  items34: "bank_u",
  items35: "bank_u",
  items36: "bank_u",
  items37: "bank_u",
  items38: "bank_u",
  items39: "bank_u",
  items40: "bank_u",
  items41: "bank_u",
  items42: "bank_u",
  items43: "bank_u",
  items44: "bank_u",
  items45: "bank_u",
  items46: "bank_u",
  items47: "bank_u",
};

function lit(value: string): string {
  return JSON.stringify(String(value));
}

/** Map the observed character must be on to access this pack. */
export function bankPackMap(pack: string): string | null {
  const key = String(pack || "");
  if (!key) return null;
  if (typeof window !== "undefined") {
    const live = (window as Window & {
      bank_packs?: Record<string, [string, number, number]>;
    }).bank_packs;
    if (live && live[key] && live[key][0]) return String(live[key][0]);
  }
  return PACK_MAP_FALLBACK[key] || null;
}

function scheduleBankAndBagRefresh(): void {
  // o:command returns when sent; smart_move may take a while — refresh a few times.
  const delays = [1500, 8000, 20000];
  for (let i = 0; i < delays.length; i++) {
    window.setTimeout(() => {
      try {
        refreshObservedInventory();
      } catch {
        /* best-effort */
      }
      void ensureBankSnapshot({ force: true });
    }, delays[i]);
  }
}

/**
 * CODE prelude: arrive on `wantMap` with `character.bank` set.
 * Outside any vault → smart_move("bank"); then smart_move(wantMap) if basement/underground.
 */
export function buildEnsureBankFloorJs(wantMap: string): string {
  const want = String(wantMap || "bank").trim() || "bank";
  return [
    `var __want=${lit(want)};`,
    `var __onBank=character.map==="bank"||character.map==="bank_b"||character.map==="bank_u";`,
    `if(!(character.bank&&character.map===__want)){`,
    `if(!__onBank){`,
    `game_log(${lit(commLogText("bank · smart_move → bank"))});`,
    `try{await smart_move("bank");}catch(__e){game_log(${lit(commLogText("bank · smart_move bank failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));return;}`,
    `}`,
    `if(__want!=="bank"&&character.map!==__want){`,
    `if(character.map!=="bank"){`,
    `game_log(${lit(commLogText("bank · smart_move → bank (via main)"))});`,
    `try{await smart_move("bank");}catch(__e){game_log(${lit(commLogText("bank · smart_move bank failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));return;}`,
    `}`,
    `if(character.map!==__want){`,
    `game_log(${lit(commLogText("bank · smart_move → " + want))});`,
    `try{await smart_move(__want);}catch(__e){game_log(${lit(commLogText("bank · smart_move floor failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));return;}`,
    `}`,
    `}`,
    `if(__want==="bank"&&character.map!=="bank"){`,
    `game_log(${lit(commLogText("bank · smart_move → bank"))});`,
    `try{await smart_move("bank");}catch(__e){game_log(${lit(commLogText("bank · smart_move bank failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));return;}`,
    `}`,
    `for(var __bw=0;__bw<20&&(!character.bank||character.map!==__want);__bw++){await sleep(150);}`,
    `if(!character.bank||character.map!==__want){game_log(${lit(commLogText("bank · vault not open on " + want))});return;}`,
    `}`,
  ].join("");
}

/** Any vault floor is fine (deposit without a target pack). */
export function buildEnsureAnyBankJs(): string {
  return [
    `var __onBank=character.map==="bank"||character.map==="bank_b"||character.map==="bank_u";`,
    `if(!character.bank){`,
    `if(!__onBank){`,
    `game_log(${lit(commLogText("bank · smart_move → bank"))});`,
    `try{await smart_move("bank");}catch(__e){game_log(${lit(commLogText("bank · smart_move bank failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));return;}`,
    `}`,
    `for(var __bw=0;__bw<20&&!character.bank;__bw++){await sleep(150);}`,
    `if(!character.bank){game_log(${lit(commLogText("bank · vault not open"))});return;}`,
    `}`,
  ].join("");
}

/**
 * CODE: pull one pack slot into the first free bag slot (or `inv`).
 * Optional `expectName` guards against a stale hub snapshot.
 */
export function buildBankRetrieveScript(
  pack: string,
  packSlot: number,
  options?: { inv?: number; expectName?: string },
): string {
  const packId = String(pack || "").trim();
  const slot = Number(packSlot) | 0;
  const mapHint = bankPackMap(packId) || "bank";
  if (!packId || slot < 0) {
    return wrapCommandScript(
      `game_log(${lit(commLogText("bank-retrieve aborted — bad pack/slot"))});`,
    );
  }
  const inv =
    options && options.inv != null && Number.isFinite(options.inv)
      ? Number(options.inv) | 0
      : -1;
  const expect =
    options && options.expectName
      ? String(options.expectName)
      : "";
  const parts = [
    buildEnsureBankFloorJs(mapHint),
    `var __pack=character.bank[${lit(packId)}];`,
    `if(!__pack){game_log(${lit(commLogText("bank-retrieve · pack locked or wrong vault"))});return;}`,
    `var __it=__pack[${slot}];`,
    `if(!__it||!__it.name||__it.name==="placeholder"){game_log(${lit(commLogText("bank-retrieve · empty slot"))});return;}`,
  ];
  if (expect) {
    parts.push(
      `if(__it.name!==${lit(expect)}){game_log(${lit(commLogText("bank-retrieve · item mismatch (refresh Bank)"))});return;}`,
    );
  }
  parts.push(
    `try{await bank_retrieve(${lit(packId)},${slot},${inv});game_log(${lit(commLogText("bank-retrieve ok · " + packId + "[" + slot + "]"))});}`,
    `catch(__e){game_log(${lit(commLogText("bank-retrieve failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));}`,
  );
  return wrapCommandScript(parts.join(""));
}

/** Instruct observed character to withdraw pack[slot] → bag. */
export function bankRetrieveCommand(
  pack: string,
  packSlot: number,
  options?: { inv?: number; expectName?: string },
): boolean {
  const script = buildBankRetrieveScript(pack, packSlot, options);
  const ok = emitObserverCommand(
    script,
    `bank-retrieve ${pack}[${packSlot}]`,
  );
  if (!ok) return false;
  const obsMap =
    typeof window !== "undefined"
      ? String((window.observing as { map?: string } | null | undefined)?.map || "")
      : "";
  const wantMap = bankPackMap(pack) || "bank";
  const needTravel = obsMap !== wantMap;
  const label = options?.expectName
    ? (needTravel ? "Traveling & withdrawing " : "Withdrawing ") + options.expectName
    : needTravel
      ? "Traveling & withdrawing…"
      : "Withdrawing…";
  showBatchProgressToast({
    label,
    total: 1,
    durationMs: needTravel ? 4500 : 1200,
  });
  scheduleBankAndBagRefresh();
  return true;
}

/**
 * CODE: store bag item into vault. Omit pack to auto-store on the best floor
 * (trying current/main floor, then falling back to bank_b / bank_u if full).
 */
export function buildBankStoreScript(
  fp: ItemFingerprint,
  options?: { pack?: string; packSlot?: number; floor?: "bank" | "bank_b" | "bank_u" },
): string {
  const pack =
    options && options.pack != null ? String(options.pack).trim() : "";
  const packSlot =
    options && options.packSlot != null && Number.isFinite(options.packSlot)
      ? Number(options.packSlot) | 0
      : -1;
  const floor = options && options.floor ? options.floor : "";
  if (pack || floor) {
    const targetMap = pack ? bankPackMap(pack) || "bank" : floor;
    const storeCall = pack
      ? `await bank_store(__slot,${lit(pack)},${packSlot})`
      : `await bank_store(__slot)`;
    const okLabel = commLogText(
      "bank-store ok · " + fp.name + " → " + (pack || targetMap),
    );
    return wrapCommandScript(
      [
        buildEnsureBankFloorJs(targetMap),
        resolveInvSlotJs(fp),
        `try{${storeCall};game_log(${lit(okLabel)});}`,
        `catch(__e){game_log(${lit(commLogText("bank-store failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));}`,
      ].join(""),
    );
  }
  // Smart multi-floor: inspect all packs in character.bank once inside the vault
  // to find an existing stackable match (or first empty slot), preferring current floor.
  return wrapCommandScript(
    [
      buildEnsureAnyBankJs(),
      resolveInvSlotJs(fp),
      `var __it=character.items[__slot];`,
      `var __def=__it&&G.items&&G.items[__it.name];`,
      `var __stackCap=__def&&__def.s?Number(__def.s):0;`,
      `var __itQ=__it&&__it.q!=null?Number(__it.q):1;`,
      `var __itP=__it&&__it.p!=null?String(__it.p):"";`,
      `var __packMap=function(pk){var m=/^items(\\d+)$/.exec(pk);if(!m)return "bank";var n=Number(m[1]);if(n<=7)return "bank";if(n<=23)return "bank_b";return "bank_u";};`,
      `var __packs=Object.keys(character.bank||{}).filter(function(k){return /^items\\d+$/.test(k)&&Array.isArray(character.bank[k]);});`,
      `__packs.sort(function(a,b){var ma=__packMap(a)===character.map?0:1,mb=__packMap(b)===character.map?0:1;if(ma!==mb)return ma-mb;return Number(a.slice(5))-Number(b.slice(5));});`,
      `var __bestPack="",__bestIdx=-1;`,
      `if(__stackCap>0){`,
      `for(var __pi=0;__pi<__packs.length&&!__bestPack;__pi++){`,
      `var __pk=__packs[__pi],__arr=character.bank[__pk];`,
      `for(var __si=0;__si<__arr.length;__si++){`,
      `var __s=__arr[__si];`,
      `if(!__s||__s.name!==__it.name)continue;`,
      `if((__s.p!=null?String(__s.p):"")!==__itP)continue;`,
      `if(((__s.q!=null?Number(__s.q):1)+__itQ)<=__stackCap){__bestPack=__pk;__bestIdx=__si;break;}`,
      `}}}`,
      `if(!__bestPack){`,
      `for(var __pi2=0;__pi2<__packs.length&&!__bestPack;__pi2++){`,
      `var __pk2=__packs[__pi2],__arr2=character.bank[__pk2];`,
      `for(var __si2=0;__si2<__arr2.length;__si2++){`,
      `if(!__arr2[__si2]){__bestPack=__pk2;__bestIdx=__si2;break;}`,
      `}}}`,
      `if(!__bestPack){game_log(${lit(commLogText("bank-store failed · all bank packs full"))});return;}`,
      `var __targetFl=__packMap(__bestPack);`,
      `if(character.map!==__targetFl){`,
      `try{if(character.map!=="bank"&&__targetFl!=="bank"){await smart_move("bank");}await smart_move(__targetFl);`,
      `for(var __bw2=0;__bw2<20&&(!character.bank||character.map!==__targetFl);__bw2++){await sleep(150);}`,
      `}catch(__e){game_log(${lit(commLogText("bank-store travel failed"))}+(__e&&__e.reason?(" · "+__e.reason):""));return;}`,
      `}`,
      `try{await bank_store(__slot,__bestPack,__bestIdx);game_log(${lit(commLogText("bank-store ok · " + fp.name + " → "))}+__bestPack+"["+__bestIdx+"]");}`,
      `catch(__e2){game_log(${lit(commLogText("bank-store failed"))}+(__e2&&__e2.reason?(" · "+__e2.reason):""));}`,
    ].join(""),
  );
}

/** Instruct observed character to deposit bag item → vault. */
export function bankStoreCommand(
  fp: ItemFingerprint,
  options?: { pack?: string; packSlot?: number; floor?: "bank" | "bank_b" | "bank_u" },
): boolean {
  const script = buildBankStoreScript(fp, options);
  const ok = emitObserverCommand(
    script,
    `bank-store ${fp.name}`,
  );
  if (!ok) return false;
  showBatchProgressToast({
    label: `Depositing ${fp.name}…`,
    total: 1,
    durationMs: 2500,
  });
  scheduleBankAndBagRefresh();
  return true;
}

export type BankBatchRetrieveOp = {
  pack: string;
  packSlot: number;
  /** Bag slot to swap with, or -1 / omitted to withdraw into an empty bag slot. */
  inv?: number;
  expectName?: string;
};

/**
 * CODE: batch withdraw / swap multiple bank slots, grouped by vault floor
 * so we only smart_move once per floor.
 */
export function buildBankBatchRetrieveScript(
  ops: BankBatchRetrieveOp[],
): string {
  const valid = (ops || []).filter(
    (op) => op && String(op.pack || "").trim() && (Number(op.packSlot) | 0) >= 0,
  );
  if (!valid.length) {
    return wrapCommandScript(
      `game_log(${lit(commLogText("bank-batch aborted — no slots"))});`,
    );
  }
  const byFloor = new Map<string, BankBatchRetrieveOp[]>();
  for (let i = 0; i < valid.length; i++) {
    const op = valid[i];
    const floor = bankPackMap(String(op.pack).trim()) || "bank";
    const list = byFloor.get(floor) || [];
    list.push(op);
    byFloor.set(floor, list);
  }
  const parts: string[] = [`var __ok=0;`];
  for (const [floor, floorOps] of byFloor.entries()) {
    parts.push(buildEnsureBankFloorJs(floor));
    for (let i = 0; i < floorOps.length; i++) {
      const op = floorOps[i];
      const packId = String(op.pack).trim();
      const slot = Number(op.packSlot) | 0;
      const inv =
        op.inv != null && Number.isFinite(op.inv) ? Number(op.inv) | 0 : -1;
      const expect = op.expectName ? String(op.expectName) : "";
      parts.push(
        `{var __p=character.bank[${lit(packId)}];`,
        `var __it=__p&&__p[${slot}];`,
        `if(__it&&__it.name&&__it.name!=="placeholder"${expect ? `&&__it.name===${lit(expect)}` : ""}){`,
        `try{await bank_retrieve(${lit(packId)},${slot},${inv});__ok++;}`,
        `catch(__e){game_log(${lit(commLogText("bank-batch failed · " + packId + "[" + slot + "]"))}+(__e&&__e.reason?(" · "+__e.reason):""));}`,
        `}}`,
      );
    }
  }
  parts.push(
    `game_log(${lit(commLogText("bank-batch done · "))}+__ok+"/${valid.length}");`,
  );
  return wrapCommandScript(parts.join(""));
}

/** Instruct observed character to batch withdraw / swap bank slots. */
export function bankBatchRetrieveCommand(
  ops: BankBatchRetrieveOp[],
  label?: string,
): boolean {
  if (!ops.length) return false;
  const script = buildBankBatchRetrieveScript(ops);
  const ok = emitObserverCommand(
    script,
    label || `bank-batch (${ops.length})`,
  );
  if (!ok) return false;
  const rawPing =
    typeof window !== "undefined"
      ? Number((window.observing as { ping?: number } | null | undefined)?.ping)
      : 120;
  const ping = Number.isFinite(rawPing) && rawPing > 0 ? Math.min(1500, rawPing) : 120;
  const obsMap =
    typeof window !== "undefined"
      ? String((window.observing as { map?: string } | null | undefined)?.map || "")
      : "";
  const inBank = obsMap === "bank" || obsMap === "bank_b" || obsMap === "bank_u";
  showBatchProgressToast({
    label: label || `Bank withdraw (${ops.length} ${ops.length === 1 ? "slot" : "slots"})`,
    total: ops.length,
    durationMs: ops.length * Math.max(200, ping + 90) + (inBank ? 700 : 4200),
  });
  scheduleBankAndBagRefresh();
  return true;
}
