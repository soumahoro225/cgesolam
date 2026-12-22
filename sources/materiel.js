import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshStandardMaterial,CylinderGeometry,BoxGeometry,SphereGeometry,LatheGeometry,TorusGeometry,CircleGeometry,ExtrudeGeometry,Shape,HemisphereLight,DirectionalLight,Vector2,Vector3,CanvasTexture,MeshBasicMaterial,Color,PMREMGenerator,SRGBColorSpace} from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
// Modèles génériques aux couleurs de SOLAM : ils ne reproduisent aucune marque.
const mat=(c,r=.45,m=0)=>new MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={blanc:mat(0xf2f5f7,.38),bleu:mat(0x0a4180,.4),nuit:mat(0x14253a,.5),orange:mat(0xfa8041,.45),alu:mat(0xb9c3cb,.32,.85),noir:mat(0x15191e,.6),bois:mat(0xe9a23b,.55),verre:new MeshStandardMaterial({color:0x123a66,roughness:.06,metalness:.9})};
const pose=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const cyl=(a,b,h,n=40)=>new CylinderGeometry(a,b,h,n);
const arrondi=(w,h,d,r)=>{const s=new Shape(),x=w/2-r,y=h/2-r;s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,1.5*Math.PI);s.absarc(x,-y,r,1.5*Math.PI,2*Math.PI);const b=Math.min(r*.4,d*.2),g=new ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b*.8,bevelThickness:b,bevelSegments:3,curveSegments:10});g.translate(0,0,-(d-2*b)/2);return g};
const tube=(a,b,r,m,r2=r)=>{const d=new Vector3().subVectors(b,a),o=new Mesh(cyl(r2,r,d.length(),20),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new Vector3(0,1,0),d.normalize());return o};
function trepied(y,ec=.98){const g=new Group();g.add(pose(cyl(.29,.31,.09),M.alu,0,y,0),pose(cyl(.2,.24,.1),M.noir,0,y-.09,0));
  for(let i=0;i<3;i++){const a=i*2.0944+.5,c=Math.cos(a),s=Math.sin(a),t=Math.tan(Math.PI/2-a),n=new Vector3(-s,0,c),h=new Vector3(c*.25,y-.04,s*.25),b=new Vector3(c*ec,0,s*ec),mi=h.clone().lerp(b,.54);
    for(const k of [-.085,.085])g.add(tube(h.clone().addScaledVector(n,k),mi.clone().addScaledVector(n,k*.62),.032,M.bois));
    const q=h.clone().lerp(b,.5);g.add(tube(q,h.clone().lerp(b,.57),.082,M.nuit));g.add(tube(q,b.clone().lerp(h,.03),.036,M.alu,.036));g.add(tube(b.clone().lerp(h,.07),b,.012,M.noir,.04));
    const v=pose(cyl(.035,.035,.07,16),M.orange);v.position.copy(h.clone().lerp(b,.53)).add(new Vector3(c*.09,.03,s*.09));v.rotation.set(0,-a,Math.PI/2);g.add(v)}
  return g}
function ecran(w,h,lignes){const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w);const g=c.getContext('2d');g.fillStyle='#dff1f8';g.fillRect(0,0,256,c.height);g.fillStyle='#0a4180';g.fillRect(0,0,256,30);g.strokeStyle='#0a4180';g.lineWidth=3;lignes(g,c.height);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return new MeshBasicMaterial({map:t})}
const lotissement=(g,h)=>{g.beginPath();g.moveTo(26,h-24);g.lineTo(60,58);g.lineTo(150,48);g.lineTo(226,80);g.lineTo(214,h-30);g.closePath();g.moveTo(150,48);g.lineTo(128,h-26);g.stroke();g.fillStyle='#fa8041';for(const[x,y]of[[26,h-24],[60,58],[150,48],[226,80],[214,h-30],[128,h-26]]){g.beginPath();g.arc(x,y,7,0,7);g.fill()}};
function station(){const g=new Group(),y=1.72;g.add(trepied(y));
  g.add(pose(cyl(.19,.21,.05),M.nuit,0,y+.08,0),pose(cyl(.2,.19,.06),M.nuit,0,y+.22,0));for(let i=0;i<3;i++){const a=i*2.0944;g.add(pose(cyl(.042,.042,.1,20),M.noir,Math.cos(a)*.145,y+.15,Math.sin(a)*.145))}
  const t=new Group();t.position.y=y+.25;g.add(t);t.add(pose(cyl(.19,.2,.07),M.bleu,0,.03,0),pose(arrondi(.62,.2,.34,.07),M.blanc,0,.16,0));
  for(const s of [-1,1]){t.add(pose(arrondi(.15,.62,.32,.06),M.blanc,s*.245,.5,0),pose(arrondi(.03,.44,.2,.014),M.bleu,s*.327,.5,0),pose(cyl(.075,.075,.05),M.nuit,s*.345,.56,0,0,0,Math.PI/2),pose(cyl(.045,.045,.03),M.orange,s*.378,.56,0,0,0,Math.PI/2))}
  // lunette
  const l=new Group();l.position.y=.56;l.rotation.x=-.1;t.add(l);l.add(pose(arrondi(.31,.29,.3,.07),M.nuit),pose(cyl(.115,.125,.22),M.nuit,0,0,.23,Math.PI/2),pose(new TorusGeometry(.112,.014,12,40),M.orange,0,0,.34),pose(cyl(.1,.1,.01),M.verre,0,0,.335,Math.PI/2),pose(cyl(.05,.07,.18),M.noir,0,0,-.22,Math.PI/2),pose(cyl(.06,.06,.05),M.noir,0,0,-.32,Math.PI/2),pose(cyl(.022,.022,.2,16),M.noir,0,.17,0,Math.PI/2));
  // poignee
  t.add(pose(arrondi(.6,.06,.09,.028),M.nuit,0,.94,0),pose(arrondi(.06,.16,.09,.02),M.nuit,-.26,.86,0),pose(arrondi(.06,.16,.09,.02),M.nuit,.26,.86,0));
  // clavier et ecran, cote operateur
  const c=new Group();c.position.set(0,.17,-.2);c.rotation.set(.22,Math.PI,0);t.add(c);c.add(pose(arrondi(.5,.24,.06,.03),M.nuit),pose(arrondi(.26,.17,.004,.006),ecran(.26,.17,lotissement),-.09,.005,.034));for(let i=0;i<9;i++)c.add(pose(arrondi(.034,.034,.012,.008),i==8?M.orange:M.blanc,.09+(i%3)*.052,.055-Math.floor(i/3)*.052,.034));
  g.userData={tete:t,h:2.9};return g}
