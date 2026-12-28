// Bonehall picture: three.js scene, crowds, lights, sparks and numbers. Reads the Game, never changes it.
import * as T from '../../lib/three.module.min.js';
const V={};export default V;
const TAU=Math.PI*2,C=h=>new T.Color(h),FPS=24,ATLAS={barb:0,pal:1,witch:2,thief:3,minion:4,rogue:4,mage:4,warrior:4,king:4,prop:5};
let R,S,cam,G=null,sun,lamp,hemi,tex,models,props,crowd={},level,parts,ring,pool=[],nums=[],fx2,fc,now=0,shake=0,q={dpr:2,sh:true},W=0,H=0,view={x:0,z:0,d:26},blobs,items=new Map(),doorM=new Map(),pileM=new Map(),propM=new Map(),torches=[],exitM,menu=false,slams=[],glowT;
const bin=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.arrayBuffer()});
V.init=async(cv,over,tick)=>{
  R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
  S=new T.Scene();S.background=C('#0b0a12');S.fog=new T.Fog('#0b0a12',30,46);cam=new T.PerspectiveCamera(32,1,1,90);
  hemi=new T.HemisphereLight('#b9c4ff','#4a3028',1.25);S.add(hemi);sun=new T.DirectionalLight('#ffe2bd',2.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const s=sun.shadow.camera;s.left=-11;s.right=11;s.top=13;s.bottom=-13;s.near=1;s.far=50;sun.shadow.bias=-.002;sun.shadow.normalBias=.04;S.add(sun,sun.target);
  lamp=new T.PointLight('#ffb070',26,13,1.6);S.add(lamp);
  fc=over;fx2=over.getContext('2d');
  models=await(await fetch('data/models.json')).json();tick(.1);
  tex=await new T.TextureLoader().loadAsync('data/tex.png');tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const names=['props',...ORDER,'minion','rogue','mage','warrior'];let n=0;const bufs=await Promise.all(names.map(k=>bin(`data/${k}.bin`).then(b=>{tick(.1+.85*++n/names.length);return b})));
  makeProps(bufs[0]);names.slice(1).forEach((k,i)=>{crowd[k]=makeCrowd(k,models[k],bufs[i+1],ORDER.includes(k)?2:{minion:90,rogue:70,mage:36,warrior:12}[k])});
  parts=makeParts(1400);
  const bg=new T.CircleGeometry(1,20).rotateX(-Math.PI/2);blobs=new T.InstancedMesh(bg,new T.MeshBasicMaterial({color:0,transparent:true,opacity:.34,depthWrite:false}),160);blobs.frustumCulled=false;blobs.renderOrder=1;S.add(blobs);
  ring=new T.Mesh(new T.RingGeometry(.62,.78,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.9,depthWrite:false}));ring.renderOrder=2;S.add(ring);
  for(let i=0;i<10;i++){const m=new T.Mesh(new T.RingGeometry(.5,1,28,1,0,1),new T.MeshBasicMaterial({color:'#fff',transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));m.visible=false;S.add(m);pool.push({m,t:9})}
  for(let i=0;i<3;i++){const g=new T.Group(),a=new T.Mesh(new T.CircleGeometry(1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ff3a1e',transparent:true,opacity:.28,depthWrite:false})),b=new T.Mesh(new T.RingGeometry(.94,1,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffb199',transparent:true,depthWrite:false}));g.add(a,b);g.visible=false;S.add(g);slams.push({g,a})}
};
// ---------- crowds: one draw call per kind, bones baked into a texture ----------
const HEAD=`attribute vec4 bi;attribute vec4 iA;attribute vec3 iT;uniform sampler2D bt;varying float vF;varying vec3 vT;
void rows(float b,out vec4 a,out vec4 c,out vec4 d){int x=int(b+.5)*3,f=int(iA.x+.5),g=int(iA.y+.5);a=mix(texelFetch(bt,ivec2(x,f),0),texelFetch(bt,ivec2(x,g),0),iA.z);c=mix(texelFetch(bt,ivec2(x+1,f),0),texelFetch(bt,ivec2(x+1,g),0),iA.z);d=mix(texelFetch(bt,ivec2(x+2,f),0),texelFetch(bt,ivec2(x+2,g),0),iA.z);}
`,SK=`vec4 a0,a1,a2;rows(bi.x,a0,a1,a2);if(bi.w>.02){vec4 b0,b1,b2;rows(bi.y,b0,b1,b2);a0=mix(a0,b0,bi.w);a1=mix(a1,b1,bi.w);a2=mix(a2,b2,bi.w);}`;
function skin(mat,bt,depth){mat.onBeforeCompile=s=>{s.uniforms.bt={value:bt};s.vertexShader=HEAD+s.vertexShader;
  if(depth)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',SK+'vec4 p4=vec4(position,1.);vec3 transformed=vec3(dot(a0,p4),dot(a1,p4),dot(a2,p4));vF=0.;vT=iT;');
  else{s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',SK+'vec3 objectNormal=vec3(dot(a0.xyz,normal),dot(a1.xyz,normal),dot(a2.xyz,normal));').replace('#include <begin_vertex>','vec4 p4=vec4(position,1.);vec3 transformed=vec3(dot(a0,p4),dot(a1,p4),dot(a2,p4));vF=iA.w;vT=iT;');
    s.fragmentShader='varying float vF;varying vec3 vT;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vT;').replace('#include <opaque_fragment>','float rm=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=rm*vec3(.42,.5,.72)*(.35+.65*clamp(normal.y,0.,1.));outgoingLight=mix(outgoingLight,vec3(1.6,1.5,1.3),vF);\n#include <opaque_fragment>');}};return mat}
