/* Insônia — o jogo que você ganha quando para de jogar.
   Cada parte vem de uma técnica estudada pela ciência do sono:
   0. guardar   — (cabeça a mil) escrever o que ficou para amanhã;
   0. apagar    — (cabeça a mil) jogo de memória que, passado o começo, vai ficando mais curto e mais lento;
   1. respirar  — respiração lenta guiada pelo mar (de 11 para 6 por minuto, soltando o ar por mais tempo);
   2. corpo     — soltar o corpo parte por parte;
   3. imagens   — "embaralhamento cognitivo" feito pela própria pessoa, de olhos fechados.
   Cada parte é um jogo que a pessoa escolhe sozinho; o "caminho completo" junta tudo em sequência.
   Não há pontos, erro, pressa, relógio nem voz. Parar de tocar é o sinal de que deu certo:
   o mar vai baixando sozinho e a tela é solta para o aparelho apagar. */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const Q = new URLSearchParams(location.search);
  // ?vel=30 acelera o tempo do jogo (só para testar).
  const VEL = Math.max(1, Math.min(120, +Q.get('vel') || 1));

  // ---------- cores da cena: só vermelho e um pouco de verde, nenhum azul ----------
  const COR = {
    estrela: '#5e3300', lua: '#7a4400', luaDedo: '#a65c00',
    predio: '#0d0600', predioAceso: '#2b1400',
    janela: '#8f4a00', janelaAcesa: '#c46a00', janelaApagada: '#140900',
    // quando um prédio pisca no jogo de memória: luz quente e forte, com um halo em volta
    predioPisca: '#4a2400', janelaPisca: '#ffa31a', halo: '#3a1a00', erro: '#5c2a00',
    guia: '#ffa31a', guiaLonge: '#7a3d00',
    gato: '#1c0e00', areia: '#060300', mar: '#0e0600', espuma: '#452000', marola: '#261200', reflexo: '#1f0f00',
  };

  // ---------- preferências ----------
  const CHAVE = 'insonia:v1';
  const JOGOS = ['apagar', 'respirar', 'corpo', 'imagens', 'completo'];
  const cfg = { som: true, jogo: '' };
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    if (typeof g.som === 'boolean') cfg.som = g.som;
    if (JOGOS.includes(g.jogo)) cfg.jogo = g.jogo;
  } catch { /* sem armazenamento */ }
  const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ som: cfg.som, jogo: cfg.jogo })); } catch { /* idem */ } };

  // ---------- lista para amanhã: fica só neste aparelho ----------
  const CHAVE_LISTA = 'insonia:lista';
  const MAX_ITENS = 30;
  let lista = [];
  try { const g = JSON.parse(localStorage.getItem(CHAVE_LISTA) || '[]'); if (Array.isArray(g)) lista = g.filter((s) => typeof s === 'string' && s.trim()).slice(0, MAX_ITENS); } catch { /* idem */ }
  const salvaLista = () => { try { localStorage.setItem(CHAVE_LISTA, JSON.stringify(lista)); } catch { /* idem */ } };

  // ---------- durações (segundos de jogo) ----------
  const RITMO_INI = 11;         // respirações por minuto no começo
  const RITMO_FIM = 6;          // e no fim
  const DESCIDA = 210;          // tempo para ir de um ao outro
  const INSPIRA = 0.4;          // 40% do ciclo inspirando, 60% soltando
  const N_JANELAS = 30;         // cabeça quieta: uma luz se apaga a cada respiração
  const N_JANELAS_MIL = 42;     // cabeça a mil: as luzes se apagam no jogo de memória
  const RODADAS = [3, 4, 5, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1]; // prédios por rodada: sobe um pouco, depois só desce
  const RESP_MIL = 24;          // respirações da primeira parte quando a cidade já chegou apagada
  const MAX_TRECHOS = 6;        // alvos do jogo de memória (menos em tela estreita: cada um com 72 px ou mais)
  const SEM_JOGAR = 55;         // sem tocar por esse tempo no jogo de memória: a cidade termina de se apagar sozinha
  const PARTES = ['os pés', 'as pernas', 'o quadril', 'a barriga', 'as mãos e os braços', 'os ombros', 'o rosto e a mandíbula', 'os olhos e a testa'];
  const RESP_POR_PARTE = 2;
  const MAR_ACALMA = 480;       // de olhos fechados, o vaivém do mar vai ficando raso em 8 min
  const MAR_FICA = 600;         // o mar segue inteiro por 10 min depois do último toque
  const SOME_MAR = 600;         // e leva outros 10 min para sumir
  const TETO = 2400;            // depois de 40 min o mar começa a sumir de qualquer jeito

  // ---------- imagens: coisas concretas, neutras, fáceis de ver e sem ligação entre si ----------
  const IMAGENS = ('a maçã|a escada|a bicicleta|a janela|a colher|a nuvem|o sapato|a árvore|o livro|a ponte|a chave|o barco|a cadeira|o girassol|a montanha|a caneca|o guarda-chuva|o tapete|o lápis|o violão|o farol|o balão|a cesta|a pedra|o rio|a folha|o banco de praça|a vela|o pão|a laranja|o peixe|o pássaro|a borboleta|a tartaruga|o cavalo|a ovelha|a vaca|o coelho|o pato|o gato|o elefante|a girafa|a baleia|o golfinho|a coruja|a joaninha|o caracol|a estrela|a lua|a chuva|a neve|a areia|a concha|a onda|a ilha|o lago|a cachoeira|a floresta|o jardim|a rosa|a margarida|o cacto|o bambu|o coqueiro|o pinheiro|a grama|o musgo|o cogumelo|o abacaxi|a banana|a uva|a melancia|o morango|o limão|a cenoura|o milho|o tomate|a abóbora|o bolo|o mel|o chapéu|o cachecol|a luva|a meia|o casaco|o botão|o novelo de lã|o cobertor|a almofada|a rede|a cortina|a lanterna|o espelho|o quadro|o vaso|a prateleira|a gaveta|a porta|o portão|o telhado|a chaminé|o tijolo|o muro|a cerca|o escorregador|o balanço|a gangorra|a pipa|a bola|o pião|o dominó|o quebra-cabeça|o trem|o vagão|o trilho|a estação|o trator|a carroça|a canoa|o remo|a âncora|o cais|o túnel|a estrada|a placa|o poste|a praça|o coreto|a fonte|a estátua|o sino|a torre|o castelo|o moinho|o celeiro|o ninho|a pena|o coral|a alga|a estrela-do-mar|o caranguejo|o polvo|o cavalo-marinho|o tambor|a flauta|o piano|a sanfona|o pandeiro|o apito|o toca-discos|o envelope|o selo|o carimbo|o caderno|a borracha|a régua|o giz|a lousa|a mochila|a mala|o baú|a caixa|o barbante|o laço|a fita|a panela|a chaleira|a jarra|o copo|o prato|a peneira|o fogão a lenha|a esponja|o sabão|o balde|a vassoura|o regador|a pá|o carrinho de mão|a mangueira|a toalha|o pente|a escova|a banheira|o pijama|o chinelo|a bota|o cinto|o anel|o colar|o cabide|a tábua|o pincel|a tela|o cavalete|a argila|o tear|o mapa|a bússola|o globo|a luneta|o binóculo|a barraca|o cantil|a trilha|a caverna|a colina|o vale|o campo|o pasto|a horta|o pomar|o vinhedo|a lavanda|o trigo|o espantalho|o balão de ar quente|o planador|o arco-íris|a neblina|o orvalho|o iglu|o trenó|o pinguim|a foca|a raposa|o esquilo|o castor|a lhama|o camelo|o canguru|o coala|o panda|o tucano|a arara|o beija-flor|o pavão|o cisne|a garça|o flamingo|o pelicano|a gaivota|o veleiro|a jangada|o guarda-sol|a cadeira de balanço|o banquinho|a varanda|o quintal|a calçada|o degrau|o corrimão|a claraboia|o sótão|a estante|o abajur|a moldura|o tapete de retalhos|a colcha|o bule|a xícara|o pires|a bandeja|o cesto de vime|o pote de barro|a moringa|o pilão|o lampião|o cata-vento de papel|a rolha|o funil|a balança|o ábaco|o metrônomo|a ampulheta|o caleidoscópio|o cubo|a esfera|o cone|o carretel|o dedal|a renda|o bordado|a pinha|a bolota|a semente|o broto|a raiz|o tronco|o galho|a casca|a clareira|a duna|o oásis|o penhasco|a enseada|o recife|o mangue|a lagoa|o brejo|o riacho|a nascente|a ponte de corda|o mirante|a porteira|o curral|o paiol|a roda-d\'água|a oliveira|o ovo|a orquídea|o doce de leite|a dália|o dado').split('|');
  // As mesmas coisas, sem o artigo, separadas pela letra inicial: são os exemplos de cada letra.
  const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const POR_LETRA = {};
  for (const im of IMAGENS) {
    const nome = im.replace(/^[ao] /, '');
    const l = semAcento(nome[0]).toUpperCase();
    (POR_LETRA[l] = POR_LETRA[l] || []).push(nome);
  }
  // Palavras-semente: curtas, calmas e só com letras que rendem muitas coisas.
  const SEMENTES = ['PEDRA', 'CAMPO', 'BARCO', 'PONTE', 'MANTA', 'PRATO', 'TREVO', 'GRAMA', 'PASTO', 'CESTA', 'VENTO', 'NORTE', 'PORTA', 'BALDE', 'FAROL', 'SERRA', 'LAGOA', 'REMO', 'VELA', 'NEVE']
    .filter((s) => [...s].every((l) => (POR_LETRA[l] || []).length >= 3));

  // Lugares calmos para montar de olhos fechados, e perguntas para quem travar.
  const LUGARES = ['uma praia vazia, de manhã cedo', 'uma cabana, com chuva no telhado', 'um trem noturno cruzando o campo', 'um jardim depois da chuva', 'uma varanda com rede, no fim da tarde', 'uma casa de fazenda, ao amanhecer', 'um barco parado num lago', 'uma biblioteca antiga e silenciosa', 'uma trilha de mata, com um riacho ao lado', 'uma casa de praia, com vento na cortina'];
  const PERGUNTAS = ['O que tem no chão?', 'De onde vem a luz?', 'Que som está mais longe?', 'O que tem atrás de você?', 'Como está o ar?', 'O que dá para tocar daí?', 'Que cor aparece mais?', 'O que se mexe devagar?', 'Que cheiro tem?', 'O que fica lá no fundo?', 'Onde você se encosta?', 'O que tem acima de você?'];

  // ---------- estado ----------
  let estado = 'inicio';        // inicio | preparo | ciencia | guardar | apagar | respirar | corpo | imagens | fim
  let modo = 'calma';           // calma | mil
  let T = 0;                    // tempo de jogo, em segundos
  let t0 = 0;                   // T em que a parte atual começou
  let antes = 0;
  // respiração
  const R = { ini: 0, per: 60 / RITMO_INI, n: 0, base: 0, nivel: 0, inspira: true, f: 0 };
  let dedo = false, tocou = false, somaIn = 0, somaEx = 0, respN = 0;
  // respirar com o mar: o dedo (ou o mouse, ou as setas) acompanha a luz que sobe e desce
  let altDedo = -1, perto = 0, setaCima = false, setaBaixo = false, somaJunto = 0;
  const dedos = new Set();
  let preto = false;
  let estrelas = 0, estrelasSomem = 0;
  // jogo de memória
  const M = { rod: 0, seq: [], i: 0, pos: 0, fase: 'pausa', t: 0, dicaEm: 0, erros: 0, ultimoToque: 0, sozinho: false, brilho: [], pisca: [], forca: [], erro: [] };
  // corpo
  let parte = -1, respNaParte = 0, falouParte = false;
  // imagens
  const I = { tipo: 'palavra', semente: '', lugar: '', etapa: 0, prox: 0, exemplos: [], curto: false, livre: false };
  let fila = [], ultimoToque = 0, deriva = -1, ganhoMar = 1;
  let guardarNaSessao = false;
  // O que vem depois de cada parte: só o caminho completo tem sequência; um jogo escolhido sozinho termina no escuro.
  let plano = [];
  const segue = () => { const i = plano.indexOf(estado); vai(i >= 0 && i < plano.length - 1 ? plano[i + 1] : 'fim'); };
  const temProxima = () => { const i = plano.indexOf(estado); return i >= 0 && i < plano.length - 1; };

  // ---------- telas ----------
  const el = {
    cena: $('#cena'), inicio: $('#inicio'), preparo: $('#preparo'), ciencia: $('#ciencia'), guardar: $('#guardar'), sessao: $('#sessao'),
    sons: $('#sons'), noticias: $('#noticias'), opiniao: $('#opiniao'), cenarios: $('#cenarios'), cabeca: $('#cabeca'), maisImagens: $('#mais-imagens'),
    rotulo: $('#rotulo'), fala: $('#fala'), palavra: $('#palavra'), exemplo: $('#exemplo'), acordou: $('#acordou'), escolha: $('#escolha'),
    som: $('#op-som'), pular: $('#pular'), abreLista: $('#abre-lista'), item: $('#item'), itens: $('#itens'),
    guardei: $('#guardei'), voltaGuardar: $('#volta-guardar'), limpa: $('#limpa-lista'),
  };
  const mostra = (nome) => {
    for (const k of ['inicio', 'preparo', 'ciencia', 'guardar', 'sessao', 'sons', 'noticias', 'opiniao', 'cenarios']) el[k].hidden = k !== nome;
  };
  // O prazo de cada texto corre no tempo do jogo (T), que para quando a tela some: quem sai e volta ainda o encontra.
  const texto = (alvo, s, dura = 0) => {
    clearTimeout(alvo._t);
    if (s && s === alvo.textContent && alvo.classList.contains('vis')) { alvo._ate = dura ? T + dura : 0; return; }
    alvo.classList.remove('vis');
    alvo._ate = 0;
    if (!s) return;
    alvo._t = setTimeout(() => {
      alvo.textContent = s;
      alvo.classList.add('vis');
      alvo._ate = dura ? T + dura : 0;
    }, alvo.textContent && alvo.textContent !== s ? 700 / Math.min(VEL, 8) : 0); // 700 ms = o tempo de o texto anterior sumir
  };
  const rot = (s) => {
    if (!s) { el.rotulo.classList.remove('vis'); return; }
    if (el.rotulo.textContent !== s || !el.rotulo.classList.contains('vis')) { el.rotulo.textContent = s; el.rotulo.classList.add('vis'); }
  };

  // ---------- som: o mar é ruído marrom que sobe e desce com a respiração ----------
  let AC = null, gMar = null, gMestre = null, filtro = null, ultMar = 0;
  const ligaSom = () => {
    if (!cfg.som) return;
    if (AC) { AC.resume?.(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    // No iPhone, faz o som tocar mesmo com a chave lateral no silencioso.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* sem suporte */ }
    try {
      AC = new Ctx();
      const n = Math.floor(AC.sampleRate * 9);
      const buf = AC.createBuffer(1, n, AC.sampleRate);
      const d = buf.getChannelData(0);
      let ult = 0;
      for (let i = 0; i < n; i++) { ult = (ult + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = ult * 3.5; }
      // Emenda o fim no começo para a repetição não estalar.
      const emenda = Math.floor(AC.sampleRate * 0.5);
      for (let i = 0; i < emenda; i++) { const k = i / emenda; d[n - emenda + i] = d[n - emenda + i] * (1 - k) + d[i] * k; }
      const fonte = AC.createBufferSource();
      fonte.buffer = buf;
      fonte.loop = true;
      fonte.loopStart = 0.5; // o fim foi emendado no trecho que termina aqui
      fonte.loopEnd = buf.duration;
      filtro = AC.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 400;
      gMar = AC.createGain();
      gMar.gain.value = 0.2;
      gMestre = AC.createGain();
      gMestre.gain.value = 0;
      fonte.connect(filtro).connect(gMar).connect(gMestre).connect(AC.destination);
      fonte.start();
    } catch { AC = null; gMar = gMestre = filtro = null; /* sem som: o jogo segue mudo */ }
  };
  const volumeMar = (v, seg) => {
    if (!AC) return;
    const agora = AC.currentTime;
    gMestre.gain.cancelScheduledValues(agora);
    // Com o contexto parado o ganho fica congelado no valor antigo: aí a subida parte do zero.
    gMestre.gain.setValueAtTime(AC.state === 'running' ? gMestre.gain.value : 0, agora);
    gMestre.gain.linearRampToValueAtTime(cfg.som ? v : 0, agora + Math.max(0.05, seg / VEL));
  };
  // Notas: suaves, de ataque lento e cauda longa (abaixo de uns 250 Hz o alto-falante do celular não toca). Uma por prédio no jogo de memória; uma só, mais baixa, no corpo.
  const NOTAS = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  let notasVivas = 0;
  const nota = (i, vol = 1) => {
    if (!AC || !cfg.som || AC.state !== 'running' || notasVivas >= 6) return;
    const agora = AC.currentTime;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine';
    o.frequency.value = NOTAS[((i % NOTAS.length) + NOTAS.length) % NOTAS.length];
    g.gain.setValueAtTime(0.0001, agora);
    g.gain.linearRampToValueAtTime(0.16 * vol, agora + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0005, agora + 1.8);
    o.connect(g).connect(gMestre);
    o.start(agora);
    o.stop(agora + 1.9);
    notasVivas++;
    o.onended = () => { notasVivas--; g.disconnect(); };
  };

  // ---------- tela acesa enquanto o jogo roda; solta no fim para o aparelho apagar ----------
  let trava = null;
  const emSessao = () => estado === 'apagar' || estado === 'respirar' || estado === 'corpo' || estado === 'imagens';
  const prende = async () => {
    try {
      if (trava || !navigator.wakeLock) return;
      const w = await navigator.wakeLock.request('screen');
      if (!emSessao() || trava) { w.release(); return; } // saiu antes de a trava chegar
      trava = w;
      w.addEventListener('release', () => { if (trava === w) trava = null; });
    } catch { /* sem suporte */ }
  };
  const solta = () => { try { trava?.release(); } catch { /* idem */ } trava = null; };
  let saiuEm = 0;
  const dormeSom = (ms = 2500) => setTimeout(() => { if (!emSessao() && AC && AC.state === 'running') AC.suspend?.(); }, ms);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (!emSessao()) return;
      // Voltou muito depois (a tela bloqueou, atendeu o telefone): fica em silêncio, sem susto.
      if (estado === 'imagens' && saiuEm && Date.now() - saiuEm > 90000) { vai('fim'); return; }
      prende();
      AC?.resume?.();
    } else {
      // Tela bloqueada ou outro app na frente: o jogo para onde está, em silêncio.
      saiuEm = Date.now();
      dedos.clear();
      dedo = false;
      if (AC && AC.state === 'running') AC.suspend?.();
    }
  });

  // ---------- a cena: cidade à beira-mar, à noite ----------
  const cx = el.cena.getContext('2d');
  let LW = 96, LH = 200, PX = 4, desloc = 0, horizonte = 0, mareAlta = 0, mareBaixa = 0;
  let predios = [], janelas = [], ceu = [], lua = { x: 0, y: 0 }, gato = null, nTrechos = 0;
  // Faixas do jogo de memória: a tela inteira, de ponta a ponta, dividida em colunas iguais, uma por trecho.
  const quadra = { x0: 0, w: 1, chave: '' };
  const sorteio = (semente) => { let s = semente >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const acesas = () => janelas.reduce((n, j) => n + (j.alvo > 0 ? 1 : 0), 0);
  // Margens do entalhe e das bordas arredondadas (celular deitado): a cidade fica dentro delas.
  const sonda = document.createElement('div');
  sonda.setAttribute('aria-hidden', 'true');
  sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)';
  document.body.append(sonda);
  const margens = () => { const s = getComputedStyle(sonda); return { l: parseFloat(s.paddingLeft) || 0, r: parseFloat(s.paddingRight) || 0 }; };
  const mede = () => {
    const w = innerWidth, h = innerHeight;
    // Cada ponto da cena vale um número inteiro de pixels do aparelho. Com 4 px de CSS num celular de
    // densidade 2,625 (comum no Android), cada ponto teria 10 ou 11 pixels de verdade, e as janelas e
    // as beiradas dos prédios saíam tortas.
    const dpr = devicePixelRatio || 1;
    PX = Math.max(1, Math.round(Math.max(2, Math.round(Math.min(w / 96, h / 150))) * dpr)) / dpr;
    LW = Math.ceil(w / PX) + 1; // um ponto a mais: o quadro pode deslizar até um ponto para centrar a cidade
    LH = Math.ceil(h / PX);
    el.cena.width = LW;
    el.cena.height = LH;
    el.cena.style.width = `${LW * PX}px`;
    el.cena.style.height = `${LH * PX}px`;
    // A cidade é refeita no tamanho novo; o que já estava apagado continua apagado.
    const chaveAntes = quadra.chave, alvos = janelas.map((j) => [j.alvo, j.a]);
    const jaApagadas = emSessao() || estado === 'fim' ? janelas.length - acesas() : 0;
    montaCena();
    const mesma = quadra.chave === chaveAntes && alvos.length === janelas.length;
    if (mesma) janelas.forEach((j, i) => { [j.alvo, j.a] = alvos[i]; }); // só mudou a altura (barra do navegador): nada muda de lugar
    else janelas.forEach((j, i) => { if (i < jaApagadas) { j.alvo = 0; j.a = 0; } });
    if (estado === 'apagar' && !mesma) { zeraBrilho(); if (!M.sozinho) { M.t = M.fase === 'pausa' ? Math.max(M.t, T + 2) : T + 2; M.fase = 'pausa'; rot(''); } }
    preto = false;
  };
  const montaCena = () => {
    const r = sorteio(11);
    horizonte = Math.round(LH * 0.64);
    mareAlta = Math.round(LH * 0.7);
    mareBaixa = Math.round(LH * 0.86);
    predios = [];
    const todas = [];
    // A cidade ocupa a largura visível (fora do entalhe), centrada, em quadras de mesma largura.
    // Cada quadra é um trecho do jogo de memória e tem no mínimo 72 px de CSS: o alvo do toque é a
    // coluna inteira da quadra, de cima a baixo, sem vão nem sobreposição com a vizinha.
    const m = margens();
    const x0 = Math.ceil(m.l / PX), util = Math.max(24, Math.floor((innerWidth - m.r) / PX) - x0);
    const n = Math.max(1, Math.min(MAX_TRECHOS, Math.floor((util * PX) / 72), Math.floor((util - 2) / 14)));
    const B = Math.floor((util - 2) / n);
    quadra.x0 = x0 + Math.floor((util - n * B) / 2);
    quadra.w = B;
    quadra.chave = `${LW}|${n}|${quadra.x0}|${B}|${modo}`;
    nTrechos = n;
    for (let g = 0; g < n; g++) {
      // Dentro da quadra: um ou dois prédios colados (1 ponto de vão); entre quadras, 3 pontos de vão.
      const A = B - 3;
      const k = Math.max(1, Math.floor((A + 1) / 13));
      const ws = Array(k).fill(10);
      let resto = A - (k - 1) - 10 * k;
      // Prédio sozinho na quadra (celular em pé): largura sorteada, para a fileira não ficar toda igual.
      if (k === 1) { ws[0] = Math.min(22, 10 + 2 * Math.floor(r() * (Math.floor((A - 10) / 2) + 1))); resto = 0; }
      for (let tent = 0; resto >= 2 && tent < 40; tent++) {
        const i = Math.floor(r() * k);
        if (ws[i] < 18 || (k === 1 && ws[i] < 22)) { ws[i] += 2; resto -= 2; }
      }
      const larg = ws.reduce((s, w) => s + w, 0) + k - 1;
      let x = quadra.x0 + g * B + Math.floor((B - larg) / 2);
      for (const w of ws) {
        // Larguras e alturas pares em relação à grade das janelas: as janelas ficam centradas no prédio.
        const h = 14 + Math.floor(r() * 5) * 5;
        const cols = Math.floor((w - 2) / 4), lins = (h - 4) / 5;
        const mx = (w - (cols * 4 - 2)) / 2;
        const p = { x, w, h, g, vagas: [] };
        for (let l = 0; l < lins; l++) for (let c = 0; c < cols; c++) {
          const v = { x: x + mx + c * 4, y: horizonte - h + 3 + l * 5 };
          p.vagas.push(v);
          todas.push({ ...v, k: r(), p: predios.length, g, a: 1, alvo: 1 });
        }
        predios.push(p);
        x += w + 1;
      }
    }
    // Centra a cidade na tela com precisão de um pixel do aparelho: a grade de pontos anda inteira e
    // o quadro desliza a fração que falta (sempre para a esquerda, e ele é um ponto mais largo que a tela).
    const ult = predios[predios.length - 1];
    const d = (m.l + innerWidth - m.r) / 2 - ((predios[0].x + ult.x + ult.w) / 2) * PX;
    const s = Math.ceil(d / PX - 1e-6), dpr = devicePixelRatio || 1;
    desloc = Math.round((d - s * PX) * dpr) / dpr;
    el.cena.style.left = `${desloc}px`;
    quadra.x0 += s;
    for (const p of predios) { p.x += s; for (const v of p.vagas) v.x += s; }
    for (const j of todas) j.x += s;
    // Só algumas ficam acesas; a ordem em que se apagam sozinhas é fixa.
    janelas = todas.sort((a, b) => a.k - b.k).slice(0, modo === 'mil' ? N_JANELAS_MIL : N_JANELAS);
    lua = { x: quadra.x0 + Math.round(n * B * 0.76), y: Math.round(LH * 0.06) };
    const alto = Math.max(...predios.map((p) => p.h));
    ceu = [];
    const rc = sorteio(5);
    for (let i = 0; i < 60; i++) {
      const s = { x: 2 + Math.floor(rc() * (LW - 4)), y: 4 + Math.floor(rc() * (horizonte - alto - 10)) };
      if (Math.abs(s.x - lua.x) < 9 && Math.abs(s.y - lua.y) < 9) continue;
      ceu.push(s);
    }
    // O gato da Vetor dorme no telhado do prédio mais alto.
    const pa = predios.find((p) => p.h === alto) || predios[0];
    gato = pa ? { x: pa.x + Math.max(1, Math.floor((pa.w - 8) / 2)), y: horizonte - pa.h - 4 } : null;
  };
  const GATO = ['.K...K..', '.KKKKK..', 'KKKKKKKK', 'KKKKKKKK'];
  const LUA = ['..XXX..', '.XXX...', 'XXX....', 'XXX....', 'XXX....', '.XXX...', '..XXX..'];
  const ret = (cor, x, y, w, h) => { cx.fillStyle = cor; cx.fillRect(x, y, w, h); };
  const mistura = (a, b, k) => {
    const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * Math.max(0, Math.min(1, k))));
    return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`; // em hex, para poder misturar de novo
  };
  const desenha = () => {
    ret('#000', 0, 0, LW, LH);
    if (estado === 'fim' || (estado === 'imagens' && T - t0 > 24)) return;
    const emJogo = emSessao();
    const nivel = emJogo ? R.nivel : 0.5 + 0.5 * Math.sin(performance.now() / 4200);
    // estrelas: no início já há algumas; as outras você acende respirando junto
    const nEstrelas = !emJogo ? 14 : Math.max(0, estrelas - estrelasSomem);
    for (let i = 0; i < Math.min(nEstrelas, ceu.length); i++) ret(COR.estrela, ceu[i].x, ceu[i].y, 1, 1);
    // lua
    const corLua = estado === 'respirar' && perto > 0.5 ? COR.luaDedo : COR.lua;
    LUA.forEach((l, j) => [...l].forEach((c, i) => { if (c === 'X') ret(corLua, lua.x + i, lua.y + j, 1, 1); }));
    // prédios e janelas
    const noJogo = estado === 'apagar';
    const bq = noJogo ? Array.from({ length: nTrechos }, (_, g) => brilhoDe(g)) : [];
    // Halo em volta da quadra que pisca, desenhado antes, para os prédios ficarem por cima.
    if (noJogo) for (const p of predios) {
      const b = bq[p.g];
      if (b <= 0) continue;
      ret(mistura('#000000', COR.halo, 0.55 * b), p.x - 3, horizonte - p.h - 3, p.w + 6, p.h + 3);
      ret(mistura('#000000', COR.halo, b), p.x - 1, horizonte - p.h - 1, p.w + 2, p.h + 1);
    }
    for (const p of predios) {
      const b = noJogo ? bq[p.g] : 0;
      ret(b > 0 ? mistura(COR.predio, COR.predioPisca, b) : COR.predio, p.x, horizonte - p.h, p.w, p.h);
      // Quando a quadra pisca, todas as janelas dela acendem forte: dá para ver qual foi mesmo
      // quando ela já tem poucas luzes.
      if (b > 0) for (const v of p.vagas) ret(mistura(COR.janelaApagada, COR.janelaPisca, b), v.x, v.y, 2, 3);
      // Toque fora: um contorno fraco que some em meio segundo.
      const e = noJogo ? 1 - (T - (M.erro[p.g] ?? -1e9)) / 0.5 : 0;
      if (e > 0 && b <= 0) {
        const c = mistura(COR.predio, COR.erro, e);
        ret(c, p.x, horizonte - p.h, p.w, 1); ret(c, p.x, horizonte - p.h, 1, p.h); ret(c, p.x + p.w - 1, horizonte - p.h, 1, p.h);
      }
    }
    for (const j of janelas) {
      const b = noJogo ? bq[j.g] : 0;
      ret(mistura(COR.janelaApagada, b > 0 ? mistura(COR.janela, COR.janelaPisca, b) : COR.janela, Math.max(j.a, b)), j.x, j.y, 2, 3);
    }
    if (gato) GATO.forEach((l, j) => [...l].forEach((c, i) => { if (c === 'K') ret(COR.gato, gato.x + i, gato.y + j, 1, 1); }));
    // areia e mar: a maré sobe quando você inspira e desce quando solta o ar
    ret(COR.areia, 0, horizonte, LW, LH - horizonte);
    const y = Math.round(mareBaixa - nivel * (mareBaixa - mareAlta));
    ret(COR.mar, 0, y, LW, LH - y);
    ret(COR.espuma, 0, y, LW, 1);
    for (let i = 0; i < LW; i += 6) ret(COR.marola, (i + Math.round(nivel * 4)) % LW, y + 2, 3, 1);
    for (let j = y + 4; j < LH; j += 3) ret(COR.reflexo, lua.x + 1 + ((j % 2) ? 1 : 0), j, 3, 1);
    // Respirar com o mar: a luz-guia sobe ao inspirar e desce ao soltar; o traço do dedo fica ao lado.
    if (estado === 'respirar') {
      const gx = Math.round(LW / 2), topo = guiaTopo(), base = guiaBase();
      for (let j = topo; j <= base; j += 4) ret(COR.marola, gx, j, 1, 1);
      const gy = Math.round(base - nivel * (base - topo));
      const cor = altDedo < 0 ? COR.guiaLonge : mistura(COR.guiaLonge, COR.guia, perto);
      ret(mistura('#000000', COR.halo, 0.6 + 0.4 * perto), gx - 4, gy - 2, 9, 5);
      ret(cor, gx - 3, gy - 1, 7, 3);
      if (altDedo >= 0) {
        const dy = Math.round(base - altDedo * (base - topo));
        const cd = mistura(COR.guiaLonge, COR.luaDedo, perto);
        ret(cd, gx - 9, dy, 4, 1); ret(cd, gx + 6, dy, 4, 1);
      }
    }
  };
  // Faixa da tela que o dedo percorre: do alto do céu até o mar.
  const guiaTopo = () => Math.round(LH * 0.16);
  const guiaBase = () => Math.round(LH * 0.88);
  const alturaDoDedo = (clientY) => {
    const yl = clientY / PX, topo = guiaTopo(), base = guiaBase();
    return Math.max(0, Math.min(1, (base - yl) / (base - topo)));
  };
  // toque registrado: um quadradinho que se abre e some, bem fraco
  const onda = (x, y) => {
    const o = document.createElement('i');
    o.className = 'onda';
    o.style.left = `${x}px`;
    o.style.top = `${y}px`;
    el.sessao.append(o);
    setTimeout(() => o.remove(), 1300);
  };

  // ---------- respiração ----------
  const suave = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));
  const ritmo = () => (estado === 'apagar' ? RITMO_INI : RITMO_INI - (RITMO_INI - RITMO_FIM) * Math.min(1, (T - R.base) / DESCIDA));
  const comecaRespiracao = () => { R.base = T; R.ini = T; R.n = 0; R.per = 60 / RITMO_INI; somaIn = somaEx = 0; somaJunto = 0; tocou = false; };
  const respira = (dt) => {
    let f = (T - R.ini) / R.per;
    while (f >= 1) {
      fimDaRespiracao();
      R.ini += R.per;
      R.n++;
      R.per = 60 / ritmo();
      somaIn = somaEx = 0; somaJunto = 0;
      tocou = dedo || altDedo >= 0;
      f = (T - R.ini) / R.per;
    }
    const era = R.inspira;
    R.f = f;
    R.inspira = f < INSPIRA;
    R.nivel = R.inspira ? suave(f / INSPIRA) : 1 - suave((f - INSPIRA) / (1 - INSPIRA));
    if (estado === 'respirar') {
      if (setaCima || setaBaixo) { altDedo = Math.max(0, Math.min(1, (altDedo < 0 ? R.nivel : altDedo) + (setaCima ? 1 : -1) * dt * 0.9)); tocou = true; }
      // Quão perto o dedo está da luz: retorno suave, sem placar.
      const alvo = altDedo < 0 ? 0 : 1 - Math.abs(altDedo - R.nivel) / 0.22;
      perto += (Math.max(0, Math.min(1, alvo)) - perto) * Math.min(1, dt * 4);
      if (altDedo >= 0 && Math.abs(altDedo - R.nivel) < 0.2) somaJunto += dt;
    } else if (R.inspira) { if (dedo) somaIn += dt; } else if (!dedo) somaEx += dt;
    if (era && !R.inspira) viraExpiracao();
    if (AC && gMar && AC.state === 'running' && performance.now() - ultMar > 90) {
      ultMar = performance.now();
      const agora = AC.currentTime;
      const raso = estado === 'imagens' ? Math.max(0.2, 1 - (T - t0) / MAR_ACALMA) : 1;
      const n = 0.5 + (R.nivel - 0.5) * raso;
      gMar.gain.setTargetAtTime(0.22 + 0.78 * n, agora, 0.2);
      filtro.frequency.setTargetAtTime(280 + 620 * n, agora, 0.2);
    }
  };
  const fimDaRespiracao = () => {
    if (estado === 'respirar') {
      const junto = tocou && somaJunto / R.per >= 0.6;
      if (junto) estrelas = Math.min(ceu.length, estrelas + 2);
      respN++;
      if (modo === 'mil') { if (respN >= RESP_MIL) segue(); return; }
      const j = janelas.find((w) => w.alvo > 0);
      if (j) j.alvo = 0;
      if (!acesas()) segue();
    } else if (estado === 'corpo') {
      respNaParte++;
      if (parte >= 0) estrelasSomem = Math.min(estrelas, Math.ceil(estrelas * (parte * RESP_POR_PARTE + respNaParte) / (PARTES.length * RESP_POR_PARTE)));
      if (respNaParte >= RESP_POR_PARTE) {
        parte++;
        respNaParte = 0;
        falouParte = false;
        if (parte >= PARTES.length) segue();
      }
    }
  };
  const viraExpiracao = () => {
    if (estado === 'corpo' && parte >= 0 && parte < PARTES.length && !falouParte) {
      falouParte = true;
      texto(el.fala, `Solte ${PARTES[parte]}.`, R.per * RESP_POR_PARTE - 3);
      nota(2, 0.8); // quem já fechou os olhos sabe pela nota que é hora de subir uma parte
    }
  };

  // ---------- jogo de memória: a cidade acende trechos numa ordem; você repete e apaga as janelas ----------
  // A coluna da quadra inteira conta, e as das pontas vão até a borda da tela: nada de alvo estreito nem de vão morto.
  const trechoEm = (xTela) => Math.max(0, Math.min(nTrechos - 1, Math.floor(((xTela - desloc) / PX - quadra.x0) / quadra.w)));
  const novaSeq = (n) => {
    const resto = Array.from({ length: nTrechos }, (_, i) => janelas.reduce((s, j) => s + (j.g === i && j.alvo > 0 ? 1 : 0), 0));
    const seq = [];
    for (let k = 0; k < n; k++) {
      let cand = resto.map((r, i) => (r > 0 && i !== seq[seq.length - 1] ? i : -1)).filter((i) => i >= 0);
      if (!cand.length) cand = resto.map((r, i) => (r > 0 ? i : -1)).filter((i) => i >= 0);
      if (!cand.length) break;
      let x = Math.random() * cand.reduce((s, i) => s + resto[i], 0), esc = cand[0];
      for (const i of cand) { x -= resto[i]; if (x <= 0) { esc = i; break; } }
      seq.push(esc);
      resto[esc]--;
    }
    return seq;
  };
  // Cada rodada é mais lenta que a anterior.
  const passoM = () => 1.0 + 0.9 * (1 - acesas() / Math.max(1, janelas.length));
  // Piscada: acende forte por 0,7 s, dá uma pausa curta, acende de novo por 0,7 s e some devagar.
  const ACESO = 0.7, VAO = 0.3, SOME = 0.5, PISCADA = 2 * ACESO + VAO + SOME;
  const envelope = (d) => {
    if (d < 0 || d > PISCADA) return 0;
    const sobe = (x) => Math.min(1, x / 0.12);
    if (d < ACESO) return sobe(d);
    if (d < ACESO + VAO) return 0.12;
    if (d < 2 * ACESO + VAO) return Math.max(0.12, sobe(d - ACESO - VAO));
    return 1 - (d - 2 * ACESO - VAO) / SOME;
  };
  const pisca = (g, forca = 1) => { M.pisca[g] = T; M.forca[g] = forca; };
  const brilhoDe = (g) => Math.max(M.brilho[g] || 0, (M.forca[g] || 0) * envelope(T - (M.pisca[g] ?? -1e9)));
  const zeraBrilho = () => { M.brilho = Array(nTrechos).fill(0); M.pisca = Array(nTrechos).fill(-1e9); M.forca = Array(nTrechos).fill(0); M.erro = Array(nTrechos).fill(-1e9); };
  const apagaJanela = (g) => { const j = janelas.find((w) => w.g === g && w.alvo > 0); if (j) j.alvo = 0; };
  const apagar = () => {
    if (M.sozinho) {
      if (T >= M.t) {
        const j = janelas.find((w) => w.alvo > 0);
        if (!j) { segue(); return; }
        j.alvo = 0; // sem nota e sem brilho: quem parou de jogar pode já estar cochilando
        M.t = T + 3;
      }
      return;
    }
    if (M.fase === 'pausa') {
      if (T < M.t) return;
      if (!acesas()) { segue(); return; }
      M.seq = novaSeq(Math.min(RODADAS[Math.min(M.rod, RODADAS.length - 1)], acesas()));
      M.i = 0;
      M.fase = 'mostra';
      M.t = T + 0.5;
      rot('olhe');
    } else if (M.fase === 'mostra') {
      if (T < M.t) return;
      if (M.i < M.seq.length) {
        const b = M.seq[M.i++];
        pisca(b);
        nota(b);
        M.t = T + PISCADA + 0.4 + 0.6 * (1 - acesas() / Math.max(1, janelas.length));
      } else {
        M.fase = 'vez';
        M.pos = 0;
        M.erros = 0;
        M.ultimoToque = T;
        M.dicaEm = T + 12;
        rot('sua vez');
      }
    } else if (M.fase === 'vez') {
      if (T - M.ultimoToque > SEM_JOGAR) {
        // Parou de jogar: ótimo. A cidade termina de se apagar sozinha, devagar.
        M.sozinho = true;
        M.t = T;
        rot('');
        texto(el.fala, '');
        return;
      }
      if (T >= M.dicaEm) { pisca(M.seq[M.pos], 0.7); M.dicaEm = T + 12; }
    }
  };
  const toqueApagar = (e) => {
    onda(e.clientX, e.clientY);
    if (M.sozinho) { M.sozinho = false; M.fase = 'pausa'; M.t = T + 2; return; }
    if (M.fase !== 'vez') return;
    M.ultimoToque = T;
    const certo = M.seq[M.pos];
    const tocado = trechoEm(e.clientX);
    if (tocado === certo) {
      apagaJanela(certo);
      M.brilho[certo] = 1;
      nota(certo);
      M.pos++;
      M.erros = 0;
      M.dicaEm = T + 12;
      if (M.pos >= M.seq.length) { M.rod++; M.fase = 'pausa'; M.t = T + 2.5 + passoM(); rot(''); }
    } else {
      // Não existe erro: o prédio tocado só ganha um contorno fraco, e no segundo toque fora o certo pisca de novo.
      M.erro[tocado] = T;
      if (++M.erros >= 2) { pisca(certo, 0.7); M.erros = 0; M.dicaEm = T + 12; }
    }
  };

  // ---------- partes ----------
  const embaralha = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let ultimoJogo = '';
  const vai = (novo) => {
    const veio = estado;
    estado = novo;
    if (JOGOS.includes(novo)) ultimoJogo = novo;
    t0 = T;
    el.acordou.hidden = true;
    el.escolha.hidden = true;
    el.sessao.classList.toggle('escuro', novo === 'imagens' || novo === 'fim');
    el.sessao.classList.toggle('fim', novo === 'fim');
    rot('');
    texto(el.palavra, '');
    texto(el.exemplo, '');
    if (novo === 'apagar') {
      estrelas = 0; estrelasSomem = 0;
      Object.assign(M, { rod: 0, seq: [], i: 0, pos: 0, fase: 'pausa', t: T + 17, erros: 0, sozinho: false });
      zeraBrilho();
      el.cena.classList.remove('some', 'fundo');
      el.pular.hidden = !temProxima();
      comecaRespiracao();
      texto(el.fala, 'A cidade vai acender alguns prédios, um de cada vez, piscando duas vezes. Depois, toque neles na mesma ordem para apagar as janelas. Não tem erro nem pressa.', 16);
      volumeMar(0.5, 8);
    } else if (novo === 'respirar') {
      estrelas = 0; estrelasSomem = 0; respN = 0; altDedo = -1; perto = 0;
      el.cena.classList.remove('some', 'fundo');
      el.pular.hidden = !temProxima();
      if (veio === 'apagar') {
        // O mar já vinha subindo e descendo: só começa a desacelerar daqui.
        for (const j of janelas) j.alvo = 0;
        R.base = T; somaIn = somaEx = 0; somaJunto = 0; tocou = false;
        texto(el.fala, 'A cidade apagou. Agora respire com o mar: acompanhe a luz com o dedo, subindo ao puxar o ar e descendo ao soltar. Leve, sem forçar.', 24);
      } else {
        comecaRespiracao();
        texto(el.fala, 'Acompanhe a luz com o dedo: suba junto quando ela subir e puxe o ar, desça junto quando ela descer e solte. Leve, sem forçar.', 26);
      }
      volumeMar(0.5, 8);
    } else if (novo === 'corpo') {
      parte = -1; respNaParte = 0; falouParte = false;
      for (const j of janelas) j.alvo = 0;
      el.cena.classList.remove('some', 'fundo');
      el.pular.hidden = !temProxima();
      if (veio !== 'respirar') {
        // Começou por aqui: a respiração já entra no ritmo lento, com algumas estrelas no céu.
        comecaRespiracao();
        R.base = T - DESCIDA; R.per = 60 / RITMO_FIM;
        estrelas = 8; estrelasSomem = 0;
        volumeMar(0.5, 8);
      }
      const comNota = cfg.som && AC && AC.state === 'running';
      texto(el.fala, `Agora deixe o corpo pesar ao soltar o ar, uma parte de cada vez, dos pés à testa. Pode fechar os olhos: ${comNota ? 'a cada nota, suba uma parte' : 'fique duas respirações em cada parte'}.`, R.per * RESP_POR_PARTE - 2);
    } else if (novo === 'imagens') {
      fila = [];
      ultimoToque = T;
      deriva = -1;
      ganhoMar = 1;
      I.semente = SEMENTES[Math.floor(Math.random() * SEMENTES.length)];
      I.exemplos = embaralha(POR_LETRA[I.semente[0]]).slice(0, 3);
      I.lugar = LUGARES[Math.floor(Math.random() * LUGARES.length)];
      I.etapa = 0;
      I.prox = T;
      I.curto = false;
      I.livre = false;
      if (veio !== 'corpo') { comecaRespiracao(); R.base = T - DESCIDA; R.per = 60 / RITMO_FIM; } // começou por aqui: o mar já no ritmo lento
      el.cena.classList.add('some');
      el.pular.hidden = true;
      volumeMar(0.4, 20);
    } else if (novo === 'fim') {
      texto(el.fala, '');
      // Vindo das imagens o mar já sumiu; vindo de outro jogo ele leva um minuto para sumir.
      volumeMar(0, veio === 'imagens' ? 2 : 60);
      el.cena.classList.add('some');
      el.maisImagens.textContent = plano.includes('imagens') ? 'Voltar a imaginar' : 'Jogar de novo';
      solta();
      dormeSom(veio === 'imagens' ? 2500 : 62000);
    }
  };
  // De olhos fechados o jogo é da pessoa: ela leva uma palavra (embaralhamento) ou um lugar (cena imaginada).
  // O jogo explica, dá o primeiro exemplo e sai de cena.
  const mostraSemente = () => {
    el.palavra.classList.toggle('lugar', I.tipo === 'lugar');
    texto(el.palavra, I.tipo === 'lugar' ? I.lugar : [...I.semente].join(' '));
  };
  const escolhe = (tipo) => {
    if (estado !== 'imagens' || I.etapa !== 1) return;
    I.tipo = tipo;
    el.escolha.hidden = true;
    ultimoToque = T;
    I.etapa = 2;
    I.prox = T;
  };
  const roteiro = () => {
    const letra = I.semente[0];
    if (I.curto) {
      if (I.etapa === 0) {
        mostraSemente();
        texto(el.fala, I.tipo === 'lugar' ? 'Outro lugar. Olhos fechados, sem pressa.' : 'Outra palavra. Olhos fechados, uma letra de cada vez.', 14);
        I.livre = true;
        I.prox = T + 60;
        I.etapa = 7;
      } else { texto(el.palavra, ''); I.etapa = 8; }
      return;
    }
    if (I.etapa === 0) {
      texto(el.fala, 'A última parte é de olhos fechados. Para ocupar a cabeça, você leva um lugar para montar ou uma palavra para desmontar. Qual?');
      el.escolha.hidden = false;
      I.prox = T + 40; // sem escolha, vai a palavra
    } else if (I.etapa === 1) { escolhe('palavra'); return; }
    else if (I.tipo === 'lugar') {
      if (I.etapa === 2) { mostraSemente(); texto(el.fala, 'Monte este lugar de olhos fechados, com calma: o que você vê em volta, o que ouve, a temperatura, o cheiro, onde você está.', 22); I.prox = T + 23; }
      else if (I.etapa === 3) { texto(el.fala, 'Ande por ele devagar e repare nos detalhes. Travou? Toque na tela e eu pergunto uma coisa. Não tente dormir.', 26); I.livre = true; I.prox = T + 90; I.etapa = 6; }
      else { texto(el.palavra, ''); }
    } else if (I.etapa === 2) { mostraSemente(); texto(el.fala, `Para cada letra desta palavra, imagine coisas que começam com ela. Comece pelo ${letra}:`, 22); I.prox = T + 8; }
    else if (I.etapa <= 5) { texto(el.exemplo, I.exemplos[I.etapa - 3], 4); I.prox = T + 5.5; }
    else if (I.etapa === 6) { texto(el.fala, `Sua vez. Feche os olhos e siga com o ${letra}; quando acabar, a letra seguinte. Veja cada coisa por um instante e deixe ir. Travou? Toque na tela e eu mostro uma coisa qualquer para imaginar. Não tente dormir.`, 30); I.livre = true; I.prox = T + 90; }
    else { texto(el.palavra, ''); }
    I.etapa++;
  };
  const imagens = () => {
    if (I.etapa < 8 && T >= I.prox) roteiro();
    if (deriva < 0 && (T - Math.max(t0, ultimoToque) > MAR_FICA || T - t0 > TETO)) deriva = T;
    if (deriva >= 0) {
      const d = T - deriva;
      const mar = Math.max(0, 1 - d / SOME_MAR);
      if (Math.abs(mar - ganhoMar) > 0.02) { ganhoMar = mar; volumeMar(0.4 * mar, 3); }
      if (d >= SOME_MAR) vai('fim');
    }
  };
  const toqueNasImagens = (e) => {
    ultimoToque = T;
    onda(e.clientX, e.clientY);
    if (deriva >= 0) {
      // Ainda acordado (ou a mão esbarrou): o mar volta bem devagar, sem aviso e sem susto.
      deriva = -1;
      ganhoMar = 1;
      volumeMar(0.4, 25);
    }
    // Depois da explicação, cada toque traz uma ajuda: uma coisa solta para imaginar ou uma pergunta sobre o lugar.
    if (I.livre) {
      if (I.etapa >= 8) { el.palavra.classList.toggle('lugar', I.tipo === 'lugar'); texto(el.palavra, I.tipo === 'lugar' ? I.lugar : [...I.semente].join(' '), 20); }
      if (!fila.length) fila = embaralha(I.tipo === 'lugar' ? PERGUNTAS : IMAGENS);
      texto(el.exemplo, fila.pop(), 5);
    }
  };

  // ---------- laço ----------
  const quadro = (ts) => {
    const dt = Math.min(1, (ts - antes) / 1000) * VEL;
    antes = ts;
    if (emSessao()) {
      T += dt;
      respira(dt);
      for (const a of [el.fala, el.palavra, el.exemplo]) if (a._ate && T >= a._ate) { a._ate = 0; a.classList.remove('vis'); }
      for (const j of janelas) if (j.a !== j.alvo) j.a = j.a < j.alvo ? Math.min(j.alvo, j.a + dt / 1.2) : Math.max(j.alvo, j.a - dt / 1.2);
      if (estado === 'apagar') {
        const cai = dt / 0.6; // o retorno do toque certo: acende e apaga em pouco mais de meio segundo
        for (let i = 0; i < M.brilho.length; i++) if (M.brilho[i] > 0) M.brilho[i] = Math.max(0, M.brilho[i] - cai);
        apagar();
      } else if (estado === 'respirar') {
        // "inspire / solte" só nas primeiras respirações; depois o mar basta
        if (respN < 8) rot(R.inspira ? 'inspire' : 'solte'); else rot('');
      } else if (estado === 'imagens') imagens();
    }
    // De olhos fechados e no fim a tela fica preta e parada: pinta uma vez só.
    const tudoPreto = estado === 'fim' || estado === 'cenarios' || (estado === 'imagens' && T - t0 > 24);
    if (!tudoPreto) { desenha(); preto = false; } else if (!preto) { desenha(); preto = true; }
    requestAnimationFrame(quadro);
  };

  // ---------- lista para amanhã ----------
  let tirouEm = -1e9, limpaEm = -1e9;
  const rotuloGuardei = () => {
    el.guardei.textContent = guardarNaSessao ? (lista.length || el.item.value.trim() ? 'Pronto, guardei' : 'Nada para guardar') : 'Fechar';
  };
  const pintaLista = () => {
    el.itens.textContent = '';
    lista.forEach((s, i) => {
      const li = document.createElement('li');
      const t = document.createElement('span');
      t.textContent = s;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tira';
      b.textContent = '×';
      b.setAttribute('aria-label', `Tirar da lista: ${s}`);
      b.addEventListener('click', () => {
        // Um toque duplo não pode levar junto o item que subiu para o mesmo lugar.
        if (performance.now() - tirouEm < 450) return;
        tirouEm = performance.now();
        lista.splice(i, 1);
        salvaLista();
        pintaLista();
      });
      li.append(t, b);
      el.itens.append(li);
    });
    const cheia = lista.length >= MAX_ITENS;
    el.item.disabled = cheia;
    el.item.placeholder = cheia ? 'Lista cheia: tire algo antes' : 'Ex.: ligar ao dentista';
    el.abreLista.textContent = lista.length ? `Lista para amanhã (${lista.length})` : 'Lista para amanhã';
    el.limpa.hidden = lista.length < 2;
    el.limpa.textContent = 'Limpar a lista';
    limpaEm = -1e9;
    rotuloGuardei();
  };
  const guardaItem = () => {
    const s = el.item.value.replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!s || lista.length >= MAX_ITENS) return;
    el.item.value = '';
    lista.push(s);
    salvaLista();
    pintaLista();
    el.itens.scrollTop = el.itens.scrollHeight;
  };
  const abreGuardar = (naSessao) => {
    guardarNaSessao = naSessao;
    estado = 'guardar';
    el.voltaGuardar.hidden = !naSessao;
    pintaLista();
    mostra('guardar');
  };
  // Enviar pelo botão não pode fechar o teclado a cada item.
  $('#form-item').addEventListener('submit', (e) => { e.preventDefault(); guardaItem(); if (!el.item.disabled) el.item.focus(); });
  el.item.addEventListener('input', rotuloGuardei);
  el.limpa.addEventListener('click', () => {
    // Apagar tudo pede dois toques.
    if (performance.now() - limpaEm > 4000) { limpaEm = performance.now(); el.limpa.textContent = 'Toque de novo para limpar tudo'; return; }
    lista = [];
    salvaLista();
    pintaLista();
  });

  // ---------- comandos ----------
  const marca = () => { el.som.setAttribute('aria-pressed', String(cfg.som)); };
  el.som.addEventListener('click', () => { cfg.som = !cfg.som; salva(); marca(); });
  // Menu de jogos: cada um vale sozinho; o último escolhido fica marcado para a próxima noite.
  const botoesJogo = [...document.querySelectorAll('[data-jogo]')];
  const marcaJogo = () => {
    for (const b of botoesJogo) b.setAttribute('aria-current', String(b.dataset.jogo === cfg.jogo));
    el.cabeca.hidden = cfg.jogo !== 'completo';
  };
  for (const b of botoesJogo) b.addEventListener('click', () => {
    cfg.jogo = b.dataset.jogo;
    salva();
    marcaJogo();
    if (cfg.jogo === 'completo') { el.cabeca.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    modo = cfg.jogo === 'apagar' ? 'mil' : 'calma'; // a cidade do jogo de memória tem mais luzes acesas
    comecaSessao(cfg.jogo);
  });
  $('#comecar').addEventListener('click', () => { estado = 'preparo'; marcaJogo(); mostra('preparo'); el.preparo.scrollTop = 0; el.cena.classList.add('fundo'); });
  $('#volta-preparo').addEventListener('click', () => { estado = 'inicio'; mostra('inicio'); el.cena.classList.remove('fundo'); });
  $('#abre-sons').addEventListener('click', () => { estado = 'sons'; mostra('sons'); el.sons.scrollTop = 0; el.cena.classList.add('fundo'); });
  $('#fecha-sons').addEventListener('click', () => { estado = 'inicio'; mostra('inicio'); el.cena.classList.remove('fundo'); });
  $('#abre-noticias').addEventListener('click', () => { estado = 'noticias'; mostra('noticias'); el.noticias.scrollTop = 0; });
  $('#fecha-noticias').addEventListener('click', () => { estado = 'inicio'; mostra('inicio'); });
  $('#abre-cenarios').addEventListener('click', () => { estado = 'cenarios'; mostra('cenarios'); el.cenarios.scrollTop = 0; });
  $('#fecha-cenarios').addEventListener('click', () => { estado = 'inicio'; mostra('inicio'); });
  $('#versao').textContent = 'v' + (self.INSONIA_VERSAO || '');
  // Botão Voltar fixo no alto das telas compridas: faz o mesmo que o Voltar do fim da tela.
  for (const b of document.querySelectorAll('[data-volta]')) b.addEventListener('click', () => $('#' + b.dataset.volta).click());
  // Sugestões e feedback: formulário anônimo (servido pelo Apps Script) dentro do próprio jogo.
  const FORM_OPINIAO = 'https://script.google.com/macros/s/AKfycbx25YgTNI-Mj7ebnarKoDWJ_owTt1yZ649fAijEglE_TBDXTJLt13lYi1Or7KL1eCtXRg/exec?p=insonia-feedback&de=';
  const NOMES = { inicio: 'menu', noticias: 'notícias', sons: 'sons', cenarios: 'cenários', apagar: 'apagar a cidade', respirar: 'respirar com o mar', corpo: 'soltar o corpo', imagens: 'imagens soltas', completo: 'caminho completo' };
  let voltaOpiniao = 'inicio';
  for (const b of document.querySelectorAll('[data-feedback]')) b.addEventListener('click', () => {
    voltaOpiniao = estado === 'noticias' ? 'noticias' : 'inicio';
    const de = (NOMES[estado] || estado) + (ultimoJogo && estado === 'inicio' ? ', depois de ' + (NOMES[ultimoJogo] || ultimoJogo) : '');
    const url = FORM_OPINIAO + encodeURIComponent(de);
    $('#opiniao-quadro').src = url;
    $('#opiniao-aba').href = url;
    estado = 'opiniao'; mostra('opiniao'); el.opiniao.scrollTop = 0;
  });
  $('#fecha-opiniao').addEventListener('click', () => {
    $('#opiniao-quadro').src = 'about:blank';
    estado = voltaOpiniao; mostra(voltaOpiniao);
  });
  $('#abre-ciencia').addEventListener('click', () => { estado = 'ciencia'; mostra('ciencia'); el.ciencia.scrollTop = 0; });
  $('#fecha-ciencia').addEventListener('click', () => { estado = 'inicio'; mostra('inicio'); });
  el.abreLista.addEventListener('click', () => { el.cena.classList.add('fundo'); abreGuardar(false); });
  // Estes toques são os que liberam o som e a tela acesa no celular.
  const comecaSessao = (primeira) => {
    if (cfg.jogo !== 'completo') plano = [primeira];
    else plano = modo === 'mil' ? ['apagar', 'respirar', 'corpo', 'imagens'] : ['respirar', 'corpo', 'imagens'];
    ligaSom();
    montaCena(); // as luzes acesas dependem do modo
    mostra('sessao');
    T = 0;
    vai(primeira);
    prende();
  };
  $('#deitei').addEventListener('click', () => { modo = 'calma'; cfg.jogo = 'completo'; comecaSessao('respirar'); });
  $('#a-mil').addEventListener('click', () => { modo = 'mil'; cfg.jogo = 'completo'; abreGuardar(true); });
  el.guardei.addEventListener('click', () => {
    guardaItem();
    el.item.blur();
    if (guardarNaSessao) comecaSessao('apagar');
    else { estado = 'inicio'; mostra('inicio'); el.cena.classList.remove('fundo'); }
  });
  el.voltaGuardar.addEventListener('click', () => { guardaItem(); el.item.blur(); modo = 'calma'; estado = 'preparo'; mostra('preparo'); });
  const paraTudo = () => {
    volumeMar(0, 1.5);
    solta();
    estado = 'inicio';
    modo = 'calma';
    dedos.clear();
    dedo = false;
    dormeSom();
    for (const a of [el.fala, el.palavra, el.exemplo]) texto(a, '');
    rot('');
    montaCena();
    el.cena.classList.remove('some', 'fundo');
    pintaLista();
    mostra('inicio');
  };
  $('#leva-palavra').addEventListener('click', () => escolhe('palavra'));
  $('#leva-lugar').addEventListener('click', () => escolhe('lugar'));
  // Acordou no meio da noite: oferece voltar a imaginar; se nada for tocado, o menu some de novo.
  let menuEm = -1e9;
  const abreMenuDoFim = () => {
    if (el.acordou.hidden) menuEm = performance.now();
    el.acordou.hidden = false;
    clearTimeout(el.acordou._t);
    el.acordou._t = setTimeout(() => { el.acordou.hidden = true; }, 8000);
  };
  // O toque que abriu o menu não pode, ele mesmo, apertar um botão que apareceu debaixo do dedo.
  const menuPronto = () => performance.now() - menuEm > 500;
  $('#sair').addEventListener('click', paraTudo);
  $('#encerrar').addEventListener('click', () => { if (menuPronto()) paraTudo(); });
  let pulouEm = -1e9;
  el.pular.addEventListener('click', () => {
    if (performance.now() - pulouEm < 600) return;
    pulouEm = performance.now();
    texto(el.fala, '');
    if (!temProxima()) return;
    if (estado === 'apagar') segue();
    else if (estado === 'respirar') { const f = (T - R.ini) / R.per; R.base = T - DESCIDA; R.per = 60 / RITMO_FIM; R.ini = T - f * R.per; estrelas = Math.max(estrelas, 8); segue(); }
    else if (estado === 'corpo') segue();
  });
  $('#mais-imagens').addEventListener('click', () => {
    if (!menuPronto()) return;
    if (!plano.includes('imagens')) { comecaSessao(plano[0]); return; }
    ligaSom();
    comecaRespiracao();
    R.base = T - DESCIDA;
    R.per = 60 / RITMO_FIM;
    const jaSabe = I.livre; // só encurta a explicação para quem já passou por ela
    vai('imagens');
    prende();
    t0 = T - 30; // a cidade já sumiu
    I.curto = jaSabe;
    texto(el.fala, '');
  });
  el.sessao.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (emSessao() && AC && AC.state !== 'running') AC.resume?.();
    if (estado === 'apagar') toqueApagar(e);
    else if (estado === 'respirar') { dedos.add(e.pointerId); dedo = true; tocou = true; altDedo = alturaDoDedo(e.clientY); }
    else if (estado === 'imagens') toqueNasImagens(e);
    else if (estado === 'fim') {
      abreMenuDoFim();
    }
  });
  addEventListener('keydown', (e) => { if (estado === 'fim' && el.acordou.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abreMenuDoFim(); } });
  // Arrastar o dedo (ou o mouse, mesmo sem apertar) para cima e para baixo; as setas também servem.
  el.sessao.addEventListener('pointermove', (e) => {
    if (estado !== 'respirar') return;
    if (e.pointerType === 'mouse' || dedos.has(e.pointerId)) { altDedo = alturaDoDedo(e.clientY); tocou = true; }
  });
  addEventListener('keydown', (e) => {
    if (estado !== 'respirar') return;
    if (e.key === 'ArrowUp') { setaCima = true; e.preventDefault(); } else if (e.key === 'ArrowDown') { setaBaixo = true; e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { if (e.key === 'ArrowUp') setaCima = false; else if (e.key === 'ArrowDown') setaBaixo = false; });
  const soltaDedo = (e) => { dedos.delete(e.pointerId); dedo = dedos.size > 0; };
  addEventListener('pointerup', soltaDedo);
  addEventListener('pointercancel', soltaDedo);
  addEventListener('blur', () => { dedos.clear(); dedo = false; });
  addEventListener('contextmenu', (e) => { if (estado !== 'ciencia' && estado !== 'guardar' && estado !== 'noticias' && estado !== 'opiniao') e.preventDefault(); });
  addEventListener('resize', mede);
  // Alguns celulares avisam do giro antes de trocar a medida da tela: mede de novo logo depois.
  addEventListener('orientationchange', () => { setTimeout(mede, 250); });

  if (!navigator.wakeLock) $('#sem-trava').hidden = false;
  marca();
  mede();
  pintaLista();
  mostra('inicio');
  requestAnimationFrame((ts) => { antes = ts; requestAnimationFrame(quadro); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});

  // Para os testes automáticos.
  window.__insonia = {
    get estado() { return estado; }, get modo() { return modo; }, get T() { return T; }, get ritmo() { return 60 / R.per; }, get nivel() { return R.nivel; },
    get acesas() { return acesas(); }, get janelas() { return janelas.length; }, get estrelas() { return estrelas; }, get parte() { return parte; }, get deriva() { return deriva; },
    get mestre() { return gMestre ? gMestre.gain.value : null; }, get trava() { return !!trava; },
    get memoria() { return { rod: M.rod, fase: M.fase, seq: M.seq.slice(), pos: M.pos, sozinho: M.sozinho }; },
    get predios() { return Array.from({ length: nTrechos }, (_, g) => { const ps = predios.filter((p) => p.g === g), a = ps[0], b = ps[ps.length - 1]; return { x: (a.x + b.x + b.w) / 2 * PX + desloc, y: (horizonte - 6) * PX, de: (quadra.x0 + g * quadra.w) * PX + desloc, ate: (quadra.x0 + (g + 1) * quadra.w) * PX + desloc, l: a.x * PX + desloc, r: (b.x + b.w) * PX + desloc }; }); },
    get plano() { return plano.slice(); },
    get semente() { return I.tipo === 'lugar' ? I.lugar : I.semente; }, get tipo() { return I.tipo; }, get etapa() { return I.etapa; }, get livre() { return I.livre; }, get lista() { return lista.slice(); },
    imagens: IMAGENS, sementes: SEMENTES,
  };
})();
