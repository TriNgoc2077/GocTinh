#!/usr/bin/env bash
# Render favicon PNG/ICO and the Open Graph image from SVG sources.
# Needs: Node, rsvg-convert (librsvg), ImageMagick. Font comes from @fontsource/be-vietnam-pro.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/fonts"
# librsvg cannot read WOFF, so decode to TTF first. Weight 500 registers as family "Be Vietnam Pro Medium".
for f in node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-{latin,vietnamese}-{500,700}-normal.woff; do
  node scripts/woff-to-ttf.mjs "$f" "$tmp/fonts/$(basename "${f%.woff}").ttf"
done
cat > "$tmp/fonts.conf" <<CONF
<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>$tmp/fonts</dir><cachedir>$tmp/cache</cachedir></fontconfig>
CONF
export FONTCONFIG_FILE="$tmp/fonts.conf"

rsvg-convert -w 1200 -h 630 design/og-image.svg -o "$tmp/og.png"
magick "$tmp/og.png" -strip -quality 92 public/og-image.png

rsvg-convert -w 180 -h 180 -b '#f2f5f1' public/favicon.svg -o public/apple-touch-icon.png
rsvg-convert -w 192 -h 192 public/favicon.svg -o public/icon-192.png
rsvg-convert -w 512 -h 512 public/favicon.svg -o public/icon-512.png
for s in 16 32 48; do rsvg-convert -w $s -h $s public/favicon.svg -o "$tmp/f$s.png"; done
magick "$tmp/f16.png" "$tmp/f32.png" "$tmp/f48.png" public/favicon.ico
echo "Done."
