window.Garfada=function(cv,aoMudar,aoEncher){
var g=cv.getContext('2d'),S=0,dpr=1,meta=Math.PI*7;
var fios=[],molho=[],folhas=[],queijo=[];
var giro=0,feito=0,mostra=0,cheio=false,pega=null,auto=0,sobe=0,quadro=0;
var semente=7;
function r(){semente=(semente*16807)%2147483647;return (semente-1)/2147483646}
function monta(){
  var i,k;
  fios=[];
  for(i=0;i<170;i++){
    var a=r()*6.283,d=Math.sqrt(r())*.8,p=[],dir=a+1.5708+(r()-.5)*1.6,x=Math.cos(a)*d,y=Math.sin(a)*d,curva=(r()-.5)*.55;
    for(k=0;k<14;k++){
      p.push([Math.sqrt(x*x+y*y),Math.atan2(y,x)]);
      x+=Math.cos(dir)*.05;y+=Math.sin(dir)*.05;dir+=curva+(r()-.5)*.25;
      var l=Math.sqrt(x*x+y*y);if(l>.86){x*=.86/l;y*=.86/l;dir+=.9}
    }
    fios.push({p:p,c:r()});
  }
  for(i=0;i<16;i++)molho.push([r()*.34,r()*6.283,.07+r()*.15]);
  for(i=0;i<4;i++)folhas.push([.14+r()*.4,i*1.6+r()*.7,r()*6.283]);
  for(i=0;i<90;i++)queijo.push([Math.sqrt(r())*.62,r()*6.283,r()*.008+.004]);
}
function mede(){
  var w=cv.clientWidth;if(!w)return;
  dpr=Math.min(window.devicePixelRatio||1,2);
  S=Math.round(w*dpr);cv.width=cv.height=S;pede();
}
function pede(){if(!quadro)quadro=requestAnimationFrame(passo)}
function pos(d,a,R){
  var puxa=1-mostra*.55*Math.max(0,1-d/.9);
  var t=a+giro*Math.pow(Math.max(0,1-d/.92),2)*1.15;
  return [Math.cos(t)*d*puxa*R,Math.sin(t)*d*puxa*R];
}
function linha(pts){
  g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length-1;i++)g.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);
  g.stroke();
}
function fio(pts,larg,claro){
  g.lineCap='round';g.lineJoin='round';
  g.strokeStyle='#b7791f';g.lineWidth=larg;linha(pts);
  g.strokeStyle=claro>.55?'#f7d77c':claro>.25?'#f0c65c':'#e9b64a';g.lineWidth=larg*.68;linha(pts);
}
function prato(R){
  var c=g.createRadialGradient(-R*.2,-R*.25,R*.1,0,0,R);
  c.addColorStop(0,'#fffdf8');c.addColorStop(.8,'#f1eadc');c.addColorStop(1,'#d8cfbc');
  g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=R*.14;g.shadowOffsetY=R*.06;
  g.fillStyle=c;g.beginPath();g.arc(0,0,R,0,6.283);g.fill();g.restore();
  g.strokeStyle='#0f3937';g.lineWidth=R*.022;g.beginPath();g.arc(0,0,R*.93,0,6.283);g.stroke();
  g.lineWidth=R*.006;g.beginPath();g.arc(0,0,R*.895,0,6.283);g.stroke();
}
function sugo(R){
  molho.forEach(function(m){
    var q=pos(m[0],m[1],R),t=m[2]*R*(1-mostra*.35);
    var c=g.createRadialGradient(q[0],q[1],0,q[0],q[1],t);
    c.addColorStop(0,'rgba(176,32,18,.92)');c.addColorStop(.65,'rgba(190,48,20,.7)');c.addColorStop(1,'rgba(200,70,20,0)');
    g.fillStyle=c;g.beginPath();g.arc(q[0],q[1],t,0,6.283);g.fill();
  });
}
function folha(x,y,a,t){
  g.save();g.translate(x,y);g.rotate(a);
  g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=t*.3;
  g.fillStyle='#2f7a35';g.beginPath();g.moveTo(-t,0);g.quadraticCurveTo(0,-t*.85,t,0);g.quadraticCurveTo(0,t*.85,-t,0);g.fill();
  g.shadowColor='transparent';g.strokeStyle='#8cc46e';g.lineWidth=t*.07;g.beginPath();g.moveTo(-t*.85,0);g.lineTo(t*.8,0);g.stroke();
  g.restore();
}
function garfo(R){
  g.save();g.rotate(.62);g.translate(0,-sobe*R*.34);
  g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=R*.05;g.shadowOffsetX=R*.03;g.shadowOffsetY=R*.05+sobe*R*.1;
  var m=g.createLinearGradient(-R*.08,0,R*.08,0);
  m.addColorStop(0,'#8f9499');m.addColorStop(.4,'#f4f6f7');m.addColorStop(1,'#a6abb0');
  g.fillStyle=m;
  var larg=.35+.65*Math.abs(Math.cos(giro));
  g.beginPath();
  g.moveTo(-R*.028,R*.26);g.lineTo(R*.028,R*.26);g.lineTo(R*.062,R*1.22);g.quadraticCurveTo(0,R*1.34,-R*.062,R*1.22);g.closePath();g.fill();
  g.shadowColor='transparent';
  g.beginPath();g.moveTo(-R*.11*larg,R*.02);g.quadraticCurveTo(-R*.11*larg,R*.2,-R*.028,R*.28);g.lineTo(R*.028,R*.28);g.quadraticCurveTo(R*.11*larg,R*.2,R*.11*larg,R*.02);g.closePath();g.fill();
  for(var i=0;i<4;i++){
    var x=(-.11+i*.0655)*R*larg;
    g.fillRect(x,-R*.2,R*.025*larg,R*.24);
    g.beginPath();g.moveTo(x,-R*.2);g.lineTo(x+R*.0125*larg,-R*.25);g.lineTo(x+R*.025*larg,-R*.2);g.fill();
  }
  g.restore();
}
function bola(R){
  if(mostra<.02)return;
  var raio=R*(.09+.3*mostra),voltas=Math.ceil(4+mostra*26),i,k;
  g.save();g.translate(Math.sin(.62)*sobe*R*.34,-Math.cos(.62)*sobe*R*.34);
  g.fillStyle='rgba(60,22,0,.42)';g.beginPath();g.ellipse(R*.06,R*(.1+.08*sobe),raio*1.2,raio*1.06,0,0,6.283);g.fill();
  var miolo=g.createRadialGradient(-raio*.3,-raio*.3,raio*.1,0,0,raio*1.05);miolo.addColorStop(0,'#f3c95f');miolo.addColorStop(1,'#a8661a');g.fillStyle=miolo;g.beginPath();g.ellipse(0,0,raio*1.02,raio*.9,0,0,6.283);g.fill();
  for(i=0;i<voltas;i++){
    var base=i*2.4+giro,rr=raio*(.3+.7*((i*37)%100)/100),pts=[];
    for(k=0;k<9;k++){
      var a=base+k*.42,q=rr*(1+.14*Math.sin(k*.9+i));
      pts.push([Math.cos(a)*q,Math.sin(a)*q*(.72+.28*((i*13)%10)/10)]);
    }
    fio(pts,R*.028,((i*53)%100)/100);
  }
  for(i=0;i<5;i++){
    var an=giro*.8+i*1.35,far=raio*1.05,solta=(1-mostra)*R*.45+R*.1;
    fio([[Math.cos(an)*far*.7,Math.sin(an)*far*.7],[Math.cos(an+.5)*(far+solta*.45),Math.sin(an+.5)*(far+solta*.45)],[Math.cos(an+.75)*(far+solta*.7),Math.sin(an+.75)*(far+solta*.7)],[Math.cos(an+1.15)*(far+solta),Math.sin(an+1.15)*(far+solta)]].map(function(p){return p}),R*.022*(1-sobe*.5),.7);
  }
  g.fillStyle='rgba(176,32,18,.82)';
  for(i=0;i<7;i++){var b=giro+i*2.1,d=raio*(.25+(i%3)*.22);g.beginPath();g.arc(Math.cos(b)*d,Math.sin(b)*d,raio*.13,0,6.283);g.fill()}
  folha(Math.cos(giro+1)*raio*.35,Math.sin(giro+1)*raio*.35,giro,raio*.3);
  g.restore();
}
function desenha(){
  var R=S*.39;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);g.translate(S/2,S*.49);
  prato(R);
  var n=Math.round(fios.length*(1-mostra*.72));
  for(var i=0;i<n;i++){
    var f=fios[i];
    fio(f.p.map(function(p){return pos(p[0],p[1],R)}),R*.03,f.c);
    if(i===Math.round(n*.62))sugo(R);
  }
  queijo.forEach(function(q){var p=pos(q[0],q[1],R);g.fillStyle='#fff3cf';g.fillRect(p[0],p[1],q[2]*R*2,q[2]*R)});
  folhas.forEach(function(l,i){if(i<4-Math.round(mostra*2)){var p=pos(l[0],l[1],R);folha(p[0],p[1],l[2]+giro*.3,R*.11)}});
  garfo(R);
  bola(R);
  if(!cheio&&feito>0){
    g.lineCap='round';g.strokeStyle='#e9d46c';g.lineWidth=R*.05;
    g.beginPath();g.arc(0,0,R*1.08,-1.5708,-1.5708+6.283*Math.min(1,feito/meta));g.stroke();
  }
}
function soma(da){
  if(cheio)return;
  giro+=da;feito=Math.min(meta,feito+Math.abs(da));
  aoMudar(feito/meta);
  if(feito>=meta){
    cheio=true;pega=null;auto=0;
    if(navigator.vibrate)navigator.vibrate(35);
    setTimeout(aoEncher,650);
  }
  pede();
}
function passo(){
  quadro=0;
  if(auto&&!cheio)soma(.2);
  var alvo=feito/meta;
  mostra+=(alvo-mostra)*.16;
  sobe+=((cheio?1:0)-sobe)*.08;
  desenha();
  if((auto&&!cheio)||Math.abs(alvo-mostra)>.002||Math.abs((cheio?1:0)-sobe)>.004)pede();
}
function ang(e){var b=cv.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height*.49,e.clientX-b.left-b.width/2)}
cv.addEventListener('pointerdown',function(e){if(cheio)return;pega=ang(e);auto=0;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',function(e){
  if(pega===null)return;
  var a=ang(e),d=a-pega;
  if(d>3.1416)d-=6.283;if(d<-3.1416)d+=6.283;
  pega=a;soma(Math.max(-.6,Math.min(.6,d)));
});
['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){pega=null})});
cv.addEventListener('wheel',function(e){if(cheio)return;e.preventDefault();soma(Math.max(-.5,Math.min(.5,(e.deltaY||e.deltaX)*.004)))},{passive:false});
cv.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'||e.key.indexOf('Arrow')===0){e.preventDefault();soma(.6)}});
monta();
if(window.ResizeObserver)new ResizeObserver(mede).observe(cv);else window.addEventListener('resize',mede);
mede();
return {
  auto:function(){auto=1;pede()},
  outra:function(){giro=0;feito=0;mostra=0;cheio=false;auto=0;sobe=0;aoMudar(0);pede()},
  mede:mede
};
};
