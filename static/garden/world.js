import {autumn} from "./autumn.js"
import {animal} from './flight.js'
import {nightSky,wetStone,thickets} from './night.js'
import {cat} from './cat.js'
import {dragon} from './dragon.js'
import * as T from './three.js'

export const size=48
const half=size/2,cell=size/6
const exhibits=[
  [cat,3.55,4.35,.88,1.55],
  [dragon,-7.7,-13.1,1.44,1.17],
  [tangled,10.6,2.2,1.25]
]
export const wrap=x=>x-size*Math.round(x/size)
export const faces=[
  ['blue',-3.1,8,0.78,0x378aff],['green',6,7,-.85,0x32ffe1],
  ['red',15,-3,-1.15,0xff293a],['gold',1,-18,2.7,0xffbd4e],
  ['left',-11,-6,1.9,0x8855ff],['right',-11,-8,1.25,0xff699c]
]
export const glass={x:2,z:-6,angle:-.34}
const {sin,cos,PI}=Math, tau=2*PI
let seed=867
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const pick=a=>a[Math.floor(rand()*a.length)]
export function local(x,z) {
  const dx=wrap(x-glass.x),dz=wrap(z-glass.z),a=glass.angle
  return [dx*cos(a)-dz*sin(a),dx*sin(a)+dz*cos(a)]
}
function texture(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}
const halo=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [offset,color] of [[0,'#fff'],[.15,'#ffffff95'],[.5,'#ffffff23'],[1,'#ffffff00']]) g.addColorStop(offset,color)
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function glow(parent,x,y,z,color,w,h,opacity){
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  s.position.set(x,y,z);s.scale.set(w,h,1);parent.add(s)
  return s
}
const pathX=z=>1.5*sin((z-10)*tau/size)
function distance(x,z){
  const ring=Math.abs(Math.hypot((x-2)*.8,z+6)-10.3)
  return Math.min(Math.abs(x-pathX(z)),ring,Math.abs(z-4-1.6*sin(x*tau/size)))
}
// Combine several scales of noise into wisps rather than a solid fog bank.
function vapour(){
  let state=684
  return texture(384,96,(ctx,w,h)=>{
    const noise=document.createElement('canvas'),source=noise.getContext('2d')
    for(let i=0;i<6;i++){
      noise.width=6<<i;noise.height=2<<i
      const pixels=source.createImageData(noise.width,noise.height)
      for(let j=0;j<pixels.data.length;j+=4){
        state=state*16807%2147483647
        pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=state%256
        pixels.data[j+3]=255
      }
      source.putImageData(pixels,0,0)
      ctx.globalAlpha=1/(1+i*1.4)
      ctx.drawImage(noise,0,0,w,h)
    }
    const image=ctx.getImageData(0,0,w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4
      const edge=sin(PI*x/w)*sin(PI*y/h)
      image.data[i+3]=Math.max(0,image.data[i]-46)*2*edge**1.65
      image.data[i]=image.data[i+1]=image.data[i+2]=255
    }
    ctx.putImageData(image,0,0)
  })
}

