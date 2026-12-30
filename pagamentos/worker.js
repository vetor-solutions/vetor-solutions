import { compra } from '../src/content/compra.ts';

const SITE = 'https://vetorsolutions.dev.br';
const VOLTA = SITE + '/comprar/vetorizacao/';
const IP = 'https://api.checkout.infinitepay.io';
const MP = 'https://api.mercadopago.com';
const CENTAVOS = Math.round(compra.preco * 100);
const TITULO = 'Vetorização de logo';
/* A primeira letra do código diz de que jogo ele é. J = compra, R = resgate. */
const JOGOS = {
  espiao: { ...compra.jogos.espiao, letra: 'V', volta: '/jogos/espiao/' },
  dossie: { ...compra.jogos.espiao, letra: 'V', volta: '/espiao/' },
  seita: { ...compra.jogos.seita, letra: 'S', volta: '/seita/' },
};
const PEDIDO_JOGO = /^[VS]J-[A-Z2-9]{8}$/;
const CODIGO_JOGO = /^[VS][JR]-[A-Z2-9]{8}$/;
const doCodigo = (c) => Object.values(JOGOS).find((j) => j.letra === c[0]);

const PEDIDO = /^VS-[A-Z2-9]{8}$/;
const CODIGO = /^[\w.-]{1,80}$/;

/* O que sai da tela do Mercado Pago em cada escolha. O saldo em conta sempre fica. */
const TIRAR = {
  debito: ['credit_card', 'ticket', 'bank_transfer'],
  boleto: ['credit_card', 'debit_card', 'bank_transfer'],
  saldo: ['ticket'],
};

const novoPedido = (sigla = 'VS-') => {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return sigla + [...crypto.getRandomValues(new Uint8Array(8))].map((n) => letras[n % 32]).join('');
};

async function chamar(url, opcoes = {}, espera = 9000) {
  const r = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(espera) });
  if (!r.ok) throw new Error(new URL(url).host + ' ' + r.status);
  return r.json();
}

const json = (corpo) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });

function linkSeguro(valor, dominios) {
  try {
    const u = new URL(valor);
    if (u.protocol === 'https:' && dominios.some((d) => u.hostname === d || u.hostname.endsWith('.' + d))) return u.href;
  } catch {}
  throw new Error('link inesperado');
}

async function abrirInfinitePay(env, pedido) {
  const envio = json({
    handle: env.INFINITEPAY_TAG,
    order_nsu: pedido,
    redirect_url: VOLTA,
    items: [{ quantity: 1, price: CENTAVOS, description: TITULO }],
    ...(env.INFINITEPAY_KEY && { options: { require_delivery_address: false, single_payment: true } }),
  });
  if (env.INFINITEPAY_KEY) envio.headers['X-Api-Key'] = env.INFINITEPAY_KEY;
  const r = await chamar(IP + '/links', envio);
  return linkSeguro(r.url || r.link || r.checkout_url, ['infinitepay.io', 'infinitepay.com.br']);
}

async function abrirMercadoPago(env, pedido, meio) {
  const r = await chamar(MP + '/checkout/preferences', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN,
      'X-Idempotency-Key': pedido,
    },
    body: JSON.stringify({
      items: [{ id: 'vetorizacao', title: TITULO, quantity: 1, unit_price: compra.preco, currency_id: 'BRL' }],
      external_reference: pedido,
      back_urls: { success: VOLTA, pending: VOLTA, failure: VOLTA },
      auto_return: 'approved',
      statement_descriptor: 'VETOR',
      payment_methods: { excluded_payment_types: TIRAR[meio].map((id) => ({ id })) },
    }),
  });
  return linkSeguro(r.init_point, ['mercadopago.com.br', 'mercadopago.com']);
}

async function abrirJogo(env, origem, jogo) {
  const pedido = novoPedido(jogo.letra + 'J-');
  const envio = json({
    handle: env.INFINITEPAY_TAG,
    order_nsu: pedido,
    redirect_url: SITE + jogo.volta,
    webhook_url: origem + '/aviso',
    items: [{ quantity: 1, price: Math.round(jogo.preco * 100), description: jogo.titulo }],
    ...(env.INFINITEPAY_KEY && { options: { require_delivery_address: false, single_payment: true } }),
  });
  if (env.INFINITEPAY_KEY) envio.headers['X-Api-Key'] = env.INFINITEPAY_KEY;
  const r = await chamar(IP + '/links', envio);
  return { pedido, url: linkSeguro(r.url || r.link || r.checkout_url, ['infinitepay.io', 'infinitepay.com.br']) };
}

