/* Desenhos de projeto que cada controle usa x o controle de projetos da Engenharia.
   O Painel Gerencial publica, a cada envio da planilha, um resumo em controles/cronograma/cronograma/projetos (lido só
   por gestão e administradores): { arquivo, ref, docs: { "GEN-CIV-DWG-00008": [revisão, situação, emissão, data do retorno, retorno, análise Wosniak] } }.
   A situação atualiza sozinha; cota, posição e peça saem do desenho e precisam ser conferidas por alguém. */
export const SITUACOES = { liberado: "Liberado para construção", semobj: "Sem objeções", analise: "Em análise no cliente", revisao: "Em revisão no CSD", aguardando: "Aguardando emissão", cancelado: "Cancelado" };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const br = (iso) => (iso ? iso.split("-").reverse().join("/") : "");

/** Ordem das revisões da obra: 0, 01, 02… e depois A, A1, A2, B. "R00" é a 0. */
export function ordemRev(r) {
  const m = /^R?(\d+)$/.exec(r || "") || /^([A-Z])(\d*)$/.exec(r || "");
  return !m ? null : /\d/.test(m[1]) ? +m[1] : 1000 * (m[1].charCodeAt(0) - 64) + (+m[2] || 0);
}
/** Desenhos citados num texto: "WS-F3-CON-ENG-GEN-CIV-DWG-00048-A1 / MCA-00003-01" (o segundo vem abreviado). */
export function desenhosDe(texto) {
  let pre = "GEN-CIV-";
  return [...String(texto || "").toUpperCase().matchAll(/(?:WS-F3-CON-ENG-([A-Z]{3}-[A-Z]{3}-))?([A-Z]{3}-\d{5})-(R?\d+|[A-Z]\d*)/g)]
    .map(([, p, doc, rev]) => ({ cod: (pre = p || pre) + doc, rev }));
}
/** usados: [{ onde, cod, rev }] → avisos do mais importante para o menos: { tipo: nova | rejeitado | difere | ausente, … }. */
export function conferirDesenhos(usados, docs) {
  const out = new Map();
  for (const u of usados) {
    const k = `${u.cod}|${u.rev}`;
    if (out.has(k)) { const o = out.get(k).onde; if (!o.includes(u.onde)) o.push(u.onde); continue; }
    const d = docs[u.cod], a = ordemRev(u.rev), b = ordemRev(d?.[0]);
    const tipo = !d ? "ausente" : a == null || b == null ? (u.rev === d[0] ? null : "difere") : b > a ? "nova" : b < a ? "difere" : d[4] === "REJEITADO" ? "rejeitado" : null;
    out.set(k, { ...u, onde: [u.onde], tipo, atual: d?.[0], sit: d?.[1], emissao: d?.[2], data: d?.[3], retorno: d?.[4] });
  }
  const ordem = ["nova", "rejeitado", "difere", "ausente"];
  return [...out.values()].filter((x) => x.tipo).sort((x, y) => ordem.indexOf(x.tipo) - ordem.indexOf(y.tipo) || (y.sit === "liberado") - (x.sit === "liberado"));
}
const frase = (a) => {
  const nome = `<b>${esc(a.onde.join(", "))}</b> · ${esc(a.cod.slice(-9))}`;
  const sit = a.retorno === "REJEITADO" ? "rejeitada" : a.sit === "liberado" ? "liberada para construção" : a.sit === "cancelado" ? "cancelada" : a.sit === "revisao" ? "em revisão no CSD" : (SITUACOES[a.sit] || "").toLowerCase();
  return a.tipo === "nova" ? `${nome}: já saiu a revisão <b>${esc(a.atual)}</b>${a.emissao ? `, emitida em ${br(a.emissao)}` : ""}, ${sit}. Este controle usa a ${esc(a.rev)}.`
    : a.tipo === "rejeitado" ? `${nome}: a revisão ${esc(a.rev)}, usada aqui, foi <b>rejeitada</b>${a.data ? ` pelo cliente em ${br(a.data)}` : ""}.`
    : a.tipo === "difere" ? `${nome}: este controle usa a ${esc(a.rev)}, e a planilha da Engenharia está na ${esc(a.atual || "sem revisão")}. Confira qual vale.`
    : `${nome}: não está na planilha da Engenharia.`;
};
/* ---------- pré-moldados: situação para fabricar ---------- */
export const GRAVIDADE = ["LIBERADO", "SEM OBJEÇÕES", "EM ANÁLISE", "PENDENTE", "REJEITADO"];   // a pior por último
/** Cor e nome de cada situação nas plantas por projeto. cor: peças de Pré-moldados; forte: bolinhas de Estacas; varias: "160 liberadas". */
export const SIT_PROJ = {
  LIBERADO: { cor: "#8fd1a4", forte: "#2e8b57", nome: "Liberado para construção", varias: "liberadas" },
  "SEM OBJEÇÕES": { cor: "#cfe6a0", forte: "#b7d433", nome: "Sem objeções, falta emitir para construção", varias: "sem objeções" },
  "EM ANÁLISE": { cor: "#f3d27a", forte: "#f0a500", nome: "Em análise", varias: "em análise" },
  REJEITADO: { cor: "#f0a8a0", forte: "#d9483b", nome: "Rejeitado, em revisão", varias: "rejeitadas" },
  "BÁSICO": { cor: "#c9b8e8", forte: "#9a7fd1", nome: "Só projeto básico", varias: "só com projeto básico" },
  PENDENTE: { cor: "#d9dde3", forte: "#8d98a6", nome: "Executivo pendente", varias: "com executivo pendente" },
  "SEM DADO": { cor: "#eceff3", forte: "#c5ccd6", nome: "Situação ainda não publicada", varias: "sem situação publicada" } };
