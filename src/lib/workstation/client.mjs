// Controlador de interface da Workstation pessoal v0.8.3 (somente leitura na agenda)
import { GRUPOS } from './meus-sites.mjs';
import {
  AGENDAS,
  DIAS_SEMANA_CURTO,
  FUSO,
  MAPA_AGENDAS,
  calcularContagem,
  eventosDoDia,
  eventosPorDiaNaGrade,
  faixaHorasDia,
  formatarTempoFoco,
  gerarContagensDemo,
  gerarEventosDemo,
  gerarGradeMes,
  gerarTarefasDemo,
  hojeNoFuso,
  interpretarCodigoClima,
  mudarMes,
  parseChaveData,
  partesNoFuso,
  resumoDoDia,
  somarDias,
  tituloDia,
  tituloMes,
} from './core.mjs';

const CHAVE_TOKEN = 'ws_pessoal_token_v1';
const CHAVE_AGENDAS = 'ws_pessoal_agendas_v1';
const CHAVE_TEMA = 'ws_pessoal_tema_v1';
const CHAVE_NOTAS = 'ws_pessoal_notas_v1';
const CHAVE_CONTAGENS = 'ws_pessoal_contagens_v1';
const CHAVE_TAREFAS = 'ws_pessoal_tarefas_v1';
const CHAVE_FOCO = 'ws_pessoal_foco_v1';
const CHAVE_CLIMA_CIDADE = 'ws_pessoal_clima_cidade_v1';
const CHAVE_CLIMA_CACHE = 'ws_pessoal_clima_cache_v1';
const CHAVE_CACHE_EVENTOS = 'ws_pessoal_cache_ev_v1';
const CHAVE_SITES_ABA = 'ws_pessoal_sites_aba_v1';
// Worker somente leitura (Cloudflare Web Analytics, só tráfego humano do site da Vetor, últimas 24 h).
const URL_ACESSOS = 'https://vetor-acessos.vetorsolutions.workers.dev/periodos';
const CHAVE_ACESSOS_PER = 'ws_pessoal_acessos_per_v1';
const INTERVALO_ACESSOS_MS = 5 * 60 * 1000;

const INTERVALO_ATUALIZAR_MS = 5 * 60 * 1000;
const DEBOUNCE_FOCO_MS = 30 * 1000;
const CACHE_CLIMA_MS = 30 * 60 * 1000;
const FOCO_SEGUNDOS = 25 * 60;
const PAUSA_SEGUNDOS = 5 * 60;
const SVG_NS = 'http://www.w3.org/2000/svg';

const ATALHOS_PADRAO = [
  { nome: 'Gmail', url: 'https://mail.google.com/', icone: 'mail' },
  { nome: 'Google Agenda', url: 'https://calendar.google.com/', icone: 'calendar' },
  { nome: 'Google Drive', url: 'https://drive.google.com/', icone: 'drive' },
  { nome: 'Notion', url: 'https://www.notion.so/', icone: 'notion' },
  { nome: 'Vetor Solutions', url: 'https://vetorsolutions.dev.br/', icone: 'vetor' },
];

/** Helper seguro de criação de elementos DOM (nunca usa innerHTML). */
function el(tag, props = {}, ...filhos) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else if (k === 'style' && typeof v === 'object') {
      // Variáveis CSS (--c, --ca) exigem setProperty no style inline.
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) node.style.setProperty(prop, String(val));
        else node.style[prop] = val;
      }
    } else if (k === 'dataset' && typeof v === 'object') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of filhos) {
    if (f === null || f === undefined || f === false) continue;
    node.appendChild(typeof f === 'string' ? document.createTextNode(f) : f);
  }
  return node;
}

/** Cria nó SVG sem innerHTML. */
function svgEl(tag, attrs = {}, ...filhos) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const f of filhos) {
    if (f) node.appendChild(f);
  }
  return node;
}

