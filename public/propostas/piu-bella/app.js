(function(){
var PB=window.PB,$=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
var todos=[];PB.forEach(function(c){c.itens.forEach(function(i){i.cat=c.id;todos.push(i)})});
function acha(n){return todos.filter(function(i){return i.n===n})[0]}
var sabores=['Margherita','Calabresa com catupiry','Rúcula com prosciutto','Quatro queijos','Frango com catupiry'].map(acha).filter(function(i){return i&&i.f&&(window.PB_FOTOS||[]).indexOf(i.f)>=0});
function rs(v){return 'R$ '+v.toFixed(2).replace('.',',')}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function src(i){return 'img/'+i.f+'.webp'}

var comanda=[];
try{comanda=JSON.parse(localStorage.getItem('pb-comanda'))||[]}catch(e){}
function guarda(){try{localStorage.setItem('pb-comanda',JSON.stringify(comanda))}catch(e){}pinta()}
function soma(nome,preco,detalhe){
  var k=nome+'|'+detalhe,x=comanda.filter(function(c){return c.k===k})[0];
  if(x)x.q++;else comanda.push({k:k,n:nome,d:detalhe,p:preco,q:1});
  guarda();avisa(nome+' na comanda');
}
function avisa(t){
  var a=$('.torrada');if(!a){a=el('div','torrada');a.setAttribute('role','status');document.body.appendChild(a)}
  a.textContent=t;a.classList.add('viva');clearTimeout(a.t);a.t=setTimeout(function(){a.classList.remove('viva')},1800);
}
function pinta(){
  $('#qtd').textContent=comanda.reduce(function(s,c){return s+c.q},0);
  var l=$('#lista');l.innerHTML='';
  comanda.forEach(function(c,i){
    var li=el('li',null,'<div><b>'+esc(c.n)+'</b><small>'+esc(c.d)+'</small></div><div class="mm"><button type="button" data-q="-1" aria-label="Tirar um">−</button><i>'+c.q+'</i><button type="button" data-q="1" aria-label="Mais um">+</button></div><em>'+(c.p?rs(c.p*c.q):'na casa')+'</em>');
    li.dataset.i=i;l.appendChild(li);
  });
  var t=comanda.reduce(function(s,c){return s+(c.p||0)*c.q},0),semPreco=comanda.some(function(c){return !c.p});
  $('#total').textContent=comanda.length?'Total '+rs(t)+(semPreco?' + meio a meio':''):'Nada anotado ainda. Puxe uma fatia ou abra o cardápio.';
  $('#mandar').hidden=!comanda.length;
  if(!comanda.length)$('#mandou').hidden=true;
}
$('#lista').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  var i=+b.closest('li').dataset.i;comanda[i].q+=+b.dataset.q;
  if(comanda[i].q<1)comanda.splice(i,1);
  guarda();
});
$('#mandar').addEventListener('click',function(){$('#mandou').hidden=false;$('#mandou').scrollIntoView({block:'nearest'})});

var atual=0,pz=window.Pizza($('#pizza'),function(servida){
  document.body.classList.toggle('servida',servida);
  $('#s-puxar').textContent=servida?'Devolver':'Puxar fatia';
});
function mostraSabor(d){
  var i=sabores[atual];
  document.body.classList.remove('servida');$('#s-puxar').textContent='Puxar fatia';
  $('#s-nome').textContent=i.n;$('#s-desc').textContent=i.d;
  $('#s-ind').innerHTML='<small>4 fatias</small>'+rs(i.p);
  $('#s-gra').innerHTML='<small>8 fatias</small>'+rs(i.g);
  pz.sabor(src(i),d);
}
$$('[data-sabor]').forEach(function(b){b.addEventListener('click',function(){
  var d=+b.dataset.sabor;atual=(atual+d+sabores.length)%sabores.length;mostraSabor(d);
})});
$('#s-puxar').addEventListener('click',function(){pz.puxar()});
$('#s-por').addEventListener('click',function(){var i=sabores[atual];soma(i.n,i.g,'grande, 8 fatias')});

