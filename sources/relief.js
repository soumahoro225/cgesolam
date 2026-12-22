// Terrain fictif : relief, route, lots et bâtiments. Aucune donnée réelle.
export const LX=150,LZ=104;
const fr=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const h2=(x,y)=>fr(Math.sin(x*127.1+y*311.7)*43758.5453);
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=fr(x),v=fr(y),a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(h2(i,j),h2(i+1,j),a),mix(h2(i,j+1),h2(i+1,j+1),a),b)};
export const bruit=(x,y)=>vn(x,y)*.55+vn(x*2.1+7,y*2.1)*.28+vn(x*4.3,y*4.3+3)*.17;
export const route=x=>6+7*Math.sin(x*.036+.6)+2.2*Math.sin(x*.09);
const g=(x,z,a,b,s)=>Math.exp(-((x-a)**2+(z-b)**2)/(2*s*s));
const brut=(x,z)=>3.2+15*g(x,z,-32,-34,17)+11*g(x,z,14,-44,15)+6*g(x,z,52,-26,14)+3*g(x,z,-52,18,14)-12*g(x,z,44,50,19)-7*g(x,z,12,58,15)-4*g(x,z,72,34,14);
export function relief(x,z){
  let h=brut(x,z);const zr=route(x),d=Math.abs(z-zr),rl=brut(x,zr);
  h+=(bruit(x*.075+20,z*.075+9)-.5)*7*ss(6,26,d);
  h=mix(rl,h,ss(3,24,d));
  return h;
}
export const haut=(x,z)=>Math.max(relief(x,z),0);
// Lots : bandes le long de la route
export const lots=[];
{let r=1;const al=()=>(r=(r*16807)%2147483647)/2147483647;
 for(const [v0,v1,l0,l1] of [[3.4,14,8,12],[14,25,9,14],[25,43,16,26],[-3.4,-14,8,12],[-14,-25,9,14],[-25,-46,17,28]]){
  let x=-LX/2+4+al()*4;while(x<LX/2-10){const l=l0+al()*(l1-l0),x1=Math.min(x+l,LX/2-4);
   const p=(x,v)=>[x,route(x)+v],a=[p(x,v0),p(x1,v0),p(x1,v1),p(x,v1)];
   const cx=(x+x1)/2,cz=route(cx)+(v0+v1)/2,sec=[...a,[cx,cz]].every(q=>haut(q[0],q[1])>.35&&Math.abs(q[1])<LZ/2-2);
   if(sec)lots.push({a,x,x1,v0,v1,cx,cz,bati:Math.abs(v1)<26&&al()<.72,k:al(),k2:al()});x=x1}}}
export const batis=lots.filter(l=>l.bati).map(l=>{const w=Math.min(l.x1-l.x,11),dv=Math.abs(l.v1-l.v0);
  return{x:l.cx+(l.k-.5)*1.4,z:l.cz+(l.k2-.5)*2,w:w*.38+l.k*1.6,d:dv*.32+l.k2*1.6,h:1.9+l.k*2.4,r:-Math.atan((route(l.cx+1)-route(l.cx-1))/2)}});
export const arbres=n=>{const o=[];let i=0;while(o.length<n&&i<n*40){i++;const x=(h2(i,1.3)-.5)*(LX-6),z=(h2(i,7.7)-.5)*(LZ-6),y=haut(x,z),d=Math.abs(z-route(x));
  if(y<.5||d<4.5)continue;const f=bruit(x*.06+3,z*.06);if(h2(i,3.1)>ss(.42,.66,f)*(d<26?.5:1)+.05)continue;
  if(batis.some(b=>Math.hypot(b.x-x,b.z-z)<4.4))continue;o.push({x,z,y,s:.8+h2(i,5.5)*1.2,k:h2(i,9.1)})}return o};
export const alea=h2,lisse=ss,borne=cl,mel=mix;
