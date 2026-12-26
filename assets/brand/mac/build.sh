#!/bin/zsh
# Builds the three Agency screen savers on a Mac (needs the Xcode Command Line Tools). Run: zsh build.sh   -> ./build/*.saver
set -e
cd "${0:A:h}"; rm -rf build; mkdir build
make1() {
  local n=$1 app="build/ARC $1.saver/Contents"
  mkdir -p "$app/MacOS" "$app/Resources"
  sed "s/CLASSNAME/ARC$1Saver/g" saver.swift > "build/$n.swift"
  swiftc -O -emit-library -Xlinker -bundle -module-name "ARC$n" -target arm64-apple-macosx14.0 -framework ScreenSaver -framework QuartzCore "build/$n.swift" -o "$app/MacOS/ARC$n"
  cp "$n-bg.jpg" "$app/Resources/bg.jpg"; cp "$n-base.png" "$app/Resources/base.png"; cp "$n-shine.png" "$app/Resources/shine.png"
  sips -z 116 180 "ARC-Mac-$2-$n.png" --out "$app/Resources/thumbnail@2x.png" >/dev/null; sips -z 58 90 "ARC-Mac-$2-$n.png" --out "$app/Resources/thumbnail.png" >/dev/null
  cat > "$app/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>ARC $n</string><key>CFBundleDisplayName</key><string>ARC $n</string><key>CFBundleIdentifier</key><string>com.agencyroofing.saver.$n</string><key>CFBundleExecutable</key><string>ARC$n</string><key>CFBundlePackageType</key><string>BNDL</string><key>CFBundleShortVersionString</key><string>1.0</string><key>CFBundleVersion</key><string>1</string><key>NSPrincipalClass</key><string>ARC${n}Saver</string></dict></plist>
P
  codesign --force --sign - "build/ARC $n.saver"; rm "build/$n.swift"
}
make1 Signature 1 & make1 Sandias 2 & make1 Monogram 3 & wait
ls -d build/*.saver
