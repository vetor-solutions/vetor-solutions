window.Comum = (() => {
  const M = window.MARCA;
  const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => MAPA[c]);
  const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const slug = s => semAcento(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const prefixo = 'site:' + slug(M.nome) + ':';
  const preco = n => !Number(n) ? 'preço a definir' : 'R$ ' + Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const fotoOk = u => typeof u === 'string' && /^(https:\/\/[^\s"'<>]+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|(?!.*\.\.)[\w./-]+)$/.test(u);
  const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

  const ls = {
    chave: k => prefixo + k,
    ler(k) { try { return JSON.parse(localStorage.getItem(prefixo + k)); } catch { return null; } },
    gravar(k, v) { try { localStorage.setItem(prefixo + k, JSON.stringify(v)); return true; } catch { return false; } },
    apagar(k) { try { localStorage.removeItem(prefixo + k); } catch {} }
  };

  function aplicarMarca() {
    const r = document.documentElement.style;
    for (const [k, v] of Object.entries(M.cores)) r.setProperty('--c-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), v);
    r.setProperty('--f-titulo', `"${M.fontes.titulo}", "Bodoni 72", Didot, Georgia, serif`);
    r.setProperty('--f-texto', `"${M.fontes.texto}", system-ui, -apple-system, "Segoe UI", sans-serif`);
    if (M.fontes.google) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?' + M.fontes.google + '&display=swap';
      document.head.append(l);
    }
    let t = document.querySelector('meta[name="theme-color"]');
    if (!t) { t = document.createElement('meta'); t.name = 'theme-color'; document.head.append(t); }
    t.content = M.cores.gelo;
  }

  const horariosOk = h => Array.isArray(h) && h.length === 7 && h.every(d => Array.isArray(d) && d.every(t => Array.isArray(t) && HORA.test(t[0]) && HORA.test(t[1])));

  function padrao() {
    return {
      cardapio: M.itens.map((it, i) => ({ selos: [], foto: '', destaque: false, disponivel: true, ...it, ordem: i })),
      horarios: M.horarios,
      aviso: { texto: '', ativo: false }
    };
  }

  function normal(d) {
    if (!d || !Array.isArray(d.cardapio) || !d.cardapio.length) return null;
    const cardapio = d.cardapio.filter(i => i && typeof i.id === 'string' && typeof i.nome === 'string').map((i, n) => ({
      id: i.id, cat: String(i.cat || ''), nome: i.nome, desc: String(i.desc || ''), origem: String(i.origem || ''),
      preco: Number(i.preco) || 0, selos: Array.isArray(i.selos) ? i.selos.map(String) : [],
      foto: fotoOk(i.foto) ? i.foto : '', destaque: i.destaque === true, disponivel: i.disponivel !== false,
      ordem: Number.isFinite(Number(i.ordem)) ? Number(i.ordem) : n,
      desenho: i.desenho && typeof i.desenho === 'object' ? i.desenho : null
    })).sort((a, b) => a.ordem - b.ordem);
    if (!cardapio.length) return null;
    const a = d.aviso || {};
    return { cardapio, horarios: horariosOk(d.horarios) ? d.horarios : M.horarios, aviso: { texto: String(a.texto || '').slice(0, 140), ativo: a.ativo === true } };
  }

  function carregar(aoMudar) {
    const k = M.api ? 'cache' : 'demo';
    aoMudar(normal(ls.ler(k)) || padrao());
    addEventListener('storage', e => { if (e.key === prefixo + k) aoMudar(normal(ls.ler(k)) || padrao()); });
    if (!M.api) return;
    fetch(M.api + '?acao=cardapio').then(r => r.json()).then(d => {
      const e = d && d.ok && normal(d);
      if (!e) return;
      const novo = JSON.stringify(e);
      if (novo === JSON.stringify(normal(ls.ler(k)))) return;
      ls.gravar(k, e);
      aoMudar(e);
    }).catch(() => {});
  }

  return { M, esc, semAcento, slug, preco, fotoOk, horariosOk, HORA, ls, aplicarMarca, padrao, normal, carregar, demo: !M.api };
})();
