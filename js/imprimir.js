/* PDF de uma tela pela impressão do navegador ("Salvar como PDF"), igual em todos os controles: A4 deitado, tema claro,
   sem botões nem filtros. A tela é montada numa largura fixa de folha antes de imprimir, e blocos que cabem numa página
   não são partidos. O desenho está em css/base.css (html.imprimindo-tela).
     imprimirTela({ titulo, info, antes })   antes: o que o site precisa redesenhar na largura e no tema da folha
     ligarPdf({ titulo, ao, tela, antes })   põe o botão no topo, depois do botão `ao`; só aparece com `tela` aberta */
const LARG = 1300, ALT = Math.floor((190 / 277) * LARG) - 40;   // A4 deitado, 10 mm de margem; folga para o cabeçalho

export async function imprimirTela({ titulo, info = "", antes = () => {} }) {
  const html = document.documentElement, tema = html.dataset.theme, main = [...document.querySelectorAll("main")].find((m) => !m.closest(".carregando"));   // o esqueleto também tem um <main>
  const cab = document.createElement("div"), pag = document.createElement("style"); cab.className = "imp-cab";
  for (const [t, v] of [["b", titulo], ["span", info], ["span", `impresso em ${new Date().toLocaleDateString("pt-BR")}`]]) { const e = document.createElement(t); e.textContent = v; cab.append(e); }
  pag.textContent = "@page{size:A4 landscape;margin:10mm}";      // vence o tamanho do relatório do site
  html.classList.add("imprimindo-tela"); main.classList.add("imp-raiz"); main.prepend(cab); document.head.append(pag);
  html.dataset.theme = "light"; dispatchEvent(new Event("tema"));
  await new Promise((r) => setTimeout(r, 450)); await antes();   // os gráficos se redesenham na largura da folha
  main.querySelectorAll(".card").forEach((c) => c.classList.toggle("imp-inteiro", c.offsetHeight <= ALT));
  addEventListener("afterprint", () => {
    cab.remove(); pag.remove(); html.classList.remove("imprimindo-tela"); main.classList.remove("imp-raiz");
    main.querySelectorAll(".imp-inteiro").forEach((c) => c.classList.remove("imp-inteiro"));
    if (tema) html.dataset.theme = tema; else delete html.dataset.theme;
    dispatchEvent(new Event("tema")); setTimeout(antes, 200);
  }, { once: true });
  print();
}

/** O que está escolhido nos filtros da tela, para o cabeçalho do PDF. */
function filtros(tela) {
  const f = tela.querySelector(".filters") || tela.closest("main").querySelector(":scope>.filters"); if (!f) return "";
  return [...f.querySelectorAll("button.on,select,input[type=date]")].filter((e) => e.tagName !== "SELECT" || e.value)
    .map((e) => (e.type === "date" ? e.value.split("-").reverse().join("/") : e.tagName === "SELECT" ? e.selectedOptions[0].textContent : e.textContent).trim()).filter((x) => x && x !== "Todos").join(" · ").replace(/(\d{4}) · (?=\d\d\/)/, "$1 a ");
}

export function ligarPdf({ titulo, ao, tela, antes }) {
  const b = document.createElement("button"); b.type = "button"; b.className = "btn ic"; b.id = "btnPdf"; b.title = "Salvar o Painel em PDF: na impressão, escolha Salvar como PDF"; b.setAttribute("aria-label", "Salvar o Painel em PDF");
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="rot">PDF</span>`;
  document.querySelector(ao).after(b);
  const alvo = document.querySelector(tela), mostra = () => (b.hidden = !alvo.offsetParent && getComputedStyle(alvo).display === "none");
  new MutationObserver(mostra).observe(alvo, { attributes: true, attributeFilter: ["class", "hidden"] }); mostra();
  b.onclick = async () => { b.disabled = true; try { await imprimirTela({ titulo, info: filtros(alvo), antes }); } finally { b.disabled = false; } };
}
