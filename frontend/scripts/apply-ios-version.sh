#!/bin/sh
# Xcode Run Script phase: version.json의 값을 빌드된 앱의 Info.plist에 적용한다.
# pbxproj의 MARKETING_VERSION / CURRENT_PROJECT_VERSION과 무관하게 항상 version.json을 따른다.
set -e

VERSION_FILE="${SRCROOT}/../version.json"
VERSION="$(/usr/bin/plutil -extract version raw -o - "$VERSION_FILE")"
BUILD_NUMBER="$(/usr/bin/plutil -extract ios.buildNumber raw -o - "$VERSION_FILE")"
INFO_PLIST="${TARGET_BUILD_DIR}/${INFOPLIST_PATH}"

echo "Applying version ${VERSION} (${BUILD_NUMBER}) from version.json"
/usr/libexec/PlistBuddy \
  -c "Set :CFBundleShortVersionString ${VERSION}" \
  -c "Set :CFBundleVersion ${BUILD_NUMBER}" \
  "$INFO_PLIST"
