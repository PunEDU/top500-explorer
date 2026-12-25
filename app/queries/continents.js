import { searchLink } from '../reports.js';
import { rows } from '../db.js';
import { edition, selectedLabel } from '../reports.js';

export async function continents(query) {
  const list = await edition(query);
  const data = await rows(`
    SELECT continent, COUNT(*) AS n FROM observations
    WHERE edition_id = ? GROUP BY continent ORDER BY n DESC, continent`, [list.value]);
  return {
    fields: [list],
    links: data.map(r => searchLink(list.value,{continent:r.continent})),
    charts: [{ title: 'Systems by continent', subtitle: selectedLabel(list) + ' · 500 systems', type: 'distribution',
      labels: data.map(row => row.continent),
      series: [{ label: 'Systems', data: data.map(row => row.n) }] }],
    caption: 'Continental distribution · ' + selectedLabel(list),
    columns: ['Continent', 'Systems', 'Share of list'],
    numeric: [1, 2],
    records: data.map(row => [row.continent, row.n, (row.n / 5).toFixed(1) + '%']),
  };
}
