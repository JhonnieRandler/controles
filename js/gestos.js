/* Zoom e arrasto das plantas de Estacas e Pré-moldados: roda e arrasto do mouse; no toque, um dedo rola a página e dois
   aproximam e movem a planta (a Dragagem segue a mesma regra em painel/app.js).
   est: {get(): viewBox atual, set(vb), base(): viewBox enquadrado, aplica(), alvo: seletor do que se clica, abrir(id),
   bloco(id, elemento): opcional, toque num bloco das raiz} */
/** No celular, a altura da planta segue o recorte (a laje inteira é larga e baixa: num quadro alto sobrava metade em branco). */
export function alturaPlanta(svg, r){
  svg.style.height = matchMedia("(max-width:700px)").matches ? `${Math.round(Math.min(Math.max(svg.clientWidth*r.h/r.w, 240), Math.max(340, innerHeight*.48)))}px` : "";
}
/** Com dois dedos o navegador não rola nem aumenta a página: o gesto é da planta. */
export const segurarPinca = svg => ["touchstart", "touchmove"].forEach(t => svg.addEventListener(t, ev=>{ if (ev.touches.length > 1 && ev.cancelable) ev.preventDefault(); }, {passive:false}));
export function ligarGestos(svg, est){
  segurarPinca(svg);
  const ponto = (cx, cy, v) => { const r = svg.getBoundingClientRect(), k = Math.max(v.w/r.width, v.h/r.height);
    const ox = (r.width - v.w/k)/2, oy = (r.height - v.h/k)/2;
    return {x: v.x + (cx - r.left - ox)*k, y: v.y + (cy - r.top - oy)*k, k, ox, oy, r}; };
  const limita = w => { const b = est.base(); return Math.min(b.w*1.2, Math.max(b.w/40, w)); };
  svg.addEventListener("wheel", ev=>{
    ev.preventDefault();
    const v = est.get(), p = ponto(ev.clientX, ev.clientY, v), w = limita(v.w*(ev.deltaY < 0 ? 0.8 : 1.25)), h = w*(v.h/v.w);
    est.set({x: p.x - (p.x - v.x)*(w/v.w), y: p.y - (p.y - v.y)*(h/v.h), w, h}); est.aplica();
  }, {passive:false});
  const dedos = new Map();
  let arr = null, pin = null;
  const meio = () => { const [a, b] = [...dedos.values()]; return {x: (a.x + b.x)/2, y: (a.y + b.y)/2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1}; };
  svg.addEventListener("pointerdown", ev=>{
    if (ev.pointerType==="mouse" && ev.button !== 0) return;
    ev.preventDefault(); window.getSelection()?.removeAllRanges();
    dedos.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
    if (dedos.size===1){ arr = {x: ev.clientX, y: ev.clientY, vb: {...est.get()}, k: ponto(ev.clientX, ev.clientY, est.get()).k, moveu: false}; return; }
    // segundo dedo: começa a pinça (o arrasto de um dedo para)
    arr = null;
    const m = meio(), v = est.get();
    pin = {d0: m.d, v0: {...v}, p: ponto(m.x, m.y, v)};
    for (const id of dedos.keys()) try { svg.setPointerCapture(id); } catch(e){}
    svg.classList.add("arrastando");
  });
  svg.addEventListener("selectstart", ev=>ev.preventDefault());
  svg.addEventListener("pointermove", ev=>{
    if (!dedos.has(ev.pointerId)) return;
    dedos.set(ev.pointerId, {x: ev.clientX, y: ev.clientY});
    if (pin){
      if (dedos.size < 2) return;
      const m = meio(), v0 = pin.v0, w = limita(v0.w*pin.d0/m.d), h = w*(v0.h/v0.w), k = pin.p.k*w/v0.w;
      // o ponto da planta que estava entre os dedos acompanha os dedos (zoom + arrasto juntos)
      est.set({x: pin.p.x - (m.x - pin.p.r.left - pin.p.ox)*k, y: pin.p.y - (m.y - pin.p.r.top - pin.p.oy)*k, w, h}); est.aplica();
      return;
    }
    if (!arr) return; const dx = ev.clientX - arr.x, dy = ev.clientY - arr.y;
    if (!arr.moveu && Math.hypot(dx, dy) < (ev.pointerType==="mouse" ? 4 : 8)) return;
    if (ev.pointerType==="touch"){ arr.moveu = true; return; }      // um dedo só rola a página
    if (!arr.moveu){ arr.moveu = true; try { svg.setPointerCapture(ev.pointerId); } catch(e){} svg.classList.add("arrastando"); }
    est.set({...arr.vb, x: arr.vb.x - dx*arr.k, y: arr.vb.y - dy*arr.k}); est.aplica();
  });
  const solta = (ev, abrir) => {
    dedos.delete(ev.pointerId);
    if (pin){ if (!dedos.size){ pin = null; svg.classList.remove("arrastando"); } arr = null; return; }   // fim da pinça: não abre ficha
    if (abrir && arr && !arr.moveu){ const g = ev.target.closest(est.alvo), bl = est.bloco && ev.target.closest(".blk");
      if (g) est.abrir(g.dataset.id); else if (bl) est.bloco(bl.dataset.bloco, bl); }
    arr = null; svg.classList.remove("arrastando");
  };
  svg.addEventListener("pointerup", ev=>solta(ev, true));
  svg.addEventListener("pointercancel", ev=>solta(ev, false));
  svg.addEventListener("click", ev=>{ const g = !ev.detail && ev.target.closest(est.alvo); if (g) est.abrir(g.dataset.id); });   // detail 0: veio do teclado
}
