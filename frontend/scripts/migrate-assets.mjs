import {
  mkdirSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, resolve } from 'node:path';

const frontendRoot = resolve(import.meta.dirname, '..');
const imageDirectory = resolve(frontendRoot, 'assets/images');

mkdirSync(imageDirectory, { recursive: true });

const images = readdirSync(imageDirectory)
  .filter(file => /\.(?:jpg|jpeg|png)$/i.test(file))
  .filter(file => !file.startsWith('img_'))
  .sort();

const imageLines = images.map(file => {
  const key = basename(file, extname(file));
  return `    case ${JSON.stringify(
    key,
  )}: return require('../../assets/images/${file}');`;
});

const imageSource = `/* This file is generated from frontend/assets/images. */
import type {ImageSourcePropType} from 'react-native';

export function getImageAsset(name: string): ImageSourcePropType | undefined {
  // Metro requires static paths for bundled images.
  switch (name) {
${imageLines.join('\n')}
    default: return undefined;
  }
}
`;

writeFileSync(
  resolve(frontendRoot, 'src/data/images.generated.ts'),
  imageSource,
);

console.log(
  `Indexed ${images.length} local UI images.`,
);
