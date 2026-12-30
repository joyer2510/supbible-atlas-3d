// 지형 3D 공통 겉모습: 땅빛, 빛과 그늘, 안개와 하늘, 물빛.
// 값을 바꾸는 곳은 이 파일 하나다. 각 지형 쪽은 땅 종류와 높이 범위만 골라 부른다.
// 높이 자료와 땅 모양은 읽기만 하고 바꾸지 않는다. 기준: ../지형_겉모습_기준.md
window.TerrainLook=(()=>{
'use strict';
// ── 1. 공통 값 ─────────────────────────────
const AIR={haze:'#d5dcd9',sky:'#7fa9c4',storm:'#3a4a56'};
const WATER={shore:'#5fa9a6',deep:'#1f6484',river:'#1c74b4',bank:'#e6f3f2'};
// 해가 드는 쪽. high 는 동서 양쪽에서 다 보는 곳(높은 해). 서쪽 비탈을 보는 곳은 west, 동쪽을 바라보는 사해 절벽은 east(아침 해).
const SUN={west:{from:[-.66,-.46],height:38},east:{from:[.62,-.48],height:36},high:{from:[-.42,-.46],height:56}};
const SUNLIGHT=[1.25,1.15,.97],SKYLIGHT=[.44,.51,.61];
// 땅 종류. low·mid·high = 낮은 땅에서 높은 땅으로, rock = 가파른 비탈, scrub = 덤불, floor = 평평한 저지.
// cover = 덤불이 덮는 정도(0~1). 위성사진의 대체적인 색조를 보고 고른 표현용 색이며 실제 식생 자료가 아니다.
const LANDS={
 // 평야 두 안: plain 봄 들판, plainGold 밀 익는 들판. fields = 밭의 결(세 빛깔), 실제 밭 자료가 아니다.
 plain:    {low:'#bda87f',mid:'#cdb994',high:'#ebe0c6',rock:'#c2b295',scrub:'#6c8a4a',floor:'#a0b070',cover:.74,fields:['#8ba65c','#aab575','#bfa97a']},
 plainGold:{low:'#d0b68a',mid:'#dcc7a0',high:'#f0e4c9',rock:'#cbb592',scrub:'#93995c',floor:'#d3bd80',cover:.50,fields:['#dcc68a','#b9b478','#c6a37a']},
 hills: {low:'#bfa77e',mid:'#cfba94',high:'#e0d0ae',rock:'#8f7055',scrub:'#7c8d56',floor:'#a8b274',cover:.58},
 shephelah:{low:'#bda278',mid:'#ccb68e',high:'#e6d9ba',rock:'#bda98a',scrub:'#6f8a4c',floor:'#a0b070',cover:.72},
 basalt:   {low:'#a39a68',mid:'#a08a64',high:'#b39873',rock:'#8a7460',scrub:'#6f8a4c',floor:'#a0b070',cover:.70},
 coast:    {low:'#d9c192',mid:'#c8a878',high:'#d6bb90',rock:'#bd9b70',scrub:'#7c8f4c',floor:'#a8b26e',cover:.72},
 desert:   {low:'#d3bb90',mid:'#c9a477',high:'#dfcaa0',rock:'#b98a63',scrub:'#a3935f',floor:'#d9c08f',cover:.06},
 loess:    {low:'#dcc496',mid:'#d9bd8c',high:'#e6d3aa',rock:'#bfa07a',scrub:'#9a9a62',floor:'#d2bb84',cover:.36}
};
// ── 2. 높이에서 빛과 그늘을 미리 셈하기 ─────────
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
function blurred(h,cols,rows,r){
 const sum=new Float64Array((cols+1)*(rows+1)),out=new Float32Array(h.length);
 for(let j=0;j<rows;j++){let line=0;for(let i=0;i<cols;i++){line+=h[j*cols+i];sum[(j+1)*(cols+1)+i+1]=sum[j*(cols+1)+i+1]+line}}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=Math.max(0,i-r),b=Math.min(cols,i+r+1),c=Math.max(0,j-r),d=Math.min(rows,j+r+1);
  out[j*cols+i]=(sum[d*(cols+1)+b]-sum[c*(cols+1)+b]-sum[d*(cols+1)+a]+sum[c*(cols+1)+a])/((b-a)*(d-c));
 }
 return out;
}
// light = [햇빛, 하늘빛, 우묵함(물은 물가에서 멀어진 정도), 경사(도)]
function bake({h,cols,rows,dx,dz,sun,relief,sea,soft,smooth}){
 const light=new Float32Array(h.length*4),{from,height}=SUN[sun];
 const flat=Math.hypot(...from),el=height*Math.PI/180,tan=Math.tan(el);
 const ux=from[0]/flat,uz=from[1]/flat,L=[ux*Math.cos(el),Math.sin(el),uz*Math.cos(el)];
 // soft: 잔주름을 눌러 산 덩어리가 먼저 읽히게 한다(명암만, 땅 모양은 그대로).
 const mild=soft?blurred(blurred(h,cols,rows,1),cols,rows,2):h,mass=soft?blurred(blurred(h,cols,rows,7),cols,rows,7):h,keep=1-.72*soft;
 const cell=(dx+dz)/2,wide=[2,6,18].map(r=>[r*cell,blurred(h,cols,rows,r)]);
 const isSea=k=>sea!==null&&h[k]<=sea;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*cols+i,l=i>0?1:0,r=i<cols-1?1:0,t=j>0?cols:0,b=j<rows-1?cols:0;
  const nx=dx*(l+r),nz=dz*((t>0)+(b>0)),lean=(m,s)=>{const x=(m[k+r]-m[k-l])/nx*s,z=(m[k+b]-m[k-t])/nz*s;return Math.max(0,(-x*L[0]+L[1]-z*L[2])/Math.hypot(x,z,1))};
  const ax=(h[k+r]-h[k-l])/nx,az=(h[k+b]-h[k-t])/nz;
  let facing=lean(h,relief);
  if(soft)facing=facing*keep*.6+lean(mild,relief)*(1-keep*.6)*.62+lean(mass,relief*2.6)*(1-keep*.6)*.38;
  if(soft)facing=Math.max(0,.64+(facing-.62)*(1+.55*soft));
  // 해 쪽으로 걸어가며 앞을 막는 높은 땅이 있는지 본다.
  let block=-1;
  for(let d=1.5;d<70;d*=1.14){
   const x=i+ux*d*cell/dx,z=j+uz*d*cell/dz;
   if(x<0||z<0||x>cols-1||z>rows-1)break;
   const a=x|0,c=z|0,u=x-a,v=z-c,p=c*cols+a,e=a<cols-1?1:0,s=c<rows-1?cols:0;
   const y=(h[p]*(1-u)+h[p+e]*u)*(1-v)+(h[p+s]*(1-u)+h[p+s+e]*u)*v;
   block=Math.max(block,((y-h[k])*relief-d*cell*tan)/(d*cell));
  }
  const lit=1-clamp((block+.10)/.16,0,1);
  let hollow=0;for(const [m,w] of wide)hollow+=clamp((w[k]-h[k])*relief/m*3,-1,1)/3;
  light.set([facing*(.12+.88*lit+soft*.45*(1-lit)),clamp(.86-(.62-.34*soft)*hollow,.34,1.14),hollow,Math.atan(Math.hypot(ax,az))*180/Math.PI],k*4);
 }
 if(smooth)for(const n of [0,1]){ // 가까이 볼 때 격자 톱니가 드러나지 않게 햇빛과 하늘빛만 고른다.
  let part=Float32Array.from(h,(_,k)=>light[k*4+n]);
  for(let q=0;q<smooth;q++)part=blurred(part,cols,rows,1);
  part.forEach((v,k)=>{light[k*4+n]=v});
 }
 if(sea!==null){ // 물가에서 멀어질수록 짙은 물빛. 실제 수심이 아니다.
  const D=new Float32Array(h.length).map((_,k)=>isSea(k)?1e9:0);
  const pass=(j,i,dj,di)=>{const k=j*cols+i;let v=D[k];for(const [a,b,w] of [[0,di,dx],[dj,0,dz],[dj,di,Math.hypot(dx,dz)]]){const y=j+a,x=i+b;if(y>=0&&y<rows&&x>=0&&x<cols)v=Math.min(v,D[y*cols+x]+w)}D[k]=v};
  for(let j=0;j<rows;j++){for(let i=0;i<cols;i++)pass(j,i,-1,-1);for(let i=cols-1;i>=0;i--)pass(j,i,-1,1)}
  for(let j=rows-1;j>=0;j--){for(let i=cols-1;i>=0;i--)pass(j,i,1,1);for(let i=0;i<cols;i++)pass(j,i,1,-1)}
  for(let k=0;k<h.length;k++)if(isSea(k)){light[k*4+2]=clamp(D[k]/650,0,1);light[k*4+3]=0}
 }
 return light;
}
// ── 3. 셰이더 조각 ────────────────────────────
const vertexHead=`
 attribute vec4 tlLight;
 uniform float tlBase;
 uniform vec2 tlShift;
 varying vec4 tlL;
 varying vec3 tlP;
 varying float tlDepth;`;
