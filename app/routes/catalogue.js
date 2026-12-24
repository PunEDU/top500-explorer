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
    description: 'Total theoretical peak performance across all 18 TOP500 editions.',
    icon: 'chart-column-stacked', units: true, load: segments },
  { slug: 'continents', label: 'Continents', title: 'Systems by continent',
    description: 'Compare the number of listed systems across continents in one edition.',
    icon: 'globe', load: continents },
  { slug: 'history', label: 'Rank history', title: 'System rank history',
    description: 'Follow one system across all 18 editions. Gaps indicate editions without a ranking.',
    icon: 'history', load: history },
  { slug: 'country', label: 'Country segments', title: 'Segments by country',
    description: 'See how the systems in a selected country are distributed across sectors.',
    icon: 'layers', load: countrySegments },
  { slug: 'search', label: 'Rank search', title: 'Search by rank',
    description: 'Both endpoints are included. Select a system to open its ranking history.',
    icon: 'search', units: true, load: search },
  { slug: 'compare', label: 'Rank comparison', title: 'Rank comparison',
    description: 'Compare any two editions. Movement is measured from the earlier list to the later one.',
    icon: 'git-compare', load: compare },
  { slug: 'performance', label: 'Performance', title: 'Performance dashboard',
    description: 'Compare theoretical peak (Rpeak) with measured performance (Rmax) for all 500 systems.',
    icon: 'chart-line', units: true, load: performance },
  { slug: 'countries', label: 'Country comparison', title: 'Country comparison',
    description: 'Compare system counts, totals and per-system averages in the same edition.',
    icon: 'flag', units: true, load: countries },
];
