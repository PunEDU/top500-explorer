const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

function palette() {
  const light = document.documentElement.dataset.theme === 'light';
  const styles = getComputedStyle(document.documentElement);
  return {
    colors: light ? ['#946312','#526678','#a74f2b','#247768','#873b5d','#645793']
                  : ['#f1cb70','#c1d1e2','#e68e60','#72b9a8','#d988a6','#aa96da'],
    ticks: styles.getPropertyValue('--muted').trim(),
    grid: styles.getPropertyValue('--border').trim(),
    legend: light ? '#414144' : '#d4d6da'
  };
}

document.addEventListener('themechange', () => {
  const {colors, ticks, grid, legend} = palette();
  for (const canvas of document.querySelectorAll('[data-plot]')) {
    const chart = Chart.getChart(canvas);
    if (!chart) continue;
    chart.data.datasets.forEach((series, i) => {
      series.backgroundColor = series.borderColor = colors[i % colors.length];
    });
    const {x, y} = chart.options.scales;
    x.ticks.color = y.ticks.color = ticks;
    y.grid.color = grid;
    chart.options.plugins.legend.labels.color = legend;
    chart.update('none');
  }
});

function renderCharts() {
  const {colors, ticks, grid, legend} = palette();
  for (const table of document.querySelectorAll('.table-wrap')) {
    table.closest('.panel').classList.toggle('wide', table.scrollWidth > table.clientWidth);
  }
  for (const canvas of document.querySelectorAll('[data-plot]')) {
    if (Chart.getChart(canvas)) continue;
    const plot = JSON.parse(canvas.dataset.plot);
    const line = plot.type === 'line';
    const datasets = plot.series.map((series, index) => ({
      ...series,
      backgroundColor: colors[index % colors.length],
      borderColor: colors[index % colors.length],
      borderWidth: line ? 2.5 : 0,
      borderRadius: line ? 0 : 4,
      maxBarThickness: 42,
      pointRadius: 3.5,
      pointHoverRadius: 5,
      // Leave room for the entire marker when a system reaches rank 1.
      clip: line ? 7 : 0,
      spanGaps: false,
    }));
    new Chart(canvas, {
      type: plot.type,
      data: { labels: plot.labels, datasets },
      options: {
        maintainAspectRatio: false,
        animation: false,
        onHover(event,hits) {
          canvas.style.cursor=hits.length && (plot.links||plot.series[0].links) ? 'pointer' : '';
        },
        onClick(event,hits,chart){
          const point=chart.getElementsAtEventForMode(event,'nearest',{intersect:true},false)[0];
          if (!point) return;
          const url=(plot.links||plot.series[point.datasetIndex].links)?.[point.index];
          if (url) location.assign(url+(new URLSearchParams(location.search).get('unit')==='tf'?'&unit=tf':''));
        },
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: {
            stacked: !!plot.stacked, grid: { display: false }, border: { display: false },
            ticks: { color: ticks, maxRotation: 0, maxTicksLimit: 10, autoSkipPadding: 16, padding: 9 },
          },
          y: {
            stacked: !!plot.stacked, reverse: !!plot.rank, beginAtZero: !plot.rank,
            min: plot.rank ? 1 : undefined,
            max: plot.rank ? Math.min(500, Math.ceil(Math.max(...datasets[0].data) / 10) * 10) : undefined,
            grid: { color: grid }, border: { display: false },
            ticks: { maxTicksLimit: 6, precision: plot.rank ? 0 : undefined,
              color: ticks, callback: value => compact.format(value) },
          },
        },
        plugins: {
          legend: { display: datasets.length > 1, position: 'bottom', labels: {
            usePointStyle: true, pointStyle: 'circle', boxHeight: 7, boxWidth: 7,
            padding: 16, color: legend, font: { family: 'DM Sans', size: 12 },
          } },
          tooltip: { padding: 12, callbacks: {
            label: item => item.dataset.label + ': ' + (item.raw?.toLocaleString('en-US', { maximumFractionDigits: 4 }) ?? 'N/A'),
          } },
        },
      },
    });
  }
}

