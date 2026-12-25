import { searchLink } from '../reports.js';
import { rows } from '../db.js';
import { country, edition, power, InputError, selectedLabel } from '../reports.js';

export async function countries(query, { scale, units }) {
  const [list, first, second] = await Promise.all([
    edition(query), country(query, 'a', 'Country A'), country(query, 'b', 'Country B', 'China'),
  ]);
  if (first.value === second.value) throw new InputError('Select two different countries.');
  const names = [first.value, second.value];
  const data = await rows(`
    SELECT c.country, COUNT(o.system_id) AS n,
      COALESCE(SUM(o.rpeak), 0) AS peak, COALESCE(SUM(o.rmax), 0) AS measured,
      AVG(o.rpeak) AS avg_peak, AVG(o.rmax) AS avg_measured
    FROM countries c LEFT JOIN observations o ON c.country = o.country AND o.edition_id = ?
    WHERE c.country IN (?, ?) GROUP BY c.country ORDER BY c.country = ? DESC`,
    [list.value, ...names, first.value]);
  const count = { label: 'Systems', data: data.map(row => row.n) };
  function metric(label, column) {
    return { label, data: data.map(row => power(row[column], scale)) };
  }
  const totals = [metric('Total Rpeak', 'peak'), metric('Total Rmax', 'measured')];
  const averages = [metric('Average Rpeak', 'avg_peak'), metric('Average Rmax', 'avg_measured')];
  const metrics = [count, ...totals, ...averages];
  const date = selectedLabel(list);
  const missing = data.filter(row => !row.n).map(row => row.country);
  const note = missing.length ? missing.join(' and ') + ' — No systems listed in ' + date +
    '. Counts and totals are zero. Averages are unavailable (N/A).' : '';
  return {
    fields: [list, first, second],
    countryLinks: names.map(country=>searchLink(list.value,{country})),
    caption: 'Country statistics · ' + date + ' · ' + units,
    columns: ['Metric', ...names],
    numeric: [1, 2],
    records: metrics.map(item => [item === count ? item.label : item.label + ' (' + units + ')', ...item.data]),
    charts: [
      { type: 'bar', links: names.map(country=>searchLink(list.value,{country})), title: 'System count', subtitle: date + ' · Systems', labels: names, series: [count] },
      { type: 'bar', links: names.map(country=>searchLink(list.value,{country})), title: 'Total performance', subtitle: date + ' · ' + units, labels: names, series: totals },
      { type: 'bar', links: names.map(country=>searchLink(list.value,{country})), title: 'Average per system', subtitle: date + ' · ' + units, labels: names, series: averages, note },
    ],
  };
}
