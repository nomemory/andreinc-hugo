// Pick a clear stretch of ground from the animal's current position.
// Check the full corridor, so even a fast stride can't cut through a tree.
const {hypot,cos,sin,atan2,PI,min,max,random}=Math
const angle=a=>atan2(sin(a),cos(a))
const clamp=(x,limit)=>max(-limit,min(x,limit))

export function animal(model,body,obstacles,wrap,local,small){
  const [homeX,homeZ,radius]=body
  const cruise=small ? .85 : 1.15, run=small ? 7.8 : 9.6
  const padding=radius-.14
  // Use one screen-space dissolve for the mesh, wire, lights and ground glow.
  // Shared coverage avoids showing the back of a fading animal through its face.
  const coverage={value:1}
  model.traverse(part=>{
    const mat=part.material
    if(!mat)return
    const compile=mat.onBeforeCompile
    const key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-flight'
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.uniforms.coverage=coverage
      shader.fragmentShader='uniform float coverage;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          if(coverage<1.){
            float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
            if(grain>=coverage) discard;
          }
        `)
    }
  })
  let fading=0
  let heading=small?-1.48:2.05
  let mode='rest',timer=0,last=0,speed=0,watch=0
  let targetX=homeX,targetZ=homeZ,previousRange=Infinity
  function pickRoute(flee,px,pz){
    const [x,z]=body
    const escape=atan2(wrap(x-px),wrap(z-pz))
    const home=atan2(wrap(homeX-x),wrap(homeZ-z))
    const far=hypot(wrap(x-homeX),wrap(z-homeZ))>5
    const wanted=flee?escape:(far?home:heading+(random()-.5)*2.6)
    let best=-Infinity
    targetX=x;targetZ=z
    for(let i=0;i<32;i++){
      const a=wanted+i*PI/16,dx=sin(a),dz=cos(a)
      let length=flee?10:2.1+random()*1.8
      for(const tree of obstacles){
        if(tree===body||!tree[2])continue
        const u=wrap(tree[0]-x),v=wrap(tree[1]-z)
        const along=u*dx+v*dz,across=u*dz-v*dx
        const r=tree[2]+padding
        if(along<=0||along>length+r||Math.abs(across)>r)continue
        length=min(length,along-Math.sqrt(r*r-across*across)-.06)
      }
      for(let d=.12;d<length+.12;d+=.12){
        const [u,v]=local(x+dx*d,z+dz*d)
        if((Math.abs(u)<8.15+padding&&Math.abs(v)<5.2+padding)||
          (Math.abs(u)<1.6+padding&&v>5&&v<6+padding)){
          length=d-.12;break
        }
      }
      if(length<.45)continue
      const gain=hypot(wrap(x+dx*length-px),wrap(z+dz*length-pz))-hypot(wrap(x-px),wrap(z-pz))
      const score=flee?gain+2.7*cos(a-escape)+random()*.85:
        length*.35+cos(a-wanted)+random()*.5
      if(score>best){
        best=score
        targetX=x+dx*length;targetZ=z+dz*length
      }
    }
  }

  return (camera,t)=>{
    const dt=min(.1,t-last)
    last=t
    const {x:px,z:pz}=camera.position
    if(!model.visible){
      if(t<timer)return
      const x=wrap(homeX-px),z=wrap(homeZ-pz)
      const view=camera.matrixWorldInverse.elements
      const behind=x*view[2]+z*view[10]>5
      if(!behind&&hypot(x,z)<25)return
      if(hypot(x,z)<9||obstacles.some(o=>o!==body&&o[2]>0&&hypot(wrap(homeX-o[0]),wrap(homeZ-o[1]))<radius+o[2]))return
      body[0]=targetX=homeX;body[1]=targetZ=homeZ;body[2]=radius
      speed=watch=fading=0
      mode='rest';timer=1
      model.visible=true
      coverage.value=1
    }
    const dx=wrap(px-body[0]),dz=wrap(pz-body[1])
    const range=hypot(dx,dz),bearing=atan2(dx,dz)
    const closing=dt>0&&Number.isFinite(previousRange)?(previousRange-range)/dt:0
    previousRange=range
    timer-=dt
    let remaining=hypot(targetX-body[0],targetZ-body[1])
    if((mode==='wander'||mode==='rest')&&range<(small?6.1:6.7)){
      mode='watch';timer=1.12+random()*.32
      speed=0
    }else if(mode==='watch'&&(timer<=0||range<radius+1.3&&timer<.61||closing>1.3&&timer<.67)){
      if(range<7.3){
        mode='flee';timer=3.4
        pickRoute(true,px,pz)
      }else{
        mode='rest';timer=1.2
      }
    }else if(mode==='flee'&&(remaining<.15||timer<=0)){
      if(range<7.6||closing>1.4&&range<8.2){
        pickRoute(true,px,pz);timer=3
      }else{
        mode='listen';timer=1.5+random()
      }
    }else if(mode==='listen'&&range<6.8&&closing>.4){
      mode='flee';timer=3
      pickRoute(true,px,pz)
    }else if(mode==='listen'&&timer<=0){
      mode='rest';timer=1+random()*2.2
    }else if(mode==='rest'&&timer<=0){
      mode='wander';timer=7
      pickRoute(false,px,pz)
    }else if(mode==='wander'&&(remaining<.09||timer<=0)){
      mode='rest';timer=1.1+random()*2.8
    }

    remaining=hypot(targetX-body[0],targetZ-body[1])
    const alert=mode==='watch'||mode==='listen',flee=mode==='flee'
    watch+=((alert?1:0)-watch)*(1-Math.exp(-dt*9))
    const moving=flee||mode==='wander'
    const desired=moving?atan2(targetX-body[0],targetZ-body[1]):alert?bearing:heading
    heading+=clamp(angle(desired-heading),dt*(flee?10:alert?2.3:1.75))
    const forward=moving&&Math.abs(angle(desired-heading))<.39
    const goal=forward?min(flee?run:cruise,Math.sqrt((flee?58:9)*remaining)):0
    speed+=clamp(goal-speed,dt*(flee?31:5))
    const distance=forward?min(remaining,speed*dt):0
    const oldX=body[0],oldZ=body[1]
    const u=body[0]+sin(desired)*distance,v=body[1]+cos(desired)*distance
    if(distance>0&&hypot(wrap(u-px),wrap(v-pz))>radius&&
      !obstacles.some(o=>o!==body&&o[2]>0&&hypot(wrap(u-o[0]),wrap(v-o[1]))<o[2]+padding)){
      body[0]=u;body[1]=v
    }else if(distance>0){
      speed=0;pickRoute(flee,px,pz)
    }
    if(!fading&&flee&&speed>cruise*2)fading=t
    if(fading){
      const u=min(1,max(0,(t-fading-.09)/.92))
      coverage.value=1-u*u*(3-2*u)
      if(u===1){
        model.visible=false
        body[2]=0
        timer=t+8+random()*7
        return
      }
    }
    model.position.set(px+wrap(body[0]-px),0,pz+wrap(body[1]-pz))
    model.rotation.y=heading
    model.userData.animate(t,min(1,speed/cruise),speed,watch,angle(bearing-heading),body[0]-oldX,body[1]-oldZ)
  }
}
