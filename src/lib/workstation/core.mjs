// Lógica pura da Workstation pessoal (sem DOM, sem rede, testável em Node)

export const VERSAO = 'v0.8.6';
export const FUSO = 'America/Sao_Paulo';

export const AGENDAS = [
  { id: 'principal', rotulo: 'Principal', nomeGoogle: null, cor: '#dbeafe', acento: '#2563eb' },
  { id: 'tarefas', rotulo: 'Tarefas', nomeGoogle: 'Tarefas', cor: '#dcfce7', acento: '#16a34a' },
  { id: 'sauna', rotulo: 'Sauna', nomeGoogle: 'Sauna', cor: '#ffedd5', acento: '#ea580c' },
  { id: 's4', rotulo: 'S4', nomeGoogle: 'S4/CCav', cor: '#f3e8ff', acento: '#9333ea' },
  { id: 's1', rotulo: 'S1', nomeGoogle: 'S1/CCav', cor: '#fef3c7', acento: '#d97706' },
  { id: 'qtq', rotulo: 'QTQ', nomeGoogle: 'QTQ', cor: '#e2e8f0', acento: '#475569' },
];

export const MAPA_AGENDAS = Object.fromEntries(AGENDAS.map((a) => [a.id, a]));

export const DIAS_SEMANA_CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const MESES_PT = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const fmtPartesPadrao = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Escapa caracteres especiais de HTML. */
export function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Formata (ano, mes, dia) em chave civil YYYY-MM-DD. */
export function chaveData(ano, mes, dia) {
  return `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Faz parse de chave civil YYYY-MM-DD. Retorna null se inválida. */
export function parseChaveData(chave) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(chave ?? '').trim());
  if (!m) return null;
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  const teste = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    teste.getUTCFullYear() !== ano ||
    teste.getUTCMonth() + 1 !== mes ||
    teste.getUTCDate() !== dia
  ) {
    return null;
  }
  return { ano, mes, dia };
}

const fmtPartesCache = new Map();
const partesCache = new Map();

function obterFmtPartes(fuso) {
  if (fuso === FUSO) return fmtPartesPadrao;
  let fmt = fmtPartesCache.get(fuso);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: fuso,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    fmtPartesCache.set(fuso, fmt);
  }
  return fmt;
}

/** Extrai componentes de data/hora de um Date ou ISO no fuso especificado (com cache). */
export function partesNoFuso(data, fuso = FUSO) {
  const d = data instanceof Date ? data : new Date(data);
  const ts = d.getTime();
  if (Number.isNaN(ts)) return null;
  const cacheKey = `${fuso}|${ts}`;
  const hit = partesCache.get(cacheKey);
  if (hit) return hit;
  const fmt = obterFmtPartes(fuso);
  const map = {};
  for (const parte of fmt.formatToParts(d)) {
    if (parte.type !== 'literal') map[parte.type] = Number(parte.value);
  }
  const hora = map.hour === 24 ? 0 : map.hour;
  const res = {
    ano: map.year,
    mes: map.month,
    dia: map.day,
    hora,
    minuto: map.minute,
    segundo: map.second,
    chave: chaveData(map.year, map.month, map.day),
  };
  if (partesCache.size > 800) partesCache.clear();
  partesCache.set(cacheKey, res);
  return res;
}

/** Retorna a chave YYYY-MM-DD correspondente a "agora" no fuso de São Paulo. */
export function hojeNoFuso(agora = new Date(), fuso = FUSO) {
  const p = partesNoFuso(agora, fuso);
  return p ? p.chave : chaveData(agora.getFullYear(), agora.getMonth() + 1, agora.getDate());
}

/** Soma `delta` dias a uma chave YYYY-MM-DD (aritmética civil UTC). */
export function somarDias(chave, delta) {
  const p = parseChaveData(chave);
  if (!p) return null;
  const u = new Date(Date.UTC(p.ano, p.mes - 1, p.dia + delta));
  return chaveData(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate());
}

/** Diferença em dias civis (chaveB - chaveA). */
export function diferencaDias(chaveA, chaveB) {
  const a = parseChaveData(chaveA);
  const b = parseChaveData(chaveB);
  if (!a || !b) return 0;
  const msA = Date.UTC(a.ano, a.mes - 1, a.dia);
  const msB = Date.UTC(b.ano, b.mes - 1, b.dia);
  return Math.round((msB - msA) / 86400000);
}

/** Dia da semana com segunda = 0 e domingo = 6. */
export function diaDaSemanaSeg0(chave) {
  const p = parseChaveData(chave);
  if (!p) return 0;
  const dow = new Date(Date.UTC(p.ano, p.mes - 1, p.dia)).getUTCDay();
  return (dow + 6) % 7;
}

/** Avança ou recua meses a partir de (ano, mes 1..12). */
export function mudarMes(ano, mes, deltaMeses) {
  const u = new Date(Date.UTC(ano, mes - 1 + deltaMeses, 1));
  return { ano: u.getUTCFullYear(), mes: u.getUTCMonth() + 1 };
}

/**
 * Gera a grade de 6 semanas (42 dias), de segunda a domingo, para um mês.
 */
export function gerarGradeMes(ano, mes) {
  const primeiro = chaveData(ano, mes, 1);
  const desloc = diaDaSemanaSeg0(primeiro);
  const inicioGrade = somarDias(primeiro, -desloc);
  const celulas = [];
  for (let i = 0; i < 42; i++) {
    const chave = somarDias(inicioGrade, i);
    const p = parseChaveData(chave);
    celulas.push({
      chave,
      ano: p.ano,
      mes: p.mes,
      dia: p.dia,
      foraDoMes: p.ano !== ano || p.mes !== mes,
    });
  }
  return {
    ano,
    mes,
    inicio: celulas[0].chave,
    fim: celulas[41].chave,
    celulas,
  };
}

/** Formata minutos desde 00:00 em HH:MM. */
export function formatarMinutos(min) {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(min)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Título do mês em português (ex.: "Dezembro 2026"). */
export function tituloMes(ano, mes) {
  const nome = MESES_PT[mes - 1] || '';
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${ano}`;
}

