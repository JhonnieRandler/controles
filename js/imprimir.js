/* PDF de uma tela, igual em todos os controles: A4 deitado, tema claro, sem botões nem filtros, direto para os downloads.
   A tela é montada numa largura fixa de folha, coberta por um aviso, e fotografada página por página (js/relatorio.js).
   Blocos que cabem numa página não são partidos; a página encolhe até 20% se isso evitar uma folha quase vazia. O desenho está em css/base.css (html.imprimindo-tela).
     imprimirTela({ titulo, info, antes })   antes: o que o site precisa redesenhar na largura e no tema da folha
     ligarPdf({ titulo, ao, tela, antes })   põe o botão no topo, depois do botão `ao`; só aparece com `tela` aberta */
import { baixarPdf, comAviso, pagina, pintar } from "./relatorio.js";

const LARG = 1300, MARG = 47, ALT = 890;                         // A4 deitado com 10 mm de margem, em px da tela montada

/** Onde cortar as páginas. blocos: [topo, base] do que não pode ser partido; cabs: cabeçalhos de tabela { y, h, fim } que se
    repetem quando a tabela continua. → [{ y, h, cab, esc }]; esc < 1: a página encolhe um pouco para o bloco não pular inteiro
    para a folha seguinte. Procura o conjunto com menos páginas e, empatando, com menos encolhimento e menos espaço vazio. */
const APERTO = 1.25;                                             // encolhe no máximo a 80%
export function cortes(total, alt, blocos, cabs = []) {
  const max = alt * APERTO, usados = cabs.filter((c) => c.h < alt / 3), lim = max - Math.max(0, ...usados.map((c) => c.h));
  const cabDe = (y) => usados.find((c) => c.y + c.h < y && c.fim > y + 1), corta = ([a, b], y) => a < y - 1 && b > y + 1;
  const duros = blocos.filter(([a, b]) => b - a <= lim), longos = blocos.filter(([a, b]) => b - a > lim);   // o que não cabe em folha nenhuma pode ser partido
  const pontos = [...new Set([...blocos.flat(), total])].filter((y) => y > 1 && y <= total && !duros.some((b) => corta(b, y))).sort((a, b) => a - b);
  const feito = new Map();
  const melhor = (y) => {
    if (y >= total - 1) return { custo: 0 };
    if (feito.has(y)) return feito.get(y);
    const cab = cabDe(y), hc = cab ? cab.h : 0; let r = null;
    let ops = pontos.filter((p) => p > y + 1 && p - y + hc <= max);
    if (!ops.length) ops = [Math.min(total, y + alt - hc)];
    for (const fim of ops) {
      const h = fim - y + hc, esc = Math.min(1, alt / h), vazio = fim >= total - 1 ? 0 : Math.max(0, 1 - h / alt), prox = melhor(fim);
      const custo = 1 + 10 * (1 - esc) ** 2 + 0.05 * vazio ** 2 + (longos.some((b) => corta(b, fim)) ? 0.15 : 0) + prox.custo;
      if (!r || custo < r.custo - 1e-9) r = { custo, fim, cab, esc };
    }
    feito.set(y, r); return r;
  };
  const pags = [];
  for (let y = 0; y < total - 1;) { const { fim, cab, esc } = melhor(y); pags.push({ y, h: fim - y, cab, esc }); y = fim; }
  return pags;
}
function medirPaginas(c) {
  const y0 = c.getBoundingClientRect().top, rel = (e) => { const r = e.getBoundingClientRect(); return [r.top - y0, r.bottom - y0]; };
  const visivel = ([a, b]) => b > a;
  const blocos = [...c.querySelectorAll(".card,.info,.graf,.kpis,tr,li,figure,svg,canvas,p")].map(rel);
  for (const h of c.querySelectorAll("h2,h3,.topo-card,thead,tr.secao,tr.disc,tr.grp")) { const [a, b] = rel(h); if (b > a) blocos.push([a, b + 70]); }   // título não fica sozinho no fim da página
  const cabs = [...c.querySelectorAll("thead")].map((t) => { const [a, b] = rel(t); return { y: a, h: b - a, fim: rel(t.closest("table"))[1] }; }).filter((t) => t.h > 0);
  return cortes(c.getBoundingClientRect().height, ALT, blocos.filter(visivel), cabs);
}
/** Copiar a tela é o que demora: cada foto leva quantas páginas couberem em FAIXA (limite de canvas do iPhone: 16 milhões de pixels). */
const FAIXA = 2690;
async function paginas(main) {
  const prontas = [], faixas = new Map(); let pags = null, i = 0;
  do {
    let ate, y0;
    const t = await pintar(main, { backgroundColor: "#ffffff", windowWidth: LARG + 120, windowHeight: 1000, medir: (c) => {
      pags ??= medirPaginas(c); y0 = pags[i].y; ate = i + 1;
      while (ate < pags.length && pags[ate].y + pags[ate].h - y0 <= FAIXA) ate++;
      return { x: 0, y: y0, width: LARG, height: pags[ate - 1].y + pags[ate - 1].h - y0 };
    } });
    const recorte = (g, y, h, dx, dy, e = 1) => g.drawImage(t, 0, Math.round((y - y0) * 2), t.width, Math.round(h * 2), dx, dy, t.width * e, h * 2 * e);
    for (const { cab } of pags) if (cab && !faixas.has(cab) && cab.y >= y0 && cab.y + cab.h <= y0 + t.height / 2) {      // guarda o cabeçalho da tabela para as páginas seguintes
      const f = document.createElement("canvas"); f.width = t.width; f.height = Math.round(cab.h * 2); recorte(f.getContext("2d"), cab.y, cab.h, 0, 0); faixas.set(cab, f);
    }
    for (; i < ate; i++) {
      const fl = document.createElement("canvas"), g = fl.getContext("2d"), f = faixas.get(pags[i].cab);
      fl.width = (LARG + 2 * MARG) * 2; fl.height = Math.round(fl.width * 595.28 / 841.89); g.fillStyle = "#fff"; g.fillRect(0, 0, fl.width, fl.height);
      const e = pags[i].esc, x = (fl.width - t.width * e) / 2; g.imageSmoothingQuality = "high";
      if (f) g.drawImage(f, x, MARG * 2, f.width * e, f.height * e);
      recorte(g, pags[i].y, pags[i].h, x, MARG * 2 + (f ? f.height * e : 0), e);
      prontas.push(await pagina(fl));
    }
    t.width = t.height = 0;
  } while (i < pags.length);
  return prontas;
}

