// Feed de fotos do Sun Hub. Fotos e curtidas ficam no D1 (banco vetor-sunhub).
const SITE = 'https://vetorsolutions.dev.br';
const ID = /^[A-Za-z0-9_-]{16,40}$/;
const BICHOS = ['Capivara', 'Quero-quero', 'Tucano', 'Arara', 'Jacaré', 'Tamanduá', 'Bem-te-vi', 'Sabiá', 'Tatu', 'Onça', 'Lobo-guará', 'Mico', 'Preguiça', 'Boto', 'Tartaruga', 'Siri', 'Gaivota', 'Garça', 'Coruja', 'Beija-flor', 'Jabuti', 'Ouriço', 'Sagui', 'Quati', 'Peixe-boi', 'Calango', 'Pinguim', 'Gambá', 'Galo', 'Baleia'];
const JEITOS = ['Sem Sono', 'de Chinelo', 'da Madrugada', 'do Amanhecer', 'de Óculos Escuros', 'Pontual', 'de Pijama', 'com Café', 'de Canga', 'na Rede', 'Pé na Areia', 'de Boia', 'em Paz', 'Zen', 'Feliz', 'Otimista', 'Paciente', 'Elegante', 'Sorridente', 'Viajante', 'de Férias', 'à Milanesa', 'com Protetor Solar', 'de Plantão'];
const POR_DIA = 5, POR_REDE = 12, TETO = 300, DENUNCIAS = 3, PESO = 460000;

async function hash(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function quem(env, eu) { return ID.test(eu || '') ? (await hash(env.SAL + eu)).slice(0, 32) : null; }
function json(o, s, cab) { return new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cab } }); }

async function feed(env, url) {
  const eu = await quem(env, url.searchParams.get('eu')), antes = +url.searchParams.get('antes') || 9e15;
  const r = await env.DB.prepare('SELECT p.*, (SELECT 1 FROM curtidas c WHERE c.post=p.id AND c.quem=?1) AS curti FROM posts p WHERE p.oculto=0 AND p.criado<?2 ORDER BY p.criado DESC LIMIT 13').bind(eu || '', antes).all();
  return {
    posts: r.results.slice(0, 12).map((p) => ({ id: p.id, criado: p.criado, tipo: p.tipo, apelido: p.apelido, cor: p.cor, lugar: p.lugar, quando: p.quando, w: p.w, h: p.h, curtidas: p.curtidas, curti: !!p.curti, meu: !!eu && p.dono === eu })),
    mais: r.results.length > 12
  };
}

async function foto(req, env, ctx, id, cab) {
  const chave = new Request(new URL(req.url).origin + '/foto/' + id);
  let res = await caches.default.match(chave);
  if (res) return res;
  const f = ID.test(id) && await env.DB.prepare('SELECT f.dados FROM fotos f JOIN posts p ON p.id=f.id WHERE f.id=? AND p.oculto=0').bind(id).first();
  if (!f) return new Response('', { status: 404, headers: cab });
  res = new Response(new Uint8Array(f.dados), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=600', 'X-Content-Type-Options': 'nosniff' } });
  ctx.waitUntil(caches.default.put(chave, res.clone()));
  return res;
}

// Só o nome da cidade é guardado; a coordenada chega arredondada e não fica em lugar nenhum.
async function cidade(lat, lng) {
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=pt-BR&lat=' + lat.toFixed(2) + '&lon=' + lng.toFixed(2), { headers: { 'User-Agent': 'SunHub (vetorsolutions.dev.br)' }, cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!r.ok) return null;
    const a = (await r.json()).address || {}, nome = a.city || a.town || a.village || a.municipality || a.county, uf = (a['ISO3166-2-lvl4'] || '').split('-')[1];
    return nome ? (nome + (uf ? ', ' + uf : '')).slice(0, 60) : null;
  } catch (e) { return null; }
}

