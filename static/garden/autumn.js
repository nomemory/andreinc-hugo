import * as T from './three.js'

const {sin,cos,PI}=Math
const bark=new T.Color(0x221b22)
const palette=[0x8e3617,0xbf612a,0x75231a,0x91622f,0x622627,0xcd873b].map(c=>new T.Color(c))

// A folded blade with a hooked point. The two sides catch different amounts
// of light, so even the leaves seen edge-on have a distinct shape.
function batch(){
  const positions=[],colors=[],indices=[]
  function add(p,c,k){
    positions.push(p.x,p.y,p.z)
    colors.push(c.r*k,c.g*k,c.b*k)
  }
  function leaf(base,angle,drop,roll,length,c,k){
    const n=positions.length/3
    const axis=new T.Vector3(cos(angle),drop,sin(angle)).setLength(length)
    const span=new T.Vector3(-sin(angle),0,cos(angle)).applyAxisAngle(axis.clone().normalize(),roll)
    const fold=span.clone().cross(axis)
    function point(u,v,w,t){
      add(base.clone().addScaledVector(axis,u).addScaledVector(span,v*length).addScaledVector(fold,w),c,k*t)
    }
    point(0,0,0,.24)
    point(.32,-.24,.07,.63)
    point(.61,-.18,.11,.52)
    point(1,.035,-.16,.85)
    point(.58,.24,.055,.91)
    point(.36,.21,.08,1.16)
    point(.49,0,-.045,.62)
    for(let i=0;i<6;i++)indices.push(n+i,n+(i+1)%6,n+6)
  }
  function stick(a,b,r,s){
    const dir=b.clone().sub(a).normalize()
    const side=new T.Vector3(dir.z,0,-dir.x).normalize()
    const top=side.clone().cross(dir)
    const n=positions.length/3
    for(let i=0;i<3;i++){
      const d=side.clone().multiplyScalar(cos(i*2*PI/3)).addScaledVector(top,sin(i*2*PI/3))
      add(a.clone().addScaledVector(d,r),bark,.6+d.y*.45)
      add(b.clone().addScaledVector(d,s),bark,1+d.y*.65)
      const u=n+2*i,v=n+2*((i+1)%3)
      indices.push(u,u+1,v,v,u+1,v+1)
    }
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    return g
  }
  return {stick,leaf,geometry}
}

export function autumn(scene,trees,wrap){
  let seed=34167
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const clock={value:0}
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const canopy=material.clone()
  canopy.onBeforeCompile=shader=>{
    shader.uniforms.windTime=clock
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed = position;
      float breeze = sin(windTime*1.1 + position.z*.92 + position.x*.35);
      transformed.x += .048*breeze;
      transformed.y += .017*sin(2.7*windTime+position.x*2.7+position.z)*breeze;
    `)
  }
  const patches=new Map()
  for(const [x,z,r] of trees){
    const mask=r===1.15
    if(!mask&&rand()<.44)continue
    const cx=8*Math.floor(x/8)+4,cz=8*Math.floor(z/8)+4,key=cx+':'+cz
    if(!patches.has(key))patches.set(key,{cx,cz,...batch()})
    const patch=patches.get(key)
    const hue=Math.floor(rand()*palette.length)
    const start=mask ? (x<0?.93:2.26) : rand()*2*PI
    const count=mask?5:2+Math.floor(rand()*2)
    for(let i=0;i<count;i++){
      const angle=start+i*2.4
      const length=(mask?2.45:1.55)+rand()*.83
      const h=mask?2.83+i*.52:2.83+i*.74+rand()*1.85
      let a=new T.Vector3(x,h,z)
      for(let j=0;j<4;j++){
        const turn=angle+(rand()-.5)*.51
        const b=a.clone().add(new T.Vector3(cos(turn)*length/4,.35-j*.12+rand()*.22,sin(turn)*length/4))
        patch.stick(a,b,.061-j*.014,.047-j*.014)
        if(j>0)for(const side of [-1,1]){
          const bearing=turn+side*(.4+rand()*.91)
          let tip=a.clone().lerp(b,rand())
          const density=mask?7:4
          const reach=(.43+rand()*.53)/density
          for(let l=0;l<density;l++){
            const twist=bearing+.23*sin(l*2.8)
            const next=tip.clone().add(new T.Vector3(reach*cos(twist),reach*(.32-l/density+rand()*.28),reach*sin(twist)))
            const radius=.013*(1-l/density)
            patch.stick(tip,next,radius,Math.max(.002,radius-.013/density))
            if(rand()>.16){
              const hueIndex=rand()<.62?hue:Math.floor(rand()*palette.length)
              patch.leaf(next,bearing+(l%2?1:-1)*(.6+rand()),-.05-rand()*1.54,rand()*3,.11+rand()*.15,palette[hueIndex],(.23+rand()**2*.72)*(mask?1:.64))
            }
            tip=next
          }
        }
        a=b
      }
    }
  }
  for(const patch of patches.values()){
    patch.mesh=new T.Mesh(patch.geometry(),canopy)
    scene.add(patch.mesh)
  }

  // Each falling leaf follows its own drifting arc, settling briefly on
  // the ground before its next descent. All share one instanced draw.
  const blade=batch()
  blade.leaf(new T.Vector3(),0,0,0,1,new T.Color(0xffffff),1)
  const falling=new T.InstancedMesh(blade.geometry(),material,76)
  falling.instanceMatrix.setUsage(T.DynamicDrawUsage)
  falling.frustumCulled=false
  scene.add(falling)
  const drift=Array.from({length:falling.count},(_,i)=>{
    falling.setColorAt(i,palette[i%palette.length])
    return [rand()*48-24,rand()*48-24,rand()*19,.48+rand()*.47,.075+rand()*.105]
  })
  const obj=new T.Object3D()
  return (x,z,t)=>{
    clock.value=t
    for(const {cx,cz,mesh} of patches.values()){
      mesh.position.set(x+wrap(cx-x)-cx,0,z+wrap(cz-z)-cz)
    }
    for(let i=0;i<drift.length;i++){
      const [a,b,phase,speed,length]=drift[i]
      const age=(t*speed+phase)%8,u=Math.min(6.6,age)
      const sway=phase+u*3.6
      const dx=a+.29*u+.28*sin(sway),dz=b+.42*cos(.8*sway)
      obj.position.set(x+wrap(dx-x),.026+6.6-u+.09*sin(sway)*Math.min(1,6.6-u),z+wrap(dz-z))
      obj.rotation.set(sin(sway)*Math.min(1,6.6-u),phase+u*1.4,cos(sway)*.63*Math.min(1,6.6-u))
      obj.scale.setScalar(length*Math.min(1,(8-age)*2,age*2))
      obj.updateMatrix()
      falling.setMatrixAt(i,obj.matrix)
    }
    falling.instanceMatrix.needsUpdate=true
  }
}