/* Mercado Pago dentro do jogo. Só liga com as duas chaves no painel; sem elas, segue a InfinitePay. */
const temMP = (env) => Boolean(env.MP_ACCESS_TOKEN && env.MP_PUBLIC_KEY);
const cabMP = (env, chave) => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN, 'X-Idempotency-Key': chave });

async function prepararJogo(env, origem, jogo) {
  const pedido = novoPedido(jogo.letra + 'J-');
  const volta = SITE + jogo.volta;
  const r = await chamar(MP + '/checkout/preferences', {
    method: 'POST',
    headers: cabMP(env, pedido),
    body: JSON.stringify({
      items: [{ id: pedido.slice(0, 1), title: jogo.titulo, quantity: 1, unit_price: jogo.preco, currency_id: 'BRL' }],
      external_reference: pedido,
      back_urls: { success: volta, pending: volta, failure: volta },
      auto_return: 'approved',
      notification_url: origem + '/aviso-mp?source_news=webhooks',
      statement_descriptor: 'VETOR',
      payment_methods: { excluded_payment_types: [{ id: 'ticket' }], installments: 1 },
    }),
  });
  return { por: 'mp', pedido, chave: env.MP_PUBLIC_KEY, conta: /^https:\/\/www\.mercadopago\.com(\.br)?\//.test(r.init_point || '') ? r.init_point : '', valor: jogo.preco, ...(temStripe(env) && { stripe: env.STRIPE_PUBLIC_KEY }) };
}

/* Apple Pay e Google Pay passam pelo Stripe. Sem as duas chaves, os botões não aparecem. */
const temStripe = (env) => Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_PUBLIC_KEY);
const stripe = (env, rota, opcoes = {}) => chamar('https://api.stripe.com/v1/payment_intents' + rota, { ...opcoes, headers: { ...opcoes.headers, Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Stripe-Version': '2026-12-16.endive' } }, 15000);

async function abrirCarteira(req, env) {
  if (!temStripe(env)) return [503, { erro: 'indisponivel' }];
  const { pedido } = await req.json();
  if (!PEDIDO_JOGO.test(pedido || '')) return [400, { erro: 'pedido' }];
  const jogo = doCodigo(pedido);
  const p = await stripe(env, '', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': pedido },
    body: new URLSearchParams({ amount: String(Math.round(jogo.preco * 100)), currency: 'brl', 'allowed_payment_method_types[]': 'card', description: jogo.titulo, 'metadata[pedido]': pedido }).toString(),
  });
  return [200, { pagamento: p.id, segredo: p.client_secret }];
}

async function conferirStripe(env, pedido, id) {
  const p = await stripe(env, '/' + id);
  if (p.status !== 'succeeded' || p.currency !== 'brl' || !(p.amount_received >= Math.round(doCodigo(pedido).preco * 100)) || p.metadata?.pedido !== pedido) return false;
  if (!(await env.COMPRAS.get(pedido))) await env.COMPRAS.put(pedido, '1');
  return true;
}

async function avisoStripe(req, env) {
  const id = String((await req.json().catch(() => ({}))).data?.object?.id ?? '');
  if (!temStripe(env) || !NUMERO_STRIPE.test(id)) return [200, { ok: true }];
  const { metadata } = await stripe(env, '/' + id);
  if (PEDIDO_JOGO.test(metadata?.pedido || '')) await conferirStripe(env, metadata.pedido, id);
  return [200, { ok: true }];
}

const texto = (v, max = 120) => (typeof v === 'string' && v.length <= max ? v : undefined);

/* O valor e o produto saem daqui, nunca do navegador. */
async function cobrarJogo(req, env, origem) {
  if (!temMP(env)) return [503, { erro: 'indisponivel' }];
  const { pedido, tipo, sessao, dados = {} } = await req.json();
  if (!PEDIDO_JOGO.test(pedido || '')) return [400, { erro: 'pedido' }];
  const jogo = doCodigo(pedido);
  const { payer = {} } = dados;
  const pix = dados.payment_method_id === 'pix';
  const token = texto(dados.token, 80);
  if (!texto(payer.email) || !/^[a-z_]{2,30}$/.test(dados.payment_method_id || '') || (!pix && !token)) return [400, { erro: 'dados' }];
  const doc = payer.identification || {};
  const valor = jogo.preco.toFixed(2);
  const resposta = await fetch(MP + '/v1/orders', {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: { ...cabMP(env, pedido + '-' + (pix ? 'pix' : token)), ...(/^[\w:.-]{10,200}$/.test(sessao || '') && { 'X-meli-session-id': sessao }) },
    body: JSON.stringify({
      type: 'online',
      processing_mode: 'automatic',
      total_amount: valor,
      external_reference: pedido,
      payer: {
        email: payer.email,
        ...(texto(doc.number, 20) && { identification: { type: texto(doc.type, 6) || 'CPF', number: doc.number } }),
      },
      transactions: {
        payments: [{
          amount: valor,
          payment_method: pix
            ? { id: 'pix', type: 'bank_transfer' }
            : { id: dados.payment_method_id, type: CARTOES.includes(tipo) ? tipo : /^deb/.test(dados.payment_method_id) ? 'debit_card' : 'credit_card', token, installments: 1 },
        }],
      },
    }),
  });
  const corpo = await resposta.json().catch(() => ({}));
  const o = corpo.data?.id ? corpo.data : corpo;
  const parte = o.transactions?.payments?.[0] || {};
  if (resposta.status === 402 || o.status === 'failed') {
    const motivo = Object.keys(RECUSAS).find((m) => JSON.stringify([parte.status_detail, o.status_detail, corpo.errors]).includes(m));
    return [200, { pedido, situacao: 'recusado', motivo: RECUSAS[motivo] || '' }];
  }
  if (!resposta.ok || !NUMERO_MP.test(o.id || '')) throw new Error('orders ' + resposta.status + ' ' + (corpo.errors || []).map((e) => e.code).join(' '));
  const pago = await conferirMP(env, pedido, o);
  const m = parte.payment_method || {};
  return [200, {
    pedido,
    pagamento: o.id,
    situacao: pago ? 'pago' : 'pendente',
    ...(pix && m.qr_code && { codigo: m.qr_code, imagem: m.qr_code_base64 }),
  }];
}

/* Compra no jogo chega como order; quem paga pela conta Mercado Pago chega como payment. */
const NUMERO_MP = /^(\d{5,20}|ORD[A-Z0-9]{8,40})$/;
const NUMERO_STRIPE = /^pi_\w{10,60}$/;
const CARTOES = ['credit_card', 'debit_card', 'prepaid_card'];
const RECUSAS = {
  insufficient_amount: 'cc_rejected_insufficient_amount',
  bad_filled_card_data: 'cc_rejected_bad_filled_card_number',
  required_call_for_authorize: 'cc_rejected_call_for_authorize',
  card_disabled: 'cc_rejected_card_disabled',
};

const lerPagamento = (env, id) => chamar(MP + (id.startsWith('ORD') ? '/v1/orders/' : '/v1/payments/') + id, { headers: { Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN } });

/* Só libera o que o Mercado Pago confirma: pago, no valor cheio e deste pedido. */
async function conferirMP(env, pedido, p) {
  const certo = String(p.id).startsWith('ORD')
    ? p.status === 'processed' && p.status_detail === 'accredited' && Number(p.total_paid_amount ?? p.total_amount) >= doCodigo(pedido).preco
    : p.status === 'approved' && p.currency_id === 'BRL' && p.transaction_amount >= doCodigo(pedido).preco;
  if (!certo || p.external_reference !== pedido) return false;
  if (!(await env.COMPRAS.get(pedido))) await env.COMPRAS.put(pedido, '1');
  return true;
}

async function avisoMP(req, env, q) {
  const a = await req.json().catch(() => ({}));
  const id = String(a.data?.id ?? q.get('data.id') ?? '').toUpperCase();
  if (!env.MP_ACCESS_TOKEN || !NUMERO_MP.test(id)) return [200, { ok: true }];
  const p = await lerPagamento(env, id);
  if (PEDIDO_JOGO.test(p.external_reference || '')) await conferirMP(env, p.external_reference, p);
  return [200, { ok: true }];
}

/* O aviso não é assinado: só vale depois de confirmado na própria InfinitePay. */
async function confirmarJogo(env, pedido, transacao, fatura) {
  if (!CODIGO.test(transacao) || !CODIGO.test(fatura)) return false;
  const r = await chamar(IP + '/payment_check', json({ handle: env.INFINITEPAY_TAG, order_nsu: pedido, transaction_nsu: transacao, slug: fatura }));
  if (!(r.success && r.paid && r.amount >= Math.round(doCodigo(pedido).preco * 100))) return false;
  if (!(await env.COMPRAS.get(pedido))) await env.COMPRAS.put(pedido, '1');
  return true;
}

async function aviso(req, env) {
  const a = await req.json();
  if (!PEDIDO_JOGO.test(a.order_nsu || '')) return [400, { erro: 'pedido' }];
  return (await confirmarJogo(env, a.order_nsu, a.transaction_nsu || '', a.invoice_slug || '')) ? [200, { ok: true }] : [400, { erro: 'pagamento' }];
}

const b64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const lerJson = (t) => JSON.parse(new TextDecoder().decode(b64(t)));

/* Confere a assinatura do Google e devolve só um resumo do número da conta: nome e e-mail não são guardados. */
async function contaGoogle(env, credencial, jogo) {
  const [c, d, a] = String(credencial).split('.');
  const topo = lerJson(c);
  const dados = lerJson(d);
  const { keys } = await chamar('https://www.googleapis.com/oauth2/v3/certs');
  const jwk = keys.find((k) => k.kid === topo.kid);
  if (!jwk || topo.alg !== 'RS256') return null;
  const alg = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const chave = await crypto.subtle.importKey('jwk', jwk, alg, false, ['verify']);
  if (!(await crypto.subtle.verify(alg, chave, b64(a), new TextEncoder().encode(c + '.' + d)))) return null;
  if (dados.aud !== env.GOOGLE_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(dados.iss) || dados.exp * 1000 < Date.now() || !dados.sub) return null;
  return resumo(jogo, dados.sub);
}

async function resumo(jogo, numero) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jogo + ':' + numero));
  return [...new Uint8Array(h)].map((n) => n.toString(16).padStart(2, '0')).join('');
}

