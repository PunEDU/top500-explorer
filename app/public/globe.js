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
let daylight = document.documentElement.dataset.theme === 'light';
document.addEventListener('themechange', () => {
  daylight = document.documentElement.dataset.theme === 'light';
  sky.width = 0;
  requestDraw();
});
const routes = [
  [-.1,51.5, 77,28, 90], [2,49, 103,1, 142], [13,52, 116,40, 96],
  [55,25, 139,36, 130], [13,52, 31,30, 48], [77,28, 103,1, 58],
  [31,30, 28,-26, 78], [28,-26, 103,1, 100], [2,49, -74,41, 100],
  [116,40, 103,1, 68], [13,52, -122,38, 132], [139,36, 151,-34, 64],
  [-74,41, -46,-23, 70], [-122,38, -74,41, 64], [-46,-23, -.1,51.5, 96]
];

function glow(x, y, size, color) {
  const ramp = ctx.createRadialGradient(x,y,0,x,y,size);
  ramp.addColorStop(0,color);
  // Fade toward the same hue so pale backgrounds don't get a gray halo.
  ramp.addColorStop(1, color.slice(0,7) + '00');
  ctx.fillStyle = ramp;
  ctx.fillRect(x-size,y-size,2*size,2*size);
}

function circle(x,y,r,color) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle = color;
  ctx.fill();
}

function backdrop() {
  if (sky.width === canvas.width && sky.height === canvas.height) {
    ctx.drawImage(sky,-400,-400,800,800);
    return;
  }
  let seed = 7293;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  glow(-95,-76,310,daylight ? '#5595ff5c' : '#2c7aff91');
  glow(136,68,280,daylight ? '#8e6aff52' : '#613aff8a');
  for (let i=0; i<1400; i++) {
    const a = random()*Math.PI*2;
    const r = radius + Math.pow(random(),1.5)*134;
    ctx.globalAlpha = random() * (394-r)/170;
    circle(r*Math.cos(a),r*Math.sin(a),random()**4*1.35+.25,daylight ? '#4c64d4' : '#98c6ff');
  }
  ctx.globalAlpha = 1;
  const sea = ctx.createRadialGradient(32,50,15,0,0,radius);
  const stops = daylight
    ? [[0,'#fafcff'],[.68,'#e0eeff'],[.91,'#bbd6ff'],[.98,'#98bfff'],[1,'#fff']]
    : [[0,'#080f2a'],[.68,'#0c1941'],[.91,'#112960'],[.98,'#204994'],[1,'#75baff']];
  for (const [offset,color] of stops) {
    sea.addColorStop(offset,color);
  }
  circle(0,0,radius,sea);
  ctx.save();
  ctx.clip();
  glow(-140,-190,255,daylight ? '#ffffffde' : '#196bfcc9');
  glow(202,100,235,daylight ? '#9b85ff66' : '#591ae499');
  glow(-87,195,270,daylight ? '#4c81db66' : '#03081cde');
  ctx.restore();
  sky.width = sky.height = canvas.width;
  sky.getContext('2d').drawImage(canvas,0,0);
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
  const light = ctx.createLinearGradient(x,y,u,v);
  light.addColorStop(0, z>0 ? (daylight ? '#2445be' : '#b7eaff') : 'transparent');
  light.addColorStop(.5, daylight ? '#3356dcbe' : '#689aff9c');
  light.addColorStop(1, w>0 ? (daylight ? '#6644c8' : '#dacbff') : 'transparent');
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.quadraticCurveTo(cx,cy,u,v);
  ctx.lineWidth = 1.25;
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
  const tone = ctx.createLinearGradient(-225,-135,215,125);
  const landColors = daylight ? ['#0061ae','#164fd2','#3243c1','#6726bb']
                              : ['#91efff','#488fff','#557cff','#bb86ff'];
  landColors.forEach((color, i) => tone.addColorStop(i/3, color));
  ctx.fillStyle = tone;
  // Batch similar points so the browser paints only a few gradient paths per frame.
  const layers = Array.from({length:6}, () => new Path2D());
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
  layers.forEach((path,index) => {
    ctx.globalAlpha = [.1,.17,.55,.68,.81,.94][index];
    ctx.fill(path);
  });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = daylight ? 'source-over' : 'lighter';
  for(const route of routes) arc(route,center);
  for (const [lon,lat] of hubs) {
    const [x,y,z] = project(lon,lat,center);
    if(z<=0) continue;
    glow(x,y,26,daylight ? '#477cff95' : '#367fff');
    glow(x,y,11,daylight ? '#2542c6' : '#86deff');
    circle(x,y,3.4,'white');
    ctx.lineWidth = .9;
    ctx.strokeStyle = daylight ? '#2048b8' : '#96cbff9c';
    ctx.beginPath();
    ctx.arc(x,y,8,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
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
        up:Math.sin(lat*rad), r:land ? 1.29 : .78,
        layer:land ? 2+Math.floor(Math.random()*4) : i%2
      });
    }
  }
  requestDraw();
}).catch(requestDraw);
addEventListener('resize',requestDraw);
document.addEventListener('sidebarresize',requestDraw);
addEventListener('scroll',() => { if (!reduced.matches) requestDraw(); },{passive:true});
reduced.addEventListener('change',requestDraw);
