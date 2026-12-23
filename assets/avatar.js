{
/* ---------- the living avatar ----------
   One still image, bent and lit by a shader so it breathes, turns its head
   and spins the hologram. If WebGL is missing the still image stays up. */
const VERT='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D img,msk;uniform vec2 R;uniform vec3 box;uniform float p;uniform vec2 look;
const float T=6.2831853;const float H=1.33333;
const vec3 CY=vec3(.21,.76,.95);
float hash(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}
float blob(vec2 q,vec2 c,vec2 r){vec2 d=(q-c)/r;return exp(-dot(d,d));}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
vec3 tex(vec2 q){return texture2D(img,vec2(q.x,q.y/H)).rgb;}
vec3 space(vec2 q){
  float v=clamp(q.y/H,0.,1.);
  vec3 c=mix(vec3(.012,.024,.05),vec3(.026,.048,.080),smoothstep(0.,.6,v));
  c=mix(c,vec3(.018,.036,.060),smoothstep(.65,1.,v));
  c+=vec3(.005,.014,.022)*(sin(q.x*4.+sin(q.y*5.)*1.4)*.5+.5)*smoothstep(1.2,.3,abs(q.y-.7));
  for(int i=0;i<2;i++){
    float s=i==0?26.:58.;vec2 g=q*s+float(i)*7.3,id=floor(g),f=fract(g)-.5;
    float h=hash(id+3.);vec2 o=(vec2(hash(id+11.),hash(id+29.))-.5)*.7;
    float tw=.65+.35*sin(T*(p*floor(1.+h*3.)+h*9.));
    c+=vec3(.75,.88,1.)*step(.86,h)*tw*smoothstep(i==0?.055:.09,0.,length(f-o))*(.35+hash(id+5.)*.65);
  }
  return c;
}
void main(){
  vec2 q=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-box.xy)/box.z;
  if(q.x<-.02||q.x>1.||q.y>H){gl_FragColor=vec4(space(q),1.);return;}
  float b=sin(T*p),b2=sin(T*p-.7),hb=sin(T*p+1.1);

  /* body movement */
  float head=blob(q,vec2(.385,.40),vec2(.17,.22)),face=blob(q,vec2(.44,.40),vec2(.105,.145));
  float chest=blob(q,vec2(.42,.79),vec2(.27,.23)),arm=blob(q,vec2(.86,.50),vec2(.25,.42));
  vec2 d=head*vec2(look.x*.010,look.y*.007-.0035*b2)+face*vec2(look.x*.016,look.y*.011);
  d+=chest*vec2((q.x-.42)*.035*b,-.0055*b);
  d+=arm*vec2(.0025*cos(T*p),.0075*hb);
  vec2 s=q-d;
  vec3 c=tex(s);
  float m=texture2D(msk,vec2(s.x,s.y/H)).r;

  /* stars twinkle behind it */
  float lum=dot(c,vec3(.3,.6,.1));
  float open=(1.-smoothstep(.0,.12,m))*(1.-smoothstep(.45,.6,s.x)*smoothstep(.06,.14,s.y)*(1.-smoothstep(.75,.85,s.y)));
  vec2 cell=floor(s*70.);
  c+=c*open*smoothstep(.16,.4,lum)*sin(T*(p*floor(1.+hash(cell)*3.)+hash(cell+4.)))*.55*step(.055,length(s-vec2(.115,.34)))*step(.085,length(s-vec2(.873,.95)));

  /* hologram disc spins in its own plane */
  vec2 core=vec2(.811,.339);
  mat2 tilt=rot(.20);
  vec2 e=(s-core)*tilt;e.y/=.46;
  float r=length(e),W=smoothstep(.27,.17,r)*smoothstep(.012,.05,r);
  if(W>.001){
    vec3 spin=vec3(0.);
    for(int i=0;i<2;i++){
      float f=fract(p+float(i)*.5),w=smoothstep(.25,.75,1.-abs(f*2.-1.));
      vec2 k=rot((f-.5)*1.1)*e;k.y*=.46;k=k*rot(-.20)+core;
      spin+=tex(k)*w*smoothstep(1.,.97,k.x);
    }
    c=mix(c,max(spin*1.12,c*.42),W*.9);
  }
  /* comets riding the orbits */
  vec3 add=vec3(0.);
  for(int i=0;i<5;i++){
    float n=float(i),a=.085+n*.029;
    vec2 o=(s-core)*rot(.42-n*.19);o.y/=.30+.07*mod(n*2.,3.);
    float ring=abs(length(o)-a),ph=fract(atan(o.y,o.x)/T-(mod(n,2.)<.5?1.:-1.)*(p*(n<2.?2.:1.))+n*.37);
    if(mod(n,2.)>.5)ph=1.-ph;
    ph=1.-ph;
    float tail=pow(1.-ph,7.),dotp=exp(-pow(min(ph,1.-ph)*a*T/.0042,2.));
    add+=CY*exp(-ring*ring/.0000045)*tail*.75+vec3(.8,.96,1.)*exp(-ring*ring/.000016)*dotp;
  }
  float cr=length(s-core);
  add+=vec3(.6,.93,1.)*exp(-cr*cr/.0009)*(.35+.3*sin(T*p*2.))+CY*exp(-cr*cr/.012)*(.10+.08*sin(T*p*2.));

  /* light coming up out of the palm */
  vec2 palm=vec2(.817,.668),v=s-palm;
  float an=atan(v.x,-v.y),len=length(v);
  float cone=smoothstep(.52,.18,abs(an))*smoothstep(.015,.07,len)*smoothstep(.34,.08,len);
  float rays=.5+.5*sin(an*34.+sin(an*13.+T*p)*2.);
  add+=CY*cone*(rays*.16+.16*pow(.5+.5*sin(len*70.-T*p*3.+sin(an*21.)*2.5),3.));
  vec2 g=vec2(an*16.,len*26.+p*8.),id=floor(g);id.y=mod(id.y,8.);
  float hs=hash(id+17.);
  add+=vec3(.7,.95,1.)*cone*step(.55,hs)*smoothstep(.2,0.,length((fract(g)-.5-vec2(hs-.75,0.))*vec2(1.*len*2.2+.3,.55)));
  float pulse=.5+.5*sin(T*p*2.+sin(T*p*3.));
  add+=CY*exp(-len*len/.0022)*(.12+.40*pulse);

  /* suit lights and the glow landing on the armor */
  float led=smoothstep(.16,.34,min(c.g,c.b)-c.r)*smoothstep(.55,.85,c.b)*m;
  c+=c*led*(.25+.65*sin(s.y*9.-T*p*2.));
  c+=c*CY*m*blob(s,vec2(.74,.72),vec2(.26,.26))*.42*pulse;

  /* reflection crossing the visor */
  float vis=smoothstep(.45,.75,blob(s,vec2(.455,.375),vec2(.105,.135)))*(1.-smoothstep(.10,.42,lum));
  float sw=s.x+s.y*.35-mix(.40,.80,smoothstep(.05,.55,p));
  add+=CY*vis*(exp(-sw*sw/.00035)*.38+exp(-pow(sw+.035,2.)/.00004)*.22);

  c+=add*(1.-c*.55);
  float keep=max(smoothstep(0.,.11,q.x),smoothstep(.5,.95,m)*smoothstep(.0,.014,q.x))*max(smoothstep(1.,.90,q.x),0.)*smoothstep(0.,.07,q.y);
  gl_FragColor=vec4(mix(space(q),c,keep),1.);
}`;
const hero=document.getElementById('hero'),still=document.getElementById('still'),cv=document.getElementById('live');
document.getElementById('close').src=still.src;
const B=document.currentScript.src.replace(/[^/]*$/,'');
const mask=new Image();mask.crossOrigin='anonymous';mask.src=B+'mask.png';
const calm=matchMedia('(prefers-reduced-motion:reduce)');
Promise.all([still.decode(),mask.decode()]).then(()=>{
  const gl=cv.getContext('webgl',{alpha:false,antialias:false});if(!gl)return;
  const prog=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){
    const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(o));return}
    gl.attachShader(prog,o);
  }
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.bindAttribLocation(prog,0,'a');gl.linkProgram(prog);gl.useProgram(prog);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const U=n=>gl.getUniformLocation(prog,n);
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  [still,mask].forEach((im,i)=>{
    let src=im;
    if(im.naturalHeight>max){src=document.createElement('canvas');src.height=max;src.width=max*.75;src.getContext('2d').drawImage(im,0,0,src.width,src.height)}
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  });
  gl.uniform1i(U('img'),0);gl.uniform1i(U('msk'),1);
  const uR=U('R'),uB=U('box'),uP=U('p'),uL=U('look');
  let box=[0,0,1];
  const draw=(p,lx,ly)=>{gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(uR,cv.width,cv.height);gl.uniform3f(uB,...box);gl.uniform1f(uP,p);gl.uniform2f(uL,lx,ly);gl.drawArrays(gl.TRIANGLES,0,3)};
  const idle=p=>[.75*Math.sin(p*6.2832-.4),.5*Math.sin(p*6.2832+1.2)];
  const fit=()=>{
    const w=hero.clientWidth,h=hero.clientHeight,k=Math.min(devicePixelRatio||1,2);
    let H=h,iw,x,y;
    if(w<=1000){H=Math.min(w*1.12,innerHeight*.56)+40;iw=Math.min(w*1.04,H*1.02);x=(w-iw)/2;y=-iw*.10}
    else{iw=Math.max(Math.min(h*1.14*.75,w*.60),h*1.04*.75);x=w-iw;y=-h*.03}
    cv.style.height=H+'px';cv.width=Math.round(w*k);cv.height=Math.round(H*k);
    box=[x*k,y*k,iw*k];if(!running)draw(.2,0,0);
  };
  let running=false,seen=true,mx=0,my=0,lx=0,ly=0,mix=0,last=0;
  const loop=t=>{
    if(!running)return;
    const p=(t/6000)%1,[ix,iy]=idle(p),f=Math.min((t-last)/1000,.1);last=t;
    mix+=((performance.now()-moved<4000?1:0)-mix)*f*2;
    const tx=ix*(1-mix)+mx*mix,ty=iy*(1-mix)+my*mix;
    lx+=(tx-lx)*Math.min(f*5,1);ly+=(ty-ly)*Math.min(f*5,1);
    draw(p,lx,ly);requestAnimationFrame(loop);
  };
  let moved=-9e9;
  addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;moved=performance.now();
    const r=cv.getBoundingClientRect(),cx=r.left+(box[0]+box[2]*.43)*r.width/cv.width,cy=r.top+(box[1]+box[2]*.39)*r.height/cv.height;
    mx=Math.max(-1.6,Math.min(1.6,(e.clientX-cx)/(innerWidth*.35)));my=Math.max(-1.3,Math.min(1.3,(e.clientY-cy)/(innerHeight*.45)));
  },{passive:true});
  const gate=()=>{const go=seen&&!document.hidden&&!calm.matches;if(go&&!running){running=true;last=performance.now();requestAnimationFrame(loop)}else if(!go)running=false;if(calm.matches)draw(.2,0,0)};
  const io=new IntersectionObserver(e=>{seen=e[0].isIntersecting;gate()});io.observe(hero);
  document.addEventListener('visibilitychange',gate);calm.addEventListener('change',gate);
  cv.addEventListener('webglcontextlost',()=>{running=false;hero.classList.remove('on')});
  const ro=new ResizeObserver(fit);ro.observe(hero);
  fit();hero.classList.add('on');gate();
  window.oriex={stop(){running=false;seen=false},shot(p,w,h,b,l){cv.width=w;cv.height=h;box=b;draw(p,...(l||idle(p)));return cv.toDataURL('image/jpeg',.95)}};
}).catch(()=>{});
}
