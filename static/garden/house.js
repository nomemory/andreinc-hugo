import * as T from './three.js';
import {creature} from './shadow.js';

// A band of moonlit woods reflected in the glass. The viewing ray moves
// across the skyline as you pass each bank of windows.
function skyline(){
  const c=document.createElement('canvas');
  c.width=2048;c.height=512;
  const g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#172a46');
  sky.addColorStop(.38,'#748eab');
  sky.addColorStop(.65,'#19263c');
  sky.addColorStop(1,'#03060a');
  g.fillStyle=sky;g.fillRect(0,0,2048,512);
  let seed=461;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function fork(x,y,a,l,d){
    const u=x+l*Math.sin(a),v=y-l*Math.cos(a);
    g.lineWidth=l*.096;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    if(d>0){
      fork(u,v,a+rand()*.84,l*.73,d-1);
      fork(u,v,a-rand()*.72,l*.79,d-1);
    }
  }
  for(let i=0;i<42;i++){
    g.strokeStyle=i<22?'#202d42':'#060914';
    fork(rand()*2048,415,rand()*.38-.19,49+rand()*83,6);
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;
  return map;
}

function reflectGlass(material,woods,visitor,side,width){
  material.onBeforeCompile=shader=>{
    shader.uniforms.woods={value:woods};
    shader.uniforms.apparition={value:visitor.map};
    shader.uniforms.visitor={value:visitor.state};
    shader.uniforms.wall={value:new T.Vector2(side,width)};
    shader.vertexShader='varying vec3 paneRay, paneNormal;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`
      #include <project_vertex>
      paneRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
      paneNormal=mat3(modelMatrix)*normal;
    `);
    shader.fragmentShader='varying vec3 paneRay, paneNormal; uniform sampler2D woods, apparition; uniform vec4 visitor; uniform vec2 wall;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 ray=normalize(paneRay);
      if(visitor.z>0. && wall.x==visitor.x){
        vec2 offset=vec2(dot(ray,vec3(paneNormal.z,0.,-paneNormal.x)),ray.y);
        vec2 p=(vMapUv-.5)*vec2(wall.y,4.)-vec2(visitor.y,0.);
        p+=offset*visitor.w/max(.45,abs(dot(ray,paneNormal)));
        vec2 coord=p*(.94+.23*visitor.w)/vec2(8.,4.)+.5;
        float edge=1.-smoothstep(.38,.5,max(abs(coord.x-.5),abs(coord.y-.5)));
        float shade=texture2D(apparition,coord).a*edge*visitor.z;
        diffuseColor.rgb+=vec3(.16,.085,.043)*exp(-.235*dot(p,p))*visitor.z;
        diffuseColor.rgb*=1.-.994*shade;
      }
      vec3 ref=reflect(ray,paneNormal);
      vec2 skyUV=vec2(atan(ref.z,ref.x)*.15915,.40+ref.y*.88);
      skyUV+=diffuseColor.rb*.045;
      float fresnel=pow(1.-abs(dot(ray,paneNormal)),4.);
      diffuseColor.rgb=diffuseColor.rgb*.76 + texture2D(woods,skyUV).rgb*(.12+.55*fresnel);
    `);
  };
}

function weathered(brick) {
  const c=document.createElement('canvas');
  c.width=768;c.height=256;
  const g=c.getContext('2d');
  let seed=769;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  g.fillStyle='#070913';g.fillRect(0,0,768,256);
  if(brick)for(let y=0;y<256;y+=32)for(let x=-(y%64);x<768;x+=96){
    g.fillStyle=['#202331','#171b28','#292430','#1e2130'][Math.floor(random()*4)];
    g.fillRect(x+1,y+1,94,30);
    g.fillStyle='#454153';g.fillRect(x+1,y+1,94,1);
  }
  for(let i=0;i<27000;i++){
    g.fillStyle=['#05040866','#0407166a','#69564129','#967e7914'][Math.floor(random()*4)];
    g.fillRect(random()*768,random()*256,random()*6,1+random()**6*28);
  }
  const stain=g.createLinearGradient(0,0,0,256);
  stain.addColorStop(0,'#03040acc');stain.addColorStop(.35,'#05061100');stain.addColorStop(1,'#01030aea');
  g.fillStyle=stain;g.fillRect(0,0,768,256);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;
  map.repeat.x=brick?4:1;
  map.anisotropy=4;
  return new T.MeshBasicMaterial({map});
}

