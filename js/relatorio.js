/* Imagem e PDF de uma folha, iguais em todos os controles. O PDF sai pronto para os downloads, sem abrir a impressão.
   Botões do modo relatório (Estacas, Dragagem e Pré-moldados):
   .rel-png    baixa a folha inteira (nome do arquivo em data-arquivo)
   .rel-copia  copia só os blocos, sem cabeçalho, rodapé nem fundo, para colar numa apresentação
   .rel-pdf    baixa a folha em PDF */
const LIB = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";   // baixada na primeira vez
const biblioteca = () => window.html2canvas ? Promise.resolve() : new Promise((ok, erro) => {
  const s = document.createElement("script"); s.src = LIB; s.onload = ok; s.onerror = () => { s.remove(); erro(new Error("sem a biblioteca de imagem")); }; document.head.append(s);
});

/** Acerta a cópia da página (feita pela biblioteca) antes de pintar o elemento c. */
function preparar(c) {
  const jan = c.ownerDocument.defaultView, parada = c.ownerDocument.createElement("style");
  parada.textContent = "*{animation:none!important;transition:none!important}"; c.ownerDocument.head.append(parada);     // a cópia recomeça os efeitos de entrada e sairia desbotada
  // a biblioteca não conhece color(srgb …), que é como o navegador devolve o color-mix do CSS
  for (const e of [c, ...c.querySelectorAll("*")]) {
    if (e.closest("svg")) continue;
    const k = jan.getComputedStyle(e);
    for (const p of ["color", "backgroundColor", "backgroundImage", "boxShadow", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "textDecorationColor"])
      if (k[p].includes("color(srgb")) e.style[p] = k[p].replace(/color\(srgb ([^)]+)\)/g, (_, v) => { const [r, g, b, a = 1] = v.split(/[\s/]+/).map(Number); return `rgba(${[r, g, b].map((x) => Math.round(x * 255))},${a})`; });
  }
  // ela aplica a margem e a borda do SVG também por dentro do desenho, e a planta sai cortada:
  // elas passam para uma caixa em volta, do mesmo tamanho
  const caixas = [...c.querySelectorAll("svg")].filter((s) => !s.parentElement.closest("svg")).map((s) => {
    const r = s.getBoundingClientRect(), k = jan.getComputedStyle(s);
    return [s, r.width && `box-sizing:border-box;flex:none;overflow:hidden;width:${r.width}px;height:${r.height}px;margin:${k.margin};border:${k.border};border-radius:${k.borderRadius};background:${k.backgroundColor};position:${k.position};inset:${k.inset}`];
  });
  for (const [s, estilo] of caixas) {
    if (!estilo) continue;                         // escondido
    const d = c.ownerDocument.createElement("div"); d.style.cssText = estilo; s.replaceWith(d); d.append(s);
    Object.assign(s.style, { display: "block", position: "static", width: "100%", height: "100%", maxWidth: "none", margin: "0", border: "0", borderRadius: "0", background: "none" });
  }
}
// o que do CSS muda um desenho SVG. A biblioteca copiaria as centenas de propriedades de cada um dos milhares de traços da planta (4× mais lento)
const DESENHO = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "display", "visibility", "filter", "paint-order",
  "font-family", "font-size", "font-weight", "font-style", "letter-spacing", "text-anchor", "dominant-baseline"];
/** Cópia do conteúdo de um SVG da tela com o estilo escrito em cada traço. */
function desenho(svg) {
  const c = svg.cloneNode(true), copias = c.querySelectorAll("*");
  svg.querySelectorAll("*").forEach((e, i) => {
    const k = getComputedStyle(e), x = copias[i], tr = !e.hasAttribute("transform") && k.transform !== "none" ? `;transform:${k.transform};transform-origin:${k.transformOrigin};transform-box:${k.transformBox}` : "";
    x.setAttribute("style", DESENHO.map((p) => `${p}:${k.getPropertyValue(p)}`).join(";") + tr);
  });
  return [...c.childNodes];
}
/** Pinta num canvas um elemento que já está na página. op: opções da biblioteca; medir(c) roda na cópia e pode devolver mais opções (o recorte). */
export async function pintar(c, { medir, ...op } = {}) {
  await biblioteca();
  const svgs = [...c.querySelectorAll("svg")].filter((s) => !s.parentElement.closest("svg")); svgs.forEach((s, i) => (s.dataset.foto = i));
  const o = { scale: 2, logging: false, ...op,
    // ela copia a página toda: fora o que não é o elemento, e do SVG só a moldura (o conteúdo entra abaixo)
    ignoreElements: (e) => (e.parentElement === document.body && !e.contains(c) && !/^(STYLE|LINK)$/.test(e.tagName)) || !!e.parentElement?.closest("svg[data-foto]"),
    onclone: (doc, el) => {
      for (const s of el.querySelectorAll("svg[data-foto]")) s.replaceChildren(...desenho(svgs[s.dataset.foto]).map((n) => doc.importNode(n, true)));
      preparar(el); Object.assign(o, medir?.(el));                                     // a biblioteca só lê o recorte depois daqui
    } };
  try { return await html2canvas(c, o); } finally { svgs.forEach((s) => delete s.dataset.foto); }
}
/** Põe uma cópia solta na página numa caixa de tamanho zero: tem medidas, mas não aparece nem estica a tela. */
function porFora(c) {
  const cx = document.createElement("div"); cx.className = "por-fora"; c.removeAttribute("id");
  c.style.cssText += ";position:absolute;left:0;top:0;margin:0;transform:none;box-shadow:none"; cx.append(c); document.body.append(cx);
  return () => cx.remove();
}
/** Pinta uma cópia solta (o clone de uma folha). */
export async function fotografar(c, op) {
  await biblioteca(); const tirar = porFora(c);
  try { return await pintar(c, op); } finally { tirar(); }
}