async function postar(req, env) {
  const f = await req.formData(), arq = f.get('foto'), tipo = f.get('tipo'), eu = await quem(env, f.get('eu'));
  if (!eu || !arq || typeof arq === 'string' || (tipo !== 'nascer' && tipo !== 'por')) return [400, { erro: 'dados' }];
  const b = new Uint8Array(await arq.arrayBuffer());
  if (b.length < 2000 || b.length > PESO || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return [400, { erro: 'foto' }];
  const ip = (await hash(env.SAL + (req.headers.get('CF-Connecting-IP') || '-'))).slice(0, 32), agora = Date.now();
  const n = await env.DB.prepare('SELECT SUM(dono=?1) AS meus, SUM(ip=?2) AS rede, COUNT(*) AS todos FROM posts WHERE criado>?3').bind(eu, ip, agora - 864e5).first();
  if (n.meus >= POR_DIA || n.rede >= POR_REDE || n.todos >= TETO) return [429, { erro: 'limite' }];
  const lat = parseFloat(f.get('lat')), lng = parseFloat(f.get('lng')), quando = +f.get('quando');
  const lugar = Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? await cidade(lat, lng) : null;
  const n1 = parseInt(eu.slice(0, 6), 16), n2 = parseInt(eu.slice(6, 12), 16), id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO fotos (id,dados) VALUES (?,?)').bind(id, b.buffer),
    env.DB.prepare('INSERT INTO posts (id,criado,tipo,apelido,cor,lugar,quando,w,h,dono,ip) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, agora, tipo, BICHOS[n1 % BICHOS.length] + ' ' + JEITOS[n2 % JEITOS.length], n1 % 360, lugar, quando > 1e12 && quando <= agora + 6e4 ? quando : null, Math.min(4000, f.get('w') | 0) || null, Math.min(4000, f.get('h') | 0) || null, eu, ip)
  ]);
  return [200, { ok: true, id }];
}

async function acao(req, env, rota) {
  const d = await req.json().catch(() => ({})), eu = await quem(env, d.eu), id = d.id;
  if (!eu || !ID.test(id || '')) return [400, { erro: 'dados' }];
  if (rota === '/curtir') {
    const tinha = await env.DB.prepare('DELETE FROM curtidas WHERE post=? AND quem=? RETURNING post').bind(id, eu).first();
    if (!tinha) await env.DB.prepare('INSERT INTO curtidas (post,quem) SELECT id,?1 FROM posts WHERE id=?2 AND oculto=0').bind(eu, id).run();
    const p = await env.DB.prepare('UPDATE posts SET curtidas=(SELECT COUNT(*) FROM curtidas WHERE post=?1) WHERE id=?1 RETURNING curtidas').bind(id).first();
    return p ? [200, { curtidas: p.curtidas, curti: !tinha }] : [404, { erro: 'sumiu' }];
  }
  if (rota === '/denunciar') {
    await env.DB.prepare('INSERT OR IGNORE INTO denuncias (post,quem) VALUES (?,?)').bind(id, eu).run();
    await env.DB.prepare('UPDATE posts SET denuncias=(SELECT COUNT(*) FROM denuncias WHERE post=?1), oculto=CASE WHEN (SELECT COUNT(*) FROM denuncias WHERE post=?1)>=?2 THEN 1 ELSE oculto END WHERE id=?1').bind(id, DENUNCIAS).run();
    return [200, { ok: true }];
  }
  if (rota === '/apagar') {
    const adm = !!env.ADMIN && d.chave === env.ADMIN;
    const p = await env.DB.prepare('DELETE FROM posts WHERE id=?1 AND (dono=?2 OR ?3=1) RETURNING id').bind(id, eu, adm ? 1 : 0).first();
    if (!p) return [403, { erro: 'dono' }];
    await env.DB.batch(['fotos WHERE id', 'curtidas WHERE post', 'denuncias WHERE post'].map((t) => env.DB.prepare('DELETE FROM ' + t + '=?').bind(id)));
    return [200, { ok: true }];
  }
  return [404, { erro: 'rota' }];
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origem = req.headers.get('Origin') || '';
    const cab = { 'Access-Control-Allow-Origin': /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem) ? origem : SITE, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
    try {
      if (req.method === 'GET' && url.pathname.startsWith('/foto/')) return await foto(req, env, ctx, url.pathname.slice(6), cab);
      cab['Cache-Control'] = 'no-store';
      if (req.method === 'GET' && url.pathname === '/feed') return json(await feed(env, url), 200, cab);
      if (req.method !== 'POST') return json({ erro: 'rota' }, 404, cab);
      const r = url.pathname === '/postar' ? await postar(req, env) : await acao(req, env, url.pathname);
      return json(r[1], r[0], cab);
    } catch (e) {
      return json({ erro: 'falha' }, 500, cab);
    }
  }
};
