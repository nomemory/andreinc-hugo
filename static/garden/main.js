import * as T from './three.js'
import {landscape,size,glass,local,wrap,faces,glow} from './world.js'
import {house} from './house.js'
import {mask} from './masks.js'
import {Sound} from './sound.js'

const el=id=>document.getElementById(id)
const canvas=el('view'), enter=el('enter'), hint=el('hint')
const camera=new T.PerspectiveCamera(64,1,.04,140)
const scene=new T.Scene()
scene.fog=new T.FogExp2(0x0c1317,.043)
// Keep the sky clear while the low forest fills with blue-grey mist.
// In view space the second column of the view matrix is world up.
T.ShaderChunk.fog_pars_vertex+='\nvarying vec3 fogRay;\n'
T.ShaderChunk.fog_pars_fragment+='\nvarying vec3 fogRay;\n'
T.ShaderChunk.fog_vertex=`
  #ifdef USE_FOG
    fogRay=mvPosition.xyz;
  #endif
`
T.ShaderChunk.fog_fragment=`
  #ifdef USE_FOG
    float distanceToEye=length(fogRay);
    float height=cameraPosition.y+dot(viewMatrix[1].xyz,fogRay);
    float low=1.-smoothstep(.35,3.8,height);
    float veil=1.-exp(-.062*max(0.,distanceToEye-1.6));
    float haze=mix(.14,.74,low)*veil;
    vec3 mistColor=mix(vec3(.15,.21,.26),vec3(.39,.50,.54),low);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mistColor,haze);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(14.,20.,distanceToEye));
  #endif
`
const context=canvas.getContext('webgl2',{antialias:true})||canvas.getContext('webgl',{antialias:true})
if(!context){
  enter.hidden=true
  hint.textContent='This garden needs WebGL. Open it in a browser with hardware acceleration enabled.'
  throw new Error('WebGL unavailable')
}
const renderer=new T.WebGLRenderer({canvas,context})
const world=landscape(scene),building=house()
building.rotation.y=glass.angle
glow(building,-4,2.4,5.25,0xf03039,7,5,.13)
glow(building,4.6,2.4,5.25,0xff1841,6,5,.15)
glow(building,.5,7.5,3.2,0x538dbb,6,6,.13)
scene.add(building,new T.HemisphereLight(0xc8dcff,0xa99099,1.3))
// At the wrap point a corner can still be visible through the fog.
// Keep the opposite facade in place until the whole house is out of sight.
const outskirts=[]
for(const [dx,dz] of [[size,0],[-size,0],[0,size],[0,-size]]){
  const copy=building.clone()
  scene.add(copy)
  outskirts.push([copy,dx,dz])
}
const memoryKey='garden.encounters.v1'
let memory={}
try{memory=JSON.parse(localStorage.getItem(memoryKey))||{}}catch{}
function save(){try{localStorage.setItem(memoryKey,JSON.stringify(memory))}catch{}}
const positions={}
const conversations=new Map()
const dialogue=['look','look2','look3','look4','look5','look6','look7','again']
const residents=faces.map(([id,x,z,a,color])=>{
  const face=mask(id)
  face.rotation.y=a
  scene.add(face)
  const light=glow(scene,0,0,0,color,3,3.8,.46)
  positions[id]=new T.Vector3()
  const key=id==='right'?'left':id
  if(!conversations.has(key)){
    conversations.set(key,{key,next:0,returning:!!memory[key]&&!memory[key+'Greeting'],seen:0,gaze:0,inside:false,distance:Infinity,eye:false})
  }
  return {id,x,z,a,face,light,attention:0,conversation:conversations.get(key)}
})

