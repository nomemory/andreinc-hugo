import * as T from './three.js';

// Outlines and facial landmarks in half-resolution article photo coordinates.
// Eye and lip entries give the centre and two radii in that same space.
const portraits = {
  blue: {
    file: 'blue-tree-masks', tint: 0x7deaff,
    eyes: [[149,363,12,8],[250,372,10,8]], lips: [199,467,16,6], nose: [197,422],
    outline: [136,330,137,269,142,255,152,245,166,242,179,243,188,253,201,255,213,248,223,248,239,257,250,275,255,307,252,338,242,342,256,345,258,401,250,405,258,418,256,439,243,457,239,477,225,500,213,502,169,501,158,492,152,462,156,451,144,447,137,434,138,414,146,404,138,401,137,339,148,337]
  },
  red: {
    file: 'red-mask', tint: 0xff903d,
    eyes: [[237,356,11,5],[314,355,12,6]], lips: [275,440,29,5], nose: [276,410],
    outline: [207,210,239,214,278,209,309,204,327,205,350,223,354,267,350,274,355,285,352,290,357,316,354,321,359,375,357,395,362,413,357,421,362,438,359,441,362,460,357,493,348,514,337,527,321,535,286,537,261,535,244,526,225,507,214,477,209,423,211,411,207,388,211,351,205,322,206,293,203,273]
  },
  green: {
    file: 'fluorescent-mask', tint: 0x98ffce,
    eyes: [[163,328,6,8],[310,343,17,12]], lips: [267,512,32,14], nose: [263,466],
    outline: [215,530,194,510,177,466,160,441,168,423,193,393,172,409,154,399,176,372,149,366,155,347,171,343,154,340,159,316,178,295,202,286,236,300,231,283,205,266,170,254,175,243,204,237,240,258,250,278,245,247,193,220,161,219,131,199,112,192,132,180,167,197,126,167,174,175,185,203,205,195,231,223,201,178,216,178,250,213,218,162,240,149,273,208,255,145,270,131,292,142,275,198,311,150,338,140,341,155,289,226,344,183,371,187,317,220,288,247,360,207,378,203,360,227,312,253,300,279,352,248,381,247,402,264,396,285,410,311,399,331,410,350,401,372,370,392,405,382,399,431,382,461,311,493,323,544,329,550,316,558,335,568,324,592,301,639,287,647,257,644,230,617,212,577,210,548]
  },
  gold: {
    file: 'illuminated-mask', tint: 0xffd484,
    eyes: [[231,429,22,8],[313,429,22,8]], lips: [271,560,44,7], nose: [271,498],
    outline: [202,352,178,332,164,303,185,314,184,279,210,300,208,263,231,289,239,252,256,281,265,256,273,243,290,280,308,252,314,292,340,264,337,304,365,282,360,317,385,306,373,331,344,353,358,398,373,383,390,380,398,388,394,406,378,432,376,453,381,469,399,471,412,483,414,504,404,517,385,521,370,511,362,527,337,558,337,577,331,586,323,588,311,614,297,630,278,638,262,638,242,629,228,612,217,588,205,581,205,557,176,522,171,506,158,517,140,517,128,504,128,482,139,470,161,466,166,449,161,422,151,400,150,386,156,379,170,380,185,395]
  },
  left: {
    file: 'paired-masks', tint: 0x47faff,
    eyes: [[78,413,5,3],[135,395,15,4]], lips: [102,488,14,3], nose: [93,440],
    outline: [70,428,73,393,84,367,99,357,96,346,85,328,83,306,101,314,113,332,120,281,132,247,142,253,147,284,144,314,158,293,183,278,173,304,149,334,146,342,173,336,177,353,165,381,163,397,173,406,169,422,159,431,141,470,141,482,116,530,106,537,98,532,83,495,78,466,68,461,63,442]
  },
  right: {
    file: 'paired-masks', tint: 0xffafd7,
    eyes: [[357,361,10,4],[432,348,18,5]], lips: [392,438,16,3], nose: [382,408],
    outline: [342,365,343,344,339,322,349,307,368,310,389,300,375,299,375,291,389,288,365,274,354,242,367,243,387,258,405,191,414,181,423,194,432,249,456,232,484,224,476,246,456,267,427,281,439,280,439,291,466,291,476,309,462,331,467,344,464,352,475,360,478,374,471,384,460,388,452,405,441,426,441,437,412,486,403,491,393,490,373,462,358,440,353,413,343,410,342,400,333,394,330,381,335,372]
  }
};

