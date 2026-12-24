# TOP500 Explorer

Explore how the world's fastest supercomputers change between the June 2018 and November 2026 lists. This course project uses the [exam dataset](https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv) drawn from [TOP500](https://www.top500.org/lists/top500/).

The web interface uses HTML, CSS and HTMX. Express serves each report from a normalized MySQL database.

## Start in two commands

Start Docker Desktop or Docker Engine with Compose v2. Open a terminal in an **empty directory**. The final dot in the clone command puts compose.yaml directly in this directory.

```sh
git clone https://github.com/PunEDU/top500-explorer.git .
docker compose up
```

Open [TOP500 Explorer](http://127.0.0.1:18500) when the web service starts. The first build needs internet access for the Node and MySQL images, npm packages and the course TSV. The importer verifies the file, runs SQL and exits with code 0. Express then serves all reports. The database stays on a private network with its data in a named volume.

Stop with Ctrl+C. Run `docker compose up` again to reuse the database. For development, rebuild changes with `docker compose up --build`. To change the host port, set PORT before starting. The default loader and reader passwords are local demonstration values. To override them, set LOADER_PASSWORD and READER_PASSWORD before the first initialization and keep those values for the same volume.

## Explore the reports

The sidebar starts with icons only. Hover or use Tab to see each label. The top button expands the menu and the bottom button switches between light and dark modes. The desktop menu remembers its position in the current tab. The browser saves your color preference across visits. The sidebar slides unless reduced motion is enabled.

Start at [Home](http://127.0.0.1:18500/). Pick a question to open one of eight English reports. The walkthrough uses Summit's actual rankings and the glossary explains [TOP500 performance terms](https://www.top500.org/project/top500_description/). The animated globe uses a compact land mask derived from [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). The connections are illustrative. The page respects reduced motion settings.

| Report | How to use it |
| --- | --- |
| Rpeak by segment | Compare stacked totals across dates, then read the table from the newest edition to the oldest. Within each edition, totals descend with alphabetical ties. |
| Continents | Select an edition to see system counts and each continent's share of 500. |
| Rank history | Enter Summit, #179397 or 179397, or search the hardware and site names. If more than one system matches, choose an ID. The caption counts appearances. Gaps and “Not listed” indicate an absence without explaining why. |
| Country segments | Select a country and edition to see its sectors ordered by count, then name. |
| Rank search | Choose an edition and both endpoints between 1 and 500, then press Search. Open a system to see its history. Back returns to the selected row. |
| Rank comparison | Select two different editions. Filter by movement and sort by latest rank, places gained or places lost. Entries and exits refer to the selected pair and have no numeric change. |
| Performance | Switch between 18 list totals and nine year-end snapshots. The annual view takes the last edition of each year. |
| Country comparison | Choose two countries in one edition. Compare counts, total and mean Rpeak, and total and mean Rmax. A country with no systems has no average. |

The first visit shows source values. Select **Est. TFlop/s** to divide performance figures by 1,000. The report links carry the selection in the URL so shared links retain their scale. Counts and ranks stay unchanged.

Keyboard users can press Tab on a report to reach **Skip to filters**. After Search, the results heading receives focus and the next Tab reaches the first machine. On narrow screens each rank is grouped with its system, country and speed values.

## Verification

Run `docker compose exec web npm test` in a second terminal in the project directory while the app is running. The 15 tests cover Home and the eight reports, including invalid filters, system aliases, missing data, unit labels, movement sorting and continent counts. The [health check](http://127.0.0.1:18500/health) returns an entry count of 9,000.

The source has 18 editions of 500 systems and 1,516 distinct system IDs. Cross-checks against the TSV covered all 9,000 rank rows, 107 segment groups, the performance and continent reports for every edition, and five countries across 18 editions. Browser checks used Chrome at desktop and mobile viewport widths. In a separate MySQL volume, disconnecting before COMMIT left zero ranking rows. A retry loaded 9,000 and the next run skipped the completed import.

## Project layout

- [app/](app/) contains the Express application mounted in the image at `/app`. The route catalogue connects the eight reports to parameterized [queries](app/queries/). EJS renders the page or an HTML fragment, and HTMX replaces the report. Chart.js, fonts and icons are served locally.
- [db/](db/) contains the import image, SQL and startup scripts. The reporting view joins only normalized tables.
- [compose.yaml](compose.yaml) starts MySQL, waits for the importer to complete successfully and then starts the web service.

## Physical data model

A ranking is one system in one edition. A site can change its name or segment between editions. Each edition has its own snapshot of the sites it lists.

```mermaid
erDiagram
    editions ||--|{ rankings : lists
    systems ||--|{ rankings : appears
    countries ||--|{ sites : hosts
    sites ||--|{ site_editions : describes
    editions ||--|{ site_editions : records
    segments ||--o{ site_editions : classifies
    site_editions ||--|{ rankings : locates
    editions {
        smallint edition_id PK
        date published UK "first day represents the year and month"
    }
    systems {
        int system_id PK
    }
    countries {
        varchar country PK
        varchar region
        varchar continent
    }
    sites {
        int site_id PK
        varchar country FK
    }
    segments {
        tinyint segment_id PK
        varchar segment_name UK
    }
    site_editions {
        smallint edition_id PK,FK
        int site_id PK,FK
        varchar site_name
        tinyint segment_id FK
    }
    rankings {
        smallint edition_id PK,FK "also part of the site reference"
        int system_id PK,FK
        smallint position "unique within an edition"
        int site_id FK "paired with edition_id"
        varchar manufacturer
        varchar computer
        smallint year_appear
        int total_cores
        decimal rmax
        decimal rpeak
    }
```

- **1NF.** Each field has one value. Each appearance has its own row. The pair (edition_id, system_id) identifies that row, and (edition_id, position) is a second candidate key.
- **2NF.** The release date depends only on the edition. Site names and classifications depend on the site and edition together. A system ID identifies a machine across time, while even the reported manufacturer and first year can change. Keep those observations with the ranking.
- **3NF.** A site's country determines its region and continent in this file. Those labels belong in countries. A segment code determines its name in segments. Rankings reference a site in the same edition through a composite foreign key. No description is used as a machine identifier.

The two junction tables resolve the many-to-many relationships between editions and sites, and between editions and systems. The published month represents the release period. YearAppear is a separate source value and can predate the first list here.

## SQL, from input to reports

The importer image fetches [data.tsv](https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv) with a pinned SHA-256 checksum at build time. The source remains in the image for repeatable imports. The MySQL service creates the top500 database and the loader account using the image's environment settings. Express accesses the database through a shared Unix socket as a separate read-only user.

The SQL below mirrors the files in db/. Run order is reader setup (new data directory only), schema, readiness query and, for an incomplete dataset, load. The importer uses the MySQL client with the local file directory limited to /import. All transformations run in SQL. The [TOP500 segment selector](https://top500.org/statistics/sublist/) gives the codes used in 2018 and 2019.

**Source scale.** The TSV labels both measurements as TFlop/s. Its June 2018 Summit Rpeak is 187,659,268 versus 187,659.27 in the [published table](https://www.top500.org/lists/top500/2018/06/). The default reports use the original numbers. The optional estimated TFlop/s display divides by 1,000 after aggregation. This is an inference from sample comparisons. System 179801 has Rmax above Rpeak in November 2019 and June 2020. Both observations are retained.

### Account setup

```sql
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
```

### Tables and reporting view

```sql
-- Use the source list ID and store year and month as the first day of that month.
CREATE TABLE IF NOT EXISTS editions (
  edition_id SMALLINT UNSIGNED PRIMARY KEY,
  published DATE NOT NULL UNIQUE
);

-- Identify a physical system independently of its changing description.
CREATE TABLE IF NOT EXISTS systems (
  system_id INT UNSIGNED PRIMARY KEY
);

-- Store each country's geography once. A region may span continents.
CREATE TABLE IF NOT EXISTS countries (
  country VARCHAR(60) PRIMARY KEY,
  region VARCHAR(100) NOT NULL,
  continent VARCHAR(30) NOT NULL
);

-- Each site belongs to one canonical country in this dataset.
CREATE TABLE IF NOT EXISTS sites (
  site_id INT UNSIGNED PRIMARY KEY,
  country VARCHAR(60) NOT NULL,
  FOREIGN KEY (country) REFERENCES countries(country)
);

-- Share one segment dictionary between numerical and textual source rows.
CREATE TABLE IF NOT EXISTS segments (
  segment_id TINYINT UNSIGNED PRIMARY KEY,
  segment_name VARCHAR(32) NOT NULL UNIQUE
);

-- Record site labels and classifications at the time of publication.
CREATE TABLE IF NOT EXISTS site_editions (
  edition_id SMALLINT UNSIGNED NOT NULL,
  site_id INT UNSIGNED NOT NULL,
  site_name VARCHAR(200) NOT NULL,
  segment_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (edition_id, site_id),
  FOREIGN KEY (edition_id) REFERENCES editions(edition_id),
  FOREIGN KEY (site_id) REFERENCES sites(site_id),
  FOREIGN KEY (segment_id) REFERENCES segments(segment_id)
);

-- Prevent duplicate ranks and duplicate appearances within an edition.
CREATE TABLE IF NOT EXISTS rankings (
  edition_id SMALLINT UNSIGNED NOT NULL,
  system_id INT UNSIGNED NOT NULL,
  position SMALLINT UNSIGNED NOT NULL CHECK (position BETWEEN 1 AND 500),
  site_id INT UNSIGNED NOT NULL,
  manufacturer VARCHAR(100) NOT NULL,
  computer VARCHAR(300) NOT NULL,
  year_appear SMALLINT UNSIGNED NOT NULL,
  total_cores INT UNSIGNED NOT NULL,
  rmax DECIMAL(20,4) NOT NULL,
  rpeak DECIMAL(20,4) NOT NULL,
  PRIMARY KEY (edition_id, system_id),
  UNIQUE (edition_id, position),
  FOREIGN KEY (edition_id) REFERENCES editions(edition_id),
  FOREIGN KEY (system_id) REFERENCES systems(system_id),
  FOREIGN KEY (edition_id, site_id) REFERENCES site_editions(edition_id, site_id)
);

-- Present one row per appearance using only the normalized tables.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW observations AS
SELECT r.*, e.published, se.site_name, sg.segment_name, c.country, c.region, c.continent
FROM rankings r
JOIN editions e USING (edition_id)
JOIN site_editions se USING (edition_id, site_id)
JOIN segments sg USING (segment_id)
JOIN sites s USING (site_id)
JOIN countries c USING (country);
```

### Check for a complete dataset

```sql
-- Reuse a complete transaction only when the saved edition sizes still match.
SELECT COUNT(*) = 18 AND MIN(n) = 500 AND MAX(n) = 500
       AND (SELECT COUNT(*) FROM systems) = 1516
FROM (SELECT edition_id, COUNT(*) AS n FROM observations GROUP BY edition_id) AS sizes;
```

### Extract, transform, validate and load

```sql
-- Keep the exact text of all 17 source fields in this session until validation.
CREATE TEMPORARY TABLE raw_import (
  list_no TEXT, list_year TEXT, list_month TEXT, rank_no TEXT, machine TEXT,
  maker TEXT, description_text TEXT, measured TEXT, theoretical TEXT,
  nation TEXT, first_year TEXT, cores TEXT, category TEXT, facility TEXT,
  facility_name TEXT, area TEXT, landmass TEXT
);

-- Read the checksum-verified UTF-8 TSV from the importer, skipping its header.
LOAD DATA LOCAL INFILE '/import/data.tsv' INTO TABLE raw_import
CHARACTER SET utf8mb4 FIELDS TERMINATED BY '\t' ESCAPED BY ''
LINES TERMINATED BY '\n' IGNORE 1 LINES;

-- Standardize the two country aliases, clean labels and type performance values.
CREATE TEMPORARY TABLE stage AS
SELECT CAST(list_no AS UNSIGNED) AS edition_id,
       STR_TO_DATE(CONCAT(list_year,'-',list_month,'-01'),'%Y-%m-%d') AS published,
       CAST(rank_no AS UNSIGNED) AS position, CAST(machine AS UNSIGNED) AS system_id,
       TRIM(maker) AS manufacturer, TRIM(description_text) AS computer,
       CAST(measured AS DECIMAL(20,4)) AS rmax, CAST(theoretical AS DECIMAL(20,4)) AS rpeak,
       CASE TRIM(nation) WHEN 'Korea, South' THEN 'South Korea'
            WHEN 'Czech Republic' THEN 'Czechia' ELSE TRIM(nation) END AS country,
       CAST(first_year AS UNSIGNED) AS year_appear, CAST(cores AS UNSIGNED) AS total_cores,
       TRIM(category) AS category, CAST(facility AS UNSIGNED) AS site_id,
       TRIM(facility_name) AS site_name, TRIM(area) AS region, TRIM(landmass) AS continent
FROM raw_import;

-- A false validation result aborts the client and rolls back the transaction.
CREATE TEMPORARY TABLE checks_passed (ok TINYINT NOT NULL CHECK (ok = 1));

-- Check the input grain and file size before changing persistent rows.
INSERT INTO checks_passed SELECT COUNT(*) = 9000 AND COUNT(DISTINCT edition_id, system_id) = 9000
  AND COUNT(DISTINCT edition_id, position) = 9000 FROM stage;

-- Publish a complete snapshot atomically, including when rebuilding an incomplete load.
START TRANSACTION;
-- Clear dependent facts first.
DELETE FROM rankings;
-- Clear historical site classifications before their parent records.
DELETE FROM site_editions;
-- Remove site keys before replacing country names.
DELETE FROM sites;
-- Replace the geographic dictionary.
DELETE FROM countries;
-- Clear the old segment codes.
DELETE FROM segments;
-- Clear the former list dates.
DELETE FROM editions;
-- Clear the old system registry.
DELETE FROM systems;

-- Map TOP500 segment codes, including the reserved Classified category.
INSERT INTO segments VALUES (1,'Academic'),(2,'Classified'),(3,'Government'),
  (4,'Industry'),(5,'Others'),(6,'Research'),(7,'Vendor');
-- Extract each list once.
INSERT INTO editions SELECT DISTINCT edition_id, published FROM stage;
-- Register each machine once across all dates.
INSERT INTO systems SELECT DISTINCT system_id FROM stage;
-- Prevent geography from being repeated on every ranking.
INSERT INTO countries SELECT DISTINCT country, region, continent FROM stage;
-- Preserve the original site identifiers.
INSERT INTO sites SELECT DISTINCT site_id, country FROM stage;
-- Resolve either form of the segment label and keep the name at that date.
INSERT INTO site_editions
SELECT DISTINCT st.edition_id, st.site_id, st.site_name, sg.segment_id
FROM stage st LEFT JOIN segments sg
  ON st.category = sg.segment_name OR st.category = CAST(sg.segment_id AS CHAR);
-- Keep the raw performance scale, even when Rmax exceeds Rpeak in the source.
INSERT INTO rankings
SELECT edition_id, system_id, position, site_id, manufacturer, computer,
       year_appear, total_cores, rmax, rpeak FROM stage;

-- Check keys, cardinalities and per-list totals independently of the application.
INSERT INTO checks_passed
SELECT COUNT(*) = 18 AND MIN(saved.n) = 500 AND MAX(saved.n) = 500
       AND (SELECT COUNT(*) FROM systems) = 1516
       AND SUM(saved.peak <> src.peak OR saved.measured <> src.measured) = 0
FROM (SELECT edition_id, COUNT(*) n, SUM(rpeak) peak, SUM(rmax) measured
      FROM observations GROUP BY edition_id) saved
JOIN (SELECT edition_id, SUM(rpeak) peak, SUM(rmax) measured
      FROM stage GROUP BY edition_id) src USING (edition_id);
-- Make the verified dataset visible to the web application.
COMMIT;
```
