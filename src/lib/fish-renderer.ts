import { yellowfinMesh } from './yellowfin-mesh';
import { fishMesh } from './fish-mesh';
import { butterflyfishMesh } from './butterflyfish-mesh';

const species = ['silver', 'yellowfin', 'butterfly'] as const;
export type Species = typeof species[number];

const vertexSource = `
attribute vec3 position, normal;
attribute vec2 uv;
attribute float fin;
uniform vec4 pose; // yaw, pitch, roll, tail phase
uniform vec4 placement; // normalized screen coordinates and projection scale
uniform vec3 swim; // distance, turn rate, effort
uniform mediump int kind;
uniform float time, daylight;
uniform vec2 viewport;
varying vec3 local, surface;
varying vec2 texcoord;
mat2 rotate(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}
void main() {
  // Suspended particles catch light at different depths. Wrap the field a
  // little outside the viewport so each point drifts in and out smoothly.
  if (kind == 3) {
    float depth = position.z;
    vec2 flow = vec2(1.8*time + 6.*sin(.26*time + position.y*16.), -2.5*time);
    vec2 drift = flow * (.38 + depth) / viewport;
    drift.y += (1. - daylight) * (.07 + .17*depth);
    vec2 location = 2.04 * (fract(position.xy + drift) - .5);
    gl_Position = vec4(location, .95, 1.);
    gl_PointSize = (1.3 + 2.1*depth*depth) * placement.z;
    float beam = exp(-3.8*pow(abs(location.x - .43*location.y - .39),2.));
    texcoord = vec2(depth, (.2 + .8*beam) * (.72 + .28*sin(time*.73 + position.x*39.)));
    return;
  }
  vec3 p = position, n = normal;
  // The tuna's stiff forebody transfers most of its stroke to the tail.
  // The smaller fish bend farther forward along the spine.
  float root = kind == 1 ? -40. : -100.;
  float hinge = kind == 0 ? 116. : 140.;
  float span = hinge - root;
  float t = clamp((p.x - root) / span, 0., 1.);
  float wave = pose.w - 2.35*t;
  float bend = swim.z * sin(wave) + swim.y * 26.;
  float slope = (2.*t*bend - 2.35*t*t*swim.z*cos(wave)) / span;
  // Rotate the caudal fin as a unit with a delayed change of incidence.
  float tail = max(0., p.x - hinge);
  float angle = atan(slope) + smoothstep(0., 20., tail) * .30*sin(wave - 1.1);
  vec2 crossSection = rotate(angle) * vec2(tail, p.z);
  p.x += crossSection.x - tail - .6*t*t*t*bend*bend/span;
  p.z = crossSection.y + t*t*bend;
  n.xz = rotate(angle) * n.xz;
  // The paired pectorals paddle on a slower beat and spread on the outside of a turn.
  float spanwise = max(0., abs(position.z) - 27.);
  float paddle = (kind == 2 ? .60 : .17) * sin(pose.w*.69 + fin*.22 - spanwise*.018);
  float feather = paddle - .3*fin*swim.y;
  p.y += abs(fin)*spanwise*sin(feather);
  p.z += fin*spanwise*(cos(feather) - 1.);
  n.yz = rotate(-fin*feather) * n.yz;
  p.xz = rotate(.018*sin(pose.w + .45)) * p.xz;
  p.yz = rotate(pose.z) * p.yz;
  n.yz = rotate(pose.z) * n.yz;
  p.xy = rotate(pose.y) * p.xy;
  n.xy = rotate(pose.y) * n.xy;
  p.xz = rotate(-pose.x) * p.xz;
  n.xz = rotate(-pose.x) * n.xz;
  float w = 1. - p.z/(1450. + 1400.*swim.x);
  gl_Position = vec4(placement.xy*w + p.xy*placement.zw, (swim.x*1.6-.9-p.z*.0004)*w, w);
  local = position;
  texcoord = uv;
  surface = n;
}`;

