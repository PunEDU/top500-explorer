import { rows } from '../db.js';
import { InputError, edition, power, selectedLabel, systemName, select } from '../reports.js';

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
  const options = [
    ['country','Country','country','countries'],
    ['manufacturer','Manufacturer','manufacturer','rankings'],
    ['segment','Segment','segment_name','segments'],
    ['continent','Continent','continent','countries']
  ];
  // Only fixed dictionary identifiers enter the SQL, never request keys or values.
  const filters = await Promise.all(options.map(async ([name,label,column,table]) => {
    const values = await rows('SELECT DISTINCT '+column+' AS value FROM '+table+' ORDER BY value');
    return select(name, label, [{value:'',label:'All '+(name==='country'?'countries':name+'s')},
      ...values.map(r=>({value:r.value,label:r.value}))], query[name]);
  }));
  const params=[list.value,min,max], where=['edition_id = ?', 'position BETWEEN ? AND ?'];
  filters.forEach((field,i)=>{
    if (!field.value) return;
    where.push(options[i][2]+' = ?');
    params.push(field.value);
  });
  const data = await rows(
    'SELECT position, system_id, computer, manufacturer, segment_name, site_name, country, rmax, rpeak '+
    'FROM observations WHERE '+where.join(' AND ')+' ORDER BY position',params);
  return {
    fields: [list, { name: 'min', label: 'Minimum rank', value: min },
      { name: 'max', label: 'Maximum rank', value: max }, ...filters],
    submit: 'Search',
    edition: list.value,
    summary: filters.filter(f=>f.value).map(f=>f.value).join(' · '),
    caption: 'Ranks ' + min + '–' + max + ' · ' + selectedLabel(list) + ' · ' + units,
    columns: ['Rank', 'System', 'Country', 'Rmax (' + units + ')', 'Rpeak (' + units + ')'],
    numeric: [0, 3, 4],
    records: data.map(row => [row.position,
      { id: row.system_id, name: '#' + row.system_id + ' · ' + systemName(row), detail: [row.manufacturer,row.segment_name,row.site_name].join(' · '), manufacturer: row.manufacturer, segment: row.segment_name, site: row.site_name },
      row.country, power(row.rmax, scale), power(row.rpeak, scale)]),
  };
}
