#!/usr/bin/env bash
# Uploads a build's sourcemaps to Bugsink; the release run in ci.yml calls it on the image's
# /app/build.
#
#   bash scripts/uploadSourcemaps.sh <build dir>
#
# Needs sentry-cli v2 on PATH and SENTRY_URL, SENTRY_AUTH_TOKEN and SENTRY_PROJECT (Bugsink 2.2+
# takes the project's slug). DRY_RUN=1 only lists the batches. BATCH_MB (default 12), WAIT_FOR
# (seconds sentry-cli waits for an assembly, default 60) and RETRY_DELAY (seconds, default 30) tune
# the upload. SENTRY_CLI overrides the sentry-cli command (tests).
#
# Bugsink matches an event to its sourcemap by debug id alone, so only scripts carrying one
# (`//# debugId=`, injected by `debugIds` in vite.config.ts) are uploaded, each with its `.map`.
# They go in batches of about BATCH_MB: Bugsink assembles every bundle in one background task,
# holding the whole bundle in memory and its files in one write transaction, and the whole server
# build (~100 MB) as one bundle failed while sentry-cli waited for it (502 from the proxy, v2.12.4
# to v2.14.0); 24 MB batches still did now and then (v2.15.12). `--wait-for` makes sentry-cli
# report a failed assembly, which it otherwise never shows (v2.1.30 to v2.11.9 uploaded and Bugsink
# kept nothing). Assemblies take 1-3 s; WAIT_FOR only bounds a stuck one.
#
# A failed batch is not sent again as it was: the bundle id follows from the content, and when
# Bugsink's worker dies mid-assembly (the 502) the bundle stays "assembling" until Bugsink's vacuum
# drops it a day later, so every retry waits out WAIT_FOR for nothing (v2.15.12). After RETRY_DELAY
# it is sent again as two halves, new bundles that Bugsink assembles afresh. After two batches in a
# row fail, halves included, Bugsink is taken to be unreachable and the rest is skipped.
#
# Exit status: 0 every batch was taken, 1 some were not, 2 nothing carries a debug id.
set -uo pipefail

build="${1:?usage: bash scripts/uploadSourcemaps.sh <build dir>}"
build="${build%/}"
batch_bytes=$((${BATCH_MB:-12} * 1024 * 1024))
wait_for="${WAIT_FOR:-60}"
retry_delay="${RETRY_DELAY:-30}"
sentry_cli="${SENTRY_CLI:-sentry-cli}"

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/lists"

# Each batch is a list of script paths relative to the build, one per line.
batches=0
size=0
scripts=0
unmapped=0
while IFS= read -r -d '' script; do
	map="$script.map"
	if [ ! -f "$map" ]; then
		unmapped=$((unmapped + 1))
		continue
	fi
	bytes=$(($(stat -c %s "$script") + $(stat -c %s "$map")))
	if [ "$batches" -eq 0 ] || { [ "$size" -gt 0 ] && [ $((size + bytes)) -gt "$batch_bytes" ]; }; then
		batches=$((batches + 1))
		size=0
	fi
	printf '%s\n' "${script#"$build"/}" >>"$stage/lists/$batches"
	size=$((size + bytes))
	scripts=$((scripts + 1))
done < <(grep -rlZ --include='*.js' --include='*.mjs' --include='*.cjs' '//# debugId=' "$build" | sort -z)

if [ "$scripts" -eq 0 ]; then
	echo "No script in $build carries a debug id" >&2
	exit 2
fi
echo "$scripts scripts with debug ids in $batches batches ($unmapped without a .map beside them left out)"

# Copies the scripts of a list, with their maps, into a fresh directory and prints its path.
stage_list() {
	local dir
	dir="$(mktemp -d -p "$stage")"
	while IFS= read -r rel; do
		mkdir -p "$dir/$(dirname "$rel")"
		cp "$build/$rel" "$build/$rel.map" "$dir/$(dirname "$rel")/"
	done <"$1"
	printf '%s' "$dir"
}

# Uploads the scripts of a list as one bundle; 0 once Bugsink assembled it.
upload_list() {
	local dir status
	dir="$(stage_list "$1")"
	"$sentry_cli" --url "$SENTRY_URL" sourcemaps \
		--org bugsinkhasnoorgs \
		--project "$SENTRY_PROJECT" \
		upload --wait-for "$wait_for" "$dir"
	status=$?
	rm -rf "$dir"
	return "$status"
}

# Uploads a batch; a failed one once more as two halves (new bundle ids, see the header).
upload_batch() {
	local list="$1" n="$2" count half
	upload_list "$list" && return 0
	count=$(wc -l <"$list")
	if [ "$count" -lt 2 ]; then
		echo "Batch $n failed"
		return 1
	fi
	half=$(((count + 1) / 2))
	echo "Batch $n failed, sending it again as two halves in ${retry_delay}s"
	sleep "$retry_delay"
	head -n "$half" "$list" >"$list.a"
	tail -n +"$((half + 1))" "$list" >"$list.b"
	local taken=0
	echo "Batch $n, first half: $half scripts"
	upload_list "$list.a" && taken=$((taken + 1))
	echo "Batch $n, second half: $((count - half)) scripts"
	upload_list "$list.b" && taken=$((taken + 1))
	[ "$taken" -eq 2 ]
}

failed=()
failed_in_row=0
for n in $(seq 1 "$batches"); do
	list="$stage/lists/$n"
	echo "::group::Sourcemap batch $n/$batches: $(wc -l <"$list") scripts"
	if [ "${DRY_RUN:-0}" = "1" ]; then
		cat "$list"
		echo "::endgroup::"
		continue
	fi
	upload_batch "$list" "$n"
	taken=$?
	echo "::endgroup::"
	if [ "$taken" -eq 0 ]; then
		failed_in_row=0
		continue
	fi
	failed+=("$n")
	failed_in_row=$((failed_in_row + 1))
	if [ "$failed_in_row" -ge 2 ] && [ "$n" -lt "$batches" ]; then
		echo "Two batches in a row failed: skipping batches $((n + 1)) to $batches"
		for skipped in $(seq $((n + 1)) "$batches"); do failed+=("$skipped"); done
		break
	fi
done

if [ "${#failed[@]}" -gt 0 ]; then
	echo "Bugsink did not take sourcemap batches ${failed[*]} of $batches (see the sentry-cli output above)" >&2
	exit 1
fi
[ "${DRY_RUN:-0}" = "1" ] || echo "Bugsink took and assembled all $batches sourcemap batches"
