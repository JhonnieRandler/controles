/* Desenhos de projeto que cada controle usa x o controle de projetos da Engenharia.
   O Painel Gerencial publica, a cada envio da planilha, um resumo em controles/cronograma/cronograma/projetos (lido só
   por gestão e administradores): { arquivo, ref, docs: { "GEN-CIV-DWG-00008": [revisão, situação, emissão, data do retorno, retorno] } }.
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
/** Desenha o aviso em `el` (some se não houver nada a conferir). */
export function mostrarAviso(el, usados, comum) {
  const av = comum ? conferirDesenhos(usados, comum.docs) : [], novas = av.filter((a) => a.tipo === "nova").length, resto = av.length - novas;
  el.hidden = !av.length;
  el.innerHTML = av.length ? `<details class="proj-aviso"><summary><b>Projetos:</b> ${[novas && `${novas} ${novas > 1 ? "desenhos com revisão nova" : "desenho com revisão nova"}`, resto && `${resto} a conferir`].filter(Boolean).join(" · ")}</summary>
    <ul>${av.map((a) => `<li>${frase(a)}</li>`).join("")}</ul><p>Controle de projetos da Engenharia de ${br(comum.ref)}. Os dados deste controle só mudam quando o desenho novo for conferido e carregado.</p></details>` : "";
}
/** Lê o resumo publicado e mostra o aviso. Sem permissão ou sem publicação, não mostra nada. */
export async function avisarProjetos(el, usados) {
  try {
    const d = await (await import("../firebase/controles.js")).lerDoc("cronograma", "cronograma", "projetos");
    mostrarAviso(el, usados, d && JSON.parse(d.dados));
  } catch (e) { console.warn("Projetos:", e.code || e); }
}
