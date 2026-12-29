/* Uso no celular, igual em todos os controles: abas embaixo, filtros sempre à mão, tabelas largas em cartões e barra de
   rolagem que some. O desenho está em css/celular.css. Chamar depois que o app desenhou a página:
     celular({ abas: ["painel", …],          as que ficam na barra quando há mais de 5 (sem isso, as 4 primeiras); o resto vai para "Mais"
               curto: { lancar: "Lançar" },  nome curto de uma aba, só na barra
               tabelas: { "#t": 0 } })       tabela (ou caixa que a contém) → coluna que vira título do cartão; null = desenho próprio no CSS do site */
const $ = (s, r = document) => r.querySelector(s);
const DES = { painel: "M4 19V10M10 19V5M16 19v-7M21 19H3", agenda: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", gaiola: "M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10", lista: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  lapis: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", folha: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5", subir: "M12 16V5m0 0-4.5 4.5M12 5l4.5 4.5M5 19h14", cadeado: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3", mais: "M5 12h.01M12 12h.01M19 12h.01" };
const ICONE = { semana: "agenda", cron: "agenda", prog: "agenda", meses: "agenda", arm: "gaiola", lancar: "lapis", lanc: "lapis", relatorio: "folha", dados: "lista", estacas: "lista", wla: "cadeado", hist: "lista", atualizar: "subir" };
const svg = (n) => `<svg class="mb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${DES[n]}"/></svg>`;
const folhaDe = (rotulo, html) => {                  // janela que sobe de baixo; toque fora fecha
  const d = document.createElement("dialog"); d.className = "folha-m"; d.setAttribute("aria-label", rotulo); d.innerHTML = html; document.body.append(d);
  d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); }); return d;
};

function barra({ abas = [], curto = {} }) {
  const nav = $("nav.abas"); if (!nav) return;
  const id = (b) => b.dataset.tab || b.dataset.t, todas = [...nav.querySelectorAll("button")].filter((b) => getComputedStyle(b).display !== "none");
  if (todas.length < 2) { nav.classList.add("uma"); return; }
  const na = todas.length <= 5 ? todas : todas.filter((b, i) => (abas.length ? abas.includes(id(b)) : i < 4)), fora = todas.filter((b) => !na.includes(b));
  na.forEach((b) => { b.classList.add("mb"); b.insertAdjacentHTML("afterbegin", svg(ICONE[id(b)] || "painel")); if (curto[id(b)]) b.dataset.curto = curto[id(b)]; });
  document.body.classList.add("com-abas");
  if (!fora.length) return;
  const f = folhaDe("Outras abas", `<div class="mais-l"></div>`), m = document.createElement("button");
  m.type = "button"; m.className = "mb mais"; m.setAttribute("aria-haspopup", "dialog"); m.innerHTML = svg("mais") + "Mais"; nav.append(m);
  m.addEventListener("click", (ev) => {               // o clique não pode chegar ao nav: o app trataria "Mais" como uma aba
    ev.stopPropagation();
    $(".mais-l", f).replaceChildren(...fora.map((b) => { const c = document.createElement("button"); c.type = "button"; c.textContent = b.textContent.trim(); c.classList.toggle("on", b.classList.contains("on")); c.onclick = () => { f.close(); b.click(); scrollTo(0, 0); }; return c; }));
    f.showModal();
  });
}

/* filtros: quando saem da tela, um botão flutuante abre os mesmos filtros numa folha embaixo */
function filtros() {
  const lista = document.querySelectorAll(".tab .filters.seg-tabs"); if (!lista.length) return;
  document.body.insertAdjacentHTML("beforeend", `<button type="button" class="fil-bt" id="fil-bt" aria-haspopup="dialog" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span id="fil-n">Filtros</span></button>`);
  const folha = folhaDe("Filtros", `<div id="fil-c"></div><div class="fil-r"><button type="button" class="btn sec" id="fil-limpa">Limpar</button><button type="button" class="btn" id="fil-ok">Pronto</button></div>`);
  const bt = $("#fil-bt"), corpo = $("#fil-c"), lugar = document.createElement("div"), daAba = () => $(".tab.on .filters.seg-tabs");
  const marcados = (f) => [...f.querySelectorAll(".seg-group button.on")].filter((b) => b.dataset.v).map((b) => b.textContent.trim());
  const mostra = () => { const f = daAba(); bt.hidden = folha.open || !f || f.getBoundingClientRect().bottom > 0; if (!bt.hidden) $("#fil-n").textContent = marcados(f).join(", ") || "Filtros"; };
  const olho = new IntersectionObserver(mostra); lista.forEach((f) => olho.observe(f));
  document.addEventListener("click", () => requestAnimationFrame(mostra));   // troca de aba
  bt.onclick = () => {   // os próprios filtros vão para a folha; no lugar deles fica um vazio da mesma altura, para a página não pular
    const f = daAba(); lugar.style.height = f.offsetHeight + parseFloat(getComputedStyle(f).marginBottom) + "px"; f.replaceWith(lugar); corpo.replaceChildren(f); folha.showModal(); mostra();
  };
  folha.addEventListener("close", () => { lugar.replaceWith(corpo.firstElementChild); mostra(); });
  $("#fil-ok").onclick = () => folha.close();
  $("#fil-limpa").onclick = () => corpo.querySelectorAll('.seg-group button[data-v=""]:not(.on)').forEach((b) => b.click());
}

/* tabelas em cartões: cada célula leva o nome da coluna */
function cartoes(tabelas) {
  const cel = matchMedia("(max-width:640px)"), alvos = Object.keys(tabelas).map((s) => [s, $(s.split(" ")[0])]).filter(([, e]) => e);
  const rotula = ([s, el]) => {
    if (!cel.matches) return;
    const t = el.matches("table") ? el : s.includes(" ") ? $(s) : $("table", el), cab = t?.tHead?.rows[0] || t?.rows[0]; if (!cab || !cab.querySelector("th")) return;
    t.classList.add("cart"); cab.classList.add("cab"); if (tabelas[s] === null) return;
    const n = [...cab.cells].map((c) => c.textContent.trim());
    for (const r of t.rows) if (r !== cab && r.cells.length === n.length) [...r.cells].forEach((c, i) => {
      if (i === tabelas[s]) c.classList.add("ct"); else c.dataset.l = n[i];
      c.classList.toggle("vz", !c.childElementCount && /^[–—]?$/.test(c.textContent.trim()));
    });
  };
  const vigia = new MutationObserver((l) => { const m = new Set(l.map((x) => x.target)); alvos.filter(([, e]) => m.has(e)).forEach(rotula); });
  alvos.forEach((a) => { vigia.observe(a[1], { childList: true }); rotula(a); }); cel.addEventListener("change", () => alvos.forEach(rotula));
}

/* barra de rolagem: aparece ao rolar e some depois de um instante */
function rolagem() {
  const some = new WeakMap();
  document.addEventListener("scroll", (ev) => {
    const e = ev.target === document ? document.documentElement : ev.target; e.classList.add("rolando");
    clearTimeout(some.get(e)); some.set(e, setTimeout(() => e.classList.remove("rolando"), 900));
  }, { capture: true, passive: true });
}

export function celular({ tabelas = {}, ...o } = {}) { barra(o); filtros(); cartoes(tabelas); rolagem(); }
