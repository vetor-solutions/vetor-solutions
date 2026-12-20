// Suíte de testes offline da Workstation pessoal
// Execução: node scripts/teste-workstation.mjs (após `npm run build`)

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import {
  AGENDAS,
  FUSO,
  VERSAO,
  calcularContagem,
  diaDaSemanaSeg0,
  diferencaDias,
  escaparHtml,
  eventosDoDia,
  eventosPorDiaNaGrade,
  faixaHorasDia,
  formatarTempoFoco,
  gerarContagensDemo,
  gerarEventosDemo,
  gerarGradeMes,
  gerarTarefasDemo,
  interpretarCodigoClima,
  mudarMes,
  partesNoFuso,
  posicionarBlocosDia,
  proximosCompromissos,
  resumoDoDia,
  saudacaoPorHora,
  somarDias,
} from '../src/lib/workstation/core.mjs';
import {
  ALTURA_ALASKA,
  CHAVE_ALASKA,
  LARGURA_ALASKA,
  PALETA_ALASKA,
  QUADROS_ALASKA,
  gerarCaminhosAlaska,
  gerarRetangulosAlaska,
  pintarAlaska,
} from '../src/lib/workstation/gata.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoDir = path.resolve(__dirname, '..');
const distDir = path.join(repoDir, 'dist');
const slug = 'workstation-k7m4r';
const codeGsCandidatos = [
  path.resolve(repoDir, '..', 'apps-script', 'workstation-pessoal', 'Code.gs'),
  path.resolve(repoDir, '..', '..', '..', 'Pessoais', 'Workstation Pessoal', 'apps-script', 'workstation-pessoal', 'Code.gs'),
];
const codeGsPath = codeGsCandidatos.find((c) => fs.existsSync(c)) || codeGsCandidatos[0];

function listarArquivos(dir, extensao, acumulador = []) {
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const cheio = path.join(dir, entrada.name);
    if (entrada.isDirectory()) {
      listarArquivos(cheio, extensao, acumulador);
    } else if (!extensao || entrada.name.endsWith(extensao)) {
      acumulador.push(cheio);
    }
  }
  return acumulador;
}

function carregarContextoCodeGs() {
  const fonte = fs.readFileSync(codeGsPath, 'utf8');
  const contexto = {
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    RegExp,
    Error,
    JSON,
    Logger: { log() {} },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest(_alg, texto) {
        const buf = crypto.createHash('sha256').update(String(texto), 'utf8').digest();
        // Apps Script devolve array de bytes assinados (-128..127)
        return Array.from(buf, (b) => (b > 127 ? b - 256 : b));
      },
      getUuid() {
        return crypto.randomUUID();
      },
    },
  };
  vm.createContext(contexto);
  vm.runInContext(fonte, contexto, { filename: 'Code.gs' });
  return contexto;
}

/* =========================================================================
 * 1. Validação do build estático (visibilidade, segurança e metadados)
 * ========================================================================= */

test('Build: página existe com noindex,nofollow, título neutro, versão atual e sem Google Fonts nem og:', () => {
  const paginaPath = path.join(distDir, slug, 'index.html');
  assert.ok(fs.existsSync(paginaPath), `Arquivo não encontrado: ${paginaPath}`);
  const html = fs.readFileSync(paginaPath, 'utf8');

  assert.match(VERSAO, /^v\d+\.\d+\.\d+$/);
  assert.match(html, /<meta[^>]+name="robots"[^>]+content="noindex,nofollow"/i);
  assert.match(html, /<title>Workstation<\/title>/);
  assert.ok(html.includes(VERSAO), `Versão ${VERSAO} deve aparecer na página`);
  assert.doesNotMatch(html, /property="og:/i, 'Não deve conter tags Open Graph');
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/i, 'Não deve requisitar Google Fonts');
  assert.doesNotMatch(html, /cloudflareinsights/i, 'Não deve carregar analytics externo');
});

