import { rows } from '../db.js';
import { InputError, month } from '../reports.js';

export async function history(query) {
  const system = query.system ?? '179397';
  if (typeof system !== 'string' || !/^\d{1,9}$/.test(system)) {
    throw new InputError('Select a system from the suggestions or enter its numeric ID.');
  }
  const data = await rows(`
    SELECT e.published, o.position, o.computer, o.site_name
    FROM editions e LEFT JOIN observations o
      ON o.edition_id = e.edition_id AND o.system_id = ?
    ORDER BY e.published`, [system]);
  const latest = data.findLast(row => row.position != null);
  if (!latest) throw new InputError('System not found. Choose a listed ID.');
  const choices = await rows(`
    SELECT system_id, computer, site_name FROM observations
    JOIN (SELECT system_id, MAX(published) AS published
          FROM observations GROUP BY system_id) latest USING (system_id, published)
    ORDER BY system_id`);
  return {
    fields: [{ name: 'system', label: 'System name, site or ID', value: system, choices }],
    submit: 'Show history',
    summary: (system === '179397' ? 'Summit · ' : '') + '#' + system + ' · ' + latest.computer + ' · ' + latest.site_name,
    charts: [{ type: 'line', rank: true, title: 'Ranking history', subtitle: '1 is best',
      labels: data.map(row => month(row.published)),
      series: [{ label: 'Rank', data: data.map(row => row.position) }] }],
    caption: 'All appearances',
    columns: ['Edition', 'Rank', 'Site'],
    numeric: [1],
    records: data.map(row => [month(row.published), row.position ?? 'Not listed', row.site_name ?? '—']),
  };
}
