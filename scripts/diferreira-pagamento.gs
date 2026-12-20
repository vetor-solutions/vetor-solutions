/**
 * Pagamento online do site Di Ferreira (Mercado Pago, Checkout Pro). v1.0 (20/12/2026)
 *
 * Fica no projeto Apps Script "Di Ferreira admin de produtos" (arquivo Pagamento.gs).
 * Cópia de segurança neste repositório: scripts/diferreira-pagamento.gs
 *
 * LIGAR: Configurações do projeto > Propriedades do script > MP_ACCESS_TOKEN (Access Token do Diego).
 * Sem o token o pagamento fica desligado e o botão "Pagar online" não aparece no site.
 * O token nunca vai para o código, o site ou o GitHub.
 *
 * Rotas (chamadas pelos ganchos no começo de doGet e doPost):
 *   GET  ?acao=pagamento                         -> { ok, ativo }
 *   GET  ?acao=pedido_status&id=..[&pagamento=..] -> { ok, status, total }
 *   POST { acao:'pagar', pedido:{...} }          -> { ok, url, id } (url do Checkout Pro)
 *   POST ?acao=mp_webhook (Mercado Pago)         -> confirma o pagamento direto na API do MP
 *
 * Segurança: o preço, o estoque e o cupom vêm sempre da planilha, nunca do navegador.
 * O Apps Script não lê cabeçalhos, então a assinatura x-signature não pode ser conferida.
 * Em troca, nenhum aviso é aceito pelo que diz: o pagamento é sempre buscado na API do
 * Mercado Pago com o token, e só vale se a referência e o valor baterem com o pedido.
 */
var PG_PLANILHA_ID = '1BbFtaDOKloo_Oqcu42qc1mBk5-xxX5ArqcKrc-I3nvM';
var PG_SITE = 'https://vetorsolutions.dev.br/diferreira/';
var PG_API = 'https://api.mercadopago.com';
var PG_EXTRAS = ['mp_pagamento', 'itensJson'];

/* ---------- ganchos ---------- */

function pgGet_(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.acao === 'pagamento') return pgJson_({ ok: true, ativo: !!pgToken_() });
    if (p.acao === 'pedido_status') return pgJson_(pgStatus_(String(p.id || ''), String(p.pagamento || '')));
    if (p.acao === 'mp_webhook') { pgWebhook_(p, {}); return pgTexto_('ok'); }
  } catch (err) {
    return pgJson_({ ok: false, erro: 'interno' });
  }
  return null;
}

function pgPost_(e) {
  try {
    var p = (e && e.parameter) || {};
    var corpo = {};
    try { corpo = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; } catch (x) { corpo = {}; }
    if (p.acao === 'mp_webhook') { pgWebhook_(p, corpo); return pgTexto_('ok'); }
    if (corpo.acao === 'pagar') return pgJson_(pgPagar_(corpo.pedido || {}));
  } catch (err) {
    return pgJson_({ ok: false, erro: 'interno' });
  }
  return null;
}

/* ---------- utilitários ---------- */

function pgJson_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function pgTexto_(t) {
  return ContentService.createTextOutput(String(t)).setMimeType(ContentService.MimeType.TEXT);
}
function pgToken_() {
  return PropertiesService.getScriptProperties().getProperty('MP_ACCESS_TOKEN') || '';
}
function pgAba_(nome) {
  return SpreadsheetApp.openById(PG_PLANILHA_ID).getSheetByName(nome);
}
function pgNum_(v) {
  if (typeof v === 'number') return v;
  var s = String(v == null ? '' : v).trim();
  if (!s) return NaN;
  if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
  return parseFloat(s);
}
function pgSim_(v) {
  return v === true || /^(true|sim|1)$/i.test(String(v == null ? '' : v).trim());
}
function pgNorm_(v) {
  return String(v == null ? '' : v).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, '');
}
function pgTxt_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function pgBRL_(n) {
  return 'R$ ' + (Math.round(n * 100) / 100).toFixed(2).replace('.', ',');
}

