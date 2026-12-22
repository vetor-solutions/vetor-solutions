/* Sunset 06 v1.0 — mapa de GTA VI (nasceu do Vice Hub v0.4) */
(function () {
  "use strict";

  const VERSAO = "v1.0";
  const COR_OUTROS = "#A8B3C4";

  // ---------- armazenamento local ----------
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem("vh:" + k)); return v ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("vh:" + k, JSON.stringify(v)); } catch {} },
  };
  const encontrados = new Set(store.get("encontrados", []));
  const garagem = new Set(store.get("garagem", []));
  const salvar = () => { store.set("encontrados", [...encontrados]); store.set("garagem", [...garagem]); };

  // ---------- utilidades ----------
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const fmt = (n) => n.toLocaleString("pt-BR");
  const primeiraFrase = (t) => { const m = t.match(/^.+?[.!?](\s|$)/); return m ? m[0].trim() : t; };
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-on"), 2400);
  }
  document.querySelectorAll("#ver, #verFoot").forEach((el) => (el.textContent = VERSAO));

  // ---------- mapa ----------
  // Coordenadas dos dados = pixels do zoom 0 do gtadb (1024 px de lado, y para baixo).
  const toLL = (px, py) => L.latLng(-py, px);
  const MUNDO = L.latLngBounds([-1024, 0], [0, 768]);
  const map = L.map("map", {
    crs: L.CRS.Simple, minZoom: -1, maxZoom: 8, zoomSnap: 0.25, wheelPxPerZoomLevel: 90,
    maxBounds: MUNDO.pad(0.15), maxBoundsViscosity: 0.8,
    attributionControl: false, zoomControl: true, preferCanvas: true, tapTolerance: 20,
  });
  map.zoomControl.setPosition("bottomright");
  L.tileLayer("tiles/{z}/{z},{y},{x}.jpg", {
    minZoom: -1, maxZoom: 8, minNativeZoom: 0, maxNativeZoom: 6,
    tileSize: 256, noWrap: true, keepBuffer: 4, bounds: MUNDO,
  }).addTo(map);
  const ILHA = L.latLngBounds(toLL(170, 210), toLL(640, 780));
  map.fitBounds(ILHA, { paddingTopLeft: [8, 120], paddingBottomRight: [8, 24] });

  // ---------- estado ----------
  let D = null;                 // dados
  let locais = [], porId = new Map(), rotulos = [];
  let cats = [], grupos = [];
  let filtro = store.get("filtro", { g: -1, k: -1 }); // g: grupo (-1 = tudo); k: categoria (-1 = nenhuma)
  let esconder = store.get("esconder", false);
  let atual = null;
  let vNoMapa = null;           // veículo mostrado sozinho no mapa
  const renderer = L.canvas({ padding: 0.3, tolerance: 14 });
  const camada = L.layerGroup().addTo(map);
  const camRotulos = L.layerGroup().addTo(map);
  let selMarker = null;

  Promise.all([fetch("data/locais.json").then((r) => r.json()), fetch("data/rotulos.json").then((r) => r.json()),
    fetch("data/veiculos.json").then((r) => r.json()).catch(() => null)])
    .then(([d, r, dv]) => {
      D = d;
      grupos = d.grupos.map((g) => g[1]);
      cats = d.categorias.map((c, i) => ({ i, key: c[0], nome: c[1], cor: c[2], g: c[3], conta: !!c[4], total: 0 }));
      locais = d.locais.map((a) => {
        const c = cats[a[1]]; c.total++;
        return {
          id: a[0], k: a[1], c, tipo: d.tipos[a[2]], x: a[3], y: a[4], nome: a[5], desc: a[6], foto: a[7], area: a[8],
          ll: toLL(a[3], a[4]),
          busca: norm(a[5] + " " + d.tipos[a[2]] + " " + c.nome + " " + a[8]),
          buscaDesc: norm(a[6]),
        };
      });
      if (dv) montarVeiculos(dv);
      locais.forEach((l) => porId.set(l.id, l));
      rotulos = r.map((x) => ({ nome: x[0], ll: toLL(x[1], x[2]), nivel: x[3] }));
      if (filtro.k >= cats.length) filtro = { g: -1, k: -1 };
      montarChips();
      desenhar();
      abrirDoHash();
    })
    .catch(() => toast("Não consegui carregar os dados. Tente de novo."));

  // ---------- pinos ----------
  const feito = (l) => encontrados.has(l.id);
  function visivel(l, z) {
    if (vNoMapa) return false; // mostrando um veículo: só os pontos dele
    if (esconder && feito(l)) return false;
    if (filtro.k >= 0) return l.k === filtro.k;
    if (filtro.g >= 0) return l.c.g === filtro.g;
    // "Tudo": mapa limpo; os pinos aparecem perto do chão
    return l.c.conta ? z >= 4.5 : z >= 5.5;
  }
  function desenhar() {
    if (!D) return;
    camada.clearLayers();
    const z = map.getZoom();
    const vb = map.getBounds().pad(0.2);
    const raio = z >= 5 ? 8 : z >= 3.5 ? 6.5 : z >= 2 ? 5 : 3.5;
    for (const l of locais) {
      if (!visivel(l, z) || !vb.contains(l.ll)) continue;
      const f = feito(l);
      const m = L.circleMarker(l.ll, {
        renderer, radius: raio, weight: raio > 4 ? 2 : 1, color: "#fff", opacity: f ? 0.5 : 0.95,
        fillColor: l.c.cor, fillOpacity: f ? 0.3 : 1,
      });
      m.on("click", (e) => { L.DomEvent.stop(e); abrir(l, false); });
      camada.addLayer(m);
    }
    camRotulos.clearLayers();
    const nivel = z < 2.5 ? 1 : 2;
    if (z < 5.5) {
      const ocupados = [], tam = map.getSize();
      const largura = nivel === 1 ? 9.2 : 7;
      for (const r of rotulos) {
        if (r.nivel !== nivel || !vb.contains(r.ll)) continue;
        const pt = map.latLngToContainerPoint(r.ll);
        const w = r.nome.length * largura + 16, h = nivel === 1 ? 26 : 22;
        const box = [pt.x - w / 2, pt.y - h / 2, pt.x + w / 2, pt.y + h / 2];
        if (box[0] < 4 || box[2] > tam.x - 4) continue;
        if (ocupados.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])) continue;
        ocupados.push(box);
        L.marker(r.ll, { interactive: false, keyboard: false,
          icon: L.divIcon({ className: "lbl l" + r.nivel, html: "<span>" + esc(r.nome) + "</span>", iconSize: null }) }).addTo(camRotulos);
      }
    }
  }
  let rafD;
  const redesenhar = () => { cancelAnimationFrame(rafD); rafD = requestAnimationFrame(desenhar); };
  map.on("moveend zoomend", redesenhar);
  map.on("click", () => { fecharBusca(); fechar(); fecharCats(); });

  // ---------- filtro: chips (um grupo) + folha de categorias (uma categoria) ----------
  const chips = $("#chips");
  function montarChips() {
    const k = filtro.k >= 0 ? cats[filtro.k] : null;
    let h = k
      ? '<button class="chip chip-cat is-sel" data-act="limpar" aria-label="Tirar filtro ' + esc(k.nome) + '"><i style="--c:' + k.cor + '"></i>' + esc(k.nome) +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>'
      : '<button class="chip chip-cat" data-act="cats"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Categorias</button>';
    h += '<button class="chip" role="radio" data-g="-1" aria-checked="' + (filtro.k < 0 && filtro.g < 0) + '">Tudo</button>';
    grupos.forEach((g, i) => {
      h += '<button class="chip" role="radio" data-g="' + i + '" aria-checked="' + (filtro.k < 0 && filtro.g === i) + '">' + esc(g) + "</button>";
    });
    chips.innerHTML = h;
  }
  function aplicarFiltro(f, avisar) {
    if (f.g >= 0 || f.k >= 0) tirarVeiculoDoMapa();
    filtro = f; store.set("filtro", f);
    if (f.k >= 0) store.set("ultimaCat", cats[f.k].key);
    montarChips(); fechar(); redesenhar();
    if (avisar) {
      const n = locais.filter((l) => visivel(l, 99)).length;
      const nome = f.k >= 0 ? cats[f.k].nome : f.g >= 0 ? grupos[f.g] : null;
      if (nome) toast(fmt(n) + (esconder ? " ainda por encontrar · " : " no mapa · ") + nome);
    }
  }
  chips.addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    if (b.dataset.act === "cats") return abrirCats();
    if (b.dataset.act === "limpar") return aplicarFiltro({ g: -1, k: -1 }, false);
    const g = +b.dataset.g;
    aplicarFiltro({ g, k: -1 }, g >= 0);
    if (g >= 0 && map.getZoom() > 2) map.flyToBounds(ILHA, { paddingTopLeft: [8, 120], duration: 0.6 });
  });

  const catSheet = $("#catSheet");
  const hideFound = $("#hideFound");
  hideFound.checked = esconder;
  hideFound.addEventListener("change", () => { esconder = hideFound.checked; store.set("esconder", esconder); redesenhar(); pintarCats(); });
  function progressoCat(c) { let n = 0; for (const l of locais) if (l.k === c.i && feito(l)) n++; return n; }
  function pintarCats() {
    let h = "";
    grupos.forEach((g, gi) => {
      const lista = cats.filter((c) => c.g === gi && c.total).sort((a, b) => b.total - a.total);
      if (!lista.length) return;
      h += '<h3 class="cat-group">' + esc(g) + '</h3><ul class="cat-list">';
      for (const c of lista) {
        const n = progressoCat(c);
        const info = c.conta ? fmt(n) + " de " + fmt(c.total) : fmt(c.total);
        h += '<li><button class="cat-row' + (filtro.k === c.i ? " is-sel" : "") + '" data-k="' + c.i + '"><i style="--c:' + c.cor + '"></i><span>' + esc(c.nome) +
          "</span><small" + (c.conta && n === c.total ? ' class="ok"' : "") + ">" + info + "</small></button></li>";
      }
      h += "</ul>";
    });
    $("#catList").innerHTML = h;
  }
  function abrirCats() {
    fechar(); fecharBusca(); pintarCats();
    catSheet.classList.add("is-open"); catSheet.setAttribute("aria-hidden", "false");
    catSheet.scrollTop = 0;
  }
  function fecharCats() { catSheet.classList.remove("is-open"); catSheet.setAttribute("aria-hidden", "true"); }
  $("#catClose").addEventListener("click", fecharCats);
  $("#catList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    fecharCats();
    escolherCategoria(+b.dataset.k);
  });
  function escolherCategoria(k) {
    aplicarFiltro({ g: -1, k }, true);
    const pts = locais.filter((l) => l.k === k).map((l) => l.ll);
    if (pts.length) map.flyToBounds(L.latLngBounds(pts), { paddingTopLeft: [24, 140], paddingBottomRight: [24, 40], maxZoom: 5, duration: 0.7 });
  }

  // ---------- busca grande: categorias e locais ----------
  const q = $("#q"), res = $("#results"), qClear = $("#qClear");
  function buscar() {
    const termo = norm(q.value.trim());
    qClear.hidden = !q.value;
    if (termo.length < 2 || !D) { res.hidden = true; return; }
    const partes = termo.split(/\s+/);
    const cs = cats.filter((c) => c.total && partes.every((p) => norm(c.nome).includes(p))).slice(0, 3);
    const achados = [];
    for (const l of locais) {
      let s;
      if (partes.every((p) => l.busca.includes(p))) {
        const n = norm(l.nome);
        s = n.startsWith(termo) ? 0 : n.includes(termo) ? 1 : 2;
      } else if (partes.every((p) => l.buscaDesc.includes(p) || l.busca.includes(p))) s = 3;
      else continue;
      achados.push([s + (feito(l) ? 0.5 : 0), l]);
    }
    achados.sort((a, b) => a[0] - b[0] || a[1].nome.localeCompare(b[1].nome));
    const vs = veics.filter((v) => partes.every((p) => v.busca.includes(p)))
      .sort((a, b) => (norm(a.nome).includes(termo) ? 0 : 1) - (norm(b.nome).includes(termo) ? 0 : 1)).slice(0, 3);
    let h = cs.map((c) => '<li><button data-k="' + c.i + '"><i class="sq" style="--c:' + c.cor + '"></i><span><b>' + esc(c.nome) +
      "</b><small>Categoria · " + fmt(c.total) + " no mapa</small></span></button></li>").join("");
    h += vs.map((v) => '<li><button data-v="' + esc(v.slug) + '"><i class="sq" style="--c:' + COR_VEIC + '"></i><span><b>' + esc(v.nome) +
      "</b><small>Veículo · " + esc(v.cl.nome) + (v.pontos.length ? " · " + fmt(v.pontos.length) + " no mapa" : "") + "</small></span></button></li>").join("");
    h += achados.filter(([, l]) => !l.v).slice(0, 8).map(([, l]) => '<li><button data-id="' + esc(l.id) + '"><i style="--c:' + l.c.cor + '"></i><span><b>' + esc(l.nome) +
      "</b><small>" + esc(subtitulo(l)) + (feito(l) ? " · encontrado" : "") + "</small></span></button></li>").join("");
    res.innerHTML = h || '<li class="empty">Nada encontrado para “' + esc(q.value.trim()) + "”.</li>";
    res.hidden = false;
  }
  function fecharBusca() { res.hidden = true; }
  // nomes genéricos ("Cofre") ganham o lugar ou o começo da dica
  function subtitulo(l) {
    const extra = l.area || (l.desc ? primeiraFrase(l.desc) : "");
    const base = norm(l.nome) === norm(l.tipo) ? extra : l.tipo + (l.area ? " · " + l.area : "");
    return base.length > 70 ? base.slice(0, 68).trimEnd() + "…" : base;
  }
  q.addEventListener("input", buscar);
  q.addEventListener("focus", () => { fecharCats(); if (q.value.trim().length >= 2) buscar(); });
  q.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const b = res.querySelector("button"); if (b) b.click(); }
    if (e.key === "Escape") { fecharBusca(); q.blur(); }
  });
  qClear.addEventListener("click", () => { q.value = ""; buscar(); q.focus(); });
  res.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    fecharBusca(); q.blur();
    if (!b.dataset.v) tirarVeiculoDoMapa();
    if (b.dataset.k) { q.value = ""; qClear.hidden = true; return escolherCategoria(+b.dataset.k); }
    if (b.dataset.v) return abrirVeiculo(veicPorSlug.get(b.dataset.v));
    abrir(porId.get(b.dataset.id), true);
  });

  // ---------- ficha ----------
  const sheet = $("#sheet");
  const sImg = $("#sImg"), sPhoto = $("#sPhoto");
  sImg.addEventListener("load", () => { sPhoto.hidden = false; });
  sImg.addEventListener("error", () => { sPhoto.hidden = true; });
  function abrir(l, voar) {
    if (!l) return;
    atual = l;
    irPara("mapa"); fecharCats();
    sPhoto.hidden = true; sImg.removeAttribute("src");
    const fotoV = l.v ? fotoVeiculo(l.v) : null;
    if (fotoV) { sImg.alt = "Foto: " + l.nome; sImg.src = fotoV; }
    else if (l.foto) { sImg.alt = "Foto: " + l.nome; sImg.src = D.fotos + l.foto; }
    $("#sKicker").innerHTML = '<i style="--c:' + l.c.cor + '"></i>' + esc(l.tipo + (l.area ? " · " + l.area : ""));
    $("#sTitle").textContent = l.nome;
    const frase = l.desc ? primeiraFrase(l.desc) : "";
    $("#sLine").textContent = frase;
    $("#sLine").hidden = !frase;
    const resto = l.desc && l.desc.length > frase.length + 2 ? l.desc : "";
    $("#sMore").innerHTML = (resto ? '<p class="desc">' + esc(resto) + "</p>" : "") +
      '<p class="src">' + esc(l.c.nome) + " · fonte: Open GTA 6 Map (CC BY 4.0)</p>";
    $("#sMoreBox").open = false;
    pintarFicha();
    sheet.classList.add("is-open"); sheet.setAttribute("aria-hidden", "false");
    if (selMarker) selMarker.remove();
    selMarker = L.marker(l.ll, { interactive: false, keyboard: false, icon: L.divIcon({ className: "sel-pin", html: "<i></i>", iconSize: null }) }).addTo(map);
    // o pino fica visível acima da ficha
    requestAnimationFrame(() => {
      const z = voar ? Math.max(map.getZoom(), 5) : map.getZoom();
      const alt = window.innerWidth >= 900 ? 0 : sheet.offsetHeight || 300;
      const destino = map.unproject(map.project(l.ll, z).add([0, alt / 2 - 40]), z);
      if (voar) map.flyTo(destino, z, { duration: 0.8 }); else map.panTo(destino, { animate: true });
    });
    history.replaceState(null, "", "#l=" + encodeURIComponent(l.id));
  }
  function pintarFicha() {
    if (!atual) return;
    const f = feito(atual);
    const b = $("#sDone");
    if (atual.v) {
      b.classList.remove("is-done");
      b.textContent = "Ver ficha do veículo";
      $("#sNext").hidden = true;
      return;
    }
    $("#sNext").hidden = false;
    b.classList.toggle("is-done", f);
    const verbo = atual.c.conta ? "encontrado" : "visitado";
    b.innerHTML = f ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' + verbo[0].toUpperCase() + verbo.slice(1)
                    : "Marcar como " + verbo;
  }
  function fechar() {
    if (!sheet.classList.contains("is-open")) return;
    sheet.classList.remove("is-open"); sheet.setAttribute("aria-hidden", "true");
    if (selMarker) { selMarker.remove(); selMarker = null; }
    atual = null;
    history.replaceState(null, "", location.pathname + location.search);
  }
  $("#sClose").addEventListener("click", fechar);
  $("#sDone").addEventListener("click", () => {
    if (!atual) return;
    if (atual.v) return abrirVeiculo(atual.v);
    if (feito(atual)) encontrados.delete(atual.id);
    else {
      encontrados.add(atual.id); store.set("ultimaCat", atual.c.key); store.set("ultimoId", atual.id);
      if (navigator.vibrate) navigator.vibrate(12);
      if (atual.c.conta) {
        const n = progressoCat(atual.c);
        toast(atual.c.nome + ": " + fmt(n) + " de " + fmt(atual.c.total));
      }
    }
    salvar(); pintarFicha(); redesenhar();
  });
  // próximo: o mais perto, da mesma categoria, ainda não encontrado
  function proximo(de) {
    let best = null, bd = Infinity;
    for (const l of locais) {
      if (l.k !== de.k || l === de || feito(l)) continue;
      const d = (l.x - de.x) ** 2 + (l.y - de.y) ** 2;
      if (d < bd) { bd = d; best = l; }
    }
    return best;
  }
  $("#sNext").addEventListener("click", () => {
    if (!atual) return;
    const p = proximo(atual);
    if (p) abrir(p, true); else toast("Nada mais por encontrar em " + atual.c.nome);
  });
  let y0 = null;
  [sheet, catSheet].forEach((el) => {
    el.addEventListener("touchstart", (e) => { y0 = el.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) { el === sheet ? fechar() : fecharCats(); }
      y0 = null;
    }, { passive: true });
  });
  function abrirDoHash() {
    const m = location.hash.match(/^#l=(.+)$/);
    if (m) abrir(porId.get(decodeURIComponent(m[1])), true);
    const mt = location.hash.match(/^#(veiculos|guia|mais)$/);
    if (mt) irPara(mt[1]);
    const mv = location.hash.match(/^#v=(.+)$/);
    if (mv) abrirVeiculo(veicPorSlug.get(decodeURIComponent(mv[1])));
  }
  window.addEventListener("hashchange", abrirDoHash);


  // ---------- veículos ----------
  const COR_VEIC = "#7DD3FC";
  const STATS = [["vel", "Velocidade"], ["acel", "Aceleração"], ["dir", "Dirigibilidade"], ["off", "Off-road"], ["res", "Resistência"]];
  const ORDENS = [["vel", "Mais rápidos"], ["off", "Melhor off-road"], ["res", "Mais resistentes"], ["az", "A–Z"]];
  let DV = null, veics = [], veicPorSlug = new Map(), vChip = store.get("vChip", -1), vOrdem = store.get("vOrdem", 0);
  let vAtual = null;
  const camVeic = L.layerGroup().addTo(map);
  function fotoVeiculo(v) {
    if (v.f) return "veiculos/fotos/" + v.slug + ".webp";
    if (v.fo && D) return D.fotos + v.fo.replace(/^screenshots\//, "");
    return null;
  }
  function montarVeiculos(dv) {
    DV = dv;
    const classes = dv.classes.map((c) => ({ key: c[0], nome: c[1], chip: c[2] }));
    veics = dv.v.map((a) => ({
      slug: a.s, nome: a.n, marca: a.m, cl: classes[a.c], st: a.st, pl: a.p, reg: a.reg, lug: a.lug, tr: a.tr, real: a.real,
      cj: a.cj, resumo: a.r, como: a.como || [], onde: a.onde, pontos: a.pt || [], ogm: a.ogm || [], f: a.f, fo: a.fo, url: a.u,
      busca: norm([a.n, a.m, classes[a.c].nome, a.cj || "", a.real || ""].join(" ")),
    }));
    veics.forEach((v) => veicPorSlug.set(v.slug, v));
    // vagas de carros: os pontos onde cada modelo pode aparecer viram uma camada do mapa
    const g = Math.max(0, grupos.indexOf("Outros"));
    const cat = { i: cats.length, key: "carspot", nome: "Vagas de carros", cor: COR_VEIC, g, conta: false, total: 0 };
    cats.push(cat);
    D.tipos.push("Vaga de carro");
    for (const v of veics) v.pontos.forEach((p, j) => {
      cat.total++;
      locais.push({ id: "vg-" + v.slug + "-" + j, k: cat.i, c: cat, tipo: "Vaga de carro", x: p[0], y: p[1], nome: v.nome,
        desc: "Pode estar estacionado aqui, mas nem sempre está." + (v.resumo ? " " + v.resumo : ""), foto: null, area: p[2] || "",
        ll: toLL(p[0], p[1]), v, busca: norm(v.nome + " vaga carro " + (p[2] || "")), buscaDesc: "" });
    });
  }
  const vChips = $("#vChips"), vList = $("#vList"), vq = $("#vq"), vqClear = $("#vqClear");
  function pintarChipsV() {
    if (!DV) return;
    let h = '<button class="chip" role="radio" data-c="-1" aria-checked="' + (vChip === -1) + '">Todos</button>';
    DV.chips.forEach((c, i) => { h += '<button class="chip" role="radio" data-c="' + i + '" aria-checked="' + (vChip === i) + '">' + esc(c) + "</button>"; });
    h += '<button class="chip" role="radio" data-c="-2" aria-checked="' + (vChip === -2) + '">Minha garagem' + (garagem.size ? " · " + garagem.size : "") + "</button>";
    vChips.innerHTML = h;
  }
  function pintarListaV() {
    if (!DV) { vList.innerHTML = '<li class="empty">Carregando veículos…</li>'; return; }
    pintarChipsV();
    const termo = norm(vq.value.trim()), partes = termo.split(/\s+/).filter(Boolean);
    vqClear.hidden = !vq.value;
    let lista = veics.filter((v) => (vChip === -1 || (vChip === -2 ? garagem.has(v.slug) : v.cl.chip === vChip)) &&
      partes.every((p) => v.busca.includes(p)));
    const o = ORDENS[vOrdem][0];
    $("#vSortNome").textContent = ORDENS[vOrdem][1];
    if (o === "az") lista.sort((a, b) => a.nome.localeCompare(b.nome));
    else lista.sort((a, b) => ((b.st && b.st[o]) ?? -1) - ((a.st && a.st[o]) ?? -1) || a.nome.localeCompare(b.nome));
    $("#vConta").textContent = fmt(lista.length) + (lista.length === 1 ? " veículo" : " veículos");
    const lbl = o === "az" ? "vel" : o;
    vList.innerHTML = lista.slice(0, 300).map((v) => {
      const f = fotoVeiculo(v), val = v.st ? v.st[lbl] : null;
      return '<li><button class="vrow" data-v="' + esc(v.slug) + '">' +
        (f ? '<img src="' + esc(f) + '" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement(\'i\'),{className:\'vph\'}))">' : '<i class="vph"></i>') +
        '<span class="vrow-t"><b>' + esc(v.nome) + "</b><small>" + esc(v.cj ? "Standout · " + v.cj : v.cl.nome) + (garagem.has(v.slug) ? " · na garagem" : "") + "</small></span>" +
        (val != null ? '<span class="vrow-n"><em style="--p:' + val * 10 + '%"></em><small>' + val.toFixed(1) + "</small></span>" : "") +
        "</button></li>";
    }).join("") || '<li class="empty">Nenhum veículo encontrado.</li>';
  }
  vChips.addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    vChip = +b.dataset.c; store.set("vChip", vChip); pintarListaV();
    $("#view-veiculos").scrollTop = 0;
  });
  $("#vSort").addEventListener("click", () => { vOrdem = (vOrdem + 1) % ORDENS.length; store.set("vOrdem", vOrdem); pintarListaV(); });
  vq.addEventListener("input", pintarListaV);
  vq.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === "Escape") vq.blur(); });
  vqClear.addEventListener("click", () => { vq.value = ""; pintarListaV(); vq.focus(); });
  vList.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) abrirVeiculo(veicPorSlug.get(b.dataset.v)); });

  const vFicha = $("#vFicha"), vfImg = $("#vfImg"), vfPhoto = $("#vfPhoto");
  vfImg.addEventListener("load", () => vfPhoto.classList.remove("is-empty"));
  vfImg.addEventListener("error", () => vfPhoto.classList.add("is-empty"));
  const lugaresNoMapa = (v) => v.pontos.length + v.ogm.filter((id) => porId.has(id)).length;
  function barra(nome, val, extra) {
    return '<div class="vstat"><span>' + nome + "</span><i><em style=\"--p:" + (val == null ? 0 : val * 10) + '%"></em></i><b>' +
      (val == null ? "–" : val.toFixed(1)) + "</b>" + (extra ? '<small>' + esc(extra) + "</small>" : "") + "</div>";
  }
  function abrirVeiculo(v) {
    if (!v) return;
    vAtual = v;
    if ($("#view-veiculos").hidden) irPara("veiculos");
    fechar();
    const f = fotoVeiculo(v);
    vfPhoto.classList.toggle("is-empty", !f);
    if (f) { vfImg.src = f; vfImg.alt = "Foto: " + v.nome; } else vfImg.removeAttribute("src");
    $("#vfKicker").innerHTML = '<i style="--c:' + COR_VEIC + '"></i>' + esc([v.cj ? "Standout · " + v.cj : v.cl.nome, v.marca].filter(Boolean).join(" · "));
    $("#vfTitle").textContent = v.nome;
    $("#vfResumo").textContent = v.resumo || "";
    $("#vfResumo").hidden = !v.resumo;
    const n = lugaresNoMapa(v), bm = $("#vfMapa");
    bm.disabled = !n;
    bm.innerHTML = n ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>Ver no mapa · ' + fmt(n) + (n === 1 ? " local" : " locais")
                     : "Sem local no mapa ainda";
    pintarGaragem();
    $("#vfStats").innerHTML = v.st ? STATS.map(([k, nome]) => barra(nome, v.st[k])).join("") : '<p class="vnone">Sem estatísticas publicadas para este veículo.</p>';
    if (v.pl) {
      const p = v.pl, t = { vel: p.tun_vel, acel: p.tun_acel, res: p.tun_res };
      $("#vfPlanilha").innerHTML = '<details class="vplan"><summary>Na sua planilha</summary>' +
        STATS.map(([k, nome]) => barra(nome, typeof p[k] === "number" ? p[k] : null, (typeof p[k] === "string" ? p[k] : "") + (t[k] ? " · com tuning " + t[k] : ""))).join("") +
        (p.nota ? '<p class="vnota">' + esc(p.nota) + "</p>" : "") + "</details>";
    } else $("#vfPlanilha").innerHTML = "";
    const fatos = [["Registro", v.reg != null ? "$" + fmt(v.reg) : null], ["Lugares", v.lug], ["Tração", v.tr], ["Inspirado em", v.real]].filter((x) => x[1] != null && x[1] !== "");
    $("#vfFatos").innerHTML = fatos.map(([a, b]) => "<dt>" + a + "</dt><dd>" + esc(String(b)) + "</dd>").join("");
    let como = v.como.map((c) => "<li><b>" + esc(c.m || c[0] || "") + "</b>" + esc(c.t || c[1] || "") + "</li>").join("");
    if (v.onde) como += "<li><b>Onde</b>" + esc(v.onde) + "</li>";
    $("#vfComo").innerHTML = como ? '<h3 class="vh3">Como conseguir</h3><ul class="vcomo">' + como + "</ul>" : "";
    $("#vfFonte").innerHTML = 'Dados: <a href="' + esc(v.url) + '" target="_blank" rel="noopener">GTA Town</a>' +
      (v.ogm.length ? " · pontos: Open GTA 6 Map" : "") + (v.pl ? " · sua planilha" : "");
    vFicha.hidden = false; vFicha.scrollTop = 0;
    history.replaceState(null, "", "#v=" + encodeURIComponent(v.slug));
  }
  function pintarGaragem() {
    const on = vAtual && garagem.has(vAtual.slug), b = $("#vfGaragem");
    b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Tirar da garagem" : "Tenho na garagem");
  }
  function fecharVeiculo() {
    vFicha.hidden = true;
    history.replaceState(null, "", location.pathname + location.search);
    pintarListaV();
  }
  $("#vfBack").addEventListener("click", fecharVeiculo);
  $("#vfGaragem").addEventListener("click", () => {
    if (!vAtual) return;
    if (garagem.has(vAtual.slug)) { garagem.delete(vAtual.slug); toast("Saiu da sua garagem"); }
    else { garagem.add(vAtual.slug); toast("Na sua garagem · " + garagem.size + (garagem.size === 1 ? " veículo" : " veículos")); if (navigator.vibrate) navigator.vibrate(12); }
    salvar(); pintarGaragem();
  });
  // ver no mapa: só os pontos deste veículo, com uma faixa no topo
  function verNoMapa(v) {
    vNoMapa = v;
    irPara("mapa");
    aplicarFiltro({ g: -1, k: -1 }, false);
    camVeic.clearLayers();
    const pts = [];
    const lista = [...v.ogm.map((id) => porId.get(id)).filter(Boolean), ...locais.filter((l) => l.v === v)];
    lista.forEach((l, i) => {
      pts.push(l.ll);
      const m = L.marker(l.ll, { keyboard: false, riseOnHover: true, zIndexOffset: 1000,
        icon: L.divIcon({ className: "vpin", html: "<b>" + (lista.length > 1 ? '<span style="transform:rotate(45deg)">' + (i + 1) + "</span>" : "") + "</b>", iconSize: null }) });
      m.on("click", (e) => { L.DomEvent.stop(e); abrir(l, false); });
      camVeic.addLayer(m);
    });
    $("#vBanner").hidden = false; $("#chips").hidden = true;
    const f = fotoVeiculo(v), bi = $("#vBannerImg");
    bi.hidden = !f; if (f) bi.src = f;
    $("#vBannerNome").textContent = v.nome;
    $("#vBannerInfo").textContent = fmt(pts.length) + (pts.length === 1 ? " local" : " locais") + " · toque num ponto";
    redesenhar();
    if (pts.length === 1) map.flyTo(pts[0], 6, { duration: 0.8 });
    else if (pts.length) map.flyToBounds(L.latLngBounds(pts), { paddingTopLeft: [40, 170], paddingBottomRight: [40, 60], maxZoom: 5, duration: 0.7 });
  }
  function tirarVeiculoDoMapa() {
    if (!vNoMapa) return;
    vNoMapa = null; camVeic.clearLayers();
    $("#vBanner").hidden = true; $("#chips").hidden = false;
    redesenhar();
  }
  $("#vfMapa").addEventListener("click", () => { if (vAtual) verNoMapa(vAtual); });
  $("#vBannerX").addEventListener("click", () => { fechar(); tirarVeiculoDoMapa(); });
  $("#vBannerOpen").addEventListener("click", () => { if (vNoMapa) abrirVeiculo(vNoMapa); });

  // ---------- telas ----------
  const tabs = document.querySelectorAll(".tab");
  function irPara(v) {
    tabs.forEach((t) => {
      const on = t.dataset.view === v;
      t.classList.toggle("is-on", on);
      if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    $("#view-guia").hidden = v !== "guia";
    $("#view-veiculos").hidden = v !== "veiculos";
    $("#vFicha").hidden = true;
    $("#view-mais").hidden = v !== "mais";
    $("#top").hidden = v !== "mapa";
    if (v !== "mapa") { fechar(); fecharCats(); }
    if (v === "veiculos") pintarListaV();
    if (v === "mapa") setTimeout(() => map.invalidateSize(), 0);
  }
  tabs.forEach((t) => t.addEventListener("click", () => irPara(t.dataset.view)));

  // ---------- guia: atalhos para o mapa ----------
  $("#view-guia").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ir-cat],[data-ir-tab]"); if (!b) return;
    if (b.dataset.irTab) return irPara(b.dataset.irTab);
    const c = cats.find((x) => x.key === b.dataset.irCat);
    if (!c) return;
    irPara("mapa");
    escolherCategoria(c.i);
  });

  // ---------- mais: instalar, cópia do progresso ----------
  let promptInstalar = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptInstalar = e; });
  const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (instalado) $("#installHint").textContent = "Já está instalado neste aparelho";
  $("#btnInstall").addEventListener("click", async () => {
    if (instalado) return toast("O Sunset 06 já está na sua tela inicial");
    if (promptInstalar) { promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; return; }
    toast(ehIOS ? "No Safari: toque em Compartilhar e depois em “Adicionar à Tela de Início”"
                : "No menu do navegador, toque em “Instalar app” ou “Adicionar à tela inicial”");
  });
  $("#btnBackup").addEventListener("click", () => {
    const dados = { app: "sunset06", versao: VERSAO, data: new Date().toISOString(),
      encontrados: [...encontrados], garagem: [...garagem] };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: "application/json" }));
    a.download = "sunset06-progresso-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    toast("Cópia salva com " + fmt(encontrados.size) + " itens");
  });
  $("#btnRestore").addEventListener("click", () => $("#fileRestore").click());
  $("#fileRestore").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if ((d.app !== "sunset06" && d.app !== "vicehub") || !Array.isArray(d.encontrados)) throw 0;
      d.encontrados.forEach((id) => encontrados.add(id));
      (d.garagem || []).forEach((id) => garagem.add(id));
      salvar(); redesenhar();
      toast("Progresso restaurado: " + fmt(encontrados.size) + " itens");
    } catch { toast("Esse arquivo não é uma cópia do Sunset 06"); }
    e.target.value = "";
  });

  // ---------- PWA ----------
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
