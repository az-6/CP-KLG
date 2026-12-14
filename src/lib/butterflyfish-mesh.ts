import { fishBody, type Section } from './fish-body';

// A laterally compressed reef fish with a protruding snout and a rounded fan tail.
const body: Section[] = [
  [-193,-13,4,3], [-181,-11,9,6], [-160,-6,17,10], [-144,1,31,15],
  [-124,7,49,21], [-100,10,67,26], [-70,9,82,31], [-39,6,92,34],
  [-5,4,95,34], [30,3,91,31], [65,1,80,26], [94,-1,61,20],
  [119,-4,36,13], [137,-6,19,8], [152,-6,16,5],
];

export function butterflyfishMesh() {
  const { loft, fin, ellipsoid, skin, finish } = fishBody(body);

  // Dorsal and anal fins sweep along the back and belly into pointed tips.
  const rays = [
    [-115, 50, 69], [-90, 70, 98], [-55, 79, 112], [-10, 88, 119],
    [32, 78, 117], [70, 63, 110], [103, 36, 100], [128, 16, 87],
    [143, 46, 75], [150, 59, 64],
  ];
  for (const side of [-1, 1]) {
    loft(rays.length, 16, 1, (i, a) => {
      const [x, base, tip] = rays[i];
      const y = base + (tip - base) * (1 + Math.cos(a)) / 2;
      return [x, side === 1 ? y : -y * .89, 2.2 * Math.sin(a)];
    });
    fin([[-94,-61,-5,27*side,2],[-81,-28,-12,41*side,2],
      [-57,-7,-22,51*side,1.4],[-28,-14,-29,57*side,.5]], 2, side);
    fin([[-86,-52,-57,14*side,2],[-69,-32,-85,21*side,1],
      [-35,-31,-112,29*side,.6]], 2, side);
    for (const [material,radius,offset] of [[3,10,0],[4,8,2],[5,5.8,4]]) {
      ellipsoid([-128,13,side*(skin(-128,13)+offset)], [radius,radius,3], material);
    }
  }
  loft(8, 20, 1, (i, a) => {
    const [x, radius] = [[132,13],[148,19],[161,31],[179,46],[190,49],[198,39],[204,23],[206,4]][i];
    return [x,-6+radius*Math.cos(a),2.5*Math.sin(a)];
  });
  return finish();
}