/** Mapa cabeçalho -> índice (0-based). Cria as colunas extras no fim se faltarem. */
function pgCols_(sh) {
  var ultima = Math.max(sh.getLastColumn(), 1);
  var cab = sh.getRange(1, 1, 1, ultima).getValues()[0].map(function (c) { return String(c).trim(); });
  var mapa = {};
  cab.forEach(function (c, i) { if (c) mapa[c] = i; });
  var novas = PG_EXTRAS.filter(function (c) { return mapa[c] === undefined; });
  if (novas.length) {
    var pos = cab.length;
    while (pos > 0 && !cab[pos - 1]) pos--;
    var falta = pos + novas.length - sh.getMaxColumns();
    if (falta > 0) sh.insertColumnsAfter(sh.getMaxColumns(), falta);
    novas.forEach(function (c, k) { sh.getRange(1, pos + k + 1).setValue(c); mapa[c] = pos + k; });
  }
  return mapa;
}

/** Linha (1-based) do pedido com esse id, ou 0. */
function pgAcha_(sh, cols, id) {
  var n = sh.getLastRow();
  if (n < 2) return 0;
  var ids = sh.getRange(2, cols.id + 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}

function pgProdutos_() {
  var sh = pgAba_('Produtos');
  var v = sh.getDataRange().getValues();
  var cab = v[0].map(function (c) { return String(c).trim(); });
  var ix = function (n) { return cab.indexOf(n); };
  var out = {};
  for (var r = 1; r < v.length; r++) {
    var id = String(v[r][ix('id')] || '').trim();
    if (!id) continue;
    var est = v[r][ix('estoque')];
    var estN = (est === '' || est == null) ? null : Math.floor(pgNum_(est));
    out[id] = {
      id: id,
      linha: r + 1,
      colEstoque: ix('estoque') + 1,
      ativo: pgSim_(v[r][ix('ativo')]),
      nome: String(v[r][ix('nome')] || ''),
      preco: pgNum_(v[r][ix('preco')]),
      peso: String(v[r][ix('peso')] || '').trim(),
      estoque: (estN == null || isNaN(estN)) ? null : estN
    };
  }
  return out;
}

function pgCupom_(codigo) {
  var cod = pgNorm_(codigo);
  if (!cod) return { ok: true, codigo: '', pct: 0 };
  var sh = pgAba_('Cupons');
  var v = sh.getDataRange().getValues();
  for (var r = 1; r < v.length; r++) {
    if (pgNorm_(v[r][0]) === cod && pgSim_(v[r][2])) {
      var pct = pgNum_(v[r][1]);
      if (pct >= 1 && pct <= 99) return { ok: true, codigo: cod, pct: pct };
    }
  }
  return { ok: false };
}

/** Totais iguais aos do site: desconto arredondado em centavos. */
function pgTotais_(sub, pct) {
  var desc = pct ? Math.round(sub * pct) / 100 : 0;
  return { sub: Math.round(sub * 100) / 100, desc: desc, total: Math.round((sub - desc) * 100) / 100 };
}

function pgMp_(metodo, caminho, corpo, idem) {
  var opt = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + pgToken_() } };
  if (corpo) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(corpo); }
  if (idem) opt.headers['X-Idempotency-Key'] = idem;
  var r = UrlFetchApp.fetch(PG_API + caminho, opt);
  var j = {};
  try { j = JSON.parse(r.getContentText()) || {}; } catch (x) { j = {}; }
  j._http = r.getResponseCode();
  return j;
}

/* ---------- criar o pagamento ---------- */

