import { csvData, encode } from './csv.js';
import { systems } from './queries/systems.js';
import { world } from './queries/world.js';
import express from 'express';
import { rows } from './db.js';
import { catalogue } from './routes/catalogue.js';
import { InputError, format, month } from './reports.js';

const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use('/icons', express.static('node_modules/lucide-static/icons'));
app.use('/sans', express.static('node_modules/@fontsource/dm-sans/files'));
app.use('/mono', express.static('node_modules/@fontsource/ibm-plex-mono/files'));
app.use('/htmx', express.static('node_modules/htmx.org/dist'));
app.use('/chart', express.static('node_modules/chart.js/dist'));

for (const pkg of ['d3-array','d3-geo','topojson-client']) {
  app.use('/vendor/' + pkg, express.static('node_modules/' + pkg + '/dist'));
}
app.get('/countries.json', (req,res) => res.sendFile('node_modules/world-atlas/countries-50m.json', { root: process.cwd() }));

app.get('/api/world', async (req, res) => res.json(await world()));

app.get('/health', async (req, res) => {
  const [{ n }] = await rows('SELECT COUNT(*) AS n FROM rankings');
  res.status(n === 9000 ? 200 : 503).json({ entries: n });
});

function display(query) {
  const unit = query.unit === 'tf' ? 'tf' : 'raw';
  return {unit, scale:unit==='tf'?1000:1, units:unit==='tf'?'Estimated TFlop/s':'Source values'};
}

app.get('/exports/:slug.csv',async(req,res,next)=>{
  try {
    const rows=await csvData(req.params.slug,req.query,display(req.query));
    res.attachment('top500-'+req.params.slug+'.csv').type('text/csv').send(encode(rows));
  }catch(error){
    if(error instanceof InputError)return res.status(422).type('text').send(error.message);
    next(error);
  }
});

app.get('/systems/compare',async(req,res,next)=>{
  const context={catalogue, page:catalogue.find(item=>item.slug==='search'), format, ...display(req.query)};
  try {
    res.render('systems',{...context,report:await systems(req.query,context)});
  } catch(error) {
    if(!(error instanceof InputError))return next(error);
    res.status(422).render('systems',{...context,report:{warning:error.message}});
  }
});

app.get('/:slug', async (req, res, next) => {
  const page = catalogue.find(item => item.slug === req.params.slug);
  if (!page) return next();
  const context = { page, catalogue, format, month, ...display(req.query) };
  let report;
  try {
    report = await page.load(req.query, context);
  } catch (error) {
    if (!(error instanceof InputError)) return next(error);
    // Rebuild the controls for direct links, retaining rejected input for correction.
    // Never send default charts or rows alongside an error.
    const { fields, submit } = await page.load({}, context);
    for (const field of fields || []) {
      const input = req.query[field.name];
      if (typeof input !== 'string') continue;
      field.value = input;
      if (field.options && !field.options.some(item => String(item.value) === input)) {
        field.options.unshift({ value: input, label: 'Invalid selection (' + input + ')' });
      }
    }
    report = { fields, submit, warning: error.message };
    res.status(422).set('HX-Push-Url', 'false');
  }
  res.vary('HX-Request').vary('HX-Target');
  const fragment = req.get('HX-Target') === 'results' ? 'results' : 'report';
  res.render(req.get('HX-Request') ? fragment : 'page', { ...context, report });
});

app.get('/', async (req, res) => {
  const [stats] = await rows(`
    SELECT COUNT(DISTINCT system_id) AS systems, COUNT(DISTINCT country) AS countries,
           COUNT(DISTINCT edition_id) AS editions, COUNT(*) AS entries,
           MIN(published) AS oldest, MAX(published) AS newest
    FROM observations`);
  const example = await rows(`
    SELECT e.published, r.position FROM editions e
    LEFT JOIN rankings r ON e.edition_id = r.edition_id AND r.system_id = 179397
    ORDER BY e.published`);
  res.render('home', { catalogue, stats, example, format, month });
});
app.use((req, res) => res.status(404).send('Report not found. <a href="/">Open the explorer</a>'));
app.use((error, req, res, next) => {
  console.error(error.message);
  res.status(503).send('The database is unavailable. Please refresh the report.');
});
const port = Number(process.env.WEB_PORT || 3000);
app.listen(port, () => console.log('TOP500 Explorer is listening on port ' + port));
