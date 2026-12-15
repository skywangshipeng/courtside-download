// A continuous four-shot example, not tracking data. Metres from the centre
// of the net: sideways, down the court, height. Each return starts at contact.
const contacts = [
  [-3.4,-12.3,1.08], [3.6,12.5,1.02], [2.2,-12.1,1.14],
  [-3.8,12.4,0.96], [-2.5,-12.5,1.1]
];
const shots = [1.18,1.28,1.12,1.32].map((air, i) => ({
  from: contacts[i], to: contacts[i+1], air, rebound: 0.32
}));
const duration = shots.reduce((t,s) => t + s.air + s.rebound, 0);

function ballAt({from,to,air,rebound}, time) {
  // The bounce slows horizontal motion. Each arc has constant gravity
  // and meets the next at ground level, with a reduced upward velocity.
  const after = time > air;
  const u = after ? (time-air)/rebound : time/air;
  const t = (after ? air + (time-air)*0.72 : time) / (air + rebound*0.72);
  const height = (after ? to[2]*u : from[2]*(1-u))
    + 4.905*(after ? rebound : air)**2*u*(1-u);
  return [from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]),height];
}

const apron = [[-6.9,-14],[6.9,-14],[6.9,14],[-6.9,14]];
function camera(view) {
  const [yaw,pitch] = [[0.86,0.42],[0,0.42],[Math.PI/2,0.21]][view];
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  function project([x,y,z=0]) {
    // Accentuate vertical clearance in profile, like the iPhone side view.
    if (view === 2) z *= 2.4;
    const depth = y*cos-x*sin;
    const scale = 46/(46 + depth*Math.cos(pitch) - z*Math.sin(pitch));
    return [(x*cos+y*sin)*scale, -(depth*Math.sin(pitch)+z*Math.cos(pitch))*scale];
  }
  // Fit once per view so the camera stays fixed as the ball moves.
  const frame = [...apron, ...shots.flatMap(s=>[s.from,ballAt(s,s.air/2)])].map(project);
  const xs = frame.map(p=>p[0]), ys = frame.map(p=>p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs)-left, height = Math.max(...ys)-top;
  const scale = Math.min(846/width,420/height);
  return point => {
    const [x,y] = project(point);
    return [450+(x-left-width/2)*scale,245+(y-top-height/2)*scale];
  };
}

const projections = [0,1,2].map(camera);

function draw(canvas, view, time) {
  const ctx = canvas.getContext('2d');
  const xy = projections[view];
  ctx.clearRect(0,0,900,490);
  ctx.lineJoin = ctx.lineCap = 'round';
  function path(points, stroke, width, fill) {
    ctx.beginPath();
    points.forEach((p,i) => i ? ctx.lineTo(...xy(p)) : ctx.moveTo(...xy(p)));
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
  }
  function dot(point, radius, color, ring=0, aspect=1) {
    ctx.beginPath();
    ctx.ellipse(...xy(point),radius,radius*aspect,0,0,2*Math.PI);
    if (ring) { ctx.lineWidth=ring; ctx.strokeStyle=color; ctx.stroke(); }
    else { ctx.fillStyle=color; ctx.fill(); }
  }
  path(apron, null, 0, '#056276');
  const blue = ctx.createLinearGradient(0,40,0,460);
  blue.addColorStop(0,'#108ad4');
  blue.addColorStop(1,'#044587');
  const w = 5.485, l = 11.885, white = '#daf4ffed';
  path([[-w,-l],[w,-l],[w,l],[-w,l],[-w,-l]],white,3,blue);
  for (const sign of [-1,1]) {
    path([[sign*4.115,-l],[sign*4.115,l]],white,2);
    path([[-4.115,sign*6.4],[4.115,sign*6.4]],white,2);
    path([[0,sign*l],[0,sign*(l-0.26)]],white,2);
  }
  path([[0,-6.4],[0,6.4]],white,2);
  const tape = [[-6.1,0,1.07],[0,0,0.914],[6.1,0,1.07]];
  path([[-6.1,0],...tape,[6.1,0]],'#052137',4,'#03182bbd');
  path(tape,'#fff',4);

  for (const [i,s] of shots.entries()) {
    const end = s.air+s.rebound;
    const current = time < end || i === shots.length-1;
    const elapsed = Math.min(end,time);
    const ball = ballAt(s,elapsed);
    const arc = [s.from];
    for (let t=0.03; t<Math.min(elapsed,s.air); t+=0.03) arc.push(ballAt(s,t));
    for (let t=s.air; t<elapsed; t+=0.03) arc.push(ballAt(s,t));
    arc.push(ball);
    if (current) {
      path(arc.map(([x,y])=>[x,y]), '#051d4266', 5);
      path(arc,'#e4ff5b30',15);
    }
    path(arc,current ? '#e1fa55' : '#c9eaff6b',current ? 5 : 3);
    dot(s.from,9,'#50e5ff',4);
    if (elapsed >= s.air) {
      const bounce = ballAt(s,s.air);
      dot(bounce,9,'#cafa52');
      const pulse = (elapsed-s.air)/s.rebound;
      if (current) dot(bounce,12+pulse*29,'rgba(223,255,98,'+(1-pulse)+')',4,0.6);
    }
    if (current) {
      dot([ball[0],ball[1]],11,'#00162abf',0,0.55);
      dot(ball,28,'#ebff623d');
      dot(ball,13,'#e2ff51');
      dot(ball,13,'#fff',3);
      return i+1;
    }
    time -= end;
  }
}

export function setupFlight() {
  const panel = document.getElementById('flight');
  const canvas = panel.querySelector('canvas');
  const shot = panel.querySelector('strong');
  const play = panel.querySelector('.playback');
  const angles = panel.querySelectorAll('[aria-pressed]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let view = 0, time = 0, frame, last;
  draw(document.querySelector('.flight-card canvas'),0,1.39);

  function render() {
    const label = '第 ' + draw(canvas,view,time) + ' 拍';
    if (shot.textContent !== label) shot.textContent = label;
  }
  function tick(now) {
    time = (time + Math.max(0,now-last)/1000) % duration;
    last = now;
    render();
    frame = requestAnimationFrame(tick);
  }
  function setPlaying(playing) {
    cancelAnimationFrame(frame);
    play.classList.toggle('playing',playing);
    play.setAttribute('aria-label',playing ? '暂停' : '播放');
    if (playing) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function select(i) {
    view = i;
    angles.forEach((button,j) => button.setAttribute('aria-pressed',j===i));
    render();
  }
  angles.forEach((button,i) => button.onclick = () => select(i));
  play.onclick = () => setPlaying(!play.classList.contains('playing'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPlaying(false);
  });
  reduced.addEventListener('change', () => { if (reduced.matches) setPlaying(false); });
  return {
    start() {
      panel.hidden = false;
      time = reduced.matches ? 1.39 : 0;
      select(0);
      setPlaying(!reduced.matches);
    },
    stop() {
      setPlaying(false);
      panel.hidden = true;
    }
  };
}