const loader = new T.TextureLoader();
const photos = new Map();

function photograph(file) {
  if (!photos.has(file)) {
    const texture = loader.load('/images/2026-11-20-the-botanical-garden-after-dark/' + file + '.jpg');
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    photos.set(file, texture);
  }
  return photos.get(file);
}

// Cut grooves beside rounded ridges. Each quadratic stroke follows a line of
// the original paintwork. Width is in image units and height in metres.
function relief(id, box) {
  const stride = Math.ceil(box.max.x)+1;
  const field = new Float32Array(stride*(Math.ceil(box.max.y)+1));
  function stroke(ax,ay,bx,by,cx,cy,w,h) {
    const steps = Math.ceil(Math.hypot(ax-bx,ay-by)+Math.hypot(cx-bx,cy-by));
    for (let i=1;i<steps;i++) {
      const t=i/steps,u=1-t, x=u*u*ax+2*t*u*bx+t*t*cx, y=u*u*ay+2*t*u*by+t*t*cy;
      const taper=Math.sqrt(4*t*u), r=w*(.4+.6*taper);
      for (let v=Math.max(0,Math.floor(y-r)); v<=Math.min(box.max.y,y+r); v++) {
        for (let a=Math.max(0,Math.floor(x-r)); a<=Math.min(box.max.x,x+r); a++) {
          const d = 1-((x-a)**2+(y-v)**2)/(r*r);
          if (d>0) field[v*stride+a]=Math.max(field[v*stride+a],h*taper*d*d);
        }
      }
    }
  }
  if (id==='blue') {
    stroke(194,248,190,333,197,433,11,.067);
    for (const sign of [-1,1]) {
      const x = n=>196+sign*n;
      stroke(x(6),253,x(38),290,x(58),325,8,.041);
      stroke(x(55),335,x(13),340,x(22),381,8,.046);
      stroke(x(22),381,x(30),399,x(59),408,7,.034);
      stroke(x(3),436,x(21),439,x(44),456,6,.028);
      for(let j=0;j<4;j++) stroke(x(12+j*9),257+j*12,x(24+j*8),248+j*12,x(35+j*6),248+j*12,5,.021);
    }
  } else if (id==='red') {
    for (const s of [-1,1]) {
      const x = n=>277+s*n;
      for (let j=0;j<5;j++) stroke(x(5),273+j*20,x(31),238+j*21,x(75),262+j*20,10,.041);
      for (let j=0;j<4;j++) stroke(x(16),469+j*17,x(64),436+j*22,x(84),392+j*25,9,.036);
      stroke(x(20),456,x(9),482,283,531,7,.035);
    }
    stroke(272,283,276,361,277,418,9,.045);
  } else if (id==='gold') {
    for (const s of [-1,1]) {
      const x=n=>272+s*n;
      for(let j=0;j<5;j++) stroke(x(j*16),344,x(j*25),283+j*10,x(j*28),244+j*15,14,.061);
      stroke(x(3),430,x(22),364,x(81),406,15,.063);
      stroke(x(6),442,x(56),484,x(85),423,13,.042);
      stroke(x(85),466,x(31),488,x(36),526,10,.035);
    }
    stroke(194,365,272,335,350,365,13,.033);
    stroke(213,530,267,559,329,528,9,.036);
  } else if (id==='green') {
    for (const [x,y] of [[121,181],[173,247],[226,155],[266,136],[338,142],[370,182],[376,207]]) {
      stroke(268,271,(268+x)/2, y+18,x,y,17,.063);
    }
    stroke(257,261,236,415,277,492,28,.074);
    stroke(272,328,333,270,410,310,25,.055);
    stroke(146,302,183,267,237,325,20,.051);
    for(let i=0;i<3;i++) stroke(287,377+i*34,350,416+i*32,406,345+i*37,16,.037);
  } else {
    const left = id==='left';
    const x = left ? 123 : 402, y = left ? 344 : 289;
    for(const s of [-1,0,1]) {
      const endX=x+11+s*(left?51:65), endY=y-103+Math.abs(s)*52;
      stroke(x+s*12,y,endX-8,endY+23,endX,endY, s?10:17,.072);
    }
    if(left) {
      stroke(81,366,111,364,130,335,7,.03);
      stroke(102,401,138,370,164,389,9,.045);
      stroke(99,425,136,472,110,509,8,.047);
      stroke(90,433,132,426,151,459,5,.029);
    } else {
      stroke(391,345,356,306,342,334,9,.046);
      stroke(396,343,437,296,465,340,9,.046);
      stroke(385,378,454,425,407,471,8,.036);
      stroke(375,378,344,422,386,476,7,.032);
    }
  }
  return p=>field[Math.round(p.y)*stride+Math.round(p.x)];
}

