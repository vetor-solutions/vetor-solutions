const ORIGENS = ['https://vetorsolutions.dev.br', 'https://www.vetorsolutions.dev.br'];
const FAIXA = { G: [4, 9], A: [4, 9.5], P: [5, 14], E: [2.5, 7], S: [4.5, 10], D: [4.5, 10], N: [2.5, 9] };
const NOME = { G: 'gasolina comum', A: 'gasolina aditivada', P: 'gasolina Podium', E: 'etanol', S: 'diesel S10', D: 'diesel S500', N: 'GNV' };
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

function texto(t, min, max) {
  if (typeof t !== 'string') return null;
  t = t.replace(/[\u0000-\u001f<>{}\\]/g, '').replace(/\s+/g, ' ').trim();
  if (t.length < min || t.length > max || /https?:|www\.|\.com|@|\d{8,}/i.test(t)) return null;
  return t;
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin');
    const cab = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': ORIGENS.includes(o) ? o : ORIGENS[0], 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const sai = (c, d, x = {}) => new Response(JSON.stringify(d), { status: c, headers: { ...cab, ...x } });
    const rota = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });

    if (req.method === 'GET' && rota === '/dados') {
      const [p, v] = await env.DB.batch([
        env.DB.prepare('SELECT id,nome,band,cidade,"end",lat,lon,comb FROM postos WHERE oculto=0 ORDER BY criado DESC LIMIT 500'),
        env.DB.prepare("SELECT posto,comb,v,d FROM precos WHERE oculto=0 AND d>=date('now','-45 day') ORDER BY n DESC LIMIT 3000")
      ]);
      const ja = new Set(), precos = v.results.filter(x => { const k = x.posto + x.comb; return !ja.has(k) && ja.add(k); });
      return sai(200, { postos: p.results, precos }, { 'Cache-Control': 'public, max-age=20' });
    }

    if (req.method === 'POST' && rota === '/enviar') {
      if (!ORIGENS.includes(o)) return sai(403, { erro: 'Origem não aceita.' });
      const { success } = await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') || '0' });
      if (!success) return sai(429, { erro: 'Muitos envios seguidos. Espere um minuto.' });
      let b; try { const t = await req.text(); if (t.length > 4000) throw 0; b = JSON.parse(t); } catch { return sai(400, { erro: 'Envio inválido.' }); }
      const d = hoje(), { total } = await env.DB.prepare('SELECT (SELECT count(*) FROM precos WHERE d=?1)+(SELECT count(*) FROM postos WHERE criado=?1) total').bind(d).first();
      if (total > 1500) return sai(429, { erro: 'O app recebeu envios demais hoje. Tente amanhã.' });
      const precos = Object.entries(b.precos || {});
      for (const [k, v] of precos) if (!FAIXA[k] || typeof v !== 'number' || v < FAIXA[k][0] || v > FAIXA[k][1]) return sai(400, { erro: `Confira o preço de ${NOME[k] || 'combustível'}.` });
      const faz = []; let id = b.id;
      if (b.novo) {
        const n = b.novo, nome = texto(n.nome, 3, 60), cidade = texto(n.cidade, 3, 40), end = texto(n.end, 2, 130);
        const comb = [...'GAPESDN'].filter(k => String(n.comb).includes(k)).join('');
        if (!nome || !cidade || !end) return sai(400, { erro: 'Confira nome, cidade e rua. Links e telefones não entram.' });
        if (!comb || !'SPIABO'.includes(n.band) || n.band.length !== 1) return sai(400, { erro: 'Confira a bandeira e os combustíveis.' });
        if (!(n.lat > -34 && n.lat < 6 && n.lon > -74 && n.lon < -34)) return sai(400, { erro: 'Marque o posto no mapa.' });
        const igual = await env.DB.prepare('SELECT id FROM postos WHERE oculto=0 AND abs(lat-?1)<0.0003 AND abs(lon-?2)<0.0003').bind(n.lat, n.lon).first();
        if (igual) return sai(400, { erro: 'Já existe um posto cadastrado nesse ponto do mapa.' });
        id = 'm' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
        faz.push(env.DB.prepare('INSERT INTO postos(id,nome,band,cidade,"end",lat,lon,comb,criado) VALUES(?,?,?,?,?,?,?,?,?)').bind(id, nome, n.band, cidade, end, +n.lat.toFixed(6), +n.lon.toFixed(6), comb, d));
      } else {
        if (!precos.length) return sai(400, { erro: 'Escreva pelo menos um preço.' });
        if (!/^\d{14}$/.test(id) && !(/^m[0-9a-f]{12}$/.test(id) && await env.DB.prepare('SELECT 1 FROM postos WHERE id=? AND oculto=0').bind(id).first())) return sai(400, { erro: 'Posto não encontrado.' });
      }
      for (const [k, v] of precos) faz.push(env.DB.prepare('INSERT INTO precos(posto,comb,v,d) VALUES(?,?,?,?)').bind(id, k, Math.round(v * 100) / 100, d));
      await env.DB.batch(faz);
      return sai(200, { id });
    }
    return sai(404, { erro: 'Não existe.' });
  }
};
