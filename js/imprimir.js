/* PDF de uma tela, igual em todos os controles: A4 deitado, tema claro, sem botões nem filtros, direto para os downloads.
   A tela é montada numa largura fixa de folha, coberta por um aviso, e fotografada página por página (js/relatorio.js).
   Blocos que cabem numa página não são partidos. O desenho está em css/base.css (html.imprimindo-tela).
     imprimirTela({ titulo, info, antes })   antes: o que o site precisa redesenhar na largura e no tema da folha
     ligarPdf({ titulo, ao, tela, antes })   põe o botão no topo, depois do botão `ao`; só aparece com `tela` aberta */
import { baixarPdf, comAviso, pagina, pintar } from "./relatorio.js";

const LARG = 1300, MARG = 47, ALT = 890;                         // A4 deitado com 10 mm de margem, em px da tela montada

/** Onde cortar as páginas. blocos: [topo, base] do que não pode ser partido; cabs: cabeçalhos de tabela { y, h, fim } que se
    repetem quando a tabela continua. → [{ y, h, cab }] */
export function cortes(total, alt, blocos, cabs = []) {
  const pags = [];
  for (let y = 0; y < total - 1;) {
    const cab = cabs.find((c) => c.y + c.h < y && c.fim > y + 1 && c.h < alt / 3), cabe = alt - (cab ? cab.h : 0);
    let fim = Math.min(total, y + cabe);
    if (fim < total) for (let mudou = true; mudou;) {
      mudou = false;
      for (const [a, b] of blocos) if (a > y + 1 && a < fim && b > fim + 0.5 && b - a <= alt) { fim = a; mudou = true; }
    }
    pags.push({ y, h: fim - y, cab }); y = fim;
  }
  return pags;
}
function medirPaginas(c) {
  const y0 = c.getBoundingClientRect().top, rel = (e) => { const r = e.getBoundingClientRect(); return [r.top - y0, r.bottom - y0]; };
  const visivel = ([a, b]) => b > a;
  const blocos = [...c.querySelectorAll(".card,.graf,.kpis,tr,li,figure,svg,canvas,p")].map(rel);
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
    const recorte = (g, y, h, dx, dy) => g.drawImage(t, 0, Math.round((y - y0) * 2), t.width, Math.round(h * 2), dx, dy, t.width, Math.round(h * 2));
    for (const { cab } of pags) if (cab && !faixas.has(cab) && cab.y >= y0 && cab.y + cab.h <= y0 + t.height / 2) {      // guarda o cabeçalho da tabela para as páginas seguintes
      const f = document.createElement("canvas"); f.width = t.width; f.height = Math.round(cab.h * 2); recorte(f.getContext("2d"), cab.y, cab.h, 0, 0); faixas.set(cab, f);
    }
    for (; i < ate; i++) {
      const fl = document.createElement("canvas"), g = fl.getContext("2d"), f = faixas.get(pags[i].cab);
      fl.width = (LARG + 2 * MARG) * 2; fl.height = Math.round(fl.width * 595.28 / 841.89); g.fillStyle = "#fff"; g.fillRect(0, 0, fl.width, fl.height);
      if (f) g.drawImage(f, MARG * 2, MARG * 2);
      recorte(g, pags[i].y, pags[i].h, MARG * 2, MARG * 2 + (f ? f.height : 0));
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