function ground(){
  const map=texture(2048,2048,(c,w)=>{
    c.fillStyle='#0a141b';c.fillRect(0,0,w,w)
    for(let i=0;i<95000;i++){
      c.fillStyle=pick(['#1a2830','#293142','#101721','#13222f','#172624'])
      c.fillRect(rand()*w,rand()*w,1+rand()*22,rand()*5)
    }
    for(let j=0;j<160;j++){
      const y=j*w/160
      for(let x=-10;x<w;){
        const width=10+rand()*23,d=distance(x*size/w-half,y*size/w-half)
        if(d<1.38+rand()*.45){
          c.fillStyle=pick(['#445063','#344559','#263243','#505568','#424e5a'])
          c.beginPath();c.roundRect(x,y,width-1,11+rand(),2);c.fill()
          c.fillStyle='#b8d5f54a';c.fillRect(x+2,y,width*.75,1)
          c.fillStyle='#061d344a';c.fillRect(x+3,y+rand()*9,width*.6,2)
        }
        x+=width
      }
    }
    for(let i=0;i<24000;i++){
      c.fillStyle=pick(['#080b1466','#e690411f','#131d2b88'])
      c.fillRect(rand()*w,rand()*w,rand()*6,1.6)
    }
    c.scale(w/size,w/size);c.translate(half,half)
    for(const [,x,z,,color] of [...faces,['',0,1,0,0xae3863],['',7,2,0,0x244fff]]){
      const g=c.createRadialGradient(x,z,0,x,z,5)
      g.addColorStop(0,'#'+color.toString(16)+'91');g.addColorStop(1,'transparent')
      c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(x-5,z-5,10,10)
    }
  })
  map.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(size,size,48,48),new T.MeshBasicMaterial({map}))
  wetStone(mesh.material,size)
  mesh.rotation.x=-PI/2
  return mesh
}

// Broken vertical strokes follow the taper of each branch.
const bark=texture(512,512,c=>{
  c.fillStyle='#8c8a9c'
  c.fillRect(0,0,512,512)
  for(let i=0;i<8500;i++){
    const x=rand()*512,y=rand()*612-100
    const l=rand()*rand()*140
    c.strokeStyle=pick(['#24172877','#08091488','#e1e4ff55','#19142388','#d1edff70'])
    c.lineWidth=.4+rand()**3*6
    c.beginPath()
    for(let v=0;v<=l;v+=3){
      const h=y+v
      c.lineTo(x+4*sin(h*.042+x*.05)+1.4*sin(h*.12)+rand()*2,h)
    }
    c.stroke()
  }
  for(let j=0;j<8000;j++){
    c.fillStyle=pick(['#08071555','#cee7fd44'])
    c.fillRect(rand()*512,rand()*512,rand()*3,rand()*5)
  }
  c.fillStyle='white';c.fillRect(0,0,10,10)
})
bark.wrapS=bark.wrapT=T.RepeatWrapping
seed=867

