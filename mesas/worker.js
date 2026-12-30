import { DurableObject } from 'cloudflare:workers';

const SITE = 'https://vetorsolutions.dev.br';
const JOGOS = ['seita', 'espiao'];
const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ';
const DURA = 12 * 3600e3;
const ID = /^[a-f0-9]{12}$/;
const CHAVE = /^[a-f0-9]{32}$/;

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');

/* Uma mesa por código. Quem criou roda o jogo; aqui só passa recado e guarda a última tela de cada celular. */
export class Mesa extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'o'));
  }

  async criar() {
    if (await this.ctx.storage.get('m')) return null;
    const m = { ch: hex(16), anf: '', ap: {} };
    await this.ctx.storage.put('m', m);
    await this.ctx.storage.setAlarm(Date.now() + DURA);
    return m.ch;
  }

  async fetch() {
    const [cliente, servidor] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(servidor);
    return new Response(null, { status: 101, webSocket: cliente });
  }

  ligados(id) {
    return this.ctx.getWebSockets().filter((w) => {
      const a = w.deserializeAttachment();
      return a && (!id || a.id === id);
    });
  }

  manda(ws, d) {
    try { ws.send(JSON.stringify(d)); } catch {}
  }

  presenca(m, fora) {
    const on = new Set(this.ligados().filter((w) => w !== fora).map((w) => w.deserializeAttachment().id));
    const lista = Object.keys(m.ap).map((id) => ({ id, on: on.has(id) }));
    for (const w of this.ligados()) if (w !== fora) this.manda(w, { t: 'mesa', ap: lista, anf: on.has(m.anf) });
  }

  async webSocketMessage(ws, texto) {
    if (typeof texto !== 'string' || texto.length > 24000) return ws.close(1009);
    let d;
    try { d = JSON.parse(texto); } catch { return; }
    const s = this.ctx.storage;
    const m = await s.get('m');
    if (!m) { this.manda(ws, { t: 'fim' }); return ws.close(1000); }
    const eu = ws.deserializeAttachment();

    if (d.t === 'oi') {
      if (eu || !ID.test(d.id || '') || !CHAVE.test(d.ch || '')) return ws.close(1008);
      const anf = d.ch === m.ch;
      if (anf) m.anf = d.id;
      else if (m.ap[d.id] ? m.ap[d.id] !== d.ch : d.id === m.anf || Object.keys(m.ap).length >= 19) { this.manda(ws, { t: 'cheia' }); return ws.close(1008); }
      else m.ap[d.id] = d.ch;
      for (const w of this.ligados(d.id)) { w.serializeAttachment(null); w.close(1000); }
      await s.put('m', m);
      await s.setAlarm(Date.now() + DURA);
      ws.serializeAttachment({ id: d.id, anf });
      this.manda(ws, { t: 'entrou', agora: Date.now() });
      this.presenca(m);
      if (anf) {
        const fila = (await s.get('fila')) || [];
        await s.delete('fila');
        for (const a of fila) this.manda(ws, a);
      } else {
        const v = await s.get('v:' + d.id);
        if (v) this.manda(ws, { t: 'visao', v });
      }
      return;
    }
    if (!eu) return ws.close(1008);

    if (eu.anf && d.t === 'visao' && m.ap[d.para]) {
      await s.put('v:' + d.para, d.v);
      for (const w of this.ligados(d.para)) this.manda(w, { t: 'visao', v: d.v });
    } else if (eu.anf && d.t === 'fecha') {
      for (const w of this.ligados()) { if (w !== ws) this.manda(w, { t: 'fim' }); w.close(1000); }
      await this.apaga();
    } else if (!eu.anf && (d.t === 'acao' || d.t === 'sai')) {
      const a = { t: 'acao', de: eu.id, m: d.t === 'sai' ? { a: 'saiu' } : d.m };
      const anf = this.ligados(m.anf);
      if (anf.length) this.manda(anf[0], a);
      else {
        const fila = (await s.get('fila')) || [];
        if (fila.length < 60) await s.put('fila', fila.concat(a));
      }
      if (d.t === 'sai') {
        delete m.ap[eu.id];
        await s.put('m', m);
        await s.delete('v:' + eu.id);
        ws.serializeAttachment(null);
        ws.close(1000);
        this.presenca(m, ws);
      }
    }
  }

  async webSocketClose(ws) {
    const m = await this.ctx.storage.get('m');
    if (m && ws.deserializeAttachment()) this.presenca(m, ws);
  }

  webSocketError(ws) { return this.webSocketClose(ws); }

  async alarm() {
    for (const w of this.ctx.getWebSockets()) { this.manda(w, { t: 'fim' }); w.close(1000); }
    await this.apaga();
  }

  async apaga() {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origem = req.headers.get('Origin');
    const cab = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
    if (origem !== (env.SITE || SITE)) return new Response('', { status: 403 });
    cab['Access-Control-Allow-Origin'] = origem;
    const [, jogo, codigo] = url.pathname.split('/');
    if (!JOGOS.includes(jogo)) return new Response('', { status: 404, headers: cab });
    const { success } = await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') || 'x' });
    if (!success) return new Response('', { status: 429, headers: cab });
    const mesa = (c) => env.MESA.get(env.MESA.idFromName(jogo + ':' + c));

    if (req.method === 'POST' && !codigo) {
      for (let i = 0; i < 5; i++) {
        const c = [...crypto.getRandomValues(new Uint8Array(4))].map((n) => LETRAS[n % 20]).join('');
        const ch = await mesa(c).criar();
        if (ch) return Response.json({ codigo: c, ch }, { headers: cab });
      }
      return new Response('', { status: 503, headers: cab });
    }
    if (req.headers.get('Upgrade') === 'websocket' && /^[A-Z]{4}$/.test(codigo || '')) return mesa(codigo).fetch(req);
    return new Response('', { status: 404, headers: cab });
  },
};
