import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, resolve } from 'node:path';

const frontendRoot = resolve(import.meta.dirname, '..');
const repositoryRoot = resolve(frontendRoot, '..');
const kotlinPath = resolve(
  repositoryRoot,
  'talflix/src/main/java/com/example/talflix/Data.kt',
);
const imageDirectory = resolve(frontendRoot, 'assets/images');
const legacyImageDirectory = resolve(
  repositoryRoot,
  'talflix/src/main/res/drawable',
);

mkdirSync(imageDirectory, { recursive: true });
mkdirSync(resolve(frontendRoot, 'assets/animations'), { recursive: true });
for (const file of readdirSync(legacyImageDirectory).filter(name =>
  /\.(?:jpg|jpeg|png)$/i.test(name),
)) {
  copyFileSync(
    resolve(legacyImageDirectory, file),
    resolve(imageDirectory, file),
  );
}
copyFileSync(
  resolve(repositoryRoot, 'talflix/src/main/assets/logo.json'),
  resolve(frontendRoot, 'assets/animations/logo.json'),
);

const stringPattern = /"((?:\\.|[^"\\])*)"/g;
const rows = readFileSync(kotlinPath, 'utf8')
  .split(/\r?\n/)
  .filter(line => !line.trimStart().startsWith('//'))
  .filter(line => line.includes('arrayOf('))
  .map(line =>
    [...line.matchAll(stringPattern)].map(match => JSON.parse(`"${match[1]}"`)),
  )
  .filter(values => values.length === 12 && values[0] !== '0');

const contents = rows.map(values => ({
  code: values[0],
  quality: Number(values[1]),
  difficulty: Number(values[2]),
  playTime: Number(values[3]),
  title: values[4],
  releaseDate: values[5],
  players: Number(values[6]),
  origin: Number(values[7]),
  creator: values[8],
  genres: values[9],
  sourceUrl: values[10],
  downloadUrl: values[11],
}));

const contentSource = `/* This file is generated from the legacy Android Data.kt. */
import type {Content} from '../types/content';

export const contents: Content[] = ${JSON.stringify(contents, null, 2)};

export const contentByCode = new Map(contents.map(content => [content.code, content]));
`;

const images = readdirSync(imageDirectory)
  .filter(file => /\.(?:jpg|jpeg|png)$/i.test(file))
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
  // Keep Metro's static require calls, but evaluate only the image requested by
  // the visible card. Building a 3,700-entry object blocked the first frame.
  switch (name) {
${imageLines.join('\n')}
    default: return undefined;
  }
}

export function getContentImages(code: string): ImageSourcePropType[] {
  return Array.from({length: 6}, (_, index) => getImageAsset(\`img_\${code}\${index + 1}\`))
    .filter((image): image is ImageSourcePropType => image !== undefined);
}
`;

writeFileSync(
  resolve(frontendRoot, 'src/data/contents.generated.ts'),
  contentSource,
);
writeFileSync(
  resolve(frontendRoot, 'src/data/images.generated.ts'),
  imageSource,
);

console.log(
  `Migrated ${contents.length} content records and indexed ${images.length} images.`,
);
