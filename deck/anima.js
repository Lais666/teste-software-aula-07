/* Anima — cenas animadas para os slides de Teste de Software (usa os eventos do deck.js).
   Anima.cena(id, async (c, arg) => {...}, {auto})  roda ao entrar no slide; botão "↺ Repetir" automático
   Anima.passos(id, [f0, f1, ...])                  roda uma função por passo (data-s) do slide
   Anima.rodar(id, arg)                             roda a cena de novo
   No começo de cada cena, todo elemento [data-cena] do slide volta ao HTML original.
   c.espera(ms) · c.digita(el[, texto]) · c.codigo(el, py) · c.apaga(el, n) · c.clica(el) · c.preenche(input, txt) · c.num(el, de, ate, ms, fmt) */
(() => {
  const FIM = Symbol("fim"), cenas = {}, roteiros = {};
  const A = (window.Anima = { vel: +(new URLSearchParams(location.search).get("vel") || 1) });
  let atual = null;
  const esc = s => s.replace(/[&<>]/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[x]));

  /* cores do Python */
  A.pinta = py => {
    const re = /(#.*)|("[^"\n]*")|\b(def|if|else|elif|return|for|in|import|from|assert|while|and|or|not|True|False|None)\b|\b(\d+(?:\.\d+)?)\b|([a-zA-Z_]\w*)(?=\()/g;
    let r = "", k = 0;
    py.replace(re, (m, c, s, p, n, f, pos) => { r += esc(py.slice(k, pos)) + `<span class="${c ? "c" : s ? "s" : p ? "k" : n ? "n" : "f"}">${esc(m)}</span>`; k = pos + m.length; return m; });
    return r + esc(py.slice(k));
  };
  A.linhas = py => py.split("\n").map((l, i) => `<span class="ln" data-l="${i + 1}">${A.pinta(l) || " "}</span>`).join("");

  class Cena {
    constructor(slide) { this.slide = slide; this.vivo = true; this.fins = []; }
    mata() { if (!this.vivo) return; this.vivo = false; this.fins.forEach(f => f()); this.mouse?.remove(); }
    checa() { if (!this.vivo) throw FIM; }
    $(s) { return this.slide.querySelector(s); }
    $$(s) { return [...this.slide.querySelectorAll(s)]; }
    async espera(ms) { this.checa(); await new Promise(r => setTimeout(r, ms / A.vel)); this.checa(); }
    /* digita o que já está no elemento, letra por letra, sem perder as cores */
    async digita(el, texto, ritmo = 32) {
      this.checa();
      if (texto !== undefined) el.textContent = texto;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nos = [];
      while (w.nextNode()) nos.push([w.currentNode, w.currentNode.data]);
      const alt = el.style.minHeight;
      if (el.offsetHeight) el.style.minHeight = el.offsetHeight + "px";
      const cur = document.createElement("i"); cur.className = "cursor-txt";
      let feito = false;
      const fim = () => { if (feito) return; feito = true; nos.forEach(([n, t]) => (n.data = t)); cur.remove(); el.style.minHeight = alt; };
      this.fins.push(fim);
      nos.forEach(([n]) => (n.data = ""));
      for (const [n, t] of nos) {
        n.after(cur);
        for (let i = 1; i <= t.length; i++) {
          n.data = t.slice(0, i);
          if (t[i - 1] === " " && t[i] === " ") continue;
          await this.espera(ritmo * (.6 + Math.random() * .8));
        }
      }
      fim();
    }
    /* escreve um bloco de código Python linha por linha */
    async codigo(el, py, ritmo = 32) {
      el.innerHTML = A.linhas(py);
      const ls = [...el.querySelectorAll(".ln")];
      ls.forEach(l => (l.style.visibility = "hidden"));
      this.fins.push(() => ls.forEach(l => (l.style.visibility = "")));
      for (const l of ls) { l.style.visibility = ""; await this.digita(l, undefined, ritmo); await this.espera(110); }
      return ls;
    }
    async apaga(el, n = el.textContent.length) { for (; n > 0; n--) { el.textContent = el.textContent.slice(0, -1); await this.espera(70); } }
    /* mouse de mentira */
    async vai(alvo) {
      this.checa();
      const el = typeof alvo === "string" ? this.$(alvo) : alvo;
      if (!this.mouse) {
        this.mouse = document.createElement("div"); this.mouse.className = "mouse-fake";
        this.mouse.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.7.9L16 21.6l-3 1.4-3.6-7.2L4 20z" fill="#111214" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
        this.mouse.style.left = "1100px"; this.mouse.style.top = "820px";
        this.slide.append(this.mouse); void this.mouse.offsetWidth;
      }
      const s = this.slide.getBoundingClientRect(), r = el.getBoundingClientRect(), k = s.width / 1600;
      this.mouse.style.left = (r.left + r.width / 2 - s.left) / k + "px";
      this.mouse.style.top = (r.top + r.height * .78 - s.top) / k + "px";
      await this.espera(620);
      return el;
    }
    async clica(alvo) {
      const el = await this.vai(alvo);
      this.mouse.classList.remove("toque"); void this.mouse.offsetWidth; this.mouse.classList.add("toque");
      el.classList.add("apertado"); await this.espera(170); el.classList.remove("apertado");
      return el;
    }
    async preenche(alvo, txt) {
      const el = await this.clica(alvo);
      el.value = "";
      for (const ch of txt) { el.value += ch; await this.espera(95); }
      await this.espera(120);
    }
    async num(el, de, ate, ms, fmt = v => Math.round(v).toLocaleString("pt-BR"), curva = p => p) {
      const t0 = performance.now(), dur = ms / A.vel;
      for (;;) { const p = Math.min(1, (performance.now() - t0) / dur); el.textContent = fmt(de + (ate - de) * curva(p)); if (p >= 1) break;
        await new Promise(r => setTimeout(r, 30)); this.checa(); }
    }
    mostra(...els) { els.forEach(e => { const x = typeof e === "string" ? this.$(e) : e; x.classList.add("vis"); }); }
  }

  const zera = slide => slide.querySelectorAll("[data-cena]").forEach(e => {
    if (!e._orig) e._orig = [e.innerHTML, e.className]; else { e.innerHTML = e._orig[0]; e.className = e._orig[1]; } });
  function comeca(slide, fn, arg) {
    atual?.mata(); const c = (atual = new Cena(slide));
    A.erro = null;
    return Promise.resolve().then(() => fn(c, arg)).then(() => { c.mouse?.classList.add("some"); c.acabou = true; }, e => { if (e !== FIM) { A.erro = e; console.error("Anima", slide.id, e); } });
  }
  A.rodar = (id, arg) => { const s = document.getElementById(id); zera(s); return comeca(s, cenas[id].fn, arg); };
  A.cena = (id, fn, op = {}) => {
    const s = document.getElementById(id); cenas[id] = { fn, auto: op.auto !== false }; zera(s);
    if (op.repetir !== false) {
      const b = document.createElement("button"); b.className = "repetir"; b.textContent = op.rotulo || "↺ Repetir"; s.append(b);
      b.onclick = () => A.rodar(id);
    }
  };
  A.passos = (id, fns) => { roteiros[id] = fns; zera(document.getElementById(id)); };
  A.parar = () => atual?.mata();
  Object.defineProperty(A, "agora", { get: () => atual });

  addEventListener("deck:entra", e => { atual?.mata(); atual = null; const s = e.detail.slide, c = cenas[s.id]; if (!c) return; zera(s); if (c.auto) A.rodar(s.id); });
  addEventListener("deck:passo", e => { const { slide, passo } = e.detail, f = roteiros[slide.id]; if (!f) return; atual?.mata(); if (f[passo]) comeca(slide, f[passo]); });
})();
