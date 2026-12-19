import React from 'react';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../constants/theme';

export type LegacyIconName =
  | 'home'
  | 'search'
  | 'user'
  | 'settings'
  | 'arrow'
  | 'plus'
  | 'check'
  | 'like'
  | 'likeFill'
  | 'share'
  | 'close'
  | 'up'
  | 'back'
  | 'download'
  | 'play'
  | 'star'
  | 'bolt'
  | 'time'
  | 'retry'
  | 'folder'
  | 'externalLink';

const names = {
  home: 'home',
  search: 'search',
  user: 'person',
  settings: 'settings',
  arrow: 'chevron-right',
  plus: 'add',
  check: 'check',
  like: 'thumb-up-off-alt',
  likeFill: 'thumb-up',
  share: 'share',
  close: 'close',
  up: 'arrow-upward',
  back: 'arrow-back',
  download: 'file-download',
  play: 'play-arrow',
  star: 'star',
  bolt: 'bolt',
  time: 'access-time',
  retry: 'refresh',
  folder: 'folder-open',
  externalLink: 'open-in-new',
} as const;

export function LegacyIcon({
  name,
  size = 24,
  color = colors.muted,
}: {
  name: LegacyIconName;
  size?: number;
  color?: string;
}) {
  return <MaterialIcons name={names[name]} size={size} color={color} />;
}