/** Rótulo legível para um dia civil (ex.: "Sex, 11 dez"). */
export function tituloDia(chave, hojeChave = null) {
  const p = parseChaveData(chave);
  if (!p) return String(chave ?? '');
  const sem = DIAS_SEMANA_CURTO[diaDaSemanaSeg0(chave)];
  const mesCurto = (MESES_PT[p.mes - 1] || '').slice(0, 3);
  const base = `${sem}, ${p.dia} ${mesCurto}`;
  if (hojeChave && chave === hojeChave) return `Hoje · ${base}`;
  if (hojeChave && chave === somarDias(hojeChave, 1)) return `Amanhã · ${base}`;
  if (hojeChave && chave === somarDias(hojeChave, -1)) return `Ontem · ${base}`;
  return base;
}

/**
 * Normaliza um evento para cálculo em fuso America/Sao_Paulo.
 * Para diaInteiro, aceita `YYYY-MM-DD` (fim exclusivo) ou ISO.
 */
function normalizarEvento(ev, fuso = FUSO) {
  if (!ev || !ev.inicio) return null;
  const agenda = MAPA_AGENDAS[ev.agenda] ? ev.agenda : 'principal';
  const titulo = String(ev.titulo ?? '(Sem título)').trim() || '(Sem título)';
  const local = ev.local ? String(ev.local).trim() : '';

  if (ev.diaInteiro) {
    const iniStr = String(ev.inicio).trim();
    const fimStr = ev.fim ? String(ev.fim).trim() : '';
    const iniChave = parseChaveData(iniStr)
      ? iniStr
      : partesNoFuso(iniStr, fuso)?.chave;
    if (!iniChave) return null;

    let fimExclusivo = null;
    if (fimStr) {
      fimExclusivo = parseChaveData(fimStr)
        ? fimStr
        : partesNoFuso(fimStr, fuso)?.chave;
    }
    if (!fimExclusivo || fimExclusivo <= iniChave) {
      fimExclusivo = somarDias(iniChave, 1);
    }
    return {
      id: String(ev.id ?? `${agenda}-${iniChave}-${titulo}`),
      agenda,
      titulo,
      local,
      diaInteiro: true,
      iniChave,
      fimExclusivo,
      original: ev,
    };
  }

  const pi = partesNoFuso(ev.inicio, fuso);
  if (!pi) return null;
  const pf = ev.fim ? partesNoFuso(ev.fim, fuso) : null;
  const iniMs = new Date(ev.inicio).getTime();
  const fimMsRaw = ev.fim ? new Date(ev.fim).getTime() : NaN;
  const fimMs = Number.isNaN(fimMsRaw) || fimMsRaw < iniMs ? iniMs + 30 * 60000 : fimMsRaw;
  const pfReal = pf && !Number.isNaN(fimMsRaw) && fimMsRaw >= iniMs ? pf : partesNoFuso(new Date(fimMs), fuso);

  return {
    id: String(ev.id ?? `${agenda}-${ev.inicio}-${titulo}`),
    agenda,
    titulo,
    local,
    diaInteiro: false,
    iniChave: pi.chave,
    iniMin: pi.hora * 60 + pi.minuto,
    fimChave: pfReal.chave,
    fimMin: pfReal.hora * 60 + pfReal.minuto,
    iniMs,
    fimMs,
    original: ev,
  };
}