function makeCrowd(k,m,b,cap){
  const g=new T.InstancedBufferGeometry(),o=m.off,uv=new Uint16Array(b,o[2],m.v*2),u=new Float32Array(m.v*2),bi=new Uint8Array(b,o[3],m.v*2),bw=new Uint8Array(b,o[4],m.v*2),B=new Float32Array(m.v*4);
  for(let i=0;i<m.v;i++){u[i*2]=(uv[i*2]/65535+ATLAS[k])/6;u[i*2+1]=uv[i*2+1]/65535;B[i*4]=bi[i*2];B[i*4+1]=bi[i*2+1];B[i*4+2]=bw[i*2]/255;B[i*4+3]=bw[i*2+1]/255}
  const nn=new Int8Array(b,o[1],m.v*4);g.setAttribute('position',new T.BufferAttribute(new Float32Array(b,o[0],m.v*3),3));g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(nn,4),3,0,true));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('bi',new T.BufferAttribute(B,4));g.setIndex(new T.BufferAttribute(new Uint16Array(b,o[5],m.i),1));
  const A=new T.InstancedBufferAttribute(new Float32Array(cap*4),4),I=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);A.setUsage(T.DynamicDrawUsage);I.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',A);g.setAttribute('iT',I);
  const bt=new T.DataTexture(new Uint16Array(b,o[6],m.b*3*m.f*4),m.b*3,m.f,T.RGBAFormat,T.HalfFloatType);bt.minFilter=bt.magFilter=T.NearestFilter;bt.needsUpdate=true;
  const me=new T.InstancedMesh(g,skin(new T.MeshLambertMaterial({map:tex}),bt),cap);me.customDepthMaterial=skin(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),bt,true);me.instanceMatrix.setUsage(T.DynamicDrawUsage);me.frustumCulled=false;me.castShadow=true;me.count=0;S.add(me);
  return{me,A,I,n:0,cap,clips:m.clips}}
const M4=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),P3=new T.Vector3(),S3=new T.Vector3();
function frame(c,name,t,sp=1,hold){const k=c.clips[name]||c.clips.idle,f=t*FPS*sp;return k[0]+(k[2]&&!hold?f%k[1]:Math.min(f,k[1]-1))}
// draws one body, blending from its last pose so moves never snap
function body(kind,o,x,y,z,f,sc,clip,t,sp,flash,tint){const c=crowd[kind];if(c.n>=c.cap)return;const i=c.n++,a=o._a||(o._a={c:clip,f:0,p:0,m:0});const fr=frame(c,clip,t,sp);if(a.c!==clip||a.n!==o._n){a.p=a.f;a.m=1;a.c=clip;a.n=o._n}a.f=fr;a.m=Math.max(0,a.m-V.dt*9);
  Q.setFromAxisAngle(UP,f);M4.compose(P3.set(x,y,z),Q,S3.set(sc,sc,sc));c.me.setMatrixAt(i,M4);c.A.setXYZW(i,fr,a.p,a.m,flash);c.I.setXYZ(i,tint?tint[0]:1,tint?tint[1]:1,tint?tint[2]:1)}
// ---------- props ----------
let propMat;
function makeProps(b){const m=models._props,o=m.off,n=m.n[0],P=new Float32Array(b,o[0],n*3),N=new Float32Array(b,o[1],n*3),U=new Float32Array(b,o[2],n*2),I=new Uint16Array(b,o[3],m.n[1]);props={};propMat=new T.MeshLambertMaterial({map:tex,vertexColors:true});
  for(const k in m.items){const it=m.items[k],[v,c]=it.v,g=new T.BufferGeometry(),u=U.slice(v*2,(v+c)*2),at=k==='skull'?4:k==='dagger'?3:5;for(let i=0;i<c;i++){u[i*2]=(((u[i*2]%1)+1)%1+at)/6;u[i*2+1]=((u[i*2+1]%1)+1)%1}
    g.setAttribute('position',new T.BufferAttribute(P.slice(v*3,(v+c)*3),3));g.setAttribute('normal',new T.BufferAttribute(N.slice(v*3,(v+c)*3),3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(new Float32Array(c*3).fill(1),3));g.setIndex(new T.BufferAttribute(I.slice(it.i[0],it.i[0]+it.i[1]),1));
    if(k==='skull'){g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());g.translate(-c.x,-g.boundingBox.min.y,-c.z)}props[k]=g}}
const put=(k,x,y,z,s=1,r=0,sh=true)=>{const m=new T.Mesh(props[k],propMat);m.position.set(x,y,z);m.scale.setScalar(s);m.rotation.y=r;m.castShadow=sh;m.receiveShadow=true;level.add(m);return m};
// ---------- geometry builder for stone ----------
class Stone{constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
  quad(a,b,c,d,n,col,sh){const k=this.p.length/3;for(const v of[a,b,c,d]){this.p.push(...v);this.n.push(...n);const l=sh(v,n);this.c.push(col[0]*l[0],col[1]*l[1],col[2]*l[2])}this.i.push(k,k+1,k+2,k,k+2,k+3)}
  box(x0,y0,z0,x1,y1,z1,b,col,sh,sides='tsewn'){ // box with a bevelled top edge
    const X0=x0+b,X1=x1-b,Z0=z0+b,Z1=z1-b,Y=y1-b,r=.7071,hi=col.map(v=>v*1.22);
    if(sides.includes('t'))this.quad([X0,y1,Z1],[X1,y1,Z1],[X1,y1,Z0],[X0,y1,Z0],[0,1,0],col,sh);
    if(sides.includes('s')){this.quad([x0,y0,z1],[x1,y0,z1],[x1,Y,z1],[x0,Y,z1],[0,0,1],col,sh);if(b)this.quad([x0,Y,z1],[x1,Y,z1],[X1,y1,Z1],[X0,y1,Z1],[0,r,r],hi,sh)}
    if(sides.includes('n')&&b)this.quad([x1,Y,z0],[x0,Y,z0],[X0,y1,Z0],[X1,y1,Z0],[0,r,-r],col,sh);
    if(sides.includes('e')){this.quad([x1,y0,z1],[x1,y0,z0],[x1,Y,z0],[x1,Y,z1],[1,0,0],col,sh);if(b)this.quad([x1,Y,z1],[x1,Y,z0],[X1,y1,Z0],[X1,y1,Z1],[r,r,0],hi,sh)}
    if(sides.includes('w')){this.quad([x0,y0,z0],[x0,y0,z1],[x0,Y,z1],[x0,Y,z0],[-1,0,0],col,sh);if(b)this.quad([x0,Y,z0],[x0,Y,z1],[X0,y1,Z1],[X0,y1,Z0],[-r,r,0],hi,sh)}}
  mesh(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);const m=new T.Mesh(g,mat);m.receiveShadow=true;return m}}
