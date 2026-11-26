import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// 실제 앱 번들(Android, iOS)에 들어가는 npm 패키지의 라이선스 고지를 모은다.
// 빌드 도구(metro, babel 등)는 번들에 포함되지 않으므로 제외된다.
const frontendRoot = resolve(import.meta.dirname, '..');
const outputFile = resolve(frontendRoot, 'src/data/licenses.generated.ts');
const LICENSE_FILE = /^(?:licen[cs]e|copying)(?:[.-].*)?$/i;
const NOTICE_FILE = /^notice(?:[.-].*)?$/i;
const COPYRIGHT_LINE = /^\s*(?:copyright\b(?!\s+holders?\b)|\(c\)|©)/i;
const TITLE_LINE = /^\s*(?:the\s+)?[\w.-]+\s+license(?:\s*\([\w.-]+\))?\s*$/i;

/** 두 플랫폼으로 프로덕션 번들을 만들고 소스맵에 나온 패키지 폴더를 모은다. */
function bundledPackageDirs() {
  const workDir = mkdtempSync(join(tmpdir(), 'talflix-licenses-'));
  const dirs = new Set();
  try {
    for (const platform of ['android', 'ios']) {
      const sourcemap = join(workDir, `${platform}.map`);
      execFileSync(
        'npx',
        [
          'react-native',
          'bundle',
          '--platform',
          platform,
          '--dev',
          'false',
          '--entry-file',
          'index.js',
          '--bundle-output',
          join(workDir, `${platform}.js`),
          '--sourcemap-output',
          sourcemap,
          '--assets-dest',
          join(workDir, `assets-${platform}`),
        ],
        { cwd: frontendRoot, stdio: 'ignore' },
      );
      for (const source of JSON.parse(readFileSync(sourcemap, 'utf8'))
        .sources) {
        const index = source.lastIndexOf('node_modules/');
        if (index < 0) continue;
        const parts = source.slice(index + 'node_modules/'.length).split('/');
        const name = parts[0].startsWith('@')
          ? `${parts[0]}/${parts[1]}`
          : parts[0];
        dirs.add(source.slice(0, index) + 'node_modules/' + name);
      }
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
  return [...dirs];
}

function licenseName(pkg) {
  const { license, licenses } = pkg;
  if (typeof license === 'string') return license;
  if (license?.type) return license.type;
  if (Array.isArray(licenses))
    return licenses.map(item => item.type ?? item).join(' OR ');
  return 'UNKNOWN';
}

function readFiles(dir, pattern) {
  return readdirSync(dir)
    .filter(file => pattern.test(file))
    .sort()
    .map(file => readFileSync(join(dir, file), 'utf8').trim())
    .filter(Boolean)
    .join('\n\n');
}

/** 패키지마다 다른 저작권 줄과, 여러 패키지가 공유하는 본문을 나눈다. */
function splitLicense(text) {
  const copyrights = [];
  const body = [];
  for (const line of text.split(/\r?\n/)) {
    if (COPYRIGHT_LINE.test(line)) {
      if (!copyrights.includes(line.trim())) copyrights.push(line.trim());
    } else body.push(line);
  }
  while (body.length > 0 && (!body[0].trim() || TITLE_LINE.test(body[0])))
    body.shift();
  return { copyrights, body: body.join('\n').trim() };
}

const normalize = text => text.replace(/\s+/g, ' ').trim().toLowerCase();

function repositoryUrl(pkg) {
  const repo =
    typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  const url = pkg.homepage ?? repo;
  if (!url) return undefined;
  return url
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/^github:/, 'https://github.com/')
    .replace(/\.git$/, '');
}

const packages = new Map();
for (const dir of bundledPackageDirs()) {
  const manifest = join(dir, 'package.json');
  if (!existsSync(manifest)) continue;
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  const key = `${pkg.name}@${pkg.version}`;
  if (packages.has(key)) continue;
  const { copyrights, body } = splitLicense(readFiles(dir, LICENSE_FILE));
  const notice = readFiles(dir, NOTICE_FILE);
  packages.set(key, {
    name: pkg.name,
    version: pkg.version,
    license: licenseName(pkg),
    url: repositoryUrl(pkg),
    copyrights,
    ...(notice ? { notice } : {}),
    body,
  });
}

// 본문이 같은 패키지끼리 묶는다.
const groups = new Map();
for (const { body, license, ...item } of packages.values()) {
  if (!body) continue;
  const key = normalize(body);
  if (!groups.has(key)) groups.set(key, { license, text: body, packages: [] });
  groups.get(key).packages.push(item);
}

// 라이선스 파일이 없는 패키지는 같은 라이선스의 표준 본문(두 패키지 이상이 같은
// 문구를 쓰는 본문)에 붙인다. 없으면 본문 대신 SPDX 원문 링크를 보여 준다.
const standardText = license =>
  [...groups.values()]
    .filter(group => group.license === license && group.packages.length > 1)
    .sort((a, b) => b.packages.length - a.packages.length)[0];
for (const { body, license, ...item } of packages.values()) {
  if (body) continue;
  const standard = standardText(license);
  if (standard) {
    standard.packages.push(item);
    continue;
  }
  const key = `missing:${license}`;
  if (!groups.has(key))
    groups.set(key, {
      license,
      text: '',
      textUrl: `https://spdx.org/licenses/${license}.html`,
      packages: [],
    });
  groups.get(key).packages.push(item);
}

const licenseGroups = [...groups.values()]
  .map(group => ({
    ...group,
    packages: group.packages.sort((a, b) => a.name.localeCompare(b.name)),
  }))
  .sort(
    (a, b) =>
      b.packages.length - a.packages.length ||
      a.license.localeCompare(b.license),
  );

writeFileSync(
  outputFile,
  `/* This file is generated by scripts/generate-licenses.mjs. Do not edit. */
export type OpenSourcePackage = {
  name: string;
  version: string;
  url?: string;
  /** 패키지 라이선스 파일에 적힌 저작권 줄. */
  copyrights: string[];
  /** Apache-2.0 등의 NOTICE 파일 내용. */
  notice?: string;
};

/** 같은 라이선스 본문을 쓰는 패키지 묶음. */
export type OpenSourceLicenseGroup = {
  license: string;
  /** 비어 있으면 textUrl에서 원문을 확인한다. */
  text: string;
  textUrl?: string;
  packages: OpenSourcePackage[];
};

export const openSourceLicenseGroups: OpenSourceLicenseGroup[] = ${JSON.stringify(
    licenseGroups,
    null,
    2,
  )};
`,
);

console.log(
  `${packages.size}개 패키지를 ${licenseGroups.length}개 라이선스로 묶어 ${outputFile}에 기록했습니다.`,
);