// Subdivide each triangle along its longest edge to round the brow and cheeks
// without losing the fine tips of the headdresses or the irregular silhouette.
function carving(name,{outline, nose, eyes}) {
  const points = [];
  for (let i=0; i<outline.length; i+=2) points.push(new T.Vector2(outline[i], outline[i+1]));
  const box = new T.Box2().setFromPoints(points);
  const height = relief(name,box);
  const mid = box.getCenter(new T.Vector2());
  const size = box.getSize(new T.Vector2());
  const scale = 1.55 / size.y;
  const vertices = [], uv = [], indices = [], cache = new Map();
  function vertex(p, rear=false) {
    const key = p.x + ',' + p.y + ',' + rear;
    if (cache.has(key)) return cache.get(key);
    const x = (p.x-mid.x)*scale, y = (mid.y-p.y)*scale;
    const bell = (cx,cy,w,h) => Math.exp(-(((p.x-cx)*scale/w)**2 + ((p.y-cy)*scale/h)**2));
    let z = .15 - .12*(2*x/(size.x*scale))**2 - .055*y*y;
    z += .115*bell(...nose,.09,.16) + .05*bell(nose[0],nose[1]-size.y*.12,.063,.22);
    for (const [ex,ey] of eyes) z -= .036*bell(ex,ey,.11,.07);
    const id = vertices.length/3;
    vertices.push(x,y,rear ? -.19-.39*x*x : z+height(p));
    uv.push(p.x/543,1-p.y/724);
    cache.set(key,id);
    return id;
  }
  const maxEdge = (size.y/99)**2;
  function split(a,b,c) {
    const ab = a.distanceToSquared(b), bc = b.distanceToSquared(c), ca = c.distanceToSquared(a);
    if (Math.max(ab,bc,ca) < maxEdge) {
      indices.push(vertex(a),vertex(c),vertex(b));
      return;
    }
    if (bc>ab && bc>=ca) [a,b,c]=[b,c,a];
    else if (ca>ab && ca>bc) [a,b,c]=[c,a,b];
    const m = a.clone().lerp(b,.5);
    split(a,m,c);
    split(m,b,c);
  }
  const triangles = T.ShapeUtils.triangulateShape(points,[]);
  for (const [a,b,c] of triangles) split(points[a],points[b],points[c]);
  const frontCount = indices.length;
  function edge(a,b) {
    if (a.distanceToSquared(b)>=maxEdge) {
      const m = a.clone().lerp(b,.5);
      edge(a,m);
      edge(m,b);
    } else {
      indices.push(vertex(a),vertex(b),vertex(a,true),vertex(a,true),vertex(b),vertex(b,true));
    }
  }
  points.forEach((p,i) => edge(p,points[(i+1)%points.length]));
  for (const [a,b,c] of triangles) indices.push(vertex(points[a],true),vertex(points[b],true),vertex(points[c],true));
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices.slice(0,frontCount));
  geo.computeVertexNormals();
  geo.setIndex(indices);
  geo.addGroup(0,frontCount,0);
  geo.addGroup(frontCount,indices.length-frontCount,1);
  return geo;
}

