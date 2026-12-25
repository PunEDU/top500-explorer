// Rows arrive in descending order with alphabetical ties. Keep that rank even for declines.
export function ranking(rows, declines) {
  const ordered=declines
    ? rows.filter(r=>r.value<0).sort((a,b)=>a.value-b.value || a.country.localeCompare(b.country))
    : rows.filter(r=>r.value!=null);
  return ordered.slice(0,10);
}

export function describeSelection(rows, top, selected, format, race, declines) {
  const title=declines?'Biggest declines':'Top 10 countries';
  if (!selected) return race?title:'All countries';
  const parts=[selected.country, format(selected.value,true)];
  if (selected.value!=null) {
    parts.push('Rank '+(rows.indexOf(selected)+1)+' of '+rows.filter(r=>r.value!=null).length);
  }
  if (race) {
    if (declines) parts.push(top.includes(selected)?'Decline #'+(top.indexOf(selected)+1):'Outside biggest declines');
    else if (!top.includes(selected)) parts.push(selected.value==null?'Unranked':'Outside top 10');
  }
  return parts.join(' · ');
}

export function axisLimit(max) {
  const step=10 ** (Math.floor(Math.log10(max || 1))-1);
  return Math.ceil(max/step)*step;
}
