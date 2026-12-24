// The bubble name on the first screen. One canvas, no libraries.
// If anything here fails, the still picture underneath stays in place.
const hero = document.getElementById('summary');
const box = document.getElementById('name');
const still = box.querySelector('img');
const layers = [...hero.querySelectorAll('[data-depth]')];
const boot = window.FF || { report() {}, ready() {}, light() { return false; } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const WORD = 'farhan', GAP = 0.035, HW = 0.205;
const LIFT = [-0.016, 0.024, -0.012, 0, 0.02, -0.016], TURN = [2, -2, 2, -1.5, 2, -2];
const VIEW = { x0: -0.5, x1: 7.195, y0: -0.755, y1: 2.075 };

const VERT = `#version 300 es
in vec2 q; uniform vec4 uView,uBox; uniform vec2 uAt,uShift; uniform float uTurn; uniform vec2 uScale;
out vec2 vG,vW;
void main(){ vG=mix(uBox.xy,uBox.zw,q); vec2 c=vec2(uBox.x+uBox.z,0.74)*.5; vec2 p=(vG-c)*uScale; float s=sin(uTurn),k=cos(uTurn);
 vW=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+c+uAt+uShift; gl_Position=vec4((vW-uView.xy)/(uView.zw-uView.xy)*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 vG,vW; out vec4 o; uniform sampler2D uField,uBack; uniform vec4 uTile,uView; uniform float uTurn; uniform vec3 uTouch; uniform vec2 uLight;
vec4 field(){ return texture(uField,(uTile.xy+(vG+uTile.z)*uTile.w)/vec2(textureSize(uField,0))); }`;
const SHADE = HEAD + `
void main(){ float d=field().w; float a=smoothstep(.36,-.2,d); o=vec4(.33,.40,.72,1.)*(a*a*.22); }`;
const BODY = HEAD + `
vec3 ramp(float t,vec3 a,float ta,vec3 b,float tb,vec3 c,float tc,vec3 e,float te,vec3 f){ return t<ta?mix(a,b,t/ta):t<tb?mix(b,c,(t-ta)/(tb-ta)):t<tc?mix(c,e,(t-tb)/(tc-tb)):mix(e,f,clamp((t-tc)/(te-tc),0.,1.)); }
vec3 hue(float t){ return ramp(clamp(t,0.,1.),vec3(.498,.373,.933),.30,vec3(.290,.663,.941),.55,vec3(.133,.847,.878),.82,vec3(.475,.937,.714),1.,vec3(.776,.976,.549)); }
vec3 env(float t){ return ramp(t,vec3(1.),.42,vec3(.965,.984,1.),.60,vec3(.769,.894,.984),.999,vec3(.549,.576,.918),1.,vec3(.549,.576,.918)); }
float glint(vec2 n,vec2 c,vec2 s,float r,float soft){ float k=cos(r),m=sin(r); vec2 p=n-c; p=vec2(p.x*k+p.y*m,-p.x*m+p.y*k); float e=min(s.x,s.y)*.7; vec2 q=abs(p)-s+e; return 1.-smoothstep(-soft,soft,length(max(q,0.))+min(max(q.x,q.y),0.)-e); }
void main(){
 vec4 f=field(); float w=fwidth(f.w)*.75, a=smoothstep(w,-w,f.w); if(a<=0.) discard;
 float phi=max(f.x,1e-5); vec3 n=normalize(vec3(-.8*f.yz,sqrt(phi)));
 float s=sin(uTurn),k=cos(uTurn); n.xy=vec2(n.x*k-n.y*s,n.x*s+n.y*k);
 vec2 d=vW-uTouch.xy; float dent=exp(-dot(d,d)/.085)*uTouch.z; n=normalize(vec3(n.xy-d*dent*2.6,n.z));
 float nx=n.x,ny=-n.y,nz=n.z, th=min(1.6*sqrt(phi)/.25,1.), fr=1.-nz;
 float wide=uView.z-uView.x; vec2 tall=vec2(1.,-1.)/(uView.zw-uView.xy);
 vec2 at=vec2(vW.x-uView.x,uView.w-vW.y)/(uView.zw-uView.xy), push=vec2(nx,ny)*.29*th/(uView.zw-uView.xy);
 vec3 ref=vec3(texture(uBack,at-push*.95).r,texture(uBack,at-push).g,texture(uBack,at-push*1.05).b);
 vec3 tint=hue(vW.x/6.695+nx*.16+ny*.10+dent*.05);
 float light=clamp(-nx*.45-ny*.75+nz*.45,0.,1.), F=clamp(.05+.95*pow(fr,2.3),0.,1.);
 vec3 c=ref*pow(tint,vec3(.52*(.5+.7*th)))*.97+tint*.11*(.35+.65*light);
 c+=(tint*.55+.45)*smoothstep(.35,.95,clamp(nx*.5+ny*.8,0.,1.))*(1.-pow(fr,6.))*.42;
 c=mix(c,env((1.-2.*nz*ny)*.5),F*.8);
 vec2 m=vec2(nx,ny)-uLight*.09;
 c=mix(c,vec3(1.),glint(m,vec2(-.42,-.50),vec2(.20,.075),-.62,.02)*.95);
 c=mix(c,vec3(1.),glint(m,vec2(-.67,-.17),vec2(.04,.035),-1.,.02)*.8);
 c=mix(c,vec3(1.),glint(m,vec2(.55,.62),vec2(.20,.022),-.75,.03)*.5);
 c=mix(c,vec3(1.),smoothstep(.80,.97,fr)*.3);
 o=vec4(clamp(c,0.,1.)*a,a); }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x);
  }
  gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
const shape = () => new Promise((ok, no) => {
  const w = new Worker(new URL('field.worker.js', import.meta.url));
  w.onerror = no;
  w.onmessage = ({ data }) => { if (data.done) { w.terminate(); ok(data); } else boot.report('shape', data.progress); };
});
const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; }));

async function start() {
  const pictures = layers.map((l) => l.querySelector('img'));
  pictures.forEach((p) => loaded(p).then(() => boot.report('pictures', 1 / pictures.length, true)));
  document.fonts.ready.then(() => boot.report('type', 1));
  if (calm.matches) { await Promise.all([...pictures, still].map(loaded)); boot.ready(); return; }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !/[?&]gl=force/.test(location.search) });
  if (!gl) { await Promise.all([...pictures, still].map(loaded)); boot.ready(); return; }

  const [f] = await Promise.all([shape(), ...pictures.map(loaded)]);
  if (boot.light()) return;
  const shade = program(gl, VERT, SHADE), body = program(gl, VERT, BODY);
  boot.report('engine', 0.5);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; };
  tex(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, f.W, f.H, 0, gl.RGBA, gl.FLOAT, f.data);
  tex(1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let x = 0;
  const letters = [...WORD].map((ch, i) => {
    const g = f.boxes[ch], at = x + HW; x += g.adv + 2 * HW + GAP;
    return { i, at, y: LIFT[i], turn: TURN[i] * Math.PI / 180, mid: at + g.adv / 2, tile: [g.x, 0, f.PAD, f.RES], box: [-f.PAD, -f.PAD, g.w / f.RES - f.PAD, g.h / f.RES - f.PAD], dx: 0, dy: 0, da: 0, vx: 0, vy: 0, va: 0 };
  });

  // What the glass sees: the sky and clouds behind it, small and soft.
  const back = document.createElement('canvas'); back.width = 160; back.height = 59;
  const pen = back.getContext('2d'), soft = document.createElement('canvas'), soften = soft.getContext('2d');
  let rect = box.getBoundingClientRect(), scale = Math.min(devicePixelRatio || 1, 2);
  const paint = () => {
    const H = hero.getBoundingClientRect(), c = canvas.getBoundingClientRect(), k = back.width / c.width;
    const css = getComputedStyle(hero), g = pen.createLinearGradient(0, (H.top - c.top) * k, 0, (H.bottom - c.top) * k);
    [['--sky-1', 0], ['--sky-2', 0.35], ['--sky-3', 0.62], ['--ground', 1]].forEach(([n, t]) => g.addColorStop(t, css.getPropertyValue(n).trim()));
    pen.fillStyle = g; pen.fillRect(0, 0, back.width, back.height); pen.imageSmoothingQuality = 'high';
    for (const p of pictures.slice(0, 2)) { const r = p.getBoundingClientRect(); if (p.naturalWidth) pen.drawImage(p, (r.left - c.left) * k, (r.top - c.top) * k, r.width * k, r.height * k); }
    // shrink and stretch it twice: a cheap, wide blur, so cloud edges do not cut through the letters
    for (const [w, h] of [[40, 15], [20, 7]]) { soft.width = w; soft.height = h; soften.imageSmoothingQuality = 'high'; soften.drawImage(back, 0, 0, w, h); pen.globalAlpha = 0.7; pen.drawImage(soft, 0, 0, back.width, back.height); pen.globalAlpha = 1; }
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, back);
  };
  const size = () => {
    rect = box.getBoundingClientRect();
    const u = rect.width / 6.695;
    canvas.width = Math.round((VIEW.x1 - VIEW.x0) * u * scale); canvas.height = Math.round((VIEW.y1 - VIEW.y0) * u * scale);
    gl.viewport(0, 0, canvas.width, canvas.height); paint();
  };

  const aim = { x: 3.3, y: 0.6, on: 0 }, touch = { x: 3.3, y: 0.6, z: 0 }, lean = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  const view = [VIEW.x0, VIEW.y0, VIEW.x1, VIEW.y1];
  const draw = () => {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const pass of [shade, body]) {
      gl.useProgram(pass.p); gl.uniform4fv(pass.u.uView, view); gl.uniform1i(pass.u.uField, 0);
      if (pass === body) { gl.uniform1i(pass.u.uBack, 1); gl.uniform3f(pass.u.uTouch, touch.x, touch.y, touch.z); gl.uniform2f(pass.u.uLight, lean.x, lean.y); }
      for (const l of letters) {
        gl.uniform4fv(pass.u.uTile, l.tile); gl.uniform4fv(pass.u.uBox, l.box);
        gl.uniform2f(pass.u.uAt, l.at, l.y); gl.uniform1f(pass.u.uTurn, l.turn + l.da);
        const sh = pass === shade;
        gl.uniform2f(pass.u.uShift, l.dx + (sh ? 0.045 : 0), l.dy - (sh ? 0.247 : 0));
        const squash = Math.max(-0.05, Math.min(0.05, l.vy * 0.02)); gl.uniform2f(pass.u.uScale, 1 - squash, 1 + squash);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  };
  const move = (dt, t) => {
    const e = 1 - Math.exp(-dt * 7);
    touch.x += (aim.x - touch.x) * e * 1.4; touch.y += (aim.y - touch.y) * e * 1.4; touch.z += (aim.on - touch.z) * e;
    lean.x += (goal.x - lean.x) * e * 0.5; lean.y += (goal.y - lean.y) * e * 0.5;
    for (const l of letters) {
      const ax = l.mid - aim.x, ay = 0.5 - aim.y, near = Math.exp(-(ax * ax + ay * ay) / 0.9) * aim.on;
      const tx = ax * near * 0.09, ty = ay * near * 0.09 + Math.sin(t * 0.9 + l.i * 0.9) * 0.012, ta = -ax * near * 0.07;
      l.vx += ((tx - l.dx) * 90 - l.vx * 9) * dt; l.vy += ((ty - l.dy) * 90 - l.vy * 9) * dt; l.va += ((ta - l.da) * 80 - l.va * 8) * dt;
      l.dx += l.vx * dt; l.dy += l.vy * dt; l.da += l.va * dt;
    }
    layers.forEach((p) => { const d = +p.dataset.depth; p.style.transform = `translate3d(${(-lean.x * d).toFixed(2)}px,${(-lean.y * d * 0.5).toFixed(2)}px,0)`; });
  };

  let live = false, seen = true, last = 0, slow = 0, count = 0, bad = 0, good = 0, retries = 2, frame = 0, gone = false;
  const giveUp = () => { gone = true; live = false; cancelAnimationFrame(frame); document.documentElement.classList.remove('gl'); };
  const tick = (now) => {
    if (!live) return;
    const gap = now - last; last = now;
    move(Math.min(gap, 34) / 1000, now / 1000); draw();
    if (gap < 250) { slow += gap > 24; count++; }
    if (count === 60) { // sharpness steps down only when slow frames persist, and steps back up when they stop
      const rough = slow > 30; slow = count = 0; bad = rough ? bad + 1 : 0; good = rough ? 0 : good + 1;
      if (bad >= 2 && scale > floor) { scale = Math.max(floor, scale * 0.75); bad = 0; size(); } else if (bad >= 5) { giveUp(); return; } else if (good >= 4 && scale < best && retries) { retries--; good = 0; scale = Math.min(best, scale / 0.75); size(); }
    }
    frame = requestAnimationFrame(tick);
  };
  const wake = () => { const on = seen && !document.hidden && !gone && !calm.matches; if (on && !live) { live = true; last = performance.now(); slow = count = 0; frame = requestAnimationFrame(tick); } else if (!on) { live = false; cancelAnimationFrame(frame); } hero.classList.toggle('asleep', !on); };

  box.append(canvas); size(); boot.report('engine', 1);
  // Warm up behind the loading screen, and choose a resolution the device can hold.
  const dot = new Uint8Array(4);
  const best = scale, floor = Math.min(1, best), costs = [];
  for (let i = 0; i < 8; i++) {
    const t = performance.now(); move(0.016, i * 0.016); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    if (i > 2) costs.push(performance.now() - t);
    boot.report('warm', (i + 1) / 8); await new Promise((r) => setTimeout(r, 0));
  }
  const cost = costs.sort((a, b) => a - b)[2];
  if (cost > 12 && scale > floor) { scale = Math.max(floor, scale * Math.sqrt(10 / cost)); size(); }
  if (boot.light()) { canvas.remove(); return; }

  const locate = (e) => {
    const r = box.getBoundingClientRect(), u = r.width / 6.695;
    aim.x = (e.clientX - r.left) / u; aim.y = 1.625 - (e.clientY - r.top) / u;
    aim.on = aim.x > -0.6 && aim.x < 7.3 && aim.y > -0.8 && aim.y < 2.2 ? 1 : 0;
    goal.x = e.clientX / innerWidth * 2 - 1; goal.y = e.clientY / innerHeight * 2 - 1;
  };
  const quiet = () => { aim.on = 0; goal.x = goal.y = 0; };
  hero.addEventListener('pointermove', locate, { passive: true });
  hero.addEventListener('pointerdown', (e) => { locate(e); for (const l of letters) { const d = l.mid - aim.x; l.vy -= Math.exp(-d * d / 0.7) * aim.on * 1.1; } }, { passive: true });
  for (const n of ['pointerleave', 'pointercancel']) hero.addEventListener(n, quiet);
  hero.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') quiet(); });
  canvas.addEventListener('webglcontextlost', giveUp);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(hero);
  new ResizeObserver(() => { if (!gone) { size(); draw(); } }).observe(box);
  document.addEventListener('visibilitychange', wake); calm.addEventListener('change', () => { if (calm.matches) giveUp(); });
  window.__sky = { draw, letters, touch, lean, move, canvas, still: () => { live = false; gone = true; cancelAnimationFrame(frame); }, get scale() { return scale; }, set scale(v) { scale = v; size(); } };

  document.documentElement.classList.add('gl'); draw(); boot.ready();
}
start().catch(() => { document.documentElement.classList.remove('gl'); boot.ready(); });
