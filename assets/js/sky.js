(() => {
  'use strict';
  const scene = document.querySelector('.landscape');
  const original = scene.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rect = {x: 420, y: 60, width: 1320, height: 356};

  // Sunset palette between cloud banks at known heights in the original.
  const stops = [
    [60,  '070638 09073c 0b0940 070b47 080c48 080b4a 0c0d4e 0c0d4e 0b0e53 0e0e60 1d1565 261678 2d1580'],
    [120, '0a0840 090942 090b46 110d53 150e59 190f5d 1e1163 1e1062 230e6a 290f71 2c1480 43188e 511e9d'],
    [180, '0c0740 0d0a46 160c54 211164 2c126b 321573 311472 321575 3f1681 411686 50178b 642097 7124a2'],
    [240, '100844 170c50 260f62 3e1577 51187d 5b1a82 641c84 671d86 701e8b 762291 792699 7a2aa9 802baa'],
    [300, '140a48 1e0e55 3b146f 631b85 7c1e86 911f85 9a2285 992689 9d298f a02b99 a52da5 ad30a7 ba32ad'],
    [340, '180b4b 290f5c 541779 791d89 9e2589 b52888 c42b83 c12d8e c12f95 c6329b cc36a6 d139a9 df3ea9'],
    [380, '1c0d4d 341166 681d81 902488 bc2e89 e03377 f43e72 ea3979 e03690 e83e9f f342a4 f54ca6 f84fac'],
    [416, '1a0b4c 3c1365 751c81 ae2887 dc3783 fc496c ff5965 fc576c f66395 fb4895 fc5195 fc5495 fc5495']
  ].map(([y, row]) => [y, row.split(' ').map(value => parseInt(value, 16))]);
  // Sample the old cloud shapes into independent particles with depth and
  // lifetime seeds. The landscape underneath is the new, clear landscape.
  function sampleClouds() {
    const sheet = document.createElement('canvas');
    sheet.width = rect.width;
    sheet.height = rect.height;
    const ctx = sheet.getContext('2d');
    ctx.drawImage(original,-rect.x,-rect.y);
    const pixels = ctx.getImageData(0,0,rect.width,rect.height).data;
    const points = [];
    let seed = 518, row = 0;
    function random() {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      return seed/4294967296;
    }
    const lerp = (a,b,t) => a + (b-a)*t;
    const unit = x => Math.min(1,Math.max(0,x));
    const smooth = x => {
      const u = unit(x);
      return u*u*(3-2*u);
    };
    for (let j = 0; j < rect.height; j++) {
      const y = j+rect.y;
      if (y>stops[row+1][0]) row++;
      const [top,a] = stops[row], [bottom,b] = stops[row+1];
      const v = (y-top)/(bottom-top);
      // Separate the tips of the wisps before the wind reveals the cropped edge.
      const tip = 1660 + 43*Math.cos((y-132)*.055) + 26*Math.sin(y*.137);
      for (let i = 0; i < rect.width; i++) {
        const x = i+rect.x, p = (j*rect.width+i)*4;
        const base = 408 - 93*smooth((x-1230)/140);
        if (y < 72 || (x < 1060 && y < 145) || x >= tip || y >= base) continue;
        const r = pixels[p], g = pixels[p+1], blue = pixels[p+2];
        if (r < 50 || (y<195 && g>130) || (x>1460 && (blue<120 || r<blue*.58))) continue;
        const cell = 12*unit((x-500)/1200);
        const k = Math.min(11, Math.floor(cell)), u = cell-k;
        let signal = 0;
        for (let c = 0; c < 3; c++) {
          const shift = 16 - 8*c;
          const left = lerp((a[k]>>shift)&255,(b[k]>>shift)&255,v);
          const right = lerp((a[k+1]>>shift)&255,(b[k+1]>>shift)&255,v);
          signal = Math.max(signal, Math.abs(pixels[p+c]-lerp(left,right,u)));
        }
        const edge = smooth((tip-x)/150);
        const feather = edge*smooth((base-y)/29)*smooth((y-72)/17);
        const density = unit((signal-9)/22)*Math.sqrt(feather);
        if (random() > density*.69) continue;
        const z = random(), dust = random()<.072;
        const spread = (dust ? 26 : 1.6) + (1-edge)*22;
        const light = dust ? 1.38 : .91+random()*.27;
        const band = y>340 ? .52 : (x<1060 && y>178 && y<285) ? 1.45 : 1;
        points.push(x+(random()-.5)*spread*1.7,y+(random()-.5)*spread,z,random(),
          r*light/255,g*light/255,blue*light/255,(dust ? .44 : .9)*feather,band);
      }
    }
    return new Float32Array(points);
  }

  const vertex = `
    attribute vec4 origin;
    attribute vec4 tint;
    attribute float speed;
    attribute vec2 offset;
    uniform float seconds;
    varying vec4 shade;
    varying float gust;
    void main() {
      float depth = origin.z;
      float seed = origin.w;
      float t = seconds * speed;
      // Each particle is carried by the wind. Independent births and
      // retirements replenish the bank without reversing its direction.
      float age = fract(.5 + t/49. + (seed-.5)*.16 + (depth-.5)*.07);
      float life = smoothstep(0.,.072,min(age,1.-age));
      float w = t*.65 + origin.x*.023 + origin.y*.036;
      float phase = seed*6.283185 + t*.58;
      vec2 p = origin.xy;
      p.x += (age-.5)*326. - ((seed-.5)*.16+(depth-.5)*.07)*326.;
      p.x += 3.5*sin(w*.7)+depth*4.*cos(phase);
      p.y += 3.*sin(w)+depth*2.8*sin(phase)+1.5*sin(t*.29+origin.x*.03);
      // Offsets ride with the cloud, even while it is re-forming.
      p += offset;
      gust = smoothstep(0.,84.,length(offset));
      vec3 light = tint.rgb*(1.+.08*sin(phase*1.7)) + vec3(.23,.17,.12)*gust;
      shade = vec4(light,tint.a*life*(1.-.28*gust));
      gl_PointSize = mix(1.65,2.1 + depth*1.5,smoothstep(.44,.9,tint.a)) + .16*gust;
      gl_Position = vec4(p.x/930.-1.,1.-p.y/423.,0.,1.);
    }`;
  const fragment = `
    precision highp float;
    uniform sampler2D landscape;
    varying vec4 shade;
    varying float gust;
    void main() {
      vec2 p = vec2(gl_FragCoord.x,846.-gl_FragCoord.y);
      float base = mix(412.,315.,smoothstep(1250.,1374.,p.x));
      if (p.y >= base) discard;
      if (p.x>1480.) {
        vec3 pixel = texture2D(landscape,p/vec2(1860.,846.)).rgb;
        if (pixel.b < .35 || pixel.r < .18*pixel.b || (p.y > 180. && pixel.r < .33)) discard;
      }
      float radius = length(gl_PointCoord-.5);
      float soft = 1.-smoothstep(.29,.5,radius);
      float fade = smoothstep(0.,mix(28.,110.,gust),base-p.y);
      fade *= mix(1.,.06+.94*smoothstep(39.,135.,p.y),gust);
      float alpha = shade.a * soft * fade;
      gl_FragColor = vec4(shade.rgb*alpha,alpha);
    }`;

  // Keep the sampled artwork static on the GPU. Only upload the moving offsets
  // while a stroke is in flight. Momentum fades faster than the return to rest.
  function createBreeze(gl, program, data) {
    const offset = new Float32Array(data.length/9*2);
    const impulse = new Float32Array(offset.length);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,offset,gl.DYNAMIC_DRAW);
    const loc = gl.getAttribLocation(program,'offset');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);

    function scatter({from,to,radius,burst}, elapsed) {
      const dx = to.x-from.x, dy = to.y-from.y;
      const distance = Math.hypot(dx,dy);
      const speed = distance/Math.max(1,to.time-from.time);
      const gain = burst ? 205 : (144+176*speed/(speed+.6))*(1-Math.exp(-distance/92));
      if (!gain || Math.min(from.y,to.y)>412+radius || Math.max(from.y,to.y)<-radius) return;
      const inv = 1/Math.max(1,distance);
      const ux = dx*inv, uy = dy*inv;
      let hit = false;
      for (let i=0, k=0; i<data.length; i+=9, k+=2) {
        // Match the shader's wind cycle so we hit particles at their current
        // positions, including ones carried away by an earlier stroke.
        const depth = data[i+2], seed = data[i+3];
        const wind = elapsed*data[i+8]/49;
        const cycle = Math.floor(.5+wind+(seed-.5)*.16+(depth-.5)*.07);
        let x = data[i]+(wind-cycle)*326+offset[k]-from.x;
        let y = data[i+1]+offset[k+1]-from.y;
        // Sweep the entire path between frames, even on a very fast flick.
        const along = Math.max(0,Math.min(distance,x*ux+y*uy));
        x -= along*ux;
        y -= along*uy;
        const d2 = x*x+y*y;
        if (d2 >= radius*radius) continue;
        const weight = 1-d2/(radius*radius);
        // Mix outward motion, drag along the swipe and individual turbulence.
        const push = gain*weight*weight*(.2+1.18*depth*depth);
        const angle = seed*2*Math.PI, norm = .83/Math.sqrt(d2+1);
        const fx = push*((x-y*.27)*norm+.36*ux+.55*Math.cos(angle));
        const fy = push*((y+x*.27)*norm+.36*uy+.55*Math.sin(angle));
        offset[k] += fx*.18;
        offset[k+1] += fy*.18;
        impulse[k] += fx*.82;
        impulse[k+1] += fy*.82;
        hit = true;
      }
      return hit;
    }

    let remaining = 0, last = 0;
    return elapsed => {
      const dt = elapsed-last;
      last = elapsed;
      if (!remaining && !strokes.length) return;
      if (remaining && dt >= remaining) {
        offset.fill(0);
        impulse.fill(0);
        remaining = 0;
      } else if (remaining) {
        remaining -= dt;
        const drag = Math.exp(-6*dt), settle = Math.exp(-(remaining<2 ? 2.3 : 1.12)*dt);
        for (let k=0, i=0; k<offset.length; k+=2, i+=9) {
          if (!offset[k] && !offset[k+1]) continue;
          const x = offset[k]*settle + impulse[k]*(settle-drag);
          const y = offset[k+1]*settle + impulse[k+1]*(settle-drag);
          const curl = (data[i+3]-.5)*dt*1.6;
          offset[k] = x-y*curl;
          offset[k+1] = y+x*curl;
          impulse[k] *= drag;
          impulse[k+1] *= drag;
        }
      }
      for (const stroke of strokes) {
        if (scatter(stroke,elapsed)) remaining = 6;
      }
      strokes.length = 0;
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,offset);
    };
  }

  function build(texture) {
    const canvas = document.createElement('canvas');
    canvas.width = 1860;
    canvas.height = 846;
    const gl = canvas.getContext('webgl', {alpha:true, antialias:false,depth:false,powerPreference:'low-power'});
    if (!gl) return;
    const program = gl.createProgram();
    function addShader(type, text) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,text);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    addShader(gl.VERTEX_SHADER,vertex);
    addShader(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const data = sampleClouds();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    function bind(name,length,offset) {
      const loc = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,length,gl.FLOAT,false,36,offset);
    }
    bind('origin',4,0);
    bind('tint',4,16);
    bind('speed',1,32);
    const breeze = createBreeze(gl,program,data);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const seconds = gl.getUniformLocation(program,'seconds');
    const count = data.length/9;
    canvas.dataset.particles = count;
    canvas.addEventListener('webglcontextlost',() => {
      cancelAnimationFrame(frame);
      previous = 0;
      texture.remove();
      canvas.remove();
      disabled = true;
    });
    scene.append(texture,canvas);
    return elapsed => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(seconds,elapsed);
      breeze(elapsed);
      gl.drawArrays(gl.POINTS,0,count);
    };
  }

  const hero = scene.parentElement;
  const strokes = [];
  let cursor = null;
  function release() { cursor = null; }
  function hover(event) {
    if (!previous || !event.isPrimary || event.target.closest('button,a')) return release();
    const box = original.getBoundingClientRect();
    const scale = Math.max(box.width/1860,box.height/846);
    const cover = getComputedStyle(original).objectFit==='cover';
    const w = cover ? 1860*scale : box.width;
    const h = cover ? 846*scale : box.height;
    const to = {
      x: (event.clientX-box.left-(box.width-w)*.98)*1860/w,
      y: (event.clientY-box.top-(box.height-h)*.5)*846/h,
      id: event.pointerId, time: event.timeStamp
    };
    const burst = !cursor || cursor.id !== to.id || event.type === 'pointerdown';
    const tail = strokes[strokes.length-1];
    // Coalesce high-frequency pointer events without losing the end of a swipe.
    if (!burst && tail && !tail.burst && tail.to === cursor) {
      tail.to = to;
    } else {
      strokes.push({from:burst ? to : cursor, to, burst, radius:event.pointerType==='touch' ? 140 : 112});
    }
    cursor = to;
  }
  hero.addEventListener('pointermove',hover,{passive:true});
  hero.addEventListener('pointerdown',hover,{passive:true});
  ['pointerleave','pointercancel','pointerup'].forEach(name => hero.addEventListener(name,release));
  window.addEventListener('blur',release);
  window.addEventListener('resize',release);
  window.addEventListener('scroll',release,{passive:true});

  const pause = document.querySelector('#motion');
  // Start with the clouds already spread out, without running a warm-up animation.
  let time = 2.8;
  let paint, frame, visible = true, disabled = false, previous = 0;
  const clear = new Image();
  clear.alt = '';
  clear.className = 'clear';
  function useOriginal() {
    disabled = true;
    original.classList.remove('pending');
  }
  function loop(now) {
    if (!previous || now-previous >= 1000/(strokes.length ? 64 : 32)) {
      time += previous ? Math.min(100,now-previous)/1000 : 0;
      previous = now;
      paint(time);
    }
    frame = requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(frame);
    release();
    strokes.length = 0;
    previous = 0;
    if (disabled || reduced.matches || document.hidden || !visible || !original.naturalWidth) return;
    if (!clear.src) clear.src = 'assets/img/clear-sky.webp?v=2';
    if (!clear.complete || !clear.naturalWidth) return;
    try {
      if (!paint) {
        paint = build(clear);
        if (!paint) return useOriginal();
        // Draw the particles once, even when the landscape starts paused.
        paint(time);
        original.classList.remove('pending');
      }
      if (!hero.classList.contains('paused')) frame = requestAnimationFrame(loop);
    } catch {
      // Keep the original illustration if a browser blocks canvas reads.
      useOriginal();
    }
  }
  pause.addEventListener('click', () => {
    const stopped = hero.classList.toggle('paused');
    pause.setAttribute('aria-pressed',String(stopped));
    sync();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scene);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  original.addEventListener('load',sync,{once:true});
  clear.addEventListener('load',sync,{once:true});
  clear.addEventListener('error',useOriginal,{once:true});
})();
