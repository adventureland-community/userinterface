/**
 * Soft-delete with 5s undo window (any batch size), then finalize via api
 * with delete progress while API calls run.
 *
 * Rules:
 * - Starting a new delete finalizes any prior soft batch (never drops it).
 * - Soft removals stay in-memory only until finalize (no IDB write).
 * - Do not rewrite skip-cursor from list length (server cursor is an offset).
 */

import { deleteMail } from "./api";
import { requestMailHead } from "./mailCache";
import {
  deleteGapMs,
  estimateDeleteEtaMs,
  MAIL_DELETE_API_DEFAULT_MS,
} from "./mailDeleteEstimate";
import { schedulePersistMailCache } from "./mailPersist";
import {
  commit,
  getMails,
  getPanelOpen,
  getView,
  setStatus,
} from "./mailState";
import { applyXUnread } from "./mailUnread";
import { mailBlocksHardDelete } from "./mailUnreadLogic";
import {
  MAIL_DELETE_UNDO_MS,
  type MailRow,
} from "./types";

/** Seconds left on the soft-delete undo window (0 when idle / expired). */
export function undoSecondsLeft(endsAt: number, now = Date.now()): number {
  if (!(endsAt > 0)) return 0;
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

type UndoMailEntry = { index: number; row: MailRow };

let undoTimer = 0;
let undoEntries: UndoMailEntry[] = [];
/** Ids waiting for delete_mail after the undo window (or flush). */
let pendingFinalizeIds: string[] = [];
/** Rows snapshots for the active finalize run so Cancel can restore un-deleted rows. */
let activeFinalizeEntries: UndoMailEntry[] = [];
let finalizeInFlight = false;
let cancelDeleteRequested = false;
let pagehideArmed = false;

/** Restore removed rows back into their original indices in `base`. */
function restoreEntriesInOrder(
  base: MailRow[],
  entries: UndoMailEntry[],
): MailRow[] {
  if (!entries.length) return base;
  const sorted = entries.slice().sort((a, b) => a.index - b.index);
  const next = base.slice();
  const existing = new Set<string>();
  for (let i = 0; i < next.length; i++) existing.add(next[i].id);
  for (let i = 0; i < sorted.length; i++) {
    const entry = sorted[i];
    if (existing.has(entry.row.id)) continue;
    existing.add(entry.row.id);
    const pos = Math.max(0, Math.min(entry.index, next.length));
    next.splice(pos, 0, entry.row);
  }
  return next;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function armPagehideFlush(): void {
  if (pagehideArmed || typeof window === "undefined") return;
  pagehideArmed = true;
  window.addEventListener("pagehide", () => {
    void flushPendingMailDeletes();
  });
}

/**
 * Cancel the undo timer and return ids that still need server delete.
 * Does not restore rows — caller finalizes or abandons explicitly.
 */
function takePendingFinalize(): { ids: string[]; entries: UndoMailEntry[] } {
  if (undoTimer) {
    window.clearTimeout(undoTimer);
    undoTimer = 0;
  }
  const ids = pendingFinalizeIds.slice();
  const entries = undoEntries.slice();
  pendingFinalizeIds = [];
  undoEntries = [];
  commit({ undoCount: 0, undoEndsAt: 0 }, { silent: true });
  return { ids, entries };
}

/** Clear undo chrome only — prefer flushPendingMailDeletes when deletes pending. */
export function clearUndoState(opts?: { silent?: boolean }): void {
  if (undoTimer) {
    window.clearTimeout(undoTimer);
    undoTimer = 0;
  }
  undoEntries = [];
  pendingFinalizeIds = [];
  commit(
    { undoCount: 0, undoEndsAt: 0 },
    opts && opts.silent ? { silent: true } : undefined,
  );
}

/** Finalize any soft-deleted rows still waiting for delete_mail. */
export async function flushPendingMailDeletes(): Promise<void> {
  const { ids, entries } = takePendingFinalize();
  if (!ids.length) return;
  await finalizeDeletes(ids, entries);
}

/** Stop an in-flight batch delete after the current API call and restore remaining rows. */
export function cancelMailDelete(): void {
  if (!finalizeInFlight) return;
  cancelDeleteRequested = true;
}

function buildRemoveIdsPatch(
  seen: Set<string>,
): { entries: UndoMailEntry[]; patch: Parameters<typeof commit>[0] } {
  const mails = getMails();
  const entries: UndoMailEntry[] = [];
  const nextMails: MailRow[] = [];
  for (let i = 0; i < mails.length; i++) {
    if (seen.has(mails[i].id)) {
      entries.push({ index: i, row: { ...mails[i] } });
    } else {
      nextMails.push(mails[i]);
    }
  }
  // Keep nextCursor/hasMore from the last server pull — list length is not a
  // skip offset once mid-list ids are removed.
  const patch: Parameters<typeof commit>[0] = { mails: nextMails };
  const view = getView();
  if (view.kind === "read" && seen.has(view.id)) {
    patch.view = { kind: "list" };
  }
  return { entries, patch };
}

export async function deleteMailRows(
  ids: string[],
  _opts?: { confirmed?: boolean },
): Promise<"blocked-untaken" | "ok" | "busy"> {
  void _opts;
  if (finalizeInFlight) {
    setStatus("Delete already in progress…", "warn");
    return "busy";
  }
  const unique: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < ids.length; i++) {
    if (seen.has(ids[i])) continue;
    seen.add(ids[i]);
    unique.push(ids[i]);
  }
  if (!unique.length) return "ok";

  const mails = getMails();
  const byId = new Map<string, MailRow>();
  for (let j = 0; j < mails.length; j++) byId.set(mails[j].id, mails[j]);
  const deletableSeen = new Set<string>();
  let skippedUntaken = 0;
  for (let i = 0; i < unique.length; i++) {
    const id = unique[i];
    const m = byId.get(id) ?? null;
    // Recipient untaken / claim-pending → server `mail_item_untaken`.
    // Sender copies (`canTake === false`) may still hide their side.
    if (m && mailBlocksHardDelete(m)) {
      skippedUntaken += 1;
      continue;
    }
    deletableSeen.add(id);
  }
  if (deletableSeen.size === 0) {
    if (skippedUntaken > 0) {
      setStatus("Take the attachment before deleting received mail", "warn");
      return "blocked-untaken";
    }
    return "ok";
  }

  // Prior soft batch must hit the server — never drop it on a new delete.
  const prior = takePendingFinalize();
  if (prior.ids.length) {
    await finalizeDeletes(prior.ids, prior.entries);
  }

  const { entries, patch } = buildRemoveIdsPatch(deletableSeen);
  const finalizeIds: string[] = [];
  for (let i = 0; i < entries.length; i++) finalizeIds.push(entries[i].row.id);

  if (entries.length > 0) {
    armPagehideFlush();
    undoEntries = entries;
    pendingFinalizeIds = finalizeIds.slice();
    const undoEndsAt = Date.now() + MAIL_DELETE_UNDO_MS;
    commit({
      ...patch,
      undoCount: entries.length,
      undoEndsAt,
      ...(skippedUntaken > 0
        ? {
            status:
              "Deleted " +
              entries.length +
              " · skipped " +
              skippedUntaken +
              " untaken",
            statusKind: "warn" as const,
          }
        : {}),
    });
    // Soft removals are memory-only until finalize — avoid IDB/server drift.
    if (undoTimer) window.clearTimeout(undoTimer);
    undoTimer = window.setTimeout(() => {
      undoTimer = 0;
      const entriesToFinalize = undoEntries.slice();
      undoEntries = [];
      const idsToFinalize = pendingFinalizeIds.slice();
      pendingFinalizeIds = [];
      commit({ undoCount: 0, undoEndsAt: 0 });
      void finalizeDeletes(idsToFinalize, entriesToFinalize);
    }, MAIL_DELETE_UNDO_MS);
    return "ok";
  }

  return "ok";
}

export async function deleteMailRow(
  id: string,
  opts?: { confirmed?: boolean },
): Promise<"blocked-untaken" | "ok" | "busy"> {
  return deleteMailRows([id], opts);
}

export async function finalizeDeletes(
  ids: string[],
  entries: UndoMailEntry[] = [],
): Promise<void> {
  if (!ids.length) return;
  if (finalizeInFlight) return;
  finalizeInFlight = true;
  cancelDeleteRequested = false;
  activeFinalizeEntries = entries.slice();
  undoEntries = [];
  pendingFinalizeIds = [];
  commit({ undoCount: 0, undoEndsAt: 0 });
  const total = ids.length;
  let failed = 0;
  let done = 0;
  let cancelled = false;
  let lastNotify = 0;
  let avgApiMs = MAIL_DELETE_API_DEFAULT_MS;
  const startedAt = Date.now();

  const paint = (force?: boolean) => {
    const now = Date.now();
    if (!force && now - lastNotify < 80 && done < total) return;
    lastNotify = now;
    const etaMs = estimateDeleteEtaMs({
      done,
      total,
      startedAt,
      now,
      avgApiMs,
    });
    commit({
      deleteProgress: { done, total, etaMs },
    });
  };

  paint(true);
  let lastFailReason = "";
  try {
    for (let i = 0; i < ids.length; i++) {
      if (cancelDeleteRequested) {
        cancelled = true;
        break;
      }
      const gap = deleteGapMs(i);
      if (gap > 0) await sleep(gap);
      if (cancelDeleteRequested) {
        cancelled = true;
        break;
      }
      const t0 = Date.now();
      const res = await deleteMail(ids[i]);
      const sample = Date.now() - t0;
      avgApiMs =
        done === 0 ? sample : Math.round(avgApiMs * 0.65 + sample * 0.35);
      if (!res.ok) {
        failed += 1;
        if (res.reason) lastFailReason = res.reason;
      } else if (res.unreadCount != null) {
        applyXUnread(res.unreadCount, { quiet: true });
      }
      done += 1;
      paint();
    }
  } finally {
    const keptEntries = cancelled
      ? activeFinalizeEntries.slice(done)
      : [];
    finalizeInFlight = false;
    cancelDeleteRequested = false;
    activeFinalizeEntries = [];
    if (keptEntries.length) {
      commit({
        mails: restoreEntriesInOrder(getMails(), keptEntries),
        deleteProgress: null,
      });
    } else {
      commit({ deleteProgress: null });
    }
  }

  schedulePersistMailCache();
  // Server inbox shape changed — re-pull head so skip-cursor stays valid.
  // Skip when the panel/session already closed (clearMailSession / pagehide).
  if (getPanelOpen() && done > 0) {
    void requestMailHead("Refresh", { force: true });
  }

  if (cancelled) {
    const kept = total - done;
    setStatus(
      "Delete stopped · " + done + " deleted · " + kept + " kept",
      "warn",
    );
    return;
  }

  if (failed) {
    const hint =
      lastFailReason === "mail_item_untaken"
        ? " · take attachment first"
        : lastFailReason
          ? " · " + lastFailReason
          : "";
    setStatus(
      "Deleted " +
        (total - failed) +
        " / " +
        total +
        " · " +
        failed +
        " failed" +
        hint,
      "err",
    );
    return;
  }
  setStatus(total === 1 ? "Mail deleted." : total + " mails deleted.");
}

export function undoDeleteMail(): void {
  if (!undoEntries.length || finalizeInFlight) return;
  if (undoTimer) {
    window.clearTimeout(undoTimer);
    undoTimer = 0;
  }
  const next = restoreEntriesInOrder(getMails(), undoEntries);
  undoEntries = [];
  pendingFinalizeIds = [];
  commit({
    mails: next,
    undoCount: 0,
    undoEndsAt: 0,
    status: "Delete undone",
    statusKind: "",
  });
  // Soft path never persisted the removal — no IDB rewrite required.
}
