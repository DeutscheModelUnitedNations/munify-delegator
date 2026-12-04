#!/usr/bin/env bash
# Uploads a build's sourcemaps to Bugsink; the release run in ci.yml calls it on the image's
# /app/build.
#
#   bash scripts/uploadSourcemaps.sh <build dir>
#
# Needs sentry-cli v2 on PATH and SENTRY_URL, SENTRY_AUTH_TOKEN and SENTRY_PROJECT (Bugsink 2.2+
# takes the project's slug). DRY_RUN=1 only lists the batches. BATCH_MB (default 24), ATTEMPTS
# (default 3) and RETRY_DELAY (seconds, default 70) tune the upload.
#
# Bugsink matches an event to its sourcemap by debug id alone, so only scripts carrying one
# (`//# debugId=`, injected by `debugIds` in vite.config.ts) are uploaded, each with its `.map`.
# They go in batches of about BATCH_MB: Bugsink assembles every bundle in one background task, and
# the whole server build (~100 MB) as one bundle failed while sentry-cli waited for it (502 from
# the proxy, v2.12.4 to v2.14.0). `--wait` makes sentry-cli report a failed assembly, which it
# otherwise never shows (v2.1.30 to v2.11.9 uploaded and Bugsink kept nothing).
#
# A failed batch is tried again after RETRY_DELAY: the bundle id follows from the content, Bugsink
# keeps the chunks it already has, waits on an assembly still running and assembles a failed one
# again after a minute. After two batches in a row fail every attempt Bugsink is taken to be
# unreachable and the rest is skipped.
#
# Exit status: 0 every batch was taken, 1 some were not, 2 nothing carries a debug id.
set -uo pipefail

build="${1:?usage: bash scripts/uploadSourcemaps.sh <build dir>}"
build="${build%/}"
batch_bytes=$((${BATCH_MB:-24} * 1024 * 1024))
attempts="${ATTEMPTS:-3}"
retry_delay="${RETRY_DELAY:-70}"

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

batches=0
size=0
scripts=0
unmapped=0
start_batch() {
	batches=$((batches + 1))
	size=0
	mkdir -p "$stage/$batches"
}

while IFS= read -r -d '' script; do
	map="$script.map"
	if [ ! -f "$map" ]; then
		unmapped=$((unmapped + 1))
		continue
	fi
	bytes=$(($(stat -c %s "$script") + $(stat -c %s "$map")))
	if [ "$batches" -eq 0 ] || { [ "$size" -gt 0 ] && [ $((size + bytes)) -gt "$batch_bytes" ]; }; then
		start_batch
	fi
	rel="${script#"$build"/}"
	dir="$stage/$batches/$(dirname "$rel")"
	mkdir -p "$dir"
	cp "$script" "$map" "$dir/"
	size=$((size + bytes))
	scripts=$((scripts + 1))
done < <(grep -rlZ --include='*.js' --include='*.mjs' --include='*.cjs' '//# debugId=' "$build" | sort -z)

if [ "$scripts" -eq 0 ]; then
	echo "No script in $build carries a debug id" >&2
	exit 2
fi
echo "$scripts scripts with debug ids in $batches batches ($unmapped without a .map beside them left out)"

failed=()
failed_in_row=0
for n in $(seq 1 "$batches"); do
	dir="$stage/$n"
	echo "::group::Sourcemap batch $n/$batches: $(find "$dir" -name '*.map' | wc -l) scripts, $(du -sh "$dir" | cut -f1)"
	if [ "${DRY_RUN:-0}" = "1" ]; then
		(cd "$dir" && find . -type f | sort)
		echo "::endgroup::"
		continue
	fi
	taken=0
	for attempt in $(seq 1 "$attempts"); do
		if sentry-cli --url "$SENTRY_URL" sourcemaps \
			--org bugsinkhasnoorgs \
			--project "$SENTRY_PROJECT" \
			upload --wait "$dir"; then
			taken=1
			break
		fi
		if [ "$attempt" -lt "$attempts" ]; then
			echo "Attempt $attempt of batch $n failed, trying again in ${retry_delay}s"
			sleep "$retry_delay"
		fi
	done
	echo "::endgroup::"
	if [ "$taken" -eq 1 ]; then
		failed_in_row=0
		continue
	fi
	failed+=("$n")
	failed_in_row=$((failed_in_row + 1))
	if [ "$failed_in_row" -ge 2 ] && [ "$n" -lt "$batches" ]; then
		echo "Two batches in a row failed every attempt: skipping batches $((n + 1)) to $batches"
		for skipped in $(seq $((n + 1)) "$batches"); do failed+=("$skipped"); done
		break
	fi
done

if [ "${#failed[@]}" -gt 0 ]; then
	echo "Bugsink did not take sourcemap batches ${failed[*]} of $batches (see the sentry-cli output above)" >&2
	exit 1
fi
[ "${DRY_RUN:-0}" = "1" ] || echo "Bugsink took and assembled all $batches sourcemap batches"
