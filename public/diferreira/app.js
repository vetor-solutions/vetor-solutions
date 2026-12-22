// Di Ferreira — código compartilhado por todas as páginas.
// Dados da loja, sacola/pedido, menu, drawer e o som ambiente do cabeçalho.
const RAIZ_REL = ((document.querySelector('link[rel="stylesheet"][href$="tailwind.css"]')?.getAttribute('href') || '').includes('../') ? '../' : '');

const CONFIG = {
      marca: 'Di.Ferreira · Especial Coffee Uai',
      cidade: 'Três Corações, MG',
      endereco: 'Av. do Centenário, 772 · Treviso · Três Corações/MG · CEP 37417-550',
      razaoSocial: 'Carolina Florêncio Alexandre Pereira',
      documento: 'CPF ***.165.266-**',
      mapa: '50318',
      horario: 'Seg a sáb · 8h às 18h',
      email: 'dfpcafeicultura@gmail.com',
      // Formato internacional sem espaços: 55 + DDD + número
      whatsapp: '5535991598535',
      instagram: 'https://instagram.com/diferreiracoffeeuai',
      facebook: 'https://www.facebook.com/profile.php?id=61595616381347',
      linktree: 'https://linktr.ee/diferreiracoffeeuai',
      spotifyPlaylistUrl: 'https://open.spotify.com/search/cafe%20especial%20calm%20instrumental',
      youtubePlaylistUrl: 'https://music.youtube.com/search?q=cafe+calm+instrumental',
    };

    // Catálogo real da loja (Vinha Lab, 12/2026). Preço e peso por pacote (campo peso; padrão 250 g).
    const PRODUTOS = [
      {
        id: 'frescor-abacaxi',
        nome: 'Frescor Abacaxi',
        categoria: 'Especiais',
        preco: 44.9,
        pontos: '86',
        img: 'img/cafe-ok/abacaxi.webp',
        badge: 'Destaque',
        notas: ['Frutas amarelas', 'Abacaxi', 'Final doce'],
        perfil: { docura: 5, acidez: 3, corpo: 3 },
        descricao: 'Frutado, com frutas amarelas maduras, abacaxi marcante e finalização longa e doce.',
        permiteMoagem: true,
      },
      {
        id: 'frescor-cereja',
        nome: 'Frescor Cereja',
        categoria: 'Especiais',
        preco: 45.9,
        pontos: '88',
        img: 'img/cafe-ok/cereja.webp',
        badge: '88 pontos',
        notas: ['Frutas vermelhas', 'Hibisco', 'Refrescante'],
        perfil: { docura: 4, acidez: 5, corpo: 3 },
        descricao: 'Complexo, com frutas negras e vermelhas, hibisco, acidez muito pronunciada e refrescante — lembra cereja.',
        permiteMoagem: true,
      },
      {
        id: 'mel-laranjeira',
        nome: 'Mel de Laranjeira',
        categoria: 'Especiais',
        preco: 45.9,
        pontos: '',
        img: 'img/cafe-ok/laranja.webp',
        badge: 'Fermentado',
        notas: ['Mel de jataí', 'Flor de laranjeira', 'Capim-limão'],
        perfil: { docura: 5, acidez: 4, corpo: 4 },
        descricao: 'Fermentado de torra média, com notas de mel de abelha jataí, flor de laranjeira e capim-limão.',
        permiteMoagem: true,
      },
      {
        id: 'frutas-amarelas',
        nome: 'Frutas Amarelas e Melaço',
        categoria: 'Especiais',
        preco: 45.9,
        pontos: '',
        img: 'img/cafe-ok/frutas.webp',
        badge: 'Fermentado',
        notas: ['Chocolate', 'Laranja', 'Melaço'],
        perfil: { docura: 5, acidez: 4, corpo: 4 },
        descricao: 'Fermentado de corpo cremoso, com chocolate, laranja, ameixa amarela e melaço. Final doce.',
        permiteMoagem: true,
      },
      {
        id: 'alto-caparao',
        nome: 'Alto do Caparaó',
        categoria: 'Especiais',
        preco: 44.9,
        pontos: '',
        img: 'img/cafe-ok/caparao.webp',
        badge: 'Serra do Caparaó',
        notas: ['Chocolate ao leite', 'Avelã', 'Cítrico'],
        perfil: { docura: 5, acidez: 3, corpo: 4 },
        descricao: '100% arábica da Serra do Caparaó, torra média, com chocolate ao leite, avelã e um toque cítrico.',
        permiteMoagem: true,
      },
      {
        id: 'moranguete',
        nome: 'Moranguete',
        categoria: 'Especiais',
        preco: 44.9,
        pontos: '',
        img: 'img/cafe-ok/morango.webp',
        badge: 'Vinoso',
        notas: ['Chocolate suíço', 'Frutas vermelhas', 'Licoroso'],
        perfil: { docura: 4, acidez: 4, corpo: 4 },
        descricao: 'Perfil vinoso e licoroso, com notas de chocolate suíço e frutas vermelhas.',
        permiteMoagem: true,
      },
      {
        id: 'premium-gourmet',
        peso: '500 g',
        nome: 'Café Premium Gourmet',
        categoria: 'Gourmet',
        preco: 44.9,
        pontos: '',
        img: 'img/cafe-ok/gourmet.webp',
        badge: 'Dia a dia',
        notas: ['Chocolate', 'Caramelo', 'Final marcante'],
        perfil: { docura: 4, acidez: 2, corpo: 5 },
        descricao: 'Encorpado, com notas de chocolate e caramelo. Vai bem no café do dia a dia e no espresso.',
        permiteMoagem: true,
      },
      {
        id: 'tradicional',
        peso: '500 g',
        nome: 'Café Tradicional',
        categoria: 'Tradicional',
        preco: 34.9,
        pontos: '',
        img: 'img/cafe-ok/tradicional.webp',
        badge: 'Da roça',
        notas: ['Da roça'],
        descricao: 'Aquele cafezinho que faz lembrar da roça.',
        permiteMoagem: true,
      },
    ];

    // v3.0: os produtos vêm da planilha que o dono edita pelo painel (fora do site). A lista acima é só o plano B
    // (sem internet ou planilha fora do ar). Última lista boa fica guardada no navegador para abrir instantâneo.
    const API_PRODUTOS = 'https://script.google.com/macros/s/AKfycbwMrRAp_BGKkjj1Iq-dFpicBvu6sAdJSEcFr376pn6GG1pvT5BLZ8__mRuwWm5Pmk_q/exec?acao=produtos';
    const CACHE_PRODUTOS = 'di_ferreira_produtos_v1';
    const IMG_OK = /^(https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]+&sz=w\d+|img\/[\w\/.-]+)$/;
    function srcImg(p) { return /^https:/.test(p) ? p : RAIZ_REL + p; }
    function txt(v) { return String(v == null ? '' : v).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c])); }
    function normalizaProduto(p) {
      if (!p || !p.id || !p.nome || !(Number(p.preco) > 0)) return null;
      return {
        id: String(p.id).replace(/[^\w-]/g, ''),
        nome: txt(p.nome),
        categoria: txt(p.categoria || 'Cafés'),
        preco: Number(p.preco),
        pontos: txt(p.pontos),
        img: IMG_OK.test(String(p.img || '')) ? String(p.img) : 'img/graos.webp',
        badge: txt(p.badge),
        notas: (Array.isArray(p.notas) ? p.notas : []).map(txt),
        perfil: p.perfil || { docura: 3, acidez: 3, corpo: 3 },
        descricao: txt(p.descricao),
        permiteMoagem: p.permiteMoagem !== false,
        peso: /^\d{1,4}(,\d{1,2})? (g|kg)$/.test(String(p.peso || '')) ? String(p.peso) : '250 g',
        estoqueGraos: Number.isInteger(p.estoqueGraos) && p.estoqueGraos >= 0 ? p.estoqueGraos : null,
        estoqueMoido: Number.isInteger(p.estoqueMoido) && p.estoqueMoido >= 0 ? p.estoqueMoido : null,
        estoqueAviso: p.estoqueAviso === 'numero' ? 'numero' : 'poucas',
        tag: txt(String(p.tag || '').slice(0, 24)),
        tagCor: /^#[0-9a-fA-F]{6}$/.test(String(p.tagCor || '')) ? String(p.tagCor) : '#8C5A3C',
      };
    }
    // v4.4: estoque opcional (aviso com 5 ou menos; 0 = esgotado) e tag livre escolhida pelo Diego no painel.
    // v4.6: grãos inteiros e moído contam separado, no mesmo produto (pedido do Diego, sem duplicar produto).
    const ESTOQUE_POUCO = 5;
    function esgotadoTipo(cafe, tipo) {
      if (!cafe) return false;
      if (!cafe.permiteMoagem) return cafe.estoqueGraos === 0; // sem moagem: so existe um estoque (fica em estoqueGraos)
      const v = tipo === 'inteiro' ? cafe.estoqueGraos : cafe.estoqueMoido;
      return v === 0;
    }
    function esgotado(cafe) {
      if (!cafe) return false;
      if (!cafe.permiteMoagem) return cafe.estoqueGraos === 0;
      // só trava o botão "Adicionar" inteiro quando as DUAS formas (grãos e moído) estiverem zeradas.
      return cafe.estoqueGraos === 0 && cafe.estoqueMoido === 0;
    }
    function corTextoTag(h) { const n = parseInt(h.slice(1), 16); return (((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000) > 150 ? '#1E1512' : '#FFFFFF'; }
    function tagsExtras(cafe) {
      let h = '';
      if (cafe.tag) h += `<span class="df-tag" style="background:${cafe.tagCor};color:${corTextoTag(cafe.tagCor)}">${cafe.tag}</span>`;
      const avisoDe = (n, rotulo) => {
        if (n === 0) return `<span class="df-tag df-tag--esgotado">${rotulo}esgotado</span>`;
        if (n != null && n <= ESTOQUE_POUCO) {
          const t = cafe.estoqueAviso === 'numero' ? (n === 1 ? `resta 1 unidade` : `restam ${n} unidades`) : 'restam poucas unidades';
          return `<span class="df-tag df-tag--estoque">${rotulo}${t}</span>`;
        }
        return '';
      };
      if (!cafe.permiteMoagem) { h += avisoDe(cafe.estoqueGraos, ''); }
      else {
        h += avisoDe(cafe.estoqueGraos, 'Grãos: ');
        h += avisoDe(cafe.estoqueMoido, 'Moído: ');
      }
      return h;
    }
    function aplicaProdutos(lista) {
      const ok = (Array.isArray(lista) ? lista : []).map(normalizaProduto).filter(Boolean);
      if (!ok.length) return false;
      PRODUTOS.splice(0, PRODUTOS.length, ...ok);
      return true;
    }
    function pesoDeItem(item) { const c = PRODUTOS.find((p) => p.id === item.cafeId); return (c && c.peso) || item.peso || '250 g'; }
    aplicaProdutos(PRODUTOS.slice());
    try {
      const guardado = JSON.parse(localStorage.getItem(CACHE_PRODUTOS) || 'null');
      if (guardado) aplicaProdutos(guardado.produtos);
    } catch (e) {}
    async function atualizaProdutos() {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 10000);
        const r = await fetch(API_PRODUTOS, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(t);
        const j = await r.json();
        if (!j || !j.ok || !Array.isArray(j.produtos)) return;
        const antes = JSON.stringify(PRODUTOS);
        if (!aplicaProdutos(j.produtos)) return;
        try { localStorage.setItem(CACHE_PRODUTOS, JSON.stringify({ produtos: j.produtos })); } catch (e) {}
        if (JSON.stringify(PRODUTOS) !== antes) {
          garanteSelecoes();
          document.dispatchEvent(new Event('produtos:atualizados'));
        }
      } catch (e) {}
    }

    const MOAGENS = ['Grãos inteiros', 'Moído · V60 / Melitta', 'Moído · Prensa Francesa', 'Moído · Moka / Italiana', 'Moído · Espresso'];

    
const SOUNDSCAPES = [
      {
        id: 'manha',
        nome: 'Manhã em Minas',
        desc: 'Acordes quentes de piano elétrico suave',
        chords: [
          [261.63, 329.63, 392.00, 493.88], // Cmaj7
          [220.00, 261.63, 329.63, 392.00], // Am7
          [174.61, 220.00, 261.63, 329.63], // Fmaj7
          [196.00, 246.94, 293.66, 349.23], // G7
        ],
        tempoMs: 4200,
      },
      {
        id: 'cafeteria',
        nome: 'Cafeteria Lo-Fi',
        desc: 'Harmonia jazz calma e atmosfera acolhedora',
        chords: [
          [293.66, 349.23, 440.00, 523.25], // Dm7
          [196.00, 246.94, 329.63, 349.23], // G13
          [261.63, 329.63, 392.00, 493.88], // Cmaj7
          [220.00, 261.63, 329.63, 440.00], // Am7
        ],
        tempoMs: 3600,
      },
      {
        id: 'silencio',
        nome: 'Foco Silencioso',
        desc: 'Notas lentas e profundas para passar café em paz',
        chords: [
          [174.61, 261.63, 329.63], // Fmaj7 open
          [164.81, 246.94, 329.63], // Em
          [146.83, 220.00, 293.66], // Dm
          [130.81, 196.00, 246.94], // Cmaj7 low
        ],
        tempoMs: 5200,
      },
    ];

    // ==================== ESTADO ====================
    
const state = {
      catalogFilter: 'Todos',
      cardSelections: {},
      cart: [],
      methodId: 'v60',
      waterMl: 240,
      strength: 'equilibrado',
      timerSeconds: 0,
      timerRunning: false,
      timerSound: true,
      timerInterval: null,
      lastPhaseIdx: -1,
      recipeFilter: 'Todas',
      selectedRecipeId: 'espresso-tonica',
      recipeServings: 1,
      checkedIngredients: {},
      soundscapeId: 'manha',
      ambientPlaying: false,
      ambientVolume: 0.6,
      rainEnabled: true,
    };

    // Inicializar seleções padrão dos cards do catálogo
    function garanteSelecoes() {
      PRODUTOS.forEach((c) => {
        if (!state.cardSelections[c.id]) {
          state.cardSelections[c.id] = c.permiteMoagem ? { tipo: '', metodo: MOAGENS[1], moagem: '' } : { moagem: 'Sachês individuais' };
        }
      });
    }
    garanteSelecoes();

    // Recuperar sacola do localStorage com segurança
    try {
      const saved = localStorage.getItem('di_ferreira_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) state.cart = parsed;
      }
    } catch (e) {}

    function saveCart() {
      try {
        localStorage.setItem('di_ferreira_cart', JSON.stringify(state.cart));
      } catch (e) {}
    }

    // ==================== UTILITÁRIOS ====================
    
function formatBRL(v) {
      return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function formatClock(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    let toastTimeout = null;
    function showToast(msg) {
      const el = document.getElementById('toast');
      const txt = document.getElementById('toastText');
      if (!el || !txt) return;
      txt.textContent = msg;
      el.classList.remove('opacity-0', 'translate-y-3');
      el.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-3');
        el.classList.remove('opacity-100', 'translate-y-0');
      }, 2400);
    }

    // ==================== CATÁLOGO ====================
    
function renderCatalogFilters() {
      const cats = ['Todos', ...new Set(PRODUTOS.map((c) => c.categoria))];
      const container = document.getElementById('catalogFilters');
      if (!container) return;
      container.innerHTML = cats.map((cat) => {
        const active = state.catalogFilter === cat;
        return `<button type="button" data-cat="${cat}" class="cat-filter-btn chipv px-4 py-2 rounded-none text-xs sm:text-sm font-medium whitespace-nowrap transition-colors min-h-[38px] ${
          active
            ? 'bg-espresso text-creme shadow-sm'
            : 'bg-creme text-torra border border-areia hover:border-caramelo'
        }">${cat}</button>`;
      }).join('');

      container.querySelectorAll('.cat-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.catalogFilter = btn.dataset.cat;
          renderCatalogFilters();
          renderCatalogGrid();
        });
      });
    }

    function renderCatalogGrid() {
      const grid = document.getElementById('catalogGrid');
      if (!grid) return;
      const list = state.catalogFilter === 'Todos'
        ? PRODUTOS
        : PRODUTOS.filter((c) => c.categoria === state.catalogFilter);

      grid.innerHTML = list.map((cafe) => {
        const sel = state.cardSelections[cafe.id];
        return `
          <article id="cafe-${cafe.id}" class="rounded-none bg-white border border-areia overflow-hidden flex flex-col justify-between hover:border-caramelo/60 hover:shadow-md transition-all">
            <div>
              <div class="relative aspect-[4/5] overflow-hidden bg-creme fc-abre" data-ficha="${cafe.id}">
                <img src="${srcImg(cafe.img)}" alt="Pacote do café ${cafe.nome} da Di.Ferreira" class="w-full h-full object-cover" width="900" height="1125" loading="lazy" decoding="async">
                <div class="absolute top-3 left-3 flex flex-col items-start gap-1.5">
                  ${tagsExtras(cafe)}
                  ${cafe.badge ? `<span class="inline-flex items-center px-2.5 py-1 rounded-none bg-white/95 backdrop-blur text-[11px] font-semibold text-torra shadow-sm">${cafe.badge}</span>` : ''}
                  ${cafe.pontos ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-none bg-espresso/90 text-creme text-[11px] font-semibold shadow-sm"><i data-lucide="award" class="w-3 h-3 text-carameloClaro"></i>${cafe.pontos} pontos SCA</span>` : ''}
                </div>
              </div>

              <div class="p-5 space-y-3">
                <div>
                  <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-caramelo">${cafe.categoria}</p>
                  <h3 class="font-display text-xl font-semibold text-espresso leading-snug fc-abre" data-ficha="${cafe.id}">${cafe.nome}</h3>
                  <button type="button" class="fc-link" data-ficha="${cafe.id}">Ver ficha do café</button>
                </div>

                <div class="flex flex-wrap gap-1.5">
                  ${cafe.notas.map((n) => `<span class="px-2.5 py-1 rounded-none bg-creme text-[11px] font-medium text-torra border border-areia/70">${n}</span>`).join('')}
                </div>

                <p class="text-xs sm:text-sm text-cinzaQuente leading-relaxed">${cafe.descricao}</p>
              </div>
            </div>

            <!-- Escolha e compra -->
            <div class="p-5 pt-0 space-y-3">
              ${cafe.permiteMoagem ? `
                <div class="moagem-box" data-box="${cafe.id}">
                  <p class="moagem-tit">Escolha a moagem <span>obrigatório</span></p>
                  <div class="moagem-opcoes" role="group" aria-label="Moagem do café">
                    <button type="button" class="moagem-op" data-cafe="${cafe.id}" data-tipo="inteiro" aria-pressed="${sel.tipo === 'inteiro'}" ${esgotadoTipo(cafe, 'inteiro') ? 'disabled aria-disabled="true"' : ''}><b>Grãos inteiros</b><small>${esgotadoTipo(cafe, 'inteiro') ? 'esgotado' : 'precisa de moedor em casa'}</small></button>
                    <button type="button" class="moagem-op" data-cafe="${cafe.id}" data-tipo="moido" aria-pressed="${sel.tipo === 'moido'}" ${esgotadoTipo(cafe, 'moido') ? 'disabled aria-disabled="true"' : ''}><b>Moído</b><small>${esgotadoTipo(cafe, 'moido') ? 'esgotado' : 'pronto para coar'}</small></button>
                  </div>
                  <div class="moagem-metodo" ${sel.tipo === 'moido' ? '' : 'hidden'}>
                    <label for="moagem-${cafe.id}">Moído para qual método?</label>
                    <select id="moagem-${cafe.id}" data-cafe="${cafe.id}" class="moagem-select w-full px-3 py-2 rounded-none bg-white border border-areia text-sm text-espresso focus:outline-none focus:border-caramelo min-h-[42px]">
                      ${MOAGENS.slice(1).map((m) => `<option value="${m}" ${sel.metodo === m ? 'selected' : ''}>${m.replace('Moído · ', '')}</option>`).join('')}
                    </select>
                  </div>
                  <p class="moagem-aviso" hidden>Escolha grãos inteiros ou moído antes de adicionar.</p>
                </div>
              ` : ''}

              <div class="flex items-center justify-between gap-3 pt-1">
                <div>
                  <span class="text-[11px] text-cinzaQuente block">${cafe.peso || '250 g'}</span>
                  <span class="font-display text-xl font-semibold text-espresso">${formatBRL(cafe.preco)}</span>
                </div>
                <button type="button" data-add="${cafe.id}" ${esgotado(cafe) ? 'disabled aria-disabled="true"' : ''} class="add-cart-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-none bg-caramelo hover:bg-carameloEscuro btnv btnv--caramelo text-white text-xs sm:text-sm font-semibold transition-colors min-h-[44px] shadow-xs">
                  ${esgotado(cafe) ? '<span>Esgotado</span>' : '<i data-lucide="plus" class="w-4 h-4"></i><span>Adicionar</span>'}
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');

      const aplicaMoagem = (id) => {
        const st = state.cardSelections[id];
        st.moagem = st.tipo === 'inteiro' ? 'Grãos inteiros' : (st.tipo === 'moido' ? st.metodo : '');
        const box = grid.querySelector(`[data-box="${id}"]`);
        if (!box) return;
        box.querySelectorAll('.moagem-op').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tipo === st.tipo)));
        const met = box.querySelector('.moagem-metodo');
        if (met) met.hidden = st.tipo !== 'moido';
        const av = box.querySelector('.moagem-aviso');
        if (av && st.moagem) av.hidden = true;
        box.classList.remove('moagem-erro');
      };
      grid.querySelectorAll('.moagem-op').forEach((b) => {
        b.addEventListener('click', () => {
          state.cardSelections[b.dataset.cafe].tipo = b.dataset.tipo;
          aplicaMoagem(b.dataset.cafe);
        });
      });
      grid.querySelectorAll('.moagem-select').forEach((sel) => {
        sel.addEventListener('change', () => {
          state.cardSelections[sel.dataset.cafe].metodo = sel.value;
          aplicaMoagem(sel.dataset.cafe);
        });
      });

      grid.querySelectorAll('[data-ficha]').forEach((el) => el.addEventListener('click', () => abreFicha(el.dataset.ficha)));

      grid.querySelectorAll('.add-cart-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          addToCart(btn.dataset.add);
        });
      });

      if (window.lucide) lucide.createIcons();
    }

    // Antes de enviar: se algum café está em grãos inteiros, confirma (quem não tem moedor não consegue moer).
    function confirmaInteiros() {
      const nomes = state.cart.filter((i) => i.moagem === 'Grãos inteiros').map((i) => i.nome);
      if (!nomes.length) return true;
      return window.confirm('ATENÇÃO: este pedido tem café em GRÃOS INTEIROS (não vem moído):\n\n' + nomes.join('\n') + '\n\nSem moedor em casa, não dá para preparar. Está certo assim?\n\nOK = enviar assim.\nCancelar = voltar e trocar a moagem na sacola.');
    }

    function addToCart(cafeId) {
      const cafe = PRODUTOS.find((c) => c.id === cafeId);
      if (!cafe) return;
      if (esgotado(cafe)) { showToast('Este café está esgotado no momento'); return; }
      const sel = state.cardSelections[cafeId];
      if (cafe.permiteMoagem && sel.tipo && esgotadoTipo(cafe, sel.tipo)) {
        showToast('Essa forma (grãos ou moído) acabou de esgotar. Escolha a outra.');
        return;
      }
      if (cafe.permiteMoagem && !sel.moagem) {
        const box = document.querySelector(`[data-box="${cafe.id}"]`);
        if (!box) { abreFicha(cafe.id); return; }
        if (box) {
          box.classList.remove('moagem-erro'); void box.offsetWidth; box.classList.add('moagem-erro');
          const av = box.querySelector('.moagem-aviso'); if (av) av.hidden = false;
          box.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        showToast('Escolha a moagem: grãos inteiros ou moído');
        return;
      }
      const key = `${cafe.id}|${sel.moagem}`;

      const existing = state.cart.find((item) => item.key === key);
      if (existing) {
        existing.qty += 1;
      } else {
        state.cart.push({
          key,
          cafeId: cafe.id,
          nome: cafe.nome,
          peso: cafe.peso || '250 g',
          moagem: sel.moagem,
          preco: cafe.preco,
          qty: 1,
        });
      }
      saveCart();
      renderCart();
      const badgeEl = document.getElementById('cartCountBadge');
      if (badgeEl) {
        badgeEl.classList.remove('pulou');
        void badgeEl.offsetWidth; // reinicia a animação a cada clique
        badgeEl.classList.add('pulou');
      }
      showToast(`${cafe.nome} adicionado ao pedido`);
    }

    // ==================== DADOS DE ENTREGA (v3.3) ====================
    // Todos opcionais. Só o que a pessoa preencher vai na mensagem do WhatsApp. O Diego entrega pessoalmente.
    const CACHE_ENTREGA = 'di_ferreira_entrega_v1';
    const CAMPOS_ENTREGA = [
      ['cep', 'CEP', 'Ex.: 38400-000', 'numeric', 9],
      ['endereco', 'Endereço (rua, avenida)', '', '', 120],
      ['numero', 'Número', '', '', 12],
      ['complemento', 'Complemento', 'Apto, bloco, casa…', '', 60],
      ['bairro', 'Bairro', '', '', 60],
      ['cidade', 'Cidade', '', '', 60],
      ['referencia', 'Ponto de referência', 'Ex.: perto da padaria', '', 120],
      ['janela', 'Melhor horário para receber', 'Ex.: à tarde, depois das 18h', '', 80],
      ['obs', 'Observações', '', '', 300],
    ];
    function lerEntrega() {
      const o = {};
      CAMPOS_ENTREGA.forEach(([k]) => { o[k] = (document.getElementById('ent_' + k)?.value || '').trim(); });
      return o;
    }
    function guardaEntrega() {
      try { localStorage.setItem(CACHE_ENTREGA, JSON.stringify(lerEntrega())); } catch (e) {}
    }
    function iniciaEntrega() {
      const nome = document.getElementById('customerName');
      const ref = nome ? (nome.closest('div') || nome) : null;
      if (!ref || document.getElementById('entregaBox')) return;
      let salvo = {};
      try { salvo = JSON.parse(localStorage.getItem(CACHE_ENTREGA) || '{}') || {}; } catch (e) {}
      const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const campo = ([k, rot, ph, modo, max]) => {
        const grande = k === 'obs';
        const tag = grande
          ? '<textarea id="ent_' + k + '" rows="2" maxlength="' + max + '" placeholder="' + esc(ph) + '" class="ent-campo"></textarea>'
          : '<input id="ent_' + k + '" type="text" maxlength="' + max + '" placeholder="' + esc(ph) + '"' + (modo ? ' inputmode="' + modo + '"' : '') + ' autocomplete="off" class="ent-campo" />';
        return '<div class="ent-linha ent-' + k + '"><label for="ent_' + k + '">' + rot + '</label>' + tag + '</div>';
      };
      const box = document.createElement('details');
      box.id = 'entregaBox';
      box.className = 'entrega-box';
      box.innerHTML = '<summary>Dados para entrega <span>(opcional)</span></summary><div class="ent-grade">' + CAMPOS_ENTREGA.map(campo).join('') + '</div><p id="entMsg" class="cupom-msg" role="status"></p>';
      ref.parentElement.insertBefore(box, ref.nextSibling);
      // A sacola inteira rola junto (itens + campos), para os campos de entrega não espremerem a lista do pedido.
      const rotNome = ref.querySelector('label'); if (rotNome) rotNome.style.display = 'none';
      nome.placeholder = 'Seu nome (opcional)';
      nome.classList.add('nome-compacto');
      ref.parentElement.classList.add('rodape-compacto');
      const aside = ref.closest('aside');
      const lista = document.getElementById('cartItemsContainer');
      if (aside && lista) { aside.style.overflowY = 'auto'; lista.style.flex = 'none'; lista.style.overflow = 'visible'; }
      CAMPOS_ENTREGA.forEach(([k]) => {
        const el = document.getElementById('ent_' + k);
        if (salvo[k]) el.value = salvo[k];
        el.addEventListener('input', guardaEntrega);
      });
      const cepEl = document.getElementById('ent_cep');
      cepEl.addEventListener('input', () => {
        const d = cepEl.value.replace(/\D/g, '').slice(0, 8);
        cepEl.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
        if (d.length === 8) buscaCep(d);
      });
    }
    // Preenche rua, bairro e cidade pelo CEP (ViaCEP). Só preenche o que está vazio; se falhar, a pessoa digita.
    async function buscaCep(d) {
      const msg = document.getElementById('entMsg');
      const set = (t) => { if (msg) msg.textContent = t; };
      set('Buscando o endereço…');
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      try {
        const r = await fetch('https://viacep.com.br/ws/' + d + '/json/', { signal: ctrl.signal });
        const j = await r.json();
        if (!j || j.erro) { set('CEP não encontrado. Pode preencher o endereço à mão.'); return; }
        const poe = (k, v) => { const el = document.getElementById('ent_' + k); if (el && v && !el.value.trim()) el.value = v; };
        poe('endereco', j.logradouro); poe('bairro', j.bairro); poe('cidade', j.localidade ? j.localidade + (j.uf ? '/' + j.uf : '') : '');
        guardaEntrega();
        set('Endereço preenchido. Confira e complete o número.');
      } catch (e) {
        set('Não consegui buscar o CEP agora. Pode preencher à mão.');
      } finally { clearTimeout(t); }
    }

    // ==================== CUPOM DE DESCONTO ====================
    // v3.2: o Diego cria os cupons no painel (código + %). O site só pergunta ao servidor se UM código vale; a lista não é pública.
    // O pagamento segue por Pix pelo WhatsApp: o código, o desconto e o total com desconto vão escritos na mensagem do pedido.
    const API_CUPOM = API_PRODUTOS.replace('acao=produtos', 'acao=cupom');
    const CACHE_CUPOM = 'di_ferreira_cupom_v1';
    state.cupom = null;
    try {
      const guardadoCupom = JSON.parse(localStorage.getItem(CACHE_CUPOM) || 'null');
      if (guardadoCupom && /^[A-Z0-9]{3,20}$/.test(guardadoCupom.codigo) && guardadoCupom.pct >= 1 && guardadoCupom.pct <= 99) {
        state.cupom = { codigo: guardadoCupom.codigo, pct: Number(guardadoCupom.pct) };
      }
    } catch (e) {}
    function guardaCupom() {
      try {
        if (state.cupom) localStorage.setItem(CACHE_CUPOM, JSON.stringify(state.cupom));
        else localStorage.removeItem(CACHE_CUPOM);
      } catch (e) {}
    }
    function normalizaCodigoCupom(v) {
      return String(v == null ? '' : v).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, '');
    }
    function formataPct(p) { return String(Math.round(p * 100) / 100).replace('.', ','); }
    function totaisDoPedido() {
      const sub = state.cart.reduce((s, i) => s + i.preco * i.qty, 0);
      const desc = state.cupom ? Math.round(sub * state.cupom.pct) / 100 : 0;
      return { sub, desc, total: Math.round((sub - desc) * 100) / 100 };
    }
    function cupomMsg(texto, tipo) {
      const el = document.getElementById('cupomMsg');
      if (!el) return;
      el.textContent = texto || '';
      el.className = 'cupom-msg' + (tipo ? ` cupom-msg--${tipo}` : '');
    }
    function atualizaCupomUI(sub, desc) {
      const linhas = document.getElementById('cupomLinhas');
      if (!linhas) return;
      const aplicado = !!state.cupom;
      const input = document.getElementById('cupomInput');
      const btn = document.getElementById('cupomBtn');
      if (input) { input.style.display = aplicado ? 'none' : ''; }
      const det = document.getElementById('cupomDet');
      if (det && !aplicado && document.getElementById('cupomMsg')?.textContent.includes('inválido')) det.open = true;
      if (btn) { btn.textContent = aplicado ? 'Remover' : 'Aplicar'; btn.dataset.modo = aplicado ? 'remover' : 'aplicar'; }
      const resumo = document.getElementById('cupomResumo');
      if (resumo) resumo.innerHTML = aplicado ? 'Cupom ' + state.cupom.codigo + ' aplicado <span>(' + formataPct(state.cupom.pct) + '% de desconto)</span>' : 'Tenho cupom de desconto <span>(opcional)</span>';
      const totalEl = document.getElementById('cartTotalPrice');
      const rotulo = totalEl && totalEl.parentElement ? totalEl.parentElement.querySelector('span') : null;
      if (rotulo) rotulo.textContent = aplicado ? 'Total com desconto' : 'Total estimado';
      linhas.innerHTML = aplicado && sub > 0
        ? `<div class="flex items-center justify-between text-xs text-cinzaQuente"><span>Subtotal</span><span>${formatBRL(sub)}</span></div>
           <div class="flex items-center justify-between text-xs font-semibold cupom-desc"><span>Cupom ${state.cupom.codigo} (${formataPct(state.cupom.pct)}% de desconto)</span><span>− ${formatBRL(desc)}</span></div>`
        : '';
    }
    async function consultaCupom(codigo) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 12000);
      try {
        const r = await fetch(`${API_CUPOM}&codigo=${encodeURIComponent(codigo)}`, { signal: ctrl.signal, cache: 'no-store' });
        const j = await r.json();
        if (!j || j.ok !== true) return { rede: true };
        return j;
      } catch (e) {
        return { rede: true };
      } finally {
        clearTimeout(t);
      }
    }
    async function aplicaCupom() {
      const input = document.getElementById('cupomInput');
      const btn = document.getElementById('cupomBtn');
      const codigo = normalizaCodigoCupom(input ? input.value : '');
      if (!codigo) { cupomMsg('Digite o código do cupom.', 'erro'); return; }
      if (codigo.length < 3) { cupomMsg('Cupom inválido. Confira o código e tente de novo.', 'erro'); return; }
      if (btn) { btn.disabled = true; btn.textContent = 'Verificando…'; }
      cupomMsg('Verificando o cupom…', '');
      const j = await consultaCupom(codigo);
      if (btn) btn.disabled = false;
      if (j.rede) {
        cupomMsg('Não consegui validar o cupom agora. Confira a internet e tente de novo.', 'erro');
      } else if (j.valido && j.pct >= 1 && j.pct <= 99) {
        state.cupom = { codigo: j.codigo || codigo, pct: Number(j.pct) };
        guardaCupom();
        cupomMsg(`Cupom ${state.cupom.codigo} aplicado: ${formataPct(state.cupom.pct)}% de desconto.`, 'ok');
        if (input) input.value = '';
      } else if (j.motivo === 'desligado') {
        cupomMsg(`O cupom ${codigo} está desligado no momento.`, 'erro');
      } else {
        cupomMsg('Cupom inválido. Confira o código e tente de novo.', 'erro');
      }
      renderCart();
    }
    function removeCupom() {
      state.cupom = null;
      guardaCupom();
      cupomMsg('Cupom removido.', '');
      renderCart();
    }
    // Confere de novo, com o servidor, um cupom que ficou guardado (pode ter sido desligado ou apagado).
    async function revalidaCupom() {
      if (!state.cupom) return;
      const antigo = state.cupom;
      const j = await consultaCupom(antigo.codigo);
      if (j.rede || !state.cupom || state.cupom.codigo !== antigo.codigo) return;
      if (j.valido && j.pct >= 1 && j.pct <= 99) {
        if (Number(j.pct) !== state.cupom.pct) { state.cupom.pct = Number(j.pct); guardaCupom(); renderCart(); }
        return;
      }
      state.cupom = null;
      guardaCupom();
      cupomMsg(j.motivo === 'desligado'
        ? `O cupom ${antigo.codigo} foi desligado e saiu do seu pedido.`
        : `O cupom ${antigo.codigo} não existe mais e saiu do seu pedido.`, 'erro');
      renderCart();
    }
    function iniciaCupom() {
      const totalEl = document.getElementById('cartTotalPrice');
      const linhaTotal = totalEl ? totalEl.parentElement : null;
      if (!linhaTotal || document.getElementById('cupomBox')) return;
      const caixa = document.createElement('div');
      caixa.id = 'cupomBox';
      caixa.innerHTML = `
        <details id="cupomDet" class="entrega-box">
          <summary id="cupomResumo">Tenho cupom de desconto <span>(opcional)</span></summary>
          <div class="cupom-corpo">
            <div class="flex gap-2">
              <input id="cupomInput" type="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="24" placeholder="Digite o código" aria-label="Código do cupom" class="flex-1 min-w-0 px-3 py-2.5 rounded-none border border-areia bg-white text-base text-espresso focus:outline-none focus:border-caramelo cupom-input" />
              <button id="cupomBtn" type="button" data-modo="aplicar" class="shrink-0 px-4 py-2.5 rounded-none bg-espresso text-creme hover:bg-torra text-xs font-semibold transition-colors min-h-[42px]">Aplicar</button>
            </div>
            <p id="cupomMsg" class="cupom-msg" role="status" aria-live="polite"></p>
          </div>
        </details>
        <div id="cupomLinhas" class="space-y-1"></div>`;
      linhaTotal.parentElement.insertBefore(caixa, linhaTotal);
      document.getElementById('cupomBtn').addEventListener('click', () => {
        if (state.cupom) removeCupom(); else aplicaCupom();
      });
      document.getElementById('cupomInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); aplicaCupom(); }
      });
      document.getElementById('openCartBtn')?.addEventListener('click', revalidaCupom);
      renderCart();
      revalidaCupom();
    }

    function renderCart() {
      const totalItems = state.cart.reduce((sum, i) => sum + i.qty, 0);
      const { sub: subValue, desc: descValue, total: totalValue } = totaisDoPedido();

      const badge = document.getElementById('cartCountBadge');
      if (badge) badge.textContent = String(totalItems);

      const totalEl = document.getElementById('cartTotalPrice');
      if (totalEl) totalEl.textContent = formatBRL(totalValue);
      atualizaCupomUI(subValue, descValue);

      const container = document.getElementById('cartItemsContainer');
      if (!container) return;

      if (state.cart.length === 0) {
        container.innerHTML = `
          <div class="text-center py-12 px-4 space-y-3">
            <div class="w-12 h-12 rounded-none bg-cremeEscuro text-cinzaQuente flex items-center justify-center mx-auto">
              <i data-lucide="coffee" class="w-5 h-5"></i>
            </div>
            <p class="font-medium text-sm text-espresso">Sua sacola está vazia</p>
            <p class="text-xs text-cinzaQuente">Escolha um ou mais cafés do catálogo para montar seu pedido pelo WhatsApp.</p>
          </div>
        `;
      } else {
        const qtdInteiros = state.cart.filter((i) => i.moagem === 'Grãos inteiros').reduce((n, i) => n + i.qty, 0);
        const avisoMoagem = qtdInteiros
          ? `<div class="cart-aviso-moagem" role="alert"><b>ATENÇÃO À MOAGEM</b><span>${qtdInteiros} pacote${qtdInteiros > 1 ? 's' : ''} em <u>GRÃOS INTEIROS</u> (não vem moído). Sem moedor em casa, troque para Moído no item abaixo.</span></div>`
          : '';
        container.innerHTML = avisoMoagem + state.cart.map((item, idx) => `
          <div class="cart-item">
            <div class="cart-item__topo">
              <div class="min-w-0">
                <p class="cart-item__nome">${item.nome}</p>
                <p class="cart-item__peso">${pesoDeItem(item)} · <b>${formatBRL(item.preco * item.qty)}</b></p>
              </div>
              <div class="cart-item__qtd">
                <button type="button" data-dec="${idx}" class="cart-dec" aria-label="Diminuir">−</button>
                <span>${item.qty}</span>
                <button type="button" data-inc="${idx}" class="cart-inc" aria-label="Aumentar">+</button>
              </div>
            </div>
            <select data-moag="${idx}" class="cart-moagem-sel ${item.moagem === 'Grãos inteiros' ? 'is-inteiro' : 'is-moido'}" aria-label="Moagem (toque para trocar)">${MOAGENS.map((m) => `<option value="${m}" ${m === item.moagem ? 'selected' : ''}>${m === 'Grãos inteiros' ? 'GRÃOS INTEIROS (sem moer)' : m.toUpperCase()}</option>`).join('')}</select>
          </div>
        `).join('');

        container.querySelectorAll('.cart-moagem-sel').forEach((sl) => {
          sl.addEventListener('change', () => {
            const it = state.cart[Number(sl.dataset.moag)];
            it.moagem = sl.value;
            it.key = `${it.cafeId}|${it.moagem}`;
            const outro = state.cart.find((x) => x !== it && x.key === it.key);
            if (outro) { outro.qty += it.qty; state.cart.splice(state.cart.indexOf(it), 1); }
            saveCart();
            renderCart();
          });
        });

        container.querySelectorAll('.cart-dec').forEach((b) => {
          b.addEventListener('click', () => {
            const idx = Number(b.dataset.dec);
            if (state.cart[idx].qty > 1) {
              state.cart[idx].qty -= 1;
            } else {
              state.cart.splice(idx, 1);
            }
            saveCart();
            renderCart();
          });
        });

        container.querySelectorAll('.cart-inc').forEach((b) => {
          b.addEventListener('click', () => {
            const idx = Number(b.dataset.inc);
            state.cart[idx].qty += 1;
            saveCart();
            renderCart();
          });
        });
      }

      if (window.lucide) lucide.createIcons();
    }

    // v4.4: registra o pedido na planilha (Aba "Pedidos") quando o cliente envia ou copia. Silencioso: nunca atrapalha o envio.
    function registraPedido(msg) {
      try {
        if (!state.cart.length) return;
        let h = 0;
        for (let i = 0; i < msg.length; i++) h = (h * 31 + msg.charCodeAt(i)) | 0;
        const id = 'p' + Math.floor(Date.now() / 600000).toString(36) + (h >>> 0).toString(36);
        const pedido = {
          id, origem: 'loja',
          nome: (document.getElementById('customerName')?.value || '').trim(),
          cupom: state.cupom ? state.cupom.codigo : '',
          entrega: lerEntrega(),
          itens: state.cart.map((i) => ({ id: i.cafeId, qty: i.qty, moagem: i.moagem })),
        };
        fetch(API_PRODUTOS.split('?')[0], { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao: 'pedido', pedido }) }).catch(() => {});
      } catch (e) {}
    }
    function buildOrderMessage() {
      if (state.cart.length === 0) return '';
      const nome = (document.getElementById('customerName')?.value || '').trim();
      const { sub, desc, total } = totaisDoPedido();
      const linhas = [
        `Olá! Vim pelo site do *${CONFIG.marca}* e gostaria de fazer um pedido:`,
        '',
        ...state.cart.map((i) => `• ${i.qty}x ${i.nome} (${pesoDeItem(i)} | ${i.moagem === 'Grãos inteiros' ? '*GRÃOS INTEIROS, sem moer*' : 'Moagem: ' + i.moagem.replace('Moído · ', 'moído para ')}) — ${formatBRL(i.preco * i.qty)}`),
        '',
      ];
      if (state.cupom) {
        linhas.push(
          `*Subtotal:* ${formatBRL(sub)}`,
          `*Cupom:* ${state.cupom.codigo} (${formataPct(state.cupom.pct)}% de desconto)`,
          `*Desconto:* − ${formatBRL(desc)}`,
          `*Total com desconto:* ${formatBRL(total)}`,
        );
      } else {
        linhas.push(`*Total estimado:* ${formatBRL(total)}`);
      }
      if (nome) linhas.push(`*Nome:* ${nome}`);
      const e = lerEntrega();
      const rua = [e.endereco, e.numero].filter(Boolean).join(', ');
      const local = [e.bairro, e.cidade].filter(Boolean).join(' - ');
      const ent = [];
      if (rua) ent.push(`*Endereço:* ${rua}${e.complemento ? ' (' + e.complemento + ')' : ''}`);
      else if (e.complemento) ent.push(`*Complemento:* ${e.complemento}`);
      if (local) ent.push(`*Bairro/Cidade:* ${local}`);
      if (e.cep) ent.push(`*CEP:* ${e.cep}`);
      if (e.referencia) ent.push(`*Referência:* ${e.referencia}`);
      if (e.janela) ent.push(`*Melhor horário para entrega:* ${e.janela}`);
      if (e.obs) ent.push(`*Observações:* ${e.obs}`);
      if (ent.length) linhas.push('', '*Entrega:*', ...ent);
      linhas.push('', ent.length ? 'Pode confirmar o pedido e o Pix?' : 'Como combinamos a entrega?');
      return linhas.join('\n');
    }

    // ==================== MÉTODOS & CRONÔMETRO ====================
    
