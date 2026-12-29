#!/usr/bin/env bash
# Runs a command against a temporary PostgreSQL server, then stops the server and deletes it.
# The command finds its empty database in DATABASE_URL_TEST; the tests apply the migrations.
#
#   scripts/with-test-db.sh npm run test:e2e -- --project=phone
#   scripts/with-test-db.sh npm test -w @pathly/api
set -euo pipefail

readonly HOST=127.0.0.1
readonly DB_USER=pathly
readonly DB_NAME=pathly_temporary_test # The tests refuse a name without the word "test".
readonly START_TIMEOUT_SECONDS=30

if [[ $# -eq 0 ]]; then
  echo "Usage: scripts/with-test-db.sh <command> [arguments]" >&2
  exit 2
fi
for program in initdb pg_ctl createdb node; do
  if ! command -v "$program" >/dev/null; then
    echo "$program is not on the PATH. This script needs PostgreSQL's server programs and Node." >&2
    exit 1
  fi
done

cd "$(dirname "${BASH_SOURCE[0]}")/.."
work_dir=$(mktemp -d "${TMPDIR:-/tmp}/pathly-test-db.XXXXXX")
data_dir="$work_dir/data"

cleanup() {
  if [[ -f "$data_dir/postmaster.pid" ]]; then
    pg_ctl -D "$data_dir" -m immediate -w stop >/dev/null ||
      { echo "The temporary server did not stop. Its files are in $work_dir" >&2; return; }
  fi
  rm -rf "$work_dir"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

free_port() {
  node -e 'const s = require("node:net").createServer();
    s.listen(0, process.argv[1], () => { console.log(s.address().port); s.close(); });' "$HOST"
}

password=$(node -p 'require("node:crypto").randomBytes(24).toString("hex")')
(umask 077 && printf '%s\n' "$password" >"$work_dir/password")

initdb -D "$data_dir" -U "$DB_USER" --pwfile="$work_dir/password" -A scram-sha-256 \
  -E UTF8 --locale=C.UTF-8 --no-sync >"$work_dir/initdb.log" 2>&1 ||
  { cat "$work_dir/initdb.log" >&2; exit 1; }

port=$(free_port)
# TCP only, because some sandboxes forbid Unix sockets. Nothing here has to survive a crash, so
# fsync is off for speed.
pg_ctl -D "$data_dir" -l "$work_dir/server.log" -w -t "$START_TIMEOUT_SECONDS" \
  -o "-p $port -c listen_addresses=$HOST -c unix_socket_directories='' -c fsync=off" \
  start >/dev/null ||
  { cat "$work_dir/server.log" >&2; exit 1; }
PGPASSWORD="$password" createdb -h "$HOST" -p "$port" -U "$DB_USER" "$DB_NAME"

DATABASE_URL_TEST="postgresql://$DB_USER:$password@$HOST:$port/$DB_NAME" "$@"