const stoneMat=new T.MeshLambertMaterial({vertexColors:true});
let WH=1.45;
V.level=(g,isMenu)=>{
  G=g;menu=!!isMenu;WH=menu?5.2:1.05;if(level){S.remove(level);level.traverse(m=>{if(m.isMesh&&m.geometry.userData.own)m.geometry.dispose()})}level=new T.Group();S.add(level);for(const m of[items,doorM,pileM,propM])m.clear();torches=[];nums=[];parts.clear();pool.forEach(p=>{p.t=9;p.m.visible=false});
  const F=FLOORS[g.floor],w=g.w,h=g.h,wall=(i,j)=>i<0||j<0||i>=w||j>=h||g.solid[j*w+i]===1;let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<20;i++)rnd();
  let sinceT=9;for(let j=0;j<h;j++){sinceT=9;for(let i=0;i<w;i++){sinceT++;if(wall(i,j)&&!wall(i,j+1)&&j+1<h&&sinceT>4&&g.solid[(j+1)*w+i]!==2&&(wall(i-1,j)||wall(i+1,j))){torches.push({x:i*2,z:j*2+1.12,y:menu?2.35:.62});sinceT=0}}}
  const tc=F.torch,shade=(v,n)=>{let l=.12;for(const t of torches){const dx=v[0]-t.x,dz=v[2]-t.z-.7,d=dx*dx+dz*dz;if(d<70)l+=2.6/(1+d*.42)*(n[2]<-.5?.2:1)*(1-d/70)}l=Math.min(l,2.1);const cold=.44;return[cold*.92+tc[0]*l*.78,cold+tc[1]*l*.74,cold*1.36+tc[2]*l*.6]};
  const st=new Stone(),fl=new Stone(),tn=F.tint,ao=(x,z)=>{let a=1;const i=Math.round(x/2),j=Math.round(z/2);for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)if(wall(i+c,j+b)){const dx=Math.max(0,Math.abs(x-(i+c)*2)-1),dz=Math.max(0,Math.abs(z-(j+b)*2)-1),d=Math.hypot(dx,dz);a=Math.min(a,.42+d*.62)}return a};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i*2,z=j*2;if(!wall(i,j)){
      const fs=(v,n)=>{const s=shade(v,n),a=ao(v[0],v[2]);return s.map(q=>q*a)},big=rnd()<.28,q=(a,b,c,d)=>{const t=.25+rnd()*.1,m=rnd()<.07?.8:1;fl.box(a,-.3,b,c,-rnd()*.05,d,.06,[tn[0]*t*1.05*m,tn[1]*t*m,tn[2]*t*m],fs,'tsewn')};
      const e=.022;if(big)q(x-1+e,z-1+e,x+1-e,z+1-e);else if(rnd()<.4){q(x-1+e,z-1+e,x+1-e,z-e);q(x-1+e,z+e,x-e,z+1-e);q(x+e,z+e,x+1-e,z+1-e)}else{q(x-1+e,z-1+e,x-e,z-e);q(x+e,z-1+e,x+1-e,z-e);q(x-1+e,z+e,x-e,z+1-e);q(x+e,z+e,x+1-e,z+1-e)}
    }else{let near=false;for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)if(!wall(i+c,j+b))near=true;const base=.4+rnd()*.05,cap=[tn[0]*base*.95,tn[1]*base*.95,tn[2]*base*1.02];
      const capS=(v,n)=>shade(v,n).map(q=>q*.62);if(!near){st.quad([x-1,WH,z+1],[x+1,WH,z+1],[x+1,WH,z-1],[x-1,WH,z-1],[0,1,0],cap.map(v=>v*.35),capS);st.box(x-.97,WH-.1,z-.97,x+.97,WH+.04+rnd()*.08,z+.97,.07,cap.map(v=>v*.62),capS,'tsew');continue}
      const S0=!wall(i,j+1)?.1:0,E0=!wall(i+1,j)?.1:0,W0=!wall(i-1,j)?.1:0,N0=!wall(i,j-1)?.1:0;st.box(x-1-W0,WH-.42,z-1-N0,x+1+E0,WH,z+1+S0,.09,cap,capS,'tsewn');
      const ws=(v,n)=>{const s=shade(v,n),a=.45+.55*Math.min(1,v[1]/1.1);return s.map(q=>q*a)};
      const nr=Math.round((WH-.42)/.52),rows=Array.from({length:nr},(_,k)=>[k*(WH-.4)/nr,(k+1)*(WH-.4)/nr]);
      const face=(side)=>rows.forEach(([y0,y1],k)=>{const cut=k%2?[-1,-.45,.4,1]:[-1,.05,1];for(let c=0;c<cut.length-1;c++){const a=cut[c]+.025,b=cut[c+1]-.025,o=.0+rnd()*.07,t=.4+rnd()*.16,col=[tn[0]*t,tn[1]*t,tn[2]*t*1.03];if(side==='s')st.box(x+a,y0,z+.9,x+b,y1-.03,z+.97+o,.045,col,ws,'tsew');else if(side==='e')st.box(x+.9,y0,z+a,x+.97+o,y1-.03,z+b,.045,col,ws,'tsen');else st.box(x-.97-o,y0,z+a,x-.9,y1-.03,z+b,.045,col,ws,'tswn')}});
      if(!wall(i,j+1))face('s');if(!wall(i+1,j))face('e');if(!wall(i-1,j))face('w')}}
  const a=st.mesh(stoneMat),b=fl.mesh(stoneMat);a.castShadow=true;a.geometry.userData.own=b.geometry.userData.own=true;level.add(a,b);
  const pit=new T.Mesh(new T.PlaneGeometry(w*2,h*2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#1d1924'}));pit.position.set(w-1,-.29,h-1);level.add(pit);
  for(const t of torches){put('torch',t.x,t.y-.1-(menu?0:.22),t.z-.1,1.05);const near=(i,j)=>0}
  // banners and clutter against walls
  const ban=['banner','bannerB','bannerG'][g.floor%3];for(let j=0;j<h-1;j++)for(let i=1;i<w-1;i++){if(wall(i,j)&&!wall(i,j+1)&&!torches.some(t=>Math.abs(t.x-i*2)<1.5&&Math.abs(t.z-j*2)<2)&&g.solid[(j+1)*w+i]!==2&&rnd()<.22)put(ban,i*2,menu?.9:-.12,j*2+.5,menu?1:.4);
    if(!wall(i,j)&&!g.solid[j*w+i]&&wall(i-1,j)&&wall(i,j-1)&&g.cell[j][i]==='.'&&rnd()<.55)put(['candle','keg','box'][Math.floor(rnd()*3)],i*2-.72,0,j*2-.66,.42,rnd()*6)}
  for(const d of g.doors){const m=new T.Group();const wood=(x,y,z,sx,sy,sz,c)=>{const q=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshLambertMaterial({color:c}));q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;q.geometry.userData.own=true;m.add(q)};for(let i=0;i<4;i++)wood(-.75+i*.5,.85,0,.46,1.7,.22,i%2?'#8a5730':'#9b6437');for(const y of[.4,1.3]){wood(0,y,.13,2,.16,.06,'#4c5058');wood(0,y,-.13,2,.16,.06,'#4c5058')}wood(0,.85,.17,.42,.42,.08,'#f0b93a');wood(0,.82,.22,.1,.18,.04,'#3a2410');m.position.set(d.x,0,d.z);if(d.vert)m.rotation.y=Math.PI/2;level.add(m);doorM.set(d,m)}
  for(const p of g.piles)pileM.set(p,pile(p));for(const p of g.props)propM.set(p,put(rnd()<.55?'barrel':rnd()<.5?'crates':'barrel2',p.x,0,p.z,.62,Math.floor(rnd()*4)*1.57+rnd()*.3));
  exitM=null;if(g.exit&&!isMenu){exitM=new T.Group();const m=new T.Mesh(new T.CylinderGeometry(1.0,1.0,.06,40),new T.MeshBasicMaterial({color:'#7fd8ff',transparent:true,opacity:.75}));m.position.y=.05;const k=new T.Mesh(new T.TorusGeometry(1.08,.13,10,40).rotateX(Math.PI/2),new T.MeshLambertMaterial({color:'#8f8aa0'}));k.position.y=.08;const be=new T.Mesh(new T.CylinderGeometry(.95,.95,3.4,32,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(.35,.75,1.,pow(1.-y,2.)*.55);}'}));be.position.y=1.7;exitM.add(m,k,be);exitM.position.set(g.exit.x,0,g.exit.z);exitM.userData={m,be};level.add(exitM)}
  view.x=g.L.x;view.z=g.L.z};
function pile(p){const g=new T.Group();let r=p.i*31+p.j*17+3;const rnd=()=>(r=(r*16807+11)%2147483647)/2147483647;for(let i=0;i<9;i++)rnd();const bm=new T.MeshLambertMaterial({color:'#e4d9bd'}),bg=new T.CapsuleGeometry(.075,.62,3,7);bg.userData.own=true;
  for(let i=0;i<34;i++){const a=rnd()*TAU,q=Math.sqrt(rnd())*.85,m=new T.Mesh(bg,bm);m.position.set(Math.sin(a)*q,.1+(1-q)*.75*rnd()+.05,Math.cos(a)*q);m.rotation.set(rnd()*3,rnd()*6,1.1+rnd()*.9);m.castShadow=i<14;g.add(m)}
  [[0,.55,.15,.62,0],[.55,.1,.45,.5,.5],[-.55,.12,.4,.52,-.4]].forEach(([x,y,z,s,ry])=>{const m=new T.Mesh(props.skull,propMat);m.position.set(x,y,z);m.scale.setScalar(s*1.05);m.rotation.set(-.35,ry,0);m.castShadow=true;g.add(m)});g.position.set(p.x,0,p.z);level.add(g);return g}
// ---------- sparks, flames and glows in one draw call ----------
function makeParts(n){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s_=new Float32Array(n);const A=(k,a,i)=>{const b=new T.BufferAttribute(a,i);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b},ap=A('position',p,3),ac=A('pc',c,4),as=A('ps',s_,1);
  const mk=(add)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{k:{value:1}},vertexShader:'attribute vec4 pc;attribute float ps;varying vec4 v;uniform float k;void main(){v=pc;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=ps*k/-m.z;}',fragmentShader:'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a*=a;gl_FragColor=vec4(v.rgb*a,v.a*a);}'});
  const mat=mk(),me=new T.Points(g,mat);me.frustumCulled=false;me.renderOrder=5;S.add(me);const L=[];
  return{mat,add(o){if(L.length<n-200)L.push(Object.assign({t:0,life:.5,vx:0,vy:0,vz:0,g:0,s:.3,s1:0,r:1,gr:1,b:1,k:0,drag:0},o))},clear(){L.length=0},
    glow(x,y,z,s,r,gr,b,k=0){if(this.n<n){const i=this.n++;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;c[i*4]=r;c[i*4+1]=gr;c[i*4+2]=b;c[i*4+3]=k;s_[i]=s}},
    begin(){this.n=0},end(dt){for(let i=L.length-1;i>=0;i--){const o=L[i];o.t+=dt;if(o.t>o.life){L[i]=L[L.length-1];L.pop();continue}const d=Math.exp(-o.drag*dt);o.vx*=d;o.vz*=d;o.vy=o.vy*d-o.g*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.y<.05&&o.g){o.y=.05;o.vy*=-.3}const u=o.t/o.life,f=1-u*u;this.glow(o.x,o.y,o.z,o.s+(o.s1-o.s)*u,o.r*f,o.gr*f,o.b*f,o.k*f)}g.setDrawRange(0,this.n);ap.needsUpdate=ac.needsUpdate=as.needsUpdate=true}};
}
const rr=(a,b)=>a+Math.random()*(b-a);
function burst(x,y,z,n,col,sp=5,o={}){for(let i=0;i<n;i++){const a=rr(0,TAU),v=rr(.3,1)*sp;parts.add({x,y,z,vx:Math.sin(a)*v,vz:Math.cos(a)*v,vy:rr(.5,1)*sp*.8,g:14,drag:1.5,life:rr(.25,.6),s:rr(.14,.34),r:col[0],gr:col[1],b:col[2],...o})}}
const GOLD=[1,.72,.2],BONE=[.75,.7,.55],FIRE=[1,.42,.1],VIO=[.75,.3,1],ICE=[.35,.75,1],GRN=[.3,1,.45];
function num(x,z,t,o={}){if(nums.length>12)nums.shift();nums.push({x:x+rr(-.3,.3),y:o.y||1.7,z,t,k:0,life:o.life||.75,c:o.c||'#fff',s:o.s||16,p:o.p||0})}
function slash(x,z,a,r,arc,col){const p=pool.find(p=>p.t>1)||pool[0];p.t=0;p.life=.2;p.m.geometry.dispose();p.m.geometry=new T.RingGeometry(r*.45,r*1.08,26,1,Math.PI/2-arc,arc*2);p.m.rotation.set(-Math.PI/2,0,0);p.m.rotation.order='YXZ';p.m.rotation.y=a-Math.PI;p.m.position.set(x,.75,z);p.m.material.color.set(col);p.m.visible=true;p.grow=0}
function wave(x,z,r,col,life=.5){const p=pool.find(p=>p.t>1)||pool[0];p.t=0;p.life=life;p.m.geometry.dispose();p.m.geometry=new T.RingGeometry(.9,1,56);p.m.rotation.set(-Math.PI/2,0,0);p.m.position.set(x,.2,z);p.m.material.color.set(col);p.m.visible=true;p.grow=r}
V.event=e=>{const x=e.x,z=e.z;switch(e.e){
  case'hit':burst(x,.9,z,e.crit?12:4,e.fx==='witch'?VIO:e.crit?GOLD:BONE,e.crit?7:4);if(e.mine||e.crit)num(x,z,e.crit?'CRIT '+e.dmg:e.dmg,e.crit?{c:'#ffd23f',s:e.mine?27:19,life:1,p:1}:{});if(e.crit&&e.mine)shake=Math.max(shake,.22);break;
  case'miss':if(e.mine)num(x,z,'MISS',{c:'#b8bccb',s:14});break;case'kill':burst(x,.5,z,7,BONE,4);parts.add({x,y:.8,z,vy:1.6,life:.6,s:1.2,s1:.2,r:.3,gr:.7,b:.75});break;
  case'slash':slash(x,z,e.a,e.r,e.k==='barb'?1.25:1,e.k==='barb'?'#ffb27a':'#a9d8ff');break;
  case'hurt':if(e.mine){shake=Math.max(shake,.16);num(x,z,'-'+e.dmg,{c:'#ff6b5e',s:18})}burst(x,1,z,4,[1,.15,.1],3);break;
  case'crack':burst(x,.7,z,4,BONE,4);break;case'pilegone':burst(x,.6,z,40,BONE,8,{life:.9});wave(x,z,4,'#ffe9b8');shake=.35;break;case'barrel':burst(x,.6,z,16,[.7,.42,.2],5);break;
  case'spawn':burst(x,.1,z,5,GRN,2);break;case'ambush':wave(x,z,3.5,'#7dffb0');shake=.2;break;case'burst':parts.add({x,y:.9,z,life:.2,s:2,s1:.6,r:.45,gr:.14,b:.6});burst(x,.9,z,8,VIO,5);break;
  case'fizz':burst(x,.9,z,4,e.k==='witch'?VIO:e.k==='mage'?GRN:[.8,.85,.9],3);break;
  case'take':burst(x,.6,z,14,e.c==='F'?[1,.5,.4]:e.c==='P'?VIO:GOLD,4);num(x,z,e.c==='F'?'+'+e.n:e.c==='K'?'KEY':e.c==='P'?'POTION':'+'+e.n,{c:e.c==='F'?'#7dff9a':e.c==='P'?'#e2a6ff':'#ffd23f',s:19,life:1});break;
  case'heal':burst(x,.4,z,14,[1,.85,.4],2,{g:-3,life:1});num(x,z,'+'+e.n,{c:'#7dff9a',s:19,life:1});break;
  case'special':if(e.k==='witch'){wave(x,z,9,'#8fe0ff',.55);burst(x,.8,z,40,ICE,12)}if(e.k==='pal'){wave(x,z,5,'#ffe08a',.5);burst(x,.8,z,24,GOLD,7)}if(e.k==='thief'){wave(x,z,3.5,'#8dffb4',.35);for(let i=0;i<22;i++)parts.add({x:x+rr(-.6,.6),y:rr(.2,1.6),z:z+rr(-.6,.6),vy:.6,life:.8,s:1.3,s1:2,r:.16,gr:.22,b:.2,k:.5})}break;
  case'potion':wave(x,z,14,'#e2b0ff',.7);wave(x,z,9,'#ffffff',.5);burst(x,1,z,90,VIO,15,{life:.8});shake=.6;V.flash=.8;break;
  case'blink':for(let i=0;i<10;i++)parts.add({x:x+rr(-.4,.4),y:rr(.2,1.6),z:z+rr(-.4,.4),vy:.8,life:.5,s:.9,s1:1.4,r:.25,gr:.25,b:.35,k:.3});break;
  case'slam':wave(x,z,5,'#ff8a5a',.45);burst(x,.2,z,46,[.8,.6,.45],10);shake=.8;break;case'summon':wave(x,z,7,'#7dffb0',.7);shake=.4;break;
  case'kingdead':burst(x,1.5,z,120,GOLD,13,{life:1.4});wave(x,z,14,'#ffe08a',1);shake=1;V.flash=.6;break;
  case'swap':{const L=G.L;wave(L.x,L.z,2.4,HEROES[L.k].color,.4);break}
  case'door':burst(x,.9,z,26,[.7,.42,.2],5);break;case'down':burst(x,.5,z,24,[1,.2,.15],5);break}};
