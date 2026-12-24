const colors = ['#2864d8', '#20ab98', '#8c75d7', '#f3ac47', '#e66c74', '#72b8ed'];
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

function renderCharts() {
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
      spanGaps: false,
    }));
    new Chart(canvas, {
      type: plot.type,
      data: { labels: plot.labels, datasets },
      options: {
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: {
            stacked: !!plot.stacked, grid: { display: false }, border: { display: false },
            ticks: { color: '#58687d', maxRotation: 0, maxTicksLimit: 10, padding: 9 },
          },
          y: {
            stacked: !!plot.stacked, reverse: !!plot.rank, beginAtZero: !plot.rank,
            min: plot.rank ? 1 : undefined,
            max: plot.rank ? Math.min(500, Math.ceil(Math.max(...datasets[0].data) / 10) * 10) : undefined,
            grid: { color: '#e9edf3' }, border: { display: false },
            ticks: { maxTicksLimit: 6, precision: plot.rank ? 0 : undefined,
              color: '#58687d', callback: value => compact.format(value) },
          },
        },
        plugins: {
          legend: { display: datasets.length > 1, position: 'bottom', labels: {
            usePointStyle: true, pointStyle: 'circle', boxHeight: 7, boxWidth: 7,
            padding: 16, color: '#344863', font: { family: 'DM Sans', size: 12 },
          } },
          tooltip: { padding: 12, callbacks: {
            label: item => item.dataset.label + ': ' + item.raw.toLocaleString('en-US', { maximumFractionDigits: 4 }),
          } },
        },
      },
    });
  }
}

document.addEventListener('click', event => {
  const menu = event.target.closest('#menu');
  if (menu) menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
});

document.addEventListener('htmx:beforeSwap', event => {
  if (event.detail.xhr.status === 422) {
    event.detail.shouldSwap = true;
    event.detail.isError = false;
  }
});

function connectionError() {
  document.getElementById('message').textContent = 'Could not load this report. Please try again.';
}
document.addEventListener('htmx:responseError', connectionError);
document.addEventListener('htmx:sendError', connectionError);
document.addEventListener('htmx:beforeCleanupElement', event => {
  const element = event.detail.elt;
  if (element instanceof HTMLCanvasElement) Chart.getChart(element)?.destroy();
});
document.addEventListener('htmx:afterSettle', renderCharts);
document.addEventListener('htmx:historyRestore', renderCharts);
document.fonts.ready.then(renderCharts);