const vertexBody=`
  tlL=tlLight;tlP=vec3(position.x+tlShift.x,position.y+tlBase,position.z+tlShift.y);
  tlDepth=-(modelViewMatrix*vec4(position,1.)).z;`;
const fragmentHead=`
 varying vec4 tlL;
 varying vec3 tlP;
 varying float tlDepth;
 uniform vec3 tlLow,tlMid,tlHigh,tlRock,tlScrub,tlFloor,tlShore,tlDeep,tlHaze,tlSun,tlSky;
 uniform vec4 tlRange; // 낮은 높이, 높은 높이, 등고선 간격, 덤불
 uniform vec4 tlFlat;  // 저지 경사, 저지 높이, 물 높이, 물 있음
 uniform vec4 tlView;  // 초점 거리, 화면 폭, 안개, 알갱이 크기(m)
 uniform vec4 tlCalm;  // 땅결을 따르는 정도, 밭의 결, 가장자리 폭, 밭 크기(m)
 uniform vec3 tlField[3];
 uniform vec2 tlHalf;
 float tlHash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
 float tlNoise(vec2 p){vec2 c=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(tlHash(c),tlHash(c+vec2(1.,0.)),f.x),mix(tlHash(c+vec2(0.,1.)),tlHash(c+1.),f.x),f.y);}
 // 화면 한 점보다 잔 무늬는 저절로 사라지게 해 멀리서 지글거리지 않는다.
 float tlGrain(vec2 p,float size,float px){
  float v=0.,a=.5;
  for(int k=0;k<5;k++){v+=a*(tlNoise(p/size)-.5)*(1.-smoothstep(.25,.7,px/size));p=mat2(.8,-.6,.6,.8)*p;size*=.46;a*=.62;}
  return v;}
 vec3 tlLinear(vec3 c){return pow(c,vec3(2.2));}
 // 밭의 결: 크기와 방향이 제각각인 조각. 경계는 흐리고, 멀어져 한 칸이 화면 몇 점보다 작아지면 사라진다.
 vec4 tlFields(vec2 p,float px){
  float s=tlCalm.w;
  p+=s*.7*(vec2(tlNoise(p/(s*1.9)),tlNoise(p/(s*1.7)+9.))-.5)+s*4.*vec2(tlNoise(p/(s*13.)),tlNoise(p/(s*11.)+5.));
  p/=s;vec2 cell=floor(p),f=p-cell;
  vec3 sum=vec3(0.);float all=0.,w=px/s;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 o=vec2(float(x),float(y)),id=cell+o;
   float a=tlHash(id+11.),turn=tlHash(id+71.)*3.14;
   vec2 d=o+.5+.8*(vec2(tlHash(id+23.),tlHash(id+37.))-.5)-f;
   d=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*d*vec2(.78,1.22);
   vec3 c=mix(tlLinear(tlField[0]),tlLinear(tlField[1]),smoothstep(.15,.7,a));
   c=mix(c,tlLinear(tlField[2]),smoothstep(.70,.86,a))*(.92+.16*tlHash(id+47.));
   float k=exp(-dot(d,d)*13.);sum+=c*k;all+=k;
  }
  return vec4(sum/max(all,1e-5),1.-smoothstep(.22,.6,w));}
 vec3 atlasGround(){
  float h=tlP.y,slope=tlL.w,px=max(length(fwidth(tlP.xz))*.7,.01);
  vec3 c;
  float grain=tlGrain(tlP.xz,tlView.w,px);
  if(tlFlat.w>.5&&h<=tlFlat.z){
   c=mix(tlLinear(tlShore),tlLinear(tlDeep),smoothstep(0.,1.,tlL.z+grain*.12))*(.92+.10*grain);
  }else{
   float t=clamp((h-tlRange.x)/(tlRange.y-tlRange.x)+grain*.22,0.,1.);
   c=mix(tlLinear(tlLow),tlLinear(tlMid),smoothstep(0.,.5,t));
   c=mix(c,tlLinear(tlHigh),smoothstep(.45,1.,t));
   // 덤불은 우묵하고 그늘진 비탈에 더 모인다.
   float damp=grain*1.35+tlL.z*.55+(.62-tlL.x)*.35;
   float green=smoothstep(-.16,.50,damp+tlRange.w-.42)*min(1.,tlRange.w*1.45);
   if(tlCalm.x>0.){ // 얼룩 대신 경사와 골짜기를 따라 천천히 바뀐다.
    float fold=smoothstep(-.35,.55,tlL.z+(.60-tlL.x)*.5+grain*.55);
    green=mix(green,(.06+.94*fold)*max(smoothstep(1.5,8.,slope),smoothstep(.15,.5,tlL.z))*tlRange.w*1.25+.07,tlCalm.x);
   }
   c=mix(c,tlLinear(tlScrub),clamp(green,0.,1.));
   float low=(1.-smoothstep(tlFlat.x*.8,tlFlat.x*1.15,slope))*(1.-smoothstep(tlFlat.y-3.,tlFlat.y,h));
   vec3 field=tlLinear(tlFloor)*(1.+grain*.5);
   if(tlCalm.y>0.&&(slope<4.5||low>0.)){
    vec4 plots=tlFields(tlP.xz,px);
    field=mix(field,plots.rgb*(1.+grain*.4),tlCalm.y*plots.a);
    c=mix(c,plots.rgb,tlCalm.y*plots.a*.38*(1.-smoothstep(2.,4.5,slope)));
   }
   c=mix(c,field,low*mix(.80,.94,tlCalm.x));
   c=mix(c,tlLinear(tlRock)*(1.+grain*.7),smoothstep(24.,36.,slope)*.8);
   c*=1.+grain*mix(.42,.24,tlCalm.x);
   c*=tlSun*tlL.x+tlSky*tlL.y;
   float w=max(fwidth(h),.01),gap=tlRange.z,line=abs(mod(h+gap*.5,gap)-gap*.5);
   c*=1.-.20*(1.-smoothstep(0.,w*1.1,line))*(1.-smoothstep(gap*.16,gap*.42,w));
  }
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float far=clamp((tlDepth-tlView.x)/tlView.y,0.,1.);
  vec2 side=tlHalf-abs(tlP.xz);
  float reach=min(tlHalf.x,tlHalf.y)*tlCalm.z;
  float edge=1.-smoothstep(0.,reach,min(side.x,side.y)+(tlCalm.x>0.?(tlNoise(tlP.xz/(reach*.9))-.5)*reach*.8*smoothstep(0.,reach*.5,min(side.x,side.y)):0.));
  return mix(c,tlHaze,max(far*far*tlView.z,edge*(1.-tlView.z*1.2)));
 }`;
