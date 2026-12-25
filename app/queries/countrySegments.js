import { searchLink } from '../reports.js';
import { rows } from '../db.js';
import { country, edition } from '../reports.js';

export async function countrySegments(query) {
  const [list, location] = await Promise.all([edition(query), country(query)]);
  const data = await rows(`
    SELECT segment_name, COUNT(*) AS n FROM observations
    WHERE country = ? AND edition_id = ?
    GROUP BY segment_name ORDER BY n DESC, segment_name`, [location.value, list.value]);
  const total = data.reduce((sum, row) => sum + row.n, 0);
  return {
    fields: [location, list],
    links: data.map(r => searchLink(list.value, { country: location.value, segment: r.segment_name })),
    caption: location.value + ' · ' + total + ' systems',
    columns: ['Segment', 'Systems', 'Share of country'],
    records: data.map(row => [row.segment_name, row.n, (100 * row.n / total).toFixed(1) + '%']),
    numeric: [1, 2],
  };
}
