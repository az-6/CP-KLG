// Coordinates are in shell lengths, looking slightly down onto the sand.
// The last two attributes carry the gait phase and the joint's range of motion.
type Point = [number, number, number];
export function crustaceanMesh(species: 'crab' | 'lobster' | 'shrimp') {
  const vertices: number[] = [], indices: number[] = [];
  const crab = species === 'crab', shrimp = species === 'shrimp';
  const shell = crab ? 0 : shrimp ? 1 : 2;

  function strip(rows: number, sides: number, material: number, phase: number,
                 point: (t: number, angle: number) => number[]) {
    const start = vertices.length / 9;
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < sides; j++) {
        const [x,y,z,nx,ny,nz,motion] = point(i/rows,j*2*Math.PI/sides);
        vertices.push(x,y,z,nx,ny,nz,material,phase,motion);
        if (i === 0) continue;
        const a = start + (i-1)*sides + j, b = start + (i-1)*sides + (j+1)%sides;
        indices.push(a,b,a+sides,b,b+sides,a+sides);
      }
    }
  }

  function oval([x,y,z]: Point, [w,h,d]: Point, material: number) {
    strip(7,12,material,0,(t,a) => {
      const ring = Math.sin(t*Math.PI);
      const nx = ring*Math.cos(a), ny = Math.cos(t*Math.PI), nz = ring*Math.sin(a);
      return [x+w*nx,y+h*ny,z+d*nz,nx,ny,nz,0];
    });
  }

  function limb(path: Point[], radius: number, material: number, phase: number, motion: number) {
    strip(path.length-1,6,material,phase,(t,a) => {
      const i = Math.round(t*(path.length-1));
      const [x,y,z] = path[i];
      const from = path[Math.max(i-1,0)], to = path[Math.min(i+1,path.length-1)];
      const angle = Math.atan2(to[1]-from[1],to[0]-from[0]);
      const nx = -Math.sin(angle)*Math.cos(a), ny = Math.cos(angle)*Math.cos(a);
      const r = radius*(1-.88*t);
      return [x+nx*r,y+ny*r,z+Math.sin(a)*r,nx,ny,Math.sin(a),motion*t*t];
    });
  }

  oval([0,0,0],crab ? [1.04,.012,.56] : [1.27,.012,.37],5);
  if (crab) {
    oval([0,.42,0],[.61,.27,.39],shell);
    for (const side of [-1,1]) {
      for (let i=0; i<4; i++) {
        const z = (i-1.5)*.16, reach = side*(1.1 - .044*i);
        limb([[side*.4,.35,z],[reach*.8,.51,z],[reach,.25,z],[reach*1.08,.02,z]],.073,0,i*2.8+side,1);
      }
      oval([.23*side,.63,.3],[.064,.078,.063],4);
      oval([.62*side,.41,.49],[.21,.14,.12],0);
      for (const finger of [-1,1]) {
        limb([[.55*side,.44,.52],[.4*side,.48+finger*.07,.55],[.28*side,.52+finger*.05,.55]],.067,3,0,0);
      }
    }
  } else {
    oval([-.34,.39,0],[.54,.24,.23],shell);
    for (let i=0; i<6; i++) {
      const r = .21-i*.017;
      oval([.1+i*.15,.41-.006*i*i,0],[.16,r,r],shell);
    }
    for (const side of [-1,1]) {
      oval([.98,.18,side*.084],[.19,.07,.114],shell);
      oval([-.731,.51,side*.15],[.054,.063,.055],4);
      for (let i=0; i<5; i++) {
        const x = -.61+i*.16, foot = x + (i-2)*.16;
        limb([[x,.33,side*.12],[foot,.39,side*.36],[foot-.06,.16,side*.43],[foot+.05,.017,side*.54]],
          shrimp ? .029 : .043,shell,side+i*2.3,1);
      }
      limb([[-.66,.43,side*.1],[-.94,.73,side*.26],[-1.45,.91+side*.18,side*.44],
        [-1.96,.87+side*.31,side*.62]],.025,3,side,-1);
      if (!shrimp) {
        limb([[-.58,.29,side*.17],[-.87,.18,side*.35],[-1.15,.25,side*.39]],.098,shell,0,0);
        oval([-1.12,.27,side*.38],[.26,.13,.15],shell);
        limb([[-1.14,.24,side*.4],[-1.42,.25,side*.4],[-1.53,.34,side*.4]],.09,shell,0,0);
        limb([[-1.21,.33,side*.4],[-1.38,.42,side*.4],[-1.5,.42,side*.4]],.07,shell,0,0);
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export const animalVertex = `
  if (kind == 5) {
    float stepPhase = pose.x + uv.y;
    vec3 p = position;
    if (fin > .0) {
      p.x += .115 * fin * sin(stepPhase) * pose.y;
      p.y += .098 * fin * max(cos(stepPhase),0.) * abs(pose.y);
    }
    if (fin < .0) p.y += .18 * sin(clock*1.7+uv.y) * fin;
    vec2 projected = vec2(p.x, p.y - .33*p.z);
    gl_Position = vec4(placement.xy + projected*placement.zw, uv.x > 4.5 ? -.29 : -.38-p.z*.09, 1.);
    surface = normal;
    local = position;
    // Distance from the edge of the foreground rock in shell lengths.
    texcoord = vec2(uv.x, pose.z - p.x);
    return;
  }
`;

export const animalColor = `
  if (kind == 5) {
    float edge = texcoord.y + .12*sin(local.y*11.) + .06*sin(local.y*32.);
    if (edge < 0.) discard;
    float m = texcoord.x;
    if (m > 4.5) {
      gl_FragColor = vec4(.01,.04,.045,.42)*exposure;
      return;
    }
    vec3 n = normalize(surface);
    vec3 shell = m < .5 ? vec3(.78,.33,.14) : vec3(.96,.69,.44);
    if (m > 1.5) shell = vec3(.56,.19,.088);
    if (m > 2.5) shell = vec3(1.,.78,.52);
    if (m > 3.5) shell = vec3(.03,.06,.063);
    float sun = max(dot(n,normalize(vec3(.27,.77,.47))),0.);
    float glint = pow(max(dot(n,normalize(vec3(.26,.46,.83))),0.),18.);
    float spots = smoothstep(.78,.95,stoneNoise(local.xy*21.));
    vec3 lit = shell*(.42+.83*sun) + .48*glint + spots*.27 + vec3(.0,.061,.084);
    lit *= .41 + .59 * smoothstep(0.,.89,edge);
    gl_FragColor = vec4(lit*exposure,exposure);
    return;
  }
`;

export type BottomSpecies = 'crab' | 'shrimp' | 'lobster';
export interface BottomPose {
  type: BottomSpecies;
  x: number;
  y: number;
  size: number;
  stride: number;
  rockEdge: number;
  phase: number;
}

// Both the WebGL model and its native link follow this point on the sand.
export function positionOnSand(animal: BottomPose, width: number, sand: number, unit: number,
                               time: number, disturbance: number, slot: number, count: number) {
  const walk = time * .19 + slot * 2;
  const scale = Math.max(19, unit) * (count > 1 ? .78 : 1);
  const spread = slot - (count - 1)/2;
  animal.phase = time*5.6 + slot;
  animal.y = sand - Math.abs(spread) * unit * .22;
  animal.rockEdge = width * (width < 700 ? .863 : .829);
  if (animal.type === 'crab') {
    animal.x = width*.5 + unit*(spread*2.7 + 3*Math.sin(walk)/count);
    animal.size = scale*.56;
    animal.stride = Math.cos(walk);
  } else if (animal.type === 'shrimp') {
    animal.x = width*.32 + unit*(spread*2.1 + .69*Math.sin(walk*1.7));
    animal.y -= unit*.33;
    animal.size = -scale*.4;
    animal.stride = .53*Math.cos(walk*1.7);
  } else {
    const retreat = 1.7*Math.sin(walk-.8) + 1.6*disturbance;
    animal.x = animal.rockEdge + unit*(retreat/count - 1.12 - slot*2.4);
    animal.y -= unit*.11;
    animal.size = scale*.74;
    animal.stride = .69*Math.cos(walk-.8);
  }
}
