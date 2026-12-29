/* Modo relatório: imagem da folha, igual em Estacas, Dragagem e Pré-moldados.
   .rel-png    baixa a folha inteira (nome do arquivo em data-arquivo)
   .rel-copia  copia só os blocos, sem cabeçalho, rodapé nem fundo, para colar numa apresentação */
const LIB = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";   // baixada na primeira vez
const biblioteca = () => window.html2canvas ? Promise.resolve() : new Promise((ok, erro) => {
  const s = document.createElement("script"); s.src = LIB; s.onload = ok; s.onerror = () => { s.remove(); erro(new Error("sem a biblioteca de imagem")); }; document.head.append(s);
});

/** Pinta num canvas um elemento que já está na página. */
async function pintar(c, op) {
  // a biblioteca aplica a margem e a borda do SVG também por dentro do desenho, e a planta sai cortada:
  // elas passam para uma caixa em volta, do mesmo tamanho
  const caixas = [...c.querySelectorAll("svg")].map((s) => {
    const r = s.getBoundingClientRect(), k = getComputedStyle(s);
    return [s, `box-sizing:border-box;flex:none;overflow:hidden;width:${r.width}px;height:${r.height}px;margin:${k.margin};border:${k.border};border-radius:${k.borderRadius};background:${k.backgroundColor}`];
  });
  for (const [s, estilo] of caixas) {
    const d = document.createElement("div"); d.style.cssText = estilo; s.replaceWith(d); d.append(s);
    s.style.cssText = "display:block;width:100%;height:100%;margin:0;border:0;border-radius:0;background:none";
  }
  return html2canvas(c, { scale: 2, logging: false, ...op });
}
/** Pinta uma cópia solta (o clone de uma folha), que só fica na página enquanto é pintada. */
export async function fotografar(c, op) {
  await biblioteca(); c.removeAttribute("id"); c.style.cssText += ";position:fixed;left:0;top:0;margin:0;transform:none;z-index:-1;box-shadow:none"; document.body.append(c);
  try { return await pintar(c, op); } finally { c.remove(); }
}

async function imagem(soBlocos) {
  await biblioteca();
  const folha = document.querySelector(".rel .rel-folha"), c = folha.cloneNode(true); c.removeAttribute("id");
  c.style.cssText = "position:fixed;left:0;top:0;transform:none;z-index:-1;box-shadow:none";
  if (soBlocos) {
    const corpo = folha.querySelector(".rf-corpo"), p = getComputedStyle(corpo), copia = c.querySelector(".rf-corpo");
    c.style.background = "transparent";
    c.style.width = corpo.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight) + "px";
    c.style.height = corpo.clientHeight - parseFloat(p.paddingTop) - parseFloat(p.paddingBottom) + "px";
    copia.style.padding = "0"; c.replaceChildren(copia);
  }
  document.body.append(c);
  try {
    if (soBlocos) {                                  // termina no último bloco, sem sobra embaixo
      const topo = c.getBoundingClientRect().top;
      c.style.height = Math.ceil(Math.max(...[...c.querySelectorAll(".rf-card,.rf-seg")].map((e) => e.getBoundingClientRect().bottom)) - topo) + "px";
    }
    const tela = await pintar(c, { backgroundColor: soBlocos ? null : "#f5f7fa" });
    return await new Promise((ok, erro) => tela.toBlob((b) => b ? ok(b) : erro(new Error("imagem vazia")), "image/png"));
  } finally { c.remove(); }
}
function baixar(blob, nome) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome + ".png"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest(".rel-png,.rel-copia"); if (!b) return;
  const copia = b.classList.contains("rel-copia"), rotulo = b.innerHTML; let fim = "";
  b.disabled = true; b.textContent = "Gerando…";
  try {
    if (!copia) baixar(await imagem(false), b.dataset.arquivo || "relatorio");
    else {
      // a promessa vai dentro do ClipboardItem: o Safari só aceita copiar se o pedido sair no próprio clique
      const img = imagem(true); img.catch(() => {});
      await navigator.clipboard.write([new ClipboardItem({ "image/png": img })]); fim = "Copiado ✓";
    }
  } catch (err) {
    console.error(err);
    alert(copia ? "Não foi possível copiar a imagem. Confira a internet e a permissão de copiar do navegador, ou use Baixar imagem."
      : "Não foi possível gerar a imagem (é preciso internet na primeira vez). Use Imprimir / PDF ou uma captura de tela.");
  }
  if (fim) { b.textContent = fim; await new Promise((r) => setTimeout(r, 1800)); }
  b.disabled = false; b.innerHTML = rotulo;
});
