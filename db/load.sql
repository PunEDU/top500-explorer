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