/* O botão próprio do jogo recebe um acesso, não um crachá: quem confirma de quem é, e que foi dado a este site, é o Google. */
async function contaAcesso(env, acesso, jogo) {
  if (typeof acesso !== 'string' || acesso.length > 4096) return null;
  const d = await chamar('https://oauth2.googleapis.com/tokeninfo', { method: 'POST', body: new URLSearchParams({ access_token: acesso }) });
  if (d.aud !== env.GOOGLE_ID || !d.sub || !(Number(d.expires_in) > 0)) return null;
  return resumo(jogo, d.sub);
}

/* Enquanto o login está desligado, o código vale uma vez e fica preso ao aparelho. */
async function doAparelho(aparelho) {
  if (!/^[\w-]{20,64}$/.test(aparelho || '')) return null;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aparelho:' + aparelho));
  return 'A:' + [...new Uint8Array(h)].map((n) => n.toString(16).padStart(2, '0')).join('');
}

async function resgatar(req, env) {
  const { codigo, jogo, aparelho } = await req.json();
  const id = await doAparelho(aparelho);
  if (!id || (jogo !== 'espiao' && jogo !== 'seita')) return [400, { erro: 'pedido' }];
  if (!CODIGO_JOGO.test(codigo) || codigo[1] !== 'R' || codigo[0] !== JOGOS[jogo].letra) return [200, { situacao: 'invalido' }];
  const dono = await env.COMPRAS.get(codigo);
  if (!dono) return [200, { situacao: 'invalido' }];
  if (dono === id) return [200, { situacao: 'pago', codigo }];
  if (dono !== 'livre') return [200, { situacao: 'usado' }];
  if (env.GOOGLE_ID) return [200, { situacao: 'entrar' }];
  await env.COMPRAS.put(codigo, id);
  return [200, { situacao: 'pago', codigo }];
}