V.resize=(w,h)=>{W=w;H=h;const d=Math.min(devicePixelRatio||1,q.dpr);R.setPixelRatio(d);R.setSize(w,h,false);fc.width=w*d;fc.height=h*d;fx2.setTransform(d,0,0,d,0,0);cam.aspect=w/h;const half=Math.tan(16*Math.PI/180);view.d=Math.max(5.1/(half*cam.aspect),6.9/half*.86);view.d=Math.min(view.d,40);S.fog.near=view.d+3;S.fog.far=view.d+20;cam.updateProjectionMatrix();parts.mat.uniforms.k.value=h*d/(2*half)};
V.slow=()=>{if(q.dpr>1.5)q.dpr=1.5;else if(q.sh==='x')return;else if(q.sh){q.sh=false;for(const k of['minion','rogue','mage','warrior'])crowd[k].me.castShadow=false}else if(q.dpr>1){q.dpr=1;q.sh='x'}V.resize(W,H)};
V.portrait=(k,px=132)=>{ // a face for each hero button, drawn once from the real model
  const keep=[level?.visible,S.background,cam.aspect];if(level)level.visible=false;S.background=null;for(const c in crowd){crowd[c].n=0;crowd[c].me.count=0}V.dt=0;body(k,{},0,0,0,.35,.68,'idle',.3,1,0);const c=crowd[k];c.me.count=1;c.me.instanceMatrix.needsUpdate=c.A.needsUpdate=c.I.needsUpdate=true;blobs.count=0;ring.visible=false;parts.begin();parts.end(0);
  const pc=new T.PerspectiveCamera(24,1,.1,50),y={barb:1.22,pal:1.2,witch:1.32,thief:1.15}[k];pc.position.set(.3,y-.12,k==='witch'?4.4:3.7);pc.lookAt(0,y,0);sun.position.set(2,5,6);sun.target.position.set(0,1,0);lamp.position.set(-2,2,2);R.setPixelRatio(1);R.setSize(px,px,false);R.setClearColor(0,0);const a=R.shadowMap.enabled;R.render(S,pc);const u=R.domElement.toDataURL();if(level)level.visible=keep[0];S.background=keep[1];return u};
