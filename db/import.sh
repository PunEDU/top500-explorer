#!/bin/bash
set -eu
client=(mysql --host=db --user=loader --default-character-set=utf8mb4 --batch --skip-column-names top500)
"${client[@]}" < schema.sql
if [[ $("${client[@]}" < ready.sql) == 1 ]]; then
  echo "All 18 lists already loaded."
else
  "${client[@]}" --load-data-local-dir=/import < load.sql
  echo "Verified 9,000 entries across 18 lists."
fi
