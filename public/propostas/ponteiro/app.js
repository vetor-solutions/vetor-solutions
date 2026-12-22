(() => {
  'use strict';
  const M = window.MARCA;
  const VERSAO = '1.0';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const raiz = document.documentElement;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const DIAS_L = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const DO = { manha: 'da manhã', almoco: 'do almoço', tarde: 'da tarde', noite: 'da noite' };

  const mn = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
  const dois = n => String(n).padStart(2, '0');
  const hhmm = min => { min = Math.floor(min) % 1440; return dois(Math.floor(min / 60)) + ':' + dois(min % 60); };
  const curto = min => min % 1440 === 0 ? 'meia-noite' : min === 720 ? 'meio-dia' : Math.floor(min / 60) + 'h' + (min % 60 ? dois(min % 60) : '');
  const as = min => (min % 1440 === 0 ? 'à ' : min === 720 ? 'ao ' : 'às ') + curto(min);
  const brl = v => 'R$ ' + (Number.isInteger(v) ? v : v.toFixed(2).replace('.', ','));
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const e_ = (lista) => lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1];

  const SEMANA = M.semana.map(d => d.map(([a, b, tipo]) => ({ de: mn(a), ate: mn(b), tipo })));
  const TURNOS = M.turnos.map(t => ({ ...t, de: mn(t.de), ate: mn(t.ate), hora: mn(t.hora) }));
  const ITENS = {};
  TURNOS.forEach(t => t.grupos.forEach(([, lista]) => lista.forEach(i => { ITENS[i.id] = i; })));
  const CEU = M.ceu.map(([t, c]) => [mn(t), [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))]);

  const S = { min: 0, dia: 0, vivo: true, rota: '', modo: 'mesa', comanda: {}, real: null };
  const tela = $('#tela');
  const caixa = $('#caixa');
  const temaMeta = $('meta[name="theme-color"]');

  const relogio = () => {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: M.fuso, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return { dia: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: (+p.hour % 24) * 60 + +p.minute };
  };

  const turnoEm = min => TURNOS.find(t => min >= t.de && min < t.ate) || (min < TURNOS[0].de ? TURNOS[0] : TURNOS[TURNOS.length - 1]);

  const estado = (min, dia) => {
    const hoje = SEMANA[dia];
    const f = hoje.find(x => min >= x.de && min < x.ate);
    if (f) { const t = turnoEm(min); return { aberto: true, tipo: f.tipo, turno: t, chave: t.id, fecha: f.ate }; }
    const prox = hoje.find(x => x.de > min);
    if (prox) return { aberto: false, abre: prox.de, tipo: prox.tipo, turno: turnoEm(prox.de), chave: min < hoje[0].de ? 'madrugada' : 'virada' };
    const am = SEMANA[(dia + 1) % 7][0];
    return { aberto: false, abre: am.de, amanha: true, tipo: am.tipo, turno: turnoEm(am.de), chave: 'folga' };
  };

  const situacao = e => e.aberto
    ? `${e.tipo === 'bar' ? 'Bar' : 'Café'} aberto · fecha ${as(e.fecha)}`
    : `Fechado · abre ${e.amanha ? 'amanhã ' : ''}${as(e.abre)}`;

  // céu
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const cor = min => {
    let i = 1;
    while (i < CEU.length - 1 && CEU[i][0] <= min) i++;
    const [t0, a] = CEU[i - 1], [t1, b] = CEU[i];
    const k = Math.min(1, Math.max(0, (min - t0) / (t1 - t0)));
    return a.map((v, j) => Math.round(v + (b[j] - v) * k));
  };
  let ceuAntes = '';
  const pinta = min => {
    const c = cor(min), L = .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
    const fundo = `rgb(${c.join(' ')})`;
    const st = raiz.style;
    st.setProperty('--fundo', fundo);
    st.setProperty('--soft', Math.round(15 + 85 * Math.min(1, L / .6)));
    const ceu = L < .18 ? 'noite' : L > .6 ? 'dia' : 'meio';
    if (ceu !== ceuAntes) {
      ceuAntes = ceu;
      raiz.dataset.ceu = ceu;
      st.setProperty('--tinta', ceu === 'noite' ? M.tinta.clara : M.tinta.escura);
      st.setProperty('--acento', ceu === 'noite' ? M.acento.noite : ceu === 'dia' ? M.acento.dia : M.tinta.escura);
    }
    if (temaMeta) temaMeta.content = fundo;
  };

  // comanda
  const guarda = () => { try { localStorage.setItem('ponteiro.comanda', JSON.stringify(S.comanda)); } catch (_) {} };
  const conta = () => {
    let n = 0, v = 0;
    for (const id in S.comanda) if (ITENS[id]) { n += S.comanda[id]; v += S.comanda[id] * ITENS[id].preco; }
    return { n, v };
  };
  const passo = id => {
    const q = S.comanda[id] || 0, nome = esc(ITENS[id].nome);
    return (q ? `<button type="button" data-acao="menos" data-id="${id}" aria-label="Tirar um: ${nome}">−</button><output>${q}</output>` : '')
      + `<button type="button" data-acao="mais" data-id="${id}" aria-label="Pôr na comanda: ${nome}">+</button>`;
  };
  const mexe = (id, d) => {
    const q = Math.max(0, (S.comanda[id] || 0) + d);
    if (q) S.comanda[id] = q; else delete S.comanda[id];
    guarda();
    nav();
    if (S.rota === 'pedir') return navega(true);
    $$(`[data-qtd="${id}"]`).forEach(el => { el.innerHTML = passo(id); });
    if (d > 0) avisa(`${ITENS[id].nome} na comanda`);
  };

  let avisoT;
  const avisa = txt => {
    const a = $('#aviso');
    a.textContent = txt;
    a.hidden = false;
    clearTimeout(avisoT);
    avisoT = setTimeout(() => { a.hidden = true; }, 1800);
  };

  // cabeçalho
  const NAV = [['', 'Agora'], ['cardapio', 'Cardápio'], ['pedir', 'Pedir'], ['casa', 'A casa']];
  function nav() {
    const n = conta().n;
    $('#nav').innerHTML = NAV.map(([r, nome]) =>
      `<a href="#/${r}"${r === S.rota ? ' aria-current="page"' : ''}>${nome}${r === 'pedir' && n ? `<sup aria-label="${n} na comanda">${n}</sup>` : ''}</a>`).join('');
  }
  const horaB = $('#hora b'), horaS = $('#hora span'), mh = $('#mh');
  const cabeca = e => {
    const h = (S.dia !== S.real.dia ? DIAS[S.dia] + ' ' : '') + hhmm(S.min);
    if (horaB.textContent !== h) horaB.textContent = h;
    const s = S.vivo ? (e.aberto ? 'aberto agora' : 'fechado agora') : 'ver agora';
    if (horaS.textContent !== s) { horaS.textContent = s; $('#hora').classList.toggle('sim', !S.vivo); }
    mh.setAttribute('transform', `rotate(${((S.min - 720) / 4).toFixed(1)})`);
  };

  // tempo
  let quadro = 0;
  function poe(min, transito) {
    S.min = ((min % 1440) + 1440) % 1440;
    pinta(S.min);
    const e = estado(S.min, S.dia);
    cabeca(e);
    const T = TELAS[S.rota];
    if (T.tic) T.tic(e, transito);
  }
  function anima(ate, fim) {
    cancelAnimationFrame(quadro);
    const de = S.min;
    const d = ((ate - de + 720) % 1440 + 1440) % 1440 - 720;
    if (calmo || Math.abs(d) < 3) { poe(ate); if (fim) fim(); return; }
    const dur = Math.min(1100, 380 + Math.abs(d) * 1.1), t0 = performance.now();
    const f = agora => {
      const k = Math.min(1, Math.max(0, (agora - t0) / dur)), s = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      if (k < 1) { poe(de + d * s, true); quadro = requestAnimationFrame(f); }
      else { quadro = 0; if (fim) fim(); poe(ate); }
    };
    quadro = requestAnimationFrame(f);
  }
  const simula = min => { cancelAnimationFrame(quadro); quadro = 0; S.vivo = false; poe(min); };
  const vaiPara = min => { S.vivo = false; anima(min); };
  const aoVivo = () => {
    S.real = relogio();
    if (S.dia !== S.real.dia) { S.dia = S.real.dia; S.vivo = true; S.min = S.real.min; return navega(true); }
    anima(S.real.min, () => { S.vivo = true; });
  };

  // telas
  const pol = (min, r) => { const a = (min - 720) / 1440 * 2 * Math.PI; return [(Math.sin(a) * r).toFixed(2), (-Math.cos(a) * r).toFixed(2)]; };
  const arco = (de, ate, r) => `M${pol(de, r).join(' ')}A${r} ${r} 0 ${ate - de > 720 ? 1 : 0} 1 ${pol(ate - .01, r).join(' ')}`;

  const agora = {
    monta() {
      this.chave = null;
      const faixas = SEMANA[S.dia].map(f => `<path class="faixa ${f.tipo}" d="${arco(f.de, f.ate, 80)}"/>`).join('');
      let riscos = '';
      for (let h = 0; h < 24; h++) {
        const [x1, y1] = pol(h * 60, h % 6 ? 73 : 70), [x2, y2] = pol(h * 60, 76);
        riscos += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${h % 6 ? '' : ' class="forte"'}/>`;
      }
      const rot = [0, 6, 12, 18].map(h => { const [x, y] = pol(h * 60, 95); return `<text x="${x}" y="${y}">${dois(h)}</text>`; }).join('');
      return `<section class="agora">
        <div class="mostrador">
          <svg id="disco" viewBox="-105 -105 210 210" role="slider" tabindex="0" aria-label="Hora do dia" aria-valuemin="0" aria-valuemax="1439">
            <circle class="trilho" r="80"/>${faixas}<g class="riscos">${riscos}</g><g class="rot">${rot}</g>
            <path id="marcaAgora" d="M0 -86.5l3 5.5h-6z"/>
            <mask id="crescente" maskUnits="userSpaceOnUse" x="-12" y="-92" width="24" height="24"><rect x="-12" y="-92" width="24" height="24" fill="#fff"/><circle id="corte" cx="3.6" cy="-82.4" r="6.4"/></mask>
            <g id="pont"><line y1="-62" y2="-70"/><circle class="halo" cy="-80" r="10.4"/><circle class="astro" cy="-80" r="7.6" mask="url(#crescente)"/></g>
          </svg>
          <div class="centro"><span class="rotulo" id="rotulo"></span><span class="num" id="num"></span><span class="dica" id="dica">gire o ponteiro</span></div>
        </div>
        <div class="fala" id="fala"></div>
      </section>`;
    },
    liga() {
      const disco = $('#disco');
      let preso = false;
      const gira = ev => {
        const r = disco.getBoundingClientRect();
        const x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2;
        if (!preso && Math.hypot(x, y) < r.width * .2) return false;
        const min = ((Math.atan2(x, -y) / (2 * Math.PI)) * 1440 + 720 + 1440) % 1440;
        simula(Math.round(min / 5) * 5 % 1440);
        return true;
      };
      disco.addEventListener('pointerdown', ev => {
        if (!gira(ev)) return;
        preso = true;
        disco.classList.add('rato');
        raiz.classList.add('girando');
        try { disco.setPointerCapture(ev.pointerId); } catch (_) {}
        this.usou();
      });
      disco.addEventListener('pointermove', ev => { if (preso) gira(ev); });
      const solta = () => { preso = false; raiz.classList.remove('girando'); };
      disco.addEventListener('pointerup', solta);
      disco.addEventListener('pointercancel', solta);
      disco.addEventListener('keydown', ev => {
        const d = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 60, PageDown: -60 }[ev.key];
        if (ev.key === 'Home') { ev.preventDefault(); return aoVivo(); }
        if (!d) return;
        disco.classList.remove('rato');
        ev.preventDefault();
        this.usou();
        simula(Math.round(S.min / 5) * 5 + d);
      });
      try { if (sessionStorage.getItem('ponteiro.girou')) $('#dica').remove(); } catch (_) {}
    },
    usou() {
      const d = $('#dica');
      if (d) d.remove();
      try { sessionStorage.setItem('ponteiro.girou', '1'); } catch (_) {}
    },
    tic(e) {
      $('#num').textContent = hhmm(S.min);
      $('#pont').setAttribute('transform', `rotate(${((S.min - 720) / 4).toFixed(2)})`);
      const m = $('#marcaAgora');
      m.setAttribute('transform', `rotate(${((S.real.min - 720) / 4).toFixed(1)})`);
      m.style.opacity = S.vivo || S.dia !== S.real.dia ? 0 : 1;
      const disco = $('#disco');
      disco.setAttribute('aria-valuenow', Math.round(S.min));
      disco.setAttribute('aria-valuetext', `${hhmm(S.min)}, ${situacao(e)}`);
      if (e.chave === this.chave) return;
      this.chave = e.chave;
      const t = e.turno;
      $('#rotulo').textContent = e.aberto ? t.nome : 'Fechado';
      const [a, b] = M.frases[e.chave];
      const tres = M.destaques[t.id].map(id => `<a href="#/cardapio">${esc(ITENS[id].nome)}</a>`).join('');
      const fala = $('#fala');
      fala.innerHTML = `<p class="sit" id="sit"></p>
        <h1 class="frase"><em>${a}</em> ${b}</h1>
        <p class="saindo"><span>${e.aberto ? 'Saindo agora' : 'Quando abrir'}</span>${tres}</p>
        <div class="acoes"><a class="bt cheio" href="#/cardapio">Cardápio ${DO[t.id]}</a><a class="bt" href="#/casa">Horários</a></div>`;
      $('#sit').textContent = (S.dia !== S.real.dia ? cap(DIAS_L[S.dia]) + ' · ' : '') + situacao(e);
      if (!calmo && fala.animate) fala.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
  };

  const cardapio = {
    monta() {
      this.aba = estado(S.min, S.dia).turno.id;
      return `<section class="cardapio">
        <div class="abas" role="tablist" aria-label="Momento do dia">${TURNOS.map(t =>
          `<button type="button" role="tab" id="aba-${t.id}" data-acao="aba" data-id="${t.id}" aria-controls="lista"><b>${t.nome}</b><small>${curto(t.de)} às ${t.ate % 1440 ? curto(t.ate) : '0h'}</small></button>`).join('')}</div>
        <div id="lista" role="tabpanel" tabindex="-1"></div>
      </section>`;
    },
    liga() { this.lista(); },
    lista(mexeu) {
      const t = TURNOS.find(x => x.id === this.aba);
      $$('.abas button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === t.id));
      const tem = SEMANA[S.dia].some(f => t.hora >= f.de && t.hora < f.ate);
      const item = i => {
        const contem = [...(i.tem || []), ...(i.alcool ? ['álcool'] : [])];
        return `<li class="item">
          <div class="n"><b>${esc(i.nome)}</b><i></i><span>${brl(i.preco)}</span></div>
          <p>${esc(i.doDia ? M.pratoDoDia[S.dia] + '. Servido até acabar.' : i.desc)}</p>
          ${contem.length ? `<small>Contém ${e_(contem)}</small>` : ''}
          <div class="qtd" data-qtd="${i.id}">${passo(i.id)}</div>
        </li>`;
      };
      const l = $('#lista');
      l.setAttribute('aria-labelledby', 'aba-' + t.id);
      l.innerHTML = `<p class="nota">${t.nota}${tem ? '' : ` <b>${cap(DIAS_L[S.dia])} a casa não abre nesse horário.</b>`}</p>
        <div class="colunas">${t.grupos.map(([nome, lista]) => `<div class="grupo"><h2>${nome}</h2><ul>${lista.map(item).join('')}</ul></div>`).join('')}</div>`;
      if (mexeu && !calmo && l.animate) l.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
    },
    troca(id) {
      if (id === this.aba) return;
      this.aba = id;
      this.lista(true);
      tela.scrollTop = 0;
      vaiPara(TURNOS.find(x => x.id === id).hora);
    },
    tic(e, transito) {
      if (transito || e.turno.id === this.aba) return;
      this.aba = e.turno.id;
      this.lista(true);
    }
  };

  const horarios = () => {
    const r = relogio(), sai = [];
    const junta = (dia, desde, antes) => SEMANA[dia].forEach(f => {
      for (let t = Math.max(Math.ceil(desde / 15) * 15, f.de + 15); t <= f.ate - 15 && sai.length < 28; t += 15) sai.push(antes + curto(t));
    });
    junta(r.dia, r.min + 20, '');
    if (!sai.length) junta((r.dia + 1) % 7, 0, 'amanhã, ');
    return sai.slice(0, 28);
  };
  const proximosDias = () => {
    const sai = [], f = new Intl.DateTimeFormat('pt-BR', { timeZone: M.fuso, weekday: 'long', day: '2-digit', month: '2-digit' });
    for (let i = 1; i <= 6; i++) sai.push(f.format(new Date(Date.now() + i * 864e5)));
    return sai;
  };

  const MODOS = [['mesa', 'Na mesa'], ['balcao', 'Retirar'], ['encomenda', 'Encomendar']];
  const pedir = {
    monta() {
      const c = conta();
      const linhas = Object.keys(S.comanda).filter(id => ITENS[id]).map(id => `<li>
          <span class="nome">${esc(ITENS[id].nome)}<small>${brl(ITENS[id].preco * S.comanda[id])}</small></span>
          <div class="qtd" data-qtd="${id}">${passo(id)}</div></li>`).join('');
      const paineis = {
        mesa: `<p>Chame quem estiver atendendo e mostre a comanda. Sem cadastro e sem aplicativo.</p>
          <button type="button" class="bt cheio" data-acao="mostrar"${c.n ? '' : ' disabled'}>Mostrar em letra grande</button>`,
        balcao: `<p>Escolha a hora e a gente deixa pronto no balcão.</p>
          <form data-envio="balcao">
            <label>Seu nome<input name="nome" autocomplete="given-name" required maxlength="40"></label>
            <label>Retirar<select name="quando">${horarios().map(h => `<option>${h}</option>`).join('')}</select></label>
            <button class="bt cheio"${c.n ? '' : ' disabled'}>Montar o pedido</button>
          </form>`,
        encomenda: `<p>Bolo inteiro, quiche e tábua pedem um dia de antecedência.</p>
          <form data-envio="encomenda">
            <label>Seu nome<input name="nome" autocomplete="given-name" required maxlength="40"></label>
            <label>Para quando<select name="quando">${proximosDias().map(d => `<option>${d}</option>`).join('')}</select></label>
            <label>Período<select name="periodo"><option>de manhã</option><option>depois do almoço</option><option>no fim da tarde</option></select></label>
            <button class="bt cheio"${c.n ? '' : ' disabled'}>Montar a encomenda</button>
          </form>`
      };
      return `<section class="pedir">
        <div class="comanda">
          <h1>Sua comanda</h1>
          ${c.n ? `<ul>${linhas}</ul><p class="total"><span>Total</span><b>${brl(c.v)}</b></p><button type="button" class="limpa" data-acao="limpar">Esvaziar a comanda</button>`
            : `<p class="vazia">Ainda não tem nada aqui. Toque no <b>+</b> ao lado de um prato e ele aparece nesta lista.</p><a class="bt cheio" href="#/cardapio">Abrir o cardápio</a>`}
        </div>
        <div class="jeito">
          <h2>Como você quer?</h2>
          <div class="modos" role="radiogroup" aria-label="Jeito de pedir">${MODOS.map(([id, nome]) =>
            `<button type="button" role="radio" aria-checked="${id === S.modo}" data-acao="modo" data-id="${id}">${nome}</button>`).join('')}</div>
          <div class="painel">${paineis[S.modo]}${c.n ? '' : '<p class="falta">Ponha algo na comanda primeiro.</p>'}</div>
        </div>
      </section>`;
    },
    liga() {
      const f = $('form[data-envio]');
      if (f) f.addEventListener('submit', ev => { ev.preventDefault(); this.envia(f); });
    },
    itens() { return Object.keys(S.comanda).filter(id => ITENS[id]).map(id => `${S.comanda[id]}x ${ITENS[id].nome}`); },
    envia(f) {
      const d = new FormData(f), nome = String(d.get('nome') || '').trim();
      const balcao = f.dataset.envio === 'balcao';
      const txt = [
        balcao ? 'Olá! Pedido para retirar no balcão.' : 'Olá! Quero fazer uma encomenda.',
        `Nome: ${nome}`,
        balcao ? `Retirada: ${d.get('quando')}` : `Para: ${d.get('quando')}, ${d.get('periodo')}`,
        '', ...this.itens(), '', `Total: ${brl(conta().v)}`
      ].join('\n');
      const zap = M.whatsapp ? `<a class="bt cheio" target="_blank" rel="noopener" href="https://wa.me/${M.whatsapp}?text=${encodeURIComponent(txt)}">Enviar pelo WhatsApp</a>` : '';
      abre(`<h2>Mensagem pronta</h2>
        <p class="apoio">${M.whatsapp ? 'Confira e envie.' : 'No site de um cliente, este botão abre o WhatsApp da casa com a mensagem já escrita.'}</p>
        <pre id="msg" tabindex="0">${esc(txt)}</pre>
        <div class="acoes">${zap}<button type="button" class="bt${zap ? '' : ' cheio'}" data-acao="copiar">Copiar</button><button type="button" class="bt" data-acao="fechar">Fechar</button></div>`);
    },
    mostra() {
      abre(`<h2>Comanda</h2><ul class="grande">${this.itens().map(l => `<li>${esc(l)}</li>`).join('')}</ul>
        <p class="total"><span>Total</span><b>${brl(conta().v)}</b></p>
        <div class="acoes"><button type="button" class="bt cheio" data-acao="fechar">Pronto</button></div>`);
    }
  };

  const casa = {
    monta() {
      const ordem = [1, 2, 3, 4, 5, 6, 0];
      return `<section class="casa">
        <div class="semana">
          <h1>A semana do ${M.nome}</h1>
          <p class="nota">Toque num dia para ver a casa naquele dia.</p>
          <div class="grade">${ordem.map(d => `<button type="button" class="dia" data-acao="dia" data-d="${d}" aria-pressed="${d === S.dia}">
            <span class="d">${DIAS[d]}${d === S.real.dia ? '<small>hoje</small>' : ''}</span>
            <span class="barra">${SEMANA[d].map(f => `<i class="${f.tipo}" style="left:${f.de / 14.4}%;width:${(f.ate - f.de) / 14.4}%"></i>`).join('')}${d === S.dia ? '<i class="ag" id="ag"></i>' : ''}</span>
            <span class="h">${SEMANA[d].map(f => `${curto(f.de)} ${as(f.ate)}`).join(' · ')}</span>
          </button>`).join('')}
            <div class="eixo" aria-hidden="true"><span></span><span class="marcas"><i>0h</i><i>6h</i><i>12h</i><i>18h</i><i>24h</i></span><span></span></div>
          </div>
          <p class="legenda"><i class="cafe"></i>café<i class="bar"></i>bar</p>
        </div>
        <div class="saber">
          <h2>Bom saber</h2>
          <dl>${M.saber.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
          <p class="onde">${esc(M.endereco)} <i class="ex">exemplo</i></p>
          ${M.mapa ? `<a class="bt" target="_blank" rel="noopener" href="${esc(M.mapa)}">Como chegar</a>` : ''}
        </div>
      </section>`;
    },
    tic() { const a = $('#ag'); if (a) a.style.left = (S.min / 14.4) + '%'; }
  };

  const TELAS = { '': agora, cardapio, pedir, casa };

  const pe = () => `<footer class="pe">${window.REFERENCIAS ? `<button type="button" class="bt-vetor" data-acao="refs" aria-haspopup="dialog">${window.REFERENCIAS.logo}<span>Referências</span></button>` : ''}<button type="button" class="sobre" data-acao="sobre" aria-haspopup="dialog">Marca fictícia · modelo de site</button><span class="versao" aria-hidden="true">v${VERSAO}</span></footer>`;

  function navega(fica) {
    const r = location.hash.replace(/^#\/?/, '');
    const antes = S.rota;
    S.rota = TELAS[r] ? r : '';
    cancelAnimationFrame(quadro);
    quadro = 0;
    const T = TELAS[S.rota];
    const rolagem = tela.scrollTop;
    tela.innerHTML = T.monta() + pe();
    tela.dataset.tela = S.rota || 'agora';
    if (T.liga) T.liga();
    nav();
    poe(S.min);
    if (fica === true) tela.scrollTop = rolagem;
    else {
      tela.scrollTop = 0;
      if (antes !== S.rota && !calmo && tela.firstElementChild.animate) tela.firstElementChild.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    document.title = (S.rota ? NAV.find(n => n[0] === S.rota)[1] + ' · ' : '') + `${M.nome} · ${M.assinatura}`;
  }

  // caixas
  const abre = html => {
    caixa.innerHTML = html;
    if (caixa.open) caixa.close();
    caixa.showModal();
    caixa.scrollTop = 0;
  };
  const refs = () => {
    const X = window.REFERENCIAS;
    abre(`<h2>De onde veio a ideia</h2>
      <p class="apoio">Todo site da Vetor nasce de referências reais. Estas são as deste modelo: o que tem no original, o que virou aqui e o link para comparar. Só a ideia foi aproveitada.</p>
      ${X.lista.map(r => `<article class="ref">
        <h3>${esc(r.nome)}</h3>
        <div class="par">
          <figure><img src="img/${r.img}.webp" alt="${esc(r.altOriginal)}" width="640" height="400" loading="lazy"><figcaption>No original</figcaption></figure>
          <figure><img src="img/${r.aqui}.webp" alt="${esc(r.altAqui)}" width="640" height="400" loading="lazy"><figcaption>No ${M.nome}</figcaption></figure>
        </div>
        <p><b>Lá.</b> ${esc(r.original)}</p>
        <p><b>Aqui.</b> ${esc(r.uso)}</p>
        <a href="${esc(r.url)}" target="_blank" rel="noopener">Abrir o original</a>
      </article>`).join('')}
      <div class="acoes"><button type="button" class="bt cheio" data-acao="fechar">Fechar</button></div>`);
  };
  const sobre = () => abre(`<h2>Sobre este modelo</h2>
    <p>O ${M.nome} não existe. É um modelo de site da Vetor Solutions para casas que mudam ao longo do dia: padaria que vira bar, café que serve almoço, restaurante com happy hour.</p>
    <ul>
      <li>O relógio segue a hora de Brasília. Gire o ponteiro e o site mostra a casa naquele horário.</li>
      <li>Pratos, preços, horários e endereço são de exemplo.</li>
      <li>A comanda monta a mensagem do pedido. No site de um cliente, ela vai direto para o WhatsApp da casa.</li>
      <li>Nome, cores de cada hora, cardápio e horários ficam num arquivo só, fácil de trocar.</li>
    </ul>
    <div class="acoes"><button type="button" class="bt cheio" data-acao="fechar">Entendi</button></div>`);

  const copia = async () => {
    const txt = $('#msg').textContent;
    try { await navigator.clipboard.writeText(txt); avisa('Mensagem copiada'); }
    catch (_) {
      const s = getSelection(), r = document.createRange();
      r.selectNodeContents($('#msg')); s.removeAllRanges(); s.addRange(r);
      avisa('Selecionei o texto. Agora é só copiar.');
    }
  };

  document.addEventListener('click', ev => {
    if (ev.target === caixa) return caixa.close();
    const el = ev.target.closest('[data-acao]');
    if (!el) return;
    const id = el.dataset.id;
    switch (el.dataset.acao) {
      case 'mais': return mexe(id, 1);
      case 'menos': return mexe(id, -1);
      case 'aba': return cardapio.troca(id);
      case 'modo': S.modo = id; return navega(true);
      case 'limpar': S.comanda = {}; guarda(); return navega(true);
      case 'mostrar': return pedir.mostra();
      case 'dia': S.dia = +el.dataset.d; S.vivo = S.dia === S.real.dia && S.vivo; return navega(true);
      case 'copiar': return copia();
      case 'refs': return refs();
      case 'sobre': return sobre();
      case 'fechar': return caixa.close();
    }
  });
  $('#hora').addEventListener('click', () => { if (S.vivo) location.hash = '#/'; else aoVivo(); });
  document.addEventListener('keydown', ev => {
    if (!ev.target.matches || !ev.target.matches('.abas button')) return;
    const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const bs = $$('.abas button'), alvo = bs[(bs.indexOf(ev.target) + d + bs.length) % bs.length];
    alvo.focus();
    alvo.click();
  });

  setInterval(() => {
    S.real = relogio();
    if (!S.vivo || quadro) return;
    if (S.real.dia !== S.dia) { S.dia = S.real.dia; S.min = S.real.min; return navega(true); }
    if (S.real.min !== Math.round(S.min)) poe(S.real.min);
  }, 15000);

  try { S.comanda = JSON.parse(localStorage.getItem('ponteiro.comanda')) || {}; } catch (_) {}
  S.real = relogio();
  S.dia = S.real.dia;
  S.min = S.real.min;
  window.addEventListener('hashchange', () => navega());
  navega();
  requestAnimationFrame(() => raiz.classList.add('pronto'));
})();