let ambientMasterGain = null;
    let rainGainNode = null;
    let rainSourceNode = null;
    let chordInterval = null;
    let chordIdx = 0;

    function createRainNoise(ctx) {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2) * 0.25;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 950;

      const gain = ctx.createGain();
      gain.gain.value = state.rainEnabled ? 0.22 : 0.0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ambientMasterGain);
      src.start();
      return { src, gain };
    }

    function playWarmChord(ctx, freqs, durationSec) {
      if (!ambientMasterGain) return;
      const now = ctx.currentTime;
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now);

        const peak = idx === 0 ? 0.12 : 0.055;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.65);
        g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(filter);
        filter.connect(g);
        g.connect(ambientMasterGain);

        osc.start(now + idx * 0.06);
        osc.stop(now + durationSec + 0.1);
      });
    }

    function startAmbient() {
      const ctx = getAudioCtx();
      if (!ctx) return;
      stopAmbient();

      ambientMasterGain = ctx.createGain();
      ambientMasterGain.gain.value = state.ambientVolume * 0.65;
      ambientMasterGain.connect(ctx.destination);

      const rain = createRainNoise(ctx);
      rainSourceNode = rain.src;
      rainGainNode = rain.gain;

      const sc = SOUNDSCAPES.find((s) => s.id === state.soundscapeId) || SOUNDSCAPES[0];
      chordIdx = 0;

      const trigger = () => {
        const chord = sc.chords[chordIdx % sc.chords.length];
        playWarmChord(ctx, chord, sc.tempoMs / 1000 + 0.6);
        chordIdx += 1;
      };

      trigger();
      chordInterval = setInterval(trigger, sc.tempoMs);
      state.ambientPlaying = true;
      updateAmbientUI();
    }

    function stopAmbient() {
      clearInterval(chordInterval);
      chordInterval = null;
      if (rainSourceNode) {
        try { rainSourceNode.stop(); } catch (e) {}
        rainSourceNode = null;
      }
      if (ambientMasterGain) {
        try { ambientMasterGain.disconnect(); } catch (e) {}
        ambientMasterGain = null;
      }
      rainGainNode = null;
      state.ambientPlaying = false;
      updateAmbientUI();
    }

    function toggleAmbient() {
      if (state.ambientPlaying) {
        stopAmbient();
      } else {
        startAmbient();
      }
    }

    