const riverFragment=`
 uniform bool muddy;
 varying float across;
 void main(){
  float bank=smoothstep(.55,.9,abs(across));
  gl_FragColor=vec4(muddy?mix(vec3(.61,.45,.18),vec3(.76,.64,.42),bank):mix(vec3(${rgb(WATER.river).map(v=>v.toFixed(3))}),vec3(${rgb(WATER.bank).map(v=>v.toFixed(3))}),bank),1.);
 }`;
// 비스듬할수록 하늘이 보인다.
const tiltOf=elev=>clamp(1.15-elev/.95,0,1);
function dress(host,L){
 host.classList.add('tl');
 const css=host.closest('main')||document.body;
 for(const [k,v] of Object.entries({haze:AIR.haze,sky:rgb(AIR.sky).map(v=>Math.round(v*255)).join(' '),rock:L.rock,floor:L.floor,water:WATER.deep,river:WATER.river}))css.style.setProperty('--tl-'+k,v);
}
// ── 4. 쪽에서 부르는 것 ─────────────────────────
// land 땅 종류, range [낮은, 높은] m, interval 등고선 m, base 도형의 0이 뜻하는 높이, relief 명암을 셈할 때의 높이 배수,
// sun west|east, floor {slope,below} 평평한 저지, sea 물 높이(m), grain 무늬 크기(m)
function create(T,host,grid,{land,range,interval,base=0,relief=2,sun='west',floor=null,sea=null,grain,soft=0,smooth=0,edge=.035,fieldSize=430,shift=[0,0]}){
 const L=LANDS[land];if(!L)throw new Error('땅 종류 없음: '+land);
 const v3=hex=>({value:new T.Vector3(...rgb(hex))}),{cols,rows,dx,dz}=grid;
 const uniforms={
  tlBase:{value:base},tlShift:{value:new T.Vector2(...shift)},tlLow:v3(L.low),tlMid:v3(L.mid),tlHigh:v3(L.high),tlRock:v3(L.rock),tlScrub:v3(L.scrub),tlFloor:v3(L.floor),
  tlShore:v3(WATER.shore),tlDeep:v3(WATER.deep),tlHaze:v3(AIR.haze),
  tlSun:{value:new T.Vector3(...SUNLIGHT)},tlSky:{value:new T.Vector3(...SKYLIGHT)},
  tlRange:{value:new T.Vector4(range[0],range[1],interval,L.cover)},
  tlFlat:{value:new T.Vector4(floor?floor.slope:.001,floor?floor.below:-9999,sea??0,sea===null?0:1)},
  tlView:{value:new T.Vector4(1e6,1e6,0,grain||Math.max(dx,dz)*14)},
  tlCalm:{value:new T.Vector4(soft?1:0,L.fields?.5:0,edge,fieldSize)},tlField:{value:(L.fields||[L.floor,L.floor,L.floor]).map(c=>v3(c).value)},
  tlHalf:{value:new T.Vector2((cols-1)*dx/2,(rows-1)*dz/2)}
 };
 dress(host,L);
 return {
  uniforms,vertexHead,vertexBody,fragmentHead,riverFragment,
  attribute:()=>new T.BufferAttribute(bake({...grid,sun,relief,sea,soft,smooth}),4),
  // 화면을 그릴 때마다: 카메라 거리, 보이는 폭, 내려다보는 각. 비스듬할수록 하늘과 먼 안개가 보인다.
  frame(dist,span,elev){
   const tilt=tiltOf(elev);
   uniforms.tlView.value.set(dist+span*.10,span*1.9,.80*tilt,uniforms.tlView.value.w);
   host.style.setProperty('--tl-tilt',tilt.toFixed(3));
  },
  // 비 오는 장면: wet 0(맑음)~1(먹구름). dim은 캔버스에 따로 건 어두움이라 안개색에서 되돌린다.
  weather(wet,dim=0){
   const a=rgb(AIR.haze),b=rgb(AIR.storm),c=a.map((v,i)=>v+(b[i]-v)*wet);
   uniforms.tlHaze.value.set(...c.map(v=>v/(1-dim)));
   host.style.backgroundColor=wet?`rgb(${c.map(v=>Math.round(v*255))})`:'';
   host.style.setProperty('--tl-clear',1-wet);
  }
 };
}
// 셰이더를 따로 쓰는 쪽(현대 예루살렘, 텔 에스술탄)은 점마다 칠할 색을 받아 간다. 같은 땅빛과 빛을 쓴다.
// grid {h,cols,rows,dx,dz}(m) → {colors: 점마다 r,g,b(0~1), frame(elev)}
function paint(host,grid,{land,range,relief=2,sun='west',sea=null,soft=0,smooth=0,edge=.035}){
 const L=LANDS[land];if(!L)throw new Error('땅 종류 없음: '+land);
 const lin=hex=>rgb(hex).map(v=>v**2.2),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),step=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
 const {h,cols,rows,dx,dz}=grid,light=bake({...grid,sun,relief,sea,soft,smooth}),colors=new Float32Array(h.length*3);
 const [low,mid,high,rock,scrub,shore,deep]=[L.low,L.mid,L.high,L.rock,L.scrub,WATER.shore,WATER.deep].map(lin),haze=rgb(AIR.haze);
 const reach=Math.min((cols-1)*dx,(rows-1)*dz)/2*edge;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*cols+i,[sunny,sky,hollow,slope]=light.subarray(k*4,k*4+4);
  let c;
  if(sea!==null&&h[k]<=sea)c=mix(shore,deep,step(0,1,hollow));
  else{
   const t=clamp((h[k]-range[0])/(range[1]-range[0]),0,1);
   c=mix(mix(low,mid,step(0,.5,t)),high,step(.45,1,t));
   const fold=step(-.35,.55,hollow+(.60-sunny)*.5);
   c=mix(c,scrub,clamp((.06+.94*fold)*Math.max(step(1.5,8,slope),step(.15,.5,hollow))*L.cover*1.25+.07*L.cover,0,1));
   c=mix(c,rock,step(24,36,slope)*.8);
   c=c.map((v,n)=>v*(SUNLIGHT[n]*sunny+SKYLIGHT[n]*sky));
  }
  c=c.map(v=>clamp(v,0,1)**(1/2.2));
  c=mix(c,haze,1-step(0,reach,Math.min(i*dx,(cols-1-i)*dx,j*dz,(rows-1-j)*dz)));
  colors.set(c,k*3);
 }
 dress(host,L);
 return {colors,frame:elev=>host.style.setProperty('--tl-tilt',tiltOf(elev).toFixed(3))};
}
return Object.freeze({AIR,WATER,LANDS,SUN,create,paint});
})();