/**
 * Recorta a lista de eventos para um dia civil específico (`diaChave`).
 * Separa em `diaInteiro` e `horarios` (já ordenados e com tratamento de travessia de meia-noite).
 */
export function eventosDoDia(eventos, diaChave, agendasAtivas = null, fuso = FUSO) {
  const diaInteiro = [];
  const horarios = [];

  for (const bruto of eventos || []) {
    const ev = normalizarEvento(bruto, fuso);
    if (!ev) continue;
    if (agendasAtivas && !agendasAtivas.has(ev.agenda)) continue;

    if (ev.diaInteiro) {
      if (diaChave >= ev.iniChave && diaChave < ev.fimExclusivo) {
        diaInteiro.push({
          id: ev.id,
          agenda: ev.agenda,
          titulo: ev.titulo,
          local: ev.local,
          diaInteiro: true,
          inicioChave: ev.iniChave,
          fimExclusivo: ev.fimExclusivo,
        });
      }
      continue;
    }

    // Evento com horário: verifica se toca diaChave
    if (diaChave < ev.iniChave || diaChave > ev.fimChave) continue;

    // Se termina exatamente às 00:00 de fimChave (e começou antes), não pertence a fimChave
    if (ev.fimChave > ev.iniChave && diaChave === ev.fimChave && ev.fimMin === 0) {
      continue;
    }

    let minInicio;
    let minFim;
    let continuaAntes = false;
    let continuaDepois = false;

    if (ev.iniChave === ev.fimChave) {
      minInicio = ev.iniMin;
      minFim = Math.max(ev.iniMin + 15, ev.fimMin);
    } else if (diaChave === ev.iniChave) {
      minInicio = ev.iniMin;
      minFim = 24 * 60;
      continuaDepois = !(ev.fimChave === somarDias(ev.iniChave, 1) && ev.fimMin === 0);
    } else if (diaChave === ev.fimChave) {
      minInicio = 0;
      minFim = Math.max(15, ev.fimMin);
      continuaAntes = true;
    } else {
      // Dia intermediário de um evento multi-dia com horário
      minInicio = 0;
      minFim = 24 * 60;
      continuaAntes = true;
      continuaDepois = true;
    }

    const faixaTexto = `${continuaAntes ? '← ' : ''}${formatarMinutos(minInicio)}–${formatarMinutos(minFim)}${continuaDepois ? ' →' : ''}`;

    horarios.push({
      id: ev.id,
      agenda: ev.agenda,
      titulo: ev.titulo,
      local: ev.local,
      diaInteiro: false,
      minInicio,
      minFim,
      continuaAntes,
      continuaDepois,
      faixaTexto,
      iniMs: ev.iniMs,
      fimMs: ev.fimMs,
    });
  }

  diaInteiro.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  horarios.sort((a, b) => a.minInicio - b.minInicio || b.minFim - a.minFim || a.titulo.localeCompare(b.titulo, 'pt-BR'));

  return {
    diaInteiro,
    horarios: posicionarBlocosDia(horarios),
  };
}

/**
 * Calcula colunas (col, totalCols) para eventos sobrepostos no painel do dia.
 */
export function posicionarBlocosDia(blocos) {
  if (!blocos.length) return [];
  const ordenados = [...blocos].sort(
    (a, b) => a.minInicio - b.minInicio || b.minFim - a.minFim
  );

  // Agrupa em clusters de sobreposição
  const clusters = [];
  let clusterAtual = [];
  let fimCluster = -1;

  for (const b of ordenados) {
    if (!clusterAtual.length || b.minInicio < fimCluster) {
      clusterAtual.push(b);
      fimCluster = Math.max(fimCluster, b.minFim);
    } else {
      clusters.push(clusterAtual);
      clusterAtual = [b];
      fimCluster = b.minFim;
    }
  }
  if (clusterAtual.length) clusters.push(clusterAtual);

  const resultado = [];
  for (const cluster of clusters) {
    const finaisPorColuna = [];
    const alocados = [];
    for (const item of cluster) {
      let col = finaisPorColuna.findIndex((fim) => fim <= item.minInicio);
      if (col === -1) {
        col = finaisPorColuna.length;
        finaisPorColuna.push(item.minFim);
      } else {
        finaisPorColuna[col] = item.minFim;
      }
      alocados.push({ ...item, col });
    }
    const totalCols = Math.max(1, finaisPorColuna.length);
    for (const a of alocados) {
      resultado.push({ ...a, totalCols });
    }
  }
  return resultado;
}

