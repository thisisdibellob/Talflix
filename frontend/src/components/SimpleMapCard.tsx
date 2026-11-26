import React from 'react';
import type { SimpleMapInfo } from '../types/content';
import { ThumbnailCard } from './ThumbnailCard';

type Props = {
  map: SimpleMapInfo;
  onPress: (map: SimpleMapInfo) => void;
  width?: number;
};

export function SimpleMapCard({ map, onPress, width }: Props) {
  return (
    <ThumbnailCard
      shape="wide"
      title={map.title}
      thumbnailUrl={map.thumbnailUrl}
      width={width}
      onPress={() => onPress(map)}
    />
  );
}
