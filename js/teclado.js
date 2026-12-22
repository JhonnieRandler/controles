/* Uso pelo teclado, igual em todos os controles: Enter ou Espaço vale como clique no que tem tabindex (linhas de
   tabela, etiquetas); nas plantas (svg com data-setas="seletor") as setas andam entre as peças e Enter abre. */
const meio = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const LADO = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function andar(svg, atual, [lx, ly]) {
  const v = svg.getBoundingClientRect(), [x0, y0] = meio(atual), naPlanta = atual === svg;
  let melhor = null, menor = Infinity;
  for (const p of svg.querySelectorAll(svg.dataset.setas)) {
    if (p === atual) continue;
    const [x, y] = meio(p), dx = x - x0, dy = y - y0, frente = dx * lx + dy * ly;
    if (x < v.left || x > v.right || y < v.top || y > v.bottom || (!naPlanta && frente < 1)) continue;
    const d = naPlanta ? Math.hypot(dx, dy) : frente + 2 * Math.abs(dx * ly + dy * lx);   // de lado pesa mais: segue a fila
    if (d < menor) { menor = d; melhor = p; }
  }
  melhor?.setAttribute("tabindex", "-1"); melhor?.focus({ preventScroll: true });
}

document.addEventListener("keydown", (ev) => {
  const el = ev.target;
  if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.defaultPrevented || !el.matches?.("[tabindex]:not(button,a,input,select,textarea,summary,dialog)")) return;
  const svg = el.closest("svg[data-setas]");
  if (svg && LADO[ev.key]) { ev.preventDefault(); andar(svg, el, LADO[ev.key]); return; }
  if ((ev.key !== "Enter" && ev.key !== " ") || el === svg) return;
  ev.preventDefault();
  const dono = el.parentElement.closest("[id]")?.id, sel = el.localName + Object.entries(el.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join("");
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  // o clique redesenhou a lista: devolve o foco ao mesmo item
  if (!el.isConnected && dono && !document.querySelector("dialog[open]")) { const n = document.getElementById(dono)?.querySelector(sel); if (n) { n.setAttribute("tabindex", n.getAttribute("tabindex") ?? "-1"); n.focus({ preventScroll: true }); } }
});

// o aviso (#toast) entra na janela aberta para não ficar atrás dela; quando ela fecha, volta para a página
document.addEventListener("close", (ev) => { const t = ev.target.querySelector?.("#toast"); if (t) document.body.append(t); }, true);
