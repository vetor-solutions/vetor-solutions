// Página inicial: destaques da loja.
function renderFeatured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;

  grid.innerHTML = PRODUTOS.slice(0, 3).map((cafe) => `
    <article class="group flex flex-col justify-between overflow-hidden hover:shadow-none">
      <div>
        <div class="relative aspect-[4/5] overflow-hidden">
          <img src="${srcImg(cafe.img)}" alt="Pacote do café ${cafe.nome} da Di.Ferreira" class="w-full h-full object-cover" width="900" height="1125" loading="lazy" decoding="async">
          <div class="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            ${tagsExtras(cafe)}
            ${cafe.badge ? `<span class="inline-flex items-center px-2.5 py-1 bg-white/95 text-[11px] font-semibold uppercase tracking-[0.08em] text-torra">${cafe.badge}</span>` : ''}
            ${cafe.pontos ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 bg-espresso/90 text-creme text-[11px] font-semibold"><i data-lucide="award" class="w-3 h-3 text-carameloClaro"></i>${cafe.pontos} pontos SCA</span>` : ''}
          </div>
        </div>
        <div class="p-5 pb-0 space-y-3">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-caramelo">${cafe.categoria}</p>
            <h3 class="font-display text-xl font-semibold text-espresso leading-snug">${cafe.nome}</h3>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${cafe.notas.map((n) => `<span class="px-2.5 py-1 bg-creme text-[11px] font-medium text-torra border border-areia/70">${n}</span>`).join('')}
          </div>
          <p class="text-xs sm:text-sm text-cinzaQuente leading-relaxed">${cafe.descricao}</p>
        </div>
      </div>
      <div class="p-5 flex items-center justify-between gap-3">
        <div>
          <span class="text-[11px] text-cinzaQuente block">${cafe.peso || '250 g'}</span>
          <span class="font-display text-xl font-semibold text-espresso">${formatBRL(cafe.preco)}</span>
        </div>
        <span class="flex items-center gap-2">
          <a href="catalogo/#cafe-${cafe.id}" class="btnv inline-flex items-center whitespace-nowrap px-3.5 py-2.5 bg-white text-espresso text-xs min-h-[44px]">Ver café</a>
          <button type="button" data-add="${cafe.id}" ${esgotado(cafe) ? 'disabled aria-disabled="true"' : ''} class="btnv btnv--caramelo add-cart-btn inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 bg-caramelo hover:bg-carameloEscuro text-white text-xs min-h-[44px]">
            <i data-lucide="plus" class="w-4 h-4"></i><span>Adicionar</span>
          </button>
        </span>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.add-cart-btn').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(btn.dataset.add));
  });
  if (window.lucide) lucide.createIcons();
}

function renderRotulos() {
  const el = document.getElementById('rotulosStrip');
  if (!el) return;
  el.innerHTML = PRODUTOS.map((c) => `
    <a class="rotv__c" href="catalogo/#cafe-${c.id}">
      <img src="${srcImg(c.img)}" alt="Pacote do café ${c.nome}" width="900" height="1125" loading="lazy" decoding="async">
      <span class="rotv__n">${c.nome}</span>
      <span class="rotv__d">${c.notas.slice(0, 2).join(' · ')}</span>
      <span class="rotv__p">a partir de ${formatBRL(c.preco)}</span>
    </a>`).join('');
}
document.addEventListener('DOMContentLoaded', () => { renderFeatured(); renderRotulos(); });
document.addEventListener('produtos:atualizados', () => { renderFeatured(); renderRotulos(); });
