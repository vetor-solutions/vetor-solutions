// Di.Ferreira v2.0: revelar ao rolar + vitrine de cafés da home.
(function () {
  function reveal() {
    if (/sem-anim/.test(location.search)) { document.querySelectorAll('.rv').forEach(function (e) { e.classList.add('in'); }); return; }
    var els = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (e) { io.observe(e); });
  }

  function vitrine() {
    var tabs = document.getElementById('shwTabs');
    var stage = document.getElementById('shwStage');
    if (!tabs || !stage || typeof PRODUTOS === 'undefined') return;
    var sel = 0;
    function show(i) {
      sel = i;
      var c = PRODUTOS[i];
      tabs.querySelectorAll('.shw__tab').forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      stage.innerHTML =
        '<img src="' + srcImg(c.img) + '" alt="Pacote do café ' + c.nome + ' da Di.Ferreira" width="900" height="1125">' +
        '<div class="shw__info">' +
        '<p class="shw__cat">' + c.categoria + (c.pontos ? ' · ' + c.pontos + ' pontos SCA' : '') + '</p>' +
        '<h3 class="shw__nm">' + c.nome + '</h3>' +
        '<div class="shw__nt">' + c.notas.map(function (n) { return '<span>' + n + '</span>'; }).join('') + '</div>' +
        '<p class="shw__ds">' + c.descricao + '</p>' +
        '<p class="shw__pr"><small>' + (c.peso || '250 g') + '</small>' + formatBRL(c.preco) + '</p>' +
        '<div class="shw__ac"><button type="button" class="bt2 bt2--sol" data-add="' + c.id + '">Adicionar ao pedido</button>' +
        '<a class="bt2" href="catalogo/#cafe-' + c.id + '">Ver ficha</a></div></div>';
      var add = stage.querySelector('[data-add]');
      add.addEventListener('click', function () { addToCart(c.id); });
    }
    tabs.innerHTML = PRODUTOS.map(function (c, i) {
      return '<button type="button" role="tab" class="shw__tab" aria-selected="false" data-i="' + i + '"><small>' + String(i + 1).padStart(2, '0') + '</small>' + c.nome + '</button>';
    }).join('');
    tabs.onclick = function (e) {
      var b = e.target.closest('.shw__tab'); if (b) show(+b.dataset.i);
    };
    show(0);
  }


  // Som calm: interruptor dentro do Menu (liga e desliga), em todas as páginas.
  function somNoMenu() {
    var foot = document.querySelector('.menuov__foot'), hb = document.getElementById('headerAudioBtn');
    if (!foot || !hb || document.getElementById('menuAudioBtn')) return;
    var b = document.createElement('button');
    b.id = 'menuAudioBtn'; b.type = 'button'; b.className = 'menuaud';
    foot.insertBefore(b, foot.firstChild);
    function sync() {
      var on = hb.getAttribute('aria-pressed') === 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = '<span class="menuaud__i">' + (on ? '❚❚' : '▶') + '</span><span>' + (on ? 'Pausar som calm' : 'Tocar som calm') + '</span>';
    }
    b.addEventListener('click', function () { hb.click(); setTimeout(sync, 60); });
    new MutationObserver(sync).observe(hb, { attributes: true, attributeFilter: ['aria-pressed'] });
    sync();
  }
  document.addEventListener('DOMContentLoaded', function () { reveal(); vitrine(); somNoMenu(); });
  document.addEventListener('produtos:atualizados', vitrine);
})();