// Batch the hand-coloured facets of trunks, branches and leaves by patch.
function patch(){
  const xyz=[],rgb=[],indices=[],uv=[]
  function vertex(x,y,z,color,u=.01,v=.99){
    uv.push(u,v)
    xyz.push(x,y,z);rgb.push(color.r,color.g,color.b)
  }
  function limb(x,y,z,r,dx,dy,dz,r2,depth,tint){
    const n=r>.18?10:4, start=xyz.length/3
    for(let i=0;i<=n;i++){
      const angle=i*tau/n, u=sin(angle),v=cos(angle)
      const shade=new T.Color(tint).multiplyScalar((.006+rand()*.049)*(u+.95)**2)
      shade.add(new T.Color(pick([0x080911,0x141526,0x100f19])))
      vertex(x+r*u,y,z+r*v,shade,i/n,y*.48)
      vertex(x+dx+r2*u,y+dy,z+dz+r2*v,shade,i/n,(y+dy)*.48)
      if(i===n)break
      const a=start+2*i,b=a+2
      indices.push(a,b,a+1,b,b+1,a+1)
    }
    if(depth>0) for(let j=0;j<2;j++){
      const a=rand()*tau
      limb(x+dx,y+dy,z+dz,r2,dx*.64+cos(a)*dy*.65,dy*(.44+rand()*.51),dz*.64+sin(a)*dy*.65,r2*.53,depth-1,tint)
    }
  }
  function tree(x,z,r,tint){
    let u=x,v=z,y=0
    for(let i=0;i<6;i++){
      const a=i+rand(),d=1.2+rand()
      limb(x,-.1,z,r*.52,d*sin(a),.25,d*cos(a),.03,0,tint)
    }
    for(let i=0;i<7;i++){
      const dx=(rand()-.5)*(i?1.1:.15),dz=(rand()-.5)*(i?1.1:.15),h=1.7+rand()*.9
      limb(u,y,v,r,dx,h,dz,r*.79,0,tint)
      y+=h;u+=dx;v+=dz;r*=.79
      if(i>=1){
        const a=rand()*tau
        limb(u,y,v,r*.67,2*sin(a),1.2+rand()*1.7,2*cos(a),r*.36,3,tint)
      }
    }
  }
  function bush(x,y,z,r,tint,count){
    for(let i=0;i<count;i++){
      const a=rand()*tau,b=rand(),u=sin(a),v=cos(a),l=b*r*.79
      const col=new T.Color(tint).multiplyScalar(.03+rand()**3*.72)
      const h=r*(.2+.65*rand())*(1-b*.56),w=r*(.015+.07*rand()),k=xyz.length/3
      vertex(x+u*l*.66,y,z+v*l*.66,col.clone().multiplyScalar(.14))
      vertex(x+u*l+w*v,y+h*.68,z+v*l-w*u,col)
      vertex(x+u*l*1.35,y+h,z+v*l*1.35,col)
      vertex(x+u*l-w*v,y+h*.68,z+v*l+w*u,col.clone().multiplyScalar(.48))
      indices.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  function flowers(x,z,h,tint){
    for(let i=0;i<8;i++){
      const a=i*2.4, u=x+.19*sin(a),v=z+.19*cos(a)
      const y=h*(.68+.26*cos(a*3))
      const stem=new T.Color(0x295449)
      const k=xyz.length/3
      vertex(x,0,z,stem);vertex(u-.01,y,v,stem);vertex(u+.01,y,v+.01,stem)
      indices.push(k,k+1,k+2)
      for(let j=0;j<6;j++){
        const w=j*2.4,b=y-j*.031,s=.04*sin(w),d=.04*cos(w),n=xyz.length/3
        const hue=new T.Color(tint).multiplyScalar(.95-.12*j)
        vertex(u,b-.04,v,stem)
        vertex(u+s-d*.7,b+.02,v+d+s*.7,hue)
        vertex(u+s+d*.7,b+.03,v+d-s*.7,hue)
        indices.push(n,n+1,n+2)
      }
    }
  }
  function mesh(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(indices)
    return new T.Mesh(geo,new T.MeshBasicMaterial({map:bark,side:T.DoubleSide,vertexColors:true}))
  }
  return {tree,bush,flowers,mesh}
}
// Curving strands of pin lights, after the tangled branches in the article.
function tangled(){
  const group=new T.Group(),points=[],colors=[],wire=[]
  const violet=new T.Color(0x9d58ec),ice=new T.Color(0xafd9ff)
  for(let i=0;i<34;i++){
    const a=rand()*tau,l=.4+rand(),h=1.35+rand()*.63
    const light=rand()<.4?violet:ice
    for(let j=0;j<=42;j++){
      const t=j/42,r=t*l+.1*sin(t*9+i)
      const x=r*cos(a)+.045*sin(t*18),y=.09+h*(1-t**3)+.19*sin(i+5*t),z=r*sin(a)
      if(j>0)wire.push(x,y,z)
      if(j<42)wire.push(x,y,z)
      if(rand()>.36){
        points.push(x,y,z)
        colors.push(light.r,light.g,light.b)
      }
    }
  }
  const geo=new T.BufferGeometry(),lines=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  lines.setAttribute('position',new T.Float32BufferAttribute(wire,3))
  const bulbs=new T.PointsMaterial({vertexColors:true,size:.07,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  group.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0x241e31})),new T.Points(geo,bulbs))
  glow(group,0,1,0,0x8855ff,5,4,.23)
  group.userData.animate=t=>bulbs.opacity=.76+.13*sin(t*2.7)+.09*sin(t*8)
  return group
}

