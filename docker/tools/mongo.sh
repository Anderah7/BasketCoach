#!/bin/sh
set -eu
MONGO_TOOL_CONFIG=$(mktemp /tmp/basketcoach-mongo-XXXXXX)
export MONGO_TOOL_CONFIG
trap 'rm -f "$MONGO_TOOL_CONFIG"' EXIT
if [ "$1" = 'local-export' ]; then export MONGO_TOOL_LOCAL=1; fi
mongosh --nodb --quiet /tools/mongo-config.js
case "$1" in
  export)
    mongodump --config "$MONGO_TOOL_CONFIG" --host "$MONGO_HOST" --username "$MONGO_USER" \
      --authenticationDatabase "$MONGO_AUTH_DB" \
      --db "$MONGO_DB" --archive=/package/mongo.archive.gz --gzip
    ;;
  local-export)
    mongodump --config "$MONGO_TOOL_CONFIG" --db "$LOCAL_MONGO_DB" \
      --archive=/package/mongo.archive.gz --gzip
    ;;
  restore)
    mongorestore --config "$MONGO_TOOL_CONFIG" --host "$MONGO_HOST" --username "$MONGO_USER" \
      --authenticationDatabase "$MONGO_AUTH_DB" \
      --archive=/bundle/mongo.archive.gz --gzip --stopOnError \
      --nsInclude "$SOURCE_MONGO_DB.*" --nsFrom "$SOURCE_MONGO_DB.*" --nsTo "$MONGO_DB.*"
    ;;
  *) echo 'Unknown MongoDB tool action' >&2; exit 1 ;;
esac
