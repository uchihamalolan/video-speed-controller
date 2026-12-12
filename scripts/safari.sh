#!/bin/bash
set -eu

cd "$(dirname "$0")/.."
packager=safari-web-extension-packager
if ! xcrun --find "$packager" >/dev/null 2>&1; then
  packager=safari-web-extension-converter
  if ! xcrun --find "$packager" >/dev/null 2>&1; then
    echo "Xcode packager unavailable. Preparing a temporary Safari extension."
    node scripts/package-release.js
    echo "In Safari > Settings > Developer > Add Temporary Extension, select $PWD/dist or the ZIP in release/."
    exit 0
  fi
fi

# Reference dist/ so subsequent npm builds update the Xcode resources.
# Keep the existing project (including signing settings) on repeat runs.
project="$PWD/safari/Video Speed Controller/Video Speed Controller.xcodeproj"
if [ -d "$project" ]; then
  open "$project"
  exit 0
fi

xcrun "$packager" "$PWD/dist" \
  --project-location "$PWD/safari" \
  --app-name "Video Speed Controller" \
  --bundle-identifier "com.uchihamalolan.VideoSpeedController" \
  --macos-only --swift --no-prompt
