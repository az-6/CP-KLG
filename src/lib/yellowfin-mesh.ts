import { fishBody, type Section } from './fish-body';

// A free-standing yellowfin, modelled in the same coordinate system as the school.
// The nose points down -X, the back is +Y, and the paired fins extend along Z.
const trunk: Section[] = [
  [-193,-5,2,2],[-187,-4,10,10],[-176,-2,18,18],[-161,0,27,25],
  [-142,2,36,32],[-122,3,42,38],[-98,4,47,42],[-70,4,50,44],
  [-39,4,50,45],[-7,3,47,43],[26,2,42,37],[57,1,34,30],
  [83,0,25,23],[108,-1,16,15],[127,-2,10,9],[143,-2,6,6],[152,-2,5,4],
];

export function yellowfinMesh() {
  const { fin, loft, ellipsoid, skin, finish } = fishBody(trunk);
  fin([[-84,-19,46,0,4],[-75,-28,57,0,3],[-63,-37,67,0,2],[-50,-46,72,0,1]],1);
  fin([[-7,46,42,0,3],[1,33,51,0,2.7],[14,34,62,0,2],[35,44,76,0,1],[53,54,85,0,.4]],2);
  fin([[11,57,-36,0,3],[22,48,-47,0,2],[37,53,-57,0,1.6],[60,61,-69,0,.4]],2);
  for (const sign of [-1,1]) {
    fin([[135,163,-2,0,5],[145,171,sign*15-2,0,4],[158,178,sign*34-2,0,3],
      [177,190,sign*56-2,0,2],[196,198,sign*73-2,0,.4]],1);
    fin([[-111,-70,-1,sign*37,3],[-96,-60,-7,sign*47,3],[-72,-44,-12,sign*60,2.4],
      [-43,-30,-14,sign*73,1.7],[-18,-17,-13,sign*82,.4]],1,sign);
    fin([[-78,-54,-37,sign*19,2],[-60,-47,-49,sign*26,1.5],[-41,-40,-55,sign*30,.4]],2,sign);
    for (let i = 0; i < 7; i++) {
      const x = 50+i*12, y = sign*(37-i*4.2)-1;
      fin([[x-3,x+11,y,0,1.3],[x+3,x+10,y+sign*4,0,.9],[x+10,x+11,y+sign*8,0,.3]],2);
    }
  }

  for (const side of [-1,1]) {
    const eyeZ = skin(-154,8);
    for (const [material,radius,offset] of [[3,8,0],[4,6.1,2],[5,4.1,3.4]]) {
      ellipsoid([-154,8,side*(eyeZ+offset)],[radius,radius*.92,3],material);
    }
    // Trace the operculum and mouth directly over the curved cheek on both sides.
    for (const [line, radius] of [
      [[[-126,31],[-116,24],[-110,14],[-108,2],[-111,-12],[-122,-24],[-136,-29]],1.4],
      [[[-192,-6],[-185,-9],[-176,-12],[-166,-13],[-158,-12]],1.2],
    ] as [number[][],number][]) {
      loft(line.length, 8, 3, (i,a) => {
        const [x,y] = line[i], r = radius*(i===0 || i===line.length-1 ? .35 : 1);
        const prev = line[Math.max(0,i-1)], next = line[Math.min(line.length-1,i+1)];
        const dx = next[0]-prev[0], dy = next[1]-prev[1], len = Math.hypot(dx,dy);
        return [x-dy/len*r*Math.cos(a), y+dx/len*r*Math.cos(a), side*(skin(x,y)+.65+r*Math.sin(a))];
      });
    }
  }
  return finish();
}
