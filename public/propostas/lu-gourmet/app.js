(function(){
var D=window.LG,$=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function chave(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function hora(h){var m=Math.round((h%1)*60);return Math.floor(h)+'h'+(m?('0'+m).slice(-2):'')}
function agora(){
  var p={};
  new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  return {dia:new Date(+p.year,+p.month-1,+p.day,12),h:+p.hour+(+p.minute)/60};
}
function doDia(d){return D.fechado.indexOf(chave(d))>=0?null:D.semana[d.getDay()].h}
function situacao(){
  var a=agora(),h=doDia(a.dia);
  if(h&&a.h>=h[0]&&a.h<h[1])return {on:true,t:'Aberto agora, até '+hora(h[1])};
  for(var i=0;i<9;i++){
    var d=new Date(a.dia);d.setDate(d.getDate()+i);var x=doDia(d);
    if(x&&(i>0||a.h<x[0]))return {on:false,t:'Fechado agora. Abre '+(i===0?'hoje':i===1?'amanhã':D.semana[d.getDay()].nome.toLowerCase())+' às '+hora(x[0])};
  }
  return {on:false,t:'Fechado agora'};
}

var por={};
D.partes.forEach(function(p){p.itens.forEach(function(i){if(i.f&&!por[i.f])por[i.f]={i:i,p:p.id}})});

var aro=$('#aro'),dica=$('#dica'),cartao=$('#revela'),vez=0;
var rato=matchMedia('(hover:hover) and (pointer:fine)').matches;
var comeco=rato?'Clique, segure e gire em volta do garfo':'Gire o dedo em volta do garfo';
dica.textContent=comeco;
if(rato)$('#prato').setAttribute('aria-label','Prato de espaguete: clique, segure e gire em volta do garfo, ou use a rolagem do mouse');
var jogo=window.Garfada($('#prato'),function(f){
  dica.textContent=f<=0?comeco:f<.45?'Isso, continue rodando':f<.85?'Está enrolando bonito':'Só mais uma voltinha';
  aro.style.width=Math.round(f*100)+'%';
},function(){
  var k=D.garfadas[vez%D.garfadas.length],x=por[k];
  $('#r-foto').src='img/'+k+'.webp';$('#r-foto').alt=x.i.n;
  $('#r-nome').textContent=x.i.n;$('#r-desc').textContent=x.i.d;
  $('#r-fam').hidden=!x.i.fam;
  $('#r-ver').href='#/cardapio/'+x.p;
  cartao.hidden=false;document.body.classList.add('servido');
  $('#r-outra').focus({preventScroll:true});
});
$('#enrola').addEventListener('click',function(){jogo.auto()});
$('#r-outra').addEventListener('click',function(){vez++;cartao.hidden=true;document.body.classList.remove('servido');jogo.outra()});

var parte=D.partes[0].id,fitas=$('#fitas'),folha=$('#pagina');
D.partes.forEach(function(p){
  var b=el('button',null,p.nome);b.type='button';b.dataset.p=p.id;b.setAttribute('role','tab');
  b.addEventListener('click',function(){location.hash='#/cardapio/'+p.id});
  fitas.appendChild(b);
});
function cardapio(id){
  var p=D.partes.filter(function(x){return x.id===id})[0]||D.partes[0],novo=p.id!==parte;
  parte=p.id;
  $$('#fitas button').forEach(function(b){var s=b.dataset.p===parte;b.setAttribute('aria-selected',s);if(s)fitas.scrollLeft=b.offsetLeft-fitas.clientWidth/2+b.clientWidth/2});
  var h='<h2>'+p.nome+'</h2>';
  if(p.foto)h+='<figure><img src="img/'+p.foto+'.webp" alt="" width="640" height="640" loading="lazy"></figure>';
  h+='<ul>'+p.itens.map(function(i){return '<li><h3>'+i.n+(i.fam?' <em>receita de família</em>':'')+'</h3><p>'+i.d+'</p></li>'}).join('')+'</ul>';
  h+='<p class="pe">Nomes tirados das publicações da casa e do Google. As descrições são um exemplo, e os preços ficam de fora nesta proposta.</p>';
  folha.innerHTML=h;
  if(novo){folha.classList.remove('vira');void folha.offsetWidth;folha.classList.add('vira')}
}

var dias=$('#dias'),sel=agora().dia.getDay();
[3,4,5,6,0,1,2].forEach(function(n){
  var s=D.semana[n],b=el('button',s.h?(s.rod?'rod':''):'fech','<b>'+s.d+'</b><span>'+(s.h?hora(s.h[0]):'–')+'</span>');
  b.type='button';b.dataset.n=n;b.addEventListener('click',function(){sel=n;semana()});dias.appendChild(b);
});
function semana(){
  var s=D.semana[sel],hoje=agora().dia.getDay();
  $$('#dias button').forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.n===sel);b.classList.toggle('hoje',+b.dataset.n===hoje)});
  $('#d-nome').textContent=s.nome+(sel===hoje?', hoje':'');
  $('#d-tit').textContent=s.t;$('#d-hora').textContent=s.x;
  $('#d-rod').hidden=!s.rod;$('#d-off').toggleAttribute('hidden',!!s.h);
  $('#d-pratos').hidden=!(s.h&&!s.rod);$('#d-mesa').hidden=!s.h;
}

