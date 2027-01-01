import { DurableObject } from 'cloudflare:workers';

const SITE = 'https://vetorsolutions.dev.br';
const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ';
const DURA = 8 * 3600e3;
const ID = /^[a-f0-9]{12}$/;
const CHAVE = /^[a-f0-9]{32}$/;

const nomeLimpo = (t) => String(t || '').replace(/[<>"&\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);

export function criaSala(jogo) {
  return class extends DurableObject {
    constructor(ctx, env) {
      super(ctx, env);
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'o'));
      ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get('s')) || null; });
    }

    async criar(cod) {
      if (this.s) return false;
      this.s = { cod, anf: '', j: [], g: jogo.novo(), fim: Date.now() + DURA };
      await this.grava();
      return true;
    }

    async fetch() {
      const [cliente, servidor] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(servidor);
      return new Response(null, { status: 101, webSocket: cliente });
    }

    ws(id) {
      return this.ctx.getWebSockets().filter((w) => {
        const a = w.readyState === 1 && w.deserializeAttachment();
        return a && (!id || a === id);
      });
    }

    manda(w, d) { try { w.send(JSON.stringify(d)); } catch {} }

    ctxo(fora) {
      const on = new Set(this.ws().filter((w) => w !== fora).map((w) => w.deserializeAttachment()));
      const s = this.s;
      const anf = on.has(s.anf) ? s.anf : (s.j.find((x) => on.has(x.id)) || { id: s.anf }).id;
      return { on, anf, ids: s.j.map((x) => x.id), agora: Date.now() };
    }

    async grava() {
      const s = this.s;
      s.fim = Date.now() + DURA;
      await this.ctx.storage.put('s', s);
      await this.relogio();
    }

    async relogio() {
      const s = this.s;
      const conta = s.g.prazo && this.ws().length;
      const quando = conta ? Math.min(s.g.prazo, s.fim) : s.fim;
      const falta = quando - (this.marcado || 0);
      if (!falta || (!conta && falta > 0 && falta < 6e5)) return;
      this.marcado = quando;
      await this.ctx.storage.setAlarm(quando);
    }

    espalha(fora) {
      const c = this.ctxo(fora), s = this.s;
      const j = s.j.map((x) => ({ id: x.id, nome: x.nome, cor: x.cor, on: c.on.has(x.id) }));
      for (const w of this.ws()) {
        if (w === fora) continue;
        const eu = w.deserializeAttachment();
        this.manda(w, { t: 'v', cod: s.cod, eu, anf: c.anf, j, agora: c.agora, g: jogo.visao(s.g, eu, c) });
      }
    }

    async webSocketMessage(w, texto) {
      if (typeof texto !== 'string' || texto.length > 1500) return w.close(1009);
      let d;
      try { d = JSON.parse(texto); } catch { return; }
      if (!d || typeof d !== 'object') return;
      const s = this.s;
      if (!s) { this.manda(w, { t: 'fim' }); return w.close(1000); }
      let eu = w.deserializeAttachment();

      if (d.t === 'oi') {
        if (eu || !ID.test(d.id || '') || !CHAVE.test(d.ch || '')) return w.close(1008);
        const ja = s.j.find((x) => x.id === d.id);
        if (ja && ja.ch !== d.ch) return w.close(1008);
        if (!ja) {
          const nome = nomeLimpo(d.nome);
          if (!nome) { this.manda(w, { t: 'nome' }); return w.close(1000); }
          if (s.j.length >= jogo.max) { this.manda(w, { t: 'cheia' }); return w.close(1000); }
          const cores = new Set(s.j.map((x) => x.cor));
          let cor = 0;
          while (cores.has(cor)) cor++;
          s.j.push({ id: d.id, ch: d.ch, nome: this.unico(nome), cor });
          if (!s.anf) s.anf = d.id;
        }
        for (const o of this.ws(d.id)) { o.serializeAttachment(null); this.manda(o, { t: 'outro' }); o.close(1000); }
        if (s.g.prazo && !this.ws().length) s.g.prazo = Math.max(s.g.prazo, Date.now() + 3e4);
        w.serializeAttachment(d.id);
        await this.grava();
        return this.espalha();
      }
      if (!eu) return w.close(1008);

      const c = this.ctxo();
      if (d.t === 'sai') {
        this.manda(w, { t: 'tchau' });
        w.serializeAttachment(null);
        w.close(1000);
        return this.tira(eu);
      }
      if (d.t !== 'a' || !d.m || typeof d.m !== 'object') return;
      if (d.m.a === 'tirar') {
        if (eu !== c.anf || c.on.has(d.m.id) || !c.ids.includes(d.m.id)) return;
        return this.tira(d.m.id);
      }
      const r = jogo.acao(s.g, eu, d.m, { ...c, dono: eu === c.anf });
      if (typeof r === 'string') return this.manda(w, { t: 'aviso', x: r });
      if (!r) return this.manda(w, { t: 'v', cod: s.cod, eu, anf: c.anf, j: s.j.map((x) => ({ id: x.id, nome: x.nome, cor: x.cor, on: c.on.has(x.id) })), agora: c.agora, g: jogo.visao(s.g, eu, c) });
      await this.grava();
      this.espalha();
    }

    unico(nome) {
      const usados = new Set(this.s.j.map((x) => x.nome.toLowerCase()));
      let n = nome, i = 2;
      while (usados.has(n.toLowerCase())) n = nome.slice(0, 12) + ' ' + i++;
      return n;
    }

    async tira(id) {
      const s = this.s;
      s.j = s.j.filter((x) => x.id !== id);
      if (!s.j.length) return this.apaga();
      if (s.anf === id) s.anf = (s.j.find((x) => this.ws(x.id).length) || s.j[0]).id;
      jogo.saiu(s.g, id, this.ctxo());
      await this.grava();
      this.espalha();
    }

    async webSocketClose(w) {
      if (!this.s || !w.deserializeAttachment()) return;
      w.serializeAttachment(null);
      this.espalha(w);
    }

    webSocketError(w) { return this.webSocketClose(w); }

    async alarm() {
      const s = this.s;
      this.marcado = 0;
      if (!s) return;
      const t = Date.now();
      if (t >= s.fim) {
        for (const w of this.ctx.getWebSockets()) { this.manda(w, { t: 'fim' }); w.close(1000); }
        return this.apaga();
      }
      if (s.g.prazo && t >= s.g.prazo && this.ws().length) {
        jogo.tempo(s.g, this.ctxo());
        await this.grava();
        return this.espalha();
      }
      await this.relogio();
    }

    async apaga() {
      this.s = null;
      this.marcado = 0;
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.deleteAll();
    }
  };
}

export const porta = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const site = env.SITE || SITE;
    const cab = { 'Access-Control-Allow-Origin': site, 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
    if (req.headers.get('Origin') !== site) return new Response('', { status: 403 });
    const { success } = await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') || 'x' });
    if (!success) return new Response('', { status: 429, headers: cab });
    const sala = (c) => env.SALA.get(env.SALA.idFromName(c));
    const cod = url.pathname.slice(1);

    if (req.method === 'POST' && !cod) {
      for (let i = 0; i < 6; i++) {
        const c = [...crypto.getRandomValues(new Uint8Array(4))].map((n) => LETRAS[n % 20]).join('');
        if (await sala(c).criar(c)) return Response.json({ cod: c }, { headers: cab });
      }
      return new Response('', { status: 503, headers: cab });
    }
    if (req.headers.get('Upgrade') === 'websocket' && /^[A-Z]{4}$/.test(cod)) return sala(cod).fetch(req);
    return new Response('', { status: 404, headers: cab });
  },
};
