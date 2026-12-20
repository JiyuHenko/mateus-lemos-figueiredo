(() => {
  'use strict';

  // Each opening creates an isolated, in-memory example. No file, API or storage access.
  const icons = {
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    check: 'M4 12l5 5L20 6',
    alert: 'M12 7v6m0 4h.01M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0',
    lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17"
    fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${icons[name]}"/></svg>`;

  function violet(root, t) {
    root.innerHTML = `
      <p class="lab-lead">${t('“Violet, o que tem na minha pasta de projetos?”', '“Violet, what’s in my projects folder?”', '«Violet, ¿qué hay en mi carpeta de proyectos?»')}</p>
      <div class="lab-panel">
        <div class="lab-line">
          <span class="lab-label">${t('Ação proposta', 'Proposed action', 'Acción propuesta')}</span>
          <span class="lab-scope">${icon('lock')} ${t('Só leitura', 'Read only', 'Solo lectura')}</span>
        </div>
        <code class="lab-code">list_directory(<span>"./${root.lang === 'es' ? 'proyectos' : 'projects'}"</span>)</code>
        <ol class="lab-trace"></ol>
      </div>
      <p class="lab-status" role="status"></p>
      <div class="lab-controls">
        <button type="button" class="lab-action" data-action="start">${t('Simular pedido', 'Simulate request', 'Simular solicitud')} ${icon('arrow')}</button>
        <button type="button" class="lab-action" data-action="allow">${icon('check')} ${t('Autorizar', 'Approve', 'Autorizar')}</button>
        <button type="button" class="lab-action" data-action="deny">${t('Recusar', 'Deny', 'Rechazar')}</button>
        <button type="button" class="lab-action" data-action="reset">${icon('reset')} ${t('Recomeçar', 'Reset', 'Reiniciar')}</button>
      </div>`;
    const steps = [
      t('Violet propõe listar o conteúdo da pasta.', 'Violet proposes listing the folder contents.', 'Violet propone mostrar el contenido de la carpeta.'),
      t('A ferramenta pede autorização para ler os nomes.', 'The tool asks for permission to read the names.', 'La herramienta pide permiso para leer los nombres.')
    ];
    const status = root.querySelector('.lab-status');
    const buttons = root.querySelectorAll('[data-action]');
    function show(action, moveFocus) {
      const ready = action === 'reset';
      const waiting = action === 'start';
      const allowed = action === 'allow';
      const log = steps.slice(0, ready ? 1 : 2);
      if (allowed) log.push(t('A ferramenta devolve a lista para a Violet.', 'The tool returns the list to Violet.', 'La herramienta le devuelve la lista a Violet.'));
      if (action === 'deny') log.push(t('O pedido para na etapa de autorização.', 'The request stops at the permission check.', 'La solicitud se detiene al comprobar los permisos.'));
      root.querySelector('.lab-trace').innerHTML = log.map(line => `<li>${line}</li>`).join('');
      status.textContent = ready ? t('Você decide se a Violet pode continuar. A simulação não acessa seus arquivos.', 'You decide if Violet can proceed. The simulation never accesses your files.', 'Tú decides si Violet puede continuar. La simulación no accede a tus archivos.')
        : waiting ? t('Autorizar a leitura dos nomes em ./projects?', 'Allow Violet to list the names in ./projects?', '¿Permites que Violet lea los nombres en ./proyectos?')
        : allowed ? t('Violet respondeu “Encontrei três pastas de projetos e dois arquivos README.”', 'Violet replied “I found three project folders and two README files.”', 'Violet respondió «Encontré tres carpetas de proyectos y dos archivos README».')
        : t('Você recusou o pedido. A Violet ficou sem acesso à lista.', 'You denied the request. Violet never received the list.', 'Rechazaste la solicitud. Violet no recibió la lista.');
      status.dataset.tone = allowed ? 'pass' : action === 'deny' ? 'warn' : '';
      const visible = ready ? ['start'] : waiting ? ['allow', 'deny', 'reset'] : ['reset'];
      buttons.forEach(button => { button.hidden = !visible.includes(button.dataset.action); });
      if (moveFocus) root.querySelector('button:not([hidden])').focus({ preventScroll: true });
    }
    buttons.forEach(button => button.addEventListener('click', () => show(button.dataset.action, true)));
    show('reset', false);
  }

  function guard(root, t) {
    const [name, path, save, saved] = root.lang === 'es'
      ? ['guarda los ajustes', 'ajustes', 'Guardar', 'Guardado']
      : ['saves settings', 'settings', 'Save', 'Saved'];
    const samples = [
      `test.only('${name}', async ({ page }) => {
  await page.goto('/${path}');
  await page.waitForTimeout(5000);
  await page.locator('#save').click();
});`,
      `test('${name}', async ({ page }) => {
  await page.goto('/${path}');
  await page.getByRole('button', { name: '${save}' }).click();
  await expect(page.getByText('${saved}')).toBeVisible();
});`
    ];
    root.innerHTML = `
      <p class="lab-lead">${t('Edite o teste ou compare as duas versões. A análise procura padrões no texto sem executar o código.', 'Edit the test or compare both versions. The checker looks for patterns in the text without running the code.', 'Edita la prueba o compara las dos versiones. El análisis busca patrones en el texto sin ejecutar el código.')}</p>
      <div class="lab-line">
        <span class="lab-label">${path}.spec.js</span>
        <div class="lab-switch">
          <button type="button">${t('Com falhas', 'With issues', 'Con errores')}</button>
          <button type="button">${t('Corrigido', 'Fixed', 'Corregida')}</button>
        </div>
      </div>
      <textarea class="lab-editor" aria-label="${t('Teste editável do Playwright', 'Editable Playwright test', 'Prueba editable de Playwright')}"
        rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea>
      <div class="lab-line">
        <button type="button" class="lab-action">${t('Verificar teste', 'Check test', 'Revisar prueba')} ${icon('arrow')}</button>
        <span class="lab-score" role="status"></span>
      </div>
      <ul class="lab-report"></ul>`;
    const editor = root.querySelector('textarea');
    const presets = root.querySelectorAll('.lab-switch button');
    const score = root.querySelector('.lab-score');
    const report = root.querySelector('.lab-report');
    const run = root.querySelector('.lab-action');
    function edited() {
      presets.forEach((button, i) => button.setAttribute('aria-pressed', String(editor.value === samples[i])));
      report.replaceChildren();
      run.disabled = !editor.value.trim();
      score.textContent = run.disabled ? t('Digite um teste', 'Enter a test', 'Escribe una prueba') : t('Teste editado', 'Test edited', 'Prueba editada');
    }
    function check() {
      // Ignore common strings and comments. These four hints are intentionally not a JS parser.
      const code = editor.value.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, ' ');
      const checks = [
        [!/\b(test|describe)\s*\.\s*only\s*\(/.test(code), t('Sem .only', 'No .only', 'Sin .only'), t('Remova .only para rodar os outros testes.', 'Remove .only to run the other tests.', 'Quita .only para ejecutar las demás pruebas.')],
        [!/\b(test|describe)\s*\.\s*skip\s*\(/.test(code), t('Sem .skip', 'No .skip', 'Sin .skip'), t('Confira se .skip é intencional.', 'Check whether .skip is intentional.', 'Comprueba si usaste .skip a propósito.')],
        [/\bexpect\s*\(/.test(code), t('Há uma chamada a expect().', 'Found an expect() call.', 'Hay una llamada a expect().'), t('Confira o resultado com expect().', 'Verify the result with expect().', 'Verifica el resultado con expect().')],
        [!/\bwaitForTimeout\s*\(/.test(code), t('Sem espera fixa.', 'No fixed delay.', 'Sin esperas fijas.'), t('Troque waitForTimeout por uma condição visível.', 'Replace waitForTimeout with a visible condition.', 'Sustituye waitForTimeout por una condición visible.')]
      ];
      const passed = checks.filter(([ok]) => ok).length;
      score.textContent = t(`${passed} de 4 sem alerta`, `${passed} of 4 passed`, `${passed} de 4 sin alertas`);
      report.innerHTML = checks.map(([ok, good, hint]) => `
        <li data-tone="${ok ? 'pass' : 'warn'}">${icon(ok ? 'check' : 'alert')}<span>${ok ? good : hint}</span></li>`).join('');
    }
    function load(index) {
      editor.value = samples[index];
      edited();
      check();
    }
    presets.forEach((button, i) => button.addEventListener('click', () => load(i)));
    editor.addEventListener('input', edited);
    run.addEventListener('click', check);
    load(0);
  }

  function sdlc(root, t) {
    const stages = [
      [
        t('Ler as instruções do repositório e definir o escopo.', 'Read the repository instructions and define the scope.', 'Leer las instrucciones del repositorio y definir el alcance.'),
        t('Verificar os tipos e rodar o linter.', 'Run type checks and the linter.', 'Comprobar los tipos y ejecutar el linter.'),
        t('Testar o formulário em que o botão aparece.', 'Test the form that contains the button.', 'Probar el formulario que contiene el botón.'),
        t('Revisar as alterações feitas pelo agente.', 'Review the agent’s changes.', 'Revisar los cambios del agente.')
      ],
      [
        t('Executar todos os testes e gerar a versão de produção.', 'Run all tests and build for production.', 'Ejecutar todas las pruebas y generar la versión de producción.'),
        t('Conferir as permissões e a configuração do ambiente.', 'Check permissions and environment settings.', 'Revisar los permisos y la configuración del entorno.'),
        t('Salvar no navegador e recarregar a página.', 'Save in the browser and reload the page.', 'Guardar los cambios en el navegador y recargar la página.'),
        t('Consultar o servidor para confirmar o valor gravado.', 'Read the saved value back from the server.', 'Consultar el servidor para confirmar el valor guardado.'),
        t('Registrar o que ainda falta verificar.', 'Record what remains unverified.', 'Anotar lo que queda por comprobar.')
      ]
    ];
    root.innerHTML = `
      <p class="lab-lead">${t('Um agente corrigiu o botão Salvar. Marque o que você conferiria em cada etapa.', 'A coding agent fixed the Save button. Tick the checks you would make at each stage.', 'Un agente de programación corrigió el botón Guardar. Marca lo que revisarías en cada etapa.')}</p>
      <div class="lab-switch">
        <button type="button">${t('Durante o ajuste', 'While coding', 'Durante el ajuste')}</button>
        <button type="button">${t('Antes de publicar', 'Before release', 'Antes de publicar')}</button>
      </div>
      <div class="lab-tasks"></div>
      <div class="lab-line">
        <progress aria-label="${t('Progresso da etapa', 'Stage progress', 'Progreso de la etapa')}"></progress>
        <span class="lab-score" role="status"></span>
      </div>`;
    const buttons = root.querySelectorAll('button');
    const tasks = root.querySelector('.lab-tasks');
    const progress = root.querySelector('progress');
    const selected = stages.map(() => new Set());
    function update(index) {
      const count = selected[index].size;
      progress.max = stages[index].length;
      progress.value = count;
      root.querySelector('.lab-score').textContent = t(`${count} de ${progress.max} itens`, `${count} of ${progress.max} checks`, `${count} de ${progress.max} controles`);
    }
    function select(index) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
      const done = selected[index];
      tasks.innerHTML = stages[index].map((label, i) => `
        <label><input type="checkbox" ${done.has(i) ? 'checked' : ''}><span>${label}</span></label>`).join('');
      tasks.querySelectorAll('input').forEach((input, i) => input.addEventListener('change', () => {
        if (input.checked) done.add(i);
        else done.delete(i);
        update(index);
      }));
      update(index);
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
    select(0);
  }

  window.openExperiment = (container, demo, lang) => {
    const t = (pt, en, es) => lang === 'es' ? es : lang === 'en' ? en : pt;
    const root = document.createElement('div');
    root.className = 'ml-lab';
    root.lang = t('pt-BR', 'en', 'es');
    ({ violet, guard, sdlc })[demo](root, t);
    const note = document.createElement('small');
    note.className = 'lab-note';
    note.textContent = t('Exemplo fictício no navegador, sem código interno ou dados de clientes.', 'Fictional browser demo. No internal code or client data.', 'Simulación en el navegador con datos ficticios, sin código interno ni información de clientes.');
    root.append(note);
    container.replaceChildren(root);
  };
})();