/**
 * Mapeia os eventos por dia para todas as 42 células de uma grade mensal.
 */
export function eventosPorDiaNaGrade(eventos, grade, agendasAtivas = null, fuso = FUSO) {
  const mapa = Object.create(null);
  for (const cel of grade.celulas) {
    const { diaInteiro, horarios } = eventosDoDia(eventos, cel.chave, agendasAtivas, fuso);
    mapa[cel.chave] = [...diaInteiro, ...horarios];
  }
  return mapa;
}

/**
 * Calcula a faixa de horas visível no painel do dia para caber sem rolagem sempre que possível.
 * Com eventos: da primeira atividade (-1h) até a última (+1h), com janela mínima de 10h e incluindo horaAtual quando fornecida.
 * Sem eventos: janela compacta (padrão 07h–20h, expandida para incluir horaAtual se for hoje).
 */
export function faixaHorasDia(horarios, opcoes = {}) {
  const opts = typeof opcoes === 'number'
    ? { horaPadraoInicio: opcoes, horaPadraoFim: arguments[2] ?? 21 }
    : (opcoes || {});

  const padIni = Number.isInteger(opts.horaPadraoInicio) ? opts.horaPadraoInicio : 7;
  const padFim = Number.isInteger(opts.horaPadraoFim) ? opts.horaPadraoFim : 20;
  const minJanela = Number.isInteger(opts.minHoras) ? opts.minHoras : 10;
  const horaAtual = Number.isInteger(opts.horaAtual) ? Math.max(0, Math.min(23, opts.horaAtual)) : null;

  const lista = horarios || [];
  let inicio;
  let fim;

  if (!lista.length) {
    inicio = padIni;
    fim = padFim;
    if (horaAtual !== null) {
      if (horaAtual < inicio) inicio = Math.max(0, horaAtual - 1);
      if (horaAtual > fim) fim = Math.min(23, horaAtual);
    }
    return { inicio, fim };
  }

  let menorHora = 23;
  let maiorHora = 0;
  for (const h of lista) {
    const hIni = Math.max(0, Math.floor(h.minInicio / 60));
    const hFim = Math.min(23, Math.max(hIni, Math.ceil(h.minFim / 60) - 1));
    if (hIni < menorHora) menorHora = hIni;
    if (hFim > maiorHora) maiorHora = hFim;
  }

  inicio = Math.max(0, menorHora - 1);
  fim = Math.min(23, maiorHora + 1);

  if (horaAtual !== null) {
    if (horaAtual < inicio) inicio = Math.max(0, horaAtual);
    if (horaAtual > fim) fim = Math.min(23, horaAtual);
  }

  // Garante janela mínima equilibrada para manter proporção confortável na grade
  while (fim - inicio + 1 < minJanela && (inicio > 0 || fim < 23)) {
    if (fim < Math.max(padFim, 19) && fim < 23) {
      fim += 1;
    } else if (inicio > Math.min(padIni, 8) && inicio > 0) {
      inicio -= 1;
    } else if (fim < 23) {
      fim += 1;
    } else if (inicio > 0) {
      inicio -= 1;
    } else {
      break;
    }
  }

  return { inicio, fim };
}

