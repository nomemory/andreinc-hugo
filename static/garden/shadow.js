import * as T from './three.js'

// A moving occluder behind the frosted glass. The frame, condensation
// and reflected trees stay in front of it as the visitor changes position.
export function creature(){
  const ink=document.createElement('canvas'),haze=document.createElement('canvas')
  ink.width=haze.width=512
  ink.height=haze.height=256
  const pen=ink.getContext('2d'),glass=haze.getContext('2d')
  const map=new T.CanvasTexture(haze)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  const state=new T.Vector4(-1,0,0,0)
  const {sin,cos,PI}=Math
  function silhouette(t,depth){
    pen.clearRect(0,0,512,256)
    pen.save()
    pen.translate(256,100+8*sin(t*1.6))
    pen.rotate(.14*sin(t*.94))
    pen.fillStyle='#fff'
    // Trace an arm on both sides of a curling, tapering centreline.
    for(let i=0;i<8;i++){
      const sign=i%2?1:-1,k=Math.floor(i/2)
      const reach=[192,209,165,146][k]
      const shift=i*2.71
      let x=0,y=25
      const edge=[]
      pen.beginPath()
      for(let j=0;j<=40;j++){
        const u=j/40
        const a=[-.79,-.08,.57,1.34][k]+.37*sin(5*u-t*1.48+shift)
          +.28*sin(t*.76+shift)+u**3*(2.5+.81*sin(t+shift))*(k%2?1:-1)
        const r=.8+13*(1-u)**1.55
        x+=sign*cos(a)*reach/40
        y+=sin(a)*reach/40
        pen.lineTo(x-r*sin(a),y+sign*r*cos(a))
        edge.push([x+r*sin(a),y-sign*r*cos(a)])
      }
      for(const pt of edge.reverse())pen.lineTo(...pt)
      pen.fill()
    }
    pen.beginPath()
    pen.moveTo(-29,27)
    pen.bezierCurveTo(-31,-6,-64,-43,-15,-67)
    pen.bezierCurveTo(25,-87,62,-57,37,-9)
    pen.bezierCurveTo(21,24,49,39,12,43)
    pen.quadraticCurveTo(-31,48,-29,27)
    pen.fill()
    pen.restore()
    glass.clearRect(0,0,512,256)
    glass.filter='blur('+(1.45+depth*7)+'px)'
    glass.drawImage(ink,0,0)
    map.needsUpdate=true
  }
  let start=2,duration=7.8,side=-1,direction=1,last=-1,offset=0
  function update(t,group,camera){
    if(t<start||!camera)return
    if(t>=start+duration){
      state.set(-1,0,0,0)
      side=-1
      start=t+11+Math.random()*18
      duration=6+Math.random()*4
      return
    }
    const age=t-start
    if(side<0){
      const p=group.worldToLocal(camera.position.clone())
      side=Math.abs(p.x)/8>Math.abs(p.z)/5?(p.x>0?1:3):(p.z>0?0:2)
      direction=Math.random()<.5?1:-1
      offset=(side%2?1.1:3.65)*(p.x*cos(side*PI/2)-p.z*sin(side*PI/2)<0?-1:1)
    }
    const u=age/duration
    const fade=T.MathUtils.smoothstep(u,0,.24)*(1-T.MathUtils.smoothstep(u,.53,1))
    const depth=1-fade
    state.set(side,offset+direction*(u-.5)*1.76,fade,.27+depth*1.26)
    if(t-last>1/24){
      last=t
      silhouette(age,depth)
    }
  }
  return {map,state,update}
}