function pgPagar_(pedido) {
  if (!pgToken_()) return { ok: false, erro: 'indisponivel' };

  var itensIn = Array.isArray(pedido.itens) ? pedido.itens.slice(0, 40) : [];
  if (!itensIn.length) return { ok: false, erro: 'vazio' };

  var prods = pgProdutos_();
  var porId = {};
  var linhas = [];
  var sub = 0, pacotes = 0;
  for (var i = 0; i < itensIn.length; i++) {
    var it = itensIn[i] || {};
    var id = String(it.id || '');
    var qty = Math.floor(Number(it.qty));
    var p = prods[id];
    if (!p || !p.ativo || !(p.preco > 0)) return { ok: false, erro: 'produto' };
    if (!(qty >= 1 && qty <= 50)) return { ok: false, erro: 'quantidade' };
    porId[id] = (porId[id] || 0) + qty;
    var moagem = pgTxt_(it.moagem, 40);
    linhas.push({ id: id, qty: qty, moagem: moagem, nome: p.nome, peso: p.peso, preco: p.preco });
    sub += p.preco * qty;
    pacotes += qty;
  }
  for (var k in porId) {
    var pr = prods[k];
    if (pr.estoque !== null && porId[k] > pr.estoque) {
      return { ok: false, erro: 'estoque', item: pr.nome, restam: Math.max(0, pr.estoque) };
    }
  }

  var cupom = pgCupom_(pedido.cupom);
  if (!cupom.ok) return { ok: false, erro: 'cupom' };
  var t = pgTotais_(sub, cupom.pct);
  if (!(t.total > 0)) return { ok: false, erro: 'valor' };

  var id = 'mp' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toLowerCase();
  var ent = pedido.entrega || {};
  var nome = pgTxt_(pedido.nome, 80);
  var textoItens = linhas.map(function (l) {
    return l.qty + 'x ' + l.nome + ' (' + (l.peso || '') + (l.moagem ? ' | ' + l.moagem : '') + ')';
  }).join('; ');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var sh, cols, linha;
  try {
    sh = pgAba_('Pedidos');
    cols = pgCols_(sh);
    var nCols = sh.getLastColumn();
    var reg = [];
    for (var c = 0; c < nCols; c++) reg.push('');
    var set = function (nomeCol, valor) { if (cols[nomeCol] !== undefined) reg[cols[nomeCol]] = valor; };
    set('id', id);
    set('data', Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm'));
    set('origem', 'site (pagamento online)');
    set('status', 'pagamento iniciado');
    set('nome', nome);
    set('cep', pgTxt_(ent.cep, 12));
    set('endereco', pgTxt_(ent.endereco, 120));
    set('numero', pgTxt_(ent.numero, 12));
    set('complemento', pgTxt_(ent.complemento, 60));
    set('bairro', pgTxt_(ent.bairro, 60));
    set('cidade', pgTxt_(ent.cidade, 60));
    set('referencia', pgTxt_(ent.referencia, 120));
    set('janela', pgTxt_(ent.janela, 60));
    set('obs', pgTxt_(ent.obs, 300));
    set('itens', textoItens);
    set('pacotes', pacotes);
    set('subtotal', t.sub);
    set('cupom', cupom.codigo);
    set('pct', cupom.pct || '');
    set('desconto', t.desc);
    set('total', t.total);
    set('itensJson', JSON.stringify(linhas.map(function (l) { return { id: l.id, qty: l.qty }; })));
    sh.appendRow(reg);
    linha = sh.getLastRow();
  } finally {
    lock.releaseLock();
  }

  var itensMp;
  if (cupom.pct) {
    itensMp = [{ id: id, title: 'Pedido Di.Ferreira (cupom ' + cupom.codigo + ')', quantity: 1, unit_price: t.total, currency_id: 'BRL' }];
  } else {
    itensMp = linhas.map(function (l) {
      return {
        id: l.id,
        title: (l.nome + ' ' + l.peso + (l.moagem ? ' · ' + l.moagem : '')).slice(0, 120),
        quantity: l.qty,
        unit_price: Math.round(l.preco * 100) / 100,
        currency_id: 'BRL'
      };
    });
  }
  var expira = Utilities.formatDate(new Date(Date.now() + 48 * 3600 * 1000), 'America/Sao_Paulo', "yyyy-MM-dd'T'HH:mm:ss.SSSXXX");
  var corpo = {
    items: itensMp,
    external_reference: id,
    back_urls: { success: PG_SITE + 'pedido/', failure: PG_SITE + 'pedido/', pending: PG_SITE + 'pedido/' },
    auto_return: 'approved',
    notification_url: ScriptApp.getService().getUrl() + '?acao=mp_webhook',
    statement_descriptor: 'DI FERREIRA CAFE',
    expires: true,
    expiration_date_to: expira
  };
  if (nome) corpo.payer = { name: nome };

  var pref = pgMp_('post', '/checkout/preferences', corpo, 'pref-' + id);
  var url = String(pref.init_point || '');
  if (pref._http >= 300 || url.indexOf('https://www.mercadopago.com') !== 0) {
    var lk = LockService.getScriptLock();
    lk.waitLock(20000);
    try {
      var l2 = pgAcha_(sh, cols, id);
      if (l2) sh.deleteRow(l2);
    } finally { lk.releaseLock(); }
    console.error('MP preferencia falhou: HTTP ' + pref._http + ' ' + JSON.stringify(pref).slice(0, 300));
    return { ok: false, erro: 'mp' };
  }
  return { ok: true, id: id, url: url };
}

/* ---------- confirmar o pagamento ---------- */

function pgWebhook_(p, corpo) {
  var tipo = String(p.type || p.topic || corpo.type || corpo.topic || '');
  var id = String(p['data.id'] || (corpo.data && corpo.data.id) || p.id || '');
  if (tipo !== 'payment' || !/^\d{3,20}$/.test(id)) return;
  if (!pgToken_()) return;
  var pag = pgMp_('get', '/v1/payments/' + id);
  if (pag._http !== 200 || !pag.id) return;
  pgAplica_(pag);
}

/** Aplica um pagamento (já lido da API do MP) ao pedido. Devolve o status do pedido ou ''. */
function pgAplica_(pag) {
  var ref = String(pag.external_reference || '');
  if (!/^mp[a-f0-9]{12}$/.test(ref)) return '';
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = pgAba_('Pedidos');
    var cols = pgCols_(sh);
    var linha = pgAcha_(sh, cols, ref);
    if (!linha) return '';
    var reg = sh.getRange(linha, 1, 1, sh.getLastColumn()).getValues()[0];
    var atual = String(reg[cols.status] || '');
    var total = pgNum_(reg[cols.total]);
    var valor = Number(pag.transaction_amount);

    var novo;
    switch (String(pag.status)) {
      case 'approved': novo = 'pago'; break;
      case 'pending': case 'in_process': case 'authorized': novo = 'aguardando pagamento'; break;
      case 'rejected': case 'cancelled': novo = 'pagamento recusado'; break;
      case 'refunded': case 'charged_back': novo = 'estornado'; break;
      default: return atual;
    }
    if (novo === 'pago' && !(Math.abs(valor - total) <= 0.01)) {
      sh.getRange(linha, cols.nota + 1).setValue('Valor pago diferente do pedido (MP #' + pag.id + '). Conferir.');
      return atual;
    }
    // aviso fora de ordem: não rebaixa um pedido já pago (só o estorno rebaixa)
    if (atual === 'pago' && novo !== 'estornado') return atual;
    if (atual === novo) return atual;

    sh.getRange(linha, cols.status + 1).setValue(novo);
    sh.getRange(linha, cols.mp_pagamento + 1).setValue(String(pag.id));
    if (novo === 'pago') {
      sh.getRange(linha, cols.nota + 1).setValue('Pago online ' + pgBRL_(valor) + ' (MP #' + pag.id + ')');
      pgBaixaEstoque_(String(reg[cols.itensJson] || '[]'));
    } else if (novo === 'estornado') {
      sh.getRange(linha, cols.nota + 1).setValue('Pagamento estornado (MP #' + pag.id + ')');
    }
    return novo;
  } finally {
    lock.releaseLock();
  }
}

