/* Aba Acessos (só administradores).
   - Pedidos de acesso (solicitacoes/{e-mail}), ao vivo: aceitar grava o acesso; recusar só responde.
   - Todos os e-mails: quem já entrou no painel (usuarios/{e-mail}) + quem tem acesso cadastrado (acessos/{e-mail}).
     O acesso de cada um muda na própria linha; "Só o Painel" remove o acesso. A coluna "Gerencial" dá ou tira o
     Painel Gerencial sem mexer no perfil. Linhas com nome antigo (editor, gerente…) aparecem como "a regravar".
   As regras do Firestore só aceitam estas gravações de um administrador. */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const fData = (t) => (t && typeof t.toDate === "function" ? t.toDate().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : 0);
const SEM = "";                                         // valor do select para "só o Painel" (sem documento em acessos)

export async function montar(ses) {
  const C = await import("../firebase/conta.js");
  const tab = document.getElementById("acessosTab"), res = document.getElementById("acessosRes"), f = document.getElementById("fAcesso");
  const elPed = document.getElementById("pedidosTab");
  if (!tab || !f) return;
  const opcoes = (sel, comSem) => (comSem ? `<option value="${SEM}"${!sel ? " selected" : ""}>Só o Painel (sem acesso)</option>` : "")
    + Object.entries(C.PAPEIS).map(([k, n]) => `<option value="${k}" title="${esc(n)}"${k === sel ? " selected" : ""}>${esc(n.split(" (")[0])}</option>`).join("");
  // o que a Produção lança: caixas ligadas só quando o perfil escolhido é Produção
  const caixas = (marcadas = []) => Object.entries(C.LANCAMENTOS).map(([k, n]) => `<label class="chk" title="${esc(n)}"><input type="checkbox" data-pode="${k}"${marcadas.includes(k) ? " checked" : ""}> ${esc(n.split(" (")[0])}</label>`).join("");
  const marcadas = (el) => [...el.querySelectorAll("[data-pode]:checked")].map((x) => x.dataset.pode);
  const ligarCaixas = (el, sel) => { const at = () => el.querySelectorAll("[data-pode]").forEach((x) => (x.disabled = sel.value !== "campo")); sel.addEventListener("change", at); at(); };
  const faltaLanca = (email) => erro(`Marque o que ${esc(email)} pode lançar (estacas, armação, concretagem e/ou pré-moldados).`);
  // legenda dos perfis (uma vez, no topo da lista), no lugar da descrição longa em cada seletor
  const leg = document.getElementById("perfisLeg");
  if (leg) leg.innerHTML = Object.entries(C.PAPEIS).map(([k, n]) => { const [nome, resto] = n.split(" ("); return `<div class="perfil p-${k}"><b>${esc(nome)}</b><span>${esc((resto || "").replace(/\)$/, ""))}</span></div>`; }).join("");
  f.elements.papel.innerHTML = opcoes("campo");
  const fPode = document.getElementById("fPode"); fPode.innerHTML = caixas(); ligarCaixas(fPode, f.elements.papel);
  // redesenhar não pode apagar o que está sendo mudado nas outras linhas: guarda as linhas mexidas e repõe depois
  const campos = (tr) => [...tr.querySelectorAll("input,select")];
  const marcarMexida = (tr) => ["input", "change"].forEach((ev) => tr.addEventListener(ev, () => (tr.dataset.mexida = "1")));
  const redesenhar = (el, html) => {
    const g = [...el.querySelectorAll("tr[data-mexida]")].map((tr) => ({ email: tr.dataset.email, foco: campos(tr).indexOf(document.activeElement), v: campos(tr).map((x) => (x.type === "checkbox" ? x.checked : x.value)) }));
    el.innerHTML = html;
    return () => g.forEach(({ email, foco, v }) => {
      const tr = [...el.querySelectorAll("tr[data-email]")].find((x) => x.dataset.email === email); if (!tr) return;
      campos(tr).forEach((x, i) => { if (x.type === "checkbox") x.checked = v[i]; else x.value = v[i]; });
      tr.querySelector("[data-papel]").dispatchEvent(new Event("change", { bubbles: true }));
      if (foco >= 0) campos(tr)[foco].focus();
    });
  };
  const confirmaAdmin = (papel, email) => papel !== "admin" || confirm(`Dar acesso de ADMINISTRADOR a ${email}?\n\nA pessoa vai poder editar tudo, em todos os controles, e decidir quem tem acesso.`);
  const ok = (h) => (res.innerHTML = `<span class="ok">${h}</span>`), erro = (h) => (res.innerHTML = `<span class="erro">${h}</span>`);

  /* ---------- pedidos de acesso (ao vivo) ---------- */
  let pedidos = [];
  const badge = () => {
    const n = pedidos.filter((p) => p.status === "pendente").length, b = document.getElementById("btnAcessos");
    if (!b) return;
    // mantém o ícone do botão; só troca o rótulo e o contador de pedidos
    b.querySelectorAll(".rot,.badge").forEach((e) => e.remove());
    b.insertAdjacentHTML("beforeend", `<span class="rot">Acessos</span>${n ? `<span class="badge" title="${n} ${n === 1 ? "pedido" : "pedidos"} de acesso aguardando">${n}</span>` : ""}`);
  };
  function desenharPedidos() {
    badge();
    if (!elPed) return;
    const pend = pedidos.filter((p) => p.status === "pendente").sort((a, b) => ms(a.em) - ms(b.em));
    const resp = pedidos.filter((p) => p.status !== "pendente").sort((a, b) => ms(b.respondido) - ms(a.respondido)).slice(0, 8);
    const repor = redesenhar(elPed, (pend.length ? `<table class="ciclos pedidos"><thead><tr><th>Quem pede</th><th>Acesso pedido</th><th>Motivo</th><th>Pedido em</th><th>Liberar como</th><th title="O que o perfil Produção pode lançar">Lança</th><th></th></tr></thead><tbody>${pend.map((p) => `
      <tr data-email="${esc(p.email)}"><td><b>${esc(p.nome || "—")}</b><br><span class="sub">${esc(p.email)}</span></td>
        <td title="${esc(C.PAPEIS[p.papel] || "")}">${esc((C.PAPEIS[p.papel] || p.papel).split(" (")[0])}</td><td class="motivo">${esc(p.motivo || "—")}</td><td>${fData(p.em)}</td>
        <td><select data-papel>${opcoes(p.papel)}</select></td>
        <td class="lanca">${caixas()}</td>
        <td class="acoesLinha"><button class="btn primary" data-aceitar>Aceitar</button><button class="btn" data-recusar>Recusar</button></td></tr>`).join("")}</tbody></table>`
      : `<p class="sub">Nenhum pedido aguardando.</p>`)
      + (resp.length ? `<details class="respondidos"><summary>Respondidos recentemente (${resp.length})</summary><ul>${resp.map((p) =>
        `<li><b>${esc(p.nome || p.email)}</b> — ${esc(C.PAPEIS[p.papel] || p.papel)}: <span class="${p.status === "aceita" ? "ok" : "erro"}">${p.status === "aceita" ? "aceito" : "recusado"}</span> por ${esc(p.por || "—")} em ${fData(p.respondido)}${p.resposta ? ` · “${esc(p.resposta)}”` : ""}</li>`).join("")}</ul></details>` : ""));
    elPed.querySelectorAll("tr[data-email]").forEach((tr) => {
      marcarMexida(tr);
      const p = pedidos.find((x) => x.email === tr.dataset.email), sel = tr.querySelector("[data-papel]");
      ligarCaixas(tr, sel);
      const responder = async (aceitar, botao) => {
        let resposta = null;
        const pode = marcadas(tr); if (aceitar && sel.value === "campo" && !pode.length) return faltaLanca(p.email);
        if (aceitar && !confirmaAdmin(sel.value, p.email)) return;
        if (!aceitar) { resposta = prompt(`Recusar o pedido de ${p.email}?\nSe quiser, escreva o motivo (a pessoa vê):`, ""); if (resposta === null) return; }
        tr.querySelectorAll("button").forEach((b) => (b.disabled = true)); botao.textContent = aceitar ? "Aceitando…" : "Recusando…";
        try {
          await C.responderPedido(p.email, aceitar, sel.value, p.nome, resposta, pode);
          aceitar ? ok(`${esc(p.email)} agora tem acesso: ${esc(C.PAPEIS[sel.value])}. Basta a pessoa recarregar o painel.`) : ok(`Pedido de ${esc(p.email)} recusado.`);
          listar();
        } catch (e) { erro(`Não foi possível responder: ${esc(e.message)}`); tr.querySelectorAll("button").forEach((b) => (b.disabled = false)); botao.textContent = aceitar ? "Aceitar" : "Recusar"; }
      };
      tr.querySelector("[data-aceitar]").onclick = (e) => responder(true, e.currentTarget);
      tr.querySelector("[data-recusar]").onclick = (e) => responder(false, e.currentTarget);
    });
    repor();
  }
  C.ouvirPedidos((l) => { pedidos = l; desenharPedidos(); listar(); },
    (e) => { if (elPed) elPed.innerHTML = `<p class="erro">Não foi possível ler os pedidos: ${esc(e.message)} Confira se as regras novas do Firestore foram publicadas.</p>`; });

  /* ---------- todos os e-mails ---------- */
  async function listar() {
    let acessos, usuarios;
    try { [acessos, usuarios] = await Promise.all([C.listarAcessos(), C.listarUsuarios().catch(() => null)]); }
    catch (e) { tab.innerHTML = `<p class="erro">Não foi possível ler os acessos: ${esc(e.message)} Confira se as regras novas do Firestore foram publicadas.</p>`; return; }
    const porEmail = new Map();
    for (const u of usuarios || []) porEmail.set(u.email, { email: u.email, usuario: u });
    for (const a of acessos) porEmail.set(a.email, { ...(porEmail.get(a.email) || { email: a.email }), acesso: a });
    for (const p of pedidos) if (porEmail.has(p.email)) porEmail.get(p.email).pedido = p;
    const ordem = { admin: 0, gestao: 1, campo: 2, fiscal: 3 };
    const lista = [...porEmail.values()].sort((a, b) => (ordem[a.acesso?.papel] ?? 5) - (ordem[b.acesso?.papel] ?? 5) || a.email.localeCompare(b.email));
    const nSem = lista.filter((l) => !l.acesso).length;
    const repor = redesenhar(tab, (usuarios ? "" : `<p class="aviso">A lista de quem já entrou ainda não pôde ser lida (publique as regras novas do Firestore). Por enquanto aparecem só os e-mails com acesso.</p>`)
      + `<div class="contagem"><span><b>${lista.length}</b> e-mails</span>${Object.entries(C.PAPEIS).map(([k, n]) => { const q = lista.filter((l) => l.acesso?.papel === k).length;
          return q ? `<span class="pill p-${k}"><b>${q}</b> ${esc(n.split(" (")[0])}</span>` : ""; }).join("")}${nSem ? `<span class="pill"><b>${nSem}</b> só o Painel</span>` : ""}</div>`
      + `<table class="ciclos"><thead><tr><th>E-mail</th><th>Nome</th><th>Acesso</th><th title="Vê o Painel Gerencial">Gerencial</th><th title="O que o perfil Produção pode lançar">Lança</th><th>Último acesso</th><th>Acesso alterado por</th><th></th></tr></thead><tbody>${lista.map((l) => {
      const a = l.acesso, u = l.usuario, eu = l.email === ses.email;
      const foto = u?.foto ? `<img class="contaFoto" src="${esc(u.foto)}" alt="" referrerpolicy="no-referrer">` : `<span class="contaFoto vazia"></span>`;
      const antigo = a && a.papelBruto !== a.papel;   // nome antigo no banco: Salvar regrava com o nome novo
      const tags = (eu ? ` <span class="tag">você</span>` : "") + (l.pedido?.status === "pendente" ? ` <span class="tag warn">pediu acesso</span>` : "")
        + (antigo ? ` <span class="tag" title="Gravado como &quot;${esc(a.papelBruto)}&quot;; clique em Salvar para regravar">a regravar</span>` : "");
      return `<tr class="pessoa${a ? "" : " semAcesso"}" data-email="${esc(l.email)}"><td><span class="usuEmail">${foto}${esc(l.email)}</span>${tags}</td>
        <td data-l="Nome"><input class="acessoNome" data-nome value="${esc(a?.nome || "")}" maxlength="80" placeholder="${esc(u?.nome || "—")}" aria-label="Nome de ${esc(l.email)}"></td>
        <td data-l="Acesso"><select data-papel${eu ? " disabled title=\"Você não pode tirar o seu próprio acesso de administrador\"" : ""}>${opcoes(a?.papel || SEM, true)}</select></td>
        <td data-l="Painel Gerencial"><input type="checkbox" data-ger${a?.gerencial ? " checked" : ""}${!a || a.papel === "admin" ? " disabled" : ""} aria-label="Painel Gerencial para ${esc(l.email)}"></td>
        <td class="lanca" data-l="Lança">${caixas(a?.pode)}</td>
        <td data-l="Último acesso">${u ? fData(u.ultimo) : usuarios ? `<span class="sub">nunca entrou</span>` : "—"}</td>
        <td data-l="Alterado por">${a ? `${esc(a.por || "—")}<br><span class="sub">${fData(a.em)}</span>` : "—"}</td>
        <td class="acoesLinha"><button class="btn primary" data-salvar hidden>Salvar</button><button class="btn" data-desfazer hidden>Desfazer</button>${a || eu ? "" : `<button class="btn" data-apagar title="Apaga nome, e-mail, foto e pedido desta pessoa">Apagar dados</button>`}</td></tr>`; }).join("")}</tbody></table>`);
    // edição na própria linha: ao mudar nome ou acesso aparecem Salvar e Desfazer
    tab.querySelectorAll("tr[data-email]").forEach((tr) => {
      marcarMexida(tr);
      const l = lista.find((x) => x.email === tr.dataset.email), a = l.acesso, inp = tr.querySelector("[data-nome]"), sel = tr.querySelector("[data-papel]"), ger = tr.querySelector("[data-ger]");
      const bS = tr.querySelector("[data-salvar]"), bD = tr.querySelector("[data-desfazer]");
      const papel0 = a?.papel || SEM, nome0 = a?.nome || "", ger0 = !!a?.gerencial, antigo = a && a.papelBruto !== a.papel;
      const pods = [...tr.querySelectorAll("[data-pode]")], podeAtual = () => pods.filter((x) => x.checked).map((x) => x.dataset.pode).join(","), pode0 = podeAtual();
      const mudou = () => antigo || sel.value !== papel0 || (sel.value !== SEM && (inp.value.trim() !== nome0 || ger.checked !== ger0 || (sel.value === "campo" && podeAtual() !== pode0)));
      const atualizar = () => {
        const m = mudou(); bS.hidden = bD.hidden = !m; tr.classList.toggle("alterada", m); inp.disabled = sel.value === SEM;
        ger.disabled = sel.value === SEM || sel.value === "admin"; if (sel.value === "admin") ger.checked = true;
        pods.forEach((x) => { x.disabled = sel.value !== "campo"; });
      };
      atualizar();
      inp.oninput = atualizar; ger.onchange = atualizar; pods.forEach((x) => (x.onchange = atualizar)); sel.onchange = () => { if (sel.value !== SEM && !inp.value.trim() && l.usuario?.nome) inp.value = l.usuario.nome; atualizar(); };
      inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); if (mudou()) bS.click(); } if (e.key === "Escape") bD.click(); };
      bD.onclick = () => { inp.value = nome0; sel.value = papel0; ger.checked = ger0; pods.forEach((x) => (x.checked = pode0.split(",").includes(x.dataset.pode))); atualizar(); delete tr.dataset.mexida; };
      const bA = tr.querySelector("[data-apagar]");
      if (bA) bA.onclick = async () => {
        if (!confirm(`Apagar nome, foto, último acesso e pedido de ${l.email}?\n\nNão dá para desfazer. Se a pessoa entrar de novo, volta para a lista.`)) return;
        bA.disabled = true;
        try { await C.apagarCadastro(l.email); ok(`Dados de ${esc(l.email)} apagados.`); listar(); }
        catch (e) { erro(`Não apagado: ${esc(e.message)}`); bA.disabled = false; }
      };
      bS.onclick = async () => {
        const papel = sel.value, nome = inp.value.trim();
        if (papel === "campo" && !podeAtual()) return faltaLanca(l.email);
        if (papel0 !== "admin" && !confirmaAdmin(papel, l.email)) return;
        if (papel === SEM && !confirm(`Remover o acesso de ${l.email}? A pessoa continua vendo o Painel, como qualquer visitante.`)) return;
        bS.disabled = true; bS.textContent = "Salvando…";
        try {
          if (papel === SEM) { await C.removerAcesso(l.email); ok(`Acesso de ${esc(l.email)} removido: agora vê só o Painel.`); }
          else { await C.salvarAcesso(l.email, papel, nome, ger.checked, podeAtual().split(",").filter(Boolean)); ok(`${esc(l.email)} salvo: ${esc(C.PAPEIS[papel])}${nome ? ` · ${esc(nome)}` : ""}.`); }
          delete tr.dataset.mexida; listar();
        } catch (e) { erro(`Não salvo: ${esc(e.message)}`); bS.disabled = false; bS.textContent = "Salvar"; }
      };
    });
    repor();
  }

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = f.elements.email.value.trim().toLowerCase(), papel = f.elements.papel.value, nome = f.elements.nome.value.trim(), pode = marcadas(f);
    if (papel === "campo" && !pode.length) return faltaLanca(email);
    if (!confirmaAdmin(papel, email)) return;
    try {
      await C.novoAcesso(email, papel, nome, pode);
      ok(`${esc(email)} cadastrado: ${esc(C.PAPEIS[papel])}.</span> Peça para a pessoa abrir o painel e clicar em <b>Entrar</b> com a conta Google deste e-mail.<span>`);
      f.reset(); f.elements.papel.value = "campo"; f.elements.papel.dispatchEvent(new Event("change")); listar();
    } catch (err) { erro(`Não salvo: ${esc(err.message)}`); }
  });
  listar();
}
