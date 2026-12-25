// An illustrative network, not a plot of individual sites.
// land.json stores longitude spans every half degree from Natural Earth 1:110m land.
const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const rad = Math.PI / 180;
const radius = 260;
const tilt = 25 * rad;
const dots = [];
const sky = document.createElement('canvas');
const stars = document.getElementById('stars');
let daylight = document.documentElement.dataset.theme === 'light';
document.addEventListener('themechange', () => {
  daylight = document.documentElement.dataset.theme === 'light';
  starfield();
});
const routes = [
  [-.1,51.5, 77,28, 90], [2,49, 103,1, 142], [13,52, 116,40, 96],
  [55,25, 139,36, 130], [13,52, 31,30, 48], [77,28, 103,1, 58],
  [31,30, 28,-26, 78], [28,-26, 103,1, 100], [2,49, -74,41, 100],
  [116,40, 103,1, 68], [13,52, -122,38, 132], [139,36, 151,-34, 64],
  [-74,41, -46,-23, 70], [-122,38, -74,41, 64], [-46,-23, -.1,51.5, 96]
];


const gold = ['#784611','#d29837','#f1cb70','#fff4ca'];
const silver = ['#46515f','#8c99a8','#d6e0ea','#ffffff'];
const copper = ['#783719','#c57247','#eca47b','#ffe3ce'];

function glow(c,x,y,r,color,opacity) {
  const gradient = c.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);
  gradient.addColorStop(.26,color+'65');
  gradient.addColorStop(1,color+'00');
  c.globalAlpha = opacity;
  c.fillStyle = gradient;
  c.fillRect(x-r,y-r,2*r,2*r);
  c.globalAlpha = 1;
}

// Keep the stars fixed to the hero while the Earth turns on scroll.
function starfield() {
  if (!stars.clientWidth) return;
  const w = stars.width = Math.min(2400, stars.clientWidth*2);
  const h = stars.height = Math.min(2400, stars.clientHeight*2);
  const c = stars.getContext('2d');
  const colors = daylight ? [gold[0],silver[0],copper[0]] : [gold[3],silver[2],copper[2],'#ffffff'];
  let seed = 141;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  for (let i=0; i<w*h/1550; i++) {
    const x=random()*w, y=random()*h, r=.35+random()**6*1.7;
    const quiet = w<1520 ? y<h*.45 : x<w*.52;
    const color = colors[i%colors.length];
    c.globalAlpha = (.15+random()*.72)*(quiet ? .32 : 1)*(daylight ? .45 : 1);
    c.fillStyle = color;
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fill();
    if (!quiet && i%83===0) {
      glow(c,x,y,17,color,.31);
      c.fillStyle = color+'bc';
      c.fillRect(x-6,y-.6,12,1.2);
      c.fillRect(x-.6,y-7,1.2,14);
    }
  }
}

function tint(gradient,stops) {
  for (const [offset,color] of stops) gradient.addColorStop(offset,color);
  return gradient;
}

// The stationary lighting, graticule and rim are cached at display resolution.
function backdrop() {
  if (sky.width === canvas.width && sky.height === canvas.height) {
    ctx.drawImage(sky,-400,-400,800,800);
    return;
  }
  sky.width = sky.height = canvas.width;
  const c = sky.getContext('2d');
  c.setTransform(sky.width/800,0,0,sky.height/800,sky.width/2,sky.height/2);
  glow(c,-159,-175,154,gold[2],.14);
  glow(c,154,166,158,copper[2],.12);
  c.fillStyle = tint(c.createRadialGradient(20,20,0,0,0,radius), [
    [0,'#030304'],[.62,'#090a0d'],[.86,'#131419'],[.978,'#222328'],[1,gold[0]]
  ]);
  c.beginPath();
  c.arc(0,0,radius,0,Math.PI*2);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = tint(c.createLinearGradient(-251,-73,251,70), [
    [0,copper[2]+'00'],[.16,gold[2]+'35'],[.34,gold[1]+'0d'],[.5,'#000000a8'],
    [.78,gold[1]+'15'],[.91,silver[2]+'26'],[1,'#00000065']
  ]);
  c.fillRect(-radius,-radius,radius*2,radius*2);
  c.strokeStyle = silver[3];
  c.globalAlpha = .075;
  c.lineWidth = .6;
  function ellipse(y,rx,ry,angle) {
    c.beginPath();
    c.ellipse(0,y,rx,ry,angle,0,Math.PI*2);
    c.stroke();
  }
  for (let k=1;k<6;k++) ellipse(0,radius*k/6,radius,.15);
  for (let k=-4;k<=4;k++) ellipse(k*53,radius*Math.cos(k*.23),72,.13);
  c.restore();
  c.strokeStyle = tint(c.createConicGradient(.58,0,0), [
    [0,copper[2]],[.05,copper[3]],[.18,copper[0]],[.33,gold[0]],[.48,gold[2]],
    [.52,gold[3]],[.62,gold[1]],[.75,silver[0]],[.92,silver[2]],[1,copper[2]]
  ]);
  for (const r of [radius,265,280,294]) {
    c.lineWidth = r===radius ? 1.8 : .7;
    c.setLineDash(r===280 ? [.9,5.4] : []);
    c.globalAlpha = r===radius ? 1 : r===280 ? .32 : .15;
    c.beginPath();
    c.arc(0,0,r,0,Math.PI*2);
    c.stroke();
  }
  for (const [theta,metal] of [[3.78,gold],[.82,copper]]) {
    const x=radius*Math.cos(theta), y=radius*Math.sin(theta);
    glow(c,x,y,63,metal[2],.46);
    glow(c,x,y,16,metal[3],.84);
  }
  ctx.drawImage(sky,-400,-400,800,800);
}