function updateAmbientUI() {
      const playLabel = document.getElementById('ambientPlayLabel');
      const headerLabel = document.getElementById('headerAudioLabel');
      const eq = document.getElementById('eqVisualizer');
      const sc = SOUNDSCAPES.find((s) => s.id === state.soundscapeId) || SOUNDSCAPES[0];

      if (playLabel) playLabel.textContent = state.ambientPlaying ? 'Pausar som' : 'Tocar agora';
      if (headerLabel) headerLabel.textContent = state.ambientPlaying ? 'Som Calm · tocando' : 'Som Calm';
      const headerBtn = document.getElementById('headerAudioBtn');
      if (headerBtn) headerBtn.setAttribute('aria-pressed', String(!!state.ambientPlaying));
      if (document.getElementById('ambientTitle')) document.getElementById('ambientTitle').textContent = sc.nome;
      if (eq) eq.classList.toggle('eq-paused', !state.ambientPlaying);
    }

    
function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Resumo do pedido copiado!');
      } catch (e) {
        showToast('Não foi possível copiar automaticamente');
      }
      document.body.removeChild(ta);
    }

    // ==================== INICIALIZAÇÃO ====================
    
// ==================== EVENTOS GLOBAIS ====================
function bindGlobais() {
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  mobileMenuBtn?.addEventListener('click', () => {
    const aberto = mobileMenu.classList.toggle('hidden') === false;
    mobileMenuBtn.setAttribute('aria-expanded', String(aberto));
  });
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenu?.classList.add('hidden');
      mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    });
  });

  const cartOverlay = document.getElementById('cartOverlay');
  const openCartBtn = document.getElementById('openCartBtn');
  const closeCartBtn = document.getElementById('closeCartBtn');
  const abrirSacola = () => {
    if (!cartOverlay) return;
    cartOverlay.classList.remove('hidden');
    document.documentElement.style.overflow = 'hidden';
    closeCartBtn?.focus({ preventScroll: true });
  };
  const fecharSacola = () => {
    if (!cartOverlay || cartOverlay.classList.contains('hidden')) return;
    cartOverlay.classList.add('hidden');
    document.documentElement.style.overflow = '';
    openCartBtn?.focus({ preventScroll: true });
  };
  openCartBtn?.addEventListener('click', abrirSacola);
  closeCartBtn?.addEventListener('click', fecharSacola);
  document.getElementById('cartBackdrop')?.addEventListener('click', fecharSacola);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    fecharSacola();
    if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
      mobileMenu.classList.add('hidden');
      mobileMenuBtn?.setAttribute('aria-expanded', 'false');
      mobileMenuBtn?.focus();
    }
  });

  // v5.0: pagamento online (Mercado Pago, Checkout Pro). O botão só aparece quando o servidor tem o token configurado.
  (function pagamentoOnline() {
    const btn = document.getElementById('payOnlineBtn');
    if (!btn) return;
    const API = 'https://script.google.com/macros/s/AKfycbwMrRAp_BGKkjj1Iq-dFpicBvu6sAdJSEcFr376pn6GG1pvT5BLZ8__mRuwWm5Pmk_q/exec';
    fetch(API + '?acao=pagamento', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => { if (j && j.ok && j.ativo) btn.hidden = false; })
      .catch(() => {});
    const rotulo = document.getElementById('payOnlineLabel');
    const textoOriginal = rotulo ? rotulo.textContent : '';
    const libera = () => { btn.disabled = false; if (rotulo) rotulo.textContent = textoOriginal; };
    btn.addEventListener('click', async () => {
      if (!state.cart.length) { showToast('Adicione pelo menos um café primeiro'); return; }
      if (!confirmaInteiros()) return;
      btn.disabled = true;
      if (rotulo) rotulo.textContent = 'Abrindo o pagamento...';
      try {
        const pedido = {
          nome: (document.getElementById('customerName')?.value || '').trim(),
          cupom: state.cupom ? state.cupom.codigo : '',
          entrega: lerEntrega(),
          itens: state.cart.map((i) => ({ id: i.cafeId, qty: i.qty, moagem: i.moagem })),
        };
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao: 'pagar', pedido }) });
        const j = await r.json();
        if (j && j.ok && /^https:\/\/www\.mercadopago\.com/.test(j.url || '')) {
          try { localStorage.setItem('di_ferreira_ultimo_pedido', j.id); } catch (e) {}
          window.location.href = j.url;
          return;
        }
        const msgs = {
          estoque: 'Esse café acabou de ficar com estoque menor que o pedido. Ajuste a quantidade.',
          cupom: 'Cupom inválido. Confira o código.',
          indisponivel: 'Pagamento online indisponível agora. Envie pelo WhatsApp.',
        };
        showToast(msgs[j && j.erro] || 'Não deu para abrir o pagamento. Envie pelo WhatsApp.');
      } catch (e) {
        showToast('Não deu para abrir o pagamento. Envie pelo WhatsApp.');
      }
      libera();
    });
  })();

  document.getElementById('sendWhatsappBtn')?.addEventListener('click', () => {
    const msg = buildOrderMessage();
    if (!msg) {
      showToast('Adicione pelo menos um café primeiro');
      return;
    }
    if (!confirmaInteiros()) return;
    registraPedido(msg);
    window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  });

  document.getElementById('copyOrderBtn')?.addEventListener('click', () => {
    const msg = buildOrderMessage();
    if (!msg) {
      showToast('Adicione pelo menos um café primeiro');
      return;
    }
    if (!confirmaInteiros()) return;
    registraPedido(msg);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg)
        .then(() => showToast('Resumo do pedido copiado!'))
        .catch(() => fallbackCopy(msg));
    } else {
      fallbackCopy(msg);
    }
  });

  document.getElementById('headerAudioBtn')?.addEventListener('click', toggleAmbient);
  document.getElementById('heroQuickPlayBtn')?.addEventListener('click', () => {
    if (!state.ambientPlaying) startAmbient();
    showToast('Som calm ligado · ajuste na página Playlist');
  });
}

