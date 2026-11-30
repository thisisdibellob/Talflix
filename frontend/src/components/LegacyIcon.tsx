import React from 'react';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../constants/theme';

export type LegacyIconName =
  | 'home'
  | 'search'
  | 'newWork'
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
  | 'star'
  | 'bolt'
  | 'time';

const names = {
  home: 'home',
  search: 'search',
  newWork: 'new-releases',
  user: 'radio-button-unchecked',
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
  star: 'star',
  bolt: 'bolt',
  time: 'access-time',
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