/** Ícones de traço fino embutidos em SVG. */
function criarIcone(nome, classe = 'ico') {
  const svg = svgEl('svg', { class: classe, viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  const add = (tag, attrs) => svg.appendChild(svgEl(tag, attrs));

  switch (nome) {
    case 'sol':
      add('circle', { cx: 12, cy: 12, r: 4 });
      add('path', { d: 'M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41' });
      break;
    case 'lua':
      add('path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' });
      break;
    case 'parcial':
      add('path', { d: 'M12 3v1.5M5.6 5.6l1.1 1.1M3 12h1.5' });
      add('path', { d: 'M8.5 11a4 4 0 0 1 6.7-2.9' });
      add('path', { d: 'M9 19h8.5a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8.2 13.5 3 3 0 0 0 9 19z' });
      break;
    case 'nublado':
      add('path', { d: 'M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 6.8 11.5 3.5 3.5 0 0 0 7 18z' });
      break;
    case 'neblina':
      add('path', { d: 'M4 10h16M3 14h18M6 18h12' });
      break;
    case 'chuva':
      add('path', { d: 'M7 15h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7.7 9.5 3 3 0 0 0 7 15z' });
      add('path', { d: 'M9 18l-1 3m5-3-1 3m5-3-1 3' });
      break;
    case 'tempestade':
      add('path', { d: 'M7 14h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7.7 8.5 3 3 0 0 0 7 14z' });
      add('polyline', { points: '13 14 10 19 13 19 11 22' });
      break;
    case 'mail':
      add('rect', { x: 3, y: 5, width: 18, height: 14, rx: 2 });
      add('polyline', { points: '3 7 12 13 21 7' });
      break;
    case 'calendar':
      add('rect', { x: 3, y: 4, width: 18, height: 18, rx: 2 });
      add('line', { x1: 16, y1: 2, x2: 16, y2: 6 });
      add('line', { x1: 8, y1: 2, x2: 8, y2: 6 });
      add('line', { x1: 3, y1: 10, x2: 21, y2: 10 });
      break;
    case 'drive':
      add('polygon', { points: '12 3 3 19 8 19 17 3' });
      add('line', { x1: 8, y1: 19, x2: 21, y2: 19 });
      add('line', { x1: 14.5, y1: 7.5, x2: 21, y2: 19 });
      break;
    case 'notion':
      add('path', { d: 'M4 4h16v16H4z' });
      add('path', { d: 'M9 16V8l6 8V8' });
      break;
    case 'vetor':
      add('polyline', { points: '5 6 12 19 19 6' });
      break;
    case 'grafico':
      add('line', { x1: 4, y1: 20, x2: 20, y2: 20 });
      add('rect', { x: 5, y: 12, width: 3, height: 8, rx: 1 });
      add('rect', { x: 10.5, y: 5, width: 3, height: 15, rx: 1 });
      add('rect', { x: 16, y: 9, width: 3, height: 11, rx: 1 });
      break;
    case 'globo':
      add('circle', { cx: 12, cy: 12, r: 9 });
      add('path', { d: 'M3 12h18' });
      add('path', { d: 'M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z' });
      break;
    case 'painel':
      add('line', { x1: 4, y1: 7, x2: 20, y2: 7 });
      add('line', { x1: 4, y1: 17, x2: 20, y2: 17 });
      add('circle', { cx: 9, cy: 7, r: 2.2 });
      add('circle', { cx: 15, cy: 17, r: 2.2 });
      break;
    case 'pin':
      add('path', { d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' });
      add('circle', { cx: 12, cy: 10, r: 3 });
      break;
    default:
      add('circle', { cx: 12, cy: 12, r: 8 });
  }
  return svg;
}

function lerStorage(chave, fallback = null) {
  try {
    const raw = localStorage.getItem(chave);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

function gravarStorage(chave, valor) {
  try {
    if (valor === null || valor === undefined) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    // Modo privado sem cota: segue em memória
  }
}

function lerJsonStorage(chave, fallback) {
  const raw = lerStorage(chave, null);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function ehModoDemo(apiUrl) {
  // No site publicado a página nunca abre sem senha. Exemplos só neste computador.
  try {
    const host = window.location.hostname;
    const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if (!local) return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') return true;
    return !String(apiUrl || '').trim();
  } catch {
    return false;
  }
}

function formatarHoraMinuto(data) {
  const p = partesNoFuso(data, FUSO);
  if (!p) return '--:--';
  return `${String(p.hora).padStart(2, '0')}:${String(p.minuto).padStart(2, '0')}`;
}

const fmtDataCabecalho = (() => {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: FUSO,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return null;
  }
})();

function formatarDataCabecalho(data) {
  try {
    if (fmtDataCabecalho) return fmtDataCabecalho.format(data).replace(/\.$/, '');
  } catch {}
  return hojeNoFuso(data, FUSO);
}

export function iniciarWorkstation({ api = '' } = {}) {
  const API = String(api || '').trim();
  const modoDemo = ehModoDemo(API);

  const $ = (id) => document.getElementById(id);

  // Autenticação
  const telaLogin = $('telaLogin');
  const appPrincipal = $('appPrincipal');
  const formLogin = $('formLogin');
  const inputSenha = $('inputSenha');
  const checkManter = $('checkManter');
  const btnEntrar = $('btnEntrar');
  const erroLogin = $('erroLogin');

  // Cabeçalho
  const faixaDemo = $('faixaDemo');
  const elHora = $('hora');
  const elData = $('data');
  const elStatus = $('statusSync');
  const btnAlaska = $('btnAlaska');
  const btnAtualizar = $('btnAtualizar');
  const btnTema = $('btnTema');
  const btnSair = $('btnSair');
  const btnSenha = $('btnSenha');
  const dlgSenha = $('dlgSenha');
  const elGataAlaska = $('gataAlaska');

  // Agenda (Mês e Dia)
  const tMesTexto = $('tMesTexto');
  const mGrid = $('mgrid');
  const btnMAnt = $('mAnt');
  const btnMHj = $('mHj');
  const btnMPro = $('mPro');
  const elLegenda = $('legenda');

  const tDiaTexto = $('tDiaTexto');
  const btnDAnt = $('dAnt');
  const btnDHj = $('dHj');
  const btnDPro = $('dPro');
  const elDiaInteiro = $('diaInteiro');
  const elDiaScroll = $('diaScroll');
  const elGradeDia = $('gradeDia');

  // Resumo do dia
  const elResumoSaudacao = $('resumoSaudacao');
  const elResumoContagem = $('resumoContagem');
  const elResumoRestantes = $('resumoRestantes');
  const elResumoStatus = $('resumoStatus');
  const elProximos = $('modProximos');

  // Clima
  const elClimaConteudo = $('climaConteudo');

  // Tarefas
  const formTarefa = $('formTarefa');
  const inputTarefa = $('inputTarefa');
  const listaTarefas = $('listaTarefas');
  const elTarefasContagem = $('tarefasContagem');
  const btnLimparFeitas = $('btnLimparFeitas');

  // Foco (Pomodoro)
  const elFocoCiclos = $('focoCiclos');
  const btnFoco25 = $('btnFoco25');
  const btnPausa5 = $('btnPausa5');
  const elFocoTempo = $('focoTempo');
  const elFocoAviso = $('focoAviso');
  const elFocoProgresso = $('focoProgresso');
  const btnFocoIniciar = $('btnFocoIniciar');
  const btnFocoReset = $('btnFocoReset');

  // Prazos (Contagem regressiva)
  const btnToggleContForm = $('btnToggleContForm');
  const formContagem = $('formContagem');
  const inputContNome = $('inputContNome');
  const inputContData = $('inputContData');
  const listaContagens = $('listaContagens');

  // Notas e Atalhos
  const elNotas = $('inputNotas');
  const elNotasStatus = $('notasStatus');
  const btnNotasCopiar = $('btnNotasCopiar');
  const btnNotasLimpar = $('btnNotasLimpar');
  const elAtalhos = $('modAtalhos');

  // Modal detalhe
  const modalDetalhe = $('modalDetalhe');
  const detTitulo = $('detTitulo');
  const detAgenda = $('detAgenda');
  const detHorario = $('detHorario');
  const detLocal = $('detLocal');
  const btnFecharDet = $('btnFecharDet');

  // Mascote Alaska carregada sob demanda somente após abrir o painel principal
  let alaska = null;
  let alaskaCarregando = false;
  let telaAppAtiva = false;
  function garantirAlaska(forcar = false) {
    if (alaska) {
      alaska.definirTelaAtiva(telaAppAtiva);
      return;
    }
    if (alaskaCarregando) return;
    if (!forcar && lerStorage('ws_alaska_ligada_v1', '1') === '0') return;
    alaskaCarregando = true;
    import('./gata.mjs')
      .then(({ iniciarGataAlaska }) => {
        alaska = iniciarGataAlaska({
          raiz: elGataAlaska,
          btnToggle: btnAlaska,
          modalDetalhe,
        });
        alaska.definirTelaAtiva(telaAppAtiva);
      })
      .catch(() => {
        alaskaCarregando = false;
      });
  }
  if (btnAlaska) {
    const prefInicial = lerStorage('ws_alaska_ligada_v1', '1') !== '0';
    btnAlaska.setAttribute('aria-pressed', prefInicial ? 'true' : 'false');
    btnAlaska.title = prefInicial ? 'Esconder a Alaska' : 'Mostrar a Alaska';
    btnAlaska.addEventListener('click', () => {
      if (!alaska) {
        gravarStorage('ws_alaska_ligada_v1', '1');
        garantirAlaska(true);
      }
    });
  }

  // Estado principal
  const hojeInicial = hojeNoFuso(new Date(), FUSO);
  const pInicial = parseChaveData(hojeInicial);

  const estado = {
    token: modoDemo ? null : lerStorage(CHAVE_TOKEN, null),
    anoMes: pInicial.ano,
    mesAtual: pInicial.mes,
    diaSelecionado: hojeInicial,
    eventos: [],
    intervaloCarregado: null,
    carregando: false,
    ultimaAtualizacao: null,
    ultimoFetchMs: 0,
    avisoErro: '',
    agendasAtivas: carregarAgendasAtivas(),
    contagens: carregarContagens(),
    tarefas: carregarTarefas(),
    climaCidade: carregarClimaCidade(),
    climaDados: null,
    climaEditando: false,
    climaBuscando: false,
    climaResultados: [],
    climaErro: '',
    foco: {
      modo: 'foco',
      totalSeg: FOCO_SEGUNDOS,
      restanteSeg: FOCO_SEGUNDOS,
      rodando: false,
      fimMs: null,
      ciclosHoje: carregarCiclosFoco(hojeInicial),
      aviso: 'Pronto',
      concluido: false,
      timer: null,
    },
    alturaHoraAtual: 32,
    faixaAtualDia: { inicio: 7, fim: 20 },
    timerSync: null,
    timerRelogio: null,
    timerClima: null,
    timerAcessos: null,
    confirmandoLimparNotas: false,
    timerLimparNotas: null,
  };

  function carregarAgendasAtivas() {
    const salvo = lerJsonStorage(CHAVE_AGENDAS, null);
    if (Array.isArray(salvo)) {
      const validas = salvo.filter((id) => Boolean(MAPA_AGENDAS[id]));
      return new Set(validas);
    }
    return new Set(AGENDAS.map((a) => a.id));
  }

  function salvarAgendasAtivas() {
    gravarStorage(CHAVE_AGENDAS, JSON.stringify([...estado.agendasAtivas]));
  }

  function carregarContagens() {
    const raw = lerStorage(CHAVE_CONTAGENS, null);
    if (raw === null) {
      return modoDemo ? gerarContagensDemo(hojeInicial) : [];
    }
    const salvo = lerJsonStorage(CHAVE_CONTAGENS, []);
    if (!Array.isArray(salvo)) return [];
    return salvo
      .filter((c) => c && typeof c.nome === 'string' && parseChaveData(c.data))
      .slice(0, 12);
  }

  function salvarContagens() {
    gravarStorage(CHAVE_CONTAGENS, JSON.stringify(estado.contagens));
  }

  function carregarTarefas() {
    const raw = lerStorage(CHAVE_TAREFAS, null);
    if (raw === null) {
      return modoDemo ? gerarTarefasDemo() : [];
    }
    const salvo = lerJsonStorage(CHAVE_TAREFAS, []);
    if (!Array.isArray(salvo)) return [];
    return salvo
      .filter((t) => t && typeof t.texto === 'string' && t.texto.trim())
      .map((t, i) => ({
        id: String(t.id || `t-${i}`),
        texto: t.texto.trim().slice(0, 100),
        feita: Boolean(t.feita),
      }))
      .slice(0, 40);
  }

  function salvarTarefas() {
    gravarStorage(CHAVE_TAREFAS, JSON.stringify(estado.tarefas));
  }

  function carregarCiclosFoco(hoje) {
    const salvo = lerJsonStorage(CHAVE_FOCO, null);
    if (salvo && salvo.dia === hoje && Number.isFinite(salvo.ciclos)) {
      return Math.max(0, Math.floor(salvo.ciclos));
    }
    return 0;
  }

  function salvarCiclosFoco(hoje, ciclos) {
    gravarStorage(CHAVE_FOCO, JSON.stringify({ dia: hoje, ciclos }));
  }

  function carregarClimaCidade() {
    const salvo = lerJsonStorage(CHAVE_CLIMA_CIDADE, null);
    if (
      salvo &&
      typeof salvo.nome === 'string' &&
      Number.isFinite(salvo.lat) &&
      Number.isFinite(salvo.lon)
    ) {
      return salvo;
    }
    return null;
  }

  // =========================================================================
  // Tema claro / escuro
  // =========================================================================
  function aplicarTema(pref) {
    const root = document.documentElement;
    if (pref === 'light' || pref === 'dark') {
      root.setAttribute('data-theme', pref);
    } else {
      root.removeAttribute('data-theme');
    }
    atualizarBotaoTema();
  }

  function temaEfetivo() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function atualizarBotaoTema() {
    if (!btnTema) return;
    const escuro = temaEfetivo() === 'dark';
    btnTema.replaceChildren(criarIcone(escuro ? 'sol' : 'lua'));
    btnTema.title = escuro ? 'Mudar para tema claro' : 'Mudar para tema escuro';
    btnTema.setAttribute('aria-label', btnTema.title);
  }

  aplicarTema(lerStorage(CHAVE_TEMA, ''));
  if (btnTema) {
    btnTema.addEventListener('click', () => {
      const proximo = temaEfetivo() === 'dark' ? 'light' : 'dark';
      gravarStorage(CHAVE_TEMA, proximo);
      aplicarTema(proximo);
    });
  }

  // =========================================================================
  // Relógio e status
  // =========================================================================
  function atualizarRelogio({ atualizarResumo = true } = {}) {
    const agora = new Date();
    if (elHora) elHora.textContent = formatarHoraMinuto(agora);
    if (elData) elData.textContent = formatarDataCabecalho(agora);
    if (atualizarResumo) {
      atualizarLinhaAgora();
      renderizarResumo();
    }
  }

  function atualizarStatusTexto() {
    if (!elStatus) return;
    elStatus.classList.toggle('status-alerta', Boolean(estado.avisoErro));
    if (estado.carregando) {
      elStatus.textContent = 'Atualizando…';
      return;
    }
    const base = estado.ultimaAtualizacao
      ? `atualizado às ${formatarHoraMinuto(estado.ultimaAtualizacao)}`
      : 'aguardando atualização';
    elStatus.textContent = estado.avisoErro ? `${base} · ${estado.avisoErro}` : base;
  }

  // =========================================================================
  // Comunicação com o Apps Script (inalterada em relação à v0.2.0)
  // =========================================================================
  async function chamarApi(payload, timeoutMs = 15000) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const texto = await resp.text();
      try {
        return JSON.parse(texto);
      } catch {
        throw new Error('Resposta inválida do servidor');
      }
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  let modoPrimeiro = false;
  function aplicarModoPrimeiro(ativo) {
    modoPrimeiro = ativo;
    if (btnEntrar) btnEntrar.textContent = ativo ? 'Criar senha' : 'Entrar';
    if (inputSenha) {
      inputSenha.setAttribute('autocomplete', ativo ? 'new-password' : 'current-password');
      inputSenha.setAttribute('placeholder', ativo ? 'Crie a senha (8 ou mais)' : '');
    }
    if (erroLogin && ativo) erroLogin.textContent = 'Primeiro acesso: crie a senha do painel (8 ou mais caracteres).';
  }
  async function verificarPrimeiroAcesso() {
    if (modoDemo) return;
    try {
      const r = await chamarApi({ acao: 'status' });
      aplicarModoPrimeiro(Boolean(r && r.ok && r.configurada === false));
    } catch {
      // sem rede: segue no login normal
    }
  }

  function mostrarLogin(mensagem = '') {
    pararTimers();
    verificarPrimeiroAcesso();
    telaAppAtiva = false;
    if (appPrincipal) appPrincipal.hidden = true;
    if (alaska) alaska.definirTelaAtiva(false);
    else if (elGataAlaska) elGataAlaska.hidden = true;
    if (telaLogin) telaLogin.hidden = false;
    if (erroLogin) erroLogin.textContent = mensagem;
    if (inputSenha) {
      inputSenha.value = '';
      setTimeout(() => inputSenha.focus(), 50);
    }
  }

  function mostrarApp() {
    telaAppAtiva = true;
    if (telaLogin) telaLogin.hidden = true;
    if (appPrincipal) appPrincipal.hidden = false;
    if (faixaDemo) faixaDemo.hidden = !modoDemo;
    if (btnSair) btnSair.hidden = modoDemo;

    if (!modoDemo && !estado.eventos.length) {
      const cache = lerJsonStorage(CHAVE_CACHE_EVENTOS, null);
      if (cache && Array.isArray(cache.eventos)) {
        estado.eventos = cache.eventos;
        estado.ultimaAtualizacao = cache.quando ? new Date(cache.quando) : null;
      }
    }

    renderizarLegenda();
    renderizarAtalhos();
    renderizarSites();
    carregarAcessos();
    inicializarNotas();
    renderizarTarefas();
    renderizarContagens();
    renderizarFoco();
    inicializarClima();
    atualizarRelogio({ atualizarResumo: false });
    iniciarTimers();
    carregarAgenda({ forcar: true });

    // Renderiza mês e dia apenas uma vez no boot após o primeiro layout real
    if (!modoDemo) {
      requestAnimationFrame(() => renderizarTudo());
    }

    // Carrega a gata Alaska em tempo ocioso (fora do caminho crítico de boot)
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => { if (telaAppAtiva) garantirAlaska(false); }, { timeout: 1200 });
    } else {
      setTimeout(() => { if (telaAppAtiva) garantirAlaska(false); }, 600);
    }
  }

  function encerrarSessaoLocal(mensagem = '') {
    estado.token = null;
    estado.eventos = [];
    estado.intervaloCarregado = null;
    estado.ultimaAtualizacao = null;
    estado.avisoErro = '';
    gravarStorage(CHAVE_TOKEN, null);
    gravarStorage(CHAVE_CACHE_EVENTOS, null);
    mostrarLogin(mensagem);
  }

  if (formLogin) {
    formLogin.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (modoDemo) {
        mostrarApp();
        return;
      }
      const senha = inputSenha ? inputSenha.value : '';
      if (!senha) {
        if (erroLogin) erroLogin.textContent = 'Digite a senha.';
        return;
      }
      if (modoPrimeiro && senha.length < 8) {
        if (erroLogin) erroLogin.textContent = 'A senha precisa ter pelo menos 8 caracteres.';
        return;
      }
      if (btnEntrar) btnEntrar.disabled = true;
      if (erroLogin) erroLogin.textContent = 'Verificando…';

      try {
        const res = await chamarApi({
          acao: modoPrimeiro ? 'primeiroAcesso' : 'login',
          senha,
          manter: Boolean(checkManter && checkManter.checked),
        });
        if (res && res.ok && res.token) {
          estado.token = res.token;
          gravarStorage(CHAVE_TOKEN, res.token);
          if (erroLogin) erroLogin.textContent = '';
          if (inputSenha) inputSenha.value = '';
          if (modoPrimeiro) aplicarModoPrimeiro(false);
          mostrarApp();
        } else {
          if (res && res.jaConfigurada) aplicarModoPrimeiro(false);
          if (erroLogin) erroLogin.textContent = (res && res.erro) || 'Senha incorreta.';
          if (inputSenha) {
            inputSenha.select();
            inputSenha.focus();
          }
        }
      } catch {
        if (erroLogin) erroLogin.textContent = 'Sem conexão com o servidor. Tente novamente.';
      } finally {
        if (btnEntrar) btnEntrar.disabled = false;
      }
    });
  }

  if (btnSenha && dlgSenha) {
    const formSenha = $('formSenha');
    const msgSenha = $('msgSenha');
    btnSenha.hidden = modoDemo;
    btnSenha.addEventListener('click', () => {
      if (formSenha) formSenha.reset();
      if (msgSenha) msgSenha.textContent = '';
      dlgSenha.showModal();
    });
    $('btnSenhaCancelar').addEventListener('click', () => dlgSenha.close());
    formSenha.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const atual = $('senhaAtual').value;
      const nova = $('senhaNova').value;
      if (nova.length < 8) { msgSenha.textContent = 'A nova senha precisa ter pelo menos 8 caracteres.'; return; }
      if (nova !== $('senhaNova2').value) { msgSenha.textContent = 'A confirmação não confere.'; return; }
      msgSenha.textContent = 'Trocando...';
      try {
        const res = await chamarApi({ acao: 'trocarSenha', token: estado.token, atual, nova });
        if (res && res.ok) {
          msgSenha.textContent = 'Senha trocada.';
          setTimeout(() => dlgSenha.close(), 900);
        } else if (res && res.relogin) {
          dlgSenha.close();
          encerrarSessaoLocal('Sessão expirada. Entre de novo.');
        } else {
          msgSenha.textContent = (res && res.erro) || 'Não foi possível trocar a senha.';
        }
      } catch {
        msgSenha.textContent = 'Sem conexão com o servidor.';
      }
    });
  }

  if (btnSair) {
    btnSair.addEventListener('click', async () => {
      const tokenAtual = estado.token;
      encerrarSessaoLocal('');
      if (!modoDemo && tokenAtual) {
        try {
          await chamarApi({ acao: 'logout', token: tokenAtual });
        } catch {
          // Logout local já concluído
        }
      }
    });
  }

  // =========================================================================
  // Busca da agenda
  // =========================================================================
  function intervaloNecessario() {
    const grade = gerarGradeMes(estado.anoMes, estado.mesAtual);
    return { de: grade.inicio, ate: grade.fim };
  }

  async function carregarAgenda({ forcar = false } = {}) {
    if (estado.carregando) return;
    const { de, ate } = intervaloNecessario();
    const mesmaJanela =
      estado.intervaloCarregado &&
      estado.intervaloCarregado.de === de &&
      estado.intervaloCarregado.ate === ate;

    if (!forcar && mesmaJanela && Date.now() - estado.ultimoFetchMs < DEBOUNCE_FOCO_MS) {
      return;
    }

    if (modoDemo) {
      const hoje = hojeNoFuso(new Date(), FUSO);
      estado.eventos = gerarEventosDemo(hoje);
      estado.intervaloCarregado = { de, ate };
      estado.ultimaAtualizacao = new Date();
      estado.ultimoFetchMs = Date.now();
      estado.avisoErro = '';
      atualizarStatusTexto();
      renderizarTudo();
      return;
    }

    if (!estado.token) {
      mostrarLogin();
      return;
    }

    estado.carregando = true;
    if (btnAtualizar) btnAtualizar.disabled = true;
    atualizarStatusTexto();

    try {
      const res = await chamarApi({
        acao: 'agenda',
        token: estado.token,
        de,
        ate,
      });

      if (res && res.relogin) {
        encerrarSessaoLocal('Sessão expirada. Entre novamente.');
        return;
      }

      if (!res || !res.ok || !Array.isArray(res.eventos)) {
        throw new Error((res && res.erro) || 'Falha ao ler a agenda');
      }

      estado.eventos = res.eventos;
      estado.intervaloCarregado = { de, ate };
      estado.ultimaAtualizacao = new Date();
      estado.ultimoFetchMs = Date.now();
      estado.avisoErro = res.truncado ? 'limite de eventos atingido neste período' : '';
      gravarStorage(
        CHAVE_CACHE_EVENTOS,
        JSON.stringify({ quando: estado.ultimaAtualizacao.toISOString(), eventos: estado.eventos })
      );
      renderizarTudo();
    } catch {
      estado.avisoErro = 'sem conexão · últimos dados';
    } finally {
      estado.carregando = false;
      if (btnAtualizar) btnAtualizar.disabled = false;
      atualizarStatusTexto();
    }
  }

  function iniciarTimers() {
    pararTimers();
    estado.timerSync = window.setInterval(() => {
      if (document.visibilityState === 'visible') carregarAgenda({ forcar: true });
    }, INTERVALO_ATUALIZAR_MS);

    estado.timerRelogio = window.setInterval(() => {
      if (document.visibilityState === 'visible') atualizarRelogio();
    }, 15 * 1000);

    estado.timerClima = window.setInterval(() => {
      if (document.visibilityState === 'visible' && estado.climaCidade) {
        atualizarClima({ forcar: false });
      }
    }, CACHE_CLIMA_MS);

    estado.timerAcessos = window.setInterval(() => {
      if (document.visibilityState === 'visible') carregarAcessos();
    }, INTERVALO_ACESSOS_MS);
  }

  function pararTimers() {
    if (estado.timerSync) { clearInterval(estado.timerSync); estado.timerSync = null; }
    if (estado.timerRelogio) { clearInterval(estado.timerRelogio); estado.timerRelogio = null; }
    if (estado.timerClima) { clearInterval(estado.timerClima); estado.timerClima = null; }
    if (estado.timerAcessos) { clearInterval(estado.timerAcessos); estado.timerAcessos = null; }
    if (estado.foco.timer) { clearInterval(estado.foco.timer); estado.foco.timer = null; }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && appPrincipal && !appPrincipal.hidden) {
      atualizarRelogio();
      carregarAgenda({ forcar: false });
      carregarAcessos();
      if (estado.climaCidade) atualizarClima({ forcar: false });
    }
  });

  window.addEventListener('focus', () => {
    if (appPrincipal && !appPrincipal.hidden) {
      atualizarRelogio();
      carregarAgenda({ forcar: false });
    }
  });

  if (btnAtualizar) {
    btnAtualizar.addEventListener('click', () => {
      carregarAgenda({ forcar: true });
      if (estado.climaCidade) atualizarClima({ forcar: true });
    });
  }

  // Reajuste suave ao redimensionar a janela ou o painel do dia no desktop
  let timerResize = null;
  let ultimaAlturaDia = 0;
  function agendarReajusteLayout() {
    if (!appPrincipal || appPrincipal.hidden) return;
    if (timerResize) clearTimeout(timerResize);
    timerResize = setTimeout(() => {
      renderizarMes();
      renderizarDia();
    }, 100);
  }
  window.addEventListener('resize', agendarReajusteLayout);
  if (elDiaScroll && typeof ResizeObserver === 'function') {
    const obsDia = new ResizeObserver((entries) => {
      const h = Math.round(entries[0]?.contentRect?.height || 0);
      if (h > 0 && Math.abs(h - ultimaAlturaDia) >= 4) {
        ultimaAlturaDia = h;
        agendarReajusteLayout();
      }
    });
    obsDia.observe(elDiaScroll);
  }

  // =========================================================================
  // Navegação mês, dia e teclado
  // =========================================================================
  function irParaMes(ano, mes) {
    const mudou = ano !== estado.anoMes || mes !== estado.mesAtual;
    estado.anoMes = ano;
    estado.mesAtual = mes;
    renderizarTudo();
    if (mudou) carregarAgenda({ forcar: true });
  }

  function selecionarDia(chave) {
    const p = parseChaveData(chave);
    if (!p) return;
    estado.diaSelecionado = chave;
    const mudouMes = p.ano !== estado.anoMes || p.mes !== estado.mesAtual;
    if (mudouMes) {
      estado.anoMes = p.ano;
      estado.mesAtual = p.mes;
    }
    renderizarTudo();
    if (mudouMes) carregarAgenda({ forcar: true });
  }

  function irParaHoje() {
    selecionarDia(hojeNoFuso(new Date(), FUSO));
  }

  if (btnMAnt) btnMAnt.addEventListener('click', () => {
    const m = mudarMes(estado.anoMes, estado.mesAtual, -1);
    irParaMes(m.ano, m.mes);
  });
  if (btnMHj) btnMHj.addEventListener('click', irParaHoje);
  if (btnMPro) btnMPro.addEventListener('click', () => {
    const m = mudarMes(estado.anoMes, estado.mesAtual, 1);
    irParaMes(m.ano, m.mes);
  });

  if (btnDAnt) btnDAnt.addEventListener('click', () => selecionarDia(somarDias(estado.diaSelecionado, -1)));
  if (btnDHj) btnDHj.addEventListener('click', irParaHoje);
  if (btnDPro) btnDPro.addEventListener('click', () => selecionarDia(somarDias(estado.diaSelecionado, 1)));

  document.addEventListener('keydown', (ev) => {
    if (!appPrincipal || appPrincipal.hidden) return;
    if (modalDetalhe && modalDetalhe.open) return;
    const alvo = ev.target;
    const digitando =
      alvo &&
      (alvo.tagName === 'INPUT' ||
        alvo.tagName === 'TEXTAREA' ||
        alvo.tagName === 'SELECT' ||
        alvo.isContentEditable);
    if (digitando || ev.ctrlKey || ev.metaKey || ev.altKey) return;

    if (ev.key === 't' || ev.key === 'T') {
      ev.preventDefault();
      irParaHoje();
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      if (ev.shiftKey) {
        const m = mudarMes(estado.anoMes, estado.mesAtual, -1);
        irParaMes(m.ano, m.mes);
      } else {
        selecionarDia(somarDias(estado.diaSelecionado, -1));
      }
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      if (ev.shiftKey) {
        const m = mudarMes(estado.anoMes, estado.mesAtual, 1);
        irParaMes(m.ano, m.mes);
      } else {
        selecionarDia(somarDias(estado.diaSelecionado, 1));
      }
    } else if (ev.key === 'PageUp') {
      ev.preventDefault();
      const m = mudarMes(estado.anoMes, estado.mesAtual, -1);
      irParaMes(m.ano, m.mes);
    } else if (ev.key === 'PageDown') {
      ev.preventDefault();
      const m = mudarMes(estado.anoMes, estado.mesAtual, 1);
      irParaMes(m.ano, m.mes);
    }
  });

  // =========================================================================
  // Modal somente leitura com detalhe do evento
  // =========================================================================
  function abrirDetalheEvento(ev) {
    if (!modalDetalhe) return;
    const ag = MAPA_AGENDAS[ev.agenda] || AGENDAS[0];
    if (detTitulo) detTitulo.textContent = ev.titulo;
    if (detAgenda) {
      detAgenda.textContent = ag.rotulo;
      detAgenda.style.setProperty('--c', ag.cor);
      detAgenda.style.setProperty('--ca', ag.acento || ag.cor);
    }
    if (detHorario) {
      detHorario.textContent = ev.diaInteiro ? 'Dia inteiro' : ev.faixaTexto || '';
    }
    if (detLocal) {
      detLocal.textContent = ev.local ? `Local: ${ev.local}` : '';
      detLocal.hidden = !ev.local;
    }
    if (typeof modalDetalhe.showModal === 'function') modalDetalhe.showModal();
    else modalDetalhe.setAttribute('open', '');
  }

  if (btnFecharDet && modalDetalhe) {
    const fechar = () => {
      if (typeof modalDetalhe.close === 'function') modalDetalhe.close();
      else modalDetalhe.removeAttribute('open');
    };
    btnFecharDet.addEventListener('click', fechar);
    modalDetalhe.addEventListener('click', (e) => {
      if (e.target === modalDetalhe) fechar();
    });
  }

  // =========================================================================
  // Renderização: Mês (6 semanas, seg–dom, densidade adaptativa à altura)
  // =========================================================================
  function calcularMaxEventosCelula() {
    if (!mGrid || window.innerWidth < 900) return 2;
    const alturaGrid = mGrid.clientHeight;
    if (!alturaGrid) return 2;
    const alturaCel = (alturaGrid - 26) / 6;
    if (alturaCel >= 82) return 3;
    if (alturaCel >= 60) return 2;
    return 1;
  }

  function renderizarMes() {
    if (!mGrid || !tMesTexto) return;
    const hoje = hojeNoFuso(new Date(), FUSO);
    const grade = gerarGradeMes(estado.anoMes, estado.mesAtual);
    const mapa = eventosPorDiaNaGrade(estado.eventos, grade, estado.agendasAtivas, FUSO);
    const maxVisiveis = calcularMaxEventosCelula();

    tMesTexto.textContent = tituloMes(estado.anoMes, estado.mesAtual);
    const frag = document.createDocumentFragment();

    for (const nomeDia of DIAS_SEMANA_CURTO) {
      frag.appendChild(el('div', { className: 'wd', 'aria-hidden': 'true', text: nomeDia }));
    }

    for (const cel of grade.celulas) {
      const lista = mapa[cel.chave] || [];
      const ehHoje = cel.chave === hoje;
      const ehSel = cel.chave === estado.diaSelecionado;
      const classes = ['cel'];
      if (cel.foraDoMes) classes.push('fora');
      if (ehHoje) classes.push('hj');
      if (ehSel) classes.push('sel');

      const qtdTexto = lista.length === 0 ? 'sem eventos' : lista.length === 1 ? '1 evento' : `${lista.length} eventos`;
      const btn = el('button', {
        type: 'button',
        className: classes.join(' '),
        'aria-pressed': ehSel ? 'true' : 'false',
        'aria-current': ehHoje ? 'date' : null,
        'aria-label': `${cel.dia} de ${tituloMes(cel.ano, cel.mes)}, ${qtdTexto}`,
        onClick: () => selecionarDia(cel.chave),
      });

      const topoCel = el('div', { className: 'cel-topo' }, el('span', { className: 'n', text: String(cel.dia) }));
      if (lista.length > maxVisiveis) {
        topoCel.appendChild(el('span', { className: 'mais', text: `+${lista.length - maxVisiveis}` }));
      }
      btn.appendChild(topoCel);

      for (const ev of lista.slice(0, maxVisiveis)) {
        const ag = MAPA_AGENDAS[ev.agenda] || AGENDAS[0];
        btn.appendChild(
          el('span', {
            className: 'ev',
            style: { '--c': ag.cor, '--ca': ag.acento || ag.cor },
            text: ev.titulo,
            title: ev.titulo,
          })
        );
      }

      frag.appendChild(btn);
    }

    mGrid.replaceChildren(frag);
  }

  // =========================================================================
  // Renderização: Dia (faixa automática + altura por hora adaptativa sem scroll)
  // =========================================================================
  function renderizarDia() {
    if (!elGradeDia || !tDiaTexto || !elDiaInteiro) return;
    const agora = new Date();
    const pAgora = partesNoFuso(agora, FUSO);
    const hoje = pAgora ? pAgora.chave : hojeNoFuso(agora, FUSO);
    const ehHoje = estado.diaSelecionado === hoje;

    tDiaTexto.textContent = tituloDia(estado.diaSelecionado, hoje);

    const { diaInteiro, horarios } = eventosDoDia(
      estado.eventos,
      estado.diaSelecionado,
      estado.agendasAtivas,
      FUSO
    );

    if (diaInteiro.length) {
      elDiaInteiro.hidden = false;
      const fragAll = document.createDocumentFragment();
      fragAll.appendChild(el('span', { className: 'allday-rotulo', text: 'Dia todo' }));
      for (const ev of diaInteiro) {
        const ag = MAPA_AGENDAS[ev.agenda] || AGENDAS[0];
        fragAll.appendChild(
          el('button', {
            type: 'button',
            className: 'pill-dia',
            style: { '--c': ag.cor, '--ca': ag.acento || ag.cor },
            text: ev.titulo,
            onClick: () => abrirDetalheEvento(ev),
          })
        );
      }
      elDiaInteiro.replaceChildren(fragAll);
    } else {
      elDiaInteiro.hidden = true;
      elDiaInteiro.replaceChildren();
    }

    const faixa = faixaHorasDia(horarios, {
      horaAtual: ehHoje && pAgora ? pAgora.hora : null,
      minHoras: 10,
    });
    estado.faixaAtualDia = faixa;
    const totalHoras = faixa.fim - faixa.inicio + 1;

    // Ajusta a altura de cada hora para caber na janela sem rolagem sempre que possível
    let alturaHora = 34;
    if (elDiaScroll && window.innerWidth >= 900 && elDiaScroll.clientHeight > 120) {
      const ideal = Math.floor((elDiaScroll.clientHeight - 2) / totalHoras);
      alturaHora = Math.max(25, Math.min(50, ideal));
    }
    estado.alturaHoraAtual = alturaHora;

    const colHoras = el('div', { className: 'col-horas', 'aria-hidden': 'true' });
    const colSlots = el('div', {
      className: 'col-eventos',
      style: { height: `${totalHoras * alturaHora}px` },
    });

    for (let h = faixa.inicio; h <= faixa.fim; h++) {
      colHoras.appendChild(
        el('div', {
          className: 'hr',
          style: { height: `${alturaHora}px` },
          text: `${String(h).padStart(2, '0')}:00`,
        })
      );
      colSlots.appendChild(
        el('div', {
          className: 'slot',
          style: { height: `${alturaHora}px` },
        })
      );
    }

    const minBase = faixa.inicio * 60;
    const minLimite = (faixa.fim + 1) * 60;

    for (const ev of horarios) {
      const ini = Math.max(minBase, ev.minInicio);
      const fim = Math.min(minLimite, Math.max(ini + 20, ev.minFim));
      if (fim <= minBase || ini >= minLimite) continue;

      const topPx = ((ini - minBase) / 60) * alturaHora;
      const heightPx = Math.max(22, ((fim - ini) / 60) * alturaHora - 2);
      const larguraPct = 100 / ev.totalCols;
      const leftPct = ev.col * larguraPct;
      const ag = MAPA_AGENDAS[ev.agenda] || AGENDAS[0];

      const filhosBloco = [];
      if (heightPx >= 32) {
        filhosBloco.push(el('b', { text: ev.faixaTexto }));
        filhosBloco.push(el('span', { className: 'blk-tit', text: ev.titulo }));
        if (ev.local && heightPx >= 50) {
          filhosBloco.push(el('span', { className: 'blk-loc', text: ev.local }));
        }
      } else {
        filhosBloco.push(el('span', { className: 'blk-tit', text: `${ev.faixaTexto.slice(0, 5)} · ${ev.titulo}` }));
      }

      colSlots.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'blk',
            style: {
              '--c': ag.cor,
              '--ca': ag.acento || ag.cor,
              top: `${topPx}px`,
              height: `${heightPx}px`,
              left: `calc(${leftPct}% + 3px)`,
              width: `calc(${larguraPct}% - 6px)`,
            },
            title: `${ev.faixaTexto} · ${ev.titulo}${ev.local ? ` (${ev.local})` : ''}`,
            'aria-label': `${ev.faixaTexto}, ${ev.titulo}${ev.local ? `, ${ev.local}` : ''}`,
            onClick: () => abrirDetalheEvento(ev),
          },
          ...filhosBloco
        )
      );
    }

    colSlots.appendChild(el('div', { id: 'linhaAgora', className: 'linha-agora', hidden: true }));

    if (!diaInteiro.length && !horarios.length) {
      colSlots.appendChild(el('p', { className: 'vazio-dia', text: 'Nenhum compromisso neste dia.' }));
    }

    elGradeDia.replaceChildren(colHoras, colSlots);
    atualizarLinhaAgora();
  }

  function atualizarLinhaAgora() {
    const linha = $('linhaAgora');
    if (!linha) return;
    const pAgora = partesNoFuso(new Date(), FUSO);
    if (!pAgora || pAgora.chave !== estado.diaSelecionado) {
      linha.hidden = true;
      return;
    }
    const minAgora = pAgora.hora * 60 + pAgora.minuto;
    const minBase = estado.faixaAtualDia.inicio * 60;
    const minLimite = (estado.faixaAtualDia.fim + 1) * 60;
    if (minAgora < minBase || minAgora > minLimite) {
      linha.hidden = true;
      return;
    }
    const topPx = ((minAgora - minBase) / 60) * estado.alturaHoraAtual;
    linha.style.top = `${topPx}px`;
    linha.hidden = false;
  }

  // =========================================================================
  // Legenda das 6 agendas
  // =========================================================================
  function renderizarLegenda() {
    if (!elLegenda) return;
    const frag = document.createDocumentFragment();
    for (const ag of AGENDAS) {
      const ativa = estado.agendasAtivas.has(ag.id);
      frag.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'leg-btn',
            'aria-pressed': ativa ? 'true' : 'false',
            style: { '--c': ag.cor, '--ca': ag.acento || ag.cor },
            onClick: () => {
              if (estado.agendasAtivas.has(ag.id)) estado.agendasAtivas.delete(ag.id);
              else estado.agendasAtivas.add(ag.id);
              salvarAgendasAtivas();
              renderizarLegenda();
              renderizarTudo();
            },
          },
          el('i', { 'aria-hidden': 'true' }),
          el('span', { text: ag.rotulo })
        )
      );
    }
    elLegenda.replaceChildren(frag);
  }

  // =========================================================================
  // Módulo: Resumo do dia (saudação, estado livre/ocupado e próximos)
  // =========================================================================
  function renderizarResumo() {
    if (!elProximos) return;
    const resumo = resumoDoDia(estado.eventos, new Date(), estado.agendasAtivas, FUSO);

    if (elResumoSaudacao) elResumoSaudacao.textContent = resumo.saudacao;
    if (elResumoContagem) {
      elResumoContagem.textContent =
        resumo.totalHoje === 1 ? '1 evento hoje' : `${resumo.totalHoje} eventos hoje`;
    }
    if (elResumoRestantes) {
      elResumoRestantes.textContent =
        resumo.restantesHoje === 0
          ? 'concluído'
          : resumo.restantesHoje === 1
            ? '1 restante'
            : `${resumo.restantesHoje} restantes`;
    }
    if (elResumoStatus) {
      elResumoStatus.textContent = resumo.statusTexto;
      elResumoStatus.dataset.tipo = resumo.statusTipo;
      elResumoStatus.title = resumo.statusTexto;
    }

    const lista = [...resumo.proximosHoje, ...resumo.proximosAmanha].slice(0, 6);
    if (!lista.length) {
      elProximos.replaceChildren(
        el('p', { className: 'mod-vazio', text: 'Sem compromissos previstos para hoje e amanhã.' })
      );
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of lista) {
      const ag = MAPA_AGENDAS[item.agenda] || AGENDAS[0];
      frag.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'prox-item',
            onClick: () => selecionarDia(item.diaChave),
          },
          el('i', { className: 'prox-cor', style: { '--c': ag.cor, '--ca': ag.acento || ag.cor }, 'aria-hidden': 'true' }),
          el(
            'span',
            { className: 'prox-txt' },
            el('b', { text: item.titulo }),
            el('small', { text: `${item.rotuloDia} · ${item.horario}` })
          )
        )
      );
    }
    elProximos.replaceChildren(frag);
  }

  // =========================================================================
  // Módulo: Clima (Open-Meteo sem chave, cidade escolhida pelo usuário, cache 30 min)
  // =========================================================================
  function chaveCidadeClima(cidade) {
    return `${cidade.lat.toFixed(3)},${cidade.lon.toFixed(3)}`;
  }

  function inicializarClima() {
    if (!estado.climaCidade) {
      renderizarClima();
      return;
    }
    const cache = lerJsonStorage(CHAVE_CLIMA_CACHE, null);
    if (cache && cache.chave === chaveCidadeClima(estado.climaCidade) && cache.dados) {
      estado.climaDados = cache.dados;
    }
    renderizarClima();
    atualizarClima({ forcar: false });
  }

  async function atualizarClima({ forcar = false } = {}) {
    const cidade = estado.climaCidade;
    if (!cidade) return;

    const chave = chaveCidadeClima(cidade);
    const cache = lerJsonStorage(CHAVE_CLIMA_CACHE, null);
    if (!forcar && cache && cache.chave === chave && Date.now() - cache.quandoMs < CACHE_CLIMA_MS) {
      estado.climaDados = cache.dados;
      renderizarClima();
      return;
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), 6500) : null;

    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(cidade.lat)}` +
        `&longitude=${encodeURIComponent(cidade.lon)}` +
        `&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&timezone=auto&forecast_days=1`;

      const resp = await fetch(url, { signal: ctrl ? ctrl.signal : undefined });
      if (!resp.ok) throw new Error('HTTP clima');
      const json = await resp.json();
      const cur = json && json.current;
      const dia = json && json.daily;
      if (!cur || !Number.isFinite(cur.temperature_2m)) throw new Error('Dados inválidos');

      const dados = {
        temp: Math.round(cur.temperature_2m),
        sensacao: Number.isFinite(cur.apparent_temperature) ? Math.round(cur.apparent_temperature) : null,
        codigo: cur.weather_code,
        ehDia: cur.is_day ?? 1,
        vento: Number.isFinite(cur.wind_speed_10m) ? Math.round(cur.wind_speed_10m) : null,
        max: dia && Array.isArray(dia.temperature_2m_max) ? Math.round(dia.temperature_2m_max[0]) : null,
        min: dia && Array.isArray(dia.temperature_2m_min) ? Math.round(dia.temperature_2m_min[0]) : null,
        chuva: dia && Array.isArray(dia.precipitation_probability_max) ? dia.precipitation_probability_max[0] : null,
      };

      estado.climaDados = dados;
      estado.climaErro = '';
      gravarStorage(CHAVE_CLIMA_CACHE, JSON.stringify({ chave, quandoMs: Date.now(), dados }));
      renderizarClima();
    } catch {
      // Falha silenciosa: mantém último cache ou exibe estado discreto
      estado.climaErro = estado.climaDados ? '' : 'Clima indisponível';
      renderizarClima();
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  async function buscarCidadesClima(termo) {
    const q = String(termo || '').trim();
    if (q.length < 2) return;
    estado.climaBuscando = true;
    estado.climaErro = '';
    estado.climaResultados = [];
    renderizarClima();

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), 6500) : null;

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=4&language=pt&format=json`;
      const resp = await fetch(url, { signal: ctrl ? ctrl.signal : undefined });
      if (!resp.ok) throw new Error('HTTP busca');
      const json = await resp.json();
      const lista = Array.isArray(json && json.results) ? json.results : [];
      estado.climaResultados = lista.slice(0, 3).map((r) => ({
        nome: r.name,
        detalhe: [r.admin1, r.country_code].filter(Boolean).join(', '),
        lat: Number(r.latitude),
        lon: Number(r.longitude),
      }));
      if (!estado.climaResultados.length) {
        estado.climaErro = 'Nenhuma cidade encontrada.';
      }
    } catch {
      estado.climaErro = 'Sem conexão para buscar cidade.';
    } finally {
      if (tid) clearTimeout(tid);
      estado.climaBuscando = false;
      renderizarClima();
    }
  }

  function renderizarClima() {
    if (!elClimaConteudo) return;
    const frag = document.createDocumentFragment();

    if (estado.climaEditando) {
      const inputBusca = el('input', {
        type: 'search',
        placeholder: 'Digite a cidade…',
        'aria-label': 'Buscar cidade para o clima',
        maxlength: '60',
      });
      const formBusca = el(
        'form',
        {
          className: 'clima-busca-form',
          onSubmit: (e) => {
            e.preventDefault();
            buscarCidadesClima(inputBusca.value);
          },
        },
        inputBusca,
        el('button', {
          type: 'submit',
          className: 'btn-primario clima-btn-mini',
          style: { height: '32px' },
          disabled: estado.climaBuscando,
          text: estado.climaBuscando ? '…' : 'Buscar',
        }),
        el('button', {
          type: 'button',
          className: 'btn-ghost clima-btn-mini',
          style: { height: '32px' },
          text: 'Fechar',
          onClick: () => {
            estado.climaEditando = false;
            estado.climaResultados = [];
            estado.climaErro = '';
            renderizarClima();
          },
        })
      );
      frag.appendChild(formBusca);

      if (estado.climaResultados.length) {
        const resBox = el('div', { className: 'clima-resultados' });
        for (const c of estado.climaResultados) {
          resBox.appendChild(
            el(
              'button',
              {
                type: 'button',
                className: 'clima-opcao',
                onClick: () => {
                  estado.climaCidade = c;
                  estado.climaDados = null;
                  estado.climaEditando = false;
                  estado.climaResultados = [];
                  estado.climaErro = '';
                  gravarStorage(CHAVE_CLIMA_CIDADE, JSON.stringify(c));
                  gravarStorage(CHAVE_CLIMA_CACHE, null);
                  renderizarClima();
                  atualizarClima({ forcar: true });
                },
              },
              el('span', { text: c.nome }),
              el('small', { style: { color: 'var(--graphite)' }, text: c.detalhe })
            )
          );
        }
        frag.appendChild(resBox);
      } else if (estado.climaErro) {
        frag.appendChild(el('p', { className: 'clima-msg', text: estado.climaErro }));
      } else if (estado.climaCidade) {
        frag.appendChild(
          el(
            'div',
            { className: 'clima-linha' },
            el('span', { className: 'clima-msg', text: `Atual: ${estado.climaCidade.nome}` }),
            el('button', {
              type: 'button',
              className: 'btn-ghost clima-btn-mini',
              text: 'Remover cidade',
              onClick: () => {
                estado.climaCidade = null;
                estado.climaDados = null;
                estado.climaEditando = false;
                gravarStorage(CHAVE_CLIMA_CIDADE, null);
                gravarStorage(CHAVE_CLIMA_CACHE, null);
                renderizarClima();
              },
            })
          )
        );
      }

      elClimaConteudo.replaceChildren(frag);
      setTimeout(() => inputBusca.focus(), 20);
      return;
    }

    // Sem cidade escolhida
    if (!estado.climaCidade) {
      const linha = el(
        'div',
        { className: 'clima-linha' },
        el(
          'div',
          { className: 'clima-esq' },
          el('div', { className: 'clima-ico-box' }, criarIcone(modoDemo ? 'parcial' : 'pin', 'ico ico-lg')),
          modoDemo ? el('span', { className: 'clima-temp', text: '23°' }) : null,
          el(
            'div',
            { className: 'clima-info' },
            el('span', { className: 'clima-cidade', text: modoDemo ? 'Clima (exemplo)' : 'Clima local' }),
            el('span', {
              className: 'clima-desc',
              text: modoDemo ? 'Escolha sua cidade · Open-Meteo' : 'Opcional · escolha uma cidade',
            })
          )
        ),
        el('button', {
          type: 'button',
          className: 'clima-btn-mini',
          text: 'Definir',
          onClick: () => {
            estado.climaEditando = true;
            renderizarClima();
          },
        })
      );
      frag.appendChild(linha);
      elClimaConteudo.replaceChildren(frag);
      return;
    }

    // Com cidade escolhida
    const d = estado.climaDados;
    const interp = d ? interpretarCodigoClima(d.codigo, d.ehDia) : { texto: estado.climaErro || 'Carregando…', icone: 'parcial' };
    const extremos =
      d && d.min !== null && d.max !== null
        ? `${d.min}° / ${d.max}°${d.chuva !== null ? ` · ${d.chuva}%` : ''}`
        : '';

    frag.appendChild(
      el(
        'div',
        { className: 'clima-linha' },
        el(
          'div',
          { className: 'clima-esq' },
          el('div', { className: 'clima-ico-box' }, criarIcone(interp.icone, 'ico ico-lg')),
          el('span', { className: 'clima-temp', text: d ? `${d.temp}°` : '--°' }),
          el(
            'div',
            { className: 'clima-info' },
            el('span', { className: 'clima-cidade', text: estado.climaCidade.nome }),
            el('span', { className: 'clima-desc', text: interp.texto })
          )
        ),
        el(
          'div',
          { className: 'clima-dir' },
          extremos ? el('span', { className: 'clima-extremos', text: extremos }) : null,
          el('button', {
            type: 'button',
            className: 'btn-ghost clima-btn-mini',
            text: 'Trocar',
            onClick: () => {
              estado.climaEditando = true;
              renderizarClima();
            },
          })
        )
      )
    );
    elClimaConteudo.replaceChildren(frag);
  }

  // =========================================================================
  // Módulo: Tarefas locais (localStorage)
  // =========================================================================
  function renderizarTarefas() {
    if (!listaTarefas) return;
    const pendentes = estado.tarefas.filter((t) => !t.feita).length;
    const feitas = estado.tarefas.length - pendentes;

    if (elTarefasContagem) {
      elTarefasContagem.textContent = pendentes === 1 ? '1 pendente' : `${pendentes} pendentes`;
    }
    if (btnLimparFeitas) {
      btnLimparFeitas.hidden = feitas === 0;
    }

    if (!estado.tarefas.length) {
      listaTarefas.replaceChildren(
        el('li', { className: 'mod-vazio', text: 'Nenhuma tarefa anotada.' })
      );
      return;
    }

    // Pendentes primeiro, concluídas abaixo
    const ordenadas = [
      ...estado.tarefas.filter((t) => !t.feita),
      ...estado.tarefas.filter((t) => t.feita),
    ];

    const frag = document.createDocumentFragment();
    for (const item of ordenadas) {
      const checkId = `tar-${item.id}`;
      const chk = el('input', {
        id: checkId,
        type: 'checkbox',
        className: 'tarefa-check',
        checked: item.feita ? true : null,
        onChange: () => {
          item.feita = !item.feita;
          salvarTarefas();
          renderizarTarefas();
        },
      });
      if (item.feita) chk.checked = true;

      frag.appendChild(
        el(
          'li',
          { className: item.feita ? 'tarefa-item feita' : 'tarefa-item' },
          chk,
          el('label', { className: 'tarefa-txt', for: checkId, text: item.texto }),
          el('button', {
            type: 'button',
            className: 'btn-rem-mini',
            'aria-label': `Remover ${item.texto}`,
            text: '×',
            onClick: () => {
              estado.tarefas = estado.tarefas.filter((t) => t.id !== item.id);
              salvarTarefas();
              renderizarTarefas();
            },
          })
        )
      );
    }
    listaTarefas.replaceChildren(frag);
  }

  if (formTarefa) {
    formTarefa.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const texto = (inputTarefa && inputTarefa.value.trim()) || '';
      if (!texto) return;
      estado.tarefas.unshift({
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        texto: texto.slice(0, 100),
        feita: false,
      });
      if (estado.tarefas.length > 40) estado.tarefas.length = 40;
      salvarTarefas();
      if (inputTarefa) inputTarefa.value = '';
      renderizarTarefas();
    });
  }

  if (btnLimparFeitas) {
    btnLimparFeitas.addEventListener('click', () => {
      estado.tarefas = estado.tarefas.filter((t) => !t.feita);
      salvarTarefas();
      renderizarTarefas();
    });
  }

  // =========================================================================
  // Módulo: Foco (Pomodoro 25/5 com aviso visual discreto, sem som obrigatório)
  // =========================================================================
  function definirModoFoco(modo) {
    const f = estado.foco;
    if (f.timer) { clearInterval(f.timer); f.timer = null; }
    f.rodando = false;
    f.fimMs = null;
    f.modo = modo === 'pausa' ? 'pausa' : 'foco';
    f.totalSeg = f.modo === 'pausa' ? PAUSA_SEGUNDOS : FOCO_SEGUNDOS;
    f.restanteSeg = f.totalSeg;
    f.aviso = 'Pronto';
    f.concluido = false;
    document.title = 'Workstation';
    renderizarFoco();
  }

  function tickFoco() {
    const f = estado.foco;
    if (!f.rodando || !f.fimMs) return;
    const restante = Math.max(0, Math.ceil((f.fimMs - Date.now()) / 1000));
    f.restanteSeg = restante;

    if (restante <= 0) {
      clearInterval(f.timer);
      f.timer = null;
      f.rodando = false;
      f.fimMs = null;
      f.concluido = true;

      if (f.modo === 'foco') {
        const hoje = hojeNoFuso(new Date(), FUSO);
        f.ciclosHoje += 1;
        salvarCiclosFoco(hoje, f.ciclosHoje);
        f.modo = 'pausa';
        f.totalSeg = PAUSA_SEGUNDOS;
        f.restanteSeg = PAUSA_SEGUNDOS;
        f.aviso = 'Ciclo concluído · pausa de 5m';
      } else {
        f.modo = 'foco';
        f.totalSeg = FOCO_SEGUNDOS;
        f.restanteSeg = FOCO_SEGUNDOS;
        f.aviso = 'Pausa encerrada · pronto';
      }
      document.title = 'Workstation';
      renderizarFoco();
      return;
    }

    document.title = `${formatarTempoFoco(restante)} · Workstation`;
    renderizarFoco();
  }

  function renderizarFoco() {
    const f = estado.foco;
    if (elFocoTempo) elFocoTempo.textContent = formatarTempoFoco(f.restanteSeg);
    if (elFocoAviso) {
      elFocoAviso.textContent = f.aviso;
      elFocoAviso.classList.toggle('concluido', Boolean(f.concluido));
    }
    if (elFocoCiclos) {
      elFocoCiclos.textContent = f.ciclosHoje === 1 ? '1 ciclo' : `${f.ciclosHoje} ciclos`;
    }
    if (btnFoco25) btnFoco25.setAttribute('aria-pressed', f.modo === 'foco' ? 'true' : 'false');
    if (btnPausa5) btnPausa5.setAttribute('aria-pressed', f.modo === 'pausa' ? 'true' : 'false');
    if (btnFocoIniciar) {
      btnFocoIniciar.textContent = f.rodando ? 'Pausar' : f.restanteSeg < f.totalSeg ? 'Retomar' : 'Iniciar';
    }
    if (elFocoProgresso) {
      const pct = f.totalSeg > 0 ? Math.min(100, Math.max(0, ((f.totalSeg - f.restanteSeg) / f.totalSeg) * 100)) : 0;
      elFocoProgresso.style.width = `${pct.toFixed(1)}%`;
    }
  }

  if (btnFoco25) btnFoco25.addEventListener('click', () => definirModoFoco('foco'));
  if (btnPausa5) btnPausa5.addEventListener('click', () => definirModoFoco('pausa'));
  if (btnFocoReset) btnFocoReset.addEventListener('click', () => definirModoFoco(estado.foco.modo));
  if (btnFocoIniciar) {
    btnFocoIniciar.addEventListener('click', () => {
      const f = estado.foco;
      if (f.rodando) {
        if (f.timer) { clearInterval(f.timer); f.timer = null; }
        f.rodando = false;
        f.fimMs = null;
        f.aviso = 'Pausado';
        document.title = 'Workstation';
        renderizarFoco();
        return;
      }
      f.rodando = true;
      f.concluido = false;
      f.aviso = f.modo === 'foco' ? 'Em foco' : 'Em pausa';
      f.fimMs = Date.now() + f.restanteSeg * 1000;
      f.timer = window.setInterval(tickFoco, 500);
      tickFoco();
    });
  }

  // =========================================================================
  // Módulo: Notas rápidas
  // =========================================================================
  let notasInicializadas = false;
  function inicializarNotas() {
    if (!elNotas || notasInicializadas) return;
    notasInicializadas = true;
    elNotas.value = lerStorage(CHAVE_NOTAS, '');

    let timerSalvar = null;
    elNotas.addEventListener('input', () => {
      if (elNotasStatus) elNotasStatus.textContent = 'salvando…';
      if (timerSalvar) clearTimeout(timerSalvar);
      timerSalvar = setTimeout(() => {
        gravarStorage(CHAVE_NOTAS, elNotas.value);
        if (elNotasStatus) elNotasStatus.textContent = 'salvo';
      }, 300);
    });

    if (btnNotasCopiar) {
      btnNotasCopiar.addEventListener('click', async () => {
        if (!elNotas.value) return;
        try {
          await navigator.clipboard.writeText(elNotas.value);
          if (elNotasStatus) elNotasStatus.textContent = 'copiado';
        } catch {
          if (elNotasStatus) elNotasStatus.textContent = 'erro ao copiar';
        }
      });
    }

    if (btnNotasLimpar) {
      btnNotasLimpar.addEventListener('click', () => {
        if (!elNotas.value) return;
        if (!estado.confirmandoLimparNotas) {
          estado.confirmandoLimparNotas = true;
          btnNotasLimpar.textContent = 'Confirmar?';
          estado.timerLimparNotas = setTimeout(() => {
            estado.confirmandoLimparNotas = false;
            btnNotasLimpar.textContent = 'Limpar';
          }, 4000);
          return;
        }
        clearTimeout(estado.timerLimparNotas);
        estado.confirmandoLimparNotas = false;
        btnNotasLimpar.textContent = 'Limpar';
        elNotas.value = '';
        gravarStorage(CHAVE_NOTAS, '');
        if (elNotasStatus) elNotasStatus.textContent = 'limpo';
      });
    }
  }

  // =========================================================================
  // Módulo: Prazos (Contagem regressiva)
  // =========================================================================
  if (btnToggleContForm && formContagem) {
    btnToggleContForm.addEventListener('click', () => {
      const abrindo = formContagem.hidden;
      formContagem.hidden = !abrindo;
      btnToggleContForm.setAttribute('aria-expanded', abrindo ? 'true' : 'false');
      btnToggleContForm.textContent = abrindo ? 'Fechar' : '+ Novo';
      if (abrindo && inputContNome) inputContNome.focus();
    });
  }

  function renderizarContagens() {
    if (!listaContagens) return;
    const hoje = hojeNoFuso(new Date(), FUSO);
    if (!estado.contagens.length) {
      listaContagens.replaceChildren(
        el('p', { className: 'mod-vazio', text: 'Clique em "+ Novo" para acompanhar um prazo.' })
      );
      return;
    }

    const ul = el('ul', { className: 'cont-lista' });
    estado.contagens.forEach((item, idx) => {
      const calc = calcularContagem(item.data, hoje);
      const p = parseChaveData(item.data);
      const dataFmt = p ? `${String(p.dia).padStart(2, '0')}/${String(p.mes).padStart(2, '0')}/${p.ano}` : item.data;
      const badgeTexto = !calc
        ? ''
        : calc.dias === 0
          ? 'HOJE'
          : calc.dias > 0
            ? `${calc.dias}d`
            : `${calc.dias}d`;

      ul.appendChild(
        el(
          'li',
          { className: 'cont-item' },
          el(
            'div',
            { className: 'cont-info' },
            el('b', { text: item.nome }),
            el('small', { text: dataFmt })
          ),
          el('span', {
            className: calc && calc.dias === 0 ? 'cont-dias hoje' : 'cont-dias',
            title: calc ? calc.texto : '',
            text: badgeTexto,
          }),
          el('button', {
            type: 'button',
            className: 'btn-rem-mini',
            'aria-label': `Remover ${item.nome}`,
            text: '×',
            onClick: () => {
              estado.contagens.splice(idx, 1);
              salvarContagens();
              renderizarContagens();
            },
          })
        )
      );
    });
    listaContagens.replaceChildren(ul);
  }

  if (formContagem) {
    formContagem.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const nome = (inputContNome && inputContNome.value.trim()) || '';
      const data = (inputContData && inputContData.value.trim()) || '';
      if (!nome || !parseChaveData(data)) return;
      estado.contagens.push({ nome: nome.slice(0, 60), data });
      estado.contagens.sort((a, b) => a.data.localeCompare(b.data));
      if (estado.contagens.length > 12) estado.contagens.length = 12;
      salvarContagens();
      if (inputContNome) inputContNome.value = '';
      if (inputContData) inputContData.value = '';
      formContagem.hidden = true;
      if (btnToggleContForm) {
        btnToggleContForm.setAttribute('aria-expanded', 'false');
        btnToggleContForm.textContent = '+ Novo';
      }
      renderizarContagens();
    });
  }

  // =========================================================================
  // Faixa compacta de Atalhos
  // =========================================================================
  function renderizarAtalhos() {
    if (!elAtalhos || elAtalhos.childElementCount > 0) return;
    const frag = document.createDocumentFragment();
    frag.appendChild(el('span', { className: 'atalhos-rotulo', text: 'Atalhos' }));
    for (const a of ATALHOS_PADRAO) {
      frag.appendChild(
        el(
          'a',
          {
            className: 'atalho-pill',
            href: a.url,
            target: a.interno ? null : '_blank',
            rel: a.interno ? null : 'noopener noreferrer',
          },
          criarIcone(a.icone, 'ico ico-sm'),
          el('span', { text: a.nome })
        )
      );
    }
    elAtalhos.replaceChildren(frag);
  }

  // =========================================================================
  // Sites (atalhos para tudo que é meu) e Acessos (Cloudflare)
  // =========================================================================
  const nomeCurto = (nome) => String(nome).split(' · ')[0];

  function renderizarSites() {
    const raiz = $('modSites');
    const abas = $('sitesAbas');
    if (!raiz || !abas || raiz.dataset.pronto) return;
    raiz.dataset.pronto = '1';
    const metaTotal = $('sitesTotal');
    if (metaTotal) metaTotal.textContent = String(GRUPOS.reduce((n, g) => n + g.itens.length, 0));

    const rotulos = { 'Clientes da Vetor': 'Clientes', 'Vetor Solutions': 'Vetor', 'Jogos e projetos de fã': 'Jogos' };
    let ativa = lerStorage(CHAVE_SITES_ABA, GRUPOS[0].titulo);
    if (!GRUPOS.some((g) => g.titulo === ativa)) ativa = GRUPOS[0].titulo;

    function desenhar() {
      for (const b of abas.children) b.setAttribute('aria-pressed', String(b.dataset.grupo === ativa));
      const g = GRUPOS.find((x) => x.titulo === ativa) || GRUPOS[0];
      const frag = document.createDocumentFragment();
      for (const i of g.itens) {
        const fora = i.estado === 'fora';
        const chip = el('span', { className: 'site-chip', dataset: { estado: i.estado } });
        chip.appendChild(
          el(
            'a',
            {
              className: 'site-link',
              href: fora ? null : i.site,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: i.nome + (fora ? ' (fora do ar)' : ''),
              'aria-disabled': fora ? 'true' : null,
            },
            el('i', { className: 'site-ponto', 'aria-hidden': 'true' }),
            el('span', { text: nomeCurto(i.nome) })
          )
        );
        if (i.admin && /^https:\/\//.test(i.admin)) {
          chip.appendChild(
            el(
              'a',
              {
                className: 'site-adm',
                href: i.admin,
                target: '_blank',
                rel: 'noopener noreferrer',
                title: 'Painel: ' + (i.adminRotulo || nomeCurto(i.nome)),
                'aria-label': 'Abrir o painel de ' + nomeCurto(i.nome),
              },
              criarIcone('painel', 'ico ico-xs')
            )
          );
        }
        frag.appendChild(chip);
      }
      $('sitesGrade').replaceChildren(frag);
    }

    const fragAbas = document.createDocumentFragment();
    for (const g of GRUPOS) {
      fragAbas.appendChild(
        el('button', {
          className: 'sites-aba',
          type: 'button',
          text: rotulos[g.titulo] || g.titulo,
          dataset: { grupo: g.titulo },
          'aria-pressed': 'false',
          onclick: () => {
            ativa = g.titulo;
            gravarStorage(CHAVE_SITES_ABA, ativa);
            desenhar();
          },
        })
      );
    }
    abas.replaceChildren(fragAbas);
    desenhar();
  }

  // Caminho do site -> nome curto (a partir da própria lista de Meus sites).
  const MAPA_CAMINHOS = (() => {
    const m = [];
    for (const g of GRUPOS) {
      for (const i of g.itens) {
        for (const u of [i.site, i.admin]) {
          try {
            const url = new URL(u);
            if (url.hostname === 'vetorsolutions.dev.br') m.push([url.pathname, nomeCurto(i.nome)]);
          } catch { /* sem endereço */ }
        }
      }
    }
    return m.sort((a, b) => b[0].length - a[0].length);
  })();

  function nomeDoCaminho(path) {
    const p = String(path || '/');
    const norm = p.endsWith('/') ? p : p + '/';
    for (const [pref, nome] of MAPA_CAMINHOS) {
      if (pref === '/' ? norm === '/' : norm.startsWith(pref)) return nome;
    }
    return p;
  }

  const fmtNum = (n) => Number(n || 0).toLocaleString('pt-BR');

  const PERIODOS_AC = [['1h', '1h'], ['24h', '24h'], ['7d', '7d'], ['all', 'Tudo']];
  let acDados = null;
  let acPeriodo = '24h';
  try { const g = localStorage.getItem(CHAVE_ACESSOS_PER); if (PERIODOS_AC.some(([k]) => k === g)) acPeriodo = g; } catch { /* sem armazenamento */ }

  function desenharAcessos() {
    const j = acDados && acDados.periods && acDados.periods[acPeriodo];
    if (!j) return;
    document.querySelectorAll('#acBotoes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.per === acPeriodo)));
    // Soma as páginas com o mesmo nome (ex.: /cartao e /cartao/).
    const juntas = new Map();
    for (const p of j.paths || []) {
      const nome = nomeDoCaminho(p.path);
      juntas.set(nome, (juntas.get(nome) || 0) + (p.views || 0));
    }
    const lista = [...juntas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maior = lista.length ? lista[0][1] : 1;
    const frag = document.createDocumentFragment();
    for (const [nome, views] of lista) {
      frag.appendChild(
        el(
          'li',
          { className: 'ac-item' },
          el('span', { className: 'ac-nome', text: nome, title: nome }),
          el('span', { className: 'ac-barra', 'aria-hidden': 'true' }, el('i', { style: { width: Math.max(6, Math.round((views / maior) * 100)) + '%' } })),
          el('b', { className: 'ac-n', text: fmtNum(views) })
        )
      );
    }
    $('acLista').replaceChildren(frag);
    if (!lista.length) $('acLista').appendChild(el('li', { className: 'ac-vazio', text: 'Sem páginas no período.' }));
    const st = $('acStatus');
    st.textContent = fmtNum(j.visits) + ' vis · ' + fmtNum(j.views) + ' págs';
    st.title = (j.label || '') + ' · Cloudflare Web Analytics, só pessoas (sem robôs), lido às ' + (acDados.readAtLabel ? String(acDados.readAtLabel).split(' ').pop() : formatarHoraMinuto(new Date()));
    st.dataset.erro = '';
  }

  function iniciarBotoesAcessos() {
    const caixa = $('acBotoes');
    if (!caixa || caixa.childElementCount) return;
    for (const [k, rot] of PERIODOS_AC) {
      const b = el('button', { type: 'button', className: 'ac-btn', text: rot });
      b.dataset.per = k;
      b.addEventListener('click', () => {
        acPeriodo = k;
        try { localStorage.setItem(CHAVE_ACESSOS_PER, k); } catch { /* ok */ }
        desenharAcessos();
      });
      caixa.appendChild(b);
    }
  }

  async function carregarAcessos() {
    const status = $('acStatus');
    if (!status) return;
    iniciarBotoesAcessos();
    if (modoDemo) {
      const cam = [{ path: '/', views: 38 }, { path: '/portfolio/', views: 21 }, { path: '/diferreira/', views: 17 }, { path: '/orcamento/', views: 12 }, { path: '/hallum/', views: 8 }];
      const per = (f, v) => ({ label: 'demo', visits: Math.round(41 * f), views: Math.round(96 * f), paths: cam.map((c) => ({ ...c, views: Math.round(c.views * f) })) , v });
      acDados = { readAtLabel: '— 10:00', periods: { '1h': per(0.1), '24h': per(1), '7d': per(4.5), all: per(7) } };
      desenharAcessos();
      return;
    }
    try {
      const ctl = new AbortController();
      const t = window.setTimeout(() => ctl.abort(), 12000);
      const r = await fetch(URL_ACESSOS, { signal: ctl.signal, cache: 'no-store' });
      window.clearTimeout(t);
      const j = await r.json();
      if (!j || !j.ok || !j.periods) throw new Error('resposta');
      acDados = j;
      desenharAcessos();
    } catch {
      status.textContent = 'sem leitura agora';
      status.dataset.erro = '1';
    }
  }

  function renderizarTudo() {
    renderizarMes();
    renderizarDia();
    renderizarResumo();
    renderizarContagens();
  }

  // Inicialização
  if (modoDemo || estado.token) {
    mostrarApp();
  } else if (!API) {
    mostrarLogin('A agenda ainda não está ligada. A página fica fechada até isso.');
    if (btnEntrar) btnEntrar.disabled = true;
    if (inputSenha) inputSenha.disabled = true;
  } else {
    mostrarLogin();
  }
}
