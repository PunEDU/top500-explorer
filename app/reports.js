import { rows } from './db.js';

export class InputError extends Error {}

// Summit's ID is also used by the Home walkthrough. Keep the source hardware text intact.
const aliases = new Map([[179397, 'Summit']]);
export const systemName = row => [aliases.get(Number(row.system_id)), row.computer].filter(Boolean).join(' · ');
export const selectedLabel = field => field.options.find(item => String(item.value) === field.value).label;

export const month = date => {
  const [year, value] = date.split('-');
  return (value === '06' ? 'Jun ' : 'Nov ') + year;
};

const numeric = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });
export const format = value => value == null ? 'N/A' : numeric.format(value);

export function select(name, label, options, selected) {
  const value = selected ?? String(options[0].value);
  if (!options.some(option => String(option.value) === value)) {
    throw new InputError('Choose a valid ' + label.toLowerCase() + '.');
  }
  return { name, label, options, value };
}

export async function edition(query, name = 'edition', label = 'Edition', offset = 0) {
  const lists = await rows('SELECT edition_id, published FROM editions ORDER BY published DESC');
  const options = lists.map(item => ({ value: item.edition_id, label: month(item.published) }));
  return select(name, label, options, query[name] ?? String(options[offset].value));
}

export function searchLink(edition, filters = {}) {
  return '/search?' + new URLSearchParams({ edition, min: 1, max: 500, ...filters });
}

export const power = (value, scale) => value == null ? null : Number(value) / scale;

export async function country(query, name = 'country', label = 'Country', initial = 'United States') {
  const options = await rows('SELECT country AS value, country AS label FROM countries ORDER BY country');
  return select(name, label, options, query[name] ?? initial);
}
