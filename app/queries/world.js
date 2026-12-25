import { rows } from '../db.js';
import { month } from '../reports.js';

// Keep a complete time series for each source country, including absent editions.
export async function world() {
  const data = await rows(`
    SELECT e.edition_id, e.published, c.country, COUNT(o.system_id) AS systems,
      COALESCE(SUM(o.total_cores),0) AS cores, COALESCE(SUM(o.rmax),0) AS measured,
      COALESCE(SUM(o.rpeak),0) AS peak, COUNT(IF(o.rmax > o.rpeak,1,NULL)) AS anomalies
    FROM editions e CROSS JOIN countries c
    LEFT JOIN observations o ON o.edition_id=e.edition_id AND o.country=c.country
    GROUP BY e.edition_id, e.published, c.country ORDER BY e.published, c.country`);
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
