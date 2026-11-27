#!/bin/zsh
# Rebuild styled HTML previews (with KaTeX math) from the markdown
# transcriptions in ../markdowns.
#
# Usage (from anywhere):
#   scripts/build_preview.sh                                  # rebuild every markdowns/*_Transcription.md
#   scripts/build_preview.sh input.md [output.html] [title]   # rebuild one file
#
# Naming: Foo_Bar_Transcription.md -> Foo_Bar_Preview.html beside it, titled
# "Foo Bar". Paths given as arguments are relative to where you run the script.
# Set OPEN=0 to skip opening the results in the browser.
set -euo pipefail

MARKDOWNS="${0:A:h}/../markdowns"
MARKDOWNS="${MARKDOWNS:A}"

STYLE="$(mktemp "${TMPDIR:-/tmp}/preview-style.XXXXXX")"
trap 'rm -f "$STYLE"' EXIT

cat > "$STYLE" <<'EOF'
<style>
body{max-width:52rem;margin:2rem auto;padding:0 16px;font:16px/1.6 -apple-system,Georgia,serif;color:#222;background:#fff}
table{border-collapse:collapse;margin:1rem 0;display:block;overflow-x:auto}
th,td{border:1px solid #ccc;padding:.35rem .6rem;vertical-align:top}
th{background:#f3f3f3}
h1,h2,h3{line-height:1.25}
code,pre{background:#f6f6f6}
header#title-block-header{display:none}
@media (prefers-color-scheme:dark){body{background:#1b1b1b;color:#ddd}th{background:#2a2a2a}th,td{border-color:#444}code,pre{background:#2a2a2a}}
</style>
EOF

built=()

build() {
  local in="${1:A}"
  local base="${in:t:r}"
  base="${base%_Transcription}"
  local out="${2:-${in:h}/${base}_Preview.html}"
  out="${out:A}"
  local title="${3:-${base//_/ }}"

  pandoc "$in" -s --math-method=katex \
    --metadata pagetitle="$title" \
    -H "$STYLE" -o "$out"
  echo "Wrote $out"
  built+=("$out")
}

if (( $# > 0 )); then
  build "$@"
else
  files=( "$MARKDOWNS"/*_Transcription.md(N) )
  if (( ${#files} == 0 )); then
    echo "No *_Transcription.md files found in $MARKDOWNS" >&2
    exit 1
  fi
  for f in "${files[@]}"; do build "$f"; done
fi

if [[ "${OPEN:-1}" == 1 ]]; then open "${built[@]}"; fi