// Paint the light behind each bank of glass, then the palms and wet panes.
function glazing(width, height, upper, seed) {
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const c = document.createElement('canvas');
  const w = c.width = width * 96, h = c.height = Math.round(height * 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#09122a';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  function light(x, y, radius, color) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(.38, color + '88');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
  }
  const sources = width===1 ? [[.51,'#849a6b']] : upper
    ? [[.12,'#946cd2'],[.56,'#006af0'],[.88,'#24369c']]
    : [[.05,'#7250b2'],[.14,'#005cdc'],[.29,'#c01038'],[.44,'#7954b2'],
       [.58,'#005fd9'],[.76,'#e10934'],[.97,'#153eb6']];
  for (const [x, color] of sources) {
    light(x*w,h*.78,h*.71,color);
    light(x*w,h*.86,h*.20,color);
    light(x*w,h*.28,h*.39,color);
  }
  ctx.globalCompositeOperation = 'source-over';
  const dim = ctx.createLinearGradient(0,0,0,h);
  dim.addColorStop(0,'#000619b0');
  dim.addColorStop(.36,'#05061b90');
  dim.addColorStop(.8,'#05061b22');
  dim.addColorStop(1,'#040716bb');
  ctx.fillStyle = dim;
  ctx.fillRect(0,0,w,h);

  for(let i=0; i<width*2.7; ++i) {
    ctx.save();
    ctx.translate(random()*w,h);
    ctx.rotate((random()-.5)*.8);
    ctx.filter = 'blur('+ (1+random()*3)+'px)';
    ctx.fillStyle = 'rgba(0,4,14,'+(.22+random()*.6)+')';
    const stem = h*(.12+random()*.72);
    ctx.fillRect(-2,-stem,4,stem);
    ctx.translate(0,-stem);
    ctx.beginPath();
    for(let j=0;j<12;j++) {
      ctx.save();
      ctx.rotate(random()*5-2.5);
      const len = 15+random()*76;
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(-15,-len*.7,15,-len);
      ctx.quadraticCurveTo(2,-len*.5,0,0);
      ctx.restore();
    }
    ctx.fill();
    ctx.restore();
  }

  // Layer coarse and fine grain for mist and condensation.
  for(const size of [38,11,3,1]) {
    const grain = document.createElement('canvas');
    grain.width = w/size; grain.height = h/size;
    const g = grain.getContext('2d');
    const data = g.createImageData(grain.width,grain.height);
    for(let i=0; i<data.data.length; i+=4) {
      data.data[i]=data.data[i+1]=data.data[i+2]=random()*255;
      data.data[i+3]=255;
    }
    g.putImageData(data,0,0);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha=.34;
    ctx.drawImage(grain,0,0,w,h);
  }
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<w*3;i++) {
    ctx.fillStyle=random()<.5?'#b6deff12':'#0205181f';
    ctx.fillRect(random()*w,random()*h,random()*2,Math.pow(random(),6)*80+1);
  }
  for(let x=0;x<w;x+=96) {
    for(let y=0;y<h;y+=96) {
      for(let j=0;j<68;j++){
        const u=x+random()*96;
        ctx.fillStyle=j%3?'#10090646':'#67543342';
        ctx.fillRect(u,y,1+random()*2,5+random()**4*60);
        const v=y+random()*96;
        ctx.fillStyle='#02030965';ctx.fillRect(u,v,1.3,1.9);
        ctx.fillStyle='#b8d5fa66';ctx.fillRect(u,v+1.6,1,.65);
      }
      ctx.fillStyle='rgba(2,7,21,'+random()*.46+')';
      ctx.fillRect(x,y,96,96);
      ctx.strokeStyle='#010413a0';
      ctx.lineWidth=5;
      ctx.strokeRect(x,y,96,96);
      ctx.strokeStyle='#b8daff4a';
      ctx.lineWidth=1;
      ctx.strokeRect(x+4,y+4,88,88);
      ctx.fillStyle='#06102c77';
      ctx.fillRect(x,y,96,7);
    }
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return new T.MeshBasicMaterial({map});
}