async function conta(req, env) {
  if (!env.GOOGLE_ID) return [503, { erro: 'indisponivel' }];
  const { credencial, acesso, codigo, jogo = 'espiao', aparelho } = await req.json();
  if (jogo !== 'espiao' && jogo !== 'seita') return [400, { erro: 'jogo' }];
  const id = await (acesso ? contaAcesso(env, acesso, jogo) : contaGoogle(env, credencial, jogo)).catch(() => null);
  if (!id) return [401, { erro: 'conta' }];
  const tem = await env.COMPRAS.get('G:' + id);
  if (tem) return [200, { situacao: 'pago', codigo: tem }];
  if (!codigo) return [200, { situacao: 'vazio' }];
  if (!CODIGO_JOGO.test(codigo) || codigo[0] !== JOGOS[jogo].letra) return [200, { situacao: 'invalido' }];
  const dono = await env.COMPRAS.get(codigo);
  if (!dono) return [200, { situacao: 'invalido' }];
  if (dono !== (codigo[1] === 'J' ? '1' : 'livre') && dono !== id && dono !== (await doAparelho(aparelho))) return [200, { situacao: 'usado' }];
  await env.COMPRAS.put(codigo, id);
  await env.COMPRAS.put('G:' + id, codigo);
  return [200, { situacao: 'pago', codigo }];
}

