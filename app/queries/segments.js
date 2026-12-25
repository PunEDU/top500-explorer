import { searchLink } from '../reports.js';
import { rows } from '../db.js';
import { month, power } from '../reports.js';

export async function segments(query, { scale, units }) {
  const data = await rows(`
    SELECT edition_id, published, segment_name, SUM(rpeak) AS peak, COUNT(*) AS machines
    FROM observations GROUP BY edition_id, published, segment_name
    ORDER BY published DESC, peak DESC, segment_name`);
  const dates = [...new Set(data.map(row => row.published))].reverse();
  const groups = [...new Set(data.map(row => row.segment_name))];
  const series = groups.map(label => ({
    label,
    links: dates.map(date=>{
      const row=data.find(r=>r.published===date&&r.segment_name===label);
      return row ? searchLink(row.edition_id,{segment:label}) : null;
    }),
    data: dates.map(date => {
      const match = data.find(row => row.published === date && row.segment_name === label);
      return power(match?.peak ?? 0, scale);
    }),
  }));
  return {
    links: data.map(r=>searchLink(r.edition_id,{segment:r.segment_name})),
    linkColumn: 1,
    charts: [{ title: 'Rpeak over time', subtitle: units, type: 'bar', stacked: true,
      labels: dates.map(month), series }],
    caption: 'Segment totals · ' + month(dates[0]) + ' – ' + month(dates.at(-1)) + ' · ' + units,
    columns: ['Edition', 'Segment', 'Systems', 'Total Rpeak (' + units + ')'],
    records: data.map(row => [month(row.published), row.segment_name, row.machines, power(row.peak, scale)]),
    numeric: [2, 3],
  };
}
