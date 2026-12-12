#!/bin/bash
set -eu

cd "$(dirname "$0")/.."
if ! command -v xcrun >/dev/null; then
  echo "Generating the Safari app requires macOS and Xcode." >&2
  exit 1
fi

# Reference dist/ so subsequent npm builds update the Xcode resources.
# Keep the existing project (including signing settings) on repeat runs.
project="$PWD/safari/Video Speed Controller/Video Speed Controller.xcodeproj"
if [ -d "$project" ]; then
  open "$project"
  exit 0
fi

packager=safari-web-extension-packager
if ! xcrun --find "$packager" >/dev/null 2>&1; then
  packager=safari-web-extension-converter
fi

xcrun "$packager" "$PWD/dist" \
  --project-location "$PWD/safari" \
  --app-name "Video Speed Controller" \
  --bundle-identifier "com.uchihamalolan.VideoSpeedController" \
  --macos-only --swift --no-prompt
