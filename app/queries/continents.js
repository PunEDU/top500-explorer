import { rows } from '../db.js';
import { edition } from '../reports.js';

export async function continents(query) {
  const list = await edition(query);
  const data = await rows(`
    SELECT continent, COUNT(*) AS n FROM observations
    WHERE edition_id = ? GROUP BY continent ORDER BY n DESC, continent`, [list.value]);
  return {
    fields: [list],
    charts: [{ title: 'Systems by continent', subtitle: '500 systems', type: 'bar',
      labels: data.map(row => row.continent),
      series: [{ label: 'Systems', data: data.map(row => row.n) }] }],
    caption: 'Continental distribution',
    columns: ['Continent', 'Systems', 'Share of list'],
    numeric: [1, 2],
    records: data.map(row => [row.continent, row.n, (row.n / 5).toFixed(1) + '%']),
  };
}
