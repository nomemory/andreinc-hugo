import * as T from './three.js';

// Bent brass, enamel and strings of bulbs, after the winged cat in the garden.
export function cat(){
  const group=new T.Group(), frame=new T.Group();
  frame.rotation.y=Math.PI/2;
  group.add(frame);
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const brass=0xb48156, wire=0x594131, jade=0x093c34, ruby=0x4c1021,
    amber=0x706219, blue=0x0b2548, glass=0x071419;
  const rods=[], lamps=[], colors=[], facets=[], pigments=[];
  // Keep the frame, enamel and bulbs batched, with matching joint ranges.
  const batches=[facets,rods,lamps], ranges=[];
  function joint(name){
    ranges.push({name,start:batches.map(v=>v.length)});
  }
  let seed=914;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function bead(p,tint=0xffbd76){
    lamps.push(p.x,p.y,p.z);
    const color=new T.Color(tint).multiplyScalar(.7+rand()*.65);
    colors.push(color.r,color.g,color.b);
  }
  function bar(a,b,tint=brass){
    rods.push(...a.toArray(),...b.toArray());
    const color=new T.Color(tint);
    edges.push(color.r,color.g,color.b,color.r,color.g,color.b);
  }
  const edges=[];
  function strand(pts,lit=true,closed=false){
    const curve=new T.CatmullRomCurve3(pts,closed);
    const path=curve.getSpacedPoints(Math.max(5,Math.round(curve.getLength()/.017)));
    for(let i=1;i<path.length;i++){
      bar(path[i-1],path[i]);
      if(lit)bead(path[i]);
    }
  }
  function tri(a,b,c,tint){
    facets.push(...a.toArray(),...b.toArray(),...c.toArray());
    const col=new T.Color(tint).multiplyScalar(.65+rand()*.39);
    for(let i=0;i<3;i++)pigments.push(col.r,col.g,col.b);
  }
  // Loft rings of wire along each curved part. Leave gaps in the enamel
  // so the light strings on the far side are visible through the cage.
  function cage(controls,palette,spacing=.055,n=12){
    const path=new T.CatmullRomCurve3(controls.map(([x,y,z])=>V(x,y,z)));
    const count=Math.ceil(path.getLength()/spacing);
    const rings=[];
    for(let i=0;i<=count;i++){
      const t=i/count, u=t*(controls.length-1), k=Math.min(controls.length-2,Math.floor(u));
      const r=T.MathUtils.lerp(controls[k][3],controls[k+1][3],u-k);
      const center=path.getPoint(t), tangent=path.getTangent(t);
      const up=V(0,0,1).cross(tangent).normalize(), side=tangent.clone().cross(up);
      const ring=Array.from({length:n},(_,j)=>{
        const a=j*2*Math.PI/n;
        return center.clone().addScaledVector(up,r*Math.cos(a)).addScaledVector(side,r*Math.sin(a));
      });
      rings.push(ring);
      for(let j=0;j<n;j++){
        const next=(j+1)%n, p=ring[j], q=ring[next];
        bar(p,q,wire);
        if(!i)continue;
        const a=rings[i-1][j],b=rings[i-1][next];
        bar(a,p,j%3?wire:brass);
        const tint=palette[(i-1)%palette.length];
        if(tint){
          tri(a,b,p,tint);tri(b,q,p,tint);
        }else{
          const knot=p.clone().lerp(b,.25+rand()*.55);
          bar(p,knot,wire);bar(knot,b,wire);
          if(rand()<.21)bead(knot,rand()<.22?0xb5eaff:0xffb76b);
        }
      }
    }
    for(const j of [0,n/2])strand(rings.map(r=>r[j]));
  }
  joint('body');
  cage([[-.44,.55,0,.025],[-.37,.54,0,.18],[-.27,.55,0,.224],[-.03,.55,0,.16],[.27,.54,0,.185],[.4,.51,0,.1],[.43,.5,0,.018]],
    [jade,0,amber,0,jade,0,ruby,ruby,0,blue,0,amber,0],.065,16);
  cage([[-.33,.6,0,.155],[-.365,.738,0,.105],[-.405,.824,0,.11]],[blue,0,amber,0]);
  joint('head');
  cage([[-.635,.854,0,.043],[-.58,.85,0,.096],[-.468,.895,0,.166],[-.37,.903,0,.128],[-.312,.9,0,.015]],
    [0,glass,0,glass,glass,0,glass],.044,16);
  joint('tail');
  cage([[.29,.53,0,.061],[.5,.36,0,.065],[.704,.38,0,.063],[.804,.56,0,.068],[.718,.738,0,.069],[.546,.743,0,.057],[.482,.68,0,.016]],
    [blue,0,0,blue,0,0],.043);
  for(const s of [-1,1]){
    const z=.104*s, offset=.038*s;
    for(const x of [-.29,.29]){
      joint('leg'+s+':'+x);
      cage([[x,.578,z,.11],[x+.013,.435,z,.123],[x+.049,.277,z,.07],[x-.048+offset,.092,z,.066]],
        x<0?[jade,ruby,0,blue,amber,0,blue,0]:[ruby,0,jade,amber,0,0,blue,0]);
      const toe=x-.048+offset;
      cage([[toe+.064,.076,z,.01],[toe,.073,z,.071],[toe-.108,.064,z,.059],[toe-.16,.052,z,.01]],
        [0,0,glass,0],.036);
    }
    joint('head');
    cage([[-.405,.974,z*.78,.072],[-.364,1.046,z,.045],[-.351,1.09,z,.002]],[jade,0],.035);
    const eye=V(-.535,.924,.139*s);
    strand([V(-.57,.92,.123*s),V(-.535,.951,.139*s),V(-.497,.931,.161*s),V(-.536,.902,.14*s)],false,true);
    bead(eye,0xffcf79);bead(eye.clone().add(V(0,.01,0)));
    for(let j=-1;j<2;j++)strand([V(-.602,.852,.067*s),V(-.62,.854+j*.017,.13*s),V(-.607,.832+j*.044,.22*s)],false);

    // Spread the two wings outwards. Each primary feather has a lit
    // leading edge, coloured inserts and a slender central shaft.
    joint('wing'+s);
    const wing=(x,y)=>V(x,y,s*(.092+.37*(y-.66)));
    const root=wing(-.17,.69);
    const tips=[[.52,1.54],[.645,1.436],[.682,1.29],[.673,1.135],[.59,1.003],[.51,.91],[.367,.829],[.23,.77]];
    for(let i=0;i<tips.length;i++){
      const [x,y]=tips[i],tip=wing(x,y),span=x+.17;
      const lead=wing(x-span*.29,y-(y-.69)*.45+.063);
      const base=wing(-.106,.85-i*.019);
      const trail=wing(x-span*.26,y-(y-.69)*.41-.069);
      const mid=lead.clone().lerp(trail,.51);
      strand([root,base,lead,tip,trail,root],true);
      bar(root,mid);bar(mid,tip);
      const tint=[jade,0,blue,amber,ruby,0,jade,blue][i];
      if(tint){tri(base,lead,mid,tint);tri(mid,lead,tip,tint);tri(root,base,mid,tint);}
      for(let j=1;j<9;j++){
        const u=j/9;
        const a=root.clone().lerp(mid,u),b=root.clone().lerp(trail,u+.1);
        bar(a,b,wire);
        bead(b,j%4?0xffbe73:0x98ceff);
      }
    }
  }
  joint('end');
  const buffers=[];
  function geometry(vertices,tints){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    buffers.push(geo.attributes.position.setUsage(T.DynamicDrawUsage));
    geo.boundingSphere=new T.Sphere(V(0,.7,0),1.6);
    return geo;
  }
  frame.add(new T.Mesh(geometry(facets,pigments),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
  frame.add(new T.LineSegments(geometry(rods,edges),new T.LineBasicMaterial({vertexColors:true})));
  const c=document.createElement('canvas');
  c.width=c.height=64;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'white');g.addColorStop(.14,'#ffffffe3');g.addColorStop(.27,'#ffffff3c');
  g.addColorStop(.6,'#ffffff0d');g.addColorStop(1,'#ffffff00');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(c);
  const light=new T.PointsMaterial({vertexColors:true,map,size:.061,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  frame.add(new T.Points(geometry(lamps,colors),light));
  const pool=new T.Mesh(new T.PlaneGeometry(3,1.65),new T.MeshBasicMaterial({
    map,color:0xffad59,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.31
  }));
  pool.rotation.x=-Math.PI/2;pool.position.y=.007;frame.add(pool);
  const pose={}, pivot=new T.Matrix4(), angles=new T.Euler();
  for(const {name} of ranges)pose[name]=new T.Matrix4();
  const rest=batches.map(v=>new Float32Array(v));
  const legs=[];
  for(const s of [-1,1])for(const x of [-.29,.29]){
    legs.push({name:'leg'+s+':'+x,offset:(s<0?.5:0)+(x>0?.23:0),
      bound:(s<0?.065:0)+(x>0?.48:0),bend:x<0?1:-1});
  }
  const tau=2*Math.PI, mix=T.MathUtils.lerp;
  let previous,cycle=0,wingPhase=0;
  group.userData.animate=(t,walking=0,speed=.85*walking,watch=0,gaze=0)=>{
    const dt=previous===undefined?0:Math.min(.1,Math.max(0,t-previous));
    previous=t;
    const free=1-watch;
    const run=T.MathUtils.smoothstep(speed,.95,2.8)*free;
    const sprint=T.MathUtils.smoothstep(speed,2.8,7.8)*free;
    const stride=.64+.218*Math.max(0,speed-.85);
    // At full tilt each foot covers 43 cm on the ground, independent of
    // the distance the body travels during the airborne part of the bound.
    const stance=mix(.62,Math.min(.33,.43/stride),run);
    walking*=free;
    cycle=(cycle+dt*speed*free/stride)%1;
    wingPhase=(wingPhase+dt*free*mix(2.64,1.05*tau*speed/stride,run))%tau;
    const phase=cycle*tau;
    const contact=phase-tau*(stance*.5-.0325);
    const stretch=(.055*run+.08*sprint)*Math.sin(-contact);
    const bob=mix(.011*Math.cos(phase*2),-(.034+.022*sprint)*Math.cos(contact*2)+.012,run)*walking
      +.005*Math.sin(t*2.35)*free;
    const sway=.021*Math.sin(phase)*walking*(1-run);
    function turn(name,x,y,z,rx,ry,rz){
      pose[name].makeRotationFromEuler(angles.set(rx,ry,rz))
        .multiply(pivot.makeTranslation(-x,-y,-z))
        .premultiply(pivot.makeTranslation(x*(1+stretch),y+bob,z+sway));
    }
    pose.body.makeScale(1+stretch,1,1).setPosition(0,bob,sway);
    const glance=Math.sin(t*.92)*(.11+.58*(1-walking))*(1-run);
    turn('head',-.395,.81,0,.055*Math.sin(t*2)*free,
      mix(glance,T.MathUtils.clamp(gaze,-1.37,1.37),watch),
      .07*walking+.038*Math.cos(phase*2+.6)*walking+.089*Math.sin(t*1.63)*free-.21*watch);
    turn('tail',.29,.53,0,.18*Math.sin(t*2.2)*free,
      .53*Math.sin(t*1.74)*free*(1-run)+.17*Math.sin(phase)*walking,
      .15*Math.sin(t*1.35)*free+.12+.23*run+.19*watch);
    const flap=.5-.5*Math.cos(wingPhase);
    const spread=mix(.055+.21*flap+.49*flap**3*(1-walking),.09+.84*flap,run)*free;
    const sweep=-.08*flap*free+.07*watch-.09*sprint;
    // The wings fight for balance, one leading the other on each beat.
    const roll=sprint*(.107*Math.sin(wingPhase)+.071*Math.sin(t*5.7));
    turn('wing1',-.17,.69,.103,spread+roll,0,sweep+roll*.37);
    turn('wing-1',-.17,.69,-.103,-spread+roll,0,sweep-roll*.37);

    // Let each paw travel backwards at ground speed while planted, then
    // bring it forwards under the chest. The hind paw leads on each side.
    for(const leg of legs){
      // Shift from four separate footfalls to a gallop with two brief
      // airborne intervals, reaching further forward on the faster strides.
      const step=(cycle+mix(leg.offset,leg.bound,run))%1;
      const swing=Math.max(0,(step-stance)/(1-stance));
      const arc=Math.sin(Math.PI*swing);
      leg.dx=stride*stance*walking*(step<stance?step/stance-.5:.5*Math.cos(Math.PI*swing));
      // Extend on takeoff and tuck the paws clear of one another on recovery.
      leg.dx+=sprint*(.075*Math.sin(tau*swing)-leg.bend*.092*arc);
      leg.dy=(.104+.074*run+.028*sprint)*walking*arc**2;
      leg.fold=leg.bend*(leg.dy*.68+.018*Math.sin(step*tau)*walking);
      pose[leg.name].foot=leg;
    }
    for(let b=0;b<buffers.length;b++){
      const attr=buffers[b],out=attr.array,src=rest[b];
      for(let j=0;j<ranges.length-1;j++){
        const {name,start}=ranges[j],end=ranges[j+1].start[b];
        const m=pose[name].elements,leg=pose[name].foot;
        for(let i=start[b];i<end;i+=3){
          const x=src[i],y=src[i+1],z=src[i+2];
          if(leg){
            const w=Math.min(1,Math.max(0,(.57-y)/.435));
            out[i]=x*(1+stretch*(1-w))+w*leg.dx+4*w*(1-w)*leg.fold;
            out[i+1]=y+w*leg.dy+(1-w)*bob;
            out[i+2]=z+(1-w)*sway;
          }else{
            out[i]=m[0]*x+m[4]*y+m[8]*z+m[12];
            out[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
            out[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
          }
        }
      }
      attr.needsUpdate=true;
    }
    light.opacity=.87+.065*Math.sin(t*4.5)+.035*Math.sin(t*27);
  };
  return group;
}
