function renderLandscape(spec,grid){
'use strict';
const $=sel=>document.querySelector(sel), host=$('#scene'), T=THREE;
const clip=(v,a,b)=>Math.max(a,Math.min(v,b));
const {views:sceneViews,levels:[floor,peak,interval,factor]}=spec;
const first=Object.keys(sceneViews)[0];
const {cols,rows,dx,dz,west,north,step,low:base}=grid;
const raw=atob(grid.dem);
const samples=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
const h=Float32Array.from({length:cols*rows},(_,i)=>samples.getInt16(i*2,true)/10);
const col=lon=>(lon-west)*3600/step,row=lat=>(north-lat)*3600/step;
const X=i=>(i-(cols-1)/2)*dx,Z=j=>(j-(rows-1)/2)*dz;
function altitude(i,j){
 i=clip(i,0,cols-1);j=clip(j,0,rows-1);
 const a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b;
 const across=y=>h[y*cols+a]*(1-u)+h[y*cols+Math.min(cols-1,a+1)]*u;
 return across(b)*(1-v)+across(Math.min(rows-1,b+1))*v;
}
const point=(i,j)=>new T.Vector3(X(i),altitude(i,j)-base,Z(j));
const locate=(lon,lat)=>point(col(lon),row(lat));
const [left,right,lat]=spec.cut;
const count=Math.ceil(col(right)-col(left));
const section=Array.from({length:count+1},(_,i)=>locate(left+(right-left)*i/count,lat));
const length=section.at(-1).x-section[0].x,levels=section.map(p=>p.y+base);
const low=Math.min(...levels),high=Math.max(...levels),diff=Math.round(high-low);
function profile(){
 const tick=[5,10,20,25,50,100,200,500].find(v=>(high-low)/v<=4)||500;
 const min=Math.floor(low/tick)*tick,max=Math.ceil(high/tick)*tick;
 const ticks=Array.from({length:1+(max-min)/tick},(_,i)=>min+i*tick);
 const px=d=>40+d*268/length,py=v=>137-(v-min)*116/(max-min);
 const line=section.map(p=>px(p.x-section[0].x)+','+py(p.y+base)).join(' ');
 $('#chart').innerHTML='<g fill="#bdccc8" font-size="12">'+
 ticks.map(v=>'<path d="M40 '+py(v)+'h268" stroke="#425b5f"/><text x="32" y="'+(py(v)+4)+'" text-anchor="end">'+v+'</text>').join('')+
 '<text x="4" y="11">m</text><polygon points="40,137 '+line+' 308,137" fill="#497778" opacity=".65"/><polyline points="'+line+'" fill="none" stroke="#abe5ea" stroke-width="2.5" stroke-linejoin="round"/>'+
 '<path d="M40 15V137H308V15" stroke="#a2bdb9" fill="none" stroke-dasharray="3 3"/>'+
 '<text x="40" y="157">A 서 · 0</text><text x="308" y="157" text-anchor="end">B 동 · '+(length/1000).toFixed(2)+' km</text></g>';
 $('.stats').innerHTML=[['최저',low],['최고',high],['고도차',diff]].map(([k,v])=>'<span>'+k+'<b>'+Math.round(v)+' m</b></span>').join('');
}
profile();
let view,frame,ang,elev,span,mult,W,H;
const target=new T.Vector3(),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,90000);
let renderer;
try{
 const canvas=document.createElement('canvas'),options={antialias:true,alpha:true};
 const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
 if(!context)throw new Error('WebGL unavailable');
 renderer=new T.WebGLRenderer({canvas,context,...options});
}
catch(e){document.querySelector('nav').hidden=true;$('#fallback').hidden=false;AtlasCamera.showPreview(host);for(const id of ['ref','title','lead','body'])$('#'+id).textContent=sceneViews[first][id];return}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const cv=renderer.domElement;
cv.tabIndex=0;cv.setAttribute('aria-label','3D 지형 · 방향키 회전, Shift와 방향키 이동, 더하기와 빼기로 확대 축소');
host.prepend(cv);
const mesh=new T.PlaneGeometry((cols-1)*dx,(rows-1)*dz,cols-1,rows-1);
mesh.rotateX(-Math.PI/2);
const pos=mesh.attributes.position,slopes=new Float32Array(h.length),shade=new Float32Array(h.length);
for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
 const k=j*cols+i,ax=(h[k+(i<cols-1)]-h[k-(i>0)])/(dx*(i>0&&i<cols-1?2:1)),az=(h[k+(j<rows-1)*cols]-h[k-(j>0)*cols])/(dz*(j>0&&j<rows-1?2:1));
 pos.setXYZ(k,X(i),h[k]-base,Z(j));
 slopes[k]=Math.atan(Math.hypot(ax,az))*180/Math.PI;
 shade[k]=(-.56*ax+.55*az+.63)/Math.hypot(ax,az,1);
}
for(const [key,data] of Object.entries({slope:slopes,shade}))mesh.setAttribute(key,new T.BufferAttribute(data,1));
const material=new T.ShaderMaterial({
 side:T.DoubleSide,
 uniforms:{range:{value:new T.Vector2(floor,peak)},base:{value:base},interval:{value:interval}},
 vertexShader:`
 uniform float base;
 attribute float slope,shade;
 varying vec3 terrain;
 void main(){
  terrain=vec3(position.y+base,slope,shade);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform vec2 range;
 uniform float interval;
 varying vec3 terrain;

 void main(){
  float h=terrain.x;
  if((range.x==0. && h<.05)||h<=-426.99){gl_FragColor=vec4(.18,.46,.54,1.);return;}
  float t=smoothstep(range.x,range.y,h);
  vec3 c=mix(vec3(.42,.53,.36),vec3(.85,.75,.54),t);
  if(range.x<0.)c=mix(vec3(.66,.48,.33),vec3(.91,.82,.64),t);
  if(terrain.y>=30.) c=mix(c,vec3(.46,.34,.27),.63);
  c*=clamp(.57+.76*terrain.z,.32,1.27);
  float w=max(fwidth(h),.01);
  float line=abs(mod(h+interval*.5,interval)-interval*.5);
  c*=1.-.17*(1.-smoothstep(0.,w*1.1,line))*(1.-smoothstep(4.,10.,w));
  gl_FragColor=vec4(c,1.);
 }`
});
const land=new T.Mesh(mesh,material);scene.add(land);
function label(name,sub,anchor,kind){
 const el=document.createElement('div');
 el.className='label '+kind;el.innerHTML=name+(sub?'<small>'+sub+'</small>':'');
 host.append(el);return {el,anchor,kind};
}
let towns=[];
const ends=[label('A 서','',section[0],'end'),label('B 동','',section.at(-1),'end')];
function project(v){
 const q=v.clone();q.y*=mult;q.project(cam);
 return [(q.x+1)*W/2,(1-q.y)*H/2,q.z];
}
const sectionToggle=AtlasSection.init(()=>draw());
function overlay(){
 let svg='';
 $('.section-legend').hidden=!sectionToggle.visible;
 const busy=[[W-63,0,W,62],[0,H-59,136,H]];
 busy.push(W>600?[W-270,H-51,W,H]:[W-235,H-36,W,H]);

 // Project the vertical cut as a translucent overlay through the opaque terrain.
 const visible=sectionToggle.visible?section.filter(p=>project(p)[2]>-1 && project(p)[2]<1):[];
 if(visible.length>1){
  const top=visible.map(project),bottom=visible.map(p=>project(new T.Vector3(p.x,-12,p.z)));
  const coords=pts=>pts.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
  svg+='<polygon data-section-plane points="'+coords([...top,...bottom.reverse()])+'" fill="#bfeff4" fill-opacity=".35" stroke="#e3fafb" stroke-width=".9"/><polyline points="'+coords(top)+'" stroke="#1c4148" stroke-width="3" fill="none"/><polyline points="'+coords(top)+'" stroke="#baf7ff" stroke-width="1.6" fill="none"/>';
 }
 for(const tag of [...towns,...ends]){
  const {el,anchor,kind}=tag;
  const [x,y,z]=project(anchor);
  el.hidden=true;
  if((!sectionToggle.visible&&kind==='end')||Math.abs(z)>1||x<0||x>W||y<0||y>H)continue;
  el.hidden=false;
  const w=el.offsetWidth,h=el.offsetHeight;
  const off=kind==='end'?8:18;
  let placed=false;
  search: for(const nudge of ([0,-63,63,-105,105])) for(const shift of (tag===ends[0]?[off,-off-h,off+48]:[-off-h,off,-off-h-48,off+48,-off-h-90])){
   const l=clip(x-w/2+nudge,6,W-w-6),t=y+shift;
   if(t<5||t+h>H-5||busy.some(([a,b,c,d])=>l<c+5&&l+w>a-5&&t<d+5&&t+h>b-5))continue;
   el.style.left=l+'px';el.style.top=t+'px';
   busy.push([l,t,l+w,t+h]);placed=true;
   const color=kind==='end'?'#baf7ff':'#ffe2a4';
   const x1=clip(x,l+5,l+w-5),y1=shift<0?t+h:t;
   svg+='<path d="M'+x+' '+y+'L'+x1+' '+y1+'" stroke="#142d31" stroke-width="3"/><path d="M'+x+' '+y+'L'+x1+' '+y1+'" stroke="'+color+'" stroke-width="1.5"/>';
   if(kind!=='end')svg+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+color+'" stroke="#172a2d" stroke-width="2"/>';
   break search;
  }
  el.hidden=!placed;
 }
 $('#overlay').innerHTML=svg;
 $('.north svg').style.transform='rotate('+ang+'rad)';
 const ppm=W/span;
 const m=[1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(v=>v*ppm<=100).at(-1)||1;
 $('#distance').textContent=m>=1000?m/1000+' km':m+' m';$('#bar').style.width=m*ppm+'px';
}
function draw(){
 land.scale.y=mult;
 const center=target.clone();center.y*=mult;
 const half=span*.5;
 cam.left=-half;cam.right=half;cam.top=half*H/W;cam.bottom=-cam.top;
 cam.updateProjectionMatrix();
 cam.position.set(Math.sin(ang)*Math.cos(elev),Math.sin(elev),Math.cos(ang)*Math.cos(elev)).multiplyScalar(40000).add(center);
 cam.lookAt(center);renderer.render(scene,cam);overlay();
}
function reset(){
 frame=sceneViews[view];
 const [lon,lat,level]=frame.center;
 target.copy(locate(lon,lat));target.y=level-base;
 ang=frame.a;elev=frame.p;span=frame.width*Math.max(1,W/H*.58);
 draw();
}
function openView(){
 const hash=location.hash.slice(1),params=new URLSearchParams(hash),id=params.get('view')||hash.split('&')[0];
 view=Object.hasOwn(sceneViews,id)?id:first;
 document.body.dataset.view=view;
 sectionToggle.enter(Boolean(sceneViews[view].cut));
 for(const tag of towns)tag.el.remove();
 towns=sceneViews[view].labels.map(([name,x,y])=>label(name,'',locate(x,y),'town'));
 for(const key of ['ref','title','lead','body'])$('#'+key).textContent=sceneViews[view][key];
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 $('#exaggerate').checked=(params.get('h')??new URLSearchParams(location.search).get('h'))!=='1';
 mult=$('#exaggerate').checked?factor:1;
 reset();
}
function size(){
 // A detail iframe can be hidden before its document is unloaded.
 if(!host.clientWidth||!host.clientHeight)return;
 W=host.clientWidth;H=host.clientHeight;renderer.setSize(W,H,false);
 if(view)reset();
}
$('#exaggerate').onchange=e=>{mult=e.target.checked?factor:1;draw()};
$('#reset').onclick=reset;
$('#plan').onclick=()=>{ang=0;elev=1.565;span=frame.width*Math.max(1,W/H*.58);draw()};
for(const a of document.querySelectorAll('nav a'))a.onclick=()=>{if(location.hash===a.hash)openView()};
function rotate(x,y){
 ang-=x*.009;elev=clip(elev+y*.007,.06,1.565);draw();
}
const controls=AtlasCamera.attach({surface:cv,grabSign:1,rotate});
AtlasCamera.bindNavigation(cv,{drag:controls.drag,rotate,
 zoomBy(factor){span=clip(span/factor,220,19000);draw()},
 pan(x,y){
  const m=span/W;
  const up=y*m/Math.max(.3,Math.sin(elev));
  target.x-=Math.cos(ang)*x*m+Math.sin(ang)*up;
  target.z+=Math.sin(ang)*x*m-Math.cos(ang)*up;
  draw();
 }
});
if(host.clientWidth&&host.clientHeight){size();openView()}
new ResizeObserver(()=>{if(!host.clientWidth||!host.clientHeight)return;if(W!==host.clientWidth||H!==host.clientHeight)size();if(!view)openView()}).observe(host);
window.addEventListener('hashchange',openView);
}
