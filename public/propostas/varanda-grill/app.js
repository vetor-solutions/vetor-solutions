(() => {
  const C = window.Comum, M = C.M, { esc, preco, ls } = C;
  const VERSAO = 'v1.0.1';
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tela = $('#tela'), nav = $('#nav'), topo = $('#topo'), faixa = $('#naBrasa'), dlg = $('#msg');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const R = M.recursos, IMG = window.IMAGENS || {};
  const img = n => IMG[n] || `img/${n}.webp`;
  const original = Object.fromEntries(M.itens.map(i => [i.id, i]));

  let E = null, hashAtual = null, avanco = true;
  const rolagem = {};
  let pedido = ls.ler('pedido') || {};
  const ped = { nome: '', obs: '', onde: 0 }, res = { dia: '', hora: null, pessoas: 4, nome: '', erro: '' };
  const ONDE = ['Já estou na mesa', 'Estou chegando'];

  const acha = id => E.cardapio.find(i => i.id === id);
  const daCat = id => E.cardapio.filter(i => i.cat === id);
  const cat = id => M.categorias.find(c => c.id === id);
  const dois = n => String(n).padStart(2, '0');

  const minutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const hora = m => { m %= 1440; return Math.floor(m / 60) + 'h' + (m % 60 ? dois(m % 60) : ''); };
  function agora() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: M.fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { iso: `${p.year}-${p.month}-${p.day}`, min: p.hour * 60 + +p.minute };
  }
  function dia(iso, k = 0) {
    const d = new Date(iso + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + k);
    const i = d.toISOString().slice(0, 10), ds = d.getUTCDay(), x = M.excecoes[i];
    const normal = E.horarios[ds] || [];
    const t = x ? (x.abre ? (normal.length ? normal : [M.turnoEspecial]) : []) : normal;
    return { iso: i, ds, n: d.getUTCDate(), mes: d.getUTCMonth(), turnos: t.map(([a, b]) => { const p = minutos(a); let q = minutos(b); if (q <= p) q += 1440; return [p, q]; }), motivo: t.length ? '' : x?.motivo || 'a casa não abre', especial: !!x };
  }
  function status() {
    const t = agora(), h = dia(t.iso);
    for (const [a, b] of h.turnos) if (t.min >= a && t.min < b) return { on: true, texto: `Aberto até ${hora(b)}` };
    for (let k = 0; k < 14; k++) {
      const d = dia(t.iso, k), p = d.turnos.find(([a]) => k || a > t.min);
      if (p) return { on: false, texto: `Abre ${k === 0 ? 'hoje' : k === 1 ? 'amanhã' : DIAS[d.ds]} às ${hora(p[0])}` };
    }
    return { on: false, texto: 'Fechado' };
  }

  const qtd = () => Object.values(pedido).reduce((a, b) => a + b, 0);
  const total = () => Object.entries(pedido).reduce((s, [id, q]) => s + (acha(id)?.preco || 0) * q, 0);
  const semPreco = () => Object.keys(pedido).some(id => !acha(id)?.preco);
  function muda(id, d) {
    const it = acha(id);
    if (!it || (!it.disponivel && d > 0)) return;
    const q = Math.max(0, Math.min(20, (pedido[id] || 0) + d));
    q ? pedido[id] = q : delete pedido[id];
    ls.gravar('pedido', pedido);
  }

  function manda(texto) {
    if (M.contato.whatsapp) return open('https://wa.me/' + M.contato.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    $('#msg-texto').textContent = texto;
    $('#msg-nota').textContent = 'Quando a casa informar o número, este texto já abre direto no WhatsApp dela.';
    $('[data-acao=copiar]', dlg).textContent = 'Copiar';
    dlg.showModal();
  }
  async function copiar(bt) {
    try { await navigator.clipboard.writeText($('#msg-texto').textContent); }
    catch { const r = document.createRange(); r.selectNodeContents($('#msg-texto')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand('copy'); } catch {} }
    bt.textContent = 'Copiado';
  }

  const IC = {
    inicio: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>', cardapio: '<path d="M3 8h18M3 16h18M8 5v6h3V5zM13 5v6h3V5zM8 13v6h3v-6zM13 13v6h3v-6z"/>',
    reservar: '<path d="M4 6h16v14H4zM8 3v5M16 3v5M4 11h16"/>', visitar: '<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>'
  };
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
  const nome = '<span class="nome">varanda <i>grill</i></span>';
  const ex = it => original[it.id]?.exemplo ? ' <i class="ex">exemplo</i>' : '';
  const passo = (it, q) => !R.pedido ? '' : it.disponivel
    ? `<span class="passo" role="group" aria-label="Quantidade de ${esc(it.nome)}"><button type="button" data-acao="menos" data-id="${esc(it.id)}" aria-label="Tirar ${esc(it.nome)}"${q ? '' : ' tabindex="-1"'}>−</button><output>${q || ''}</output><button type="button" data-acao="mais" data-id="${esc(it.id)}" aria-label="Pôr ${esc(it.nome)}">+</button></span>`
    : '<span class="acabou">Acabou hoje</span>';
  const pe = () => `<footer class="pe">${window.REFERENCIAS ? `<button type="button" class="bt-vetor" data-acao="refs" aria-haspopup="dialog">${REFERENCIAS.logo}<span>Referências</span></button>` : ''}<span class="credito">Fotos ilustrativas</span><span class="versao" aria-hidden="true">${VERSAO}</span></footer>`;

  function montaCasca() {
    topo.innerHTML = `<a class="marca" href="#/" aria-label="${esc(M.nome)}, início">${nome}</a><p class="status"></p>${R.reserva ? '<a class="bt cheio reservar" href="#/reservar">Reservar mesa</a>' : ''}`;
    nav.innerHTML = [['', 'Início', 'inicio'], ['cardapio', 'Cardápio', 'cardapio'], ['reservar', 'Reservar', 'reservar'], ['visitar', 'Visitar', 'visitar']].filter(x => x[0] !== 'reservar' || R.reserva).map(([r, n, i]) => `<a href="#/${r}" data-rota="${r}">${ic(i)}<span>${n}</span></a>`).join('');
    const X = window.REFERENCIAS;
    if (X) {
      document.body.insertAdjacentHTML('beforeend', `<dialog id="refs" aria-labelledby="refs-titulo"><h2 id="refs-titulo">Referências</h2><p>Sites que inspiraram este aqui e o que veio de cada um. Toque no nome para abrir o original.</p><ul>${X.lista.map(r => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nome)} <span aria-hidden="true">↗</span></a><div class="par"><figure><img src="${img(r.img)}" alt="${esc(r.nome)}, site original" loading="lazy"><figcaption>No original</figcaption></figure><figure><img src="${img(r.aqui)}" alt="A mesma ideia neste site" loading="lazy"><figcaption>Neste site</figcaption></figure></div><p><b>No original:</b> ${esc(r.original)}</p><p><b>Neste site:</b> ${esc(r.uso)}</p></li>`).join('')}</ul><div class="acoes"><button type="button" class="bt cheio" data-acao="fechar">Fechar</button></div></dialog>`);
    }
  }

  const cena = (quente) => `<div class="cena ${quente ? 'quente' : 'fria'}"${quente ? ' aria-hidden="true"' : ''}>
      <p class="chamada">${M.chamada.map(l => `<span>${esc(l)}</span>`).join('')}</p>
      <div class="espetos">${['carne', 'legumes', 'medalhao', 'linguica'].map(n => `<img src="${img((quente ? 'brasa-' : 'cru-') + n)}" alt="" draggable="false">`).join('')}</div>
    </div>`;
  function tInicio() {
    const s = status();
    return `<section class="t-inicio" aria-label="${esc(M.nome)}">
      <h1 class="so-leitor">${esc(M.nome)}: ${esc(M.chamada.join(' '))}</h1>
      <div class="corte" id="corte">${cena(false)}${cena(true)}
        <div class="linha" id="linha" role="slider" tabindex="0" aria-label="Arraste para assar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><span></span></div>
      </div>
      <div class="ini-pe">
        <p>${esc(M.frase)}</p>
        <div class="acoes">${R.pedido && qtd() ? `<a class="bt cheio" href="#/brasa">Na brasa: ${qtd()}</a>` : '<a class="bt cheio" href="#/cardapio">Ver cardápio</a>'}<a class="bt" href="#/visitar"><i class="pingo${s.on ? ' on' : ''}"></i>${esc(s.texto)}</a></div>
        ${pe()}
      </div>
    </section>`;
  }
  function ligaCorte() {
    const c = $('#corte'), l = $('#linha');
    let x = 50, dono = false, quadro;
    const por = v => { x = Math.max(0, Math.min(100, v)); c.style.setProperty('--x', x + '%'); l.setAttribute('aria-valuenow', Math.round(x)); };
    const doDedo = ev => { const r = c.getBoundingClientRect(); por((ev.clientX - r.left) / r.width * 100); };
    const para = () => { dono = true; cancelAnimationFrame(quadro); };
    c.addEventListener('pointerdown', ev => { para(); c.setPointerCapture(ev.pointerId); doDedo(ev); });
    c.addEventListener('pointermove', ev => { if (c.hasPointerCapture(ev.pointerId)) doDedo(ev); });
    l.addEventListener('keydown', ev => {
      const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, Home: -100, End: 100 }[ev.key];
      if (d) { ev.preventDefault(); para(); por(x + d); }
    });
    const alvo = innerWidth < 800 ? 56 : 52;
    if (calmo.matches) return por(alvo);
    por(0);
    const t0 = performance.now() + 350;
    const anda = t => {
      if (dono || !c.isConnected) return;
      const k = Math.max(0, Math.min(1, (t - t0) / 1500)), e = 1 - Math.pow(1 - k, 4);
      por(alvo * e);
      if (k < 1) quadro = requestAnimationFrame(anda);
    };
    quadro = requestAnimationFrame(anda);
  }

  function espeto(it) {
    const q = pedido[it.id] || 0, tira = original[it.id]?.tira;
    return `<li class="espeto${q ? ' na' : ''}${it.disponivel ? '' : ' fora'}" data-item="${esc(it.id)}">
      <div class="esp-cab"><h3>${esc(it.nome)}${ex(it)}</h3><p>${esc(it.desc)}</p><span class="preco">${preco(it.preco)}</span>${passo(it, q)}</div>
      ${it.foto ? `<div class="esp-foto"><img src="${esc(it.foto)}" alt="${esc(it.nome)}"></div>` : tira ? `<button type="button" class="tira" data-acao="vira" data-id="${esc(it.id)}" tabindex="-1" aria-hidden="true"><img class="cru" src="${img('cru-' + tira)}" alt=""><span class="fogo"><img src="${img('brasa-' + tira)}" alt=""></span></button>` : ''}
    </li>`;
  }
  function porcao(it) {
    const q = pedido[it.id] || 0, p = original[it.id]?.prato, f = it.foto || (p && img('prato-' + p));
    return `<li class="porcao${q ? ' na' : ''}${it.disponivel ? '' : ' fora'}" data-item="${esc(it.id)}">${f ? `<img src="${esc(f)}" alt="" class="${it.foto ? 'foto' : ''}">` : ''}<h3>${esc(it.nome)}${ex(it)}</h3><p>${esc(it.desc)}</p><span class="preco">${preco(it.preco)}</span>${passo(it, q)}</li>`;
  }
  function bebida(it) {
    const q = pedido[it.id] || 0;
    return `<li class="bebida${q ? ' na' : ''}${it.disponivel ? '' : ' fora'}" data-item="${esc(it.id)}"><h3>${esc(it.nome)}${ex(it)}</h3><p>${esc(it.desc)}</p><span class="preco">${preco(it.preco)}</span>${passo(it, q)}</li>`;
  }
  const PECA = { espetinhos: espeto, cozinha: porcao, bar: bebida };
  function tCardapio(id) {
    return `<section class="t-cardapio" data-cat="${id}">
      <h1 class="so-leitor">Cardápio</h1>
      ${M.categorias.map(c => {
        const on = c.id === id;
        return `<div class="painel p-${c.id}${on ? ' aberto' : ''}"><a class="aba" href="#/cardapio/${c.id}" data-acao="aba"${on ? ' aria-current="true"' : ''}><small>${esc(c.lugar)}</small><span>${esc(c.nome)}</span>${!on && c.capa ? `<img src="${img(c.capa)}" alt="">` : ''}</a>${on ? `<div class="dentro"><p class="nota">${esc(c.nota)}</p><ul>${daCat(c.id).map(PECA[c.id]).join('')}</ul>${pe()}</div>` : ''}</div>`;
      }).join('')}
    </section>`;
  }

  function tBrasa() {
    for (const id of Object.keys(pedido)) if (!acha(id)?.disponivel) delete pedido[id];
    const linhas = Object.entries(pedido).map(([id, q]) => [acha(id), q]);
    if (!linhas.length) return `<section class="t-brasa vazia"><div class="grelha"></div><div class="col"><h1>A brasa está livre</h1><p>Escolha os espetinhos no freezer e eles aparecem aqui, já na grelha.</p><p><a class="bt cheio" href="#/cardapio">Ir ao freezer</a></p></div></section>`;
    const tiras = linhas.flatMap(([it, q]) => original[it.id]?.tira ? Array(q).fill(original[it.id].tira) : []);
    const pratos = linhas.filter(([it]) => original[it.id]?.prato);
    const t = total();
    return `<section class="t-brasa">
      <div class="grelha" aria-hidden="true">${tiras.slice(0, 7).map((n, i) => `<img src="${img('brasa-' + n)}" alt="" style="--i:${i}">`).join('')}${tiras.length > 7 ? `<b>+${tiras.length - 7}</b>` : ''}${pratos.length ? `<div class="ao-lado">${pratos.slice(0, 4).map(([it]) => `<img src="${img('prato-' + original[it.id].prato)}" alt="">`).join('')}</div>` : ''}</div>
      <form class="col" data-form="pedido" novalidate>
        <h1>Na brasa</h1>
        <ul class="linhas">${linhas.map(([it, q]) => `<li><span>${esc(it.nome)}<small>${preco(it.preco)}</small></span>${passo(it, q)}</li>`).join('')}</ul>
        <p class="total"><span>${qtd()} ${qtd() === 1 ? 'item' : 'itens'}</span><b>${t ? preco(t) : ''}</b>${semPreco() ? '<small>O total aparece quando a casa puser os preços.</small>' : ''}</p>
        <div class="escolha" role="radiogroup" aria-label="Onde você está">${ONDE.map((o, i) => `<button type="button" role="radio" aria-checked="${i === ped.onde}" data-acao="onde" data-v="${i}">${o}</button>`).join('')}</div>
        <label class="campo"><span>${ped.onde ? 'Seu nome' : 'Número da mesa ou seu nome'}</span><input id="p-nome" data-campo="ped.nome" value="${esc(ped.nome)}" maxlength="60"></label>
        <label class="campo"><span>Ponto da carne ou recado (opcional)</span><input id="p-obs" data-campo="ped.obs" value="${esc(ped.obs)}" maxlength="140"></label>
        <p class="erro" role="alert"></p>
        <div class="acoes"><button class="bt cheio">Mandar o pedido</button><a class="bt" href="#/cardapio">Pôr mais</a></div>
      </form>
    </section>`;
  }

  function tReservar() {
    const t = agora(), dias = [...Array(21)].map((_, k) => dia(t.iso, k));
    const vagas = d => d.turnos.flatMap(([a, b]) => { const o = []; for (let m = a; m <= b - 90; m += 30) if (d.iso !== t.iso || m > t.min + 30) o.push(m); return o; });
    let d = dias.find(x => x.iso === res.dia && vagas(x).length) || dias.find(x => vagas(x).length);
    res.dia = d?.iso || '';
    const v = d ? vagas(d) : [];
    if (!v.includes(res.hora)) res.hora = null;
    const vazios = dias[0].ds;
    return `<section class="t-reservar">
      <div class="col">
        <h1>Reservar mesa</h1>
        <div class="calendario" role="group" aria-label="Escolha o dia">${DIAS.map(x => `<span class="sem" aria-hidden="true">${x.slice(0, 3)}</span>`).join('')}${'<i></i>'.repeat(vazios)}${dias.map(x => {
          const ok = vagas(x).length;
          return `<button type="button" data-acao="dia" data-v="${x.iso}" aria-pressed="${x.iso === res.dia}"${ok ? '' : ` class="nao${x.turnos.length ? '' : ' fecha'}" aria-disabled="true"`} aria-label="${DIAS[x.ds]}, ${x.n} de ${MESES[x.mes]}${ok ? '' : x.turnos.length ? ', sem horário' : ', fechado: ' + esc(x.motivo)}"><b>${x.n}</b><small>${ok ? MESES[x.mes] : x.turnos.length ? 'hoje' : 'fechado'}</small></button>`;
        }).join('')}</div>
        <p class="motivo" id="motivo" aria-live="polite">${esc(res.erro) || 'Dia cinza é dia sem brasa. Toque nele para saber por quê.'}</p>
      </div>
      <form class="col" data-form="reserva" novalidate>
        <h2>${d ? `${DIAS[d.ds]}, ${d.n} de ${MESES[d.mes]}` : 'Sem dia livre'}</h2>
        <div class="horas" role="radiogroup" aria-label="Hora">${v.map(m => `<button type="button" role="radio" aria-checked="${m === res.hora}" data-acao="hora" data-v="${m}">${hora(m)}</button>`).join('')}</div>
        <div class="pessoas"><span>Pessoas</span><span class="passo tem"><button type="button" data-acao="gente" data-v="-1" aria-label="Menos uma pessoa">−</button><output>${res.pessoas}</output><button type="button" data-acao="gente" data-v="1" aria-label="Mais uma pessoa">+</button></span></div>
        <label class="campo"><span>Seu nome</span><input id="r-nome" data-campo="res.nome" value="${esc(res.nome)}" maxlength="60" autocomplete="name"></label>
        <p class="erro" role="alert"></p>
        <div class="acoes"><button class="bt cheio">Pedir a reserva</button></div>
      </form>
      ${pe()}
    </section>`;
  }

  function tVisitar() {
    const s = status(), t = agora(), e = M.endereco, ct = M.contato;
    const mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${M.nome}, ${e.rua}, ${e.cidade}`);
    const prox = [...Array(7)].map((_, k) => dia(t.iso, k));
    return `<section class="t-visitar">
      <h1 class="so-leitor">Visitar</h1>
      <div class="bloco onde"><small>Onde</small><p class="grande">${esc(e.rua)}</p><p>${esc(e.bairro)}, ${esc(e.cidade)}</p><div class="acoes"><a class="bt cheio" href="${esc(mapa)}" target="_blank" rel="noopener">Abrir no mapa</a></div></div>
      <div class="bloco quando"><small>Quando</small><p class="grande">${esc(s.texto)}</p><table><tbody>${prox.map((d, k) => `<tr class="${k ? '' : 'hoje'}${d.turnos.length ? '' : ' nao'}"><th scope="row">${k === 0 ? 'hoje' : DIAS[d.ds]}, ${d.n}/${d.mes + 1}</th><td>${d.turnos.length ? d.turnos.map(([a, b]) => `${hora(a)} às ${hora(b)}`).join(' e ') : 'fechado' + (M.excecoes[d.iso]?.motivo ? ', ' + esc(d.motivo) : '')}</td></tr>`).join('')}</tbody></table></div>
      <div class="bloco como"><small>Como funciona</small><ol><li>Escolha o espetinho direto no freezer.</li><li>Ele vai para a brasa na hora.</li><li>Em poucos minutos está na sua mesa.</li></ol></div>
      <div class="bloco fale"><small>Fale com a casa</small><p class="grande"><a href="tel:+55${ct.telefone.replace(/\D/g, '')}">${esc(ct.telefone)}</a></p><p><a href="https://www.instagram.com/${esc(ct.instagram)}/" target="_blank" rel="noopener">@${esc(ct.instagram)}</a></p></div>
      ${pe()}
    </section>`;
  }

  const partes = () => (location.hash || '#/').replace(/^#\/?/, '').split('/');
  function resolve() {
    const [r, a] = partes();
    if (r === 'cardapio') { const c = cat(a) || M.categorias[0]; return { r, html: tCardapio(c.id), t: c.nome, clima: c.id === 'espetinhos' ? 'frio' : 'quente' }; }
    if (r === 'brasa' && R.pedido) return { r, html: tBrasa(), t: 'Na brasa', clima: 'quente' };
    if (r === 'reservar' && R.reserva) return { r, html: tReservar(), t: 'Reservar mesa', clima: 'frio' };
    if (r === 'visitar') return { r, html: tVisitar(), t: 'Visitar', clima: 'frio' };
    return { r: '', html: tInicio(), t: '', clima: 'frio', depois: ligaCorte };
  }
  function pintaFaixa(r) {
    const n = R.pedido ? qtd() : 0, on = n > 0 && r && r !== 'brasa' && r !== 'reservar';
    faixa.hidden = !on;
    document.body.classList.toggle('com-faixa', on);
    if (on) faixa.innerHTML = `<span>Na brasa</span><b>${n}</b>`;
  }
  function pinta(v, y) {
    tela.innerHTML = v.html;
    document.body.dataset.rota = v.r || 'inicio';
    document.body.dataset.clima = v.clima;
    const s = status();
    $('.status', topo).innerHTML = `<i class="pingo${s.on ? ' on' : ''}"></i>${esc(s.texto)}`;
    for (const a of $$('[data-rota]', nav)) (a.dataset.rota === (v.r === 'brasa' ? 'cardapio' : v.r)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    const av = $('#aviso'), on = E.aviso.ativo && E.aviso.texto;
    av.hidden = !on; av.textContent = on ? E.aviso.texto : '';
    pintaFaixa(v.r);
    document.title = (v.t ? v.t + ' · ' : '') + M.nome + ' · Proposta de site';
    v.depois?.();
    if (y != null) scrollTo(0, y);
  }
  function rotear() {
    const novo = location.hash || '#/', primeira = hashAtual === null, y = avanco ? 0 : rolagem[novo] || 0;
    avanco = false; hashAtual = novo;
    const v = resolve(), troca = () => { pinta(v, y); if (!primeira) tela.focus({ preventScroll: true }); };
    if (primeira || calmo.matches || !document.startViewTransition) return troca();
    document.startViewTransition(troca);
  }
  function refaz() {
    const id = document.activeElement?.id, y = scrollY;
    pinta(resolve(), y);
    if (id) document.getElementById(id)?.focus({ preventScroll: true });
  }
  function atualizaItem(id) {
    const li = tela.querySelector(`[data-item="${CSS.escape(id)}"]`), q = pedido[id] || 0;
    if (!li) return refaz();
    li.classList.toggle('na', q > 0);
    $('output', li).textContent = q || '';
    $('[data-acao=menos]', li).tabIndex = q ? 0 : -1;
    pintaFaixa('cardapio');
  }

  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[href^="#/"]'), b = ev.target.closest('[data-acao]');
    if (a) avanco = true;
    if (!b) return;
    const { acao, id, v } = b.dataset;
    if (acao === 'mais' || acao === 'menos' || acao === 'vira') {
      muda(id, acao === 'menos' ? -1 : acao === 'vira' && pedido[id] ? 0 : 1);
      if (partes()[0] === 'cardapio') atualizaItem(id);
      else { refaz(); tela.querySelector(`[data-acao="${pedido[id] ? acao : 'mais'}"]`)?.focus({ preventScroll: true }); }
    }
    else if (acao === 'aba') { ev.preventDefault(); history.replaceState(null, '', b.getAttribute('href')); rotear(); }
    else if (acao === 'onde') { ped.onde = +v; refaz(); }
    else if (acao === 'dia') {
      if (b.classList.contains('nao')) { const d = dia(v); $('#motivo').textContent = `${DIAS[d.ds]}, ${d.n} de ${MESES[d.mes]}: ${d.turnos.length ? 'já passou da hora de reservar' : 'fechado, ' + d.motivo}.`; return; }
      res.dia = v; res.hora = null; refaz(); tela.querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true });
    }
    else if (acao === 'hora') { res.hora = +v; refaz(); tela.querySelector(`[data-acao=hora][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else if (acao === 'gente') { res.pessoas = Math.max(1, Math.min(30, res.pessoas + +v)); refaz(); tela.querySelector(`[data-acao=gente][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else if (acao === 'copiar') copiar(b);
    else if (acao === 'fechar') b.closest('dialog').close();
    else if (acao === 'refs') $('#refs').showModal();
    else if (acao === 'sobre') $('#sobre').showModal();
  });
  for (const d of ['#msg', '#sobre']) $(d).addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });
  tela.addEventListener('input', ev => { const c = ev.target.dataset.campo; if (c) { const [o, k] = c.split('.'); (o === 'res' ? res : ped)[k] = ev.target.value; } });
  tela.addEventListener('submit', ev => {
    ev.preventDefault();
    const erro = $('.erro', ev.target);
    if (ev.target.dataset.form === 'reserva') {
      erro.textContent = res.hora == null ? 'Escolha a hora.' : !res.nome.trim() ? 'Diga seu nome para a casa guardar a mesa.' : '';
      if (erro.textContent) return;
      const d = dia(res.dia);
      return manda(`Olá! Quero reservar uma mesa no ${M.nome}.\n\nDia: ${DIAS[d.ds]}, ${dois(d.n)}/${dois(d.mes + 1)}\nHora: ${hora(res.hora)}\nPessoas: ${res.pessoas}\nNome: ${res.nome.trim()}\n\nPode confirmar?`);
    }
    erro.textContent = ped.nome.trim() ? '' : ped.onde ? 'Diga seu nome.' : 'Diga o número da mesa ou seu nome.';
    if (erro.textContent) return;
    const t = total();
    manda(`Olá! ${ONDE[ped.onde]} e quero pôr na brasa:\n\n${Object.entries(pedido).map(([id, q]) => `${q}x ${acha(id).nome}`).join('\n')}${t && !semPreco() ? `\n\nTotal: ${preco(t)}` : ''}\n\n${ped.onde ? 'Nome' : 'Mesa ou nome'}: ${ped.nome.trim()}${ped.obs.trim() ? '\nRecado: ' + ped.obs.trim() : ''}`);
  });
  addEventListener('hashchange', rotear);
  addEventListener('scroll', () => { if (hashAtual) rolagem[hashAtual] = scrollY; }, { passive: true });

  C.aplicarMarca();
  montaCasca();
  C.carregar(e => { const antes = E; E = e; antes ? refaz() : rotear(); });
  setInterval(() => { const s = status(); $('.status', topo).innerHTML = `<i class="pingo${s.on ? ' on' : ''}"></i>${esc(s.texto)}`; }, 60000);
})();