async function pagar(req, env, origem) {
  const { meio, jogo, aqui } = await req.json();
  if (Object.hasOwn(JOGOS, jogo ?? '')) {
    if (aqui && temMP(env)) {
      try {
        return [200, await prepararJogo(env, origem, JOGOS[jogo])];
      } catch (e) {
        console.error('mp', e.message);
      }
    }
    return [200, await abrirJogo(env, origem, JOGOS[jogo])];
  }
  const escolha = compra.meios.find((m) => m.id === meio);
  if (!escolha) return [400, { erro: 'meio' }];
  const pedido = novoPedido();
  if (escolha.por === 'infinitepay') return [200, { pedido, url: await abrirInfinitePay(env, pedido) }];
  if (!env.MP_ACCESS_TOKEN) return [503, { erro: 'indisponivel' }];
  return [200, { pedido, url: await abrirMercadoPago(env, pedido, meio) }];
}

async function conferir(q, env) {
  const pedido = q.get('pedido') || '';
  if (PEDIDO_JOGO.test(pedido)) {
    const mp = q.get('pagamento') || '';
    if (env.MP_ACCESS_TOKEN && NUMERO_MP.test(mp) && (await conferirMP(env, pedido, await lerPagamento(env, mp)))) return [200, { pedido, situacao: 'pago' }];
    if (temStripe(env) && NUMERO_STRIPE.test(mp) && (await conferirStripe(env, pedido, mp))) return [200, { pedido, situacao: 'pago' }];
    const pago = (await env.COMPRAS.get(pedido)) || (q.get('transacao') && (await confirmarJogo(env, pedido, q.get('transacao'), q.get('fatura') || '')));
    return [200, { pedido, situacao: pago ? 'pago' : 'pendente' }];
  }
  if (!PEDIDO.test(pedido)) return [400, { erro: 'pedido' }];

  const transacao = q.get('transacao');
  const fatura = q.get('fatura');
  if (transacao && fatura) {
    if (!CODIGO.test(transacao) || !CODIGO.test(fatura)) return [400, { erro: 'codigo' }];
    const r = await chamar(IP + '/payment_check', json({ handle: env.INFINITEPAY_TAG, order_nsu: pedido, transaction_nsu: transacao, slug: fatura }));
    return [200, { pedido, situacao: r.success && r.paid && r.amount >= CENTAVOS ? 'pago' : 'pendente' }];
  }

  const pagamento = q.get('pagamento') || '';
  if (!/^\d{5,20}$/.test(pagamento)) return [400, { erro: 'pagamento' }];
  if (!env.MP_ACCESS_TOKEN) return [503, { erro: 'indisponivel' }];
  const p = await chamar(MP + '/v1/payments/' + pagamento, { headers: { Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN } });
  if (p.external_reference !== pedido) return [404, { erro: 'pedido' }];
  const certo = p.currency_id === 'BRL' && p.transaction_amount >= compra.preco;
  if (p.status === 'approved' && certo) return [200, { pedido, situacao: 'pago' }];
  return [200, { pedido, situacao: ['pending', 'in_process', 'authorized'].includes(p.status) ? 'pendente' : 'recusado' }];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cab = {
      'Access-Control-Allow-Origin': SITE,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });

    let saida = [404, { erro: 'rota' }];
    try {
      if (req.method === 'POST' && ['/pagar', '/conta', '/resgatar', '/cobrar', '/carteira'].includes(url.pathname)) {
        if (req.headers.get('Origin') !== SITE) saida = [403, { erro: 'origem' }];
        else if (env.LIMITE && !(await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') || '-' })).success) saida = [429, { erro: 'limite' }];
        else if (url.pathname === '/conta') saida = await conta(req, env);
        else if (url.pathname === '/resgatar') saida = await resgatar(req, env);
        else if (url.pathname === '/carteira') saida = await abrirCarteira(req, env);
        else if (url.pathname === '/cobrar') saida = await cobrarJogo(req, env, url.origin);
        else saida = await pagar(req, env, url.origin);
      } else if (req.method === 'POST' && url.pathname === '/aviso') saida = await aviso(req, env);
      else if (req.method === 'POST' && url.pathname === '/aviso-stripe') saida = await avisoStripe(req, env);
      else if (req.method === 'POST' && url.pathname === '/aviso-mp') saida = await avisoMP(req, env, url.searchParams);
      else if (req.method === 'GET' && url.pathname === '/conta') saida = [200, { google: env.GOOGLE_ID || '', aqui: temMP(env), carteiras: temStripe(env) }];
      else if (req.method === 'GET' && url.pathname === '/conferir') saida = await conferir(url.searchParams, env);
    } catch (e) {
      console.error(e.message);
      saida = [502, { erro: 'pagamento' }];
    }
    return Response.json(saida[1], { status: saida[0], headers: cab });
  },
};
