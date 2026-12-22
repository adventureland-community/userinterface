import { TEXT_OUTLINE } from '../../const/styles';

export const NAME_ROW_STYLES = `
.cow-name-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 0 6px 4px 12px;
  font-size: 16px;
  line-height: 1.25;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
.cow-name-row.is-compact { gap: 4px; padding: 0 0 3px 8px; font-size: 13px; }
.cow-name-row.is-clickable { cursor: pointer; pointer-events: auto; }
.cow-name-row__level {
  flex: none;
  padding: 0 6px;
  color: var(--cow-ink);
  font-size: 13px;
  line-height: 16px;
  -webkit-text-stroke: 0;
  clip-path: polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%);
}
.cow-name-row.is-compact .cow-name-row__level { padding: 0 5px; font-size: 12px; line-height: 14px; }
.cow-name-row__class { flex: none; width: 15px; height: 15px; overflow: visible; }
.cow-name-row__class path { stroke: var(--cow-ink); stroke-width: 36px; paint-order: stroke fill; }
`;
