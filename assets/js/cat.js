(() => {
  'use strict';

  const W = 320, H = 184, FLOOR = 161, SECONDS = 30;
  const BEST_KEY = 'jiyuhenko.rooftops.best';
  const copy = {
    pt: {
      score: 'Estrelas', best: 'Recorde', time: 'Tempo', play: 'Jogar', pause: 'Pausar',
      resume: 'Continuar', replay: 'Jogar de novo', paused: 'Em pausa', end: 'Fim de jogo',
      record: 'Novo recorde!', goal: 'Pegue as estrelas em 30 segundos.',
      mouse: 'Mova o cursor para guiar o gatinho.', touch: 'Arraste o gatinho com o dedo.',
      both: 'Mova o cursor ou arraste o gatinho com o dedo.',
      scene: 'Gato preto em um telhado sob uma chuva de estrelas.', caught: n => n === 1 ? '1 estrela' : n + ' estrelas'
    },
    en: {
      score: 'Stars', best: 'Best', time: 'Time', play: 'Play', pause: 'Pause',
      resume: 'Resume', replay: 'Play again', paused: 'Paused', end: 'Time’s up',
      record: 'New high score!', goal: 'Catch stars in 30 seconds.',
      mouse: 'Move your cursor to guide the cat.', touch: 'Drag the cat with your finger.',
      both: 'Move your cursor or drag the cat with your finger.',
      scene: 'A black cat on a rooftop under falling stars.', caught: n => n === 1 ? '1 star' : n + ' stars'
    },
    es: {
      score: 'Estrellas', best: 'Récord', time: 'Tiempo', play: 'Jugar', pause: 'Pausar',
      resume: 'Continuar', replay: 'Volver a jugar', paused: 'En pausa', end: '¡Se acabó el tiempo!',
      record: '¡Nuevo récord!', goal: 'Atrapa estrellas durante 30 segundos.',
      mouse: 'Mueve el cursor para guiar al gatito.', touch: 'Arrastra al gatito con el dedo.',
      both: 'Mueve el cursor o arrastra al gatito con el dedo.',
      scene: 'Un gato negro en un tejado bajo una lluvia de estrellas.', caught: n => n === 1 ? '1 estrella' : n + ' estrellas'
    }
  };

  const styles = `
    .rooftops {color:#f8f6ff; font:inherit; text-align:left; width:100%}
    .rooftops .rt-hud {display:flex; align-items:center; justify-content:space-between; gap:5px;
      margin:0 0 10px; font-size:clamp(12px, 2.6vw, 15px); color:#cbc5e5; font-variant-numeric:tabular-nums}
    .rooftops .rt-hud b {color:#f8f6ff; font-size:1.1em; margin-left:2px}
    .rooftops .rt-hud span:first-child b, .rooftops .rt-hud .rt-low {color:#ffda7a}
    .rooftops .rt-scene {position:relative; border-radius:12px; overflow:hidden}
    .rooftops canvas {display:block; width:100%; height:auto; image-rendering:pixelated}
    .rooftops .rt-running {touch-action:none; cursor:crosshair; user-select:none}
    .rooftops .rt-curtain {position:absolute; inset:0; background:#0c0928ab; display:grid;
      place-content:center; text-align:center; color:white; font-weight:700; font-size:clamp(22px, 5vw, 34px)}
    .rooftops .rt-curtain:empty {display:none}
    .rooftops .rt-curtain small {display:block; font-size:.66em; color:#ffda7a}
    .rooftops .rt-countdown {display:block; height:4px; background:#b998ff; transform-origin:left}
    .rooftops .rt-actions {display:flex; align-items:center; flex-wrap:wrap; gap:14px; margin-top:16px}
    .rooftops .rt-actions span {flex:2 1 220px; font-size:14px; line-height:1.45; color:#cbc5e5}
    .rooftops button {display:flex; align-items:center; justify-content:center; gap:9px; cursor:pointer;
      flex:1 0 140px; padding:12px 16px; border:0; border-radius:10px; font:inherit; color:#100e24;
      min-height:46px; background:#c2a6ff; font-size:16px; font-weight:700; white-space:nowrap}
    .rooftops button:hover {background:#dacaff}
    .rooftops button:focus-visible {outline:2px solid white; outline-offset:3px}
    .rooftops button::before {content:""; width:12px; height:14px; background:currentColor;
      clip-path:polygon(0 0,100% 50%,0 100%)}
    .rooftops button.rt-pause::before {clip-path:polygon(0 0,34% 0,34% 100%,66% 100%,66% 0,100% 0,100% 100%,0 100%)}
  `;

  function rect(ctx, color, x, y, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  // Draw the skyline once. A separate seed keeps the view stable between rounds.
  function backdrop() {
    const sky = document.createElement('canvas');
    sky.width = W;
    sky.height = H;
    const ctx = sky.getContext('2d');
    let seed = 562;
    const rand = max => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * max);
    const gradient = ctx.createLinearGradient(0, 0, 0, 130);
    ['#100d3d', '#3d2180', '#853aab', '#ed618e', '#ffbb88'].forEach((color, i) => {
      gradient.addColorStop(i / 4, color);
    });
    rect(ctx, gradient, 0, 0, W, H);
    for (let i = 0; i < 120; i++) rect(ctx, i % 4 ? '#e1b9ff85' : '#fff5ff', rand(W), rand(82));

    // Crescent moon and long backlit clouds.
    for (let y = -12; y <= 12; y++) {
      for (let x = -12; x <= 12; x++) {
        if (x*x + y*y < 144 && (x-5)**2 + (y+4)**2 > 112) rect(ctx, '#ffdbef', 257+x, 31+y);
      }
    }
    for (let i = 0; i < 20; i++) {
      const x = rand(W + 40) - 20, y = 46 + rand(51);
      for (let j = 0; j < 7; j++) {
        const xx = x + j*4, yy = y - rand(4);
        rect(ctx, '#ff83b43b', xx, yy, 8+rand(20), 1+rand(3));
        if (j % 2) rect(ctx, '#ffb08560', xx, yy+3, 3+rand(10));
      }
    }
    ['#913985', '#552776', '#392060'].forEach((color, i) => {
      for (let x = 0; x < W; x++) {
        const y = 97 + 10*i + 9*Math.sin(x/34+i) + 5*Math.cos(x/15-i*2) + 2*Math.sin(x/5) + rand(2);
        rect(ctx, color, x, y, 1, 65);
      }
    });
    // Antennas and layers of lit windows.
    for (const x of [34, 288]) {
      rect(ctx, '#29134d', x, 77, 1, 59);
      rect(ctx, '#ff9a9b', x-1, 76, 3, 2);
      for (let d = 1; d < 7; d++) {
        rect(ctx, '#29134d', x-d, 83+d*6, 1, 7);
        rect(ctx, '#29134d', x+d, 83+d*6, 1, 7);
        rect(ctx, '#29134d', x-d, 83+d*6, d*2, 1);
      }
    }
    ['#532374', '#321956', '#1c123e'].forEach((color, i) => {
      for (let x = -5; x < W;) {
        const y = 108 + i*13 + rand(23), w = 6 + rand(13) + i*3;
        rect(ctx, color, x, y, w, 64);
        rect(ctx, '#1c0b3577', x, y, 3, 64);
        rect(ctx, color, x+3, y-rand(6), 3, 7);
        rect(ctx, '#cc558e', x, y, w);
        for (let j = x+4; j < x+w-1; j += 3+i) {
          for (let k = y+3; k < FLOOR; k += 4+i) {
            if (rand(3)) rect(ctx, ['#ffa779', '#f577a1', '#9954b9', '#ffe3a6'][rand(4)], j, k, 2, 1+rand(2));
          }
        }
        x += w;
      }
    });
    const haze = ctx.createLinearGradient(0, 124, 0, FLOOR);
    haze.addColorStop(0, '#ff78be00');
    haze.addColorStop(1, '#ef75c75c');
    rect(ctx, haze, 0, 124, W, FLOOR-124);
    rect(ctx, '#100c2c', 0, FLOOR, W, H-FLOOR);
    rect(ctx, '#624084', 0, FLOOR, W, 4);
    rect(ctx, '#fda4af', 0, FLOOR, W);
    for (let i = 0; i < W; i += 24) {
      rect(ctx, '#21153f', i, FLOOR+1, 1, 4);
      rect(ctx, '#21153f', i+4, FLOOR+8+rand(12), 10+rand(10), 3);
    }
    return sky;
  }

  const inks = { k:'#09081b', b:'#261c46', l:'#c695ec', p:'#ffb592', y:'#ffe88c', f:'#fffbd2', o:'#ffac3b' };
  const cat = [
    '.pp...............pp.',
    '.pkp.............pkp.',
    '.pkkp...........pkkp.',
    '.pbkkp.........pkkbp.',
    '.pbbkkpppppppppkkbbp.',
    '.pbbkkkbbbbbbbkkkbbp.',
    '.lkkkkkkkkkkkkkkkkkl.',
    'lkkkkkkkkkkkkkkkkkkkl',
    'lkkkkkkkkkkkkkkkkkkkl',
    'lkkkkyyykkkkkyyykkkkl',
    'lkkkkyfykkkkkyfykkkkl',
    'lkkkkyyykkkkkyyykkkkl',
    'lkkkkkkkkkpkkkkkkkkkl',
    '.lkkkkkkkkkkkkkkkkkl.',
    '..lbbkkkkkkkkkkkbbl..',
    '....loooooyooooop....',
    '....lkkkkkykkkkkl....',
    '...lkkkkkkkkkkkkkl...',
    '...lkkkkkkkkkkkkkl...',
    '..lkkkkkbkkkbkkkkkl..',
    '..lkkkkkbkkkbkkkkkl..',
    '..lkkkkkbkkkbkkkkkl..',
    '...bbbbbbbbbbbbbbb...'
  ];
  const star = [
    '.....kkk.....',
    '.....kyk.....',
    '....kyyyk....',
    '....kfffk....',
    'kkkkyfffykkkk',
    'kyyyfffffyyyk',
    '.koyyfffyyok.',
    '..koyyyyyok..',
    '...kooyook...',
    '...koyyyok...',
    '..koyokoyok..',
    '..kokk.kkok..',
    '..kk.....kk..'
  ];
  function sprite(ctx, pixels, x, y) {
    pixels.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const color = inks[row[dx]];
        if (color) rect(ctx, color, x+dx, y+dy);
      }
    });
  }

  function drawCat(ctx, x, time, moving, facing, jump) {
    const step = moving ? Math.sin(time * 31) : 0;
    const y = FLOOR - 25 - jump - Math.round(Math.abs(step));
    ctx.save();
    ctx.translate(Math.round(x), 0);
    ctx.scale(facing, 1);
    rect(ctx, '#190f35', -12, FLOOR, 25, 1);
    for (let i = 0; i <= 11; i++) {
      const ty = y + 19 - Math.round(i*i/12 + Math.sin(time * 7) * i/5);
      rect(ctx, inks.l, -8-i, ty-1, 4, 4);
      rect(ctx, inks.k, -8-i, ty, 4, 4);
    }
    sprite(ctx, cat, -10, y);
    if (time % 3 > 2.88) rect(ctx, inks.k, -5, y+9, 11, 2);
    for (const side of [-1, 1]) {
      rect(ctx, inks.k, side*4-2 + step*2*side, y+22, 5, 3 + Math.round(step*side));
      rect(ctx, inks.p, side*11-2, y+12, 5);
      rect(ctx, inks.p, side*11-1, y+14, 3);
    }
    ctx.restore();
  }

  window.startCatGame = function (container, lang) {
    const t = copy[lang] || copy.pt;
    const touch = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
    let hint = !touch ? t.mouse : matchMedia('(any-pointer: fine)').matches ? t.both : t.touch;
    const root = document.createElement('div');
    root.className = 'rooftops';
    root.lang = lang === 'es' || lang === 'en' ? lang : 'pt-BR';
    root.innerHTML = `
      <style>${styles}</style>
      <div class="rt-hud">
        <span>${t.score} <b>0</b></span>
        <span>${t.best} <b>0</b></span>
        <span>${t.time} <b>${SECONDS}s</b></span>
      </div>
      <div class="rt-scene">
        <canvas width="${W}" height="${H}" role="img" aria-label="${t.scene}"></canvas>
        <div class="rt-curtain" role="status"></div>
        <span class="rt-countdown"></span>
      </div>
      <div class="rt-actions"><span>${t.goal} ${hint}</span><button type="button">${t.play}</button></div>`;
    container.replaceChildren(root);
    const [points, record, clock] = root.querySelectorAll('.rt-hud b');
    const curtain = root.querySelector('.rt-curtain');
    const bar = root.querySelector('.rt-countdown');
    const button = root.querySelector('button');
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const sky = backdrop();
    const controller = new AbortController();
    const listen = (el, name, fn, options) => el.addEventListener(name, fn, { ...options, signal: controller.signal });
    let best = 0;
    try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { /* Storage is optional. */ }
    record.textContent = best;

    let state = 'ready', frame, last, time = 0, score = 0, nextDrop = 0, lastX = W/2;
    let x = W/2, drawnX = x, facing = 1, caughtAt = -1, target = null, drag = null;
    let stars = [{x:72, y:47}, {x:173, y:112}, {x:236, y:76}], sparks = [];
    const clampX = value => Math.max(12, Math.min(W-12, value));

    function draw() {
      ctx.drawImage(sky, 0, 0);
      for (const starPos of stars) {
        const { x, y } = starPos;
        for (let i = 1; i < 5; i++) {
          rect(ctx, '#ffda848a', x + (i % 2 ? -1 : 1), y-4-i*4, 1, 3);
        }
        sprite(ctx, star, x-6, y-6);
      }
      const jump = time - caughtAt < 0.26 ? Math.round(7*Math.sin((time-caughtAt)*Math.PI/0.26)) : 0;
      const moving = Math.abs(x-drawnX) > 0.01;
      if (moving) facing = Math.sign(x-drawnX);
      drawCat(ctx, x, time, moving, facing, jump);
      drawnX = x;
      sparks.forEach(p => rect(ctx, p.life > 0.2 ? '#fffacc' : '#ffbd60', p.x, p.y, 2, 2));
      const seconds = Math.ceil(SECONDS-time);
      if (clock.textContent !== seconds+'s') clock.textContent = seconds+'s';
      clock.classList.toggle('rt-low', seconds <= 5);
      bar.style.transform = 'scaleX(' + (1-time/SECONDS) + ')';
    }

    function update(dt) {
      time = Math.min(SECONDS, time + dt);
      if (target !== null) x += Math.sign(target-x)*Math.min(Math.abs(target-x), 305*dt);

      // Keep each drop within running distance of the previous one.
      if (time >= nextDrop) {
        const speed = 80 + time*2.7;
        const interval = 1.04 - time*0.015;
        const range = interval*170;
        const min = Math.max(12, lastX-range), max = Math.min(W-12, lastX+range);
        lastX = min + Math.random()*(max-min);
        if (time + FLOOR/speed < SECONDS) stars.push({x:lastX, y:-7, speed});
        nextDrop += interval;
      }
      stars = stars.filter(s => {
        s.y += s.speed*dt;
        if (s.y >= FLOOR-32 && s.y <= FLOOR-1 && Math.abs(s.x-x) <= 16) {
          caughtAt = time;
          points.textContent = ++score;
          for (let i = 0; i < 12; i++) {
            sparks.push({ x:s.x, y:s.y, vx:Math.random()*110-55, vy:-30-Math.random()*65, life:0.42 });
          }
          return false;
        }
        return s.y < FLOOR;
      });
      sparks = sparks.filter(p => {
        p.x += p.vx*dt;
        p.y += p.vy*dt;
        p.vy += 210*dt;
        p.life -= dt;
        return p.life > 0;
      });
    }

    function stop(finished) {
      if (state !== 'running') return;
      cancelAnimationFrame(frame);
      state = finished ? 'done' : 'paused';
      endDrag();
      target = null;
      canvas.classList.remove('rt-running');
      button.classList.remove('rt-pause');
      button.textContent = finished ? t.replay : t.resume;
      curtain.textContent = finished ? (score > best ? t.record : t.end) : t.paused;
      if (finished) {
        curtain.appendChild(document.createElement('small')).textContent = t.caught(score);
        if (score > best) {
          record.textContent = best = score;
          try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* Session only. */ }
        }
      }
    }

    function tick(now) {
      // Substep on slow frames to avoid skipping a star's collision zone.
      let dt = Math.min(0.25, (now-last)/1000);
      last = now;
      while (dt > 0) {
        const step = Math.min(dt, 1/60);
        update(step);
        dt -= step;
      }
      draw();
      if (time >= SECONDS) stop(true);
      else frame = requestAnimationFrame(tick);
    }

    listen(button, 'click', () => {
      if (state === 'running') return stop(false);
      if (state !== 'paused') {
        time = nextDrop = score = 0;
        points.textContent = '0';
        lastX = drawnX = x = W/2;
        facing = 1;
        caughtAt = -1;
        stars = [];
        sparks = [];
      }
      state = 'running';
      curtain.textContent = '';
      button.textContent = t.pause;
      button.classList.add('rt-pause');
      canvas.classList.add('rt-running');
      last = performance.now();
      frame = requestAnimationFrame(tick);
    });

    function steer(e) {
      if (state !== 'running' || !e.isPrimary || (drag && drag.id !== e.pointerId)) return;
      const mouse = e.pointerType === 'mouse';
      if (mouse ? hint === t.touch : hint === t.mouse) {
        hint = t.both;
        root.querySelector('.rt-actions span').textContent = t.goal + ' ' + hint;
      }
      const bounds = canvas.getBoundingClientRect();
      const px = (e.clientX - bounds.left) * W / bounds.width;
      if (mouse) {
        target = clampX(px);
      } else if (e.type === 'pointerdown') {
        // Start on the cat with at least a 48 CSS pixel hit area, even on small phones.
        const py = (e.clientY - bounds.top) * H / bounds.height;
        if (Math.abs(px-x) > Math.max(23, 24*W/bounds.width) ||
            Math.abs(py-(FLOOR-14)) > Math.max(23, 24*H/bounds.height)) return;
        canvas.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, offset: px-x };
        target = null;
      } else if (drag) {
        // Preserve the grab point and track the finger directly, without mouse easing.
        x = clampX(px-drag.offset);
      }
    }
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const { id } = drag;
      drag = null;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    listen(canvas, 'pointerdown', steer);
    // Keep a captured drag from turning into a browser tap if the dialog closes mid-gesture.
    listen(canvas, 'touchstart', e => {
      if (drag && e.cancelable) e.preventDefault();
    }, { passive: false });
    listen(canvas, 'pointermove', steer);
    listen(canvas, 'pointerup', endDrag);
    listen(canvas, 'pointercancel', endDrag);
    listen(canvas, 'lostpointercapture', endDrag);
    listen(window, 'blur', () => stop(false));
    listen(document, 'visibilitychange', () => { if (document.hidden) stop(false); });
    draw();
    return () => {
      endDrag();
      controller.abort();
      cancelAnimationFrame(frame);
      root.remove();
    };
  };
})();