// Keep the original painted features. Pull the neighbouring pixels over the
// eyes during a blink and part the lips around a dark opening during speech.
const facialMotion = `
  varying vec3 carvingNormal, toViewer;
  uniform vec4 eyeA, eyeB, lips;
  uniform vec3 lightColor;
  uniform float blink, opening, focus;
  vec3 eye(inout vec2 p, vec4 feature, inout float shadow) {
    vec2 d = (p-feature.xy)/feature.zw;
    float falloff = exp(-dot(d,d)*0.46);
    shadow *= 1.-.73*falloff;
    p.y += d.y*feature.w*blink*falloff*3.;
    d.y /= 1.0 - 0.94*blink;
    float socket = 1.-smoothstep(.72,1.08,length(d));
    vec2 iris = d - clamp(normalize(toViewer).xy,vec2(-.65),vec2(.65))*.64;
    iris.x *= feature.z/feature.w;
    float radius = length(iris);
    float ring = smoothstep(.34,.55,radius)*(1.-smoothstep(.55,.82,radius));
    shadow *= 1.-.94*socket;
    float glint = 1.-smoothstep(.05,.23,length(iris-vec2(-.24,-.26)));
    vec3 ivory = mix(lightColor,vec3(.85,.89,.76),.67);
    return socket * (1.-blink) * (ivory*(.23*ring+.028*smoothstep(.35,.68,radius)) + glint*1.35);
  }
`;
const paintedSurface = `
  vec2 p = vec2(vMapUv.x*543.,(1.-vMapUv.y)*724.);
  float shadow = 1.;
  vec3 gaze = eye(p,eyeA,shadow);
  gaze += eye(p,eyeB,shadow);
  vec2 d = (p-lips.xy)/lips.zw;
  float width = max(0.,1.-d.x*d.x);
  float gap = .14*opening*width;
  p.y -= sign(d.y)*lips.w*gap*exp(-abs(d.y)*.35);
  vec3 paint = texture2D(map, vec2(p.x/543.,1.-p.y/724.)).rgb;
  paint = pow(paint,vec3(.82));
  paint = mix(paint,vec3(dot(paint,vec3(.23,.68,.09))),.21);
  vec3 N = normalize(carvingNormal);
  vec3 V = normalize(toViewer);
  vec3 L = normalize(vec3(-.69,.75,.48));
  float key = max(dot(N,L),0.);
  float edge = pow(1.-clamp(dot(N,V),0.,1.),3.);
  float gloss = pow(max(dot(N,normalize(L+V)),0.),38.);
  paint *= (.43+.84*key+.1*focus);
  paint += (.022*gloss+.052*edge)*mix(lightColor,vec3(.72,.79,1.),.6);
  paint *= 1.-.46*smoothstep(.0,.22,gap-abs(d.y));
  paint = paint*shadow + gaze*(.32+.65*focus+.03*opening);
  diffuseColor.rgb *= paint;
`;

export function mask(id) {
  const face = portraits[id];
  const group = new T.Group();
  const uniforms = {
    eyeA: {value:new T.Vector4(...face.eyes[0])},
    eyeB: {value:new T.Vector4(...face.eyes[1])},
    lips: {value:new T.Vector4(...face.lips)},
    lightColor: {value:new T.Color(face.tint)},
    blink: {value:0}, opening: {value:0}, focus: {value:0}
  };
  const paint = new T.MeshBasicMaterial({map:photograph(face.file), side:T.DoubleSide});
  paint.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = 'varying vec3 carvingNormal, toViewer;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      carvingNormal = normal;
      toViewer = (cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;
    `);
    shader.fragmentShader = facialMotion + shader.fragmentShader.replace('#include <map_fragment>',paintedSurface);
  };
  const rim = new T.MeshBasicMaterial({map:paint.map,color:0x514950, side:T.DoubleSide});
  const body = new T.Mesh(carving(id,face), [paint,rim]);
  group.add(body);
  // A soft contact shadow hugs the curved bark behind the carving.
  const shade = new T.MeshBasicMaterial({color:0x010108, transparent:true, depthWrite:false});
  shade.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
      `diffuseColor.a *= .85*(1.-smoothstep(.46,1.,length((vUv-.5)*2.)));`);
  };
  shade.defines = {USE_UV:''};
  const shadow = new T.Mesh(new T.CylinderGeometry(.63,.7,2.14,24,1,true,-1.16,2.32),shade);
  shadow.position.set(.03,-.065,-.68);
  group.add(shadow);
  const phase = Object.keys(portraits).indexOf(id)*1.71;
  group.userData.animate = (time,attention,speaking) => {
    const t = time+phase;
    const eyelid = Math.max(0,1-Math.abs(t%(5.1+phase*.18)-.15)/.135);
    // The eyes stir as a visitor approaches and open fully under a steady gaze.
    const awake = T.MathUtils.smoothstep(attention,.06,.78);
    uniforms.blink.value = 1 - awake*(1-eyelid*eyelid*(3-2*eyelid));
    uniforms.focus.value = attention;
    uniforms.opening.value = speaking*(.76+.41*Math.sin(19*t)+.26*Math.sin(32*t));
    body.rotation.y = Math.sin(t*1.1)*.025*attention;
    body.rotation.x = speaking*.005*Math.sin(t*5);
  };
  return group;
}
