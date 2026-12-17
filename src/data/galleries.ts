import type { ArtworkPlacement, GalleryId, GalleryPreset } from '../types/gallery';
 
const SCALE_VARIATIONS = [
  1.32, 0.78, 1.08, 0.86, 1.42, 0.72, 1.14, 0.94, 1.24, 0.8,
  1.36, 0.74, 1.16, 0.88, 1.02, 1.38, 0.76, 1.12, 0.9, 1.28,
  0.7, 1.2, 0.84, 1.4, 0.96, 1.1, 0.82, 1.3, 0.76, 1.18,
];

const HEIGHT_VARIATIONS = [
  2.08, 1.82, 2.26, 1.9, 2.18, 1.76, 2.34, 1.86, 2.02, 2.38,
  1.92, 1.78, 2.22, 1.88, 2.12, 2.32, 1.8, 2.16, 1.94, 2.28,
  1.74, 2.14, 1.84, 2.24, 1.96, 2.3, 1.82, 2.2, 1.78, 2.1,
];

function varyPlacements(
  coords: Array<{ x: number; z: number; rotY: number; y?: number; scale?: number }>
): ArtworkPlacement[] {
  return coords.slice(0, 30).map((c, slotIndex) => {
    const scale = c.scale ?? SCALE_VARIATIONS[slotIndex % SCALE_VARIATIONS.length];
    const y = c.y ?? HEIGHT_VARIATIONS[slotIndex % HEIGHT_VARIATIONS.length];
    return {
      slotIndex,
      position: [Number(c.x.toFixed(3)), Number(y.toFixed(2)), Number(c.z.toFixed(3))],
      rotationY: Number(c.rotY.toFixed(4)),
      scale: Number(scale.toFixed(2)),
      viewDistance: Number((2.05 + scale * 1.28).toFixed(2)),
    };
  });
}

function buildWhiteCubePlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // North outer wall (z = -11.95, facing +z, rotY = 0) -> 6 works
  [-10.8, -6.5, -2.2, 2.2, 6.5, 10.8].forEach((x) => coords.push({ x, z: -11.95, rotY: 0 }));
  // East outer wall (x = 13.95, facing -x, rotY = -PI/2) -> 4 works
  [-8.0, -2.6, 2.6, 8.0].forEach((z) => coords.push({ x: 13.95, z, rotY: -Math.PI / 2 }));
  // South outer wall (z = 11.95, facing -z, rotY = PI) -> 6 works
  [10.8, 6.5, 2.2, -2.2, -6.5, -10.8].forEach((x) => coords.push({ x, z: 11.95, rotY: Math.PI }));
  // West outer wall (x = -13.95, facing +x, rotY = PI/2) -> 4 works
  [8.0, 2.6, -2.6, -8.0].forEach((z) => coords.push({ x: -13.95, z, rotY: Math.PI / 2 }));
  // Left & Right central partition islands (x = +-5.5, thickness 0.6 => faces at +-5.2, +-5.8) -> 10 works
  [-4.2, 0, 4.2].forEach((z) => coords.push({ x: -5.84, z, rotY: -Math.PI / 2 }));
  [-3.2, 3.2].forEach((z) => coords.push({ x: -5.16, z, rotY: Math.PI / 2 }));
  [-3.2, 3.2].forEach((z) => coords.push({ x: 5.16, z, rotY: -Math.PI / 2 }));
  [-4.2, 0, 4.2].forEach((z) => coords.push({ x: 5.84, z, rotY: Math.PI / 2 }));
  return varyPlacements(coords);
}

function buildParisianSalonPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // North outer wall (z = -10.95) -> 8 works across 3 rooms
  [-14.5, -10.2, -4.2, -1.4, 1.4, 4.2, 10.2, 14.5].forEach((x) =>
    coords.push({ x, z: -10.95, rotY: 0 })
  );
  // East outer wall (x = 17.95) -> 3 works
  [-6.8, 0, 6.8].forEach((z) => coords.push({ x: 17.95, z, rotY: -Math.PI / 2 }));
  // South outer wall (z = 10.95) -> 8 works
  [14.5, 10.2, 4.2, 1.4, -1.4, -4.2, -10.2, -14.5].forEach((x) =>
    coords.push({ x, z: 10.95, rotY: Math.PI })
  );
  // West outer wall (x = -17.95) -> 3 works
  [6.8, 0, -6.8].forEach((z) => coords.push({ x: -17.95, z, rotY: Math.PI / 2 }));
  // 2 Transverse arched dividers at x = +-7 (faces at +-6.66 and +-7.34) -> 8 works
  [-7.6, 7.6].forEach((z) => {
    coords.push({ x: -7.34, z, rotY: -Math.PI / 2 });
    coords.push({ x: -6.66, z, rotY: Math.PI / 2 });
    coords.push({ x: 6.66, z, rotY: -Math.PI / 2 });
    coords.push({ x: 7.34, z, rotY: Math.PI / 2 });
  });
  return varyPlacements(coords);
}

function buildBrutalistRotundaPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // 20 outer bays at radius ~19.25 facing center
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * 19.22;
    const z = Math.sin(angle) * 19.22;
    coords.push({ x, z, rotY: Math.atan2(-x, -z) });
  }
  // 10 inner concrete monolith slabs at radius 9.4 (outward facing face at r = 9.72)
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2 + Math.PI / 10;
    const x = Math.cos(angle) * 9.72;
    const z = Math.sin(angle) * 9.72;
    coords.push({ x, z, rotY: Math.atan2(x, z) });
  }
  return varyPlacements(coords);
}

function buildKyotoPavilionPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // North outer wall (z = -12.95) -> 6 works
  [-10, -6, -2, 2, 6, 10].forEach((x) => coords.push({ x, z: -12.95, rotY: 0 }));
  // East outer wall (x = 12.95) -> 5 works
  [-8.5, -4.2, 0, 4.2, 8.5].forEach((z) => coords.push({ x: 12.95, z, rotY: -Math.PI / 2 }));
  // South outer wall (z = 12.95) -> 6 works
  [10, 6, 2, -2, -6, -10].forEach((x) => coords.push({ x, z: 12.95, rotY: Math.PI }));
  // West outer wall (x = -12.95) -> 5 works
  [8.5, 4.2, 0, -4.2, -8.5].forEach((z) => coords.push({ x: -12.95, z, rotY: Math.PI / 2 }));
  // 4 inner courtyard cedar screens facing outer promenade (at +-6.82) -> 8 works
  [-2.6, 2.6].forEach((x) => {
    coords.push({ x, z: -6.82, rotY: Math.PI });
    coords.push({ x, z: 6.82, rotY: 0 });
  });
  [-2.2, 2.2].forEach((z) => {
    coords.push({ x: -6.82, z, rotY: -Math.PI / 2 });
    coords.push({ x: 6.82, z, rotY: Math.PI / 2 });
  });
  return varyPlacements(coords);
}

function buildFoundryLoftPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // West outer brick wall (x = -11.95) -> 6 works
  [-15, -9, -3, 3, 9, 15].forEach((z) => coords.push({ x: -11.95, z, rotY: Math.PI / 2 }));
  // East outer brick wall (x = 11.95) -> 6 works
  [-15, -9, -3, 3, 9, 15].forEach((z) => coords.push({ x: 11.95, z, rotY: -Math.PI / 2 }));
  // North & South end walls (z = +-19.95) -> 4 works
  [-4.8, 4.8].forEach((x) => coords.push({ x, z: -19.95, rotY: 0 }));
  [-4.8, 4.8].forEach((x) => coords.push({ x, z: 19.95, rotY: Math.PI }));
  // 4 central piers at z = -12, -4, 4, 12 (thickness 0.52 => faces at z +- 0.30), 2 faces x 2 per pier = 14 total
  [-12, -4, 4, 12].forEach((pz, i) => {
    coords.push({ x: -1.1, z: pz - 0.3, rotY: Math.PI });
    coords.push({ x: 1.1, z: pz - 0.3, rotY: Math.PI });
    if (i < 3) {
      coords.push({ x: -1.1, z: pz + 0.3, rotY: 0 });
      coords.push({ x: 1.1, z: pz + 0.3, rotY: 0 });
    }
  });
  return varyPlacements(coords);
}

function buildObsidianVaultPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // 4 wings outer end walls (3 per wing = 12 works)
  [-4.4, 0, 4.4].forEach((x) => coords.push({ x, z: -18.95, rotY: 0 }));
  [-4.4, 0, 4.4].forEach((z) => coords.push({ x: 18.95, z, rotY: -Math.PI / 2 }));
  [-4.4, 0, 4.4].forEach((x) => coords.push({ x, z: 18.95, rotY: Math.PI }));
  [-4.4, 0, 4.4].forEach((z) => coords.push({ x: -18.95, z, rotY: Math.PI / 2 }));
  // Inner faces of 4 corner masses (faces at +-10.95, z/x = +-14.8, 12 works)
  [-16.4, -13.2].forEach((z) => {
    coords.push({ x: -10.95, z, rotY: Math.PI / 2 });
    coords.push({ x: 10.95, z, rotY: -Math.PI / 2 });
  });
  [13.2, 16.4].forEach((z) => {
    coords.push({ x: -10.95, z, rotY: Math.PI / 2 });
    coords.push({ x: 10.95, z, rotY: -Math.PI / 2 });
  });
  [-15, 15].forEach((x) => {
    coords.push({ x, z: -10.95, rotY: 0 });
    coords.push({ x, z: 10.95, rotY: Math.PI });
  });
  // Central hexagonal obsidian spire (apothem 3.88 => face distance 3.93, 6 faces)
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.sin(angle) * 3.94;
    const z = Math.cos(angle) * 3.94;
    coords.push({ x, z, rotY: angle });
  }
  return varyPlacements(coords);
}

function buildMediterraneanCloisterPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // Perimeter colonnade walls (6 per side = 24 works)
  [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].forEach((x) =>
    coords.push({ x, z: -17.95, rotY: 0 })
  );
  [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].forEach((z) =>
    coords.push({ x: 17.95, z, rotY: -Math.PI / 2 })
  );
  [12.5, 7.5, 2.5, -2.5, -7.5, -12.5].forEach((x) =>
    coords.push({ x, z: 17.95, rotY: Math.PI })
  );
  [12.5, 7.5, 2.5, -2.5, -7.5, -12.5].forEach((z) =>
    coords.push({ x: -17.95, z, rotY: Math.PI / 2 })
  );
  // 4 feature travertine plinth walls in the colonnade (at +-8.9, outward face +-9.22, plus 2 inward) -> 6 works
  coords.push({ x: 0, z: -9.22, rotY: Math.PI });
  coords.push({ x: 9.22, z: 0, rotY: Math.PI / 2 });
  coords.push({ x: 0, z: 9.22, rotY: 0 });
  coords.push({ x: -9.22, z: 0, rotY: -Math.PI / 2 });
  coords.push({ x: 0, z: -8.58, rotY: 0 });
  coords.push({ x: 0, z: 8.58, rotY: Math.PI });
  return varyPlacements(coords);
}

function buildNordicBirchPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // North wall (z = -11.95) -> 5 works
  [-11.2, -5.6, 0, 5.6, 11.2].forEach((x) => coords.push({ x, z: -11.95, rotY: 0 }));
  // East wall (x = 15.95) -> 4 works
  [-7.5, -2.5, 2.5, 7.5].forEach((z) => coords.push({ x: 15.95, z, rotY: -Math.PI / 2 }));
  // South wall (z = 11.95) -> 5 works
  [11.2, 5.6, 0, -5.6, -11.2].forEach((x) => coords.push({ x, z: 11.95, rotY: Math.PI }));
  // West wall (x = -15.95) -> 4 works
  [7.5, 2.5, -2.5, -7.5].forEach((z) => coords.push({ x: -15.95, z, rotY: Math.PI / 2 }));
  // 3 staggered central baffles ({x:-8,z:-2}, {x:0,z:2}, {x:8,z:-2}), 4 works per baffle = 12 works
  [
    { x: -8, z: -2 },
    { x: 0, z: 2 },
    { x: 8, z: -2 },
  ].forEach((b) => {
    coords.push({ x: b.x - 0.34, z: b.z - 1.7, rotY: -Math.PI / 2 });
    coords.push({ x: b.x - 0.34, z: b.z + 1.7, rotY: -Math.PI / 2 });
    coords.push({ x: b.x + 0.34, z: b.z - 1.7, rotY: Math.PI / 2 });
    coords.push({ x: b.x + 0.34, z: b.z + 1.7, rotY: Math.PI / 2 });
  });
  return varyPlacements(coords);
}

function buildArtDecoHallPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // West perimeter bays between columns (x = -11.95) -> 6 works
  [-15.5, -10, -2.5, 2.5, 10, 15.5].forEach((z) =>
    coords.push({ x: -11.95, z, rotY: Math.PI / 2 })
  );
  // East perimeter bays (x = 11.95) -> 6 works
  [-15.5, -10, -2.5, 2.5, 10, 15.5].forEach((z) =>
    coords.push({ x: 11.95, z, rotY: -Math.PI / 2 })
  );
  // North & South end walls (z = +-18.95) -> 6 works
  [-6.5, 0, 6.5].forEach((x) => coords.push({ x, z: -18.95, rotY: 0 }));
  [-6.5, 0, 6.5].forEach((x) => coords.push({ x, z: 18.95, rotY: Math.PI }));
  // 3 central Art Deco pylons at z = -8, 0, 8 (thickness 0.64 => faces z +- 0.36), 4 per pylon = 12 works
  [-8, 0, 8].forEach((pz) => {
    coords.push({ x: -1.1, z: pz - 0.36, rotY: Math.PI });
    coords.push({ x: 1.1, z: pz - 0.36, rotY: Math.PI });
    coords.push({ x: -1.1, z: pz + 0.36, rotY: 0 });
    coords.push({ x: 1.1, z: pz + 0.36, rotY: 0 });
  });
  return varyPlacements(coords);
}

function buildGlassConservatoryPlacements(): ArtworkPlacement[] {
  const coords: Array<{ x: number; z: number; rotY: number }> = [];
  // 12 outer double-sided stanchions at x = +-7.2, z = -15,-9,-3,3,9,15 (thickness 0.4 => x +- 0.24)
  [-15, -9, -3, 3, 9, 15].forEach((z) => {
    coords.push({ x: -7.44, z, rotY: -Math.PI / 2 });
    coords.push({ x: -6.96, z, rotY: Math.PI / 2 });
    coords.push({ x: 6.96, z, rotY: -Math.PI / 2 });
    coords.push({ x: 7.44, z, rotY: Math.PI / 2 });
  });
  // 3 central double-sided stanchions at x = 0, z = -10, 0, 10 -> 6 works
  [-10, 0, 10].forEach((z) => {
    coords.push({ x: -0.24, z, rotY: -Math.PI / 2 });
    coords.push({ x: 0.24, z, rotY: Math.PI / 2 });
  });
  return varyPlacements(coords);
}