// Orthographic projection, with depth for hidden points and limb shading.
function project(lon,lat,center) {
  const a = lon*rad-center, b = lat*rad;
  const v = Math.cos(b)*Math.cos(a);
  return [radius*Math.cos(b)*Math.sin(a),
    radius*(v*Math.sin(tilt)-Math.sin(b)*Math.cos(tilt)),
    v*Math.cos(tilt)+Math.sin(b)*Math.sin(tilt)];
}

function arc([fromX,fromY,toX,toY,lift], center) {
  const [x,y,z] = project(fromX,fromY,center);
  const [u,v,w] = project(toX,toY,center);
  if (Math.max(z,w)<0 || Math.min(z,w)<-.38) return;
  const midX = (x+u)/2, midY = (y+v)/2;
  const d = Math.max(90,Math.hypot(midX,midY));
  const cx = midX + midX/d*lift, cy = midY + midY/d*lift-lift*.65;
  const light = tint(ctx.createLinearGradient(x,y,u,v), [
    [0,z>0 ? silver[3] : 'transparent'],[.5,silver[2]+'e0'],[1,w>0 ? silver[3] : 'transparent']
  ]);
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.quadraticCurveTo(cx,cy,u,v);
  ctx.lineWidth = 2.9;
  ctx.strokeStyle = '#00000036';
  ctx.stroke();
  ctx.lineWidth = 1.42;
  ctx.strokeStyle = light;
  ctx.stroke();
}

function draw() {
  const box = canvas.getBoundingClientRect();
  if (!box.width || (!reduced.matches && (box.bottom < 0 || box.top > innerHeight))) return;
  const size = Math.min(1680,Math.round(box.width*Math.max(devicePixelRatio,1.5)));
  if (canvas.width!==size) canvas.width = canvas.height = size;
  const shift = reduced.matches ? 0 : Math.min(1, Math.max(0,scrollY/(box.width*.85)));
  const center = (42-94*shift)*rad;
  ctx.setTransform(size/800,0,0,size/800,size/2,size/2);
  ctx.clearRect(-400,-400,800,800);
  backdrop();
  ctx.rotate(-.15+.24*shift);
  const tone = tint(ctx.createLinearGradient(-250,-60,250,70), [
    [0,copper[1]],[.055,gold[2]],[.18,gold[3]],[.26,gold[2]],[.43,gold[1]],[.51,gold[0]],
    [.6,gold[1]],[.73,gold[2]],[.82,silver[3]],[.94,gold[1]],[1,gold[2]]
  ]);
  // Batch similar points so the browser paints only a few gradient paths per frame.
  const layers = Array.from({length:4}, () => new Path2D());
  const cos = Math.cos(center), sin = Math.sin(center);
  for (const dot of dots) {
    const v = dot.front*cos+dot.side*sin;
    const z = v*Math.cos(tilt)+dot.up*Math.sin(tilt);
    if (z<=0) continue;
    const x = radius*(dot.side*cos-dot.front*sin);
    const y = radius*(v*Math.sin(tilt)-dot.up*Math.cos(tilt));
    const r = dot.r*(.67+.33*z);
    const path = layers[dot.layer];
    path.rect(x-r,y-r,2*r,2*r);
  }
  ctx.save();
  ctx.translate(.55,1.1);
  ctx.fillStyle = '#000000b0';
  for (const layer of layers.slice(1)) ctx.fill(layer);
  ctx.restore();
  layers.forEach((path,index) => {
    ctx.fillStyle = index ? tone : gold[2];
    ctx.globalAlpha = [.22,.8,.94,1][index];
    ctx.fill(path);
  });
  ctx.globalAlpha = 1;
  for (const route of routes) arc(route,center);
  for (const [lon,lat] of hubs) {
    const [x,y,z] = project(lon,lat,center);
    if (z<=0) continue;
    glow(ctx,x,y,29,'#ff8a4a',.65);
    glow(ctx,x,y,11,copper[3],.92);
    ctx.beginPath();
    ctx.arc(x,y,7.5,0,Math.PI*2);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = copper[2];
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,3.2,0,Math.PI*2);
    ctx.fillStyle = silver[3];
    ctx.fill();
  }
}

const hubs = [...new Map(routes.flatMap(([a,b,c,d]) => [[a,[a,b]],[c,[c,d]]])).values()];
let pending = false;
function requestDraw() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; draw(); });
}
fetch('/land.json').then(res=>res.json()).then(rows => {
  for (let lat=-88; lat<90; lat+=1) {
    const spans = rows[2*(lat+90)];
    const count = Math.round(360*Math.cos(lat*rad));
    for (let i=0; i<count; i++) {
      const lon = i*360/count-180;
      let land = false;
      for (let j=0; j<spans.length; j+=2) {
        if (lon>=spans[j] && lon<=spans[j+1]) { land=true; break; }
      }
      dots.push({
        side:Math.cos(lat*rad)*Math.sin(lon*rad), front:Math.cos(lat*rad)*Math.cos(lon*rad),
        up:Math.sin(lat*rad), r:land ? 1.88 : .83,
        layer:land ? 1+Math.floor(Math.random()*3) : 0
      });
    }
  }
  requestDraw();
}).catch(requestDraw);
new ResizeObserver(starfield).observe(stars);
addEventListener('resize',requestDraw);
document.addEventListener('sidebarresize',requestDraw);
addEventListener('scroll',() => { if (!reduced.matches) requestDraw(); },{passive:true});
reduced.addEventListener('change',requestDraw);