export function landscape(scene){
  const dome=nightSky(),land=ground(),trees=[],chunks=[],mist=[],wisps=vapour()
  scene.add(dome)
  for(let ix=-half;ix<half;ix+=cell)for(let iz=-half;iz<half;iz+=cell){
    const p=patch()
    for(const [,x,z,,tint] of faces){
      if(x<ix||x>=ix+cell||z<iz||z>=iz+cell)continue
      p.tree(x,z,.69,tint);trees.push([x,z,1.15])
      for(let j=0;j<36;j++){
        const a=j*.34
        p.bush(x+.57*sin(a),j*.12,z+.57*cos(a),.35,0x216064,10)
      }
    }
    for(let i=0;i<80;i++){
      const x=ix+rand()*cell,z=iz+rand()*cell,[u,v]=local(x,z)
      if(Math.abs(u)<8.6&&Math.abs(v)<5.5||distance(x,z)<1.55)continue
      if(exhibits.some(([,a,b,r,space=0])=>Math.hypot(x-a,z-b)<r+.6+space))continue
      const tint=pick([0x542a17,0x743f1e,0x59311b,0x594222,0x48212a])
      if(i<9 && !faces.some(([,a,b])=>Math.hypot(x-a,z-b)<(a===-11?3.8:2.6)) && !(z>0&&z<16&&x>-4&&x<8)){
        const r=.18+rand()*.44
        p.tree(x,z,r,tint);trees.push([x,z,r+.21])
        p.bush(x,5+rand()*5,z,1.3,tint,100)
      }else p.bush(x,0,z,.14+rand()**4*1.6,tint,21)
    }
    for(let j=0;j<40;j++){
      const x=ix+cell/2+3.9*sin(j*6.12+ix),z=iz+cell/2+3.9*cos(j*2.41+iz)
      const [u,v]=local(x,z)
      if(distance(x,z)>1.45&&distance(x,z)<2.7&&(Math.abs(u)>8.1||Math.abs(v)>5.1))
        p.flowers(x,z,.51+.27*cos(j),j%3?0x733e21:0x824119)
    }
    chunks.push([p.mesh(),ix+cell/2,iz+cell/2])
    const fog=glow(scene,ix+cell/2,.4,iz+cell/2,0xadc2c9,18,2.7,.4)
    fog.material.map=wisps
    fog.material.fog=false
    mist.push([fog,ix+cell/2,iz+cell/2])
  }
  for(const [mesh] of chunks)scene.add(mesh)
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    const g=land.clone();g.position.set(x*size,0,z*size);scene.add(g)
  }
  // Shade the bases of trees and break up the paving with fallen leaves.
  const floor=land.material.map.image,c=floor.getContext('2d')
  c.globalCompositeOperation='source-over'
  for(const [x,z,r] of trees){
    const g=c.createRadialGradient(x,z,0,x,z,r*3.6)
    g.addColorStop(0,'#00020aff');g.addColorStop(.35,'#00020aab');g.addColorStop(1,'#00020a00')
    c.fillStyle=g;c.fillRect(x-4*r,z-4*r,r*8,r*8)
  }
  for(let i=0;i<9000;i++){
    const x=rand()*size-half,z=rand()*size-half
    c.fillStyle=pick(['#09091bbb','#452338ab','#a68d5888','#333453bb'])
    c.beginPath();c.ellipse(x,z,.035,.11,rand()*tau,0,tau);c.fill()
  }
  // Fallen leaves collect in drifts along the edges of the paving.
  const fallen=['#7b2c10','#b6531e','#753215','#c78832','#8e4517','#ba3717','#48311e']
  c.save()
  const leaf=new Path2D('M0 5 L-1 2 L-5 1 L-3 0 L-5 -3 L-1 -2 L0 -6 L2 -2 L4 -3 L3 0 L5 1 L1 3 Z')
  for(let i=0;i<49000;i++){
    const x=rand()*size-half,z=rand()*size-half
    const d=distance(x,z)
    const pile=.5+.24*sin(x*2+z)+.26*cos(z*3-x)
    if(d<1.17&&rand()>.09||d>2.65&&rand()>.36||rand()>pile+.12)continue
    c.save()
    c.translate(x,z);c.rotate(rand()*tau)
    const r=.009+rand()*.015
    c.scale(r*.9,r)
    c.fillStyle=pick(fallen)
    c.fill(leaf)
    c.fillStyle='#160b0699';c.fillRect(0,-3,.45,10)
    c.restore()
  }
  c.restore()
  // The four hanging moons in the last photograph mark the far path.
  const foliage=thickets(trees,wrap)
  scene.add(foliage.mesh)
  const leaves=autumn(scene,trees,wrap)
  const installations=exhibits.map(([make,x,z,r])=>{
    const model=make()
    if(make===dragon){
      glow(model,0,.14,0,0xff6824,4,.85,.39)
      glow(model,.3,1.93,.36,0xff8430,3.8,3.5,.18)
    }
    scene.add(model)
    const collider=[x,z,r]
    trees.push(collider)
    if(make!==tangled)return animal(model,collider,trees,wrap,local,make===cat)
    return ({position},t)=>{
      model.position.set(position.x+wrap(x-position.x),0,position.z+wrap(z-position.z))
      model.userData.animate(t)
    }
  })
  const lanterns=new T.Group()
  const pinpoints=[]
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.48,y=3.9+.55*cos(i*2),r=.32+.14*(i%2)
    for(let j=0;j<320;j++){
      const v=rand()*2-1,a=rand()*tau,d=Math.sqrt(1-v*v)*r
      pinpoints.push(x+cos(a)*d,y+v*r,sin(a)*d)
    }
    const cord=new T.Mesh(new T.CylinderGeometry(.008,.008,8,4),new T.MeshBasicMaterial({color:0x101324}))
    cord.position.set(x,y+4,0)
    lanterns.add(cord)
    glow(lanterns,x,y,0,0xb7c9c4,r*7,r*7,.28)
  }
  const beads=new T.BufferGeometry()
  beads.setAttribute('position',new T.Float32BufferAttribute(pinpoints,3))
  lanterns.add(new T.Points(beads,new T.PointsMaterial({color:0xffffff,size:.075,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
  scene.add(lanterns)
  const pos=[]
  for(let i=0;i<1600;i++)pos.push(rand()*size-half,rand()**2*9,rand()*size-half)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const motes=new T.Points(geom,new T.PointsMaterial({color:0xc2cec7,size:.052,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  // Move individual fireflies across the seam with their surroundings.
  motes.frustumCulled=false
  motes.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vec2 offset = modelMatrix[3].xz - cameraPosition.xz;
      transformed.xz -= ${size}.0 * floor((position.xz + offset) / ${size}.0 + 0.5);
    `)
  }
  scene.add(motes)
  return {trees,reduceDetail(){
    geom.setDrawRange(0,700)
    mist.forEach(([sprite],i)=>{if(i%3===0)sprite.visible=false})
  },update(camera,t){
    const {x,z}=camera.position
    leaves(x,z,t)
    for(const update of installations)update(camera,t)
    lanterns.position.set(x+wrap(-x),0,z+wrap(19-z))
    foliage.move(x,z)
    dome.material.uniforms.time.value=t
    dome.position.copy(camera.position)
    for(const [m,u,v] of chunks){
      m.position.set(x+wrap(u-x)-u,0,z+wrap(v-z)-v)
      m.visible=Math.hypot(wrap(u-x),wrap(v-z))<26
    }
    for(const [s,u,v] of mist){
      const dx=wrap(u-x+2.7*sin(t*.115+v)),dz=wrap(v-z+sin(t*.07+u))
      s.position.set(x+dx,.76+.29*sin(t*.34+u),z+dz)
      s.material.opacity=.48*T.MathUtils.smoothstep(Math.hypot(dx,dz),1,4)*(1-T.MathUtils.smoothstep(Math.hypot(dx,dz),14,20))
    }
    motes.position.set(.4*sin(t*.4),.15*cos(t*.53),.45*cos(t*.3))
  }}
}
