#!/bin/bash
set -euo pipefail
test "$(uname -m)" = arm64
tools="$PWD/src-tauri/distrib"
if [[ "$1" == prepare ]]; then
  swiftc -parse-as-library -O -target arm64-apple-macosx15.0 Capture.swift -o "$tools/Capture"
  cp "$(command -v node)" "$tools/node"
  tmp="$(mktemp -d)"
  npm install --prefix "$tmp" --ignore-scripts --no-save @ffmpeg-installer/darwin-arm64 @ffprobe-installer/darwin-arm64
  for name in ffmpeg ffprobe; do
    cp "$tmp/node_modules/@$name-installer/darwin-arm64/$name" "$tools/$name"
  done
  (
    cd "$tools"
    base=https://github.com/yt-dlp/yt-dlp/releases/latest/download
    curl -fsSL --retry 3 "$base/yt-dlp_macos" -o yt-dlp_macos
    curl -fsSL --retry 3 "$base/SHA2-256SUMS" | grep ' yt-dlp_macos$' | shasum -a 256 -c -
    mv yt-dlp_macos yt-dlp
    chmod +x node Capture yt-dlp ffmpeg ffprobe
    ./yt-dlp --version
    ./ffmpeg -version
    ./ffprobe -version
    ./node -v
  )
elif [[ "$1" == package ]]; then
  mkdir image
  ditto src-tauri/target/release/bundle/macos/*.app "image/Maré Baixa.app"
  app="image/Maré Baixa.app"
  bin="$app/Contents/Resources/distrib"
  chmod +x "$bin"/{node,ffmpeg,ffprobe,yt-dlp,Capture}
  codesign --force --sign - "$app"
  codesign --verify --deep --strict "$app"
  "$bin/yt-dlp" --version
  "$bin/node" --version
  "$bin/ffmpeg" -v error -f lavfi -i color=size=320x240:duration=1 -c:v libx264 test.mp4
  "$bin/ffprobe" -v error -show_streams test.mp4
  ln -s /Applications image/Applications
  dmg=Mare-Baixa-Sunset-Edition-arm64.dmg
  hdiutil create -volname 'Maré Baixa' -srcfolder image -format UDZO "$dmg"
  hdiutil verify "$dmg"
  shasum -a 256 "$dmg" > "$dmg.sha256"
else
  exit 2
fi
