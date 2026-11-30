#!/usr/bin/env bash
# Lists the release tags the migration-upgrade CI job upgrades from, as a JSON matrix for
# scripts/migrationUpgrade.sh: the previous release (blocking), then the newest tag of each of the
# next older migration states (advisory). Tags whose drizzle/ equals that of a tag already listed
# are skipped: their schema is covered, only their seed differs.
#
#   bash scripts/migrationBases.sh [count]
#
# count (default 5) is the number of tags listed, the previous release included. Prints e.g.
#   [{"tag":"v2.11.2","blocking":true},{"tag":"v2.9.0","blocking":false},…]
# Tags pointing at HEAD are not bases (on a release tag, the previous release is the one before).
set -euo pipefail

count="${1:-5}"

root="$(git rev-parse --show-toplevel)"
cd "$root"

head_tags="$(git tag --points-at HEAD)"
mapfile -t tags < <(git tag --merged HEAD --list 'v*' --sort=-v:refname | grep -vxF -- "${head_tags:-}" || true)
if [ "${#tags[@]}" -eq 0 ]; then
	echo "No earlier release tag found; fetch the tags (fetch-depth: 0)." >&2
	exit 1
fi

declare -A seen=()
picked=()
for tag in "${tags[@]}"; do
	# a tag without drizzle/ predates the migrations: nothing older can be a base either
	schema="$(git rev-parse --verify --quiet "$tag^{commit}:drizzle" || true)"
	[ -n "$schema" ] || break
	if [ "${#picked[@]}" -gt 0 ] && [ -n "${seen[$schema]:-}" ]; then
		continue
	fi
	seen[$schema]=1
	picked+=("$tag")
	[ "${#picked[@]}" -lt "$count" ] || break
done

printf '%s\n' "${picked[@]}" | jq -cR --slurp 'split("\n") | map(select(. != "")) | to_entries | map({ tag: .value, blocking: (.key == 0) })'