/** Cobre a tela com um aviso enquanto fn trabalha; se der errado, conta à pessoa. */
export async function comAviso(fn) {
  if (document.querySelector(".gerando")) return;                // já está gerando
  const a = document.createElement("div"); a.className = "gerando"; a.setAttribute("role", "status"); a.innerHTML = "<span></span>Gerando o PDF…"; document.body.append(a);
  await new Promise((r) => setTimeout(r, 60));                    // dá tempo de o aviso aparecer antes do trabalho pesado
  try { await fn(); }
  catch (e) { console.error(e); alert("Não foi possível gerar o PDF. Confira a internet e tente de novo."); }
  finally { a.remove(); }
}
/** Canvas → página do PDF. Zera o canvas em seguida: o celular tem pouca memória. */
export async function pagina(t) {
  const img = await new Promise((ok, erro) => t.toBlob((x) => (x ? ok(x) : erro(new Error("imagem vazia"))), "image/jpeg", 0.92));
  const p = { w: t.width, h: t.height, img: new Uint8Array(await img.arrayBuffer()) }; t.width = t.height = 0; return p;
}
export const baixarPdf = (pags, nome, W, H) => baixar(new Blob([pdfDeImagens(pags, W, H)], { type: "application/pdf" }), nome + ".pdf");
/** Baixa folhas prontas num PDF, uma por página. W, H: tamanho do papel em pontos (padrão: A3 deitado). */
export const baixarFolhas = (folhas, nome, W, H) => comAviso(async () => {
  const pags = [];
  for (const f of folhas) pags.push(await pagina(await fotografar(f.cloneNode(true), { backgroundColor: "#ffffff", windowWidth: 1700, windowHeight: 1200 })));
  baixarPdf(pags, nome, W, H);
});

async function imagem(soBlocos) {
  await biblioteca();
  const folha = document.querySelector(".rel .rel-folha"), c = folha.cloneNode(true);
  if (soBlocos) {
    const corpo = folha.querySelector(".rf-corpo"), p = getComputedStyle(corpo), copia = c.querySelector(".rf-corpo");
    c.style.background = "transparent";
    c.style.width = corpo.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight) + "px";
    c.style.height = corpo.clientHeight - parseFloat(p.paddingTop) - parseFloat(p.paddingBottom) + "px";
    copia.style.padding = "0"; c.replaceChildren(copia);
  }
  const tirar = porFora(c);
  try {
    if (soBlocos) {                                  // termina no último bloco, sem sobra embaixo
      const topo = c.getBoundingClientRect().top;
      c.style.height = Math.ceil(Math.max(...[...c.querySelectorAll(".rf-card,.rf-seg")].map((e) => e.getBoundingClientRect().bottom)) - topo) + "px";
    }
    const tela = await pintar(c, { backgroundColor: soBlocos ? null : "#f5f7fa" });
    return await new Promise((ok, erro) => tela.toBlob((b) => b ? ok(b) : erro(new Error("imagem vazia")), "image/png"));
  } finally { tirar(); }
}
function baixar(blob, nome) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

document.addEventListener("click", (ev) => {
  if (ev.target.closest(".rel-pdf")) baixarFolhas([document.querySelector(".rel .rel-folha")], document.querySelector(".rel-png").dataset.arquivo || "relatorio", 1200, 675);
});
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest(".rel-png,.rel-copia"); if (!b) return;
  const copia = b.classList.contains("rel-copia"), rotulo = b.innerHTML; let fim = "";
  b.disabled = true; b.textContent = "Gerando…";
  try {
    if (!copia) baixar(await imagem(false), (b.dataset.arquivo || "relatorio") + ".png");
    else {
      // a promessa vai dentro do ClipboardItem: o Safari só aceita copiar se o pedido sair no próprio clique
      const img = imagem(true); img.catch(() => {});
      await navigator.clipboard.write([new ClipboardItem({ "image/png": img })]); fim = "Copiado ✓";
    }
  } catch (err) {
    console.error(err);
    alert(copia ? "Não foi possível copiar a imagem. Confira a internet e a permissão de copiar do navegador, ou use Baixar imagem."
      : "Não foi possível gerar a imagem (é preciso internet na primeira vez). Use uma captura de tela.");
  }
  if (fim) { b.textContent = fim; await new Promise((r) => setTimeout(r, 1800)); }
  b.disabled = false; b.innerHTML = rotulo;
});

/** PDF mínimo: uma imagem JPEG por página. pags: [{w, h, img: Uint8Array}]; W, H em pontos (padrão: A3 deitado) → Uint8Array */
export function pdfDeImagens(pags, W = 1190.55, H = 841.89) {
  const enc = new TextEncoder(), partes = [], pos = []; let n = 0;
  const poe = (x) => { const u = typeof x === "string" ? enc.encode(x) : x; partes.push(u); n += u.length; };
  const obj = (id, ...x) => { pos[id] = n; poe(`${id} 0 obj\n`); x.forEach(poe); poe("\nendobj\n"); };
  poe("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${pags.length}/Kids[${pags.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}]>>`);
  pags.forEach((p, i) => {
    const id = 3 + 3 * i, des = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    obj(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>`);
    obj(id + 1, `<</Length ${des.length}>>stream\n${des}\nendstream`);
    obj(id + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.img.length}>>stream\n`, p.img, "\nendstream");
  });
  const ini = n;
  poe(`xref\n0 ${pos.length}\n0000000000 65535 f \n${pos.slice(1).map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size ${pos.length}/Root 1 0 R>>\nstartxref\n${ini}\n%%EOF`);
  const out = new Uint8Array(n); let k = 0; for (const p of partes) { out.set(p, k); k += p.length; }
  return out;
}
