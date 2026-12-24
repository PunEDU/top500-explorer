import { rows } from '../db.js';
import { edition, InputError, select, systemName } from '../reports.js';

function movement(before, after) {
  if (before == null) return 'Entered';
  if (after == null) return 'Left list';
  if (before === after) return 'Unchanged';
  return before > after ? 'Up ' + (before - after) : 'Down ' + (after - before);
}

export async function compare(query) {
  const first = await edition(query, 'first', 'Edition A', 1);
  const second = await edition(query, 'second', 'Edition B');
  const filter = select('movement', 'Movement', [
    { value: 'all', label: 'All movements' },
    { value: 'up', label: 'Up' },
    { value: 'down', label: 'Down' },
    { value: 'unchanged', label: 'Unchanged' },
    { value: 'entered', label: 'Entered' },
    { value: 'left', label: 'Left list' },
  ], query.movement);
  const sort = select('sort', 'Sort by', [
    { value: 'rank', label: 'Latest rank' },
    { value: 'gained', label: 'Most places gained' },
    { value: 'lost', label: 'Most places lost' },
  ], query.sort);
  if (first.value === second.value) throw new InputError('Select two different editions.');
  // Options are in reverse date order, independent of the source list numbers.
  const [later, earlier] = first.options.filter(item =>
    [first.value, second.value].includes(String(item.value)));
  const data = await rows(`
    WITH pair AS (
      SELECT system_id,
        MAX(CASE WHEN edition_id = ? THEN position END) AS previous_rank,
        MAX(CASE WHEN edition_id = ? THEN position END) AS current_rank
      FROM rankings WHERE edition_id IN (?, ?) GROUP BY system_id
    )
    SELECT p.*, r.computer FROM pair p JOIN rankings r
      ON r.system_id = p.system_id AND r.edition_id = IF(p.current_rank IS NULL, ?, ?)
    ORDER BY p.current_rank IS NULL, p.current_rank, p.previous_rank`,
    [earlier.value, later.value, earlier.value, later.value, earlier.value, later.value]);
  const entered = data.filter(row => row.previous_rank == null).length;
  const left = data.filter(row => row.current_rank == null).length;
  const visible = data.filter(row => filter.value === 'all' ||
    movement(row.previous_rank, row.current_rank).toLowerCase().startsWith(filter.value));
  if (sort.value !== 'rank') {
    // Entries and exits have no numeric change. Put them after comparable ranks.
    const delta = row => row.previous_rank == null || row.current_rank == null
      ? -Infinity : (row.previous_rank - row.current_rank) * (sort.value === 'gained' ? 1 : -1);
    visible.sort((a, b) => delta(b) - delta(a));
  }
  return {
    fields: [first, second, filter, sort],
    summary: 'Showing ' + visible.length + ' of ' + data.length + ' systems · ' + (data.length - entered - left) + ' on both lists · ' + entered + ' entered · ' + left + ' left',
    caption: earlier.label + ' to ' + later.label,
    columns: ['System', earlier.label, later.label, 'Movement'],
    numeric: [1, 2],
    records: visible.map(row => [
      { id: row.system_id, name: '#' + row.system_id, detail: systemName(row) },
      row.previous_rank ?? '—', row.current_rank ?? '—', movement(row.previous_rank, row.current_rank),
    ]),
  };
}
