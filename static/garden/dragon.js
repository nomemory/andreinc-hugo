import * as T from './three.js'

// Stitched silk over bent wire. Batch all the lantern panels and ribs separately.
export function dragon(){
  const group=new T.Group(), xyz=[], rgb=[], faces=[], seams=[]
  const amber=0xe9952c, vermilion=0xa01e15, silk=0xd69260, jade=0x185155
  const ivory=0xffdb94, dark=0x190f11
  const V=T.Vector3, tau=Math.PI*2
  const joints=[]
  let joint=0
  function panel(tint,rows,cols,rib,hoop,point){
    const base=xyz.length/3, color=new T.Color(tint)
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const k=base+i*(cols+1)+j, prev=k-cols-1
      const [p,shade]=point(i/rows,j*tau/cols)
      joints.push(joint)
      xyz.push(...p.toArray())
      const light=shade*(.96+.04*Math.sin(i*42+j*89))
      rgb.push(color.r*light,color.g*light,color.b*light)
      if(i && j)faces.push(prev-1,k-1,k,prev-1,k,prev)
      if(i && j<cols && j%rib===0)seams.push(prev,k)
      if(j && i%hoop===0)seams.push(k-1,k)
    }
  }
  function bulb(tint,x,y,z,w,h,d,angle=0,rib=4){
    const axis=new V(0,0,1)
    panel(tint,16,24,rib,8,(u,a)=>{
      const s=Math.sin(Math.PI*u)
      const p=new V(w*s*Math.sin(a),-h*Math.cos(Math.PI*u),d*s*Math.cos(a))
      return [p.applyAxisAngle(axis,angle).add(new V(x,y,z)),.22+.78*s*(.42+.58*Math.abs(Math.cos(a)))]
    })
  }
  function curve(tint,points,start,end=0,n=16){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    const {normals,binormals}=path.computeFrenetFrames(n,false)
    const centers=path.getSpacedPoints(n)
    panel(tint,n,12,4,8,(u,a)=>{
      const i=Math.round(u*n), r=start+(end-start)*u
      const radial=normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(binormals[i],Math.sin(a))
      const p=centers[i].clone().addScaledVector(radial,r)
      return [p,(.21+.68*Math.abs(radial.z))]
    })
  }

  joint=1
  const X=.29
  bulb(vermilion,X,1.89,-.12,.544,.54,.39)
  bulb(silk,X,1.84,.13,.477,.44,.397)
  bulb(0x71190d,X,1.729,.5,.443,.218,.173)
  bulb(0xff7623,X,1.71,.586,.32,.115,.117)
  joint=2
  bulb(silk,X,1.535,.491,.422,.116,.308)
  joint=1
  bulb(silk,X,1.886,.52,.426,.15,.31)
  joint=2
  curve(jade,[[X,1.5,.57],[X,1.342,.589],[X-.06,1.217,.52]],.085)
  for(const s of [-1,1]){
    joint=1
    const path=pts=>pts.map(([x,y,z])=>[X+s*x,y,z])
    const cx=X+s*.26
    curve(amber,path([[.32,2.19,0],[.57,2.22,-.133],[.68,2.43,-.15],[.584,2.588,-.066]]),.115)
    for(let j=0;j<4;j++){
      const y=1.55+j*.107
      curve(amber,path([[.393,y,.19],[.548,y+.049,.156],[.7-j*.013,y+.052*j,.034]]),.079)
    }
    bulb(jade,cx,2.083,.388,.184,.146,.094,s*.23)
    bulb(ivory,cx,2.083,.417,.159,.119,.099,s*.23)
    joint=3
    bulb(0xb7560b,cx-s*.021,2.076,.496,.09,.092,.04)
    bulb(dark,cx-s*.021,2.076,.524,.028,.074,.019)
    bulb(0xfff8d7,cx-s*.021+.021,2.11,.547,.016,.018,.012)
    joint=1
    curve(amber,path([[.105,2.16,.486],[.31,2.224,.411],[.492,2.31,.307],[.43,2.5,.215]]),.083)
    curve(amber,path([[.21,2.218,.351],[.269,2.383,.29],[.195,2.55,.29]]),.089)
    bulb(0xbb6119,X+s*.091,2.008,.718,.127,.095,.133,-s*.44)
    bulb(dark,X+s*.104,2.026,.829,.057,.032,.02,-s*.44)
    curve(jade,path([[0,1.809,.807],[.25,1.797,.754],[.396,1.75,.565],[.448,1.733,.343],[.51,1.84,.305],[.484,1.916,.282]]),.022,.013)
    joint=2
    curve(jade,path([[0,1.616,.777],[.28,1.606,.72],[.41,1.64,.528],[.448,1.733,.343]]),.021,.014)
    joint=1
    curve(ivory,path([[.27,1.818,.734],[.271,1.736,.747],[.258,1.666,.742]]),.04)
    joint=2
    curve(ivory,path([[.171,1.59,.738],[.179,1.639,.748],[.18,1.68,.735]]),.027)
    joint=1
    curve(0xcd812e,path([[.121,2.024,.817],[.353,2.28,.678],[.746,2.087,.518],[.851,2.292,.417],[.821,2.48,.438]]),.009,.003,32)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(faces)
  const paper=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
  const head=new T.Group()
  group.add(head)
  head.add(new T.Mesh(geo,paper))
  const wire=new T.BufferGeometry()
  wire.setAttribute('position',geo.attributes.position)
  wire.setIndex(seams)
  head.add(new T.LineSegments(wire,new T.LineBasicMaterial({color:0x160b09,transparent:true,opacity:.62})))
  // The head and jaw keep their shape while the spine bends underneath.
  const clock={value:0},alert={value:0},yaw={value:0}
  const jointIndex=new T.Float32BufferAttribute(joints,1)
  for(const mesh of head.children){
    mesh.geometry.setAttribute('dragonJoint',jointIndex)
    mesh.material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{dragonTime:clock,dragonAlert:alert,dragonYaw:yaw})
      shader.vertexShader=`
        attribute float dragonJoint;
        uniform float dragonTime, dragonAlert, dragonYaw;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        if(dragonJoint==2.){
          vec2 hinge=vec2(1.73,.34);
          float gape=.03+.25*pow(.5+.5*sin(1.04*dragonTime),9.)*(1.-dragonAlert);
          float c=cos(gape),s=sin(gape);
          transformed.yz=hinge+mat2(c,s,-s,c)*(position.yz-hinge);
        }else if(dragonJoint==3.){
          float glance=.036*clamp(4.*sin(1.51*dragonTime),-1.,1.);
          transformed.x+=mix(glance,.021*sin(dragonYaw),dragonAlert);
        }
        transformed-=vec3(.29,1.89,0.);
      `)
    }
    mesh.frustumCulled=false
  }

  const bend=spine(group)
  let previous,phase=0,height=1.53
  group.userData.animate=(t,walking,speed,watch,gaze,dx,dz)=>{
    const dt=T.MathUtils.clamp(t-(previous??t),0,.1)
    previous=t
    clock.value=t
    alert.value=watch
    const sprint=T.MathUtils.smoothstep(speed,1,7)
    phase+=dt*(.85+1.6*speed)*(1-watch)
    height+=((1.53+.31*watch-.68*sprint)-height)*(1-Math.exp(-dt*8))
    if(Math.abs(gaze)>2.58&&Math.abs(yaw.value)>.9)gaze=Math.sign(yaw.value)*Math.abs(gaze)
    yaw.value+=T.MathUtils.clamp(T.MathUtils.clamp(gaze,-1.47,1.47)-yaw.value,-dt*5.6,dt*5.6)
    head.rotation.set(.05+.09*sprint-.04*watch,
      watch*yaw.value+(1-watch)*.25*Math.cos(phase),.055*Math.sin(phase),'YXZ')
    head.position.set(.19*Math.sin(phase),height+.04*Math.cos(phase),.06+.28*sprint)
    bend(group.rotation.y,dx,dz,phase,head.position)
    paper.color.setScalar(.87+.076*Math.sin(t*1.52)+.017*Math.sin(t*7))
  }
  return group
}

