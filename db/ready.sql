-- Reuse a complete transaction only when the saved edition sizes still match.
SELECT COUNT(*) = 18 AND MIN(n) = 500 AND MAX(n) = 500
       AND (SELECT COUNT(*) FROM systems) = 1516
FROM (SELECT edition_id, COUNT(*) AS n FROM observations GROUP BY edition_id) AS sizes;
