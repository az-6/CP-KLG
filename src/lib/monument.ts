import glyphs from '../assets/monument-glyphs.json';

// Triangulated Archivo outlines (weight 860, width 81), in thousandths of cap
// height. Each end closes a contour, with the counters wound in reverse.
const letters = Array.from('KATALIS LINTAS GLOBAL', char =>
  char === ' ' ? null : glyphs[char as keyof typeof glyphs]
);
const tracking = .135;
const advance = (letter: typeof letters[number]) => letter ? letter.width / 1000 + tracking : .68;
const span = letters.reduce((sum, letter) => sum + advance(letter), 0) - tracking;

export function monumentMesh() {
  const vertices: number[] = [], indices: number[] = [];
  let left = -span / 2;
  for (const [i, glyph] of letters.entries()) {
    const center = left + (glyph?.width ?? 0) / 2000;
    left += advance(glyph);
    if (!glyph) continue;
    const lean = .043 * Math.sin(i * 4.2) - .039;
    const level = -.081 + .036 * Math.cos(i * 2.3) - center * .006;
    const start = vertices.length / 9;

    // Duplicate the rims so the weathered bevel catches light independently
    // of the flat limestone face and the much darker sides.
    function vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number) {
      vertices.push(center + x - y * lean, level + y + x * lean, z, nx, ny, nz, 0, 0, 0);
    }
    for (const [x,y] of glyph.points) vertex((x - glyph.width / 2) / 1000, y / 1000, 0, 0, 0, 1);
    for (const index of glyph.triangles) indices.push(start + index);

    if (i === 0 || i === 8 || i === 18) {
      // Small branching colonies grow from a horizontal ledge of the letter.
      const root = center - glyph.width / 2000 + .11;
      function branch(x: number, y: number, angle: number, length: number, steps: number) {
        const tipX = x + Math.sin(angle)*length, tipY = y + Math.cos(angle)*length;
        const base = vertices.length / 9;
        for (let j = 0; j < 6; j++) {
          const nx = Math.cos(j*Math.PI/3), nz = Math.sin(j*Math.PI/3);
          const dx = .22*length*nx, dz = .22*length*nz;
          vertices.push(x+dx,y,-.08+dz, nx,.1,nz,1,0,0);
          vertices.push(tipX+dx*.53,tipY,-.08+dz*.53, nx,.55,nz,1,0,0);
          const a = base + j*2, b = base + (j+1)%6*2;
          indices.push(a,b,a+1,b,b+1,a+1);
        }
        if (steps > 0) {
          branch(tipX,tipY,angle*.65+.67,length*.76,steps-1);
          branch(tipX,tipY,angle*.7-.48,length*.67,steps-1);
        }
      }
      branch(root,level+.91,-.25,i === 8 ? .09 : .14,3);
      branch(root+.05,level+.91,.77,.105,2);
    }

    let first = 0;
    for (const end of glyph.ends) {
      const rim = vertices.length / 9;
      for (let j = first; j < end; j++) {
        const next = j + 1 === end ? first : j + 1;
        const [x,y] = glyph.points[j];
        const [px,py] = glyph.points[j === first ? end - 1 : j - 1];
        const [qx,qy] = glyph.points[next];
        const a = Math.hypot(x-px, y-py), b = Math.hypot(qx-x, qy-y);
        const nx = (y-py)/a + (qy-y)/b, ny = (px-x)/a + (x-qx)/b;
        const bevel = (.023 + .005 * Math.sin(j * 14 + i)) / Math.max(.6, Math.hypot(nx, ny));
        const u = (x - glyph.width / 2) / 1000, v = y / 1000;
        const edgeX = u + bevel * nx, edgeY = v + bevel * ny;
        vertex(u, v, 0, nx, ny, 1.5);
        vertex(edgeX, edgeY, -.032, nx, ny, .65);
        vertex(edgeX, edgeY, -.032, nx, ny, 0);
        vertex(edgeX, edgeY, -.39, nx, ny, 0);
        const row = rim + (j - first) * 4, adjacent = rim + (next - first) * 4;
        for (const k of [0, 2]) {
          indices.push(row+k, adjacent+k, row+k+1, row+k+1, adjacent+k, adjacent+k+1);
        }
      }
      first = end;
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export function monumentLayout(width: number, height: number, reefHeight: number, offset: number) {
  const unit = Math.min(width * (width < 700 ? .68 : .58) / span, height * .11);
  const cap = unit * (width < 700 ? 1.58 : 1.26);
  const baseline = height - reefHeight * .145 + offset;
  return { unit, cap, baseline };
}

// In the same depth buffer as the school. The shadow pass projects the
// actual letter contours onto the sand, along the shaft of light from above.
export const monumentVertex = `
  if (kind == 3 || kind == 4) {
    local = position;
    surface = normal;
    texcoord = uv;
    vec2 projected = position.xy;
    projected.x += position.z * (.19 + .036 * position.x);
    projected.y -= position.z * .32;
    float depth = -.055 - position.z * .18;
    if (kind == 4) {
      projected.x -= position.y * .49;
      projected.y = -.19 * position.y - position.z * .32;
      depth = .72;
    }
    gl_Position = vec4(placement.xy + projected * placement.zw, depth, 1.);
    return;
  }
`;

export const limestone = `
float grain(vec2 p) {
  vec3 q = fract(p.xyx * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float stoneNoise(vec2 p) {
  vec2 cell = floor(p), f = smoothstep(0., 1., fract(p));
  return mix(mix(grain(cell), grain(cell+vec2(1,0)), f.x),
             mix(grain(cell+vec2(0,1)), grain(cell+vec2(1,1)), f.x), f.y);
}
vec4 stoneColor() {
  vec2 p = local.xy + local.z * vec2(.45, -.2);
  float rough = stoneNoise(p*14.);
  float fleck = grain(floor(p*91.));
  float sand = .028*sin(5.*p.x) + .024*cos(12.*p.x) + .035*(rough-.5) + .025*(fleck-.5);
  float h = local.y - sand;
  if (h < 0.) discard;
  if (kind == 4) {
    float shade = (.55 - .28 * h) * exposure;
    return vec4(vec3(.01,.1,.13)*shade, shade);
  }
  vec3 n = normalize(surface);
  float sun = max(0., dot(n, normalize(vec3(.42,.82,.48))));
  float erosion = stoneNoise(p*4.);
  vec3 color = mix(vec3(.43,.56,.50), vec3(.95,.92,.78), .4 + .6*erosion);
  color *= .91 + rough*.21 + .19*(fleck-.5);
  color *= .24 + .82*sun + .32*max(0.,n.z);
  float algae = smoothstep(.61,.86,.55*erosion+.33*rough+.12*fleck+.18*max(0.,n.y));
  color = mix(color,vec3(.14,.32,.21),algae*.83);
  float wave = sin(4.*p.x+2.*sin(p.y*3.+clock*.4)+clock*.53) + .75*cos(7.*p.y-1.2*p.x+clock*.47);
  color += vec3(.18,.23,.22)*exp(-6.*abs(wave))*sun;
  color *= .53 + .47*smoothstep(0.,.24,h);
  if (texcoord.x > .5) {
    color = vec3(.92,.44,.21)*(.56+.57*sun+.21*rough) + .11*max(n.y,0.);
  }
  color = mix(vec3(.025,.22,.22),color,.91);
  return vec4(color*exposure, exposure);
}
`;
