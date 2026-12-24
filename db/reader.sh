#!/bin/bash
# Support both executable bind mounts and scripts sourced by the MySQL entrypoint.
(
  set -eu
  password_hex=$(printf '%s' "$READER_PASSWORD" | od -An -tx1 | tr -d ' \n')
  MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root <<SQL
-- Decode the password passed as hexadecimal by the entrypoint.
SET @password = CONVERT(UNHEX('$password_hex') USING utf8mb4);
-- Quote the local account password as data.
SET @statement = CONCAT('CREATE USER IF NOT EXISTS ''reader''@''%'' IDENTIFIED BY ', QUOTE(@password));
-- Compile the account definition.
PREPARE create_reader FROM @statement;
-- Create the reader on the first database initialization.
EXECUTE create_reader;
-- Release the prepared statement.
DEALLOCATE PREPARE create_reader;
-- Limit web queries to reading the project database.
GRANT SELECT ON top500.* TO 'reader'@'%';
SQL
)
