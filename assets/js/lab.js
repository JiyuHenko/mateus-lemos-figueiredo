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
      <p class="lab-lead">${t('“Violet, o que tem na minha pasta de projetos?”', '“Violet, what’s in my projects folder?”')}</p>
      <div class="lab-panel">
        <div class="lab-line">
          <span class="lab-label">${t('Ação proposta', 'Proposed action')}</span>
          <span class="lab-scope">${icon('lock')} ${t('Só leitura', 'Read only')}</span>
        </div>
        <code class="lab-code">list_directory(<span>"./projects"</span>)</code>
        <ol class="lab-trace"></ol>
      </div>
      <p class="lab-status" role="status"></p>
      <div class="lab-controls">
        <button type="button" class="lab-action" data-action="start">${t('Simular pedido', 'Simulate request')} ${icon('arrow')}</button>
        <button type="button" class="lab-action" data-action="allow">${icon('check')} ${t('Autorizar', 'Approve')}</button>
        <button type="button" class="lab-action" data-action="deny">${t('Recusar', 'Deny')}</button>
        <button type="button" class="lab-action" data-action="reset">${icon('reset')} ${t('Recomeçar', 'Reset')}</button>
      </div>`;
    const steps = [
      t('Violet propõe listar o conteúdo da pasta.', 'Violet proposes listing the folder contents.'),
      t('A ferramenta pede autorização para ler os nomes.', 'The tool asks for permission to read the names.')
    ];
    const status = root.querySelector('.lab-status');
    const buttons = root.querySelectorAll('[data-action]');
    function show(action, moveFocus) {
      const ready = action === 'reset';
      const waiting = action === 'start';
      const allowed = action === 'allow';
      const log = steps.slice(0, ready ? 1 : 2);
      if (allowed) log.push(t('A ferramenta devolve a lista para a Violet.', 'The tool returns the list to Violet.'));
      if (action === 'deny') log.push(t('O pedido para na etapa de autorização.', 'The request stops at the permission check.'));
      root.querySelector('.lab-trace').innerHTML = log.map(line => `<li>${line}</li>`).join('');
      status.textContent = ready ? t('Você decide se a Violet pode continuar. A simulação não acessa seus arquivos.', 'You decide if Violet can proceed. The simulation never accesses your files.')
        : waiting ? t('Autorizar a leitura dos nomes em ./projects?', 'Allow Violet to list the names in ./projects?')
        : allowed ? t('Violet respondeu “Encontrei três pastas de projetos e dois arquivos README.”', 'Violet replied “I found three project folders and two README files.”')
        : t('Você recusou o pedido. A Violet ficou sem acesso à lista.', 'You denied the request. Violet never received the list.');
      status.dataset.tone = allowed ? 'pass' : action === 'deny' ? 'warn' : '';
      const visible = ready ? ['start'] : waiting ? ['allow', 'deny', 'reset'] : ['reset'];
      buttons.forEach(button => { button.hidden = !visible.includes(button.dataset.action); });
      if (moveFocus) root.querySelector('button:not([hidden])').focus({ preventScroll: true });
    }
    buttons.forEach(button => button.addEventListener('click', () => show(button.dataset.action, true)));
    show('reset', false);
  }

  const samples = [
    `test.only('saves settings', async ({ page }) => {
  await page.goto('/settings');
  await page.waitForTimeout(5000);
  await page.locator('#save').click();
});`,
    `test('saves settings', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
});`
  ];

  function guard(root, t) {
    root.innerHTML = `
      <p class="lab-lead">${t('Edite o teste ou compare as duas versões. A análise procura padrões no texto sem executar o código.', 'Edit the test or compare both versions. The checker looks for patterns in the text without running the code.')}</p>
      <div class="lab-line">
        <span class="lab-label">settings.spec.js</span>
        <div class="lab-switch">
          <button type="button">${t('Com falhas', 'With issues')}</button>
          <button type="button">${t('Corrigido', 'Fixed')}</button>
        </div>
      </div>
      <textarea class="lab-editor" aria-label="${t('Teste editável do Playwright', 'Editable Playwright test')}"
        rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea>
      <div class="lab-line">
        <button type="button" class="lab-action">${t('Verificar teste', 'Check test')} ${icon('arrow')}</button>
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
      score.textContent = run.disabled ? t('Digite um teste', 'Enter a test') : t('Teste editado', 'Test edited');
    }
    function check() {
      // Ignore common strings and comments. These four hints are intentionally not a JS parser.
      const code = editor.value.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, ' ');
      const checks = [
        [!/\b(test|describe)\s*\.\s*only\s*\(/.test(code), t('Sem .only', 'No .only'), t('Remova .only para rodar os outros testes.', 'Remove .only to run the other tests.')],
        [!/\b(test|describe)\s*\.\s*skip\s*\(/.test(code), t('Sem .skip', 'No .skip'), t('Confira se .skip é intencional.', 'Check whether .skip is intentional.')],
        [/\bexpect\s*\(/.test(code), t('Há uma chamada a expect().', 'Found an expect() call.'), t('Confira o resultado com expect().', 'Verify the result with expect().')],
        [!/\bwaitForTimeout\s*\(/.test(code), t('Sem espera fixa.', 'No fixed delay.'), t('Troque waitForTimeout por uma condição visível.', 'Replace waitForTimeout with a visible condition.')]
      ];
      const passed = checks.filter(([ok]) => ok).length;
      score.textContent = t(`${passed} de 4 sem alerta`, `${passed} of 4 passed`);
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
        t('Ler as instruções do repositório e definir o escopo.', 'Read the repository instructions and define the scope.'),
        t('Verificar os tipos e rodar o linter.', 'Run type checks and the linter.'),
        t('Testar o formulário em que o botão aparece.', 'Test the form that contains the button.'),
        t('Revisar as alterações feitas pelo agente.', 'Review the agent’s changes.')
      ],
      [
        t('Executar todos os testes e gerar a versão de produção.', 'Run all tests and build for production.'),
        t('Conferir as permissões e a configuração do ambiente.', 'Check permissions and environment settings.'),
        t('Salvar no navegador e recarregar a página.', 'Save in the browser and reload the page.'),
        t('Consultar o servidor para confirmar o valor gravado.', 'Read the saved value back from the server.'),
        t('Registrar o que ainda falta verificar.', 'Record what remains unverified.')
      ]
    ];
    root.innerHTML = `
      <p class="lab-lead">${t('Um agente corrigiu o botão Salvar. Marque o que você conferiria em cada etapa.', 'A coding agent fixed the Save button. Tick the checks you would make at each stage.')}</p>
      <div class="lab-switch">
        <button type="button">${t('Durante o ajuste', 'While coding')}</button>
        <button type="button">${t('Antes de publicar', 'Before release')}</button>
      </div>
      <div class="lab-tasks"></div>
      <div class="lab-line">
        <progress aria-label="${t('Progresso da etapa', 'Stage progress')}"></progress>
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
      root.querySelector('.lab-score').textContent = t(`${count} de ${progress.max} itens`, `${count} of ${progress.max} checks`);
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
    const t = (pt, en) => lang === 'en' ? en : pt;
    const root = document.createElement('div');
    root.className = 'ml-lab';
    root.lang = t('pt-BR', 'en');
    ({ violet, guard, sdlc })[demo](root, t);
    const note = document.createElement('small');
    note.className = 'lab-note';
    note.textContent = t('Exemplo fictício no navegador, sem código interno ou dados de clientes.', 'Fictional browser demo. No internal code or client data.');
    root.append(note);
    container.replaceChildren(root);
  };
})();
