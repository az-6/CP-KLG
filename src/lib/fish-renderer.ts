import { yellowfinMesh } from './yellowfin-mesh';
import { fishMesh } from './fish-mesh';
import { butterflyfishMesh } from './butterflyfish-mesh';
import { limestone, monumentLayout, monumentMesh, monumentVertex } from './monument';
import { animalColor, animalVertex, crustaceanMesh } from './reef-animals';

import { catalogColor, catalogFishMesh, squidMesh } from './catalog-mesh';
import type { BottomPose } from './reef-animals';

// Shader material ids 3–5 belong to the stone, shadow and crustaceans.
const species = { silver: 0, yellowfin: 1, butterfly: 2, squid: 6, bonito: 7, hairtail: 8, grouper: 9, snapper: 10, mahi: 11 };
export type Species = keyof typeof species;

const vertexSource = `
attribute vec3 position, normal;
attribute vec2 uv;
attribute float fin;
uniform mediump int kind;
uniform float clock;
uniform vec4 pose; // yaw, pitch, roll, tail phase
uniform vec4 placement; // normalized screen coordinates and projection scale
uniform vec3 swim; // distance, turn rate, effort
varying vec3 local, surface;
varying vec2 texcoord;
mat2 rotate(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}
void main() {
  ${animalVertex}
  ${monumentVertex}
  vec3 p = position, n = normal;
  // A wave travels from the shoulder to the caudal peduncle. The tail trails a turn.
  float t = clamp((p.x + 116.) / 320., 0., 1.);
  float stroke = pose.w - 3.7*t;
  float sweep = swim.z * sin(stroke) + swim.y * 31.;
  float slope = (2.*t*sweep - 3.7*t*t*swim.z*cos(stroke)) / 320.;
  p.z += t*t*sweep;
  p.x -= .5*t*t*t*sweep*sweep / 240.;
  n.x -= n.z*slope;
  if (kind == 6) {
    float arms = smoothstep(63.,190.,position.x);
    p.y += arms*12.*sin(pose.w*1.4-position.x*.05+position.z*.12);
    if (uv.x == 1.) p.z += 10.*sin(pose.w*1.5+position.x*.05);
    if (uv.x == 0.) p.yz *= 1.+.052*sin(pose.w);
  }
  if (kind == 7 && uv.x == 2.) p.y *= .73;
  if (kind == 8) p.y += 18.*sin(pose.w*.62-position.x*.027)*t;
  float flap = abs(fin)*max(0.,abs(position.z)-26.);
  p.y += flap * (.31*sin(pose.w*.72+fin*.28) - .18*fin*swim.y);
  p.z += flap * fin * .15*cos(pose.w*.72);
  p.yz = rotate(pose.z) * p.yz;
  n.yz = rotate(pose.z) * n.yz;
  p.xy = rotate(pose.y) * p.xy;
  n.xy = rotate(pose.y) * n.xy;
  p.xz = rotate(-pose.x) * p.xz;
  n.xz = rotate(-pose.x) * n.xz;
  float w = 1. - p.z/850.;
  // Non-overlapping depth ranges keep the nearer animal solid even in a turn.
  gl_Position = vec4(placement.xy*w + p.xy*placement.zw, (swim.x*1.3-.68-p.z*.00065)*w, w);
  local = position;
  texcoord = uv;
  surface = n;
}`;

