#!/bin/bash
# Runs every check of the web page side by side, in about half a minute.
#
#   ./run.sh            says what passed, and shows anything that didn't
#   SHOTS=1 ./run.sh    also saves screenshots in shots/
#
# Needs Node with Playwright and its Chromium. The WebKit check, which stands in for iPhones, also
# needs two Ubuntu packages:
#   sudo apt-get install webkit2gtk-driver xvfb
cd "$(dirname "$0")" || exit 1
logs=$(mktemp -d)
trap 'rm -r "$logs"' EXIT
declare -A pid
tests="rules computer two-phones layout webkit"
for t in $tests; do node "$t.cjs" > "$logs/$t" 2>&1 & pid[$t]=$!; done
failed=0
for t in $tests; do
    if wait "${pid[$t]}"; then
        echo "$t: $(grep -c '^ok' "$logs/$t") checks passed"
    else
        failed=1
        echo "$t: FAILED"
        grep -v '^ok' "$logs/$t"
    fi
done
exit $failed
