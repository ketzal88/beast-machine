/* Hero vivo: un shader mueve la misma imagen del lago (agua, bote, niebla y lobo). Lo usan / y /work.
   El lobo gira la cabeza y la mirada hacia el puntero (o mira solo el lago), mueve orejas, cola y pelaje, respira y suelta luces.
   Las coordenadas son píxeles de owners-lake.webp (1536x1024). Si no hay WebGL o se pide menos movimiento, queda la foto. */
(function(){
  'use strict';
  var img=document.querySelector('.o-view img');
  if(!img||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var W=1536,H=1024,cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
  if(!gl)return;
  cv.width=W;cv.height=H;cv.setAttribute('aria-hidden','true');

  var VS='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  var FS=[
  'precision highp float;varying vec2 v;uniform sampler2D s;uniform float t,k;uniform vec3 m;',
  'const vec2 R=vec2(1536.,1024.);',
  'vec3 T(vec2 p){return texture2D(s,p/R).rgb;}',
  'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
  'float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}',
  'float el(vec2 p,vec2 c,vec2 r,float a){return 1.-smoothstep(a,1.,length((p-c)/r));}',
  'float cy(vec3 c){return smoothstep(.34,.6,min(c.g,c.b)-c.r)*smoothstep(.6,.8,c.b);}',
  'void main(){',
  ' vec2 p=v*R,q=p,d;',
  // cabeza: gira desde el cuello (m.x abajo/arriba, m.y adelante/atrás, m.z reacción); todo lo de la cara sigue a q
  ' float hd=el(p,vec2(1212.,408.),vec2(178.,178.),.5),ha=m.x*hd;',
  ' d=p-vec2(1300.,478.);q=mat2(cos(ha),sin(ha),-sin(ha),cos(ha))*d+vec2(1300.,478.)+hd*vec2(m.y,0.);',
  // cola: la punta se levanta y barre; pasto y flores se hamacan
  ' float tl=el(p,vec2(1350.,806.),vec2(165.,74.),.25)*smoothstep(1500.,1290.,p.x);',
  ' float wg=sin(t*1.25)*.6+sin(t*.47+1.)*.4+m.z*sin(t*9.)*.9;',
  ' q+=tl*vec2(5.,9.)*(wg*.5+.5);',
  ' float gr=el(p,vec2(1130.,822.),vec2(95.,56.),.3)+el(p,vec2(1470.,842.),vec2(150.,60.),.4)*(1.-tl);',
  ' q.x+=gr*3.2*sin(t*1.7+p.x*.03)*smoothstep(880.,800.,p.y);',
  // agua: ondas que crecen hacia la orilla de adelante; la piedra queda quieta
  ' float land=smoothstep(-26.,6.,p.x-1160.+(p.y-760.)*.98)*(1.-smoothstep(-4.,8.,p.y-890.-(p.x-1037.)*.075));',
  ' float w=smoothstep(757.,775.,p.y)*(1.-land),z=clamp((p.y-757.)/267.,0.,1.);',
  ' float f=mix(.34,.075,sqrt(z));',
  ' float sw=sin(p.y*f-t*1.5+n(vec2(p.x*.008,p.y*.03+t*.25))*5.);',
  ' q.x+=w*(1.2+z*8.)*(sw*.6+sin(p.y*f*2.3+t*1.1+p.x*.01)*.4);',
  ' q.y+=w*(.3+z*2.6)*sin(p.x*.018+p.y*.09-t*1.3);',
  // bote: sube, baja, se inclina y deriva
  ' float b=el(p,vec2(836.,752.),vec2(190.,92.),.52),an=sin(t*.75)*.026*b;',
  ' d=q-vec2(836.,764.);d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;',
  ' q=d+vec2(836.,764.)-b*vec2(sin(t*.23)*13.,sin(t*.95)*3.2);',
  // lobo: respira, el viento le mueve el pelo y cada tanto mueve la oreja
  ' float br=sin(t*1.15)*.5+.5;',
  ' q-=el(p,vec2(1320.,610.),vec2(250.,250.),.15)*(p-vec2(1330.,740.))*vec2(.013,.015)*br;',
  ' float fur=el(p,vec2(1370.,560.),vec2(190.,300.),.45);',
  // ráfaga: cada tanto pasa una ola de viento de izquierda a derecha
  ' float gu=exp(-pow((mod(t,8.5)*330.-(p.x-900.)-p.y*.25)/190.,2.));',
  ' q+=fur*vec2(1.9,1.1)*(1.+gu*2.2)*sin(p.y*.05-p.x*.028-t*2.1+n(p*.02)*4.)*(.35+.65*max(gu,n(vec2(t*.35,p.y*.004))));',
  ' float tw=mod(t,7.3);tw=(smoothstep(0.,.1,tw)-smoothstep(.1,.34,tw))+(smoothstep(.42,.5,tw)-smoothstep(.5,.8,tw))*.7;',
  // las orejas: la de adelante y la de atrás a destiempo; con una reacción se paran las dos
  ' float e=el(q,vec2(1256.,340.),vec2(46.,54.),.35)*(tw*.15-m.z*.1+sin(t*.6)*.02);d=q-vec2(1268.,384.);',
  ' q=mat2(cos(e),sin(e),-sin(e),cos(e))*d+vec2(1268.,384.);',
  ' float t2=mod(t+3.1,9.7);t2=smoothstep(0.,.1,t2)-smoothstep(.12,.4,t2);',
  ' e=el(q,vec2(1198.,337.),vec2(27.,30.),.35)*(t2*.2-m.z*.1);d=q-vec2(1210.,362.);',
  ' q=mat2(cos(e),sin(e),-sin(e),cos(e))*d+vec2(1210.,362.);',
  // el iris acompaña la mirada
  ' q-=el(q,vec2(1201.,405.),vec2(9.,7.),.4)*vec2(-m.y*.16,m.x*14.);',
  ' vec3 c=T(q);',
  // parpadeo: el párpado es el pelo de arriba del ojo
  ' float bt=mod(t+3.2,5.9),bl=smoothstep(0.,.09,bt)-smoothstep(.15,.3,bt);',
  ' vec2 eo=(q-vec2(1201.,405.))/vec2(13.,9.);',
  ' if(dot(eo,eo)<1.6){float lid=step(q.y,396.+bl*19.);c=mix(c,T(q+vec2(3.,-15.))*.86,lid*bl*(1.-smoothstep(.9,1.5,dot(eo,eo))));}',
  // brillo del agua
  ' float g=pow(n(vec2(p.x*.02+t*.35,p.y*(.5-.32*z)-t*.7)),5.)*pow(n(vec2(p.x*.05-t*.3,p.y*.24)),2.);',
  ' c+=w*g*vec3(1.,.95,.88)*1.1*smoothstep(.02,.35,z);',
  // niebla sobre las montañas y nubes bajas
  ' float bk=1.-smoothstep(1070.,1165.,p.x);',
  ' float fg=fb(vec2(p.x*.0042-t*.045,p.y*.013+t*.012));',
  ' float band=smoothstep(520.,640.,p.y)*(1.-smoothstep(735.,765.,p.y));',
  ' c=mix(c,vec3(.985,.985,1.),bk*band*smoothstep(.38,.72,fg)*.62*(1.-b));',
  ' float cl=smoothstep(.5,.82,fb(vec2(p.x*.0024-t*.02,p.y*.0075+9.)));',
  ' c=mix(c,vec3(1.),cl*.42*smoothstep(60.,190.,p.y)*(1.-smoothstep(400.,540.,p.y))*(1.-smoothstep(960.,1150.,p.x)));',
  // circuitos: una luz sale del ojo y recorre las líneas
  ' if(p.x>1180.&&p.x<1430.&&p.y>355.&&p.y<610.){',
  '  float r=length(q-vec2(1201.,405.)),lit=exp(-pow((r-k*430.)/46.,2.)),gw=0.;',
  '  for(int i=0;i<10;i++){float a=float(i)*2.4,l=3.+float(i)*1.7;gw+=cy(T(q+vec2(cos(a),sin(a))*l))*(1.-float(i)*.075);}',
  '  float me=cy(c);',
  '  c=mix(c,c*.72,me*(1.-lit)*.55);',
  '  c+=lit*(me*vec3(.55,.35,.25)+gw*.13*vec3(.25,.85,1.));',
  '  c+=gw*.022*(.6+.4*sin(t*1.7))*vec3(.2,.8,1.);',
  '  float ey=el(q,vec2(1201.,405.),vec2(26.,22.),.1);c+=ey*(1.-bl)*exp(-k*k*30.)*(1.-c.r)*vec3(.03,.24,.32);',
  ' }',
  // aliento: una nube suave que sale del hocico al exhalar
  ' float bp=mod(t,5.46)/5.46;d=p-vec2(1118.-bp*105.,452.-bp*26.+m.x*150.);',
  ' float pf=exp(-dot(d,d)/pow(9.+bp*50.,2.))*smoothstep(0.,.1,bp)*(1.-smoothstep(.3,.8,bp));',
  ' c=mix(c,vec3(1.),pf*(.4+.8*fb(p*.035+vec2(t*.5,0.)))*.75);',
  // luces que se desprenden de los circuitos y suben; al resolver algo salen más
  ' if(p.x>1150.&&p.x<1480.&&p.y>200.&&p.y<640.)for(int i=0;i<12;i++){',
  '  float j=float(i),ph=fract(t*(.09+.03*h(vec2(j,2.)))+h(vec2(j,5.))),on=i<5?1.:m.z;',
  '  vec2 o=vec2(1230.+190.*h(vec2(j,1.)),600.-150.*h(vec2(j,3.)));',
  '  o+=vec2(sin(t*.8+j*2.)*16.+ph*34.,-ph*250.);d=p-o;float q2=dot(d,d);',
  '  float al=on*smoothstep(0.,.15,ph)*(1.-smoothstep(.6,1.,ph));',
  '  c=mix(c,vec3(.5,.93,1.),al*(exp(-q2/9.)+exp(-q2/110.)*.42));',
  ' }',
  ' gl_FragColor=vec4(c,1.);}'].join('\n');

  function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o}
  var pr=gl.createProgram(),fs=sh(gl.FRAGMENT_SHADER,FS);
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,fs);gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn('lake',gl.getShaderInfoLog(fs));return}
  gl.useProgram(pr);gl.viewport(0,0,W,H);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  var uT=gl.getUniformLocation(pr,'t'),uK=gl.getUniformLocation(pr,'k'),uM=gl.getUniformLocation(pr,'m');

  var raf=0,last=0,clock=0,pulse=-2,dead=false;
  /* mirada: el puntero manda; si está quieto, el lobo alterna entre el bote, el horizonte y las tarjetas */
  var idle=[[836,752],[500,430],[760,1000],[900,250],[836,752],[1000,560]],at=0,next=2,goal=idle[0],held=-9,ack=-9,px=0,py=0,vx=0,vy=0;
  function look(x,y,secs){
    var b=cv.getBoundingClientRect(),s=Math.max(b.width/W,b.height/H);
    goal=[(x-b.right)/s+W,(y-b.bottom)/s+H];held=clock+secs;
  }
  function lim(v,a,b){return Math.max(a,Math.min(b,v))}
  function head(dt){
    if(clock>held&&clock>next){at=(at+1)%idle.length;goal=idle[at];next=clock+2.6+Math.random()*2.6}
    var since=clock-ack,up=since<2.6?Math.min(1,since/.22)*Math.min(1,(2.6-since)/1.1):0;
    var gx=lim((goal[0]-1000)/600,-1,1)*9,gy=lim((goal[1]-520)/480,-1,1)*.11-up*.13;
    /* resorte suave: la cabeza llega con peso, sin saltar */
    vx+=((gx-px)*16-vx*7)*dt;vy+=((gy-py)*16-vy*7)*dt;px+=vx*dt;py+=vy*dt;
    gl.uniform3f(uM,py,-px,up);
  }
  function draw(now){
    raf=requestAnimationFrame(draw);
    var dt=now-last;if(dt<30)return;
    last=now;dt=Math.min(dt,100)/1000;clock+=dt;head(dt);
    if(clock-pulse>5)pulse=clock;
    gl.uniform1f(uT,clock);gl.uniform1f(uK,(clock-pulse)/2.2);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function play(on){cancelAnimationFrame(raf);raf=0;if(on&&!dead)raf=requestAnimationFrame(draw)}
  /* owners.js lo llama al resolver una alerta: el lobo acusa recibo */
  window.oPulse=function(){pulse=ack=clock};
  /* y esto cuando algo lo necesita: mira hacia ahí */
  window.oLook=function(el){var b=el.getBoundingClientRect();look(b.left+b.width/2,b.top+b.height/2,1.2)};
  addEventListener('pointermove',function(e){if(e.pointerType==='mouse'&&raf)look(e.clientX,e.clientY,3)},{passive:true});
  cv.addEventListener('webglcontextlost',function(){dead=true;play(false);cv.remove()});

  function start(){
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(x){gl.texParameteri(gl.TEXTURE_2D,x[0],x[1])});
    img.parentNode.appendChild(cv);
    new IntersectionObserver(function(e){play(e[e.length-1].isIntersecting)}).observe(cv);
  }
  img.decode().then(start,function(){});
})();
