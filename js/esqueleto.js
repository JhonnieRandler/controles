/* Esqueleto de carregamento, igual em todos os controles: cabeçalho, abas e barra de baixo comuns; o miolo vem do
   esqueleto.js de cada site, com as medidas da página pronta (mudou o topo da página, ajuste lá).
   Script comum (não módulo): roda antes do primeiro quadro, já no tema salvo. */
window.ESQ = (() => {
  const cel = matchMedia("(max-width:700px)").matches;
  let entrou = false; try { entrou = ["dragagem.conta", "otws.conta"].some((k) => localStorage.getItem(k) === "1"); } catch (e) {}
  const b = (w, h, extra = "") => `<span class="sk" style="width:${typeof w === "number" ? w + "px" : w};height:${h}px;${extra}"></span>`;
  /** cartão de número: rótulo, valor e uma linha de detalhe; alt = altura do cartão pronto */
  const kpi = (alt, classe = "card kpi") => `<div class="${classe}" style="min-height:${alt}px">${b("55%", 11, "margin-top:2px")}${b("65%", 22, "margin-top:8px")}${b("85%", 10, "margin-top:7px")}</div>`;
  /** cartão de filtros por grupos: larguras no computador; no celular, uma linha por grupo e "Segmentos" com o rótulo em cima */
  const filtros = (larguras) => `<div class="filters seg-tabs">${cel
    ? `${b("100%", 42)}${b("100%", 42)}<div style="width:100%">${b(66, 14, "margin:3px 0 9px")}${b("100%", 42)}</div>`
    : larguras.map((w) => b(w, 31)).join("")}</div>`;
  /** botoes = larguras no computador (sem a conta); abas = larguras dos nomes para quem entrou; publicas = as que aparecem sem login; antes = o que vem acima das abas */
  function desenhar(el, { rotulo, titulo, botoes, icones = botoes.length, abas, publicas = abas?.slice(0, 1), barra, antes = "", corpo }) {
    const acoes = cel ? Array.from({ length: icones }, () => b(40, 40, "border-radius:8px")).join("") + b(entrou ? 40 : 57, 40, "border-radius:8px")
      : botoes.map((w) => b(w, 33)).join("") + (entrou ? b(177, 34) + b(47, 33) : b(57, 33));
    el.innerHTML = `<div class="esqueleto" aria-busy="true" aria-label="${rotulo}">
      <header><div class="sk-marca">${b(cel ? 32 : 40, cel ? 32 : 40, `border-radius:10px;margin-left:${cel ? 20 : 22}px`)}<div>${b(cel ? 100 : titulo, cel ? 15 : 17)}${b(cel ? 120 : 260, 10, "margin-top:7px")}</div></div>
        <div class="topo-acoes">${acoes}</div></header>
      <main>${antes}${cel || !abas ? "" : `<div class="sk-abas">${(entrou ? abas : publicas).map((w) => b(w, 14)).join("")}</div>`}${corpo}
        <p class="sk-texto" id="sk-texto">Carregando dados…</p></main>
      ${cel && (barra = entrou ? barra : publicas?.length) > 1 ? `<div class="sk-barra">${Array.from({ length: barra }, () => `<div>${b(22, 22)}${b(46, 9)}</div>`).join("")}</div>` : ""}
    </div>`;
  }
  return { cel, entrou, b, kpi, filtros, desenhar };
})();
