/* Réplica didática da tela "Teste de Software" do DEV CODE.
   DC.montar(el, cfg) desenha a tela; DC.executar(el, resultados) anima a execução.
   cfg = { url, suites:[{nome, casos:[nome...]}], suiteSel, casoSel, caso, etapas:[[comando, alvo, valor, tag?]], lateral:true }
   resultados = [{ ok:true } | { ok:false, erro:"..." } | { pulado:true }] — um por etapa. */
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function montar(el, cfg) {
    el.classList.add("dc");
    el._cfg = cfg;
    const suites = (cfg.suites || []).map((s, i) =>
      `<div class="dc-suite ${i === (cfg.suiteSel ?? 0) ? "sel" : ""}">${esc(s.nome)}</div>` +
      s.casos.map((c, j) => `<div class="dc-caso ${i === (cfg.suiteSel ?? 0) && j === (cfg.casoSel ?? 0) ? "sel" : ""}" data-su="${i}" data-ca="${j}">${esc(c)}</div>`).join("")).join("");
    const etapas = (cfg.etapas || []).map((e, i) =>
      `<div class="dc-grid dc-row" data-i="${i}"><span class="n">${i + 1}</span><span class="cmd">${esc(e[0])}${e[3] ? `<span class="dc-tag">${esc(e[3])}</span>` : ""}</span><span class="alvo">${esc(e[1])}</span><span class="val">${esc(e[2])}</span></div>`).join("");
    el.innerHTML = `
      <div class="dc-win"><i></i><i></i><i></i><span>DEV CODE — testes.devtest</span></div>
      <div class="dc-top"><span class="dc-brand">Teste de Software</span>
        <div class="dc-url"><label>URL base</label><input readonly value="${esc(cfg.url || "")}"></div>
        <span class="dc-btn pri" data-b="gravar">● Gravar</span><span class="dc-btn" data-b="caso">Executar caso</span><span class="dc-btn" data-b="suite">Executar suíte</span><span class="dc-btn" data-b="tudo">Executar tudo</span></div>
      <div class="dc-status">${esc(cfg.status || "Pronto.")}</div>
      <div class="dc-body" style="${cfg.lateral === false ? "grid-template-columns:1fr" : ""}">
        ${cfg.lateral === false ? "" : `<aside class="dc-side"><div class="h"><span>Suítes · ${(cfg.suites || []).length}</span><span>＋</span></div>${suites}</aside>`}
        <div class="dc-main"><div class="dc-caso-nome">${esc(cfg.caso || "")}</div>
          <div class="dc-grid lab"><span></span><span>Comando</span><span>Alvo / locator</span><span>Valor</span></div>
          <div class="dc-etapas">${etapas}</div></div></div>`;
  }
  function limpar(el) {
    clearTimeout(el._t); (el._ts || []).forEach(clearTimeout); el._ts = [];
    el.querySelectorAll(".dc-row").forEach(r => r.classList.remove("passou", "falhou", "rodando", "pulado", "luz"));
    el.querySelectorAll(".dc-erro, .dc-ms").forEach(e => e.remove());
    el.querySelectorAll(".dc-caso").forEach(c => c.classList.remove("passou", "falhou"));
    el.querySelectorAll(".dc-btn").forEach(b => b.classList.remove("on"));
    status(el, "Pronto.", "");
  }
  function status(el, msg, tipo) { const s = el.querySelector(".dc-status"); s.textContent = msg; s.className = "dc-status " + (tipo || ""); }
  function url(el, nova) { const i = el.querySelector(".dc-url input"); i.value = nova; i.classList.remove("troca"); void i.offsetWidth; i.classList.add("troca"); }
  function luz(el, indices) { el.querySelectorAll(".dc-row").forEach(r => r.classList.toggle("luz", indices.includes(+r.dataset.i))); }
  function executar(el, resultados, opts = {}) {
    limpar(el);
    const passo = opts.passo || 420, linhas = el.querySelectorAll(".dc-row");
    el.querySelector(`.dc-btn[data-b="${opts.botao || "caso"}"]`)?.classList.add("on");
    status(el, "Executando caso de teste…", "info");
    let falhas = 0;
    return new Promise(fim => {
      resultados.forEach((r, i) => {
        el._ts.push(setTimeout(() => linhas[i]?.classList.add("rodando"), i * passo));
        el._ts.push(setTimeout(() => {
          const l = linhas[i]; if (!l) return;
          l.classList.remove("rodando");
          if (r.pulado) { l.classList.add("pulado"); return; }
          l.classList.add(r.ok ? "passou" : "falhou");
          if (r.ms !== undefined) { const t = document.createElement("em"); t.className = "dc-ms" + (r.lento ? " lento" : ""); t.textContent = (r.ok ? "ok · " : "falhou · ") + r.ms.toLocaleString("pt-BR") + " ms"; l.appendChild(t); }
          if (!r.ok) { falhas++; const e = document.createElement("div"); e.className = "dc-erro"; e.textContent = r.erro; l.after(e); }
        }, i * passo + passo * .8));
      });
      el._ts.push(setTimeout(() => {
        const sel = el.querySelector(".dc-caso.sel"); if (sel) sel.classList.add(falhas ? "falhou" : "passou");
        status(el, falhas ? `Execução concluída: ${falhas} etapa(s) falharam. Relatório salvo em relatorios/.` : "Execução concluída: todas as etapas passaram. Relatório salvo em relatorios/.", falhas ? "erro" : "ok");
        fim(falhas);
      }, resultados.length * passo + 200));
    });
  }
  window.DC = { montar, executar, limpar, status, url, luz };
})();