export const GALLERIES: GalleryPreset[] = [
  {
    id: 'white-cube',
    number: '01',
    name: 'White Cube',
    subtitle: 'Chelsea Minimalist Skylight Pavilion',
    architectureNote: 'Gallery-white plaster chambers divided by twin floating partition islands under diffused zenithal skylights.',
    topology: 'white-cube',
    dimensions: { width: 28, depth: 24, height: 4.6 },
    palette: {
      background: '#dde2e7',
      fogColor: '#dde2e7',
      fogDensity: 0.011,
      wall: '#f5f4f0',
      floor: '#d9d5cc',
      ceiling: '#edece8',
      accent: '#292524',
      frame: '#262320',
      mat: '#faf9f6',
      swatch: ['#f5f4f0', '#d9d5cc', '#262320'],
    },
    surfaces: { wall: 'plaster-white', floor: 'terrazzo', frameStyle: 'gallery-maple' },
    lighting: {
      hemiSky: '#f4f7fb',
      hemiGround: '#cfc9be',
      hemiIntensity: 0.92,
      keyColor: '#fff9f0',
      keyIntensity: 1.05,
      keyPosition: [9, 14, 7],
      fillColor: '#dbe7f4',
      fillIntensity: 0.34,
      spotColor: '#fff3db',
      spotIntensity: 1.0,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 9.2], lookAt: [0, 1.85, -11.95] },
    bounds: { minX: -13.9, maxX: 13.9, minZ: -11.9, maxZ: 11.9 },
    obstacles: [
      { minX: -5.85, maxX: -5.15, minZ: -6.55, maxZ: 6.55 },
      { minX: 5.15, maxX: 5.85, minZ: -6.55, maxZ: 6.55 },
      { minX: -1.5, maxX: 1.5, minZ: -0.45, maxZ: 0.45 },
    ],
    placements: buildWhiteCubePlacements(),
  },
  {
    id: 'parisian-salon',
    number: '02',
    name: 'Parisian Beaux-Arts Salon',
    subtitle: 'Prussian Wainscot & Gilded Arches',
    architectureNote: 'Enfilade rooms linked by fluted stone colonnades, herringbone parquet, and suspended brass chandeliers.',
    topology: 'parisian-salon',
    dimensions: { width: 36, depth: 22, height: 5.6 },
    palette: {
      background: '#1e2733',
      fogColor: '#1e2733',
      fogDensity: 0.012,
      wall: '#2c3d4f',
      floor: '#704b2d',
      ceiling: '#e6dfd3',
      accent: '#c8a258',
      frame: '#c9a14a',
      mat: '#f4ede0',
      swatch: ['#2c3d4f', '#704b2d', '#c8a258'],
    },
    surfaces: { wall: 'prussian-wainscot', floor: 'oak-parquet', frameStyle: 'gilded-ornate' },
    lighting: {
      hemiSky: '#f4ebdc',
      hemiGround: '#6b5139',
      hemiIntensity: 0.85,
      keyColor: '#ffdfb0',
      keyIntensity: 1.0,
      keyPosition: [10, 13, 6],
      fillColor: '#9fb4d1',
      fillIntensity: 0.3,
      spotColor: '#ffe0a3',
      spotIntensity: 1.25,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 8.2], lookAt: [0, 1.9, -10.95] },
    bounds: { minX: -17.9, maxX: 17.9, minZ: -10.9, maxZ: 10.9 },
    obstacles: [
      { minX: -7.35, maxX: -6.65, minZ: -11, maxZ: -3.7 },
      { minX: -7.35, maxX: -6.65, minZ: 3.7, maxZ: 11 },
      { minX: 6.65, maxX: 7.35, minZ: -11, maxZ: -3.7 },
      { minX: 6.65, maxX: 7.35, minZ: 3.7, maxZ: 11 },
      { minX: -1.5, maxX: 1.5, minZ: -1.5, maxZ: 1.5 },
    ],
    placements: buildParisianSalonPlacements(),
  },
  {
    id: 'brutalist-rotunda',
    number: '03',
    name: 'Brutalist Concrete Rotunda',
    subtitle: '20-Bay Drum & Zenithal Oculus',
    architectureNote: 'Board-formed architectural concrete ring encircling ten monolith slabs and a central bronze sculpture plinth.',
    topology: 'brutalist-rotunda',
    dimensions: { width: 40, depth: 40, height: 6.2 },
    palette: {
      background: '#52565c',
      fogColor: '#52565c',
      fogDensity: 0.011,
      wall: '#7b8086',
      floor: '#42464b',
      ceiling: '#5d6166',
      accent: '#8f6737',
      frame: '#1f2124',
      mat: '#e8e7e2',
      swatch: ['#7b8086', '#42464b', '#8f6737'],
    },
    surfaces: { wall: 'board-concrete', floor: 'slate-stone', frameStyle: 'raw-steel' },
    lighting: {
      hemiSky: '#e4ebf2',
      hemiGround: '#54585e',
      hemiIntensity: 0.85,
      keyColor: '#f7fbff',
      keyIntensity: 1.15,
      keyPosition: [0, 18, 2],
      fillColor: '#98a6b8',
      fillIntensity: 0.35,
      spotColor: '#fff5e4',
      spotIntensity: 1.1,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 14.5], lookAt: [0, 1.9, 0] },
    bounds: { minX: -19, maxX: 19, minZ: -19, maxZ: 19, radius: 19.0 },
    obstacles: [{ minX: -2.2, maxX: 2.2, minZ: -2.2, maxZ: 2.2 }],
    placements: buildBrutalistRotundaPlacements(),
  },
  {
    id: 'kyoto-pavilion',
    number: '04',
    name: 'Kyoto Zen Pavilion',
    subtitle: 'Cedar Screens & Raked Gravel Court',
    architectureNote: 'Hinoki timber beams and shoji skylights framing an indoor raked-gravel moss garden.',
    topology: 'kyoto-pavilion',
    dimensions: { width: 26, depth: 26, height: 4.2 },
    palette: {
      background: '#dfd6c5',
      fogColor: '#dfd6c5',
      fogDensity: 0.011,
      wall: '#9b744d',
      floor: '#383b40',
      ceiling: '#faf4e6',
      accent: '#4f3622',
      frame: '#7d5736',
      mat: '#f5efe2',
      swatch: ['#9b744d', '#e5e0d4', '#383b40'],
    },
    surfaces: { wall: 'cedar-slats', floor: 'basalt-tile', frameStyle: 'hinoki-cedar' },
    lighting: {
      hemiSky: '#faf2e1',
      hemiGround: '#6f6556',
      hemiIntensity: 0.9,
      keyColor: '#fff2d6',
      keyIntensity: 0.95,
      keyPosition: [8, 12, 8],
      fillColor: '#d9ccb8',
      fillIntensity: 0.35,
      spotColor: '#ffeed1',
      spotIntensity: 1.0,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 10.2], lookAt: [0, 1.75, -12.95] },
    bounds: { minX: -12.9, maxX: 12.9, minZ: -12.9, maxZ: 12.9 },
    obstacles: [{ minX: -6.75, maxX: 6.75, minZ: -6.75, maxZ: 6.75 }],
    placements: buildKyotoPavilionPlacements(),
  },
  {
    id: 'foundry-loft',
    number: '05',
    name: 'Industrial Foundry Loft',
    subtitle: 'Aged Brick & Riveted Steel Piers',
    architectureNote: 'Long industrial warehouse nave punctuated by steel roof trusses, clerestory daylight, and four central brick piers.',
    topology: 'foundry-loft',
    dimensions: { width: 24, depth: 40, height: 5.8 },
    palette: {
      background: '#2b2420',
      fogColor: '#2b2420',
      fogDensity: 0.012,
      wall: '#783c2c',
      floor: '#5c5a57',
      ceiling: '#33302d',
      accent: '#222428',
      frame: '#1d1f22',
      mat: '#efeae1',
      swatch: ['#783c2c', '#5c5a57', '#222428'],
    },
    surfaces: { wall: 'aged-brick', floor: 'polished-concrete', frameStyle: 'riveted-iron' },
    lighting: {
      hemiSky: '#f2e4d5',
      hemiGround: '#59483e',
      hemiIntensity: 0.8,
      keyColor: '#ffe2bd',
      keyIntensity: 1.08,
      keyPosition: [6, 15, 10],
      fillColor: '#9fb0c4',
      fillIntensity: 0.28,
      spotColor: '#ffd9a8',
      spotIntensity: 1.15,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 16.5], lookAt: [0, 1.85, -19.95] },
    bounds: { minX: -11.9, maxX: 11.9, minZ: -19.9, maxZ: 19.9 },
    obstacles: [
      { minX: -2.55, maxX: 2.55, minZ: -12.35, maxZ: -11.65 },
      { minX: -2.55, maxX: 2.55, minZ: -4.35, maxZ: -3.65 },
      { minX: -2.55, maxX: 2.55, minZ: 3.65, maxZ: 4.35 },
      { minX: -2.55, maxX: 2.55, minZ: 11.65, maxZ: 12.35 },
    ],
    placements: buildFoundryLoftPlacements(),
  },
  {
    id: 'obsidian-vault',
    number: '06',
    name: 'Nocturnal Obsidian Vault',
    subtitle: 'Cruciform Chamber & Brass Halo',
    architectureNote: 'Matte charcoal plaster walls, smoked marble paving, and a central six-sided obsidian spire beneath a glowing brass ring.',
    topology: 'obsidian-vault',
    dimensions: { width: 38, depth: 38, height: 5.2 },
    palette: {
      background: '#0d0e11',
      fogColor: '#0d0e11',
      fogDensity: 0.014,
      wall: '#1c1d21',
      floor: '#17191d',
      ceiling: '#111215',
      accent: '#d4af37',
      frame: '#c9a148',
      mat: '#1f2024',
      swatch: ['#1c1d21', '#d4af37', '#0d0e11'],
    },
    surfaces: { wall: 'obsidian-plaster', floor: 'smoked-marble', frameStyle: 'brushed-brass' },
    lighting: {
      hemiSky: '#8c94a3',
      hemiGround: '#242321',
      hemiIntensity: 0.55,
      keyColor: '#ffdfb0',
      keyIntensity: 1.0,
      keyPosition: [4, 14, 4],
      fillColor: '#5c697d',
      fillIntensity: 0.2,
      spotColor: '#ffd485',
      spotIntensity: 1.45,
      isDark: true,
    },
    spawn: { position: [0, 1.72, 15.8], lookAt: [0, 1.85, 0] },
    bounds: { minX: -18.9, maxX: 18.9, minZ: -18.9, maxZ: 18.9 },
    obstacles: [
      { minX: -19, maxX: -11, minZ: -19, maxZ: -11 },
      { minX: 11, maxX: 19, minZ: -19, maxZ: -11 },
      { minX: -19, maxX: -11, minZ: 11, maxZ: 19 },
      { minX: 11, maxX: 19, minZ: 11, maxZ: 19 },
      { minX: -4.15, maxX: 4.15, minZ: -4.15, maxZ: 4.15 },
    ],
    placements: buildObsidianVaultPlacements(),
  },
  {
    id: 'mediterranean-cloister',
    number: '07',
    name: 'Mediterranean Cloister',
    subtitle: 'Travertine Colonnade & Reflecting Pool',
    architectureNote: 'Sun-warmed travertine arcades surrounding an open-air cypress courtyard and quiet reflecting pool.',
    topology: 'mediterranean-cloister',
    dimensions: { width: 36, depth: 36, height: 4.8 },
    palette: {
      background: '#d6e3eb',
      fogColor: '#d6e3eb',
      fogDensity: 0.009,
      wall: '#dfd3bf',
      floor: '#b87654',
      ceiling: '#d8cbb6',
      accent: '#c2b298',
      frame: '#8f7d65',
      mat: '#f7f2e8',
      swatch: ['#dfd3bf', '#b87654', '#2c6875'],
    },
    surfaces: { wall: 'travertine', floor: 'terracotta-stone', frameStyle: 'carved-limestone' },
    lighting: {
      hemiSky: '#e8f1fa',
      hemiGround: '#a8876d',
      hemiIntensity: 0.92,
      keyColor: '#ffdfb3',
      keyIntensity: 1.25,
      keyPosition: [14, 15, 10],
      fillColor: '#b7cfe6',
      fillIntensity: 0.34,
      spotColor: '#ffe7bf',
      spotIntensity: 0.95,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 13.8], lookAt: [0, 1.8, -17.95] },
    bounds: { minX: -17.9, maxX: 17.9, minZ: -17.9, maxZ: 17.9 },
    obstacles: [
      { minX: -5.4, maxX: 5.4, minZ: -5.4, maxZ: 5.4 },
      { minX: -1.85, maxX: 1.85, minZ: -9.2, maxZ: -8.6 },
      { minX: -1.85, maxX: 1.85, minZ: 8.6, maxZ: 9.2 },
      { minX: -9.2, maxX: -8.6, minZ: -1.85, maxZ: 1.85 },
      { minX: 8.6, maxX: 9.2, minZ: -1.85, maxZ: 1.85 },
    ],
    placements: buildMediterraneanCloisterPlacements(),
  },
  {
    id: 'nordic-birch',
    number: '08',
    name: 'Nordic Birch Atelier',
    subtitle: 'Acoustic Timber Ribs & Limestone',
    architectureNote: 'Pale Nordic plaster walls, honed limestone floors, and staggered gallery baffles beneath rhythmic birch slats.',
    topology: 'nordic-birch',
    dimensions: { width: 32, depth: 24, height: 4.5 },
    palette: {
      background: '#e5e3de',
      fogColor: '#e5e3de',
      fogDensity: 0.01,
      wall: '#f2efe9',
      floor: '#d2cec4',
      ceiling: '#ede9df',
      accent: '#dcc5a1',
      frame: '#c9b08a',
      mat: '#faf8f4',
      swatch: ['#f2efe9', '#dcc5a1', '#d2cec4'],
    },
    surfaces: { wall: 'birch-plaster', floor: 'pale-limestone', frameStyle: 'pale-ash' },
    lighting: {
      hemiSky: '#f5f7fa',
      hemiGround: '#c9c2b5',
      hemiIntensity: 0.96,
      keyColor: '#fffbf2',
      keyIntensity: 0.92,
      keyPosition: [-8, 14, 6],
      fillColor: '#dce6f2',
      fillIntensity: 0.38,
      spotColor: '#fff5e0',
      spotIntensity: 0.95,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 9.5], lookAt: [0, 1.85, -11.95] },
    bounds: { minX: -15.9, maxX: 15.9, minZ: -11.9, maxZ: 11.9 },
    obstacles: [
      { minX: -8.35, maxX: -7.65, minZ: -5.55, maxZ: 1.55 },
      { minX: -0.35, maxX: 0.35, minZ: -1.55, maxZ: 5.55 },
      { minX: 7.65, maxX: 8.35, minZ: -5.55, maxZ: 1.55 },
    ],
    placements: buildNordicBirchPlacements(),
  },
  {
    id: 'art-deco-hall',
    number: '09',
    name: 'Art Deco Emerald Hall',
    subtitle: 'Lacquer Pylons & Brass Ziggurat Cove',
    architectureNote: 'Deep emerald-lacquered bays, chevron marble flooring, fluted brass piers, and a stepped gilded ceiling cove.',
    topology: 'art-deco-hall',
    dimensions: { width: 24, depth: 38, height: 5.6 },
    palette: {
      background: '#0f241e',
      fogColor: '#0f241e',
      fogDensity: 0.013,
      wall: '#163b30',
      floor: '#2b2d30',
      ceiling: '#112922',
      accent: '#d4a84f',
      frame: '#d4a84f',
      mat: '#f4ecd8',
      swatch: ['#163b30', '#d4a84f', '#2b2d30'],
    },
    surfaces: { wall: 'emerald-lacquer', floor: 'chevron-marble', frameStyle: 'deco-gold' },
    lighting: {
      hemiSky: '#f2e0bd',
      hemiGround: '#243831',
      hemiIntensity: 0.72,
      keyColor: '#ffe0a3',
      keyIntensity: 1.05,
      keyPosition: [5, 14, 8],
      fillColor: '#6d9486',
      fillIntensity: 0.25,
      spotColor: '#ffda8e',
      spotIntensity: 1.3,
      isDark: true,
    },
    spawn: { position: [0, 1.72, 15.6], lookAt: [0, 1.9, -18.95] },
    bounds: { minX: -11.9, maxX: 11.9, minZ: -18.9, maxZ: 18.9 },
    obstacles: [
      { minX: -2.35, maxX: 2.35, minZ: -8.38, maxZ: -7.62 },
      { minX: -2.35, maxX: 2.35, minZ: -0.38, maxZ: 0.38 },
      { minX: -2.35, maxX: 2.35, minZ: 7.62, maxZ: 8.38 },
    ],
    placements: buildArtDecoHallPlacements(),
  },
  {
    id: 'glass-conservatory',
    number: '10',
    name: 'Botanical Glass Conservatory',
    subtitle: 'Cast-Iron Vault & Slate Stanchions',
    architectureNote: 'Barrel-vaulted Victorian glasshouse filled with botanical palms and fifteen freestanding bronze-trimmed monoliths.',
    topology: 'glass-conservatory',
    dimensions: { width: 26, depth: 42, height: 6.2 },
    palette: {
      background: '#cbe0dc',
      fogColor: '#cbe0dc',
      fogDensity: 0.009,
      wall: '#3a4245',
      floor: '#c4bfb2',
      ceiling: '#dbece8',
      accent: '#8a6b3e',
      frame: '#8a6b3e',
      mat: '#f4f2ec',
      swatch: ['#cbe0dc', '#3a4245', '#2f5d3e'],
    },
    surfaces: { wall: 'slate-monolith', floor: 'botanical-stone', frameStyle: 'bronze-stanchion' },
    lighting: {
      hemiSky: '#e8f5f1',
      hemiGround: '#7a8778',
      hemiIntensity: 0.96,
      keyColor: '#fff9e8',
      keyIntensity: 1.12,
      keyPosition: [10, 16, 12],
      fillColor: '#b4d4ca',
      fillIntensity: 0.36,
      spotColor: '#ffefc9',
      spotIntensity: 1.0,
      isDark: false,
    },
    spawn: { position: [0, 1.72, 18.2], lookAt: [0, 1.85, -15] },
    bounds: { minX: -12.2, maxX: 12.2, minZ: -20.2, maxZ: 20.2 },
    obstacles: [
      ...[-15, -9, -3, 3, 9, 15].flatMap((z) => [
        { minX: -7.55, maxX: -6.85, minZ: z - 1.5, maxZ: z + 1.5 },
        { minX: 6.85, maxX: 7.55, minZ: z - 1.5, maxZ: z + 1.5 },
      ]),
      ...[-10, 0, 10].map((z) => ({ minX: -0.35, maxX: 0.35, minZ: z - 1.5, maxZ: z + 1.5 })),
    ],
    placements: buildGlassConservatoryPlacements(),
  },
];

export const GALLERY_MAP: Record<GalleryId, GalleryPreset> = Object.fromEntries(
  GALLERIES.map((g) => [g.id, g])
) as Record<GalleryId, GalleryPreset>;
