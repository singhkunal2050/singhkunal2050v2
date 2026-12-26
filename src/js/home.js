{
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,root=document.documentElement;
const page=$('#page'),hero=$('#hero'),cv=$('#light'),lamp=$('#lamp'),fits=[...document.querySelectorAll('[data-t]')];
/* display text becomes one span per letter so every letter can block light; screen readers get the plain sentence */
for(const el of fits){const say=el.textContent.replace(/\s+/g,' ').trim(),box=document.createElement('span');box.setAttribute('aria-hidden','true');box.append(...el.childNodes);
  const walk=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),nodes=[];while(walk.nextNode())nodes.push(walk.currentNode);
  for(const n of nodes){const f=document.createDocumentFragment();for(const part of n.data.split(/(\s+)/)){if(!part)continue;if(/^\s/.test(part)){f.append(' ');continue}const w=document.createElement('span');w.className='w';for(const l of part){const i=document.createElement('i');i.textContent=l;w.append(i)}f.append(w)}n.replaceWith(f)}
  const sr=document.createElement('span');sr.className='sr';sr.textContent=say;el.append(sr,box)}

let W=0,H=0,PH=0,dirty=true;const Q=Math.min(1.5,devicePixelRatio||1),L={x:0,y:0,tx:0,ty:0};let last=-1e9,colors=null;
/* light: every pixel looks back towards the lamp and asks what is in the way */
const gl=cv.getContext('webgl2',{alpha:false,antialias:false});let U={};
if(!gl)cv.style.background='radial-gradient(80vmax at var(--lx) var(--vy),var(--lit),transparent)',cv.style.opacity=.45;
if(gl){const sh=(t,c)=>{const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;uniform sampler2D mask;uniform vec2 size,lamp,sheet;uniform float scroll;uniform float q,reach,gloss,power;uniform vec3 bg,lit;out vec4 col;
void main(){
  vec2 p=vec2(gl_FragCoord.x/q,size.y-gl_FragCoord.y/q),d=lamp-p;float len=length(d),far=min(len,reach),shade=0.;
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<72;i++){float s=(float(i)+grain)/72.*far;float m=textureLod(mask,(p+vec2(0.,scroll)+d/max(len,1.)*s)/sheet,log2(1.+s*.07)).a;shade=max(shade,m*pow(1.-s/reach,1.25));}
  float glow=pow(1.-smoothstep(0.,length(size)*.72,len),1.7);
  glow+=gloss*exp(-len/120.);
  glow*=1.-.8*smoothstep(0.,1.,shade);
  col=vec4(mix(bg,lit,glow*power)+(grain-.5)/200.,1.);
}`));
  gl.linkProgram(pr);gl.useProgram(pr);for(const n of['size','sheet','scroll','lamp','q','reach','gloss','power','bg','lit'])U[n]=gl.getUniformLocation(pr,n);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
/* silhouette of everything that blocks light on the whole page, so scrolling only has to slide it */
function size(){H=innerHeight;if(gl){cv.width=W*Q;cv.height=cv.clientHeight*Q;gl.viewport(0,0,cv.width,cv.height)}dirty=true}
function build(){W=root.clientWidth;PH=page.offsetHeight;const top=page.getBoundingClientRect().top;
  for(const e of document.querySelectorAll('[data-t] .w,.btn.p')){const r=e.getBoundingClientRect();e.style.setProperty('--ox',r.left+'px');e.style.setProperty('--oy',r.top-top+'px')}
  size();if(!gl)return;const max=Math.min(8192,gl.getParameter(gl.MAX_TEXTURE_SIZE)),k=Math.min(1,max/PH,2048/W),m=document.createElement('canvas');m.width=Math.round(W*k);m.height=Math.round(PH*k);const g=m.getContext('2d');g.scale(m.width/W,m.height/PH);
  for(const el of fits){const cs=getComputedStyle(el);g.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const t=g.measureText('H'),a=t.fontBoundingBoxAscent,d=t.fontBoundingBoxDescent;for(const i of el.querySelectorAll('i')){const r=i.getBoundingClientRect();g.fillText(i.textContent,r.left,r.top-top+(r.height-a-d)/2+a)}}
  for(const e of document.querySelectorAll('[data-s],[data-r]')){const r=e.getBoundingClientRect(),y=r.top-top;g.beginPath();if('r'in e.dataset)g.arc(r.left+r.width/2,y+r.height/2,r.width/2-1,0,7);else g.rect(r.left,y,r.width,r.height);g.fill()}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);gl.generateMipmap(gl.TEXTURE_2D)}
const px=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
function read(){const v=n=>{px.fillStyle=getComputedStyle(root).getPropertyValue(n).trim();px.fillRect(0,0,1,1);return[...px.getImageData(0,0,1,1).data].slice(0,3).map(x=>x/255)};colors={bg:v('--bg'),lit:v('--lit')};dirty=true}
/* how strong the light is: gentle in the hero, quieter still where people read */
const SHINE={hero:.58,read:.34,pale:1.5};
const shine=y=>{const t=Math.min(1,y/(H*.8)),s=SHINE.hero+(SHINE.read-SHINE.hero)*t;return/^(light|mono)/.test(names[ti][0])?Math.min(1,s*SHINE.pale):s};
/* what I turned down brightens near the lamp; on touch, near the middle of the screen */
const nos=[...document.querySelectorAll('.no')],touch=matchMedia('(hover:none)').matches;
function near(){for(const e of nos){const r=e.getBoundingClientRect(),dy=(touch?H*.45:L.y)-(r.top+r.height/2),dx=touch?0:Math.max(r.left-L.x,0,L.x-r.right);e.style.setProperty('--near',Math.max(0,Math.min(1,1.25-Math.hypot(dx,dy)/(touch?170:210))).toFixed(2))}}
function draw(){near();const y=scrollY,s=root.style;s.setProperty('--lx',L.x+'px');s.setProperty('--ly',L.y+y+'px');s.setProperty('--vy',L.y+'px');if(!gl)return;const h=cv.height/Q;gl.uniform2f(U.size,W,h);gl.uniform2f(U.sheet,W,PH);gl.uniform1f(U.scroll,y);gl.uniform2f(U.lamp,L.x,L.y);gl.uniform1f(U.q,Q);gl.uniform1f(U.reach,Math.max(300,Math.min(620,W*.42)));gl.uniform1f(U.gloss,names[ti][0]==='noir-theme'?.25:0);gl.uniform1f(U.power,shine(y));gl.uniform3fv(U.bg,colors.bg);gl.uniform3fv(U.lit,colors.lit);gl.drawArrays(gl.TRIANGLES,0,3)}
const aim=e=>{L.tx=e.clientX;L.ty=e.clientY;last=performance.now()};addEventListener('pointermove',aim,{passive:true});addEventListener('pointerdown',aim,{passive:true});addEventListener('scroll',()=>dirty=true,{passive:true});

/* pull cord */
const knob=$('#knob'),path=$('#cord path'),ball=$('#cord circle'),tip=$('#tip'),names=[['default','Default'],['noir-theme','Noir'],['light-theme','Light'],['monochrome-theme','Monochrome'],['oceanic-theme','Oceanic'],['cyberpunk-theme','Cyberpunk'],['forest-theme','Forest']];let ti=Math.max(0,names.findIndex(n=>n[0]===localStorage.theme)),K={x:0,y:0,vx:calm?0:1.6,vy:0},grab=null,pulled=false,tipT=0;
const rest=()=>W<760?118:172,AX=()=>W<760?40:36;
function theme(){ti=(ti+1)%names.length;const set=()=>{root.className=names[ti][0];localStorage.theme=names[ti][0];read();draw()};
  if(!calm&&document.startViewTransition){const t=document.startViewTransition(set);t.ready.then(()=>{const x=L.x,y=L.y;root.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${Math.hypot(innerWidth,innerHeight)}px at ${x}px ${y}px)`]},{duration:750,easing:'cubic-bezier(.5,0,.2,1)',pseudoElement:'::view-transition-new(root)'})}).catch(()=>{})}else set();
  tip.textContent=names[ti][1];clearTimeout(tipT);tipT=setTimeout(()=>tip.textContent='',1800)}
