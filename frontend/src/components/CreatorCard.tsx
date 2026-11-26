import React from 'react';
import type { SimpleCreatorInfo } from '../types/content';
import { ThumbnailCard } from './ThumbnailCard';

type Props = {
  creator: SimpleCreatorInfo;
  onPress: (creator: SimpleCreatorInfo) => void;
  width?: number;
};

export function CreatorCard({ creator, onPress, width }: Props) {
  return (
    <ThumbnailCard
      shape="round"
      title={creator.creator}
      thumbnailUrl={creator.thumbnailUrl}
      width={width}
      onPress={() => onPress(creator)}
    />
  );
}
