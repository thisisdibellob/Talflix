import React, { useState } from 'react';
import {
  Image,
  type ImageResizeMode,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

type Props = {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
};

/**
 * 원격 이미지. 주소가 없거나 로딩에 실패하면 아무것도 그리지 않으므로,
 * 호출부가 뒤에 깔아 둔 placeholder가 그대로 보인다.
 */
export function RemoteImage({ uri, style, resizeMode = 'cover' }: Props) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (!uri || failedUri === uri) {
    return null;
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode={resizeMode}
      onError={() => setFailedUri(uri)}
    />
  );
}
