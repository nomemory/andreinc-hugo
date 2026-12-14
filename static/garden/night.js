import * as T from './three.js'

const photos='/images/2026-11-20-the-botanical-garden-after-dark/'
const loader=new T.TextureLoader()
function photo(name){
  const texture=loader.load(photos+name+'.jpg')
  texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
  return texture
}

// Sample the clouds above the roofline, wrapping the strip around the horizon.
export function nightSky(){
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{clouds:{value:photo('greenhouse')},stone:{value:photo('red-trees')},time:{value:0}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D clouds,stone;
      uniform float time;
      varying vec3 ray;
      void main(){
        vec3 n=normalize(ray);
        float h=clamp(n.y,0.,1.);
        float u=atan(n.x,-n.z)*.955+.41;
        vec3 cloud=texture2D(clouds,vec2(u+time*.0009,.705+h*.38)).rgb;
        vec3 delta=n-normalize(vec3(-.115,.553,-1.));
        float r=length(delta)*24.;
        float amber=smoothstep(.35,.99,sin(.065*time-.8));
        vec3 blood=mix(vec3(1.,.165,.09),vec3(1.,.63,.32),amber);
        vec3 sky=cloud*vec3(.82,.83,.88);
        sky+=blood*(.18*exp(-r*.31)+.17*exp(-abs(r-1.)*1.6))*(.48+cloud.g*3.);
        vec2 uv=delta.xy*9.;
        float pits=texture2D(stone,uv+vec2(.55,.65)).r;
        float rock=texture2D(clouds,.5*uv+vec2(.6,.81)).g;
        float haze=texture2D(clouds,vec2(u+time*.003,n.y*.9+.36)).g;
        float brightness=clamp(.76+rock*.95-pits*.35-r*r*.26+haze*.62,0.,1.);
        sky=mix(sky,blood*brightness,1.-smoothstep(.97,1.015,r));
        sky=mix(vec3(.048,.075,.09),sky,smoothstep(0.,.26,h));
        gl_FragColor=vec4(sky,1.);
      }`
  })
  return new T.Mesh(new T.SphereGeometry(110,48,32),mat)
}

// The texture for leaves and the broken reflections on the wet stones
// both come from the article's night photographs.
export function wetStone(material,size){
  const detail=photo('red-trees')
  material.onBeforeCompile=s=>{
    s.uniforms.detail={value:detail}
    s.vertexShader='varying vec3 worldPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      worldPoint=(modelMatrix*vec4(position,1.)).xyz;
    `)
    s.fragmentShader='varying vec3 worldPoint; uniform sampler2D detail;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uv=worldPoint.xz;
      vec2 grain=texture2D(detail,vec2(.31,.53)+uv*.36).rg;
      float pits=texture2D(detail,vec2(.32,.08)+uv*.07).r;
      float coarse=texture2D(detail,uv*.024).r;
      float value=clamp(grain.x*1.9+pits*.6,0.,1.);
      vec2 ray=normalize(worldPoint.xz-cameraPosition.xz);
      vec2 source=mod(vec2(.3,.5)-uv+${size/2}.,${size}.)-${size/2}.;
      float range=length(source);
      float stripe=pow(max(0.,dot(ray,normalize(source))),36.);
      float reflection=stripe*max(0.,1.-range*.061)*smoothstep(.015,.07,diffuseColor.g);
      float wet=pow(value,2.)*(.25+coarse);
      diffuseColor.rgb*=vec3(.26,.26,.24)*(.25+value*1.5+coarse);
      diffuseColor.rgb+=vec3(.27,.44,.47)*wet*reflection;
      diffuseColor.rgb+=vec3(.007,.009,.009)*wet;
    `)
  }
}

export function thickets(trees,wrap){
  const geometry=new T.PlaneGeometry(1,1,6,6)
  const pos=geometry.attributes.position
  for(let i=0;i<pos.count;i++)pos.setZ(i,.1*Math.cos(pos.getX(i)*7.)*(pos.getY(i)+.5))
  const material=new T.MeshBasicMaterial({map:photo('violet-shrub'),side:T.DoubleSide})
  material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      vec3 shrub=texture2D(map,p).rgb;
      float edge=smoothstep(.02,.13,min(p.x,1.-p.x))*smoothstep(.11,.38,p.y)*smoothstep(0.,.14,1.-p.y);
      if(edge*(shrub.r-shrub.g)<.084)discard;
      diffuseColor.rgb=vec3(.114,.049,.015)*pow(shrub.rrr,vec3(2.35));
    `)
  }
  const plants=[]
  for(const [x,z,r] of trees){
    if(r>1)continue
    plants.push([x,z,.2,2.2+r*2],[x,z,5+r,6+r*4])
  }
  plants.push([-4.5,2,.25,3],[3.3,1,.25,2.7],[5.3,1,.25,3.8],[-1.95,6,.22,1.6],[4.9,6,.1,1.1])
  const mesh=new T.InstancedMesh(geometry,material,plants.length*2)
  mesh.frustumCulled=false
  const obj=new T.Object3D()
  let lastX=Infinity,lastZ=Infinity
  function move(x,z){
    if(Math.abs(x-lastX)<.5&&Math.abs(z-lastZ)<.5)return
    lastX=x;lastZ=z
    let i=0
    for(const [a,b,y,r] of plants){
      const dx=wrap(a-x),dz=wrap(b-z)
      if(dx*dx+dz*dz>18*18)continue
      obj.position.set(x+dx,y+r*.14,z+dz)
      obj.scale.set(r,r*1.18,r)
      for(let j=0;j<2;j++){
        obj.rotation.y=a+j*Math.PI/2
        obj.updateMatrix()
        mesh.setMatrixAt(i++,obj.matrix)
      }
    }
    mesh.count=i
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,move}
}