// ---------- Polimento v1.1: versão no canto, cabeçalho ao rolar e seções que entram suave ----------
// Contexto de áudio compartilhado (sino do cronômetro e som ambiente)
    let audioCtx = null;
    function getAudioCtx() {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    const VERSAO = 'v5.4';

function polimento() {
  // O painel do menu começa logo abaixo do cabeçalho (que fica depois da faixa de prévia)
  const mb = document.getElementById('mobileMenuBtn');
  mb?.addEventListener('click', () => {
    const h = document.querySelector('header.sticky');
    const m = document.getElementById('mobileMenu');
    if (h && m) m.style.top = Math.max(0, h.getBoundingClientRect().bottom) + 'px';
  }, true);

  if (!document.querySelector('.versaov')) {
    const v = document.createElement('span');
    v.className = 'versaov';
    v.setAttribute('aria-hidden', 'true');
    v.textContent = VERSAO;
    document.body.appendChild(v);
  }

  const header = document.querySelector('header.sticky');
  if (header) {
    const marcar = () => header.classList.toggle('rolou', window.scrollY > 8);
    marcar();
    window.addEventListener('scroll', marcar, { passive: true });
  }

  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduzido || !('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('visivel');
      obs.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  // Só o que está abaixo da dobra: o que já aparece ao abrir não pisca.
  document.querySelectorAll('main section, body > section, footer').forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('revelar');
    obs.observe(el);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  iniciaEntrega();
  iniciaCupom();
  bindGlobais();
  updateAmbientUI();
  if (window.lucide) lucide.createIcons();
  polimento();
  atualizaProdutos();
});

// ficha do café
let fichaEl = null;
function fechaFicha() {
  if (!fichaEl) return;
  fichaEl.remove();
  fichaEl = null;
  document.documentElement.style.overflow = '';
}
function abreFicha(id) {
  const c = PRODUTOS.find((p) => p.id === id);
  if (!c) return;
  fechaFicha();
  let tipo = '', qtd = 1;
  const barra = (rot, n) => '<div class="fc-perf"><span>' + rot + '</span><b>' + [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') + '</b></div>';
  const el = fichaEl = document.createElement('div');
  el.className = 'fc-veu';
  el.innerHTML = '<div class="fc" role="dialog" aria-modal="true" aria-label="' + c.nome + '"><button type="button" class="fc-x" data-fc="fecha" aria-label="Fechar">×</button>' +
    '<div class="fc-rola"><img src="' + srcImg(c.img) + '" alt="Pacote do café ' + c.nome + '"><div class="fc-txt">' +
    '<p class="fc-olho">' + c.categoria + (c.pontos ? ' · ' + c.pontos + ' pontos SCA' : '') + '</p><h3>' + c.nome + '</h3>' +
    '<div class="fc-tags">' + tagsExtras(c) + c.notas.map((n) => '<span>' + n + '</span>').join('') + '</div><p>' + c.descricao + '</p>' +
    (c.perfil ? '<div>' + barra('Doçura', c.perfil.docura) + barra('Acidez', c.perfil.acidez) + barra('Corpo', c.perfil.corpo) + '</div>' : '') +
    (c.permiteMoagem ? '<p class="fc-rot">Como você quer? <em>obrigatório</em></p><div class="fc-seg">' +
      ['inteiro', 'moido'].map((k) => '<button type="button" data-tipo="' + k + '" aria-pressed="false"' + (esgotadoTipo(c, k) ? ' disabled' : '') + '><b>' + (k === 'inteiro' ? 'Grãos inteiros' : 'Moído') + '</b><small>' + (esgotadoTipo(c, k) ? 'esgotado' : k === 'inteiro' ? 'precisa de moedor' : 'pronto para coar') + '</small></button>').join('') +
      '</div><label class="fc-met" hidden><span>Moído para qual método?</span><select>' + MOAGENS.slice(1).map((m) => '<option value="' + m + '">' + m.replace('Moído · ', '') + '</option>').join('') + '</select></label>' : '') +
    '</div></div><div class="fc-pe"><div class="fc-qtd"><button type="button" data-fc="menos" aria-label="Diminuir">−</button><span>1</span><button type="button" data-fc="mais" aria-label="Aumentar">+</button></div>' +
    '<button type="button" class="fc-por" data-fc="por"' + (esgotado(c) ? ' disabled' : '') + '></button></div></div>';
  document.body.appendChild(el);
  document.documentElement.style.overflow = 'hidden';
  const preco = () => {
    el.querySelector('.fc-por').textContent = esgotado(c) ? 'Esgotado' : 'Adicionar · ' + formatBRL(c.preco * qtd);
    el.querySelector('.fc-qtd span').textContent = qtd;
  };
  preco();
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-fc="fecha"]')) return fechaFicha();
    const k = e.target.closest('[data-tipo]');
    if (k) {
      tipo = k.dataset.tipo;
      el.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', String(b === k)));
      el.querySelector('.fc-met').hidden = tipo !== 'moido';
      el.querySelector('.fc-seg').classList.remove('fc-falta');
      return;
    }
    const a = e.target.closest('[data-fc]')?.dataset.fc;
    if (a === 'menos' && qtd > 1) { qtd--; preco(); }
    if (a === 'mais' && qtd < 20) { qtd++; preco(); }
    if (a !== 'por') return;
    if (c.permiteMoagem && !tipo) {
      const s = el.querySelector('.fc-seg');
      s.classList.remove('fc-falta'); void s.offsetWidth; s.classList.add('fc-falta');
      s.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const antes = state.cardSelections[c.id];
    const metodo = el.querySelector('select')?.value || MOAGENS[1];
    state.cardSelections[c.id] = { tipo, metodo, moagem: !c.permiteMoagem ? 'Sachês individuais' : tipo === 'inteiro' ? 'Grãos inteiros' : metodo };
    fechaFicha();
    for (let i = 0; i < qtd; i++) addToCart(c.id);
    state.cardSelections[c.id] = antes;
  });
  el.querySelector('.fc-x').focus({ preventScroll: true });
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechaFicha(); });
