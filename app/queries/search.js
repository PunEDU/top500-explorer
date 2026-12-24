import { rows } from '../db.js';
import { InputError, edition, power, selectedLabel, systemName } from '../reports.js';

function rank(value) {
  if (typeof value !== 'string' || !/^\d{1,3}$/.test(value) || +value < 1 || +value > 500) {
    throw new InputError('Enter whole ranks between 1 and 500.');
  }
  return Number(value);
}

export async function search(query, { scale, units }) {
  const list = await edition(query);
  const min = rank(query.min ?? '1');
  const max = rank(query.max ?? '10');
  if (min > max) throw new InputError('Minimum rank must be less than or equal to maximum rank.');
  const data = await rows(`
    SELECT position, system_id, computer, site_name, country, rmax, rpeak
    FROM observations WHERE edition_id = ? AND position BETWEEN ? AND ?
    ORDER BY position`, [list.value, min, max]);
  return {
    fields: [list, { name: 'min', label: 'Minimum rank', value: min },
      { name: 'max', label: 'Maximum rank', value: max }],
    submit: 'Search',
    caption: 'Ranks ' + min + '–' + max + ' · ' + selectedLabel(list) + ' · ' + units,
    columns: ['Rank', 'System', 'Country', 'Rmax (' + units + ')', 'Rpeak (' + units + ')'],
    numeric: [0, 3, 4],
    records: data.map(row => [row.position,
      { id: row.system_id, name: '#' + row.system_id + ' · ' + systemName(row), detail: row.site_name },
      row.country, power(row.rmax, scale), power(row.rpeak, scale)]),
  };
}