const vis=(x,z)=>Math.abs(x-view.x)<9.5+W/H*4&&Math.abs(z-view.z)<15;
V.draw=(dt,t)=>{
  if(!G)return;V.dt=dt;now=t;const L=G.L;
  if(menu){cam.position.set(view.x,2.5,view.z+10.4);const a=W/H,h2=Math.tan(16*Math.PI/180)*2,g=V.gap||[0,H];cam.position.z=view.z+Math.max(5.7/(h2*a),2.5*H/(h2*Math.max(60,g[1]-g[0])),6);cam.setViewOffset(W,H,0,H/2-(g[0]+g[1])/2,W,H);cam.position.x+=Math.sin(t*.25)*.7;cam.lookAt(view.x,.75,view.z)}
  else{if(cam.view)cam.clearViewOffset();const k=1-Math.exp(-dt*7);view.x+=(L.x+L.vx*.18-view.x)*k;view.z+=(L.z+L.vz*.18-view.z)*k;const a=61*Math.PI/180,vh=Math.tan(16*Math.PI/180)*view.d/Math.sin(a),hw=Math.tan(16*Math.PI/180)*view.d*W/H-1.6,mx=G.w-1;view.x=hw>mx?mx:Math.max(hw,Math.min(mx*2-hw,view.x));view.z=Math.max(vh-1.4,Math.min(G.h*2-1-vh*.93+.6,view.z));shake=Math.max(0,shake-dt*1.8);const s=shake*shake*.9;cam.position.set(view.x+Math.sin(t*71)*s,Math.sin(a)*view.d+Math.sin(t*83)*s*.5,view.z+Math.cos(a)*view.d+Math.sin(t*59)*s);cam.lookAt(view.x+Math.sin(t*71)*s,0,view.z)}
  sun.position.set(view.x+5,17,view.z+7);sun.target.position.set(view.x,0,view.z);lamp.position.set(L.x,2.6,L.z+.6);if(menu){lamp.position.set(view.x,2.4,view.z+3);sun.position.set(view.x+4,9,view.z+9)}
  for(const k in crowd)crowd[k].n=0;let bn=0;const blob=(x,z,s,y=.02)=>{if(bn<160){M4.makeScale(s,1,s);M4.setPosition(x,y,z);blobs.setMatrixAt(bn++,M4)}};parts.begin();
  for(const h of G.heroes){let c='idle',tt=t+h.def.hp*.01,sp=1;const run=h.mv>.12&&!h.down;
    if(menu){c=h.cheer>t?'cheer':'idle'}else if(h.down){c='die';tt=h.actT}else if(G.won){c='cheer'}else if(h.k==='barb'&&h.spT>0){c='spc';tt=h.actT;sp=1.4}else if(h.act==='spc'&&h.actT<.75){c='spc';tt=h.actT;sp=h.k==='thief'?1.3:2}else if(h.act==='atk'||h.act==='atk2'){c=h.act;tt=h.actT+.12;sp=h.k==='witch'?1.6:2}else if(run){c='run';h.rt=(h.rt||0)+dt*Math.hypot(h.vx,h.vz)/5.2*1.15;tt=h.rt}
    h._n=c==='atk'||c==='atk2'?h.n:0;const ghost=h.k==='thief'&&h.spT>0,g=ghost?[.35,.75,.5]:h.inv>0&&!ghost&&Math.sin(t*30)>0?[1.4,1.4,1.4]:null;body(h.k,h,h.x,0,h.z,h.f,h===L||menu?.86:.76,c,tt,sp,Math.min(.75,h.hurt*.7),g||(h!==L&&!menu?[.74,.74,.8]:null));blob(h.x,h.z,.55);
    if(h.k==='witch'&&!h.down){const a=h.f;parts.glow(h.x+Math.sin(a+.9)*.55,1.6+Math.sin(t*4)*.05,h.z+Math.cos(a+.9)*.55,.8,.4,.15,.6)}
    if(h.k==='barb'&&h.spT>0)for(let i=0;i<3;i++){const a=t*16+i*2.1;parts.add({x:h.x+Math.sin(a)*2.3,y:.8,z:h.z+Math.cos(a)*2.3,life:.22,s:.8,s1:.1,r:1,gr:.5,b:.15})}}
  ring.visible=!menu&&!L.down;if(ring.visible){ring.position.set(L.x,.04,L.z);ring.material.color.set(HEROES[L.k].color);ring.scale.setScalar(1+Math.sin(t*5)*.04)}
  for(const m of G.mobs){if(!vis(m.x,m.z))continue;let c='idle',tt=t+m.ph*4,sp=1;if(m.dead){c='die';tt=m.actT;sp=m.kind==='king'?1:1.9}else if(m.act==='spawn'){c='spawn';tt=m.actT;sp=1.9}else if(m.act==='atk'){c='atk';tt=m.actT;sp=m.kind==='king'?1.25:1.6}else if(m.act==='jump'){c='jump';tt=m.actT;sp=1.05}else if(m.act==='taunt'){c='taunt';tt=m.actT}else if(m.mv>.4){c=m.d.speed>3?'run':'walk';m.rt=(m.rt||m.ph*3)+dt*(m.d.speed>3?1.15:1.7);tt=m.rt}
    if(m.sleep)c='idle';m._n=c==='atk'?m.cd>0&&m.actT<.05?m.id+Math.floor(t*2):m._n:0;const ki=m.kind==='king'?'warrior':m.kind,big=m.d.scale*(m.kind==='king'?1:1.14);let y=m.lift||0;if(m.dead&&m.actT>(m.kind==='king'?4.8:1.05))y-=(m.actT-(m.kind==='king'?4.8:1.05))*2;
    body(ki,m,m.x,y,m.z,m.f,big,c,tt,sp,m.dead?0:m.flash*(m.kind==='king'?.22:.8),m.ice>0?[.5,.95,1.7]:m.kind==='king'?[1.5,.78,.6]:m.kind==='mage'?[.95,1.15,.95]:null);if(!m.dead)blob(m.x,m.z,m.d.r*1.05);
    if(m.kind==='king'&&!m.dead){parts.glow(m.x,3.6+y,m.z,2.6,.35,.08,.02);if(Math.random()<.5)parts.add({x:m.x+rr(-1,1),y:rr(1,4)+y,z:m.z+rr(-1,1),vy:2,life:.8,s:.4,r:1,gr:.35,b:.08})}
    else if(!m.dead&&m.hp<m.max&&m.kind==='warrior'){bars.push([m.x,2.6,m.z,m.hp/m.max])}}
  for(const[p,m]of pileM){if(p.hp<=0){level.remove(m);pileM.delete(p);continue}m.position.x=p.x+Math.sin(t*90)*.05*p.hit;const s=.82+.18*p.hp/p.max+p.hit*.05;m.scale.set(s,s,s);if(vis(p.x,p.z)){const pu=.5+.5*Math.sin(t*3+p.x);parts.glow(p.x,.7,p.z,3.4+pu*.5,.08,.34+pu*.1,.16);if(Math.random()<.2)parts.add({x:p.x+rr(-.7,.7),y:.4,z:p.z+rr(-.7,.7),vy:1.2,life:1.1,s:.3,r:.2,gr:.9,b:.4});if(p.hp<p.max)bars.push([p.x,1.7,p.z,p.hp/p.max])}}
  for(const[p,m]of propM)if(p.hp<=0){level.remove(m);propM.delete(p)}for(const[d,m]of doorM)if(d.open){m.position.y-=dt*3;if(m.position.y<-2.4){level.remove(m);doorM.delete(d)}}
  const live=new Set(G.items);for(const[i,m]of items)if(!live.has(i)){level.remove(m);items.delete(i)}
  for(const i of G.items){let m=items.get(i);if(!m){const k={K:'key',F:(i.x+i.z)%4?'food':'food2',G:'coins',C:'chest',P:'potion'}[i.c],s={K:1.5,F:1.05,G:.8,C:.72,P:1.25}[i.c];m=put(k,i.x,0,i.z,s);items.set(i,m)}if('KP'.includes(i.c)){m.rotation.y=t*2;m.position.y=.45+Math.sin(t*3+i.x)*.1}else if(i.t<.3)m.position.y=Math.sin(i.t/.3*Math.PI)*.8;if(vis(i.x,i.z)){const g={K:[.55,.4,.1],F:[.4,.2,.1],G:[.35,.25,.06],C:[.5,.36,.08],P:[.4,.15,.55]}[i.c];parts.glow(i.x,.5,i.z,2+Math.sin(t*4+i.z)*.2,...g)}}
  for(const s of G.shots){if(s.k==='witch'){parts.glow(s.x,.95,s.z,1.5,.85,.35,1);parts.glow(s.x,.95,s.z,.6,1,.9,1);parts.add({x:s.x,y:.95,z:s.z,life:.3,s:.75,s1:.05,r:.6,gr:.15,b:.9})}else if(s.k==='mage'){parts.glow(s.x,.95,s.z,1.35,.2,1,.4);parts.glow(s.x,.95,s.z,.5,.9,1,.9);parts.add({x:s.x,y:.95,z:s.z,life:.3,s:.6,s1:.05,r:.1,gr:.7,b:.25})}else{knife(s,t);parts.add({x:s.x,y:.9,z:s.z,life:.14,s:.3,s1:.02,r:.5,gr:.6,b:.6})}}knives();
  for(const o of torches)if(vis(o.x,o.z)){const f=Math.sin(t*11+o.x*3)*.5+Math.sin(t*17+o.z)*.5;parts.glow(o.x,o.y+.55,o.z+.3,3.6+f*.3,.42,.17,.05);if(Math.random()<.5)parts.add({x:o.x+rr(-.08,.08),y:o.y+.4,z:o.z+.32,vy:rr(.9,1.6),life:rr(.25,.45),s:.6,s1:.08,r:1,gr:.5,b:.12})}
  slams.forEach((s,i)=>{const o=G.slams[i];s.g.visible=!!o;if(o){s.g.position.set(o.x,.06,o.z);s.g.scale.setScalar(o.r);s.a.scale.setScalar(Math.max(.05,o.t/o.life))}});
  if(exitM){const o=G.exit.open;exitM.userData.be.visible=o;exitM.userData.m.material.color.set(o?'#8fe0ff':'#3a3446');if(o&&Math.random()<.4)parts.add({x:G.exit.x+rr(-.9,.9),y:.1,z:G.exit.z+rr(-.9,.9),vy:2.4,life:1.1,s:.35,r:.4,gr:.8,b:1})}
  for(const p of pool){if(p.t>1)continue;p.t+=dt/p.life;if(p.t>1){p.t=9;p.m.visible=false;continue}p.m.material.opacity=(1-p.t)*(p.grow?.7:.42);if(p.grow){const s=p.grow*(1-(1-p.t)*(1-p.t));p.m.scale.setScalar(s)}else p.m.scale.setScalar(.8+.25*p.t)}
  for(const k in crowd){const c=crowd[k];c.me.count=c.n;c.me.visible=c.n>0;if(c.n){c.me.instanceMatrix.needsUpdate=true;c.A.needsUpdate=true;c.I.needsUpdate=true}}
  blobs.count=bn;blobs.instanceMatrix.needsUpdate=true;parts.end(dt);if(!V.skip)R.render(S,cam);over(dt)};
