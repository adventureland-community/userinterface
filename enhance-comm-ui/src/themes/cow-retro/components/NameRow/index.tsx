import { e } from '../../../../host/react';
import { resolveClassColor } from '../../../../lib/colors';
import { CLASS_ICON_PATH } from '../../const/classIcons';

export type TNameRowProps = {
  ctype?: string;
  /** shown as a slanted tag in front of the name */
  level?: number;
  isCompact?: boolean;
  onClick?: () => void;
  children?: any;
};

const MONSTER_COLOR = '#f4f4f4';

const ClassIcon = ({ ctype }: { ctype: string }) => (
  <svg className="cow-name-row__class" viewBox="0 0 256 256" aria-hidden="true">
    <path fill="currentColor" d={CLASS_ICON_PATH[ctype]} />
  </svg>
);

/** Level tag, class icon and name, in the class's colour */
export const NameRow = ({ ctype, level, isCompact, onClick, children }: TNameRowProps) => {
  const color = resolveClassColor(ctype, MONSTER_COLOR);
  return (
    <div
      className={`cow-name-row ${isCompact ? 'is-compact' : ''} ${onClick ? 'is-clickable' : ''}`}
      style={{ color }}
      onClick={onClick}
    >
      {!!level && (
        <span className="cow-name-row__level" style={{ background: color }}>
          {isCompact ? level : `Lv.${level}`}
        </span>
      )}
      {/* a narrow row keeps its room for the name, which has the class's colour */}
      {!isCompact && ctype && CLASS_ICON_PATH[ctype] && <ClassIcon ctype={ctype} />}
      {children}
    </div>
  );
};