// A chain of short links follows the actual route in world space. Turning
// the head in place leaves the tail behind, even at a garden wrap point.
function spine(group){
  const count=84,sides=16,step=.059
  const links=Array.from({length:count+1},()=>new T.Vector3())
  const centers=links.map(()=>new T.Vector3())
  const surface=new T.BufferGeometry(),frame=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(links.length*sides*3),3)
  position.setUsage(T.DynamicDrawUsage)
  const rgb=[],faces=[],wire=[]
  for(let i=0;i<=count;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    const color=new T.Color(j>=6&&j<=10?0xe5a859:j===0?0xc93716:0xb75819)
    color.multiplyScalar((.58+.32*Math.cos(j*Math.PI/8))*(i%4===0?.73:1))
    rgb.push(color.r,color.g,color.b)
    if(i>0){
      faces.push(a-sides,b-sides,b,a-sides,b,a)
      if(j%4===0)wire.push(a-sides,a)
    }
    if(i%3===0)wire.push(a,b)
  }
  surface.setAttribute('position',position)
  surface.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  surface.setIndex(faces)
  frame.setAttribute('position',position)
  frame.setIndex(wire)
  const body=new T.Mesh(surface,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  const ribs=new T.LineSegments(frame,new T.LineBasicMaterial({color:0x47180c}))
  body.frustumCulled=ribs.frustumCulled=false
  group.add(body,ribs)
  const tangent=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  let initialized=false
  return (angle,dx=0,dz=0,phase,head)=>{
    const s=Math.sin(angle),c=Math.cos(angle)
    // Split large strides so rapid escapes preserve the curvature of turns.
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/step))
    for(let n=0;n<steps;n++){
      for(let i=1;i<=count;i++){
        const point=links[i],prev=links[i-1]
        if(!initialized)point.set(-s*step*i,0,-c*step*i)
        point.x-=dx/steps
        point.z-=dz/steps
        point.sub(prev).setLength(step).add(prev)
      }
      initialized=true
    }
    for(let i=0;i<=count;i++){
      const u=i/count,p=links[i],a=links[Math.max(0,i-5)],b=links[Math.min(count,i+5)]
      const heading=Math.atan2(a.x-b.x,a.z-b.z)-angle
      const wave=phase-u*10.8
      const lateral=(.19+.28*Math.sin(Math.PI*u*.78))*Math.sin(wave)
      const lift=1-T.MathUtils.smoothstep(u,0,.32)
      centers[i].set(c*p.x-s*p.z+Math.cos(heading)*lateral,
        .22-.18*u*u+.035*Math.sin(wave*2)+lift*(head.y-.28),
        s*p.x+c*p.z-Math.sin(heading)*lateral)
      centers[i].lerp(head,1-T.MathUtils.smoothstep(u,0,.13))
    }
    for(let i=0;i<=count;i++){
      const p=centers[i],u=i/count
      tangent.subVectors(centers[Math.max(0,i-1)],centers[Math.min(count,i+1)]).normalize()
      side.set(tangent.z,0,-tangent.x).normalize()
      up.crossVectors(tangent,side)
      const r=.025+.215*(1-u*u)
      for(let j=0;j<sides;j++){
        const a=j*Math.PI/8
        const w=r*Math.sin(a),h=r*Math.cos(a)*(j===0&&i%4===0?1.38:1)
        position.setXYZ(i*sides+j,p.x+w*side.x+h*up.x,Math.max(.012,p.y+h*up.y),p.z+w*side.z+h*up.z)
      }
    }
    position.needsUpdate=true
  }
}
