#!/bin/bash
# Собирает «PDF Мастер.app» и кладёт его в /Applications.
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
APP_NAME="PDF Мастер"
APP="$ROOT/$APP_NAME.app"

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

# Иконка
if [ -f "$ROOT/assets/icon.icns" ]; then
  cp "$ROOT/assets/icon.icns" "$APP/Contents/Resources/icon.icns"
elif [ -f "$ROOT/assets/icon_1024.png" ]; then
  TMP="$(mktemp -d)/icon.iconset"; mkdir -p "$TMP"
  for s in 16 32 64 128 256 512; do
    sips -z $s $s "$ROOT/assets/icon_1024.png" --out "$TMP/icon_${s}x${s}.png" >/dev/null
    d=$((s*2)); sips -z $d $d "$ROOT/assets/icon_1024.png" --out "$TMP/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$TMP" -o "$APP/Contents/Resources/icon.icns"
fi

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>PDF Master</string>
  <key>CFBundleDisplayName</key><string>$APP_NAME</string>
  <key>CFBundleIdentifier</key><string>io.github.pdfmaster</string>
  <key>CFBundleVersion</key><string>1.0</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleExecutable</key><string>launcher</string>
  <key>CFBundleIconFile</key><string>icon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
</dict>
</plist>
PLIST

cat > "$APP/Contents/MacOS/launcher" <<LAUNCHER
#!/bin/bash
cd "$ROOT"
exec "$ROOT/venv/bin/python" desktop.py
LAUNCHER
chmod +x "$APP/Contents/MacOS/launcher"

rm -rf "/Applications/$APP_NAME.app"
cp -R "$APP" /Applications/
rm -rf "$APP"
touch "/Applications/$APP_NAME.app"
echo "Готово: /Applications/$APP_NAME.app"
