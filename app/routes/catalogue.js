import { continents } from '../queries/continents.js';
import { history } from '../queries/history.js';
import { countrySegments } from '../queries/countrySegments.js';
import { search } from '../queries/search.js';
import { compare } from '../queries/compare.js';
import { performance } from '../queries/performance.js';
import { countries } from '../queries/countries.js';
import { segments } from '../queries/segments.js';

export const catalogue = [
  { slug: 'segments', label: 'Rpeak by segment', title: 'Peak performance by segment',
    description: 'Each bar adds up the theoretical speed of 500 machines. Select a sector in the legend to hide or show it.',
    icon: 'chart-column-stacked', units: true, load: segments },
  { slug: 'continents', label: 'Continents', title: 'Systems by continent',
    description: 'Choose a list date to see which continents host the most supercomputers. Each list contains 500 machines.',
    icon: 'globe', load: continents },
  { slug: 'history', label: 'Rank history', title: 'System rank history',
    description: 'Try Summit, #179397 or 179397. For shared names or sites, choose an ID from the suggestions. A gap means the machine was not listed. The data does not say why.',
    icon: 'history', load: history },
  { slug: 'country', label: 'Country segments', title: 'Segments by country',
    description: 'Choose a country and list date. Each row counts the machines used by one sector, such as research or industry.',
    icon: 'layers', load: countrySegments },
  { slug: 'search', label: 'Advanced search', title: 'Advanced search',
    description: 'Choose an edition and ranks from 1 to 500. Combine filters, then select Search. Open a system for its history or select two or three to compare.',
    icon: 'search', units: true, load: search },
  { slug: 'compare', label: 'Rank comparison', title: 'Rank comparison',
    description: 'Compare two editions from earlier to later. A move from rank 5 to 3 is Up 2. Filter by movement or sort by the number of places gained or lost.',
    icon: 'git-compare', load: compare },
  { slug: 'performance', label: 'Performance', title: 'Performance dashboard',
    description: 'Compare theoretical speed (Rpeak) with measured speed (Rmax) for all 500 machines. Switch to year-end for one list per year.',
    icon: 'chart-line', units: true, load: performance },
  { slug: 'countries', label: 'Country comparison', title: 'Country comparison',
    description: 'Pick two countries and a date. Compare machine counts, total speed and average speed per machine.',
    icon: 'flag', units: true, load: countries },
];