const audio=new Sound(line=>{el('caption').textContent=line})
let playing=false,muted=false,cc=true,time=0,steps=0
let yaw=0,pitch=.08,px=0,pz=14,ratio=Math.min(devicePixelRatio,1.55)
const keys=new Set(), touch=new T.Vector2(),stick=el('stick')
const pointers=new Map()
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.87?73:61
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth,innerHeight,false)
}
resize()
addEventListener('resize',resize)
function look(x,y){
  yaw-=x
  pitch=T.MathUtils.clamp(pitch-y,-1.34,1.34)
}
function release(){
  keys.clear();pointers.clear();touch.set(0,0);stick.style.display=''
}
function pause(){
  if(!playing)return
  playing=false
  release()
  document.exitPointerLock?.()
  audio.pause()
  document.body.classList.remove('walking')
  enter.textContent='Resume walk →'
  hint.textContent='Move with WASD or arrows. Drag to look. On touchscreens, walk on the left and look on the right.'
  el('caption').hidden=true
}
enter.onclick=()=>{
  frames=0;start=performance.now()
  playing=true
  document.body.classList.add('walking')
  enter.blur()
  el('caption').hidden=!cc
  audio.resume()
  if(matchMedia('(pointer:fine)').matches){
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{/* Drag to look if pointer lock is unavailable. */}
  }
  el('caption').textContent=matchMedia('(pointer:coarse)').matches?'Drag left side to walk  ·  Right side to look':'WASD to walk  ·  Mouse to look  ·  Esc to pause'
  setTimeout(()=>{if(el('caption').textContent.includes('to walk')) el('caption').textContent=''},4400)
}
el('pause').onclick=pause
el('cc').onclick=()=>{
  cc=!cc
  el('cc').setAttribute('aria-pressed',cc)
  el('caption').hidden=!cc
}
el('sound').onclick=()=>{
  muted=!muted
  el('sound').setAttribute('aria-pressed',muted)
  el('sound').setAttribute('aria-label',muted?'Unmute':'Mute')
  audio.mute(muted)
}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pause()})
addEventListener('blur',pause)
addEventListener('keydown',e=>{
  if(e.code==='Escape')pause()
  if(playing){
    keys.add(e.code)
    if(e.code==='KeyM'&&!e.repeat)el('sound').click()
    if(e.code==='KeyC'&&!e.repeat)el('cc').click()
  }
})
addEventListener('keyup',e=>keys.delete(e.code))
canvas.onpointerdown=e=>{
  if(!playing||document.pointerLockElement)return
  canvas.setPointerCapture(e.pointerId)
  const move=e.pointerType!=='mouse'&&e.clientX<innerWidth*.5
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,move})
  if(move)Object.assign(stick.style,{display:'block',left:e.clientX+'px',top:e.clientY+'px'})
}
document.onpointermove=e=>{
  if(!playing)return
  if(document.pointerLockElement){look(e.movementX*.002,e.movementY*.002);return}
  const p=pointers.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(p.move)touch.set(dx/46,dy/46)
  else {look(dx*.005,dy*.005);p.x=e.clientX;p.y=e.clientY}
}
canvas.onlostpointercapture=e=>{
  if(pointers.get(e.pointerId)?.move){touch.set(0,0);stick.style.display=''}
  pointers.delete(e.pointerId)
}
function blocked(x,z){
  const [u,v]=local(x,z)
  if(Math.abs(u)<8.26 && Math.abs(v)<5.3 || Math.abs(u)<1.9 && v>5 && v<6.25)return true
  return world.trees.some(([a,b,r])=>wrap(x-a)**2+wrap(z-b)**2<r*r)
}
const down=(...codes)=>Number(codes.some(c=>keys.has(c)))
function walk(dt){
  const dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+touch.x
  const dz=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+touch.y
  const scale=dt*2.7/Math.max(1,Math.hypot(dx,dz))
  const x=wrap(px+scale*(dx*Math.cos(yaw)+dz*Math.sin(yaw)))
  const z=wrap(pz+scale*(dz*Math.cos(yaw)-dx*Math.sin(yaw)))
  if(!blocked(x,pz))px=x
  if(!blocked(px,z))pz=z
  if(dx||dz)steps+=dt*8
}
const direction=new T.Vector3(),toward=new T.Vector3()
let changed=!!memory.window,away=0
function encounter(r,dt){
  const {face,light,x,z,a,id}=r
  const u=Math.sin(a),v=Math.cos(a)
  face.position.set(px+wrap(x-px)+u*.68,1.73,pz+wrap(z-pz)+v*.68)
  light.position.copy(face.position)
  const pos=positions[id].copy(face.position)
  pos.x+=u*.19;pos.z+=v*.19
  toward.subVectors(pos,camera.position)
  const d=toward.length(),front=toward.x*u+toward.z*v<0
  const eye=front&&d<4.7&&toward.normalize().dot(direction)>.945
  r.conversation.eye ||= eye
  r.conversation.distance=Math.min(r.conversation.distance,d)
  r.attention=T.MathUtils.damp(r.attention,eye?1:d<5?.35:0,1.35,dt)
  const talking=audio.active===id
  face.userData.animate(time,r.attention,talking?1:0)
  light.material.opacity=.09+.09*r.attention+.02*Math.sin(time*1.6)
}

// The twins share one conversation, even if the visitor alternates eye contact.
// Leave a silence after each line and remember the next one across visits.
function listen(dt){
  for(const c of conversations.values()){
    const {key,distance,eye}=c
    c.distance=Infinity
    c.eye=false
    if(!playing)continue
    c.gaze=eye?c.gaze+dt:0
    const index=Math.floor(Number(memory[key]))||0
    if(distance>6){
      if(c.inside&&c.seen&&!audio.busy&&Math.random()<.42){
        audio.play(key,index%2?'leave':'leave2')
      }
      c.inside=false
      c.seen=0
      continue
    }
    if(audio.busy){
      if(audio.active===key||(key==='left'&&audio.active==='right')){
        c.next=time+(c.seen?3.5:.38)
      }
      continue
    }
    if(time<c.next)continue
    if(distance<4.2&&!c.inside){
      c.inside=true
      audio.play(key,index%2?'near2':'near')
    }else if(c.gaze>.55){
      c.inside=true
      const greeting=c.returning
      if(audio.play(key,greeting?'again':dialogue[index%dialogue.length])){
        c.returning=false
        c.seen++
        if(greeting)memory[key+'Greeting']=true
        else memory[key]=index+1
        save()
      }
    }
  }
}
let previous=performance.now(),frames=0,start=previous
function frame(now){
  if(!playing&&now-previous<150)return
  const dt=Math.min(.1,(now-previous)/1000)
  previous=now
  if(playing){walk(dt);time+=dt}
  camera.position.set(px,1.64+.027*Math.sin(steps),pz)
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.getWorldDirection(direction)
  world.update(camera,time)
  building.position.set(px+wrap(glass.x-px),0,pz+wrap(glass.z-pz))
  if(playing && camera.position.distanceTo(building.position)>23){
    if(!away&&Math.random()<.35){changed=!changed;memory.window=changed;save()}
    away=1
  }else if(camera.position.distanceTo(building.position)<18)away=0
  building.userData.animate(time,changed,camera)
  for(const [copy,dx,dz] of outskirts){
    copy.position.copy(building.position)
    copy.position.x+=dx;copy.position.z+=dz
    copy.visible=copy.position.distanceTo(camera.position)<30
  }
  for(const resident of residents)encounter(resident,dt)
  listen(dt)
  audio.update(camera,positions)
  renderer.render(scene,camera)
  if(playing&&++frames===70){
    if(now-start>2600&&ratio>.72){
      ratio=Math.max(.7,ratio*.78)
      world.reduceDetail()
      resize()
    }
    frames=0;start=now
  }
}
renderer.setAnimationLoop(frame)