const fragmentSource = `
precision highp float;
uniform sampler2D skin;
uniform mediump int kind;
uniform float clock, exposure, visibility;
uniform vec3 swim;
uniform float daylight;
varying vec3 local, surface;
varying vec2 texcoord;
${limestone}
${catalogColor}
vec3 tunaColor(vec2 material, vec3 n) {
  float up = material.y;
  vec3 silver = mix(vec3(.41,.55,.60), vec3(.77,.81,.77), smoothstep(.18,.86,-up));
  vec3 base = mix(silver, vec3(.048,.14,.22), smoothstep(-.04,.65,up));
  base += vec3(.008,.09,.13) * exp(-18.*abs(up-.4));
  float flank = smoothstep(-95.,-30.,local.x) * (1.-smoothstep(.0,.48,up)) * smoothstep(-1.,-.6,up);
  float bars = pow(max(0.,cos(local.x*.20 + up*3.8)),5.);
  base -= vec3(.095,.092,.085) * flank * bars;
  base += vec3(.18,.13,.035) * exp(-28.*abs(up-.02)) * smoothstep(-110.,-52.,local.x);
  float scales = sin(.95*local.x+1.3*local.y)*sin(.93*local.x-1.2*local.y);
  // Reuse a clean patch of flank from the school photograph for the skin grain.
  vec2 patch = vec2(.48 + .105*sin(local.x*.016), .53 - .115*up);
  float detail = texture2D(skin,patch).g - texture2D(skin,patch+vec2(.014,.008)).g;
  base += .012*scales + .56*detail;
  float cheek = (1.-smoothstep(-142.,-104.,local.x)) * (1.-smoothstep(.1,.85,abs(up)));
  base += cheek * vec3(.12,.095,.055) * (.55+.45*cos(local.y*.13));
  if (material.x > .5) {
    float rays = .017*cos(local.x*.75 + local.y*.42 + abs(local.z)*.62);
    base = material.x < 1.5 ? vec3(.11,.23,.29)+rays : vec3(.74,.62,.27)+rays;
  }
  if (kind == 7) {
    if (material.x > .5) base = vec3(.11,.23,.28);
    else {
      float stripes = sin(local.x*.27 + 2.4*sin(up*7.));
      base += vec3(.12,.22,.24)*smoothstep(.2,.62,up);
      base -= .21 * smoothstep(.1,.85,stripes)*smoothstep(.07,.5,up)*smoothstep(-88.,-36.,local.x);
    }
  }
  if (material.x > 2.5) base = vec3(.12,.19,.21);
  if (material.x > 3.5) base = vec3(.57,.52,.31);
  if (material.x > 4.5) base = vec3(.015,.034,.046);
  vec3 key = normalize(vec3(-.35,.84,.43));
  vec3 halfVector = normalize(key + vec3(0.,0.,1.));
  float rim = pow(1.-abs(n.z),3.);
  float specular = pow(max(dot(n,halfVector),0.), material.x > 2.5 ? 24. : 13.);
  return base*(.53 + .68*max(dot(n,key),0.) + .16*max(-n.y,0.)) +
    vec3(.37,.46,.50)*specular + vec3(.08,.15,.18)*rim;
}

vec3 reefColor(vec3 n, float sheen) {
  float x = local.x, y = local.y;
  vec3 blue = vec3(.04,.16,.27);
  vec3 rim = vec3(.29,.78,.88);
  vec3 gold = mix(vec3(1.24,.54,.045), vec3(1.32,.87,.17), smoothstep(-75.,55.,y));
  vec3 color = mix(gold, vec3(.98,.94,.72), (1.-smoothstep(-115.,70.,x))*.65);
  // Diagonal striations follow the curved flank, bending around the lateral line.
  float stripe = .32*x + .22*abs(y+.08*x);
  color *= .94 + .06*cos(stripe);
  float mask = abs(x + 128. - .34*y);
  color = mix(color, rim, 1.-smoothstep(20.,25.,mask));
  color = mix(color, blue, 1.-smoothstep(14.,18.,mask));
  float gill = x + 85. + .006*y*y;
  color *= 1. - .23*exp(-.22*abs(gill))*(1.-smoothstep(32.,51.,abs(y)));
  color += .04*sin(x*.83+.24*y)*sin(y*.95)*smoothstep(-100.,-76.,x);
  if (texcoord.x > .5) {
    float radius = x > 153. ? x-100. : abs(y) + .002*x*x;
    color = gold*(.86+.09*sin(x*.51+y*.24));
    color = mix(color, blue, smoothstep(88.,98.,radius));
    color = mix(color, rim, smoothstep(103.,108.,radius));
    if (texcoord.x > 1.5) color = vec3(.94,.55,.12) + .075*cos(y*1.14+x*.25);
  }
  float spot = length(local.xy-vec2(76.,68.));
  color = mix(color, vec3(.86,.98,.93), 1.-smoothstep(25.,29.,spot));
  color = mix(color, blue*.55, 1.-smoothstep(19.,22.,spot));
  if (texcoord.x > 2.5) color = blue;
  if (texcoord.x > 3.5) color = rim;
  if (texcoord.x > 4.5) color = vec3(.012,.034,.05)+.9*pow(max(dot(n,normalize(vec3(-.18,.23,1.))),0.),56.);
  return color*(.66+.35*max(n.y,0.)+.18*n.z)+vec3(.2,.24,.26)*sheen;
}

void main() {
  ${animalColor}
  if (kind == 3 || kind == 4) {
    gl_FragColor = stoneColor();
    return;
  }
  vec3 n = normalize(surface);
  if (n.z < 0.) n = -n;
  vec3 light = normalize(vec3(-.35,.8,.55));
  float sheen = pow(max(dot(n,normalize(light+vec3(0.,0.,1.))),0.),18.);
  vec3 lit;
  if (kind == 1 || kind == 7) {
    lit = tunaColor(texcoord,n);
  } else if (kind == 2) {
    lit = reefColor(n,sheen);
  } else if (kind >= 6) {
    lit = catalogSurface(n,sheen);
  } else {
    vec4 color = texture2D(skin, texcoord);
    if (color.a < .32) discard;
    lit = color.rgb*(.76+.3*max(dot(n,light),0.)) + vec3(.1,.16,.18)*sheen;
  }
  // Water absorbs contrast and warm wavelengths. The fish itself stays opaque.
  vec3 water = mix(vec3(.025,.115,.17), vec3(.05,.24,.32), daylight);
  vec3 transmission = exp(-vec3(1.45,1.19,.91)*swim.x);
  lit *= mix(vec3(.58,.76,.83),vec3(1.),daylight);
  gl_FragColor = vec4(mix(water,lit,transmission)*visibility,visibility);
}`;