test('Build: visual Vetor sem Silkscreen, fontes Inter e Vetor presentes e layout 100dvh sem overflow de página no desktop', () => {
  const paginaPath = path.join(distDir, slug, 'index.html');
  const html = fs.readFileSync(paginaPath, 'utf8');
  const astroSrc = fs.readFileSync(path.join(repoDir, 'src', 'pages', `${slug}.astro`), 'utf8');

  // Ausência total de Silkscreen
  assert.doesNotMatch(html, /silkscreen/i, 'Página não deve carregar nem citar Silkscreen');
  assert.doesNotMatch(astroSrc, /silkscreen/i, 'Fonte Astro não deve citar Silkscreen');

  // Presença de Inter e Vetor (e arquivos no dist/fonts)
  assert.ok(html.includes('/fonts/inter-latin-wght-normal.woff2'), 'Fonte Inter deve estar carregada');
  assert.ok(html.includes('/fonts/vetor.woff2'), 'Fonte Vetor deve estar carregada');
  assert.ok(fs.existsSync(path.join(distDir, 'fonts', 'inter-latin-wght-normal.woff2')), 'Arquivo da fonte Inter deve existir no dist');
  assert.ok(fs.existsSync(path.join(distDir, 'fonts', 'vetor.woff2')), 'Arquivo da fonte Vetor deve existir no dist');

  // Identidade Vetor (#db3833, #141414, #ededed, #5c5c5c)
  assert.match(astroSrc, /#db3833/i, 'Vermelho Vetor #db3833 deve estar presente');
  assert.match(astroSrc, /#141414/i, 'Tinta Vetor #141414 deve estar presente');
  assert.match(astroSrc, /#ededed/i, 'Cinza Vetor #ededed deve estar presente');
  assert.match(astroSrc, /#5c5c5c/i, 'Grafite Vetor #5c5c5c deve estar presente');

  // Checagem estática: sem scroll de página no desktop (100dvh + overflow: hidden)
  assert.match(
    astroSrc,
    /@media\s*\(min-width:\s*900px\)\s*\{\s*html,\s*body\s*\{[^}]*height:\s*100dvh;[^}]*overflow:\s*hidden;/s,
    'Desktop (>= 900px) deve travar html,body em height:100dvh e overflow:hidden'
  );
  assert.match(
    astroSrc,
    /\.app-shell\s*\{[^}]*height:\s*100dvh;[^}]*overflow:\s*hidden;/s,
    '.app-shell deve ocupar 100dvh com overflow:hidden'
  );
  assert.match(
    astroSrc,
    /\.bento\s*\{[^}]*min-height:\s*0;[^}]*overflow:\s*hidden;/s,
    'Grade principal .bento deve impedir estouro vertical da página'
  );
});

test('Build: robots.txt não revela o endereço e sitemap não lista a página', () => {
  const robots = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  assert.ok(!robots.includes(slug), 'robots.txt não pode citar o endereço escondido');

  const sitemaps = listarArquivos(distDir, '.xml').filter((p) => path.basename(p).startsWith('sitemap'));
  assert.ok(sitemaps.length > 0, 'Deve existir ao menos um arquivo sitemap*.xml');
  for (const sm of sitemaps) {
    const conteudo = fs.readFileSync(sm, 'utf8');
    assert.ok(!conteudo.includes(slug), `${path.basename(sm)} não pode listar ${slug}`);
  }
});

test('Build: nenhuma outra página (pública ou mapa interno) contém link para a workstation', () => {
  const htmls = listarArquivos(distDir, '.html');
  assert.ok(htmls.length > 5, 'Esperado encontrar várias páginas geradas em dist/');

  for (const arq of htmls) {
    const rel = path.relative(distDir, arq).split(path.sep).join('/');
    if (rel === `${slug}/index.html` || rel === `${slug}/sites/index.html`) continue;
    const conteudo = fs.readFileSync(arq, 'utf8');
    assert.ok(!conteudo.includes(slug), `Página ${rel} não deveria mencionar ou linkar ${slug}`);
  }
});

test('Segurança do front: código da workstation não usa innerHTML, eval, new Function nem coordenadas fixas', () => {
  const arquivos = [
    path.join(repoDir, 'src', 'pages', `${slug}.astro`),
    path.join(repoDir, 'src', 'components', 'GataAlaska.astro'),
    path.join(repoDir, 'src', 'lib', 'workstation', 'core.mjs'),
    path.join(repoDir, 'src', 'lib', 'workstation', 'client.mjs'),
    path.join(repoDir, 'src', 'lib', 'workstation', 'gata.mjs'),
  ];
  for (const arq of arquivos) {
    const src = fs.readFileSync(arq, 'utf8');
    assert.doesNotMatch(src, /\.innerHTML\b/, `${path.basename(arq)} não deve usar innerHTML`);
    assert.doesNotMatch(src, /\bset:html\b/, `${path.basename(arq)} não deve usar set:html`);
    assert.doesNotMatch(src, /\beval\s*\(/, `${path.basename(arq)} não deve usar eval`);
    assert.doesNotMatch(src, /new\s+Function\s*\(/, `${path.basename(arq)} não deve usar new Function`);
    assert.doesNotMatch(src, /latitude=-?\d+\.\d+/i, `${path.basename(arq)} não deve embutir coordenadas fixas`);
  }
});

test('Alaska v0.4.0: só a pelagem Alaska (sem outras pelagens), interruptor, prefers-reduced-motion, visibilitychange e contorno claro/escuro', () => {
  const paginaPath = path.join(distDir, slug, 'index.html');
  const html = fs.readFileSync(paginaPath, 'utf8');
  const gataSrc = fs.readFileSync(path.join(repoDir, 'src', 'lib', 'workstation', 'gata.mjs'), 'utf8');
  const compSrc = fs.readFileSync(path.join(repoDir, 'src', 'components', 'GataAlaska.astro'), 'utf8');
  const astroSrc = fs.readFileSync(path.join(repoDir, 'src', 'pages', `${slug}.astro`), 'utf8');

  // Interruptor discreto no cabeçalho ligado por padrão e elemento da gata presente
  assert.match(html, /id="btnAlaska"[^>]*aria-pressed="true"/, 'Interruptor #btnAlaska deve existir ligado por padrão');
  assert.match(html, /id="btnAlaska"[\s\S]{0,600}Alaska/, 'Interruptor #btnAlaska deve exibir o rótulo Alaska');
  assert.match(html, /id="gataAlaska"/, 'Container #gataAlaska deve existir na página');
  assert.ok(gataSrc.includes(CHAVE_ALASKA), 'Preferência da Alaska deve ser salva em localStorage');

  // Ausência total de outras pelagens ou sorteio de pelagens na Workstation
  const proibidos = [/\bpreto\b/i, /\blaranja\b/i, /\bfrajola\b/i, /\bsiames\b/i, /gatoPelagem/i, /escolhePelagem/i, /\bPELAGENS\b/];
  for (const rx of proibidos) {
    assert.doesNotMatch(gataSrc, rx, `gata.mjs não deve mencionar ${rx}`);
    assert.doesNotMatch(compSrc, rx, `GataAlaska.astro não deve mencionar ${rx}`);
    assert.doesNotMatch(astroSrc, rx, `${slug}.astro não deve mencionar ${rx}`);
    assert.doesNotMatch(html, rx, `HTML gerado não deve conter ${rx}`);
  }

  // Acessibilidade, economia e não-interferência
  assert.match(gataSrc, /prefers-reduced-motion:\s*reduce/, 'gata.mjs deve respeitar prefers-reduced-motion');
  assert.match(gataSrc, /visibilitychange/, 'gata.mjs deve pausar quando a aba fica oculta');
  assert.match(compSrc, /position:\s*fixed;/, 'Alaska deve usar position: fixed para nunca gerar rolagem');
  assert.match(compSrc, /pointer-events:\s*none;/, 'Container da Alaska deve ter pointer-events: none');
  assert.match(compSrc, /:root\[data-theme='dark'\]\s+\.alaska/, 'Contorno da Alaska deve adaptar ao tema escuro');

  // Pintura exclusiva da Alaska: branco, listras cinza e olhos azuis em todos os quadros
  const nomes = Object.keys(QUADROS_ALASKA);
  assert.ok(nomes.length >= 20, 'Deve conter os quadros essenciais de animação da Alaska');
  for (const nome of nomes) {
    const rows = QUADROS_ALASKA[nome];
    assert.equal(rows.length, ALTURA_ALASKA, `Quadro ${nome} deve ter ${ALTURA_ALASKA} linhas`);
    for (const linha of rows) {
      assert.equal(linha.length, LARGURA_ALASKA, `Linha do quadro ${nome} deve ter ${LARGURA_ALASKA} colunas`);
    }
    const grade = pintarAlaska(rows);
    const cores = new Set(grade.flat().filter(Boolean));
    assert.ok(cores.has(PALETA_ALASKA.branco), `Quadro ${nome} deve conter pelo branco`);
    assert.ok(
      cores.has(PALETA_ALASKA.cinzaClaro) || cores.has(PALETA_ALASKA.cinzaEscuro),
      `Quadro ${nome} deve conter tigrado cinza`
    );
    const temY = rows.some((r) => r.includes('Y'));
    if (temY) {
      assert.ok(cores.has(PALETA_ALASKA.olhoAzul), `Quadro ${nome} com olho aberto deve usar azul ${PALETA_ALASKA.olhoAzul}`);
    }
    const rects = gerarRetangulosAlaska(rows);
    const caminhos = gerarCaminhosAlaska(rows);
    assert.ok(rects.length > 0, `Quadro ${nome} deve gerar retângulos SVG`);
    assert.ok(caminhos.length > 0 && caminhos.length <= 10, `Quadro ${nome} deve agrupar caminhos por cor`);
  }

  // Olho azul aparece no HTML final pré-renderizado
  assert.ok(html.includes(PALETA_ALASKA.olhoAzul), 'HTML deve conter retângulos de olhos azuis da Alaska');
});

/* =========================================================================
 * 2. Lógica de datas, fuso horário e eventos (core.mjs)
 * ========================================================================= */

test('Calendário: grade mensal tem sempre 6 semanas (42 dias) de segunda a domingo', () => {
  const casos = [
    [2026, 1],  // quinta
    [2026, 2],  // fevereiro 2026 começa no domingo
    [2026, 6],  // junho 2026 começa na segunda
    [2024, 2],  // fevereiro bissexto (29 dias)
    [2026, 12], // dezembro
  ];

  for (const [ano, mes] of casos) {
    const grade = gerarGradeMes(ano, mes);
    assert.equal(grade.celulas.length, 42, `Grade ${ano}-${mes} deve ter 42 células`);
    assert.equal(diaDaSemanaSeg0(grade.inicio), 0, `Grade ${ano}-${mes} deve começar na segunda`);
    assert.equal(diaDaSemanaSeg0(grade.fim), 6, `Grade ${ano}-${mes} deve terminar no domingo`);
    assert.equal(diferencaDias(grade.inicio, grade.fim), 41);

    const doMes = grade.celulas.filter((c) => !c.foraDoMes);
    assert.equal(doMes[0].dia, 1);
    if (ano === 2024 && mes === 2) {
      assert.equal(doMes.length, 29, 'Fevereiro bissexto deve ter 29 dias');
    }
    if (ano === 2026 && mes === 6) {
      assert.equal(grade.celulas[0].chave, '2026-06-01', 'Mês que começa na segunda inicia na célula 0');
    }
    if (ano === 2026 && mes === 2) {
      assert.equal(grade.celulas[6].chave, '2026-02-01', 'Mês que começa no domingo inicia na célula 6');
    }
  }
});

test('Calendário: mudança de mês cruza virada de ano corretamente', () => {
  assert.deepEqual(mudarMes(2026, 12, 1), { ano: 2027, mes: 1 });
  assert.deepEqual(mudarMes(2026, 1, -1), { ano: 2025, mes: 12 });
  assert.deepEqual(mudarMes(2026, 3, -1), { ano: 2026, mes: 2 });
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(somarDias('2024-02-28', 1), '2024-02-29');
});

test('Fuso horário: converte UTC para America/Sao_Paulo mudando o dia quando necessário', () => {
  // 2026-12-12T01:30:00Z corresponde a 2026-12-11 22:30 em America/Sao_Paulo (-03:00)
  const p = partesNoFuso('2026-12-12T01:30:00Z', FUSO);
  assert.equal(p.chave, '2026-12-11');
  assert.equal(p.hora, 22);
  assert.equal(p.minuto, 30);
});

test('Eventos: dia inteiro (único e multi-dias com fim exclusivo)', () => {
  const eventos = [
    { id: 'a1', agenda: 'qtq', titulo: 'Serviço 1 dia', inicio: '2026-12-15', fim: '2026-12-16', diaInteiro: true },
    { id: 'a2', agenda: 'tarefas', titulo: 'Curso 3 dias', inicio: '2026-12-18', fim: '2026-12-21', diaInteiro: true },
  ];

  assert.equal(eventosDoDia(eventos, '2026-12-14').diaInteiro.length, 0);
  assert.equal(eventosDoDia(eventos, '2026-12-15').diaInteiro.length, 1);
  assert.equal(eventosDoDia(eventos, '2026-12-16').diaInteiro.length, 0);

  assert.equal(eventosDoDia(eventos, '2026-12-18').diaInteiro.length, 1);
  assert.equal(eventosDoDia(eventos, '2026-12-19').diaInteiro.length, 1);
  assert.equal(eventosDoDia(eventos, '2026-12-20').diaInteiro.length, 1);
  assert.equal(eventosDoDia(eventos, '2026-12-21').diaInteiro.length, 0);
});

test('Eventos: travessia de meia-noite e término exato às 00:00', () => {
  const eventos = [
    {
      id: 'mn1',
      agenda: 'qtq',
      titulo: 'Patrulha noturna',
      inicio: '2026-12-10T22:00:00-03:00',
      fim: '2026-12-11T01:30:00-03:00',
      diaInteiro: false,
    },
    {
      id: 'mn2',
      agenda: 'sauna',
      titulo: 'Fecha à meia-noite',
      inicio: '2026-12-12T21:00:00-03:00',
      fim: '2026-12-13T00:00:00-03:00',
      diaInteiro: false,
    },
  ];

  // Dia 10: 22:00 até 24:00 (continua depois)
  const d10 = eventosDoDia(eventos, '2026-12-10');
  assert.equal(d10.horarios.length, 1);
  assert.equal(d10.horarios[0].minInicio, 22 * 60);
  assert.equal(d10.horarios[0].minFim, 24 * 60);
  assert.equal(d10.horarios[0].continuaDepois, true);
  assert.equal(d10.horarios[0].continuaAntes, false);

  // Dia 11: 00:00 até 01:30 (continua antes) e expande faixa de horas para 0h
  const d11 = eventosDoDia(eventos, '2026-12-11');
  assert.equal(d11.horarios.length, 1);
  assert.equal(d11.horarios[0].minInicio, 0);
  assert.equal(d11.horarios[0].minFim, 90);
  assert.equal(d11.horarios[0].continuaAntes, true);
  assert.equal(d11.horarios[0].continuaDepois, false);
  assert.equal(faixaHorasDia(d11.horarios).inicio, 0);

  // Dia 12 -> 13 às 00:00: não aparece no dia 13
  const d12 = eventosDoDia(eventos, '2026-12-12');
  const d13 = eventosDoDia(eventos, '2026-12-13');
  assert.equal(d12.horarios.length, 1);
  assert.equal(d12.horarios[0].minFim, 24 * 60);
  assert.equal(d12.horarios[0].continuaDepois, false);
  assert.equal(d13.horarios.length, 0);
});

test('Eventos: sobreposição distribui blocos em colunas lado a lado e filtra por agenda', () => {
  const blocos = posicionarBlocosDia([
    { id: '1', minInicio: 540, minFim: 660 },
    { id: '2', minInicio: 570, minFim: 630 },
    { id: '3', minInicio: 720, minFim: 780 },
  ]);
  const b1 = blocos.find((b) => b.id === '1');
  const b2 = blocos.find((b) => b.id === '2');
  const b3 = blocos.find((b) => b.id === '3');
  assert.equal(b1.totalCols, 2);
  assert.equal(b2.totalCols, 2);
  assert.notEqual(b1.col, b2.col);
  assert.equal(b3.totalCols, 1);
  assert.equal(b3.col, 0);

  // Filtro de agenda e modo demo cobrindo todas as 6 agendas
  const demo = gerarEventosDemo('2026-12-11');
  const idsPresentes = new Set(demo.map((e) => e.agenda));
  for (const ag of AGENDAS) {
    assert.ok(idsPresentes.has(ag.id), `Demo deve incluir evento da agenda ${ag.id}`);
  }
  const apenasS4 = eventosDoDia(demo, '2026-12-11', new Set(['s4']));
  assert.ok(apenasS4.horarios.every((e) => e.agenda === 's4'));
});

test('Módulos: próximos compromissos, contagem regressiva e grade do mês', () => {
  const demo = gerarEventosDemo('2026-12-11');
  // Agora: 2026-12-11 10:00-03:00 -> evento 08:30-09:45 já acabou, 09:15-10:30 ainda está rolando
  const prox = proximosCompromissos(demo, new Date('2026-12-11T10:00:00-03:00'));
  assert.ok(!prox.hoje.some((e) => e.id === 'demo-1'), 'Evento já terminado não deve aparecer em próximos');
  assert.ok(prox.hoje.some((e) => e.id === 'demo-2'), 'Evento em andamento deve aparecer em próximos');
  assert.ok(prox.amanha.length > 0, 'Eventos de amanhã devem aparecer');

  assert.deepEqual(calcularContagem('2026-12-11', '2026-12-11'), { dias: 0, texto: 'É hoje' });
  assert.deepEqual(calcularContagem('2026-12-12', '2026-12-11'), { dias: 1, texto: 'Falta 1 dia' });
  assert.deepEqual(calcularContagem('2026-12-21', '2026-12-11'), { dias: 10, texto: 'Faltam 10 dias' });
  assert.deepEqual(calcularContagem('2026-12-09', '2026-12-11'), { dias: -2, texto: 'Há 2 dias' });

  const grade = gerarGradeMes(2026, 12);
  const mapa = eventosPorDiaNaGrade(demo, grade);
  assert.ok(mapa['2026-12-11'].length >= 4);
});

test('Módulos v0.3.0: resumo do dia, faixa horária automática, foco, clima e dados demo', () => {
  const demo = gerarEventosDemo('2026-12-11');

  // Saudação por hora
  assert.equal(saudacaoPorHora(8), 'Bom dia');
  assert.equal(saudacaoPorHora(15), 'Boa tarde');
  assert.equal(saudacaoPorHora(21), 'Boa noite');

  // Resumo do dia durante evento (09:30 -> demo-1 e demo-2 em andamento)
  const rOcupado = resumoDoDia(demo, new Date('2026-12-11T09:30:00-03:00'));
  assert.equal(rOcupado.saudacao, 'Bom dia');
  assert.equal(rOcupado.statusTipo, 'ocupado');
  assert.match(rOcupado.statusTexto, /^Agora:/);
  assert.ok(rOcupado.totalHoje >= 5);

  // Resumo do dia em janela livre antes de evento das 14:00
  const rLivreAte = resumoDoDia(demo, new Date('2026-12-11T11:30:00-03:00'));
  assert.equal(rLivreAte.statusTipo, 'proximo');
  assert.equal(rLivreAte.statusTexto, 'Livre até 14:00');

  // Resumo do dia após último evento (21:00)
  const rFimDia = resumoDoDia(demo, new Date('2026-12-11T21:00:00-03:00'));
  assert.equal(rFimDia.saudacao, 'Boa noite');
  assert.equal(rFimDia.statusTipo, 'livre');

  // Faixa horária automática: com eventos 08:30–19:45 deve dar folga (07h–20h)
  const dHoje = eventosDoDia(demo, '2026-12-11');
  const faixaAuto = faixaHorasDia(dHoje.horarios);
  assert.equal(faixaAuto.inicio, 7);
  assert.equal(faixaAuto.fim, 20);

  // Sem eventos: janela compacta padrão 07h–20h
  const faixaVazia = faixaHorasDia([]);
  assert.deepEqual(faixaVazia, { inicio: 7, fim: 20 });

  // Formatação do foco e interpretação de clima WMO
  assert.equal(formatarTempoFoco(1500), '25:00');
  assert.equal(formatarTempoFoco(65), '01:05');
  assert.equal(formatarTempoFoco(0), '00:00');
  assert.equal(interpretarCodigoClima(0, 1).icone, 'sol');
  assert.equal(interpretarCodigoClima(0, 0).icone, 'lua');
  assert.equal(interpretarCodigoClima(63, 1).icone, 'chuva');
  assert.equal(interpretarCodigoClima(95, 1).icone, 'tempestade');

  // Dados demo de tarefas e contagens
  assert.ok(gerarTarefasDemo().length >= 3);
  assert.ok(gerarContagensDemo('2026-12-11').length >= 2);
});

test('Escape de HTML neutraliza payloads XSS', () => {
  const entrada = `<img src=x onerror="alert('xss')">&<b>oi</b>`;
  const escapado = escaparHtml(entrada);
  assert.equal(
    escapado,
    '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;&lt;b&gt;oi&lt;/b&gt;'
  );
  assert.ok(!escapado.includes('<') && !escapado.includes('>'));
});

/* =========================================================================
 * 3. Lógica pura do Code.gs (Apps Script)
 * ========================================================================= */

test('Code.gs: hash salgado, comparação em tempo constante e sem segredos embutidos', () => {
  assert.ok(fs.existsSync(codeGsPath), `Code.gs não encontrado em ${codeGsPath}`);
  const fonte = fs.readFileSync(codeGsPath, 'utf8');
  assert.doesNotMatch(fonte, /script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}/, 'Code.gs não deve ter URL publicada');

  const gas = carregarContextoCodeGs();
  const h1 = gas.derivarHashSenha('segredo-teste', 'sal-aaa', 50);
  const h2 = gas.derivarHashSenha('segredo-teste', 'sal-aaa', 50);
  const h3 = gas.derivarHashSenha('segredo-teste', 'sal-bbb', 50);
  const h4 = gas.derivarHashSenha('outra-senha', 'sal-aaa', 50);

  assert.equal(h1.length, 64);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.notEqual(h1, h4);

  assert.equal(gas.compararTempoConstante(h1, h2), true);
  assert.equal(gas.compararTempoConstante(h1, h3), false);
  assert.equal(gas.compararTempoConstante('abc', 'abcd'), false);
  assert.equal(gas.compararTempoConstante('', ''), true);
});

test('Code.gs: mapeamento de nomes de agendas ignora caixa e espaços', () => {
  const gas = carregarContextoCodeGs();
  assert.equal(gas.mapearNomeAgenda('  S4/CCav  '), 's4');
  assert.equal(gas.mapearNomeAgenda('s1/ccav'), 's1');
  assert.equal(gas.mapearNomeAgenda('QTQ'), 'qtq');
  assert.equal(gas.mapearNomeAgenda(' Sauna '), 'sauna');
  assert.equal(gas.mapearNomeAgenda('TAREFAS'), 'tarefas');
  assert.equal(gas.mapearNomeAgenda('Feriados no Brasil'), null);
});

test('Code.gs: validação de intervalo de datas respeita limite de 62 dias', () => {
  const gas = carregarContextoCodeGs();

  const ok42 = gas.validarIntervaloDatas('2026-11-30', '2027-01-10');
  assert.equal(ok42.ok, true);
  assert.equal(ok42.dias, 42);

  const ok62 = gas.validarIntervaloDatas('2026-01-01', '2026-03-03');
  assert.equal(ok62.ok, true);
  assert.equal(ok62.dias, 62);

  const excedido = gas.validarIntervaloDatas('2026-01-01', '2026-03-04');
  assert.equal(excedido.ok, false);

  const invertido = gas.validarIntervaloDatas('2026-12-20', '2026-12-10');
  assert.equal(invertido.ok, false);

  const inexistente = gas.validarIntervaloDatas('2026-02-30', '2026-03-02');
  assert.equal(inexistente.ok, false);
});

test('Code.gs: gestão de sessões, proteção contra força bruta e formatação de eventos', () => {
  const gas = carregarContextoCodeGs();
  const agora = 1_700_000_000_000;

  const sessoes = [
    { h: 'expirada', exp: agora - 1000 },
    { h: 'valida-1', exp: agora + 60_000 },
    { h: 'valida-2', exp: agora + 120_000 },
  ];

  const limpas = gas.limparSessoesExpiradas(sessoes, agora);
  assert.equal(limpas.length, 2);
  assert.equal(gas.contemSessaoValida(sessoes, 'valida-1', agora), true);
  assert.equal(gas.contemSessaoValida(sessoes, 'expirada', agora), false);

  const aposLogout = gas.removerSessaoPorHash(sessoes, 'valida-1', agora);
  assert.equal(aposLogout.length, 1);
  assert.equal(gas.contemSessaoValida(aposLogout, 'valida-1', agora), false);
  assert.equal(gas.contemSessaoValida(aposLogout, 'valida-2', agora), true);

  // Força bruta: 4 erros não bloqueiam, 5º bloqueia por 15 min
  const f4 = gas.avaliarForcaBruta(3, agora);
  assert.equal(f4.falhas, 4);
  assert.equal(f4.bloqueado, false);

  const f5 = gas.avaliarForcaBruta(4, agora);
  assert.equal(f5.falhas, 5);
  assert.equal(f5.bloqueado, true);
  assert.equal(f5.bloqueioAteMs, agora + 15 * 60 * 1000);

  // Formatação de evento
  const evSemLocal = gas.formatarEventoSaida({
    id: '1',
    agenda: 's4',
    titulo: '  ',
    inicio: '2026-12-11',
    fim: '2026-12-12',
    diaInteiro: true,
    local: '   ',
  });
  assert.equal(evSemLocal.titulo, '(Sem título)');
  assert.equal('local' in evSemLocal, false);

  const evComLocal = gas.formatarEventoSaida({
    id: '2',
    agenda: 'sauna',
    titulo: 'Sauna',
    inicio: '2026-12-11T18:30:00-03:00',
    fim: '2026-12-11T19:30:00-03:00',
    diaInteiro: false,
    local: 'Clube',
  });
  assert.equal(evComLocal.local, 'Clube');
});

/* =========================================================================
 * Página "Meus sites" (dentro da Workstation pessoal)
 * ========================================================================= */

test('Meus sites: página oculta, sem senha nenhuma, links https e versão no cantinho', async () => {
  const html = fs.readFileSync(path.join(distDir, slug, 'sites', 'index.html'), 'utf8');
  assert.match(html, /<meta[^>]+name="robots"[^>]+content="noindex,nofollow"/i);
  assert.match(html, /<title>Meus sites<\/title>/);
  assert.doesNotMatch(html, /type="password"|<input/i, 'Sem campo de senha nem formulário');

  const { GRUPOS, VERSAO_SITES } = await import('../src/lib/workstation/meus-sites.mjs');
  assert.ok(html.includes(VERSAO_SITES), 'Versão da página deve aparecer');
  const fonte = fs.readFileSync(path.join(repoDir, 'src', 'lib', 'workstation', 'meus-sites.mjs'), 'utf8');
  assert.doesNotMatch(fonte, /senha\s*[:=]\s*['"][^'"]+['"]|password\s*[:=]|token\s*[:=]/i, 'Dados não podem trazer credenciais');

  const itens = GRUPOS.flatMap((g) => g.itens);
  assert.ok(itens.length >= 17, 'Todos os itens levantados presentes');
  for (const i of itens) {
    assert.ok(i.nome && i.cliente && i.versao, `Item incompleto: ${i.nome}`);
    assert.ok(['ok', 'aviso', 'fora'].includes(i.estado), `Estado inválido: ${i.nome}`);
    assert.match(i.site, /^https:\/\//, `Link do site precisa ser https: ${i.nome}`);
    if (i.admin) assert.match(i.admin, /^https:\/\//, `Link do admin precisa ser https: ${i.nome}`);
    assert.doesNotMatch(`${i.site} ${i.admin}`, /[?&#](senha|password|token|key)=/i, `Sem credencial na URL: ${i.nome}`);
  }
});

test('Meus sites: atalho na Workstation aponta para a página e ela não vai a robots nem sitemap', () => {
  const client = fs.readFileSync(path.join(repoDir, 'src', 'lib', 'workstation', 'client.mjs'), 'utf8');
  const pagina = fs.readFileSync(path.join(repoDir, 'src', 'pages', 'workstation-k7m4r.astro'), 'utf8');
  assert.ok(/url: '\/workstation-k7m4r\/sites\/'/.test(client) || pagina.includes('href="/workstation-k7m4r/sites/"'), 'atalho para a página Meus sites');
  const robots = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  assert.ok(!robots.includes('sites'), 'robots.txt não pode citar a página');
});