let knifeM,kn=0;function knife(s,t){if(!knifeM){knifeM=new T.InstancedMesh(props.dagger,propMat,60);knifeM.frustumCulled=false;S.add(knifeM)}if(kn<60){const e=new T.Euler(Math.PI/2,0,0);Q.setFromAxisAngle(UP,Math.atan2(s.vx,s.vz));const q2=new T.Quaternion().setFromEuler(e);Q.multiply(q2);M4.compose(P3.set(s.x,.9,s.z),Q,S3.set(1.05,1.05,1.05));knifeM.setMatrixAt(kn++,M4)}}
function knives(){if(knifeM){knifeM.count=kn;knifeM.instanceMatrix.needsUpdate=true}kn=0}
let bars=[];const pv=new T.Vector3();const scr=(x,y,z)=>{pv.set(x,y,z).project(cam);return[(pv.x+1)/2*W,(1-pv.y)/2*H]};V.screen=scr;
function over(dt){const c=fx2;c.clearRect(0,0,W,H);
  if(V.flash>0){c.fillStyle=`rgba(236,200,255,${V.flash*.55})`;c.fillRect(0,0,W,H);V.flash=Math.max(0,V.flash-dt*2.6)}
  for(const[x,y,z,v]of bars){const[a,b]=scr(x,y,z);c.fillStyle='#120d16cc';c.fillRect(a-19,b-3,38,7);c.fillStyle='#ff7a4d';c.fillRect(a-18,b-2,36*Math.max(0,v),5)}bars=[];
  c.textAlign='center';c.lineJoin='round';
  if(G&&!menu&&!G.L.down){const L=G.L,[a,b]=scr(L.x,2.35+Math.sin(now*5)*.08,L.z);c.beginPath();c.moveTo(a-11,b-13);c.lineTo(a+11,b-13);c.lineTo(a,b+2);c.closePath();c.lineWidth=5;c.strokeStyle='#1a0f16';c.stroke();c.fillStyle=HEROES[L.k].color;c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke()}for(let i=nums.length-1;i>=0;i--){const n=nums[i];n.k+=dt/n.life;if(n.k>1){nums.splice(i,1);continue}const[a,b]=scr(n.x,n.y+n.k*1.1,n.z),s=n.s*(n.p?1+Math.max(0,.5-n.k*3):1);c.globalAlpha=Math.min(1,(1-n.k)*2.2);c.font=`900 ${s}px "Alegreya Sans",sans-serif`;c.lineWidth=4;c.strokeStyle='#1a0f16';c.fillStyle=n.c;const hw=c.measureText(n.t).width/2+4,ax=Math.max(hw,Math.min(W-hw,a));c.strokeText(n.t,ax,b);c.fillText(n.t,ax,b)}c.globalAlpha=1}
V.info=()=>R.info.render;
V.center=(x,z)=>{view.x=x;view.z=z};
