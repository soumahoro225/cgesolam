import {WebGLRenderer,Scene,PerspectiveCamera,PlaneGeometry,BufferGeometry,BufferAttribute,Mesh,InstancedMesh,Points,ShaderMaterial,CanvasTexture,Vector2,Color,Vector3,Matrix4,Quaternion,Euler,IcosahedronGeometry,InstancedBufferAttribute,DoubleSide,LinearMipmapLinearFilter} from 'three';
import {LX,LZ,haut,relief,route,lots,batis,arbres,alea,bruit,lisse,borne,mel} from './relief.js';
const COM=`uniform float uS1,uS2,uBat;uniform vec3 uFond;uniform float uPlan;
const vec3 SUN=normalize(vec3(-.55,.75,.38));
float bord(vec2 p){vec2 q=abs(p)/vec2(${(LX/2).toFixed(1)},${(LZ/2).toFixed(1)});return 1.-smoothstep(.76,.99,max(q.x,q.y));}
vec3 lisere(vec3 c,float x){float a=exp(-abs(x-uS1)*1.1),b=exp(-abs(x-uS2)*1.1);return mix(c,vec3(1.,.56,.3),min(1.,a+b)*.9);}`;
function texture(px){const W=px,H=Math.round(px*LZ/LX),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),X=x=>(x/LX+.5)*W,Y=z=>(z/LZ+.5)*H,u=W/LX;
  g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';g.lineJoin='round';
  g.strokeStyle='#0f0';g.lineWidth=4.6*u;g.beginPath();for(let x=-LX/2;x<=LX/2;x+=1)g.lineTo(X(x),Y(route(x)));g.stroke();
  // limites en rouge, bornes en bleu
  g.globalCompositeOperation='lighten';g.strokeStyle='#f00';g.lineWidth=.42*u;
  for(const l of lots){g.beginPath();const n=8;for(let i=0;i<=n;i++){const x=l.x+(l.x1-l.x)*i/n;g.lineTo(X(x),Y(route(x)+l.v0))}for(let i=n;i>=0;i--){const x=l.x+(l.x1-l.x)*i/n;g.lineTo(X(x),Y(route(x)+l.v1))}g.closePath();g.stroke()}
  g.fillStyle='#00f';for(const l of lots)for(const p of l.a){g.beginPath();g.arc(X(p[0]),Y(p[1]),.62*u,0,7);g.fill()}
  const t=new CanvasTexture(c);t.flipY=false;t.anisotropy=8;t.minFilter=LinearMipmapLinearFilter;return t}
const naturel=(x,z,y)=>{const n=bruit(x*.14,z*.14),m=bruit(x*.5+4,z*.5);if(y<=.001)return[.09+.04*m,.33+.05*n,.33+.05*n];
  let c=[mel(.21,.45,n),mel(.36,.47,n),mel(.14,.2,n)];const p=lisse(11,17,y+m*4);c=c.map((v,i)=>mel(v,[.5,.42,.29][i],p*.8));const s=1-lisse(.1,1,y);c=c.map((v,i)=>mel(v,[.72,.63,.44][i],s));
  if(Math.abs(z-route(x))<2.3)c=[.5,.49,.47];return c.map(v=>v*(.86+.28*m))};