/** Saudação curta conforme a hora do dia (0..23). */
export function saudacaoPorHora(hora) {
  const h = Number(hora);
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/**
 * Gera um resumo inteligente do dia atual: saudação, contagem de eventos,
 * estado atual ("Agora: ..." / "Livre até HH:MM" / "Dia livre") e próximos compromissos.
 */
export function resumoDoDia(eventos, agora = new Date(), agendasAtivas = null, fuso = FUSO) {
  const pAgora = partesNoFuso(agora, fuso);
  const hoje = pAgora.chave;
  const minAgora = pAgora.hora * 60 + pAgora.minuto;
  const dHoje = eventosDoDia(eventos, hoje, agendasAtivas, fuso);
  const prox = proximosCompromissos(eventos, agora, agendasAtivas, fuso);

  const totalHoje = dHoje.diaInteiro.length + dHoje.horarios.length;
  const emAndamento = dHoje.horarios.find((e) => e.minInicio <= minAgora && e.minFim > minAgora) || null;
  const proximoHoje = dHoje.horarios.find((e) => e.minInicio > minAgora) || null;

  let statusTexto;
  let statusTipo = 'livre';
  if (emAndamento) {
    statusTexto = `Agora: ${emAndamento.titulo} (até ${formatarMinutos(emAndamento.minFim)})`;
    statusTipo = 'ocupado';
  } else if (proximoHoje) {
    statusTexto = `Livre até ${formatarMinutos(proximoHoje.minInicio)}`;
    statusTipo = 'proximo';
  } else if (totalHoje === 0) {
    statusTexto = 'Dia livre';
    statusTipo = 'livre';
  } else {
    statusTexto = 'Resto do dia livre';
    statusTipo = 'livre';
  }

  return {
    saudacao: saudacaoPorHora(pAgora.hora),
    totalHoje,
    restantesHoje: prox.hoje.length,
    emAndamento,
    proximoHoje,
    statusTexto,
    statusTipo,
    proximosHoje: prox.hoje,
    proximosAmanha: prox.amanha,
  };
}

/** Formata segundos em MM:SS para o temporizador de foco. */
export function formatarTempoFoco(segundos) {
  const total = Math.max(0, Math.round(Number(segundos) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Traduz código WMO da Open-Meteo para descrição em português e ícone semântico. */
export function interpretarCodigoClima(codigo, ehDia = 1) {
  const c = Number(codigo);
  if (c === 0) return { texto: 'Céu limpo', icone: ehDia ? 'sol' : 'lua' };
  if (c === 1) return { texto: 'Predominantemente limpo', icone: ehDia ? 'sol' : 'lua' };
  if (c === 2) return { texto: 'Parcialmente nublado', icone: 'parcial' };
  if (c === 3) return { texto: 'Nublado', icone: 'nublado' };
  if (c === 45 || c === 48) return { texto: 'Neblina', icone: 'neblina' };
  if (c >= 51 && c <= 57) return { texto: 'Garoa', icone: 'chuva' };
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return { texto: 'Chuva', icone: 'chuva' };
  if (c >= 71 && c <= 77) return { texto: 'Neve', icone: 'nublado' };
  if (c >= 95 && c <= 99) return { texto: 'Tempestade', icone: 'tempestade' };
  return { texto: 'Tempo variável', icone: 'parcial' };
}

/**
 * Lista próximos compromissos de hoje (ainda não terminados) e de amanhã.
 */
export function proximosCompromissos(eventos, agora = new Date(), agendasAtivas = null, fuso = FUSO) {
  const pAgora = partesNoFuso(agora, fuso);
  const hoje = pAgora.chave;
  const amanha = somarDias(hoje, 1);
  const minAgora = pAgora.hora * 60 + pAgora.minuto;

  const dHoje = eventosDoDia(eventos, hoje, agendasAtivas, fuso);
  const dAmanha = eventosDoDia(eventos, amanha, agendasAtivas, fuso);

  const hojeRestantes = [
    ...dHoje.diaInteiro.map((e) => ({ ...e, diaChave: hoje, rotuloDia: 'Hoje', horario: 'Dia todo' })),
    ...dHoje.horarios
      .filter((e) => e.minFim > minAgora)
      .map((e) => ({ ...e, diaChave: hoje, rotuloDia: 'Hoje', horario: e.faixaTexto })),
  ];

  const amanhaLista = [
    ...dAmanha.diaInteiro.map((e) => ({ ...e, diaChave: amanha, rotuloDia: 'Amanhã', horario: 'Dia todo' })),
    ...dAmanha.horarios.map((e) => ({ ...e, diaChave: amanha, rotuloDia: 'Amanhã', horario: e.faixaTexto })),
  ];

  return {
    hoje: hojeRestantes,
    amanha: amanhaLista,
  };
}

/**
 * Calcula o texto e os dias restantes de uma contagem regressiva.
 */
export function calcularContagem(dataAlvoChave, hojeChave) {
  if (!parseChaveData(dataAlvoChave) || !parseChaveData(hojeChave)) return null;
  const dias = diferencaDias(hojeChave, dataAlvoChave);
  if (dias === 0) return { dias: 0, texto: 'É hoje' };
  if (dias === 1) return { dias: 1, texto: 'Falta 1 dia' };
  if (dias > 1) return { dias, texto: `Faltam ${dias} dias` };
  const passados = Math.abs(dias);
  return { dias, texto: passados === 1 ? 'Há 1 dia' : `Há ${passados} dias` };
}

/**
 * Gera eventos fictícios relativos a uma data de referência para o modo demonstração.
 */
export function gerarEventosDemo(hojeChave) {
  const d = (offset) => somarDias(hojeChave, offset);
  const iso = (offset, horaMin) => `${d(offset)}T${horaMin}:00-03:00`;

  return [
    {
      id: 'demo-1',
      agenda: 's4',
      titulo: 'Reunião de logística S4',
      inicio: iso(0, '08:30'),
      fim: iso(0, '09:45'),
      diaInteiro: false,
      local: 'Sala de operações',
    },
    {
      id: 'demo-2',
      agenda: 'principal',
      titulo: 'Revisão de entregas da semana',
      inicio: iso(0, '09:15'),
      fim: iso(0, '10:30'),
      diaInteiro: false,
      local: '',
    },
    {
      id: 'demo-3',
      agenda: 'tarefas',
      titulo: 'Conferir planilhas de controle',
      inicio: iso(0, '14:00'),
      fim: iso(0, '15:30'),
      diaInteiro: false,
      local: '',
    },
    {
      id: 'demo-4',
      agenda: 'sauna',
      titulo: 'Sauna',
      inicio: iso(0, '18:30'),
      fim: iso(0, '19:45'),
      diaInteiro: false,
      local: 'Clube',
    },
    {
      id: 'demo-5',
      agenda: 'qtq',
      titulo: 'Escala de serviço (exemplo)',
      inicio: d(0),
      fim: d(1),
      diaInteiro: true,
      local: '',
    },
    {
      id: 'demo-6',
      agenda: 's1',
      titulo: 'Despacho administrativo S1',
      inicio: iso(1, '09:00'),
      fim: iso(1, '10:30'),
      diaInteiro: false,
      local: 'Seção de pessoal',
    },
    {
      id: 'demo-7',
      agenda: 'principal',
      titulo: 'Treino físico',
      inicio: iso(1, '06:30'),
      fim: iso(1, '07:30'),
      diaInteiro: false,
      local: '',
    },
    {
      id: 'demo-8',
      agenda: 'tarefas',
      titulo: 'Fechar pendências do mês',
      inicio: d(2),
      fim: d(4),
      diaInteiro: true,
      local: '',
    },
    {
      id: 'demo-9',
      agenda: 's4',
      titulo: 'Inspeção de material',
      inicio: iso(2, '10:00'),
      fim: iso(2, '12:00'),
      diaInteiro: false,
      local: 'Reserva',
    },
    {
      id: 'demo-10',
      agenda: 'qtq',
      titulo: 'Atividade noturna (atravessa meia-noite)',
      inicio: iso(3, '22:00'),
      fim: iso(4, '01:30'),
      diaInteiro: false,
      local: 'Campo',
    },
    {
      id: 'demo-11',
      agenda: 'sauna',
      titulo: 'Sauna',
      inicio: iso(-2, '18:30'),
      fim: iso(-2, '19:45'),
      diaInteiro: false,
      local: 'Clube',
    },
    {
      id: 'demo-12',
      agenda: 's1',
      titulo: 'Reunião de alinhamento S1',
      inicio: iso(5, '13:30'),
      fim: iso(5, '15:00'),
      diaInteiro: false,
      local: '',
    },
    {
      id: 'demo-13',
      agenda: 'principal',
      titulo: 'Revisão mensal',
      inicio: iso(7, '16:00'),
      fim: iso(7, '17:30'),
      diaInteiro: false,
      local: '',
    },
  ];
}

/** Tarefas de exemplo exibidas apenas no modo demonstração quando não há tarefas salvas. */
export function gerarTarefasDemo() {
  return [
    { id: 'demo-t1', texto: 'Revisar planejamento semanal', feita: false },
    { id: 'demo-t2', texto: 'Conferir material de instrução', feita: false },
    { id: 'demo-t3', texto: 'Responder pendências da manhã', feita: true },
  ];
}

/** Contagens regressivas de exemplo exibidas apenas no modo demonstração quando a lista está vazia. */
export function gerarContagensDemo(hojeChave) {
  return [
    { nome: 'Entrega de etapa (exemplo)', data: somarDias(hojeChave, 9) },
    { nome: 'Revisão mensal (exemplo)', data: somarDias(hojeChave, 21) },
  ];
}
