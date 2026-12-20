(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const menu = $('#menu');
  const nav = $('#nav');
  const langToggle = $('#lang-toggle');
  const languages = $('#languages');
  const sound = $('#sound');
  const dialog = $('#window');
  const cvDialog = $('#cv-dialog');
  const shortResume = code => 'assets/mateus-lemos-' + code + '.pdf?v=2';
  const contents = $('#contents');
  const illustration = $('.illustration');
  const tr = (pt, en, es) => ({pt,en,es})[language];
  const params = new URLSearchParams(location.search);
  let language = 'en';
  let music = null;
  let disposeGame;
  let lastTrigger;

  function setLang(code) {
    language = ['pt','es'].includes(code) ? code : 'en';
    document.documentElement.lang = tr('pt-BR','en','es');
    document.title = 'Mateus Lemos Figueiredo · ' + tr('Software, jogos e experiências 3D','Software, games and 3D experiences','Software, juegos y experiencias 3D');
    document.querySelectorAll('[data-pt]').forEach(el => {
      if (!el.hasAttribute('data-en')) el.dataset.en = el.textContent;
      el.textContent = el.dataset[language];
    });
    $$('[data-case]').forEach(link => {
      link.href = 'cases/' + link.dataset.case + tr('.pt.html','.html','.es.html');
    });
    $('#locale').textContent = language.toUpperCase();
    langToggle.setAttribute('aria-label',tr('PT · Idioma', 'EN · Language', 'ES · Idioma'));
    $$('.resume').forEach(a => a.href = shortResume(language));
    $$('.dismiss').forEach(button => button.setAttribute('aria-label',tr('Fechar','Close','Cerrar')));
    $$('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
    $('.copy-info').textContent = '';
    updateSoundLabel();
  }

  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  function toggleLanguage(open) {
    languages.hidden = !open;
    langToggle.setAttribute('aria-expanded', String(open));
  }

  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    toggleMenu(open);
    if (open) nav.querySelector('a').focus();
  });
  langToggle.addEventListener('click', () => toggleLanguage(languages.hidden));
  $$('[data-lang]').forEach(button => button.addEventListener('click', () => {
    setLang(button.dataset.lang);
    toggleLanguage(false);
    langToggle.focus();
    try {
      localStorage.setItem('ml-language', language);
      const url = new URL(location.href);
      url.searchParams.set('lang', language);
      history.replaceState(history.state,'',url);
    } catch { /* Browsing without storage still supports switching. */ }
  }));
  document.addEventListener('click', e => {
    if (!e.target.closest('.lang')) toggleLanguage(false);
    if (!e.target.closest('#menu')) toggleMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.lang')) toggleLanguage(false);
    if (!e.target.closest('#nav, #menu')) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
    if (!languages.hidden) { toggleLanguage(false); langToggle.focus(); }
  });

  const links = $$('#nav a');
  const sections = links.map(link => $(link.hash));
  const bar = $('.bar');
  function onScroll() {
    bar.classList.toggle('scrolled', window.scrollY > 32);
    const active = sections.findLastIndex(section => section.getBoundingClientRect().top <= bar.offsetHeight + 80);
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    links.forEach((link, index) => {
      if (index === (atBottom ? links.length - 1 : active)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);

  const filters = $$('[data-filter]');
  filters.forEach(option => option.addEventListener('click', () => {
    const filter = option.dataset.filter;
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn === option)));
    $$('.project').forEach(card => {
      card.hidden = filter !== 'all' && !card.dataset.types.split(' ').includes(filter);
    });
    onScroll();
  }));

  // The PDF language is independent of the visitor's saved site preference.
  function selectCV(code) {
    $$('[data-cv-lang]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.cvLang === code));
    });
    $('[data-cv="short"]').href = shortResume(code);
    $('[data-cv="full"]').href = 'assets/mateus-lemos-full-' + code + '.pdf';
    $$('.cv-code').forEach(label => label.textContent = code.toUpperCase());
  }
  $$('[data-cv-lang]').forEach(button => {
    button.addEventListener('click', () => selectCV(button.dataset.cvLang));
  });
  // Keep direct links for modified clicks and browsers without modal support.
  if (cvDialog.showModal) $$('.resume').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', cvDialog.id);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectCV(language);
      cvDialog.showModal();
      cvDialog.scrollTop = 0;
      cvDialog.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    });
  });

  function openPanel(trigger) {
    if (!dialog.open) lastTrigger = trigger;
    const { project, demo } = trigger.dataset;
    const title = $('#window-title');
    contents.replaceChildren();
    illustration.replaceChildren();
    if (project) {
      const card = document.getElementById(project);
      title.textContent = trigger.textContent;
      const img = card.querySelector('.cover img').cloneNode();
      img.className = project;
      illustration.append(img);
      contents.append(card.querySelector('.detail').cloneNode(true));
    } else if (demo) {
      title.textContent = { violet:'Violet', guard:'Playwright', sdlc:'Agentic SDLC' }[demo];
      window.openExperiment(contents, demo, language);
    } else {
      title.textContent = tr('Gato nos telhados','Rooftop Cat','Gato en los tejados');
      disposeGame = window.startCatGame(contents, language);
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('.dismiss').focus({preventScroll:true});
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-project], [data-demo], [data-game]');
    if (trigger) openPanel(trigger);
  });
  // Only contact the film host when someone chooses to watch.
  contents.addEventListener('click', event => {
    const play = event.target.closest('[data-film]');
    if (!play || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const video = document.createElement('video');
    if (!video.canPlayType('video/mp4')) return;
    event.preventDefault();
    if (!illustration.querySelector('video')) {
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.setAttribute('aria-label', tr('Curta do rei Pudim, legendado em português','King Pudim short, captioned in Portuguese','Corto del rey Pudim con subtítulos en portugués'));
      video.src = play.href;
      illustration.replaceChildren(video);
      video.play().catch(() => { /* The player and original link remain available. */ });
      play.removeAttribute('data-film');
      play.textContent = tr('Abrir vídeo em outra aba','Open video in new tab','Abrir vídeo en otra pestaña');
      dialog.scrollTop = 0;
      video.focus({preventScroll:true});
    }
  });
  for (const panel of [dialog, cvDialog]) {
    panel.querySelector('.dismiss').addEventListener('click', () => panel.close());
    panel.addEventListener('click', e => {
      if (e.target !== panel) return;
      const {left,right,top,bottom} = panel.getBoundingClientRect();
      if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) panel.close();
    });
  }
  dialog.addEventListener('close', () => {
    disposeGame?.();
    disposeGame = null;
    contents.replaceChildren();
    illustration.replaceChildren();
    lastTrigger?.focus({preventScroll:true});
  });

  let copyTimer;
  $('#copy').addEventListener('click', async () => {
    const email = $('.email a');
    const status = $('.copy-info');
    try {
      await navigator.clipboard.writeText(email.textContent);
      status.textContent = tr('E-mail copiado!','Email copied!','¡Correo copiado!');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      status.textContent = tr('Selecione Copiar no menu do dispositivo.','Choose Copy from your device menu.','Elige Copiar en el menú de tu dispositivo.');
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { status.textContent = ''; }, 3500);
  });

  // A short original arpeggio. Create the audio graph only after a click.
  function playMusic() {
    const audio = new AudioContext();
    const master = audio.createGain();
    master.gain.value = 0.16;
    master.connect(audio.destination);
    const chords = [[38,54,57,61,64],[33,52,56,59,61],[40,56,59,62,66],[35,54,57,61,62]];
    const notes = [1,3,2,4,1,2,3,2];
    const melody = [73,0,76,0,78,0,0,0,76,0,73,71,0,0,69,0,71,0,0,73,0,71,68,0,66,0,69,0,0,0,0,0];
    let index = 0;
    let next = audio.currentTime + 0.04;
    function voice(note, start, duration, level, waveform) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = waveform;
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(level, start + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001,start + duration);
      osc.connect(gain).connect(master);
      osc.start(start);
      osc.stop(start + duration + 0.01);
    }
    function schedule() {
      next = Math.max(audio.currentTime,next);
      while (next < audio.currentTime + 0.35) {
        const chord = chords[Math.floor(index / 8)];
        if (index % 8 === 0) voice(chord[0],next,4.8,0.64,'sine');
        voice(chord[notes[index % 8]],next,1.75,0.31,'sine');
        if (melody[index]) voice(melody[index],next,2.4,0.18,'triangle');
        index = (index + 1) % melody.length;
        next += 0.405;
      }
    }
    schedule();
    const timer = setInterval(schedule, 180);
    return {
      audio,
      stop() {
        clearInterval(timer);
        master.gain.setTargetAtTime(0,audio.currentTime,0.03);
        setTimeout(() => audio.close(), 160);
      }
    };
  }
  function updateSoundLabel() {
    $('#sound-label').textContent = music ? tr('Som on','Sound on','Con sonido') : tr('Som off','Sound off','Sin sonido');
    sound.setAttribute('aria-pressed',String(!!music));
    sound.setAttribute('aria-label', $('#sound-label').textContent + tr(' · Música ambiente', ' · Background music',' · Música de fondo'));
  }
  if (!window.AudioContext) sound.hidden = true;
  sound.addEventListener('click', () => {
    if (music) { music.stop(); music = null; }
    else music = playMusic();
    updateSoundLabel();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) music?.audio.suspend();
    else music?.audio.resume();
  });

  const sky = $('.sparkles');
  for (let n = 1; n < 26; n++) {
    const star = document.createElement('i');
    star.style.left = (n * 61.8 % 100) + '%';
    star.style.top = (n * n * 6.824 % 89) + '%';
    star.style.setProperty('--speed', (1.3 + n % 13 / 6) + 's');
    star.style.setProperty('--delay', (-n % 7) + 's');
    sky.append(star);
  }
  let saved;
  try { saved = localStorage.getItem('ml-language'); } catch { /* Optional. */ }
  setLang(params.get('lang') || saved || 'en');
  $('#year').textContent = new Date().getFullYear();
})();