var cat='top',tam='g';
var varal=$('.varal');
PB.forEach(function(c){
  var b=el('button',null,esc(c.nome));b.type='button';b.setAttribute('role','tab');b.dataset.c=c.id;
  b.addEventListener('click',function(){cat=c.id;cardapio()});varal.appendChild(b);
});
function fatias(n){
  var s='<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="10"/>';
  for(var k=0;k<n/2;k++){var a=k*Math.PI*2/n;s+='<path d="M'+(-10*Math.cos(a)).toFixed(2)+' '+(-10*Math.sin(a)).toFixed(2)+'L'+(10*Math.cos(a)).toFixed(2)+' '+(10*Math.sin(a)).toFixed(2)+'"/>'}
  return s+'</svg>';
}
function cardapio(){
  var c=PB.filter(function(x){return x.id===cat})[0],f=$('#folha');
  $$('.varal button').forEach(function(b){
    var s=b.dataset.c===cat;b.setAttribute('aria-selected',s);
    if(s)varal.scrollLeft=b.offsetLeft-varal.offsetLeft-(varal.clientWidth-b.offsetWidth)/2;
  });
  var temTam=c.itens.some(function(i){return i.g});
  f.innerHTML='<h1>'+esc(c.nome)+'</h1>'+(temTam?'<div class="tam" role="group" aria-label="Tamanho"><button type="button" data-t="p" aria-pressed="'+(tam==='p')+'">'+fatias(4)+'4 fatias</button><button type="button" data-t="g" aria-pressed="'+(tam==='g')+'">'+fatias(8)+'8 fatias</button></div>':'')+'<ul></ul>'+(temTam?'<a class="bt" href="#/meio">Quero meio a meio</a>':'');
  var ul=f.querySelector('ul');
  c.itens.forEach(function(i){
    var preco=i.g&&tam==='g'?i.g:i.p;
    var comFoto=sabores.indexOf(acha(i.n))>=0;
    var li=el('li',comFoto?'com':'',
      (comFoto?'<button type="button" class="olha" aria-label="Puxar uma fatia de '+esc(i.n)+'"><img src="'+src(i)+'" alt="" loading="lazy" width="64" height="64"></button>':'')+
      '<div class="txt"><p class="linha"><b>'+esc(i.n)+'</b><span></span><em>'+rs(preco)+'</em></p>'+(i.d?'<small>'+esc(i.d)+'</small>':'')+'</div><button type="button" class="mais" aria-label="Pôr '+esc(i.n)+' na comanda">+</button>');
    li.querySelector('.mais').addEventListener('click',function(){soma(i.n,preco,i.g?(tam==='g'?'grande, 8 fatias':'individual, 4 fatias'):c.nome.toLowerCase())});
    var o=li.querySelector('.olha');
    if(o)o.addEventListener('click',function(){atual=sabores.indexOf(acha(i.n));location.hash='#/';mostraSabor(1);setTimeout(function(){pz.puxar()},450)});
    ul.appendChild(li);
  });
  $$('.tam button').forEach(function(b){b.addEventListener('click',function(){tam=b.dataset.t;cardapio()})});
}

var lados=[0,1],ang=0;
$$('.fichas').forEach(function(box){
  var l=+box.dataset.lado;
  sabores.forEach(function(i,n){
    var b=el('button',null,'<img src="'+src(i)+'" alt="" width="54" height="54"><span>'+esc(i.n)+'</span>');b.type='button';
    b.addEventListener('click',function(){lados[l]=n;meioMeio()});box.appendChild(b);
  });
});
function meioMeio(){
  var a=sabores[lados[0]],b=sabores[lados[1]];
  $('#m-a').src=src(a);$('#m-b').src=src(b);
  $$('.fichas').forEach(function(box){[].slice.call(box.children).forEach(function(x,n){x.setAttribute('aria-pressed',n===lados[+box.dataset.lado])})});
  $('#m-nota').textContent=a===b?'Escolha um sabor diferente em um dos lados.':'Inteiras (8 fatias): '+a.n+' '+rs(a.g)+', '+b.n+' '+rs(b.g)+'. O valor do meio a meio quem diz é a casa.';
  $('#m-por').disabled=a===b;
}
$('#m-por').addEventListener('click',function(){soma('Meio a meio',0,sabores[lados[0]].n+' e '+sabores[lados[1]].n)});
(function(){
  var r=$('#roda'),ini=null;
  function a(e){var b=r.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)*180/Math.PI}
  function gira(){r.style.setProperty('--g',ang+'deg')}
  r.addEventListener('pointerdown',function(e){ini=a(e)-ang;r.setPointerCapture(e.pointerId)});
  r.addEventListener('pointermove',function(e){if(ini!==null){ang=a(e)-ini;gira()}});
  r.addEventListener('pointerup',function(){ini=null});r.addEventListener('pointercancel',function(){ini=null});
  r.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?15:e.key==='ArrowLeft'?-15:0;if(d){e.preventDefault();ang+=d;gira()}});
})();

