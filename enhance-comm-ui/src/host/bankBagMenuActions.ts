/**
 * Bag context menu — deposit selected stack into the account vault.
 */

import {
  registerBagMenuProvider,
  type BagMenuAction,
  type BagMenuContext,
} from "../ui/bag/bagItemContextMenu";
import { canEditObservedBag } from "./gearObserved";
import { bankStoreCommand } from "./bank/bankCommands";

function buildBankBagMenuActions(ctx: BagMenuContext): BagMenuAction[] {
  if (!canEditObservedBag()) return [];
  if (!ctx.fp || !ctx.fp.name) return [];

  return [
    {
      id: "bank-store",
      label: "Deposit to bank…",
      title:
        "Deposit into vault — auto-falls back across bank, bank_b, and bank_u if a floor is full",
      separatorBefore: true,
      children: [
        {
          id: "bank-store-auto",
          label: "Auto (best floor)",
          title: "Try current/main floor, then bank_b, then bank_u if full",
          run: () => {
            bankStoreCommand(ctx.fp);
          },
        },
        {
          id: "bank-store-main",
          label: "Main floor (bank)",
          run: () => {
            bankStoreCommand(ctx.fp, { floor: "bank" });
          },
        },
        {
          id: "bank-store-b",
          label: "Basement (bank_b)",
          run: () => {
            bankStoreCommand(ctx.fp, { floor: "bank_b" });
          },
        },
        {
          id: "bank-store-u",
          label: "Underground (bank_u)",
          run: () => {
            bankStoreCommand(ctx.fp, { floor: "bank_u" });
          },
        },
      ],
    },
  ];
}

registerBagMenuProvider(buildBankBagMenuActions);