knob.onpointerdown=e=>{grab=[e.clientX-K.x,e.clientY-K.y];pulled=false;knob.setPointerCapture(e.pointerId)};
knob.onpointermove=e=>{if(!grab)return;K.x=Math.max(-90,Math.min(20,e.clientX-grab[0]));K.y=Math.max(-20,Math.min(110,e.clientY-grab[1]));if(K.y>42)pulled=true};
knob.onpointerup=knob.onpointercancel=()=>{if(!grab)return;grab=null;if(pulled)theme()};
knob.onclick=()=>{if(!pulled){K.vy=9;theme()}pulled=false};
function cord(){if(!grab){K.vx+=-K.x*.02;K.vy+=-K.y*.16;K.vx*=.985;K.vy*=.84;K.x+=K.vx;K.y+=K.vy}
  const ax=150-AX(),x=ax+K.x,y=rest()+K.y;path.setAttribute('d',`M${ax} 0Q${ax+K.x*.25} ${y*.55} ${x} ${y-11}`);ball.setAttribute('cx',x);ball.setAttribute('cy',y);const X=x-150;knob.style.transform=`translate(${X+26}px,${y-30}px)`;tip.style.transform=`translate(${X-24}px,${y-10}px)`}

function frame(t){if(!calm&&t-last>5000){const s=t/1000;L.tx=W*(.46+.36*Math.sin(s*.42-1.2));L.ty=H*(.36+.27*Math.sin(s*.67))}
  const k=calm?1:t-last>5000?.035:.16,dx=(L.tx-L.x)*k,dy=(L.ty-L.y)*k;if(Math.abs(dx)+Math.abs(dy)>.05){L.x+=dx;L.y+=dy;dirty=true}
  if(dirty){dirty=false;draw();lamp.style.transform=`translate(${L.x}px,${L.y}px)`}if(scrollY<H)cord();requestAnimationFrame(frame)}
/* the career line fills as you read down it */
const track=document.querySelector('.track');
if(track){const fill=()=>{const r=track.getBoundingClientRect(),y=innerHeight*.62;track.style.setProperty('--p',Math.max(0,Math.min(1,(y-r.top)/r.height)));for(const li of track.children)li.classList.toggle('lit',li.getBoundingClientRect().top<y)};fill();addEventListener('scroll',fill,{passive:true})}
/* pinned photos swing when touched */
if(!calm)for(const p of document.querySelectorAll('.pin'))p.addEventListener('pointerenter',e=>{const d=e.offsetX<p.clientWidth/2?1:-1;p.animate([0,7,-5,3,-1.5,0].map(a=>({transform:`rotate(${a*d}deg)`})),{duration:1500,easing:'ease-in-out'})});
const film=$('video');if(film&&!calm)new IntersectionObserver(([e])=>e.isIntersecting?film.play().catch(()=>{}):film.pause()).observe(film);
function start(){root.className=names[ti][0];read();build();L.x=L.tx=W*.62;L.y=L.ty=H*.16;requestAnimationFrame(frame);let q=0;new ResizeObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(build)}).observe(page);addEventListener('resize',size)}
Promise.race([document.fonts.load('700 90px Sora','Curious').then(()=>document.fonts.ready),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(start);
document.fonts.addEventListener?.('loadingdone',()=>W&&build());
}
