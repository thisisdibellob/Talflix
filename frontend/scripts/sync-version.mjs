import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// version.json의 값을 iOS MARKETING_VERSION / CURRENT_PROJECT_VERSION에 반영한다.
// Android는 build.gradle이 version.json을 직접 읽는다.
const frontendRoot = resolve(import.meta.dirname, '..');
const { version, ios } = JSON.parse(
  readFileSync(resolve(frontendRoot, 'version.json'), 'utf8'),
);

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`version.json의 version 형식이 올바르지 않습니다: ${version}`);
}
if (!Number.isInteger(ios?.buildNumber) || ios.buildNumber < 1) {
  throw new Error(
    `version.json의 ios.buildNumber는 1 이상의 정수여야 합니다: ${ios?.buildNumber}`,
  );
}

const pbxprojPath = resolve(frontendRoot, 'ios/Talflix.xcodeproj/project.pbxproj');
const pbxproj = readFileSync(pbxprojPath, 'utf8');
const updated = pbxproj
  .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
  .replace(
    /CURRENT_PROJECT_VERSION = [^;]+;/g,
    `CURRENT_PROJECT_VERSION = ${ios.buildNumber};`,
  );

if (updated !== pbxproj) {
  writeFileSync(pbxprojPath, updated);
  console.log(`iOS -> ${version} (${ios.buildNumber})`);
} else {
  console.log(`iOS already ${version} (${ios.buildNumber})`);
}