const fragmentSource = `
precision highp float;
uniform sampler2D skin;
uniform mediump int kind;
uniform vec3 swim;
uniform float daylight;
uniform float time;
uniform float visibility;
uniform vec4 placement;
varying vec3 local, surface;
varying vec2 texcoord;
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
  vec3 gold = mix(vec3(.82,.43,.085), vec3(.97,.78,.29), smoothstep(-75.,55.,y));
  vec3 color = mix(gold, vec3(.92,.9,.70), (1.-smoothstep(-115.,70.,x))*.72);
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
  if (kind == 3) {
    float radius = length(gl_PointCoord - .5);
    float glow = 1. - smoothstep(.03,.5,radius);
    float opacity = glow * texcoord.y * (.08 + .21*daylight) * (.52 + .48*texcoord.x);
    gl_FragColor = vec4(vec3(.68,.92,.98)*opacity, opacity);
    return;
  }
  vec3 n = normalize(surface);
  if (n.z < 0.) n = -n;
  vec3 light = normalize(vec3(-.35,.8,.55));
  float sheen = pow(max(dot(n,normalize(light+vec3(0.,0.,1.))),0.),18.);
  vec3 lit;
  if (kind == 1) {
    lit = tunaColor(texcoord,n);
  } else if (kind == 2) {
    lit = reefColor(n,sheen);
  } else {
    vec4 color = texture2D(skin, texcoord);
    if (color.a < .32) discard;
    lit = color.rgb*(.76+.3*max(dot(n,light),0.)) + vec3(.1,.16,.18)*sheen;
  }
  // The brightest shaft enters from above the right shoulder of the scene.
  // Its reflections move along the back, leaving the underside in blue shadow.
  float ray = placement.x - .43*placement.y;
  float sun = exp(-3.2*pow(abs(ray-.39), 2.)) * daylight;
  float ripple = sin(local.x*.038 + local.y*.018 + time*1.4 + ray*16.);
  float caustic = smoothstep(.56,1.,ripple) * max(0., n.y);
  lit *= .83 + .17*sun + .34*sun*caustic;
  lit += vec3(.15,.25,.29) * sun * pow(1.-abs(n.z), 3.) * max(0., n.y);
  // Attenuate reds with distance and scatter ambient light back into the silhouette.
  vec3 water = mix(vec3(.02,.095,.145), vec3(.044,.225,.29), daylight);
  vec3 transmission = exp(-vec3(1.87,1.43,1.08)*swim.x);
  lit *= mix(vec3(.45,.62,.72),vec3(1.),daylight);
  float alpha = visibility * (.99 - .27*swim.x);
  gl_FragColor = vec4(mix(water,lit,transmission)*alpha,alpha);
}`;

export interface FishPose {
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
  visibility: number;
}

export function createFishRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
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
  const meshes = [fishMesh(), yellowfinMesh(), butterflyfishMesh()];
  const vertices: number[] = [];
  const indices: number[] = [];
  const ranges = meshes.map(mesh => {
    const start = vertices.length / 9;
    const offset = indices.length * Uint16Array.BYTES_PER_ELEMENT;
    for (const value of mesh.vertices) vertices.push(value);
    for (const index of mesh.indices) indices.push(start + index);
    return { count: mesh.indices.length, offset };
  });
  const firstParticle = vertices.length / 9;
  const maxParticles = 200;
  for (let i = 0; i < maxParticles; i++) {
    vertices.push(Math.random(), Math.random(), Math.random(), 0, 0, 0, 0, 0, 0);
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
  const time = gl.getUniformLocation(program, 'time');
  const visibility = gl.getUniformLocation(program, 'visibility');
  const viewport = gl.getUniformLocation(program, 'viewport');
  return (fish: FishPose[], width: number, height: number, light: number, seconds: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(daylight, light);
    gl.uniform1f(time, seconds);
    gl.uniform2f(viewport, width, height);
    gl.uniform1i(kind, 3);
    gl.uniform4f(placement, 0, 0, canvas.width / width, 0);
    gl.drawArrays(gl.POINTS, firstParticle, Math.min(maxParticles, Math.round(width * height / 6800)));
    for (const f of fish) {
      if (f.x * width < -f.length || f.x * width > width + f.length) continue;
      const id = species.indexOf(f.type);
      const range = ranges[id];
      const scale = f.length / 200;
      gl.uniform1i(kind, id);
      gl.uniform4f(placement, 2*f.x-1, 1-2*f.y, scale/width, scale/height);
      gl.uniform4f(pose, f.yaw, f.pitch, f.bank, f.phase);
      gl.uniform3f(swim, f.depth, f.turn, f.effort);
      gl.uniform1f(visibility, f.visibility);
      gl.drawElements(gl.TRIANGLES, range.count, gl.UNSIGNED_SHORT, range.offset);
    }
  };
}
