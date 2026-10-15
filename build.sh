#!/bin/sh
# Renders the MiMo-V2.6 Archive with dogbed: src/<route>.knap + data/<route>.json
# -> site/<route>.html, one route per line in routes.txt (name<TAB>page title).
# Requires the dogbed binary — DOGBED=<path> overrides it (default: dogbed on
# your PATH). Dumb on purpose.
#
# Each page renders to a uniquely named temporary file next to its destination
# and is renamed over it only once the render has succeeded: a failed rebuild
# never clobbers the last good page.
set -eu
cd "$(dirname "$0")"
: "${DOGBED:=dogbed}"

mkdir -p site
cp assets/style.css site/style.css
cp assets/main.js site/main.js

# The temp file currently being built. Cleaned up on any way out — an
# ordinary failure, an interrupt, or a term signal.
tmp=""
cleanup() {
    if [ -n "$tmp" ]; then rm -f "$tmp"; fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

tab="$(printf '\t')"
while IFS="$tab" read -r route title; do
    case "$route" in '' | '#'*) continue ;; esac
    case "$route" in
        index)      desc="Unofficial reference site for Xiaomi's MiMo-V2.6 open-weight omnimodal model family: company history, model lineage, benchmarks, pricing and the story of the release." ;;
        company)    desc="Xiaomi's company history: from MIUI and the Mi 1 to the SU7 and HyperOS, and the AI strategy that produced the MiMo model family." ;;
        models)     desc="The full history of Xiaomi's MiMo model family: MiMo-7B, MiMo-V2-Flash, MiMo-V2-Pro, MiMo-V2.5 and MiMo-V2.6 — specs, architecture and what changed each generation." ;;
        benchmarks) desc="MiMo-V2.6 benchmark scores, pricing, independent analysis, metric discrepancies, reception and criticism — with every claim attributed to its source." ;;
        *)          desc="MiMo-V2.6 Archive — an unofficial reference site." ;;
    esac
    tmp="site/.$route.html.$$"
    if "$DOGBED" render "src/$route.knap" -d "data/$route.json" \
        --title "$title" --css style.css --lang en \
        --head '<meta name="viewport" content="width=device-width, initial-scale=1.0">' \
        --head '<link rel="preconnect" href="https://fonts.googleapis.com">' \
        --head '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' \
        --head '<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">' \
        --head "<meta name=\"description\" content=\"$desc\">" \
        --head '<script defer src="main.js"></script>' \
        > "$tmp"
    then
        mv -f "$tmp" "site/$route.html"
        tmp=""
        echo "rendered: $route"
    else
        status=$?
        rm -f "$tmp"
        tmp=""
        echo "dogbed: render failed for $route (exit $status), leaving site/$route.html untouched" >&2
        exit "$status"
    fi
done < routes.txt