export function house() {
  const group = new T.Group();
  const box = new T.BoxGeometry();
  const woods=skyline();
  const visitor=creature();
  const iron = weathered(false);
  const edging = new T.MeshBasicMaterial({color:0x283154});
  const stone = weathered(true);
  const transforms = new Map();
  function beam(mat,x,y,z,w,h,d,angle=0) {
    const m=new T.Matrix4().makeRotationY(angle);
    m.multiply(new T.Matrix4().makeTranslation(x,y,z));
    m.scale(new T.Vector3(w,h,d));
    if(!transforms.has(mat)) transforms.set(mat,[]);
    transforms.get(mat).push(m);
  }
  beam(stone,0,.62,0,16,1.3,10);
  beam(iron,0,1.24,0,16.18,.18,10.18);

  function tier(width,depth,y,height,upper) {
    const top = y+height;
    const slope=upper ? .65 : 1;
    const inset=upper?2.9:1;
    for(let side=0;side<4;side++) {
      const angle=side*Math.PI/2;
      const w=side%2?depth:width, z=(side%2?width:depth)/2;
      const panes = glazing(w,height,upper,572+side);
      reflectGlass(panes,woods,visitor,upper?-2:side,w);
      const face=new T.Mesh(new T.PlaneGeometry(w,height),panes);
      face.rotation.y=angle;
      face.translateZ(z);
      face.position.y=y+height/2;
      group.add(face);
      for(let x=-w/2;x<=w/2;x++) {
        const post=x%2===0 ? .12 : .045;
        beam(iron,x,y+height/2,z,post,height,.13,angle);
        beam(edging,x-post*.36,y+height/2,z+.068,.014,height,.008,angle);
      }
      for(let r=0;r<=height;r++){
        const rail=(r===0||r===height) ? .15 : r===height-1 ? .105 : .045;
        beam(iron,0,y+r,z,w+.14,rail,.15,angle);
        beam(edging,0,y+r+rail/2,z+.075,w+.14,.016,.014,angle);
      }
      // Hipped roof with converging iron ribs.
      const roof = new T.BufferGeometry();
      const p=[],uv=[],ids=[];
      for(let i=0;i<=w;i++) {
        const x=i-w/2, xt=x*(1-2*inset/w);
        p.push(x,top,z,xt,top+slope,z-inset);
        uv.push(i/w,.2,i/w,1);
        if(i<w) {
          const k=2*i;
          ids.push(k,k+2,k+1,k+1,k+2,k+3);
        }
        const start = new T.Vector3(x,top,z);
        const end = new T.Vector3(xt,top+slope,z-inset);
        const m = new T.Matrix4().lookAt(start,end,new T.Vector3(0,1,0));
        m.setPosition(start.clone().lerp(end,.5));
        m.scale(new T.Vector3(.07,.08,start.distanceTo(end)));
        transforms.get(iron).push(m.premultiply(new T.Matrix4().makeRotationY(angle)));
      }
      roof.setAttribute('position',new T.Float32BufferAttribute(p,3));
      roof.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      roof.setIndex(ids);
      const roofMat=panes.clone();
      roofMat.color.setScalar(.23);
      const cap=new T.Mesh(roof,roofMat);
      cap.rotation.y=angle;
      group.add(cap);
    }
    beam(iron,0,top+slope,0,width-2*inset+.14,.14,depth-2*inset+.14);
  }
  tier(16,10,1.25,4,false);
  tier(8,6,6.25,3,true);

  beam(iron,0,1.4,5.15,2.4,2.8,.26);
  for(const x of [-.5,.5]){
    const frost=glazing(1,2,false,x<0?333:122);
    beam(frost,x,1.54,5.29,.91,2.16,.025);
    for(const dy of [.97,1.53,2.09]) beam(iron,x,dy,5.32,.93,.045,.04);
    beam(iron,x,1.54,5.32,.045,2.18,.04);
    beam(edging,x*.28,1.22,5.36,.05,.38,.08);
    for(const dy of [1.05,1.39])beam(edging,x*.28,dy,5.32,.08,.07,.11);
    for(const dx of [-.21,.21])beam(stone,x+dx,.23,5.28,.37,.31,.05);
  }
  beam(iron,0,2.83,5.43,2.82,.14,1.02);
  beam(edging,0,2.91,5.43,2.85,.03,1.04);
  for(const [mat,items] of transforms) {
    const mesh=new T.InstancedMesh(box,mat,items.length);
    items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    group.add(mesh);
  }

  const sick=glazing(1,1,false,337);
  sick.transparent=true;sick.depthWrite=false;
  sick.color.setRGB(1.65,1.52,.62);
  const signal=new T.Mesh(new T.PlaneGeometry(.92,.93),sick);
  signal.position.set(1.5,7.75,3.012);
  group.add(signal);

  group.userData.animate=(t,changed,camera)=>{
    visitor.update(t,group,camera)
    const phase=(t+17)%23;
    signal.material.opacity=(changed ? .99 : .67) * (phase>.52&&phase<.66 ? .11 : .95+.05*Math.sin(t*17));
  };
  group.userData.animate(0,false);
  return group;
}
