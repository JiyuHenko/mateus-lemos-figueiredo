(() => {
  'use strict';
  const dialog = document.getElementById('cv-dialog');
  if (!dialog?.showModal) return;
  const get = id => document.getElementById('cv-' + id);
  const scroller = get('scroll');
  const pages = get('pages');
  const outline = get('outline');
  const picker = get('jump');
  const choices = [...dialog.querySelectorAll('[data-cv], [data-cv-lang]')];
  const zoomSteps = [75, 100, 125, 150, 175, 200, 250, 300];
  const workerURL = new URL('../vendor/pdfjs/pdf.worker.min.js', document.currentScript.src);
  let current;
  let zoom = 100;
  let pageNumber = 1;
  let frame;

  function stop() {
    const previous = current;
    current = null;
    cancelAnimationFrame(frame);
    previous?.sheets.forEach(clearSheet);
    previous?.task?.destroy().catch(() => {});
    pages.replaceChildren();
    outline.replaceChildren();
    picker.replaceChildren();
  }

  function clearSheet(sheet) {
    sheet.job?.cancel();
    sheet.job = null;
    sheet.width = 0;
    sheet.element.replaceChildren();
  }

  function setPage(number) {
    pageNumber = number;
    get('page').textContent = number;
    get('prev').disabled = number <= 1;
    get('next').disabled = number >= (current?.sheets.length || 0);
    picker.value = String(number);
    const item = outline.children[number - 1];
    if (!item) return;
    outline.querySelector('[aria-current]')?.removeAttribute('aria-current');
    item.setAttribute('aria-current','page');
    if (item.offsetTop < outline.scrollTop) outline.scrollTop = item.offsetTop;
    const end = item.offsetTop + item.offsetHeight;
    if (end > outline.scrollTop + outline.clientHeight) outline.scrollTop = end - outline.clientHeight;
  }

  function addContents(doc, bookmarks) {
    outline.lang = picker.lang = pages.lang;
    doc.sheets.forEach(({number},index) => {
      const title = bookmarks?.[index]?.title || get('page-label').textContent + ' ' + number;
      const button = document.createElement('button');
      button.dataset.page = String(number).padStart(2,'0');
      button.textContent = title;
      button.addEventListener('click', () => jump(number));
      outline.append(button);
      picker.add(new Option(number + ' · ' + title,number));
    });
  }

  function jump(number) {
    const sheet = current?.sheets[number - 1];
    if (!sheet) return;
    scroller.scrollTop = sheet.element.offsetTop - pages.firstElementChild.offsetTop;
    setPage(number);
  }

  function createLink(doc, annotation, viewport) {
    const {url, dest, rect} = annotation;
    const external = url && /^(https:|mailto:|tel:)/i.test(url);
    if (!external && !Array.isArray(dest)) return;
    const link = document.createElement(external ? 'a' : 'button');
    const [x1, y1] = viewport.convertToViewportPoint(rect[0],rect[1]);
    const [x2, y2] = viewport.convertToViewportPoint(rect[2],rect[3]);
    const width = Math.abs(x2 - x1);
    link.className = 'cv-link';
    Object.assign(link.style, {
      left: Math.min(x1,x2) / viewport.width * 100 + '%',
      top: Math.min(y1,y2) / viewport.height * 100 + '%',
      width: width / viewport.width * 100 + '%',
      height: Math.abs(y2-y1) / viewport.height * 100 + '%'
    });
    if (external) {
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', url.replace(/^(https:\/\/|mailto:|tel:)/,''));
    } else {
      const target = doc.destinations.get(dest[0].num);
      if (!target) return;
      link.setAttribute('aria-label', picker.options[target-1]?.text || get('page-label').textContent + ' ' + target);
      // The miniature progress strips duplicate the toolbar navigation.
      if (width / viewport.width < .04) link.tabIndex = -1;
      link.addEventListener('click', () => {
        jump(target);
        scroller.focus({preventScroll:true});
      });
    }
    return link;
  }

  async function render(doc, sheet, width) {
    if (sheet.width === width) return;
    sheet.job?.cancel();
    sheet.width = width;
    const page = sheet.page;
    const viewport = page.getViewport({scale:width / doc.pageWidth});
    const density = Math.min(2.5, Math.max(devicePixelRatio,1.55), 1950 / width);
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    canvas.width = Math.ceil(viewport.width * density);
    canvas.height = Math.ceil(viewport.height * density);
    const job = page.render({canvas, viewport, transform:[density,0,0,density,0,0]});
    sheet.job = job;
    const valid = () => current === doc && sheet.job === job;
    try {
      await job.promise;
      if (!valid()) return;
      sheet.element.replaceChildren(canvas);
      if (sheet.number === pageNumber) get('loading').hidden = true;
      const text = document.createElement('div');
      text.className = 'cv-text';
      text.style.setProperty('--total-scale-factor', viewport.scale);
      const layer = new doc.engine.TextLayer({container:text, viewport, textContentSource:page.streamTextContent()});
      const [,annotations] = await Promise.all([layer.render(),page.getAnnotations()]);
      if (!valid()) return;
      const links = annotations.map(a => createLink(doc,a,viewport)).filter(Boolean);
      sheet.element.append(text,...links);
    } catch (error) {
      if (valid() && error.name !== 'RenderingCancelledException' && !canvas.isConnected) fail(doc);
    }
  }

  // Keep only visible sheets and a small buffer in memory, including at high zoom.
  function drawVisible() {
    const doc = current;
    if (!doc?.sheets.length) return;
    const top = scroller.scrollTop;
    const height = scroller.clientHeight;
    const bottom = top + height;
    const marker = top + Math.min(height * .42,doc.width * doc.ratio * .5);
    let active = 1;
    for (const sheet of doc.sheets) {
      const start = sheet.element.offsetTop;
      const end = start + sheet.element.offsetHeight;
      if (start <= marker) active = sheet.number;
      if (end >= top - 320 && start <= bottom + 320) {
        render(doc,sheet,doc.width).catch(() => fail(doc));
      } else if (sheet.width) clearSheet(sheet);
    }
    if (bottom >= scroller.scrollHeight - 1 && top > 1) active = doc.sheets.length;
    if (active !== pageNumber) setPage(active);
    if (doc.sheets[active-1].element.querySelector('canvas')) get('loading').hidden = true;
  }

  function layout() {
    const doc = current;
    if (!doc?.sheets.length) return;
    const gap = parseFloat(getComputedStyle(pages).paddingLeft);
    const width = Math.round(Math.min(scroller.clientWidth - 2 * gap, 930) * zoom / 100);
    if (width <= 0) return;
    const left = scroller.scrollLeft;
    const oldWidth = doc.width || width;
    const anchor = (scroller.scrollTop - gap) / (oldWidth * doc.ratio + gap);
    pages.style.width = width + 2 * gap + 'px';
    doc.width = width;
    scroller.scrollTop = Math.max(0, gap + anchor * (width * doc.ratio + gap));
    scroller.scrollLeft = left * width / oldWidth;
    drawVisible();
  }

  function setZoom(percent) {
    zoom = percent;
    get('percent').textContent = zoom + '%';
    get('minus').disabled = zoom === zoomSteps[0];
    get('plus').disabled = zoom === zoomSteps.at(-1);
    layout();
  }

  function fail(doc) {
    if (current !== doc) return;
    stop();
    get('loading').hidden = true;
    get('error').hidden = false;
    get('prev').disabled = get('next').disabled = get('expand').disabled = true;
    if (dialog.classList.contains('reading')) toggleReader();
  }

  async function load(code, kind) {
    if (current?.code === code && current.kind === kind) return;
    const initial = current?.kind === kind ? (current.sheets.length ? pageNumber : current.initial) : 1;
    stop();
    const doc = current = {code,kind,initial,sheets:[],destinations:new Map()};
    const url = kind === 'short' ? 'assets/mateus-lemos-' + code + '.pdf?v=2' : 'assets/mateus-lemos-full-' + code + '.pdf';
    get('download').href = get('open').href = url;
    get('loading').hidden = false;
    get('error').hidden = true;
    get('expand').disabled = false;
    get('total').textContent = kind === 'short' ? 2 : 13;
    pages.lang = code === 'pt' ? 'pt-BR' : code;
    pages.style.width = '';
    setPage(1);
    choices.forEach(button => {
      const pressed = button.dataset.cv === kind || button.dataset.cvLang === code;
      button.setAttribute('aria-pressed', String(pressed));
    });
    dialog.querySelectorAll('.cv-code').forEach(label => label.textContent = code.toUpperCase());
    try {
      const engine = await import('../vendor/pdfjs/pdf.min.js');
      if (current !== doc) return;
      doc.engine = engine;
      engine.GlobalWorkerOptions.workerSrc = workerURL.href;
      doc.task = engine.getDocument({url, useWasm:false, isEvalSupported:false});
      const pdf = await doc.task.promise;
      if (current !== doc) return;
      // All six documents use the same A4 page size and direct page destinations.
      const [sheets, bookmarks] = await Promise.all([
        Promise.all(Array.from({length:pdf.numPages},(_,i) => pdf.getPage(i+1))),
        pdf.getOutline()
      ]);
      if (current !== doc) return;
      const {width,height} = sheets[0].getViewport({scale:1});
      doc.pageWidth = width;
      doc.ratio = height / width;
      get('total').textContent = pdf.numPages;
      doc.sheets = sheets.map((page,i) => {
        const element = document.createElement('div');
        element.className = 'cv-sheet';
        element.style.aspectRatio = width + ' / ' + height;
        pages.append(element);
        doc.destinations.set(page.ref.num,i+1);
        return {page,element,number:i+1};
      });
      addContents(doc,bookmarks);
      scroller.scrollTo(0,0);
      layout();
      jump(Math.min(initial,pdf.numPages));
      drawVisible();
    } catch { fail(doc); }
  }

  function toggleReader() {
    const expanded = dialog.classList.toggle('reading');
    get('expand').setAttribute('aria-pressed',String(expanded));
    layout();
  }
  choices.forEach(button => button.addEventListener('click', () => {
    const selected = name => dialog.querySelector('['+name+'][aria-pressed=true]').getAttribute(name);
    load(button.dataset.cvLang || selected('data-cv-lang'),button.dataset.cv || selected('data-cv'));
  }));
  get('prev').addEventListener('click', () => jump(pageNumber - 1));
  get('next').addEventListener('click', () => jump(pageNumber + 1));
  picker.addEventListener('change', () => jump(Number(picker.value)));
  get('minus').addEventListener('click', () => setZoom(zoomSteps[zoomSteps.indexOf(zoom)-1]));
  get('plus').addEventListener('click', () => setZoom(zoomSteps[zoomSteps.indexOf(zoom)+1]));
  get('fit').addEventListener('click', () => setZoom(100));
  get('expand').addEventListener('click', toggleReader);
  new ResizeObserver(layout).observe(scroller);
  scroller.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(drawVisible);
  }, {passive:true});
  dialog.addEventListener('keydown', event => {
    if (event.target === picker || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      jump(pageNumber + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  dialog.addEventListener('close', () => {
    stop();
    if (dialog.classList.contains('reading')) toggleReader();
  });
  document.querySelectorAll('.resume').forEach(link => {
    link.setAttribute('aria-haspopup','dialog');
    link.setAttribute('aria-controls',dialog.id);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.querySelectorAll('button .sr, #cv-open .sr').forEach(label => label.parentElement.title = label.textContent);
      dialog.showModal();
      setZoom(100);
      load(document.documentElement.lang.split('-')[0],'short');
      dialog.querySelector('[data-cv-lang][aria-pressed=true]').focus({preventScroll:true});
    });
  });
})();