function gnss(){const g=new Group(),y=1.72;g.add(trepied(y,.92));g.add(pose(cyl(.15,.17,.05),M.nuit,0,y+.07,0),pose(cyl(.05,.07,.12),M.noir,0,y+.15,0),pose(cyl(.034,.034,.44,24),M.blanc,0,y+.4,0));for(let i=0;i<2;i++)g.add(pose(cyl(.0355,.0355,.06,24),M.orange,0,y+.32+i*.16,0));
  const a=new Group();a.position.y=y+.66;g.add(a);const p=[[0,-.05],[.12,-.05],[.27,-.02],[.3,.03],[.3,.07]].map(q=>new Vector2(...q)),d=[[.305,.085],[.3,.13],[.265,.185],[.19,.225],[.1,.243],[0,.248]].map(q=>new Vector2(...q));
  a.add(pose(new LatheGeometry(p,64),M.nuit),pose(cyl(.307,.307,.022,64),M.orange,0,.077,0),pose(new LatheGeometry(d,64),M.blanc));M.blanc.side=2;M.nuit.side=2;for(let i=0;i<4;i++){const t=(i-1.5)*.13;a.add(pose(new SphereGeometry(.011,12,8),i==1?M.orange:new MeshBasicMaterial({color:0x7fe0a0}),Math.sin(t)*.297,.03,Math.cos(t)*.297))}
  // canne mobile avec carnet de terrain
  const c=new Group();c.position.set(1.12,0,.28);g.add(c);c.add(pose(cyl(.022,.022,1.95,20),M.alu,0,1.03,0),pose(cyl(.022,.004,.09,16),M.noir,0,.045,0));for(let i=0;i<3;i++)c.add(pose(cyl(.0232,.0232,.14,20),M.orange,0,.45+i*.42,0));
  const b=a.clone();b.position.set(0,2.03,0);b.scale.setScalar(.62);c.add(b);const k=new Group();k.position.set(0,1.32,.14);k.rotation.x=-.5;c.add(k);k.add(pose(arrondi(.2,.34,.045,.03),M.nuit),pose(arrondi(.165,.25,.004,.006),ecran(.165,.25,lotissement),0,.02,.026),pose(arrondi(.05,.016,.008,.006),M.orange,0,-.135,.024));c.add(tube(new Vector3(0,1.3,0),new Vector3(0,1.32,.12),.016,M.noir));
  const e=new Group();e.position.x=-.42;e.add(...[...g.children]);g.add(e);g.userData={h:2.7};return g}
export function materiel(el){
  const r=new WebGLRenderer({canvas:el,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio||1,2));const sc=new Scene(),cam=new PerspectiveCamera(26,1,.1,50);
  const pm=new PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.55;pm.dispose();
  const so=new DirectionalLight(0xffffff,2.1);so.position.set(3,5,4);sc.add(so,new HemisphereLight(0xdff1f8,0x35506e,.7));
  const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d'),gr=x.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,'rgba(5,25,50,.42)');gr.addColorStop(1,'rgba(5,25,50,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
  const om=pose(new CircleGeometry(1.7,48),new MeshBasicMaterial({map:new CanvasTexture(cv),transparent:true,depthWrite:false}),0,.004,0,-Math.PI/2);sc.add(om);
  const O={station:station(),gnss:gnss()};let act='station';for(const k in O){sc.add(O[k]);O[k].visible=k==act}const v=new Vector2();
  return{choisir(k){act=k;for(const j in O)O[j].visible=j==k},
    dessine(l,t){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.getSize(v);if(v.x!==w||v.y!==h){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
      const m=O[act];m.rotation.y=l;const c=m.userData.h/2,d=(act=='gnss'?7.7:8)*Math.max(1,.86/cam.aspect);cam.position.set(0,c+Math.sin(t)*d,Math.cos(t)*d);cam.lookAt(0,c,0);r.render(sc,cam)}}
}