export interface FishPose {
  visibility: number;
  type: Species;
  x: number;
  y: number;
  length: number;
  yaw: number;
  pitch: number;
  bank: number;
  phase: number;
  depth: number;
  turn: number;
  effort: number;
}

export function createFishRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement, swimmers: Species[], bottom: BottomPose[]) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const vertices: number[] = [];
  const indices: number[] = [];
  const ranges = new Map<string, {count: number; offset: number}>();
  function addMesh(name: string, mesh: ReturnType<typeof fishMesh>) {
    const start = vertices.length / 9;
    const offset = indices.length * Uint16Array.BYTES_PER_ELEMENT;
    for (const value of mesh.vertices) vertices.push(value);
    for (const index of mesh.indices) indices.push(start + index);
    ranges.set(name, {count: mesh.indices.length, offset});
  }
  addMesh('silver', fishMesh());
  addMesh('butterfly', butterflyfishMesh());
  addMesh('monument', monumentMesh());
  for (const model of new Set(swimmers)) {
    if (model === 'silver' || model === 'butterfly') continue;
    if (model === 'yellowfin' || model === 'bonito') {
      if (!ranges.has('yellowfin')) addMesh('yellowfin', yellowfinMesh());
      ranges.set('bonito', ranges.get('yellowfin')!);
    } else {
      addMesh(model, model === 'squid' ? squidMesh() : catalogFishMesh(model));
    }
  }
  for (const {type} of bottom) {
    if (!ranges.has(type)) addMesh(type, crustaceanMesh(type));
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  for (const [name, size, offset] of [['position',3,0], ['normal',3,3], ['uv',2,6], ['fin',1,8]] as const) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 36, offset * 4);
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  const pose = gl.getUniformLocation(program, 'pose');
  const kind = gl.getUniformLocation(program, 'kind');
  const swim = gl.getUniformLocation(program, 'swim');
  const placement = gl.getUniformLocation(program, 'placement');
  const daylight = gl.getUniformLocation(program, 'daylight');
  const clock = gl.getUniformLocation(program, 'clock');
  const exposure = gl.getUniformLocation(program, 'exposure');
  const visibility = gl.getUniformLocation(program, 'visibility');
  return (fish: FishPose[], width: number, height: number, light: number, waterHeight: number,
          reef: {height: number; offset: number; light: number; time: number; disturbance: number}) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(daylight, light);
    if (reef.light > 0) {
      const { unit, cap, baseline } = monumentLayout(width, height, reef.height, reef.offset);
      const monument = ranges.get('monument')!;
      gl.uniform4f(placement, 0, 1 - 2*baseline/height, 2*unit/width, 2*cap/height);
      gl.uniform1f(clock, reef.time);
      gl.uniform1f(exposure, reef.light);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const pass of [4, 3]) {
        gl.uniform1i(kind, pass);
        gl.drawElements(gl.TRIANGLES, monument.count, gl.UNSIGNED_SHORT, monument.offset);
      }
      // Each small fish follows an ellipse around a different group of
      // letters. It changes depth above the stone, then ducks behind it.
      gl.uniform1f(visibility, reef.light);
      for (let i = 0; i < 3; i++) {
        const id = i === 1 ? 0 : 2;
        const orbit = reef.time * (.31 + i*.044) + i*2.12 + .65;
        const reach = Math.sin(orbit), front = Math.cos(orbit);
        const x = width * .5 + unit * ((i-1)*5.85 + reach*2.15);
        const lift = .60 + .24*front + .97*reach*reach + .11*Math.sin(orbit*4);
        const y = baseline - cap * (lift + reef.disturbance * (1.35 + .43*i));
        const scale = Math.max(14, unit*(i === 1 ? 1.14 : .82))/200;
        gl.uniform1i(kind, id);
        gl.uniform4f(placement, 2*x/width-1, 1-2*y/height, scale/width, scale/height);
        gl.uniform4f(pose, Math.PI-orbit, .23*reach, .12*front, reef.time*6.3+i);
        gl.uniform3f(swim, .43-.31*front, -.31, 16);
        const smallFish = ranges.get(id === 0 ? 'silver' : 'butterfly')!;
        gl.drawElements(gl.TRIANGLES, smallFish.count, gl.UNSIGNED_SHORT, smallFish.offset);
      }
      gl.uniform1i(kind, 5);
      for (const animal of bottom) {
        const {type, x, y, size, stride, rockEdge, phase} = animal;
        const range = ranges.get(type)!;
        gl.uniform4f(placement, 2*x/width-1, 1-2*y/height, 2*size/width, 2*Math.abs(size)/height);
        gl.uniform4f(pose, phase, stride, (rockEdge-x)/Math.abs(size), 0);
        gl.drawElements(gl.TRIANGLES, range.count, gl.UNSIGNED_SHORT, range.offset);
      }
      gl.disable(gl.BLEND);
    }
    for (const f of fish) {
      if (!f.visibility) continue;
      const id = species[f.type];
      const range = ranges.get(f.type)!;
      gl.uniform1f(visibility, f.visibility);
      const scale = f.length / 200;
      gl.uniform1i(kind, id);
      gl.uniform4f(placement, 2*f.x-1, 1-2*f.y*waterHeight/height, scale/width, scale/height);
      gl.uniform4f(pose, f.yaw, f.pitch, f.bank, f.phase);
      gl.uniform3f(swim, f.depth, f.turn, f.effort);
      gl.drawElements(gl.TRIANGLES, range.count, gl.UNSIGNED_SHORT, range.offset);
    }
  };
}