var gente=2,quando=null,as=null,mesa=$('#mesa');
function cadeiras(){
  var h='';
  for(var i=0;i<gente;i++){
    var a=-90+i*360/gente;
    h+='<g transform="rotate('+a+') translate(74 0)"><rect x="-9" y="-13" width="18" height="26" rx="6" fill="#6b4023"/><rect x="7" y="-15" width="6" height="30" rx="3" fill="#4a2a15"/></g>';
    h+='<g transform="rotate('+a+') translate(38 0)"><circle r="11" fill="#fffaf0" stroke="#d9cfb8"/></g>';
  }
  $('#cadeiras').innerHTML=h;
  $('#quantos').textContent=gente+(gente===1?' pessoa':' pessoas');
  $('#menos').disabled=gente<=1;$('#mais').disabled=gente>=12;
  recado();
}
function datas(){
  var a=agora(),box=$('#datas'),n=0,i=0;box.innerHTML='';
  while(n<10&&i<20){
    var d=new Date(a.dia);d.setDate(d.getDate()+i);i++;
    var h=doDia(d);if(i===1&&h&&a.h>h[1]-1)continue;
    n++;
    var b=el('button',h?'':'fech','<span>'+D.semana[d.getDay()].d+'</span><b>'+d.getDate()+'</b>');
    b.type='button';b.disabled=!h;b.dataset.k=chave(d);
    if(!h)b.title=D.fechado.indexOf(chave(d))>=0?'A casa avisou que fecha':'Segunda e terça a casa fecha';
    (function(d,h){b.addEventListener('click',function(){quando=d;as=null;horarios(h)})})(d,h);
    box.appendChild(b);
    if(h&&!quando){quando=d;horarios(h)}
  }
}
function horarios(h){
  var a=agora(),box=$('#horas');box.innerHTML='';
  $$('#datas button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===chave(quando))});
  var lista=h[0]<12?[11.5,12,12.5,13,13.5,14]:[];
  if(h[1]>18)lista=lista.concat([18,18.5,19,19.5,20,20.5,21,21.5]);
  if(chave(quando)===chave(a.dia))lista=lista.filter(function(x){return x>a.h+.5});
  if(!lista.length)lista=[Math.min(h[1]-1,Math.ceil(a.h*2+1)/2)];
  lista.forEach(function(x){
    var b=el('button',null,hora(x));b.type='button';b.setAttribute('aria-pressed','false');
    b.addEventListener('click',function(){as=x;$$('#horas button').forEach(function(o){o.setAttribute('aria-pressed',o===b)});recado()});
    box.appendChild(b);
  });
  recado();
}
function recado(){
  var t='';
  if(quando&&as!=null)t='Oi, Lú Gourmet! Queria uma mesa para '+gente+(gente===1?' pessoa':' pessoas')+', '+D.semana[quando.getDay()].nome.toLowerCase()+' ('+('0'+quando.getDate()).slice(-2)+'/'+('0'+(quando.getMonth()+1)).slice(-2)+'), às '+hora(as)+'.';
  $('#balao').textContent=t||'Escolha o dia e a hora e o recado aparece aqui.';
  $('#balao').classList.toggle('pronto',!!t);
  $('#pedir').disabled=!t;$('#aviso-mesa').hidden=true;
}
$('#menos').addEventListener('click',function(){gente--;cadeiras()});
$('#mais').addEventListener('click',function(){gente++;cadeiras()});
$('#pedir').addEventListener('click',function(){$('#aviso-mesa').hidden=false;$('#aviso-mesa').scrollIntoView({block:'nearest'})});

var luz=$('#luz');
function casa(){
  var s=situacao();
  luz.setAttribute('aria-pressed',s.on);
  $('#quadro').classList.toggle('acesa',s.on);
  luz.textContent=s.on?'Apagar as luzes':'Acender as luzes';
  $('#estado').textContent=s.t;
}
luz.addEventListener('click',function(){
  var on=!$('#quadro').classList.contains('acesa');
  $('#quadro').classList.toggle('acesa',on);luz.setAttribute('aria-pressed',on);
  luz.textContent=on?'Apagar as luzes':'Acender as luzes';
});

var telas=['garfada','cardapio','semana','mesa','casa'],primeira=true;
function rota(){
  var p=location.hash.replace(/^#\/?/,'').split('/'),t=telas.indexOf(p[0])>0?p[0]:'garfada';
  telas.forEach(function(n){$('#t-'+n).hidden=n!==t});
  document.body.dataset.tela=t;
  $$('[data-aba]').forEach(function(a){if(a.dataset.aba===t)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(t==='cardapio')cardapio(p[1]||parte);
  if(t==='semana')semana();
  if(t==='casa')casa();
  if(t==='garfada')jogo.mede();
  if(!primeira)window.scrollTo(0,0);primeira=false;
}
window.addEventListener('hashchange',rota);

$('#r-lista').innerHTML=(window.LG_REFS||[]).map(function(r){
  return '<article>'+(r.img?'<img src="img/'+r.img+'" alt="" loading="lazy">':'')+'<h3><a href="'+r.url+'" target="_blank" rel="noopener">'+r.nome+' ↗</a></h3><p><b>Lá:</b> '+r.la+'</p><p><b>Aqui:</b> '+r.aqui+'</p></article>';
}).join('');
$$('[data-abre]').forEach(function(b){b.addEventListener('click',function(){var d=$('#'+b.dataset.abre);if(d.showModal)d.showModal();else d.setAttribute('open','')})});
$$('dialog').forEach(function(d){
  d.querySelector('.fechar').addEventListener('click',function(){d.close()});
  d.addEventListener('click',function(e){if(e.target===d)d.close()});
});

cadeiras();datas();casa();rota();
})();
