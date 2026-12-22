import type { EntityLike } from '../../../../host/globals';
import { e } from '../../../../host/react';
import { NameRow } from '../NameRow';

export type TPaperdollTitleProps = { entity: EntityLike; name: string };

/** The name as over the unit frames, with its level tag and class icon */
export const PaperdollTitle = ({ entity, name }: TPaperdollTitleProps) => (
  <NameRow ctype={entity.ctype} level={entity.level ?? 1}>
    <span className="cow-paperdoll-name">{name}</span>
  </NameRow>
);