export const imprimirTela = ({ titulo, info = "", antes = () => {} }) => comAviso(async () => {
  const html = document.documentElement, tema = html.dataset.theme, rolagem = scrollY, main = [...document.querySelectorAll("main")].find((m) => !m.closest(".carregando"));   // o esqueleto também tem um <main>
  const cab = document.createElement("div"); cab.className = "imp-cab";
  for (const [t, v] of [["b", titulo], ["span", info], ["span", `gerado em ${new Date().toLocaleDateString("pt-BR")}`]]) { const e = document.createElement(t); e.textContent = v; cab.append(e); }
  try {
    html.classList.add("imprimindo-tela"); main.classList.add("imp-raiz"); main.prepend(cab);
    html.dataset.theme = "light"; dispatchEvent(new Event("tema"));
    await new Promise((r) => setTimeout(r, 450)); await antes();   // os gráficos se redesenham na largura da folha
    const nome = `${titulo} ${new Date().toLocaleDateString("sv-SE")}`.normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_");
    baixarPdf(await paginas(main), nome, 841.89, 595.28);
  } finally {
    cab.remove(); html.classList.remove("imprimindo-tela"); main.classList.remove("imp-raiz");
    if (tema) html.dataset.theme = tema; else delete html.dataset.theme;
    dispatchEvent(new Event("tema")); scrollTo(0, rolagem);
    await new Promise((r) => setTimeout(r, 350)); await antes();   // a tela volta ao normal ainda coberta pelo aviso
  }
});

/** O que está escolhido nos filtros da tela, para o cabeçalho do PDF. */
function filtros(tela) {
  const f = tela.querySelector(".filters") || tela.closest("main").querySelector(":scope>.filters"); if (!f) return "";
  return [...f.querySelectorAll("button.on,select,input[type=date]")].filter((e) => e.tagName !== "SELECT" || e.value)
    .map((e) => (e.type === "date" ? e.value.split("-").reverse().join("/") : e.tagName === "SELECT" ? e.selectedOptions[0].textContent : e.textContent).trim()).filter((x) => x && x !== "Todos").join(" · ").replace(/(\d{4}) · (?=\d\d\/)/, "$1 a ");
}

export function ligarPdf({ titulo, ao, tela, antes }) {
  const b = document.createElement("button"); b.type = "button"; b.className = "btn ic"; b.id = "btnPdf"; b.title = "Baixar o Painel em PDF"; b.setAttribute("aria-label", "Baixar o Painel em PDF");
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="rot">PDF</span>`;
  document.querySelector(ao).after(b);
  const alvo = document.querySelector(tela), mostra = () => (b.hidden = !alvo.offsetParent && getComputedStyle(alvo).display === "none");
  new MutationObserver(mostra).observe(alvo, { attributes: true, attributeFilter: ["class", "hidden"] }); mostra();
  b.onclick = () => imprimirTela({ titulo, info: filtros(alvo), antes });
}