var DIAS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
var HORAS=[['18:30','22:15'],null,['18:30','22:15'],['18:30','22:15'],['18:30','22:15'],['18:30','22:45'],['18:30','22:45']];
function agora(){
  var p={};new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  return{d:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),m:+p.hour*60+ +p.minute};
}
function min(h){return +h.slice(0,2)*60+ +h.slice(3)}
function hh(h){return h.replace(':','h').replace('h00','h')}
function estado(){
  var n=agora(),h=HORAS[n.d];
  if(h&&n.m>=min(h[0])&&n.m<min(h[1]))return{aberto:true,t:'Tá aberto',s:'até '+hh(h[1])};
  if(h&&n.m<min(h[0]))return{t:'Abre hoje',s:'às '+hh(h[0])};
  for(var k=1;k<8;k++){var d=(n.d+k)%7;if(HORAS[d])return{t:'Fechado agora',s:(k===1?'abre amanhã':'abre '+DIAS[d].toLowerCase())+' às '+hh(HORAS[d][0])}}
}
function relogio(){
  var e=estado(),n=agora();
  $('#aberto').textContent=e.t+' '+e.s;$('#aberto').classList.toggle('sim',!!e.aberto);
  $('#p-titulo').textContent=e.t;$('#p-sub').textContent=e.s;$('#porta').classList.toggle('aberta',!!e.aberto);
  $('#horas').innerHTML=[2,3,4,5,6,0,1].map(function(d){return '<tr'+(d===n.d?' class="hoje"':'')+'><th scope="row">'+DIAS[d]+'</th><td>'+(HORAS[d]?hh(HORAS[d][0])+' às '+hh(HORAS[d][1]):'fechado')+'</td></tr>'}).join('');
}

var rl=$('#r-lista');
(window.PB_REFS||[]).forEach(function(r){
  rl.appendChild(el('div','ref',(r.img?'<img src="img/'+r.img+'" alt="Tela de '+esc(r.nome)+'" loading="lazy">':'')+'<div><b>'+esc(r.nome)+'</b><a href="'+r.url+'" target="_blank" rel="noopener">'+esc(r.url.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))+'</a><p><em>Lá:</em> '+esc(r.la)+'</p><p><em>Aqui:</em> '+esc(r.aqui)+'</p></div>'));
});
document.addEventListener('click',function(e){
  var a=e.target.closest('[data-abre]');
  if(a)return document.getElementById(a.dataset.abre).showModal();
  var f=e.target.closest('.fechar');
  if(f)return f.closest('dialog').close();
  if(e.target.tagName==='DIALOG')e.target.close();
});

var jaMostrou=false;
function rota(){
  var t=location.hash.replace('#/','')||'puxar';
  if(!document.getElementById('t-'+t))t='puxar';
  $$('.tela').forEach(function(s){s.hidden=s.id!=='t-'+t});
  document.body.dataset.tela=t;
  $$('[data-aba]').forEach(function(a){if(a.dataset.aba===t)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  window.scrollTo(0,0);
  if(t==='puxar'){pz.medir();if(!jaMostrou){jaMostrou=true;setTimeout(function(){pz.mostrar()},1100)}}
  if(t==='cardapio')cardapio();
  if(t==='casa')relogio();
}
window.addEventListener('hashchange',rota);
mostraSabor(0);meioMeio();pinta();relogio();rota();
setInterval(relogio,60000);
})();
