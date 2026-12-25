import { rows } from '../db.js';
import { month } from '../reports.js';

// Keep a complete time series for each source country, including absent editions.
export async function world() {
  const data = await rows(`
    WITH totals AS (
      SELECT edition_id, country, COUNT(*) AS systems, SUM(total_cores) AS cores,
        SUM(rmax) AS measured, SUM(rpeak) AS peak, SUM(rmax > rpeak) AS anomalies
      FROM observations GROUP BY edition_id, country
    )
    SELECT e.edition_id, e.published, c.country, COALESCE(t.systems,0) AS systems,
      COALESCE(t.cores,0) AS cores, COALESCE(t.measured,0) AS measured,
      COALESCE(t.peak,0) AS peak, COALESCE(t.anomalies,0) AS anomalies
    FROM editions e CROSS JOIN countries c
    LEFT JOIN totals t ON t.edition_id=e.edition_id AND t.country=c.country
    ORDER BY e.published, c.country`);
  return aggregate(data);
}

const ratio = (a,b) => b ? 100 * a / b : null;
const change = (a,b) => b ? ratio(a-b,b) : null;

export function aggregate(data) {
  let previous = new Map();
  const frames = [];
  for (const [id, group] of Map.groupBy(data, r => r.edition_id)) {
    const systems = group.reduce((sum,r) => sum+Number(r.systems),0);
    const speed = group.reduce((sum,r) => sum+Number(r.measured),0);
    const countries = group.map(r => {
      const count = Number(r.systems), rmax = Number(r.measured), rpeak = Number(r.peak);
      const last = previous.get(r.country);
      return {
        country:r.country, count, rmax, rpeak, cores:Number(r.cores),
        average: count ? rmax/count : null, efficiency: ratio(rmax, rpeak),
        share_count: ratio(count, systems), share_rmax: ratio(rmax, speed),
        growth_count: change(count, last?.count), growth_rmax: change(rmax, last?.rmax),
        anomalies:Number(r.anomalies)
      };
    });
    frames.push({id, label:month(group[0].published), countries});
    previous = new Map(countries.map(r => [r.country,r]));
  }
  return frames;
}
