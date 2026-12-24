#!/bin/bash
# Support both executable bind mounts and scripts sourced by the MySQL entrypoint.
(
  set -eu
  password_hex=$(printf '%s' "$READER_PASSWORD" | od -An -tx1 | tr -d ' \n')
  MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root <<SQL
SET @password = CONVERT(UNHEX('$password_hex') USING utf8mb4);
SET @statement = CONCAT('CREATE USER IF NOT EXISTS ''reader''@''%'' IDENTIFIED BY ', QUOTE(@password));
PREPARE create_reader FROM @statement;
EXECUTE create_reader;
DEALLOCATE PREPARE create_reader;
GRANT SELECT ON top500.* TO 'reader'@'%';
SQL
)
