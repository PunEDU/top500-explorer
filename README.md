# TOP500 Explorer

**Arnakorn Luangsa-ard (M11405820)**

Track a supercomputer's rank over time or compare the computing power of different countries and sectors. The [course dataset](https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv) covers 18 [TOP500 lists](https://www.top500.org/lists/top500/) from June 2018 to November 2026. Each list ranks 500 machines. Across all 9,000 entries, 1,516 distinct systems appear in 49 countries and areas.

![TOP500 Explorer home page with the gold globe, World Explorer button and archive totals](docs/images/home.png)

[Run locally](#run-locally) · [Reports](#reports) · [World Explorer](#world-explorer) · [Architecture](#architecture) · [ER diagram and normalization](#database-design) · [SQL and ETL](#sql-and-etl) · [Tests](#tests)

## Run locally

Start Docker Desktop or Docker Engine with Compose v2. Open a terminal in an empty directory and run both commands there. The final dot tells Git to put the project files, including [compose.yaml](compose.yaml), in the current directory.

```sh
git clone https://github.com/PunEDU/top500-explorer.git .
docker compose up
```

Open [TOP500 Explorer](http://127.0.0.1:18500) once the web service starts. The first build needs internet access to download the Node.js and MySQL images, npm packages and the course TSV. The import container exits with code 0 when it finishes. Compose then starts Express.

To try a report, open the [June 2018 top 10](http://127.0.0.1:18500/search?min=1&max=10&edition=60) and select **Summit (#179397)**. Summit ranked first in four consecutive lists and appeared in 13 of the 18 editions. The other five rows say "Not listed" because the file gives no rank for those editions. It doesn't say why.

Press Ctrl+C to stop the app. Run `docker compose up` again to reuse the database. After editing the code, run `docker compose up --build`.

## Reports

The links below open the local app on its default port. You can also reach all eight reports from the sidebar or the Reports section on [Home](http://127.0.0.1:18500/).

### Required reports

| Report | What to look for | Query |
| --- | --- | --- |
| [Rpeak by segment](http://127.0.0.1:18500/segments) | Compare total Rpeak by segment across all editions in the stacked chart. The table starts with the newest edition and sorts segments by total Rpeak, highest first. | [segments.js](app/queries/segments.js) |
| [Continents](http://127.0.0.1:18500/continents) | Pick an edition. Continents appear in descending order by system count, with each continent's share of the 500 machines. | [continents.js](app/queries/continents.js) |
| [Rank history](http://127.0.0.1:18500/history?system=179397) | Look up a system by name, ID, hardware or site. The line chart and table cover all 18 editions from oldest to newest. Rank 1 is at the top. | [history.js](app/queries/history.js) |
| [Country segments](http://127.0.0.1:18500/country) | Choose a country and edition. The table lists segments from most systems to fewest and breaks ties by name. | [countrySegments.js](app/queries/countrySegments.js) |
| [Advanced search](http://127.0.0.1:18500/search) | Select an edition and set minimum and maximum ranks between 1 and 500. Both endpoints count. Narrow the results by country, continent, manufacturer or segment. | [search.js](app/queries/search.js) |

Ties in the grouped reports follow alphabetical order. In Rank history, `Summit`, `#179397` and `179397` find the same machine. If a search matches several systems, select the ID you want.

### Additional reports

| Report | What you can compare |
| --- | --- |
| [Rank comparison](http://127.0.0.1:18500/compare) | Pick two editions. Filter by movement or sort by later rank, places gained or places lost. A system that appears in only one of the two lists has no numeric rank change. |
| [Performance](http://127.0.0.1:18500/performance) | Compare measured performance (Rmax) with theoretical peak performance (Rpeak). Switch between all 18 editions and nine year-end snapshots. Each snapshot uses the last list of that year. |
| [Country comparison](http://127.0.0.1:18500/countries) | Compare two countries in one edition by system count, total and average Rmax, and total and average Rpeak. A country with no systems has no average. |

## World Explorer

The gold globe on Home rotates as you scroll. Its connections are illustrative. Select **World Explorer** or scroll past the totals to reach the interactive map. It opens on the latest edition in the archive.

### Compare machines from one manufacturer

1. Open [China in June 2018](http://127.0.0.1:18500/?view=map&edition=60&metric=count&country=China#explorer) and choose **View 206 systems in China**.
2. Set Manufacturer to **NUDT** and select **Search**. Four machines match.
3. Select two or three machines and choose **Compare systems**. You can compare ranks, hardware, locations, core counts and speeds side by side. Select a system ID to open its rank history.

<details>
<summary>Map controls, playback and rankings</summary>

Switch between 2D Map, 3D Globe and Rankings without losing the edition or metric. Drag to pan or rotate. Use + and − to zoom, or reset the view. If markers overlap, type a name in **Find a country**. The search accepts US, USA, UK and UAE. Browse matches with the arrow keys, press Enter to select one and Tab to reach its system link.

Step through the timeline, drag the slider or press Play. The default speed is 2× (750 ms per edition). You can switch to 1×, 1.5×, 2×, 3× or 4× during playback. The browser remembers your choice. Selecting a country or date pauses playback. At the last edition, press Play to start over.

Rankings shows the ten highest available values. The axis stays fixed across editions for the chosen metric and basis. For Growth rate, select **Biggest declines** to see up to ten negative changes, beginning with the steepest fall. Ties follow alphabetical order. The country list includes all 49 areas, even when a value is missing.

The map uses [World Atlas 50m](https://github.com/topojson/world-atlas) boundaries based on [Natural Earth data](https://www.naturalearthdata.com/about/terms-of-use/). D3 and TopoJSON draw the map locally. Labels follow the course dataset. Each marker represents a country or area, so its position doesn't identify an individual facility. The opening globe uses a separate [Natural Earth land mask](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).

</details>

<details>
<summary>Filters, comparisons and keyboard navigation</summary>

Select a country, chart bar or report link to open matching systems. A country with no systems has no link. **Clear filters** restores ranks 1 through 500 for the current edition. Back returns to the selected row.

The current tab keeps your comparison selections when you change filters. All selected IDs must belong to the same edition. The app asks before clearing them when you switch editions. On a comparison checkbox, press Space to select a machine or Enter to compare.

The sidebar starts with icons. Hover or press Tab to see the labels. The top button expands the menu and the bottom button changes the theme. The desktop menu remembers its position in the current tab. The browser saves your theme across visits. The menu and animations respect the reduced motion setting.

Press Tab on a report to reach **Skip to filters**. After a search, focus moves to the results heading. Press Tab again to reach the first machine. On narrow screens, each rank stays with its system, country and speeds.

</details>

<details>
<summary>Download results or share a filtered view</summary>

CSV includes the full filtered result with numeric values and system IDs where relevant. The map CSV always includes all 49 areas. Typing a country name only narrows the list on screen. Country ranks in the export count areas with a defined value.

PNG saves the current map or chart with details of the selected country or machine. Use the numeric legend to read rates. The growth map uses logarithmic color intensity so small changes remain visible. Bar lengths use a linear scale. Hover over a country or select it to read its value.

**Share filtered results** copies the current query. To include system IDs, open Compare systems and choose **Share comparison**. On Home, Share pauses playback and copies the current URL. If clipboard access is unavailable, copy the link manually. A local link works for someone else only if they run the app at the same host and port.

</details>

### How to read the numbers

Each value covers one country in one edition. The browser requests all 882 country and edition combinations from `/api/world` once per Home visit. Selecting a country leaves the world totals unchanged.

| Metric | Calculation |
| --- | --- |
| System count | Number of listed systems |
| Total cores | Sum of their core counts |
| Total Rmax | Sum of measured performance |
| Total Rpeak | Sum of theoretical peak performance |
| Average performance | Total Rmax divided by system count |
| Global share | 100 × country value / world value |
| Growth rate | 100 × (current value − previous value) / previous value |
| Performance efficiency | 100 × total Rmax / total Rpeak. Power consumption is outside this calculation. |

For global share and growth, choose system count or total Rmax. A country with no listed systems has zero totals. The app shows N/A for missing averages, division by zero and growth in the first edition. A fall from a positive value to zero gives −100% growth.

### Performance units

The TSV labels Rmax and Rpeak as TFlop/s, but the scale differs from the [published June 2018 table](https://www.top500.org/lists/top500/2018/06/). For example, Summit's Rpeak is 187,659,268 in the file and 187,659.27 in the published list.

Reports show the original values by default. **Est. TFlop/s** divides performance figures by 1,000 after aggregation. This conversion is an estimate based on sample comparisons. It leaves ranks and counts unchanged. Report links keep the selected scale in the URL.

System 179801 has a higher Rmax than Rpeak in November 2019 and June 2020. The database keeps both observations. Country details flag these cases because efficiency can exceed 100%. The Home glossary explains the [TOP500 performance terms](https://www.top500.org/project/top500_description/).

## Architecture

```mermaid
flowchart LR
    A["Browser · HTML, CSS, HTMX, D3 and Chart.js"] -->|GET| B["Express · EJS and report queries"]
    B -->|HTML, JSON, CSV| A
    B -->|Read-only SQL| C[("MySQL · 3NF tables and observations view")]
    D["Verified course TSV"] --> E["Import container · SQL ETL"]
    E -->|Load and validate| C
```

| Tier | Responsibility |
| --- | --- |
| Browser | HTML and CSS display the reports. HTMX updates the results when you change filters. Express serves Chart.js, D3, fonts and icons locally. |
| Application | The [Express app](app/) runs in `/app` inside the web container. The [route catalogue](app/routes/catalogue.js) connects each report to its [parameterized queries](app/queries/). EJS renders a full page or an HTML fragment. |
| Database | MySQL 8.4 stores the normalized tables. The `observations` view joins them into one row per appearance for the reports. The web account has read-only access. |

[Docker Compose](compose.yaml) starts MySQL first. Once the database is healthy, the [import service](db/) checks the dataset and loads it if needed. Express starts only after the importer succeeds.

<details>
<summary>Ports, database access and deployment settings</summary>

Compose binds the web app to the loopback interface. Set `PORT` before startup to change the host port. MySQL and the importer share a private network. Express connects through a shared Unix socket. A named volume keeps the database between runs.

The default passwords are for local demonstrations. To change them, set `LOADER_PASSWORD` and `READER_PASSWORD` before the first database initialization. Keep the same values while using that volume.

Express accepts `WEB_PORT` (default 3000), `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `READER_PASSWORD`. Setting `DB_HOST` selects TCP. The project runs locally and includes no public hosting or domain. For a hosted deployment, use a private database network, a dedicated read-only account, managed secrets and a verified import.

</details>

## Database design

Each row in `rankings` records one system's appearance in one edition. Summit, for example, has one row in `systems` and 13 rows in `rankings`. A site can change its name or segment between editions, so `site_editions` keeps the details that applied when each list came out.

### Physical ER diagram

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

The two junction tables resolve both many-to-many relationships. `rankings` links systems to editions, and `site_editions` links sites to editions. A composite foreign key on `(edition_id, site_id)` ties each ranking to its site in the same edition.

### Normalization

| Normal form | How the schema meets it |
| --- | --- |
| 1NF | Each field holds one value. Each appearance has its own row. The primary key is `(edition_id, system_id)`. The unique pair `(edition_id, position)` also identifies a row. |
| 2NF | The publication date depends only on the edition and lives in `editions`. Site names and classifications depend on both the site and the edition. A system's reported manufacturer and first year can vary between lists, so each ranking keeps the values for that appearance. |
| 3NF | In this file, a site ID determines the country, and the country determines its region and continent. The schema stores geography in `countries` and the country reference in `sites`. Each segment ID maps to a name in `segments`, so changes to a label don't require edits to individual rankings. |

The publication date uses the first day of the release month. The source field `YearAppear` can predate June 2018. The app follows a machine by system ID even when its description changes.

## SQL and ETL

The [import image](db/Dockerfile) downloads [data.tsv](https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv) at build time and checks it against a pinned SHA-256 hash. The file stays in the image for repeatable imports. MySQL creates the `top500` database and the loader account from the Compose settings.

The [import script](db/import.sh) runs the schema and readiness checks on startup. If the database already contains 18 lists of 500 entries and 1,516 systems, it skips the load. Otherwise, MySQL reads the 17 source fields as text, converts the types and standardizes the country names. The [TOP500 segment codes](https://top500.org/statistics/sublist/) let the importer match the numeric categories from 2018 and 2019 to later text labels.

The load runs in a transaction. Before committing, SQL checks the row counts and compares each edition's Rmax and Rpeak totals with the staged data. A failed check rolls back the changes. The MySQL client restricts local file loading to `/import`.

<details>
<summary>1. Create the read-only web account</summary>

MySQL runs [reader.sh](db/reader.sh) when it initializes a new data directory. The script supplies the hexadecimal password used below.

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

</details>

<details>
<summary>2. Create the seven tables, constraints and reporting view</summary>

[schema.sql](db/schema.sql) defines the physical model shown in the ER diagram.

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

</details>

<details>
<summary>3. Check whether the database already contains a complete import</summary>

[ready.sql](db/ready.sql) returns 1 when the importer can reuse the stored data.

```sql
-- Reuse a complete transaction only when the saved edition sizes still match.
SELECT COUNT(*) = 18 AND MIN(n) = 500 AND MAX(n) = 500
       AND (SELECT COUNT(*) FROM systems) = 1516
FROM (SELECT edition_id, COUNT(*) AS n FROM observations GROUP BY edition_id) AS sizes;
```

</details>

<details>
<summary>4. Extract, transform, load and validate the TSV</summary>

[load.sql](db/load.sql) builds the staging tables, replaces the dataset and verifies the result before committing.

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

</details>

## Tests

With the app running, open a second terminal in the project directory and run `docker compose exec web npm test`. The [27 tests](app/tests/) cover Home, all eight reports, map data, comparisons and CSV exports. They include invalid filters, missing values, system aliases, unit labels, movement sorting and continent counts. The [health check](http://127.0.0.1:18500/health) should return `{"entries":9000}`.

To compare the running app with the original file, download the [course TSV](https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv) and run `node app/verify-source.js path/to/data.tsv` with Node.js 24 on the host. Set `BASE_URL` if you changed the port. The [verification script](app/verify-source.js) checks the file hash, country metrics and both trend bases. It also compares all 9,000 exported ranks, system IDs, Rmax and Rpeak values with the file.

<details>
<summary>Other checks on the course data and the import process</summary>

The report checks covered 107 segment groups, performance and continent totals for every edition, and five countries across all 18 editions. Browser checks used Chrome at desktop and mobile widths.

In a separate MySQL volume, closing the connection before `COMMIT` left zero ranking rows. The next run loaded all 9,000 entries. A further run recognized the complete database and skipped the import.

</details>

## Development history

The [commit history](https://github.com/PunEDU/top500-explorer/commits/main/) records each report separately. The early commits cover [repository setup](https://github.com/PunEDU/top500-explorer/commit/7b22aae), the [database design](https://github.com/PunEDU/top500-explorer/commit/fe5d137), [Docker Compose](https://github.com/PunEDU/top500-explorer/commit/32084e1) and the [SQL import](https://github.com/PunEDU/top500-explorer/commit/4e094f3).
