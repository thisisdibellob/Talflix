#!/bin/zsh
set -euo pipefail

echo "==> Installing Node.js"
brew install node@22
NODE_BIN="$(brew --prefix node@22)/bin"
export PATH="$NODE_BIN:$PATH"
echo "node: $(node -v)"
echo "npm: $(npm -v)"

REPO_ROOT="$CI_PRIMARY_REPOSITORY_PATH"
cd "$REPO_ROOT/frontend"

echo "==> Installing JS dependencies"
npm ci

echo "==> Syncing app version from version.json"
npm run version:sync

echo "==> Installing CocoaPods via Bundler"
bundle install

echo "==> Running pod install"
cd ios
bundle exec pod install