document.addEventListener('htmx:beforeSwap', event => {
  if (event.detail.xhr.status === 422) {
    event.detail.shouldSwap = true;
    event.detail.isError = false;
  }
});

function pending(message) {
  document.getElementById('results').hidden = true;
  document.getElementById('message').textContent = message;
}

// Keep the form mounted while HTMX replaces only results. A later edit wins
// even if an earlier request is still in flight.
document.addEventListener('input', event => {
  if (!event.target.matches('.search #filters :is(select, input[type=number]), .history input[name=system]')) return;
  htmx.trigger(document.getElementById('report'), 'htmx:abort');
  pending('Select ' + event.target.form.querySelector('.apply').textContent + ' to apply your changes.');
});
document.addEventListener('htmx:beforeRequest', () => pending(''));
document.addEventListener('htmx:afterSwap', event => {
  const results = document.getElementById('results');
  const submitted = event.detail.requestConfig?.triggeringEvent?.type === 'submit';
  const heading = results.querySelector('#result-title');
  if (submitted && document.body.matches('.search, .history')) {
    const target = results.querySelector('.notice') || (document.body.matches('.history')
      ? results.querySelector('.summary') : heading);
    target?.focus();
  }
});
function connectionError() {
  pending('Could not load this report. Please try again.');
}
document.addEventListener('htmx:responseError', connectionError);
document.addEventListener('htmx:sendError', connectionError);
document.addEventListener('htmx:beforeCleanupElement', event => {
  const element = event.detail.elt;
  if (element instanceof HTMLCanvasElement) Chart.getChart(element)?.destroy();
});
document.addEventListener('htmx:afterSettle', renderCharts);
document.addEventListener('htmx:historyRestore', renderCharts);
window.addEventListener('resize', renderCharts);
document.addEventListener('sidebarresize', renderCharts);
document.fonts.ready.then(renderCharts);

// Ensure keyboard focus clears the sticky column headings and the viewport edges.
document.addEventListener('focusin', event => {
  const link = event.target.closest('a[data-system],input[data-pick]');
  if (!link || !link.matches(':focus-visible')) return;
  const box = link.getBoundingClientRect();
  const wrap = link.closest('.table-wrap');
  const top = Math.max(0, document.querySelector('.tray:not([hidden])')?.getBoundingClientRect().bottom || 0, wrap.querySelector('th').getBoundingClientRect().bottom);
  const bottom = Math.min(innerHeight, wrap.getBoundingClientRect().bottom);
  if (box.top < top + 6 || box.bottom > bottom - 6) {
    link.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
});

// Keep the return point on this browser history entry, independent of other searches.
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-system]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const wrap = link.closest('.table-wrap');
  const position = { id: link.dataset.system, top: wrap.scrollTop, left: wrap.scrollLeft, y: scrollY };
  history.replaceState({ ...history.state, position }, '');
});
async function restoreSelection() {
  const position = history.state?.position;
  if (!position) return;
  await document.fonts.ready;
  if (position.compare) {
    const wrap = document.querySelector('#results .table-wrap');
    if (!wrap) return;
    wrap.scrollTo(position.left,position.top);
    window.scrollTo(0,position.y);
    document.getElementById('compare-selected')?.focus({preventScroll:true});
    return;
  }
  const link = document.querySelector('a[data-system="' + CSS.escape(position.id) + '"]');
  if (!link) return;
  const wrap = link.closest('.table-wrap');
  wrap.scrollTo(position.left, position.top);
  window.scrollTo(0, position.y);
  link.focus({ preventScroll: true });
  link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
window.addEventListener('pageshow', restoreSelection);
document.addEventListener('htmx:historyRestore', restoreSelection);

document.addEventListener('click', event => {
  if (!event.target.matches('.clear-filters')) return;
  const form=event.target.form;
  for(const key of ['country','manufacturer','segment','continent'])form.elements[key].value='';
  form.elements.min.value=1;
  form.elements.max.value=500;
  form.requestSubmit();
});
