import * as T from './vendor/three.module.js';

// Katmanlar ortak geometri kullanır. Uzak orman, çiçekler ve sokak lambaları toplu çizilir.
export function garden({world,scene,sun,hemi,ground,lawn,plaza,asphalt,walkMat,crowns,treeSpots,
  rnd,light,reduced,tiles,canvasTex,blk,mat,add}) {
  const obj=new T.Object3D(), tint=new T.Color();
  function batch(geo,material,items) {
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach(([x,y,z,w,h,d,color,angle=0],i)=>{
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,angle,0);obj.updateMatrix();
      mesh.setMatrixAt(i,obj.matrix);
      if(color)mesh.setColorAt(i,tint.set(color));
    });
    world.add(mesh);return mesh;
  }
  const pebble=new T.IcosahedronGeometry(1,1), foliage=new T.MeshStandardMaterial({flatShading:true});
  const forest=[],blossoms=[],lights=[],posts=[],windows=[],stripes=[];
  for(let i=0;i<(light?165:410);i++){
    const a=rnd()*Math.PI*2,r=54+rnd()*52,x=r*Math.cos(a),z=r*Math.sin(a);
    const s=2+rnd()*5;
    forest.push([x,.6*s,z,s,s*(.8+rnd()),s,['#267361','#518952','#81ac56','#387e66'][i%4]]);
  }
  for(const [x,z,s] of treeSpots) {
    forest.push([x+.65*s,2.1*s,z+.4*s,s,1.12*s,s,'#72a94d']);
    forest.push([x-.8*s,2.15*s,z-.15*s,.88*s,s,s,'#478551']);
  }
  batch(pebble,foliage,forest);
  for(const side of [-1,1]) for(const end of [-1,1]){
    for(let j=0;j<26;j++){
      const x=side*(3+j*.32),z=end*(12.5+.35*Math.sin(j*.3));
      blossoms.push([x,.22,z,.33,.24,.42,'#34774c']);
      for(let k=0;k<3;k++)blossoms.push([x+rnd()*.25,.43+rnd()*.08,z+rnd()*.42-.2,.095,.09,.1,
        ['#ffca31','#ff7876','#fff7e3'][j%3]]);
    }
    for(let j=0;j<5;j++){
      const t=side*(j-2)*.62;
      if(side===1){
        stripes.push([t,.031,end*30.4,.29,.01,2.9]);
        stripes.push([end*30.4,.031,t,2.9,.01,.29]);
      }
    }
  }
  batch(new T.BoxGeometry(),mat('#fff7df'),stripes);
  batch(new T.IcosahedronGeometry(1,0),foliage,blossoms);
  const lamp=new T.MeshBasicMaterial({color:'#fff2bd'});
  const lit=new T.MeshBasicMaterial({color:'#ffd779'});
  const halos=[];
  for(let i=0;i<4;i++)for(let j=-2;j<=2;j++){
    const x=i%2?j*5:(i===0?13.4:-13.4),z=i%2?(i===1?13.4:-13.4):j*5;
    posts.push([x,.97,z,.075,1.94,.075]);
    lights.push([x,2,z,.19,.25,.19]);
    halos.push([x,.067,z,1.95,1,1.95]);
  }
  batch(new T.BoxGeometry(),mat('#254459'),posts);
  batch(pebble,lamp,lights);
  const glow=canvasTex(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff3ac');g.addColorStop(1,'#ffc55a00');c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const pools=batch(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),halos);
  for(let j=-18;j<=18;j++) for(let f=0;f<3;f++) {
    if(j%4===0||Math.abs(j)<4)continue;
    windows.push([j*1.6,1.1+f*2.1,-40.96,.56,1.03,.04]);
  }
  const panes=batch(new T.BoxGeometry(),lit,windows);
  // İnce çim dokusu, iki ölçekte tekrar eder.
  for(const [m,n] of [[ground.material,42],[lawn.material,5],[plaza.material,9]]){
    m.map=canvasTex(256,256,c=>{
      c.fillStyle='#fafbf2';c.fillRect(0,0,256,256);
      for(let i=0;i<4800;i++){
        c.fillStyle=i%2?'#73856630':'#ffffff66';
        c.fillRect(rnd()*256,rnd()*256,1+rnd()*3,1+rnd()*5);
      }
    });
    m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.repeat.set(n,n);
  }
  const clouds=[];
  for(let i=0;i<22;i++) {
    const a=i*2.4,r=94+rnd()*48;
    for(let j=-2;j<=2;j++)clouds.push([Math.cos(a)*r+j*4,12+i%4*3,Math.sin(a)*r,6,5-Math.abs(j)*1.6,5]);
  }
  const skyPuffs=batch(pebble,mat('#fff8ea'),clouds);
  const drops=new Float32Array((light?450:1250)*6);
  for(let i=0;i<drops.length;i+=6){
    drops[i]=rnd()*62-31;drops[i+1]=rnd()*21;drops[i+2]=rnd()*62-31;
    drops[i+3]=drops[i]+.12;drops[i+4]=drops[i+1]+.62;drops[i+5]=drops[i+2];
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(drops,3));
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:'#cbeaff',transparent:true,opacity:.52,depthWrite:false}));
  world.add(rain);
  const cats=['#e88537','#334054','#f7e5c5'].map((color,k)=>{
    const g=new T.Group(),fur=mat(color);
    world.add(g);g.position.set(5.4*Math.cos(k*2.1),.06,5.4*Math.sin(k*2.1)-1.2);
    function oval(x,y,z,a,b,c,m=fur){
      const e=add(g,pebble,m,x,y,z);e.scale.set(a,b,c);return e;
    }
    oval(0,.25,0,.17,.16,.32);oval(0,.43,.26,.21,.2,.19);
    const feet=[];
    for(const side of [-1,1]){
      add(g,new T.ConeGeometry(.084,.18,4),fur,side*.119,.615,.258);
      oval(side*.082,.47,.43,.036,.037,.028,mat('#15192b'));
      for(const z of [-.18,.18])feet.push(oval(side*.09,.11,z,.055,.126,.055));
    }
    const tail=oval(0,.39,-.34,.047,.245,.047);tail.rotation.x=-.46;
    g.scale.setScalar(1.28);
    return {g,feet,tail,k};
  });
  const looks={
    Sabah:['#fff0ca','#def6ff','#b1dcf3',2.68,1.62],
    Öğle:['#fffbe9','#cceaff','#80cafa',3.05,1.65],
    'Gün batımı':['#ff9556','#ffdbcb','#ffac83',2.85,1.29],
    Gece:['#87aaff','#93aafa','#152546',.59,.86]
  };
  const reflected=halos.map(([x,y,z])=>[x,y+.003,z+.48,.39,1,1.26]);
  const streaks=batch(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),reflected);
  const glazing=new Set();
  let warmth=0;
  function register(building){
    building.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of [o.material].flat()){
        if(m.emissive && /^(Acik )?Cam$|Isik/.test(m.name)){
          glazing.add(m);m.emissive.set('#ffb455');m.emissiveIntensity=warmth;
        }
      }
    });
  }
  const sky=scene.background;
  let current='',exam=false;
  const lib=tiles.find(t=>/Kütüphane/.test(t.sq.name));
  function set({period,rain:wet,exam:busy}){
    exam=busy;
    if(current===period+wet)return;
    current=period+wet;
    const [key,ambient,bg,power,fill]=looks[period], night=period==='Gece', dusk=period==='Gün batımı';
    sun.color.set(wet?'#b7ccdf':key);sun.intensity=power*(wet?.58:1);
    hemi.color.set(ambient);hemi.intensity=fill;
    scene.fog.color.set(wet?'#728ba7':bg);
    scene.background=night||dusk||wet?scene.fog.color:sky;
    rain.visible=wet;
    asphalt.roughness=wet?.09:.9;walkMat.roughness=wet?.14:.89;
    asphalt.color.set(wet?'#304054':'#536074');
    pools.material.opacity=night?.78:dusk?.4:wet?.22:0;
    panes.visible=night||dusk;
    warmth=night?1.12:dusk?.64:0;
    for(const m of glazing)m.emissiveIntensity=warmth;
    streaks.visible=wet;streaks.material.opacity=night?.65:.33;
    for(const t of tiles){
      t.labelMat.emissiveMap=t.labelMat.map;
      t.labelMat.emissive.set('#fff3db');t.baseGlow=t.labelMat.emissiveIntensity=night?.48:dusk?.16:0;
      t.labelMat.needsUpdate=true;
    }
  }
  function frame(dt,clock) {
    if(reduced)return;
    if(streaks.visible)streaks.material.opacity=.48+.095*Math.sin(clock*9);
    skyPuffs.rotation.y=clock*.005;
    if(rain.visible){
      for(let i=1;i<drops.length;i+=6){
        drops[i]=(drops[i]+21-dt*16)%21;drops[i+3]=drops[i]+.62;
      }
      geo.attributes.position.needsUpdate=true;
    }
    cats.forEach(({g,k,feet,tail})=>{
      const a=clock*.21+k*2.1;
      g.position.set(Math.cos(a)*5.45,.06,Math.sin(a)*5.45-1.2);
      g.rotation.y=-a;tail.rotation.z=.38*Math.sin(clock*4+k);
      feet.forEach((foot,i)=>foot.rotation.x=Math.sin(clock*9+(i===1||i===2?Math.PI:0))*.55);
    });
    if(Math.floor(clock*15)!==Math.floor((clock-dt)*15)){
      treeSpots.forEach(([x,z,s],i)=>{
        obj.position.set(x+.095*Math.sin(clock*1.9+x),2.5*s,z);
        obj.rotation.set(0,i,.04*Math.sin(clock*2+z));obj.scale.set(s,s*1.15,s);obj.updateMatrix();
        crowns.setMatrixAt(i,obj.matrix);
      });crowns.instanceMatrix.needsUpdate=true;
    }
  }
  return {frame,set,register,get queue(){return exam&&lib?lib.f:null;}};
}
