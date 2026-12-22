#!/usr/bin/env bash
# Build one video end to end: narration -> sound bed -> render -> loudness -> checks.
# Usage: scripts/make.sh <slug>        Output: renders/<slug>.mp4
# A script with "format": "long" is checked as a 16:9 weekly video (PLAYBOOK section 6).
set -euo pipefail
cd "$(dirname "$0")/.."
SLUG="$1"; mkdir -p out renders
CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || true)}"
python3 scripts/voice.py "$SLUG" | tail -1
python3 scripts/bed.py "$SLUG"
# PLAYBOOK 2g: the spoken question must be over by 2.2 s. Stops before the slow render, so the hook can be cut.
python3 - "$SLUG" <<'PY'
import json, sys
s = json.load(open(f"videos/{sys.argv[1]}/script.json"))
old = any(e["slug"] == sys.argv[1] for e in json.load(open("videos/_log.json"))["videos"])  # already made before 2g
if s.get("format", "short") == "short" and not old:
    end = json.load(open(f"videos/{sys.argv[1]}/timeline.json"))["lines"][0]["end"]
    print(f"hook ends at {end:.2f} s")
    if end > 2.2: sys.exit("FAIL hook is longer than 2.2 s: cut words (PLAYBOOK 2g)")
PY
npx tsc --noEmit
npx remotion render "$SLUG" "out/$SLUG.raw.mp4" --log=error --crf=20 --concurrency=${CONCURRENCY:-2} ${CHROME:+--browser-executable="$CHROME"}
ffmpeg -v error -y -i "out/$SLUG.raw.mp4" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "renders/$SLUG.mp4"
python3 scripts/motion.py "renders/$SLUG.mp4" || true
FORMAT=$(python3 -c "import json,sys; print(json.load(open('videos/'+sys.argv[1]+'/script.json')).get('format','short'))" "$SLUG")
python3 scripts/check.py "renders/$SLUG.mp4" "$FORMAT"