export function terrain(el,{leger=false,centre=false}={}){
  const r=new WebGLRenderer({canvas:el,antialias:!leger,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio||1,leger?1.5:1.75));
  const sc=new Scene(),cam=new PerspectiveCamera(34,1,1,400),fond=new Vector3(6/255,38/255,74/255);r.setClearColor(new Color(6/255,38/255,74/255),1);r.outputColorSpace='srgb-linear';
  const U={uS1:{value:-90},uS2:{value:-90},uBat:{value:0},uCo:{value:0},uLim:{value:0},uPlan:{value:0},uFond:{value:fond},uT:{value:texture(leger?1024:2048)},uTai:{value:1},uTps:{value:0}};
  // surface
  const nx=leger?150:260,nz=leger?104:180,g=new PlaneGeometry(LX,LZ,nx,nz);g.rotateX(-Math.PI/2);const P=g.attributes.position,C=new Float32Array(P.count*3),B=new Float32Array(P.count);
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),y=haut(x,z);P.setY(i,y);B[i]=relief(x,z);C.set(naturel(x,z,y),i*3)}
  g.computeVertexNormals();g.setAttribute('col',new BufferAttribute(C,3));g.setAttribute('br',new BufferAttribute(B,1));
  const sol=new Mesh(g,new ShaderMaterial({uniforms:U,side:DoubleSide,vertexShader:`attribute vec3 col;attribute float br;varying float vB;varying vec3 vC,vN,vP;void main(){vC=col;vB=br;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:COM+`uniform float uCo,uLim,uTps;uniform sampler2D uT;varying float vB;varying vec3 vC,vN,vP;
  float trait(float v,float w){float f=fwidth(v);float d=abs(fract(v-.5)-.5);return (1.-smoothstep(f*(w-.6),f*(w+.6),d))*(1.-smoothstep(.25,.6,f));}
  void main(){float x=vP.x;bool nat=x>uS1,mnt=x<uS2;if(!nat&&!mnt)discard;vec3 N=normalize(vN);float l=max(dot(N,SUN),0.);bool eau=vB<.02;vec3 c;
   vec4 t=texture2D(uT,vP.xz/vec2(${LX}.,${LZ}.)+.5);
   if(nat){c=(eau?vec3(.1,.35,.36):mix(vec3(.62,.55,.38),vC,smoothstep(0.,.9,vB)))*(.42+.85*l);if(eau){float o=sin(vP.x*1.7+uTps+sin(vP.z*.9))*sin(vP.z*2.3-uTps*.7);c=mix(vec3(.16,.44,.42),vec3(.07,.3,.34),smoothstep(0.,-3.,vB))*(1.+.07*o);}}
   else{float k=.3+.8*l;vec3 bas=mix(vec3(.05,.27,.5),vec3(.34,.62,.8),clamp(vP.y/19.,0.,1.));c=eau?vec3(.03,.2,.37):bas*k;c=mix(c,eau?vec3(.05,.24,.42):vec3(.055,.24,.44)+.012*vP.y,uPlan*.9);
     float w=max(max(trait(vP.x/2.4,.7),trait(vP.z/2.4,.7)),trait((vP.x+vP.z)/2.4,.7));if(!eau)c=mix(c,vec3(.74,.89,.95),w*.34*(1.-.85*uCo));
     if(!eau){float hv=vP.y,vis=step(hv,uCo*21.);float f=trait(hv/1.,.75),m=trait(hv/5.,1.35);c=mix(c,vec3(1.,.88,.69),max(f*.5,m*.95)*vis);
       if(hv<uCo*21.&&uCo<.99)c=mix(c,vec3(1.,.88,.69),exp(-abs(hv-uCo*21.)*2.5)*.5);
       c=mix(c,vec3(.8,.88,.93),t.g*.4*uCo);
       float rv=smoothstep(0.,.12,uLim*1.15-(x/${LX}.+.5));c=mix(c,vec3(.98,.5,.25),smoothstep(.25,.6,t.r)*rv);c=mix(c,vec3(1.),smoothstep(.35,.65,t.b)*rv);}
     else c=mix(c,vec3(.74,.89,.95),trait(vP.z/1.6,.6)*.13*uCo);c=mix(c,vec3(.74,.89,.95),(1.-smoothstep(1.,2.2,abs(vB-.02)/fwidth(vB)))*.8);}
   c=lisere(c,x);gl_FragColor=vec4(mix(uFond,c,bord(vP.xz)),1.);}`}));sc.add(sol);
  // arbres
  const A=arbres(leger?260:620),ga=new IcosahedronGeometry(1,leger?0:1),va=ga.attributes.position;for(let i=0;i<va.count;i++){const k=.86+.28*alea(Math.round(va.getX(i)*50),Math.round(va.getY(i)*50+va.getZ(i)*37));va.setXYZ(i,va.getX(i)*k,va.getY(i)*k*1.12,va.getZ(i)*k)}
  const ka=new Float32Array(A.length);A.forEach((a,i)=>ka[i]=a.k);ga.setAttribute('k',new InstancedBufferAttribute(ka,1));
  const FA=`varying vec3 vC,vP;varying float vX;void main(){if(vX<uS1)discard;vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));float l=max(dot(N,SUN),0.);vec3 c=vC*(.45+.8*l);c=lisere(c,vP.x);gl_FragColor=vec4(mix(uFond,c,bord(vP.xz)),1.);}`;
  const ar=new InstancedMesh(ga,new ShaderMaterial({uniforms:U,vertexShader:`attribute float k;varying vec3 vC,vP;varying float vX;void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vX=p.x;vC=mix(vec3(.09,.25,.09),vec3(.24,.42,.13),k)*(.75+.35*position.y);gl_Position=projectionMatrix*modelViewMatrix*p;}`,fragmentShader:COM+FA}),A.length);
  const M=new Matrix4(),Q=new Quaternion();A.forEach((a,i)=>ar.setMatrixAt(i,M.compose(new Vector3(a.x,a.y+a.s*.8,a.z),Q.setFromEuler(new Euler(0,a.k*6,0)),new Vector3(a.s,a.s,a.s))));ar.frustumCulled=false;sc.add(ar);
  // batiments : murs et toit a deux pentes
  const gb=new BufferGeometry(),q=[],nb=[];const tri=(...v)=>v.forEach(p=>q.push(...p)),quad=(a,b,c,d)=>tri(a,b,c,a,c,d);
  const e=.5,s0=-.6,t1=1,f1=1.42,o=.56;quad([-e,s0,e],[e,s0,e],[e,t1,e],[-e,t1,e]);quad([e,s0,-e],[-e,s0,-e],[-e,t1,-e],[e,t1,-e]);quad([e,s0,e],[e,s0,-e],[e,t1,-e],[e,t1,e]);quad([-e,s0,-e],[-e,s0,e],[-e,t1,e],[-e,t1,-e]);tri([e,t1,e],[e,t1,-e],[e,f1,0]);tri([-e,t1,-e],[-e,t1,e],[-e,f1,0]);
  const mur=q.length/3;quad([-o,.95,o],[o,.95,o],[o,f1,0],[-o,f1,0]);quad([o,.95,-o],[-o,.95,-o],[-o,f1,0],[o,f1,0]);
  gb.setAttribute('position',new BufferAttribute(new Float32Array(q),3));gb.setAttribute('toit',new BufferAttribute(new Float32Array(q.length/3).map((_,i)=>i>=mur?1:0),1));
  gb.setAttribute('k',new InstancedBufferAttribute(new Float32Array(batis.map((b,i)=>alea(i,2.2))),1));
  const ba=new InstancedMesh(gb,new ShaderMaterial({uniforms:U,side:DoubleSide,vertexShader:`attribute float toit,k;uniform float uS1,uBat;varying vec3 vP;varying float vT,vK,vX,vH;void main(){vec4 ce=instanceMatrix*vec4(0.,0.,0.,1.);float n=step(uS1,ce.x);float m=clamp(uBat*1.6-k*.6,0.,1.);m=m*m*(3.-2.*m);vec3 q=position;q.y=mix(q.y*m,q.y,n);vec4 p=instanceMatrix*vec4(q,1.);vP=p.xyz;vT=toit;vK=k;vX=ce.x;vH=mix(m,1.,n);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
   fragmentShader:COM+`varying vec3 vP;varying float vT,vK,vX,vH;void main(){if(vH<.02)discard;bool nat=vX>uS1;vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));float l=max(dot(N,SUN),0.);vec3 c;if(nat){c=mix(vec3(.86,.83,.76),vK<.55?vec3(.62,.28,.17):vec3(.55,.58,.6),vT)*(.5+.62*l);if(vP.x<uS1)discard;c=lisere(c,vP.x);}else c=mix(vec3(.62,.8,.9),vec3(.97,.99,1.),vT)*(.5+.55*l);gl_FragColor=vec4(mix(uFond,c,bord(vP.xz)),1.);}`}),batis.length);
  batis.forEach((b,i)=>ba.setMatrixAt(i,M.compose(new Vector3(b.x,haut(b.x,b.z),b.z),Q.setFromEuler(new Euler(0,b.r,0)),new Vector3(b.w,b.h,b.d))));ba.frustumCulled=false;sc.add(ba);
  // nuage de points : sol, vegetation, bati
  const N=leger?26000:90000,pp=[],pc=[];for(let i=0;i<N;i++){const x=(alea(i,.37)-.5)*LX,z=(alea(i,4.91)-.5)*LZ,y=haut(x,z);if(y<.001&&alea(i,8.8)>.12)continue;const c=naturel(x,z,y);pp.push(x,y,z);const k=.75+.8*Math.min(1,y/16);pc.push(c[0]*k+.1,c[1]*k+.14,c[2]*k+.16)}
  const ne=leger?9:22;A.forEach((a,j)=>{for(let i=0;i<ne;i++){const t=alea(j,i+.5)*6.283,u=alea(j,i+40.5)*1.7-.7,w=Math.sqrt(Math.max(0,1-Math.min(1,u*u)));pp.push(a.x+Math.cos(t)*w*a.s,a.y+a.s*(.8+u*1.1),a.z+Math.sin(t)*w*a.s);const k=.6+.5*(u+.7);pc.push(.3*k+.05,.68*k,.26*k+.05)}});
  const nm=leger?50:170;batis.forEach((b,j)=>{const y=haut(b.x,b.z),co=Math.cos(b.r),si=Math.sin(b.r);for(let i=0;i<nm;i++){let u=alea(j+90,i)-.5,v=alea(j+90,i+500)-.5,h;if(i%3){h=b.h*(1.42-.84*Math.abs(v)*1)}else{if(i%2)u=Math.sign(u)*.5;else v=Math.sign(v)*.5;h=alea(j,i+900)*b.h}const X=u*b.w,Z=v*b.d;pp.push(b.x+X*co+Z*si,y+h,b.z-X*si+Z*co);i%3?pc.push(.98,.62,.42):pc.push(.93,.93,.9)}});
  const gp=new BufferGeometry();gp.setAttribute('position',new BufferAttribute(new Float32Array(pp),3));gp.setAttribute('col',new BufferAttribute(new Float32Array(pc),3));
  const pt=new Points(gp,new ShaderMaterial({uniforms:U,vertexShader:COM+`uniform float uTai;attribute vec3 col;varying vec3 vC;void main(){vec3 p=position;float t=clamp((uS1-p.x)/16.,0.,1.),i=1.-t;p.y+=i*i*7.;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uTai/-m.z,1.2,7.);vC=mix(uFond,mix(vec3(1.,.6,.35),col,smoothstep(0.,.7,t)),bord(p.xz));if(p.x>uS1||p.x<uS2)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:`varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(vC,1.);}`}));pt.frustumCulled=false;sc.add(pt);
  // cameras par etape : angle, hauteur (degres), distance, cible
  const K=[[-14,33,150,0,1,2],[-32,28,138,-2,2,0],[24,27,138,2,2,0],[10,38,142,0,1,3],[0,89.6,178,0,0,0]];
  let et=false;const v=new Vector2();
  function taille(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.getSize(v);if(v.x!==w||v.y!==h)r.setSize(w,h,false);cam.aspect=w/h;et=w<821;
    if(centre)cam.clearViewOffset();else if(et){cam.setViewOffset(w,h,0,-h*.12,w,h)}else cam.setViewOffset(w,h,-w*.17,-h*.03,w,h);cam.updateProjectionMatrix();U.uTai.value=h*r.getPixelRatio()*(et?.62:.62)}
  function dessine(p,tps=0){taille();const a=(x,y)=>lisse(x,y,p),lx=LX/2+4;
    U.uS1.value=mel(-lx,lx,borne((p-.45)/.75));U.uS2.value=mel(-lx-2,lx+2,borne((p-1.5)/.75));if(p<=.45)U.uS1.value=-90;if(p<=1.5)U.uS2.value=-90;
    U.uCo.value=borne((p-2.45)/.4);U.uLim.value=borne((p-2.7)/.35);U.uBat.value=borne((p-2.75)/.4);U.uPlan.value=a(3.3,3.9);U.uTps.value=tps;
    const i=Math.min(3,Math.floor(p)),f=lisse(.12,.95,p-i),k=K[i].map((x,j)=>mel(x,K[i+1][j],f)),T=(k[0]+Math.sin(tps*.13)*3*(1-U.uPlan.value))*Math.PI/180,H=k[1]*Math.PI/180,D=k[2]*Math.max(1,(et?1.05:1.62)/cam.aspect*(et?1:.98));
    cam.position.set(k[3]+Math.sin(T)*Math.cos(H)*D,k[4]+Math.sin(H)*D,k[5]+Math.cos(T)*Math.cos(H)*D);cam.lookAt(k[3],k[4],k[5]);
    pt.visible=p>.45&&p<2.3;ar.visible=p<1.25;sol.visible=true;r.render(sc,cam)}
  return{dessine,infos:()=>r.info.render,rendu:r}
}
