// Sections traced from the pelagic blue fish photograph, in texture pixels.
// Each section gives the column, back, belly, and half-width of the body.
const sections = [
  [11, 79, 82, 1], [15, 71, 84, 5], [23, 65, 88, 10],
  [32, 59, 92, 15], [46, 53, 97, 21], [70, 46, 104, 26],
  [95, 40, 108, 29], [115, 37, 111, 30], [146, 34, 113, 31],
  [173, 33, 112, 30], [194, 34, 110, 27], [211, 37, 108, 24],
  [232, 41, 104, 21], [251, 47, 100, 17], [272, 53, 92, 13],
  [292, 59, 84, 9], [307, 63, 78, 6], [321, 65, 75, 4],
  [332, 65, 75, 3], [343, 68, 72, 1],
];

export function fishMesh() {
  const vertices: number[] = [];
  const indices: number[] = [];
  function vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, fin = 0) {
    vertices.push(x - 210, 70 - y, z, nx, ny, nz, x / 420, y / 136, fin);
    return vertices.length / 9 - 1;
  }

  const sides = 32;
  for (let i = 0; i < sections.length; i++) {
    const [x, top, bottom, width] = sections[i];
    const radius = (bottom - top) / 2;
    const prev = sections[Math.max(0, i - 1)];
    const next = sections[Math.min(i + 1, sections.length - 1)];
    for (let j = 0; j < sides; j++) {
      const angle = 2 * Math.PI * j / sides;
      const up = Math.cos(angle), outward = Math.sin(angle);
      const slope = (prev[3] - next[3]) / (next[0] - prev[0]);
      vertex(x, top + radius * (1 - up), width * outward, slope, up * width / radius, outward);
      if (i) {
        const a = (i - 1) * sides + j;
        const b = (i - 1) * sides + (j + 1) % sides;
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  }
  for (const i of [0, sections.length - 1]) {
    for (let j = 1; j < sides - 1; j++) {
      indices.push(i * sides, i * sides + j, i * sides + j + 1);
    }
  }

  // Ribbons follow the fork and ray outlines in the same photograph.
  function ribbon(pairs: number[][], side = 0) {
    let last = -1;
    for (const [x, y1, z1, y2, z2] of pairs) {
      const a = vertex(x, y1, z1, 0, .2, side || 1, side);
      const b = vertex(x, y2, z2, 0, .2, side || 1, side);
      if (last >= 0) indices.push(last, last + 1, a, last + 1, b, a);
      last = a;
    }
  }
  ribbon([[316,65,0,75,0],[338,52,0,84,0],[353,39,0,98,0],[374,26,0,113,0],[416,17,0,130,0]]);
  ribbon([[170,32,0,35,0],[190,18,0,37,0],[215,6,0,41,0],[243,37,0,45,0]]);
  ribbon([[223,102,0,108,0],[240,99,0,115,0],[259,95,0,120,0],[267,92,0,99,0]]);
  for (const side of [-1, 1]) {
    ribbon([[107,108,3*side,111,4*side],[122,107,4*side,120,10*side],[139,110,5*side,130,19*side]], side);
    ribbon([[101,79,28*side,85,29*side],[117,79,30*side,88,37*side],
      [142,85,37*side,93,49*side],[174,96,56*side,97,57*side]], side);
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}
