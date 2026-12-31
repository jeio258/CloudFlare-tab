import type { ComponentType } from 'react';
import type { CustomKind } from '../schema';
import { Engines } from './Engines';
import { Groups } from './Groups';
import { Migrate } from './Migrate';
import { Share } from './Share';
import { Reset } from './Reset';
import { Wallpapers } from './Wallpapers';
import { Version } from './Version';
import { CardStyles } from './CardStyles';
import { AccountEntry } from './AccountEntry';

export const CUSTOMS: Record<CustomKind, ComponentType> = {
  engines: Engines,
  groups: Groups,
  migrate: Migrate,
  share: Share,
  reset: Reset,
  wallpapers: Wallpapers,
  version: Version,
  cardStyles: CardStyles,
  account: AccountEntry,
};
