(function () {
  'use strict';

  var TEMPOS = [30, 60, 90, 120, 180];
  var $ = function (id) { return document.getElementById(id); };

  function ler(chave, padrao) {
    try { var v = JSON.parse(localStorage.getItem(chave)); return v === null ? padrao : v; }
    catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) {}
  }

  var cfg = Object.assign({ descanso: 60, som: 1, tela: 1 }, ler('treino.cfg', {}));
  var atual = ler('treino.atual', null);
  var hist = ler('treino.hist', []);
  var travadoAte = 0, ultimoTique = 0, audio = null, trava = null;

  function salvar() { gravar('treino.atual', atual); }

  function mmss(s) {
    s = Math.max(0, Math.floor(s));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(r).padStart(2, '0');
  }
  function curto(s) { return s < 60 ? s + ' s' : mmss(s); }

  function ligarAudio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch (e) {}
    if (!audio || audio.state === 'closed') audio = new Ctx();
    if (audio.state !== 'running') audio.resume().catch(function () {});
  }
  function bip(freq, quando, dura) {
    if (!audio || !cfg.som) return;
    var t = audio.currentTime + quando, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + dura + 0.05);
  }
  function campainha() {
    [0, 0.28, 0.56].forEach(function (q) { bip(1320, q, 0.22); });
    bip(1760, 0.86, 0.6);
    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  }

  function ajustarTela() {
    var quer = atual && cfg.tela && document.visibilityState === 'visible';
    if (quer && !trava && navigator.wakeLock) {
      trava = 'pedindo';
      navigator.wakeLock.request('screen').then(function (w) {
        trava = w;
        w.addEventListener('release', function () { if (trava === w) trava = null; });
        if (!atual || !cfg.tela) w.release();
      }).catch(function () { trava = null; });
    } else if (!quer && trava && trava.release) {
      trava.release().catch(function () {});
      trava = null;
    }
  }

  function guarda() {
    if (Date.now() < travadoAte) return false;
    travadoAte = Date.now() + 450;
    return true;
  }

  function desenhar() {
    var emDescanso = !!(atual && atual.pausa);
    $('tituloParado').hidden = !!atual;
    $('tituloAtivo').hidden = !atual;
    $('encerrar').hidden = !atual;
    $('vInicio').hidden = !!atual;
    $('vSerie').hidden = !atual || emDescanso;
    $('vDescanso').hidden = !emDescanso;
    if (atual && !emDescanso) {
      $('reps').textContent = atual.reps;
      $('qualSerie').textContent = 'Exercício ' + atual.ex + ' · Série ' + atual.serie;
      $('outro').disabled = atual.serie === 1;
      $('outro').style.opacity = atual.serie === 1 ? 0.45 : 1;
    }
    document.querySelectorAll('.escolha button').forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.dataset.s) === cfg.descanso);
    });
    tique();
    ajustarTela();
  }

  function tique() {
    var fase = '';
    if (atual) {
      $('tempo').textContent = mmss((Date.now() - atual.ini) / 1000);
      var p = atual.pausa;
      if (p) {
        var resta = p.alvo - (Date.now() - p.ini) / 1000;
        var inteiro = Math.ceil(resta);
        if (resta > 0) {
          fase = resta <= 5 ? 'quase' : 'descanso';
          $('dRotulo').textContent = 'Descansando';
          $('conta').textContent = mmss(inteiro);
          $('dSub').textContent = 'de ' + curto(p.alvo);
          $('arco').style.strokeDashoffset = 603.19 * (1 - resta / p.alvo);
          if (inteiro <= 3 && inteiro !== ultimoTique) { ultimoTique = inteiro; bip(880, 0, 0.12); }
        } else {
          fase = 'vai';
          $('dRotulo').textContent = 'Bora!';
          $('conta').textContent = '+' + mmss(-resta);
          $('dSub').textContent = 'além do descanso';
          $('arco').style.strokeDashoffset = 0;
          if (!p.tocou) {
            p.tocou = true;
            salvar();
            if (resta > -3) campainha();
          }
        }
      }
    }
    var raiz = document.documentElement;
    if ((raiz.dataset.fase || '') !== fase) {
      raiz.dataset.fase = fase;
      var cor = { descanso: '#1d2257', quase: '#5a2a12', vai: '#0b5132' }[fase] || '#0f3a5f';
      document.querySelector('meta[name=theme-color]').content = cor;
    }
  }

  function comecar() {
    if (!guarda()) return;
    ligarAudio();
    atual = { ini: Date.now(), ex: 1, serie: 1, reps: 0, series: [], pausa: null };
    salvar();
    desenhar();
  }
  function descansar() {
    if (!guarda()) return;
    ligarAudio();
    atual.series.push({ ex: atual.ex, reps: atual.reps, pausa: null });
    atual.pausa = { ini: Date.now(), alvo: cfg.descanso, tocou: false };
    ultimoTique = 0;
    salvar();
    desenhar();
  }
  function proxima() {
    if (!guarda()) return;
    ligarAudio();
    atual.series[atual.series.length - 1].pausa = Math.round((Date.now() - atual.pausa.ini) / 1000);
    atual.pausa = null;
    atual.serie += 1;
    atual.reps = 0;
    salvar();
    desenhar();
  }
  function voltar() {
    if (!guarda()) return;
    atual.reps = atual.series.pop().reps;
    atual.pausa = null;
    salvar();
    desenhar();
  }
  function mexer(seg) {
    var p = atual && atual.pausa;
    if (!p) return;
    ligarAudio();
    var corrido = (Date.now() - p.ini) / 1000;
    var alvo = corrido >= p.alvo ? Math.ceil(corrido) + seg : p.alvo + seg;
    if (seg < 0 && alvo <= corrido) return;
    p.alvo = Math.round(alvo);
    p.tocou = false;
    ultimoTique = 0;
    salvar();
    tique();
  }

  function contas(t) {
    var reps = 0, pausas = [];
    t.series.forEach(function (s) {
      reps += s.reps;
      if (s.pausa !== null) pausas.push(s.pausa);
    });
    return {
      reps: reps,
      series: t.series.length,
      medio: pausas.length ? Math.round(pausas.reduce(function (a, b) { return a + b; }, 0) / pausas.length) : null,
      maior: pausas.length ? Math.max.apply(null, pausas) : null
    };
  }
  function quadro(valor, nome) {
    return '<div class="cartao"><b>' + valor + '</b><span>' + nome + '</span></div>';
  }
  function quadros(t) {
    var c = contas(t);
    return '<div class="grade">' + quadro(c.series, 'séries') + quadro(c.reps, 'repetições') +
      quadro(c.medio === null ? '·' : mmss(c.medio), 'descanso médio') + '</div>';
  }
  function quando(ms) {
    var d = new Date(ms);
    var dia = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');
    return dia.charAt(0).toUpperCase() + dia.slice(1) + ' · ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function abrir(html) {
    $('folha').innerHTML = html;
    $('fundo').hidden = false;
  }
  function fechar() { $('fundo').hidden = true; }

  function pedirFim() {
    abrir('<h2>Encerrar o treino?</h2><p>' + mmss((Date.now() - atual.ini) / 1000) + ' de treino</p>' +
      '<button class="acao" data-faz="guardar">Salvar treino</button>' +
      '<button class="tecla" data-faz="fechar">Continuar treinando</button>' +
      '<button class="tecla perigo" data-faz="descartar">Descartar sem salvar</button>');
  }
  function encerrar(guardarTreino) {
    if (guardarTreino) {
      if (!atual.pausa && atual.reps > 0) atual.series.push({ ex: atual.ex, reps: atual.reps, pausa: null });
      var t = { ini: atual.ini, dur: Math.round((Date.now() - atual.ini) / 1000), series: atual.series };
      hist.unshift(t);
      hist = hist.slice(0, 300);
      gravar('treino.hist', hist);
      abrir('<h2>Treino salvo</h2><p>' + mmss(t.dur) + ' de treino</p>' + quadros(t) +
        '<button class="acao" data-faz="fechar">Fechar</button>');
    } else {
      fechar();
    }
    atual = null;
    salvar();
    listar();
    desenhar();
  }

  function detalhe(i) {
    var t = hist[i], grupos = {};
    t.series.forEach(function (s) { (grupos[s.ex] = grupos[s.ex] || []).push(s.reps); });
    var linhas = Object.keys(grupos).map(function (k) {
      return '<li><span>Exercício ' + k + '</span><b>' + grupos[k].join(' · ') + '</b></li>';
    }).join('');
    var c = contas(t);
    if (c.maior !== null) linhas += '<li><span>Maior descanso</span><b>' + mmss(c.maior) + '</b></li>';
    abrir('<h2>' + quando(t.ini) + '</h2><p>' + mmss(t.dur) + ' de treino</p>' + quadros(t) +
      (linhas ? '<ul>' + linhas + '</ul>' : '') +
      '<button class="acao" data-faz="fechar">Fechar</button>' +
      '<button class="tecla perigo" data-faz="apagar" data-i="' + i + '">Apagar este treino</button>');
  }

  function listar() {
    var semana = hist.filter(function (t) { return Date.now() - t.ini < 7 * 864e5; });
    var tempo = semana.reduce(function (a, t) { return a + t.dur; }, 0);
    var medio = hist.length ? contas(hist[0]).medio : null;
    $('resumo').innerHTML = quadro(semana.length, 'treinos em 7 dias') +
      quadro(Math.round(tempo / 60), 'minutos em 7 dias') +
      quadro(medio === null ? '·' : mmss(medio), 'descanso no último');
    $('lista').innerHTML = hist.length ? hist.map(function (t, i) {
      var c = contas(t);
      return '<button class="cartao" data-i="' + i + '"><span><strong>' + quando(t.ini) + '</strong><em>' +
        c.series + (c.series === 1 ? ' série · ' : ' séries · ') + c.reps + ' reps' +
        (c.medio === null ? '' : ' · descanso ' + mmss(c.medio)) + '</em></span><i>' + mmss(t.dur) + '</i></button>';
    }).join('') : '<p class="vazio">Nenhum treino salvo ainda.<br>Comece um e ele aparece aqui.</p>';
  }

  function marcarCfg() {
    document.querySelectorAll('[data-cfg] button').forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.dataset.v) === cfg[b.parentNode.dataset.cfg]);
    });
  }

  document.querySelectorAll('.escolha').forEach(function (caixa) {
    caixa.innerHTML = TEMPOS.map(function (s) { return '<button data-s="' + s + '">' + curto(s) + '</button>'; }).join('');
    caixa.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      cfg.descanso = Number(b.dataset.s);
      gravar('treino.cfg', cfg);
      desenhar();
    });
  });

  $('comecar').onclick = comecar;
  $('contar').onclick = function () {
    ligarAudio();
    atual.reps += 1;
    $('reps').textContent = atual.reps;
    salvar();
  };
  $('menos').onclick = function () {
    atual.reps = Math.max(0, atual.reps - 1);
    $('reps').textContent = atual.reps;
    salvar();
  };
  $('outro').onclick = function () {
    atual.ex += 1;
    atual.serie = 1;
    atual.reps = 0;
    salvar();
    desenhar();
  };
  $('descansar').onclick = descansar;
  $('proxima').onclick = proxima;
  $('voltar').onclick = voltar;
  $('tira').onclick = function () { mexer(-15); };
  $('poe').onclick = function () { mexer(15); };
  $('encerrar').onclick = pedirFim;
  $('testar').onclick = function () { ligarAudio(); campainha(); };

  $('lista').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) detalhe(Number(b.dataset.i));
  });
  $('fundo').addEventListener('click', function (e) {
    if (e.target === $('fundo')) return fechar();
    var b = e.target.closest('[data-faz]');
    if (!b) return;
    var faz = b.dataset.faz;
    if (faz === 'fechar') fechar();
    else if (faz === 'guardar') encerrar(true);
    else if (faz === 'descartar') encerrar(false);
    else if (faz === 'apagar') {
      if (!b.dataset.certeza) {
        b.dataset.certeza = '1';
        b.textContent = 'Toque de novo para apagar';
        return;
      }
      hist.splice(Number(b.dataset.i), 1);
      gravar('treino.hist', hist);
      listar();
      fechar();
    }
  });

  document.querySelectorAll('[data-cfg]').forEach(function (caixa) {
    caixa.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      cfg[caixa.dataset.cfg] = Number(b.dataset.v);
      gravar('treino.cfg', cfg);
      marcarCfg();
      ajustarTela();
    });
  });

  document.querySelectorAll('nav button').forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll('nav button').forEach(function (o) { o.removeAttribute('aria-current'); });
      b.setAttribute('aria-current', 'page');
      document.querySelectorAll('.tela').forEach(function (t) { t.classList.toggle('ativa', t.id === b.dataset.tela); });
    };
  });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') tique();
    ajustarTela();
  });
  document.addEventListener('pointerdown', function () { if (atual) { ligarAudio(); ajustarTela(); } });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  marcarCfg();
  listar();
  desenhar();
  setInterval(tique, 200);
})();
