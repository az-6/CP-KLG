import { fishBody, type Section } from './fish-body';

// A squid jets mantle-first. Its lateral fins ripple and the eight arms
// and two longer feeding tentacles trail behind the head.
export function squidMesh() {
  const { loft, ellipsoid, finish } = fishBody([
    [-190,0,1,1],[-173,0,13,12],[-141,0,26,21],[-106,0,35,27],
    [-63,0,40,32],[-16,0,42,35],[15,0,40,33],[19,0,33,30],
    [17,0,29,28],[29,0,26,24],[48,0,31,29],[70,0,26,22],[80,0,17,16],
  ]);
  for (const side of [-1,1]) {
    loft(21,10,1,(i,a) => {
      const t = i/20;
      const span = Math.sin(Math.PI*t) * 49;
      return [-188 + t*139, side*(23*t+span*(.57+.43*Math.cos(a))), 3*Math.sin(a)];
    });
    ellipsoid([49,6,side*24],[15,15,10],3);
    ellipsoid([49,6,side*31],[10,10,6],4);
    ellipsoid([51,9,side*36],[3,3,2],5);
  }
  for (let arm=0; arm<10; arm++) {
    const angle = arm*Math.PI/5, long = arm === 1 || arm === 6;
    loft(14,7,2,(i,a) => {
      const t = i/13, flare = 14 + t*23;
      const r = long ? 2.4 + 3*Math.exp(-120*(t-.91)**2) : 6.4*(1-t)+.7;
      return [67+t*(long ? 130 : 76+12*Math.cos(arm)),
        flare*Math.cos(angle)+7*Math.sin(t*5+arm)+r*Math.cos(a),
        flare*Math.sin(angle)+r*Math.sin(a)];
    });
  }
  return finish();
}

const profiles: Record<'hairtail'|'grouper'|'snapper'|'mahi',Section[]> = {
  hairtail: [[-194,0,2,1],[-170,3,13,6],[-140,2,19,8],[-100,0,20,9],[-60,0,19,8],[-10,0,17,7],[40,0,14,6],[90,0,10,4],[140,0,6,3],[190,0,1,1]],
  grouper: [[-185,-13,4,4],[-176,-7,29,19],[-155,4,43,27],[-116,8,57,38],[-66,8,63,44],[-10,5,58,39],[52,0,44,30],[101,0,24,16],[130,0,17,11]],
  snapper: [[-190,-6,3,2],[-169,0,19,14],[-145,4,34,25],[-100,6,56,36],[-55,8,65,40],[-8,7,60,35],[57,4,38,25],[109,1,17,12],[136,0,13,8]],
  mahi: [[-186,-15,3,3],[-178,3,28,15],[-164,14,43,24],[-131,13,50,29],[-83,10,49,34],[-30,8,43,29],[32,6,33,22],[96,2,19,14],[138,0,9,7]],
};
export function catalogFishMesh(type: keyof typeof profiles) {
  const outline = profiles[type];
  const { loft, fin, skin, ellipsoid, finish } = fishBody(outline);
  const ribbon = type === 'hairtail';
  loft(outline.length-2,10,1,(i,a) => {
    const [x,y,h] = outline[i+1];
    const crest = ribbon ? 6 : type === 'mahi' ? 23 : 14;
    return [x, y+h-4+crest*(1+Math.cos(a))*.64, 2*Math.sin(a)];
  });
  for (const side of [-1,1]) {
    if (!ribbon) {
      const fork = type === 'grouper' ? 19 : 52;
      fin([[117,195-fork,0,0,6],[128,181,side*21,0,4],[162,190,side*38,0,2],[187,191,side*(fork+23),0,.6]],1);
      fin([[-103,-64,0,side*29,3],[-78,-32,-9,side*48,3],[-53,-3,-20,side*61,2],[-17,-8,-23,side*67,1]],1,side);
      if (side === 1) fin([[0,93,-22,0,3],[15,87,-38,0,2],[45,75,-45,0,1]],1);
    }
    const y = ribbon ? 6 : 14, r = ribbon ? 6 : 9;
    const z = skin(-145,y);
    ellipsoid([-145,y,side*z],[r,r,4],3);
    ellipsoid([-145,y,side*(z+3)],[r*.68,r*.68,3],4);
    ellipsoid([-143,y+2,side*(z+5.5)],[1.8,1.8,1],5);
  }
  return finish();
}

export const catalogColor = `
vec3 catalogSurface(vec3 n, float sheen) {
  float m = texcoord.x, up = texcoord.y;
  vec3 body = vec3(.64,.72,.74);
  float spots = stoneNoise(local.xy*.18);
  if (kind == 6) {
    body = mix(vec3(.53,.19,.14),vec3(1.,.76,.57),.63+.25*sin(local.x*.041));
    body *= .91+.16*spots-.27*step(.79,stoneNoise(local.xy*.27));
    if (m == 1.) body = vec3(.81,.49,.38);
  } else if (kind == 8) {
    body = mix(vec3(.82,.91,.94),vec3(.25,.51,.66),smoothstep(.24,.97,up));
    body += .09*sin(local.x*.2+local.y*.1);
  } else if (kind == 9) {
    body = mix(vec3(.77,.69,.52),vec3(.42,.34,.19),smoothstep(-.83,.78,up));
    body *= .94-.34*smoothstep(.57,.84,spots)+.09*cos(local.x*.095+up);
  } else if (kind == 10) {
    body = mix(vec3(.99,.71,.54),vec3(.91,.22,.14),smoothstep(-.95,.45,up));
    body += .05*sin(local.x*.6+local.y*.4);
  } else {
    body = mix(vec3(1.,.79,.13),vec3(.02,.56,.63),smoothstep(-.48,.56,up));
    body *= 1.-.38*smoothstep(.71,.92,spots);
  }
  if (kind != 6 && m == 1.) body *= vec3(.76,.76,.67);
  if (m > 2.5) body = vec3(.85,.78,.5);
  if (m > 3.5) body = vec3(.018,.033,.043);
  if (m > 4.5) body = vec3(.96);
  return body*(.67+.43*max(n.y,0.)+.16*n.z) + .29*sheen;
}
`;
