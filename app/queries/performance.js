import { rows } from '../db.js';
import { month, power, select } from '../reports.js';

export async function performance(query, { scale, units }) {
  const interval = select('interval', 'Show', [
    { value: 'edition', label: 'Every edition' },
    { value: 'year', label: 'Year-end snapshot' },
  ], query.interval);
  const annual = interval.value === 'year';
  const data = await rows(`
    SELECT published, SUM(rpeak) AS peak, SUM(rmax) AS measured
    FROM observations
    WHERE ? = 'edition' OR published IN (
      SELECT MAX(published) FROM editions GROUP BY YEAR(published)
    )
    GROUP BY published ORDER BY published`, [interval.value]);
  return {
    fields: [interval],
    summary: annual ? 'Each year uses its last published edition.' : '',
    charts: [{ type: 'line', title: 'Combined performance', subtitle: units,
      labels: data.map(row => annual ? row.published.slice(0, 4) : month(row.published)),
      series: [
        { label: 'Rpeak', data: data.map(row => power(row.peak, scale)) },
        { label: 'Rmax', data: data.map(row => power(row.measured, scale)) },
      ] }],
    caption: 'Performance totals',
    columns: ['Edition', 'Total Rpeak', 'Total Rmax'],
    numeric: [1, 2],
    records: data.map(row => [month(row.published), power(row.peak, scale), power(row.measured, scale)]),
  };
}
