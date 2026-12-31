#!/usr/bin/env bash
set -euo pipefail
export TZ=Europe/Berlin
node tests/run.cjs
mkdir -p dist/app/demo
sed -e 's|href="../"|href="./app/"|' -e 's|\.\./icon\.png|./app/icon.png|g' landing.html > dist/index.html
cp index.html Fitness.html fitness.webmanifest icon.png sw.js LICENSE NOTICE dist/app/
cp demo/index.html demo/Squatward-demo.json dist/app/demo/
node build-squatward.cjs
printf '%s\n' '/ /index.html 200' '/landing / 301' '/landing.html / 301' '/landing/ / 301' '/squatward /squatward/ 301' '/Squatward /squatward/ 301' '/SquatWard /squatward/ 301' '/squatward/ /squatward/index.html 200' '/app /app/ 301' '/app/ /app/index.html 200' '/app/demo /app/demo/ 301' '/app/demo/ /app/demo/index.html 200' '/demo /app/demo/ 301' '/demo/ /app/demo/ 301' > dist/_redirects
