# TOP500 Explorer

Explore how the world's fastest supercomputers change between the June 2018 and November 2026 lists. This course project uses the [exam dataset](https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv) drawn from [TOP500](https://www.top500.org/lists/top500/).

The web interface uses HTML, CSS and HTMX. Express serves each report from a normalized MySQL database.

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