function pgBaixaEstoque_(itensJson) {
  var itens;
  try { itens = JSON.parse(itensJson) || []; } catch (x) { return; }
  var prods = pgProdutos_();
  var sh = pgAba_('Produtos');
  itens.forEach(function (it) {
    var p = prods[String(it.id)];
    if (!p || p.estoque === null) return;
    sh.getRange(p.linha, p.colEstoque).setValue(Math.max(0, p.estoque - Math.floor(Number(it.qty) || 0)));
  });
}

/* ---------- status para a página de retorno ---------- */

function pgStatus_(id, pagamento) {
  if (!/^mp[a-f0-9]{12}$/.test(id)) return { ok: false, erro: 'id' };
  var sh = pgAba_('Pedidos');
  var cols = pgCols_(sh);
  var linha = pgAcha_(sh, cols, id);
  if (!linha) return { ok: false, erro: 'nao_achei' };
  var lerStatus = function () {
    var r = sh.getRange(linha, 1, 1, sh.getLastColumn()).getValues()[0];
    return { status: String(r[cols.status] || ''), total: pgNum_(r[cols.total]) };
  };
  var s = lerStatus();
  // a página de retorno traz o número do pagamento: confere direto no MP sem esperar o aviso
  if (s.status !== 'pago' && /^\d{3,20}$/.test(pagamento) && pgToken_()) {
    var pag = pgMp_('get', '/v1/payments/' + pagamento);
    if (pag._http === 200 && String(pag.external_reference) === id) {
      pgAplica_(pag);
      s = lerStatus();
    }
  }
  var simples = { 'pago': 'pago', 'aguardando pagamento': 'aguardando', 'pagamento recusado': 'recusado', 'estornado': 'estornado' }[s.status] || 'iniciado';
  return { ok: true, status: simples, total: s.total };
}
