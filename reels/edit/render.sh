#!/bin/bash
cd /home/user/Claude/reels/remotion
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
for id in PP-Recap PP-Lideranca PP-Bastidores; do
  s=$(date +%s)
  npx remotion render src/index.ts $id out/$id.mp4 --browser-executable=$B --concurrency=4 --crf=17 --muted --log=error
  echo "$id exit=$? $(( $(date +%s)-s ))s"
done