/** Situação de um desenho para fabricar. Mais rígida que a do dashboard: liberado só com o retorno do cliente preenchido,
    e a reprovação da Wosniak (NAP) da revisão atual também conta como rejeitado. */
export function situacaoFabricar(d) {
  if (!d || d[1] === "aguardando" || d[1] === "cancelado") return "PENDENTE";
  const r = d[4] || "";
  return r.includes("LIBERADO") ? "LIBERADO" : r === "REJEITADO" || d[5] === "NAP" ? "REJEITADO" : r.includes("SEM OBJE") ? "SEM OBJEÇÕES" : "EM ANÁLISE";
}
/** liberacao: { "seg|tipo": [{ papel, dwg, ns? }] } (premoldados/js/dados/planta.js; em estacas/js/dados/projetos.js a chave é o desenho de armação) → { "seg|tipo": { sit, docs } }.
    A situação do tipo é a PIOR entre arranjo, forma e armadura. */
export function situacaoTipos(liberacao, docs) {
  const pior = (l) => l.reduce((a, b) => (GRAVIDADE.indexOf(b) > GRAVIDADE.indexOf(a) ? b : a), "LIBERADO");
  return Object.fromEntries(Object.entries(liberacao).map(([k, L]) => {
    const ds = L.map((o) => {
      const ns = o.ns || (/^DWG-\d{5}$/.test(o.dwg) ? [o.dwg.slice(4)] : []), D = ns.map((n) => docs["GEN-CIV-DWG-" + n]);
      const base = { papel: o.papel, dwg: o.dwg, situacao: D.length ? pior(D.map(situacaoFabricar)) : "PENDENTE" }, d = D.length === 1 && D[0];
      return d ? { ...base, rev: d[0], pln: d[4], data: br(d[3]), wos: d[5] } : base;
    });
    return [k, { sit: pior(ds.map((d) => d.situacao)), docs: ds }];
  }));
}
/** Desenha o aviso em `el` (some se não houver nada a conferir). */
export function mostrarAviso(el, usados, comum) {
  const av = comum ? conferirDesenhos(usados, comum.docs) : [], novas = av.filter((a) => a.tipo === "nova").length, resto = av.length - novas;
  el.hidden = !av.length;
  el.innerHTML = av.length ? `<details class="proj-aviso"><summary><b>Projetos:</b> ${[novas && `${novas} ${novas > 1 ? "desenhos com revisão nova" : "desenho com revisão nova"}`, resto && `${resto} a conferir`].filter(Boolean).join(" · ")}</summary>
    <ul>${av.map((a) => `<li>${frase(a)}</li>`).join("")}</ul><p>Controle de projetos da Engenharia: rev${comum.num}, com dados até ${br(comum.ate)}. Os dados deste controle só mudam quando o desenho novo for conferido e carregado.</p></details>` : "";
}
/** Lê o resumo publicado, mostra o aviso e devolve o resumo. Sem permissão ou sem publicação: não mostra nada, null. */
export async function avisarProjetos(el, usados) {
  try {
    const d = await (await import("../firebase/controles.js")).lerDoc("cronograma", "cronograma", "projetos"), comum = d && JSON.parse(d.dados);
    mostrarAviso(el, usados, comum);
    return comum;
  } catch (e) { console.warn("Projetos:", e.code || e); return null; }
}
