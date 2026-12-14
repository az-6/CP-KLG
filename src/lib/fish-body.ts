type Point = [number, number, number];
export type Section = [number, number, number, number];
const tau = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function fishBody(trunk: Section[]) {
  const vertices: number[] = [], indices: number[] = [];
  // Contiguous rings, with averaged face normals at shared vertices.
  function loft(rows: number, sides: number, material: number, point: (row: number, angle: number) => Point, flap = 0) {
    const start = vertices.length / 9;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < sides; j++) {
        const a = tau * j / sides;
        vertices.push(...point(i, a), 0, 0, 0, material, Math.cos(a), flap);
      }
    }
    function face(a: number, b: number, c: number) {
      indices.push(a,b,c);
      const ab = [0,1,2].map(k => vertices[9*b+k] - vertices[9*a+k]);
      const ac = [0,1,2].map(k => vertices[9*c+k] - vertices[9*a+k]);
      const n = [ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]];
      for (const v of [a,b,c]) for (let k = 0; k < 3; k++) vertices[9*v+3+k] += n[k];
    }
    for (let i = 1; i < rows; i++) {
      for (let j = 0; j < sides; j++) {
        const a = start + (i-1)*sides+j, b = start + (i-1)*sides+(j+1)%sides;
        face(a,b,a+sides);
        face(b,b+sides,a+sides);
      }
    }
    for (let j = 1; j < sides-1; j++) {
      face(start,start+j+1,start+j);
      const end = start+(rows-1)*sides;
      face(end,end+j,end+j+1);
    }
    for (let i = start; i < vertices.length/9; i++) {
      const k = 9*i+3;
      const length = Math.hypot(vertices[k],vertices[k+1],vertices[k+2]) || 1;
      for (let axis = 0; axis < 3; axis++) vertices[k+axis] /= length;
    }
  }

  loft(trunk.length, 48, 0, (i, a) => {
    const [x, center, height, width] = trunk[i];
    return [x, center + height*Math.cos(a), width*Math.sin(a)];
  });
  function skin(x: number, y: number) {
    const i = trunk.findIndex(row => row[0] >= x);
    const [ax, ay, ah, aw] = trunk[Math.max(0,i-1)], [bx, by, bh, bw] = trunk[i];
    const t = (x-ax)/(bx-ax || 1);
    return mix(aw,bw,t)*Math.sqrt(Math.max(0,1-((y-mix(ay,by,t))/mix(ah,bh,t))**2));
  }
  // Each fin has a swept leading edge, a separately shaped trailing edge,
  // and a lenticular cross-section. Both sides remain visible during a turn.
  function fin(rows: number[][], material: number, flap = 0) {
    loft(rows.length, 14, material, (i,a) => {
      const [front,back,y,z,thickness] = rows[i];
      const bulge = thickness*Math.sin(a);
      return [mix(front,back,(1+Math.cos(a))/2), y+(flap ? bulge : 0), z+(flap ? 0 : bulge)];
    }, flap);
  }
  function ellipsoid(center: Point, radius: Point, material: number) {
    loft(13, 24, material, (i,a) => {
      const lat = Math.PI*(i/12-.5), ring = Math.cos(lat);
      return [center[0]+radius[0]*ring*Math.cos(a), center[1]+radius[1]*Math.sin(lat),
        center[2]+radius[2]*ring*Math.sin(a)];
    });
  }
  function finish() {
    return {vertices: new Float32Array(vertices), indices: new Uint16Array(indices)};
  }
  return { fin, loft, ellipsoid, skin, finish };
}
