import { SLANT, TEXT_OUTLINE } from '../../const/styles';

export const VERSUS_TITLE_STYLES = `
.cow-versus {
  --face-width: 40px;
  --face-height: 24px;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  /* the heads stick out over the plate */
  padding: 16px 0 0 11px;
}
.cow-versus__plate {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  padding: 3px;
  background: #000;
  border-radius: 5px;
  transform: skewX(-${SLANT});
  transform-origin: 0 0;
  contain: layout;
}
/* the watched one looks back */
.cow-versus .cow-plate-face:last-child .cow-portrait {
  transform: translateX(-50%) skewX(${SLANT}) scaleX(-1);
}
.cow-versus__word { color: var(--cow-accent); font-size: 15px; line-height: 1; }
.cow-versus__name {
  min-width: 0;
  padding-bottom: 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 15px;
  line-height: 1.25;
  white-space: nowrap;
  ${TEXT_OUTLINE}
}
`;
