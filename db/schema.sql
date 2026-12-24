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
