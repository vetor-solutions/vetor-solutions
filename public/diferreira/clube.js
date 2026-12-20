// Clube Di.Ferreira: o cliente monta o pacote mensal (cafés, moagem, quantidade, prazo) e envia pelo WhatsApp.
// O pagamento NÃO passa pelo site: o Diego combina com o cliente na conversa. A configuração (descontos, limite de pacotes,
// clube ligado ou desligado) vem do painel, pelo Coringa 8; se falhar, valem os padrões abaixo.
(function () {
  const API_CLUBE = API_PRODUTOS.replace('acao=produtos', 'acao=clube');
  const CACHE_CFG = 'di_ferreira_clube_cfg_v1';
  const CACHE_PAC = 'di_ferreira_clube_pacote_v1';
  const PADRAO = { ativo: true, desc3: 5, desc6: 8, desc12: 12, qtdMax: 6, aviso: '' };
  const CAMPOS = ['nome', 'cep', 'endereco', 'numero', 'complemento', 'bairro', 'cidade', 'referencia', 'janela', 'obs'];
  const cfg = Object.assign({}, PADRAO);
  const st = { linhas: [], prazo: null };
  let uid = 1;

  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pctTxt = (p) => String(Math.round(p * 100) / 100).replace('.', ',') + '%';
  const arred = (v) => Math.round(v * 100) / 100;

  function aplicaCfg(c) {
    if (!c || typeof c !== 'object') return;
    cfg.ativo = c.ativo !== false;
    ['desc3', 'desc6', 'desc12'].forEach((k) => { const n = Number(c[k]); if (n >= 0 && n <= 50) cfg[k] = n; });
    const q = Math.round(Number(c.qtdMax)); if (q >= 1 && q <= 20) cfg.qtdMax = q;
    cfg.aviso = String(c.aviso || '').slice(0, 300);
  }
  try { aplicaCfg(JSON.parse(localStorage.getItem(CACHE_CFG) || 'null')); } catch (e) {}

  const cafe = (id) => PRODUTOS.find((c) => c.id === id);
  const totalPacotes = () => st.linhas.reduce((n, l) => n + l.qty, 0);
  function moagemDe(l) {
    const c = cafe(l.cafeId);
    if (!c || !c.permiteMoagem) return 'Sachês individuais';
    return l.tipo === 'inteiro' ? 'Grãos inteiros' : (l.tipo === 'moido' ? l.metodo : '');
  }
  const pctDoPrazo = () => (st.prazo === 3 ? cfg.desc3 : st.prazo === 6 ? cfg.desc6 : st.prazo === 12 ? cfg.desc12 : 0);
  function totais() {
    const sub = arred(st.linhas.reduce((s, l) => { const c = cafe(l.cafeId); return s + (c ? c.preco * l.qty : 0); }, 0));
    const pct = pctDoPrazo();
    const desc = arred(sub * pct / 100);
    const mes = arred(sub - desc);
    return { sub, pct, desc, mes, periodo: st.prazo > 1 ? arred(mes * st.prazo) : 0 };
  }

  /* ---------- guardar / recuperar ---------- */
  function salva() {
    try {
      const dados = {};
      CAMPOS.forEach((k) => { dados[k] = ($('clb_' + k) || {}).value || ''; });
      dados.inicio = ($('clb_inicio') || {}).value || '';
      localStorage.setItem(CACHE_PAC, JSON.stringify({ linhas: st.linhas.map(({ cafeId, qty, tipo, metodo }) => ({ cafeId, qty, tipo, metodo })), prazo: st.prazo, dados }));
    } catch (e) {}
  }
  function recupera() {
    try {
      const g = JSON.parse(localStorage.getItem(CACHE_PAC) || 'null');
      if (!g) return;
      st.linhas = (g.linhas || []).filter((l) => cafe(l.cafeId) && l.qty > 0).map((l) => ({ k: uid++, cafeId: l.cafeId, qty: Math.min(l.qty, 20), tipo: l.tipo === 'inteiro' || l.tipo === 'moido' ? l.tipo : '', metodo: MOAGENS.slice(1).includes(l.metodo) ? l.metodo : MOAGENS[1] }));
      st.prazo = [1, 3, 6, 12].includes(g.prazo) ? g.prazo : null;
      const d = g.dados || {};
      CAMPOS.forEach((k) => { if ($('clb_' + k) && d[k]) $('clb_' + k).value = d[k]; });
      if ($('clb_inicio') && d.inicio) $('clb_inicio').value = d.inicio;
    } catch (e) {}
  }

  /* ---------- passo 1: cafés ---------- */
  function renderCafes() {
    const box = $('clbCafes');
    if (!box) return;
    box.innerHTML = PRODUTOS.map((c) => {
      const n = st.linhas.filter((l) => l.cafeId === c.id).reduce((s, l) => s + l.qty, 0);
      return `<article class="clb-cafe${n ? ' is-on' : ''}">
        <img src="${esc(srcImg(c.img))}" alt="${esc(c.nome)}" width="120" height="150" loading="lazy" />
        <div class="clb-cafe__t">
          <p class="clb-cafe__cat">${c.categoria}</p>
          <h3>${c.nome}</h3>
          <p class="clb-cafe__n">${c.notas.slice(0, 3).join(' · ')}</p>
          <p class="clb-cafe__p">${formatBRL(c.preco)} <small>/ ${c.peso || '250 g'}</small></p>
        </div>
        ${esgotado(c) ? '<button type="button" class="clb-add" disabled>Esgotado</button>' : `<button type="button" class="clb-add" data-add="${c.id}">${n ? `+ Mais um <b>(${n})</b>` : '+ Adicionar'}</button>`}
      </article>`;
    }).join('');
  }

  /* ---------- passo 2: moagem e quantidade ---------- */
  function renderPacote() {
    const box = $('clbPacote');
    if (!box) return;
    if (!st.linhas.length) { box.innerHTML = '<p class="clb-vazio">Adicione pelo menos um café no passo 1 para escolher a moagem.</p>'; return; }
    box.innerHTML = st.linhas.map((l) => {
      const c = cafe(l.cafeId);
      const moagem = c.permiteMoagem ? `
        <div class="moagem-box" data-box="${l.k}">
          <p class="moagem-tit">Escolha a moagem <span>obrigatório</span></p>
          <div class="moagem-opcoes" role="group" aria-label="Moagem de ${esc(c.nome)}">
            <button type="button" class="moagem-op" data-k="${l.k}" data-tipo="inteiro" aria-pressed="${l.tipo === 'inteiro'}" ${esgotadoTipo(c, 'inteiro') ? 'disabled aria-disabled="true"' : ''}><b>Grãos inteiros</b><small>${esgotadoTipo(c, 'inteiro') ? 'esgotado' : 'precisa de moedor em casa'}</small></button>
            <button type="button" class="moagem-op" data-k="${l.k}" data-tipo="moido" aria-pressed="${l.tipo === 'moido'}" ${esgotadoTipo(c, 'moido') ? 'disabled aria-disabled="true"' : ''}><b>Moído</b><small>${esgotadoTipo(c, 'moido') ? 'esgotado' : 'pronto para coar'}</small></button>
          </div>
          <div class="moagem-metodo" ${l.tipo === 'moido' ? '' : 'hidden'}>
            <label for="clb_m${l.k}">Moído para qual método?</label>
            <select id="clb_m${l.k}" data-k="${l.k}" class="clb-metodo">${MOAGENS.slice(1).map((m) => `<option value="${m}" ${l.metodo === m ? 'selected' : ''}>${m.replace('Moído · ', '')}</option>`).join('')}</select>
          </div>
          <p class="moagem-aviso" hidden>Escolha grãos inteiros ou moído.</p>
        </div>` : '<p class="clb-sache">Sachês individuais</p>';
      return `<div class="clb-linha" data-lin="${l.k}">
        <div class="clb-linha__top">
          <div><b>${c.nome}</b><small>${c.peso || '250 g'} · ${formatBRL(c.preco)} cada</small></div>
          <div class="clb-qtd"><button type="button" data-a="menos" data-k="${l.k}" aria-label="Diminuir">−</button><span>${l.qty}</span><button type="button" data-a="mais" data-k="${l.k}" aria-label="Aumentar">+</button></div>
        </div>
        ${moagem}
        <div class="clb-linha__rod">
          ${c.permiteMoagem ? `<button type="button" data-a="outra" data-k="${l.k}">Outra moagem deste café</button>` : ''}
          <button type="button" data-a="remover" data-k="${l.k}">Remover</button>
        </div>
      </div>`;
    }).join('');
  }

  /* ---------- passo 3: prazo ---------- */
  function renderPrazos() {
    const box = $('clbPrazos');
    if (!box) return;
    const op = [[1, 'Mês a mês', 0], [3, '3 meses', cfg.desc3], [6, '6 meses', cfg.desc6], [12, '12 meses', cfg.desc12]];
    box.innerHTML = op.map(([m, t, p]) => `<button type="button" class="clb-prazo" data-prazo="${m}" aria-pressed="${st.prazo === m}">
      <b>${t}</b><span>${p > 0 ? pctTxt(p) + ' de desconto' : 'sem desconto'}</span></button>`).join('');
  }

  /* ---------- resumo ---------- */
  function renderResumo() {
    const box = $('clbResumo');
    if (!box) return;
    const t = totais();
    const prazoTxt = st.prazo === 1 ? 'Mês a mês' : st.prazo ? st.prazo + ' meses' : 'Escolha no passo 3';
    const linhas = st.linhas.length
      ? st.linhas.map((l) => { const c = cafe(l.cafeId); const m = moagemDe(l); return `<li><span><b>${l.qty}x</b> ${c.nome}</span><em class="${m === 'Grãos inteiros' ? 'is-inteiro' : (m ? 'is-moido' : 'is-falta')}">${m === 'Grãos inteiros' ? 'GRÃOS INTEIROS' : (m ? m.toUpperCase() : 'ESCOLHA A MOAGEM')}</em></li>`; }).join('')
      : '<li class="clb-vazio">Seu pacote ainda está vazio.</li>';
    box.innerHTML = `
      <h2>Seu clube</h2>
      <ul class="clb-res__l">${linhas}</ul>
      <dl class="clb-res__d">
        <div><dt>Pacotes por mês</dt><dd>${totalPacotes()} <small>(máx. ${cfg.qtdMax})</small></dd></div>
        <div><dt>Prazo</dt><dd>${prazoTxt}</dd></div>
        ${t.sub ? `<div><dt>Subtotal por mês</dt><dd>${formatBRL(t.sub)}</dd></div>` : ''}
        ${t.pct > 0 && t.sub ? `<div class="is-desc"><dt>Desconto de assinante (${pctTxt(t.pct)})</dt><dd>− ${formatBRL(t.desc)}</dd></div>` : ''}
      </dl>
      <div class="clb-res__tot"><span>Total por mês</span><strong>${formatBRL(t.mes)}</strong></div>
      ${t.periodo ? `<p class="clb-res__per">Em ${st.prazo} meses: <b>${formatBRL(t.periodo)}</b></p>` : ''}
      ${cfg.aviso ? `<p class="clb-res__av">${esc(cfg.aviso)}</p>` : ''}
      <p id="clbMsgEnvio" class="clb-msg" role="alert"></p>
      <button id="clbEnviar" type="button" class="bt2 bt2--sol clb-env">Enviar para o Diego</button>
      <p class="clb-res__nota">O pagamento você combina com o Diego pelo WhatsApp. Valores estimados, conforme os preços de hoje.</p>`;
    if (window.lucide) lucide.createIcons();
  }

  function tudo() { renderCafes(); renderPacote(); renderPrazos(); renderResumo(); salva(); }

  /* ---------- ações ---------- */
  function adiciona(id) {
    if (esgotado(cafe(id))) { showToast('Este café está esgotado no momento'); return; }
    if (totalPacotes() >= cfg.qtdMax) { showToast(`Limite de ${cfg.qtdMax} pacotes por mês`); return; }
    const ult = [...st.linhas].reverse().find((l) => l.cafeId === id);
    if (ult) ult.qty += 1; else st.linhas.push({ k: uid++, cafeId: id, qty: 1, tipo: '', metodo: MOAGENS[1] });
    tudo();
    if (!ult) showToast('Agora escolha a moagem no passo 2');
  }
  function linhaDe(k) { return st.linhas.find((l) => l.k === Number(k)); }

  function bind() {
    $('clbCafes').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b) adiciona(b.dataset.add); });
    $('clbPacote').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const l = linhaDe(b.dataset.k); if (!l) return;
      if (b.dataset.tipo) { l.tipo = b.dataset.tipo; tudo(); return; }
      const a = b.dataset.a;
      if (a === 'mais') { if (totalPacotes() >= cfg.qtdMax) { showToast(`Limite de ${cfg.qtdMax} pacotes por mês`); return; } l.qty += 1; }
      else if (a === 'menos') { l.qty -= 1; if (l.qty < 1) st.linhas.splice(st.linhas.indexOf(l), 1); }
      else if (a === 'remover') st.linhas.splice(st.linhas.indexOf(l), 1);
      else if (a === 'outra') {
        if (totalPacotes() >= cfg.qtdMax) { showToast(`Limite de ${cfg.qtdMax} pacotes por mês`); return; }
        st.linhas.splice(st.linhas.indexOf(l) + 1, 0, { k: uid++, cafeId: l.cafeId, qty: 1, tipo: '', metodo: MOAGENS[1] });
      } else return;
      tudo();
    });
    $('clbPacote').addEventListener('change', (e) => { const s = e.target.closest('.clb-metodo'); if (!s) return; const l = linhaDe(s.dataset.k); if (l) { l.metodo = s.value; tudo(); } });
    $('clbPrazos').addEventListener('click', (e) => { const b = e.target.closest('[data-prazo]'); if (!b) return; st.prazo = Number(b.dataset.prazo); tudo(); });
    $('clbResumo').addEventListener('click', (e) => { if (e.target.closest('#clbEnviar')) enviar(); });
    document.querySelectorAll('.clb-ent input, .clb-ent textarea, .clb-ent select').forEach((el) => el.addEventListener('input', salva));
    const cep = $('clb_cep');
    cep.addEventListener('input', () => {
      const d = cep.value.replace(/\D/g, '').slice(0, 8);
      cep.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
      if (d.length === 8) buscaCep(d);
    });
  }

  async function buscaCep(d) {
    const msg = $('clbCepMsg'); const set = (t) => { if (msg) msg.textContent = t; };
    set('Buscando o endereço…');
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const j = await (await fetch('https://viacep.com.br/ws/' + d + '/json/', { signal: ctrl.signal })).json();
      if (!j || j.erro) { set('CEP não encontrado. Pode preencher o endereço à mão.'); return; }
      const poe = (k, v) => { const el = $('clb_' + k); if (el && v && !el.value.trim()) el.value = v; };
      poe('endereco', j.logradouro); poe('bairro', j.bairro); poe('cidade', j.localidade ? j.localidade + (j.uf ? '/' + j.uf : '') : '');
      salva(); set('Endereço preenchido. Confira e complete o número.');
    } catch (e) { set('Não consegui buscar o CEP agora. Pode preencher à mão.'); } finally { clearTimeout(t); }
  }

  /* ---------- envio ---------- */
  function problema() {
    if (!st.linhas.length) return { txt: 'Adicione pelo menos um café ao pacote.', alvo: 'clbCafes' };
    const sem = st.linhas.find((l) => !moagemDe(l));
    if (sem) return { txt: 'Escolha a moagem de todos os cafés: grãos inteiros ou moído.', alvo: 'clbPacote', linha: sem };
    if (!st.prazo) return { txt: 'Escolha por quanto tempo quer receber.', alvo: 'clbPrazos' };
    return null;
  }
  function montaMensagem() {
    const t = totais();
    const v = (id) => (($(id) || {}).value || '').trim();
    const L = [`Olá! Quero entrar no *Clube ${CONFIG.marca.split(' · ')[0]}*. Montei meu pacote mensal:`, ''];
    st.linhas.forEach((l) => {
      const c = cafe(l.cafeId), m = moagemDe(l);
      L.push(`• ${l.qty}x ${c.nome} (${c.peso || '250 g'} | ${m === 'Grãos inteiros' ? '*GRÃOS INTEIROS, sem moer*' : 'Moagem: ' + m.replace('Moído · ', 'moído para ')})`);
    });
    L.push('', `*Pacotes por mês:* ${totalPacotes()}`, `*Prazo:* ${st.prazo === 1 ? 'mês a mês' : st.prazo + ' meses'}`);
    if (t.pct > 0) L.push(`*Subtotal por mês:* ${formatBRL(t.sub)}`, `*Desconto de assinante:* ${pctTxt(t.pct)} (− ${formatBRL(t.desc)})`);
    L.push(`*Total por mês:* ${formatBRL(t.mes)}`);
    if (t.periodo) L.push(`*Total em ${st.prazo} meses:* ${formatBRL(t.periodo)}`);
    L.push(`*Começar:* ${v('clb_inicio')}`);
    if (v('clb_nome')) L.push(`*Nome:* ${v('clb_nome')}`);
    const rua = [v('clb_endereco'), v('clb_numero')].filter(Boolean).join(', ');
    const local = [v('clb_bairro'), v('clb_cidade')].filter(Boolean).join(' - ');
    const ent = [];
    if (rua) ent.push(`*Endereço:* ${rua}${v('clb_complemento') ? ' (' + v('clb_complemento') + ')' : ''}`);
    else if (v('clb_numero') || v('clb_complemento')) ent.push(`*Número/complemento:* ${[v('clb_numero'), v('clb_complemento')].filter(Boolean).join(', ')}`);
    if (local) ent.push(`*Bairro/Cidade:* ${local}`);
    if (v('clb_cep')) ent.push(`*CEP:* ${v('clb_cep')}`);
    if (v('clb_referencia')) ent.push(`*Referência:* ${v('clb_referencia')}`);
    if (v('clb_janela')) ent.push(`*Melhor horário para entrega:* ${v('clb_janela')}`);
    if (v('clb_obs')) ent.push(`*Observações:* ${v('clb_obs')}`);
    if (ent.length) L.push('', '*Entrega:*', ...ent);
    L.push('', 'Podemos combinar o pagamento e a entrega por aqui?');
    return L.join('\n');
  }
  function enviar() {
    const msgEl = $('clbMsgEnvio');
    const p = problema();
    if (p) {
      if (msgEl) { msgEl.textContent = p.txt; msgEl.className = 'clb-msg clb-msg--erro'; }
      if (p.linha) { const box = document.querySelector(`[data-box="${p.linha.k}"]`); if (box) { box.classList.remove('moagem-erro'); void box.offsetWidth; box.classList.add('moagem-erro'); const av = box.querySelector('.moagem-aviso'); if (av) av.hidden = false; } }
      const alvo = $(p.alvo); if (alvo) alvo.scrollIntoView({ block: 'center', behavior: 'smooth' });
      showToast(p.txt);
      return;
    }
    const inteiros = st.linhas.filter((l) => moagemDe(l) === 'Grãos inteiros').map((l) => cafe(l.cafeId).nome);
    if (inteiros.length && !window.confirm('ATENÇÃO: este pacote tem café em GRÃOS INTEIROS (não vem moído):\n\n' + inteiros.join('\n') + '\n\nSem moedor em casa, não dá para preparar. Está certo assim?\n\nOK = enviar assim.\nCancelar = voltar e trocar a moagem.')) return;
    const msg = montaMensagem();
    try {
      let h = 0;
      for (let i = 0; i < msg.length; i++) h = (h * 31 + msg.charCodeAt(i)) | 0;
      const t = totais(), ent = {};
      CAMPOS.forEach((k) => { if (k !== 'nome') ent[k] = (($('clb_' + k) || {}).value || '').trim(); });
      const pedido = {
        id: 'c' + Math.floor(Date.now() / 600000).toString(36) + (h >>> 0).toString(36), origem: 'clube',
        nome: (($('clb_nome') || {}).value || '').trim(), prazo: st.prazo, pct: t.pct, inicio: (($('clb_inicio') || {}).value || '').trim(), entrega: ent,
        itens: st.linhas.map((l) => ({ id: l.cafeId, qty: l.qty, moagem: moagemDe(l) })),
      };
      fetch(API_CLUBE.split('?')[0], { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao: 'pedido', pedido }) }).catch(() => {});
    } catch (e) {}
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }

  /* ---------- clube ligado/desligado + configuração do painel ---------- */
  function mostraEstado() {
    const off = !cfg.ativo;
    $('clubeOff').hidden = !off; $('clubeApp').hidden = off;
    const bt = $('clubeOffBt');
    if (bt) bt.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('Olá! Quero saber quando o Clube Di.Ferreira abrir.')}`;
  }
  async function atualizaCfg() {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 10000);
    try {
      const j = await (await fetch(API_CLUBE, { signal: ctrl.signal, cache: 'no-store' })).json();
      if (!j || !j.ok || !j.clube) return;
      const antes = JSON.stringify(cfg);
      aplicaCfg(j.clube);
      try { localStorage.setItem(CACHE_CFG, JSON.stringify(j.clube)); } catch (e) {}
      if (JSON.stringify(cfg) !== antes) {
        // o limite pode ter diminuído: corta o excesso a partir do fim
        let sobra = totalPacotes() - cfg.qtdMax;
        for (let i = st.linhas.length - 1; i >= 0 && sobra > 0; i--) { const tira = Math.min(st.linhas[i].qty, sobra); st.linhas[i].qty -= tira; sobra -= tira; if (st.linhas[i].qty < 1) st.linhas.splice(i, 1); }
        mostraEstado(); tudo();
      }
    } catch (e) { /* segue com o que já tem */ } finally { clearTimeout(t); }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('clubeApp')) return;
    recupera(); bind(); mostraEstado(); tudo(); atualizaCfg();
  });
  document.addEventListener('produtos:atualizados', () => {
    st.linhas = st.linhas.filter((l) => cafe(l.cafeId));
    if ($('clbCafes')) tudo();
  });
})();
