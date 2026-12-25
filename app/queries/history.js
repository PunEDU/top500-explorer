import { rows } from '../db.js';
import { InputError, month, systemName } from '../reports.js';

export async function history(query) {
  const input = query.system ?? '179397';
  const choices = await rows(`
    SELECT system_id, computer, site_name FROM observations
    JOIN (SELECT system_id, MAX(published) AS published
          FROM observations GROUP BY system_id) latest USING (system_id, published)
    ORDER BY system_id`);
  const search = typeof input === 'string' ? input.trim().replace(/^#\s*/, '').toLowerCase() : '';
  const numeric = /^\d{1,9}$/.test(search);
  const matches = choices.filter(row => numeric
    ? Number(row.system_id) === Number(search)
    : search && [systemName(row), row.site_name].some(text => text?.toLowerCase().includes(search)));
  if (!matches.length) throw new InputError('No system found. Try Summit, #179397 or a suggested system ID.');
  if (matches.length > 1) throw new InputError('Several systems match. Choose a specific ID from the suggestions.');
  const system = matches[0].system_id;
  const data = await rows(`
    SELECT e.published, o.position, o.computer, o.site_name
    FROM editions e LEFT JOIN observations o
      ON o.edition_id = e.edition_id AND o.system_id = ?
    ORDER BY e.published`, [system]);
  const latest = data.findLast(row => row.position != null);
  const appearances = data.filter(row => row.position != null).length;
  return {
    fields: [{ name: 'system', label: 'System name, site or ID', value: input, choices: choices.map(row => ({ ...row, computer: systemName(row) })) }],
    systemId: system, submit: 'Show history',
    summary: '#' + system + ' · ' + systemName({ ...latest, system_id: system }) + ' · ' + latest.site_name,
    charts: [{ type: 'line', rank: true, identity: '#' + system + ' · ' + systemName({ ...latest, system_id: system }).split(',')[0].slice(0,65), title: 'Ranking history', subtitle: '1 is best',
      labels: data.map(row => month(row.published)),
      series: [{ label: 'Rank', data: data.map(row => row.position) }] }],
    caption: appearances + (appearances === 1 ? ' appearance' : ' appearances') + ' in ' + data.length + ' editions',
    columns: ['Edition', 'Rank', 'Site'],
    numeric: [1],
    records: data.map(row => [month(row.published), row.position ?? 'Not listed', row.site_name ?? '—']),
  };
}
