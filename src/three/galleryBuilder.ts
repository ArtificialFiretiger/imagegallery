import * as THREE from 'three';
import type {
  ArtworkPlacement,
  ArtworkSlot,
  FrameStyle,
  GalleryPreset,
} from '../types/gallery';
import {
  createCuratedArtworkTexture,
  createMuseumPlaqueTexture,
  createSurfaceTexture,
  loadCustomImageTexture,
} from '../utils/proceduralTextures';

export interface ArtworkStationHandle {
  slotIndex: number;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  artMesh: THREE.Mesh;
  plaqueMesh: THREE.Mesh;
  frameGroup: THREE.Group;
  placement: ArtworkPlacement;
  updateSlot: (slot: ArtworkSlot) => void;
}

export interface BuiltGallery {
  root: THREE.Group;
  stations: ArtworkStationHandle[];
  hitboxes: THREE.Mesh[];
  dispose: () => void;
}

function getFrameMaterial(style: FrameStyle, frameHex: string): THREE.MeshStandardMaterial {
  switch (style) {
    case 'gilded-ornate':
    case 'deco-gold':
    case 'brushed-brass':
      return new THREE.MeshStandardMaterial({
        color: frameHex,
        metalness: 0.88,
        roughness: 0.24,
      });
    case 'raw-steel':
    case 'riveted-iron':
      return new THREE.MeshStandardMaterial({
        color: frameHex,
        metalness: 0.78,
        roughness: 0.38,
      });
    case 'bronze-stanchion':
      return new THREE.MeshStandardMaterial({
        color: '#8a6b3e',
        metalness: 0.75,
        roughness: 0.3,
      });
    case 'hinoki-cedar':
    case 'pale-ash':
      return new THREE.MeshStandardMaterial({
        color: frameHex,
        metalness: 0.05,
        roughness: 0.62,
      });
    default:
      return new THREE.MeshStandardMaterial({
        color: frameHex,
        metalness: 0.12,
        roughness: 0.45,
      });
  }
}

function computeArtSize(aspectRatio: number, scale = 1): { artW: number; artH: number } {
  const safeAspect = Math.max(0.55, Math.min(1.9, aspectRatio || 1.33));
  const maxW = 1.88 * scale;
  const maxH = 1.42 * scale;
  if (safeAspect >= maxW / maxH) {
    return { artW: maxW, artH: maxW / safeAspect };
  }
  return { artW: maxH * safeAspect, artH: maxH };
}

function createBench(
  x: number,
  z: number,
  rotY: number,
  seatColor: string,
  legColor: string,
  width = 2.6
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const seatMat = new THREE.MeshStandardMaterial({
    color: seatColor,
    roughness: 0.58,
    metalness: 0.06,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: legColor,
    roughness: 0.3,
    metalness: 0.75,
  });

  // Primary cushion / timber plank
  const seat = new THREE.Mesh(new THREE.BoxGeometry(width, 0.11, 0.72), seatMat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  // Subtle recessed shadow rail beneath seat
  const rail = new THREE.Mesh(new THREE.BoxGeometry(width - 0.18, 0.05, 0.56), legMat);
  rail.position.y = 0.36;
  rail.castShadow = true;
  g.add(rail);

  // Four architectural legs + floor glides
  const legGeo = new THREE.BoxGeometry(0.08, 0.36, 0.54);
  const footGeo = new THREE.BoxGeometry(0.11, 0.025, 0.58);
  [-width / 2 + 0.25, width / 2 - 0.25].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.18, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);

    const foot = new THREE.Mesh(footGeo, legMat);
    foot.position.set(lx, 0.0125, 0);
    g.add(foot);
  });

  return g;
}

function createFlutedColumn(
  x: number,
  z: number,
  height: number,
  radius: number,
  color: string,
  accentColor: string
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const stoneMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.7,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.32,
    metalness: 0.65,
  });

  // Plinth base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.7, 0.28, radius * 2.7), stoneMat);
  plinth.position.y = 0.14;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const torusBase = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.15, radius * 1.28, 0.16, 20),
    trimMat
  );
  torusBase.position.y = 0.36;
  g.add(torusBase);

  // Fluted shaft
  const shaftH = height - 0.85;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius, shaftH, 16),
    stoneMat
  );
  shaft.position.y = 0.44 + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Capital
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.28, radius * 0.94, 0.22, 20),
    trimMat
  );
  cap.position.y = height - 0.3;
  g.add(cap);

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.7, 0.18, radius * 2.7), stoneMat);
  abacus.position.y = height - 0.09;
  g.add(abacus);

  return g;
}

function createBotanicalPlant(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const potMat = new THREE.MeshStandardMaterial({
    color: '#9c6244',
    roughness: 0.78,
    metalness: 0.04,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: '#2b241d',
    roughness: 0.95,
    metalness: 0,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: '#4b593c',
    roughness: 0.75,
    metalness: 0.02,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#2f5d3e',
    roughness: 0.52,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  // Lathe pot silhouette
  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.46, 0.52),
    new THREE.Vector2(0.5, 0.58),
    new THREE.Vector2(0.44, 0.58),
    new THREE.Vector2(0.4, 0.5),
    new THREE.Vector2(0, 0.5),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 20), potMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 16), soilMat);
  soil.position.y = 0.5;
  g.add(soil);

  // Palm/fern fronds radiating out
  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.2;
    const tilt = 0.35 + (i % 3) * 0.2;
    const frondGroup = new THREE.Group();
    frondGroup.position.y = 0.52;
    frondGroup.rotation.y = angle;
    frondGroup.rotation.x = tilt;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 1.35, 6), stemMat);
    stem.position.y = 0.67;
    frondGroup.add(stem);

    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 5), leafMat);
    blade.scale.set(1, 1, 0.16);
    blade.position.y = 1.05;
    blade.castShadow = true;
    frondGroup.add(blade);

    g.add(frondGroup);
  }

  return g;
}

function createCypressTree(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const potMat = new THREE.MeshStandardMaterial({ color: '#b47451', roughness: 0.78 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d392b', roughness: 0.88 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#274734', roughness: 0.72 });

  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.68, 16), potMat);
  planter.position.y = 0.34;
  planter.castShadow = true;
  g.add(planter);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.62, 0.1, 16), potMat);
  rim.position.y = 0.68;
  g.add(rim);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.8, 8), trunkMat);
  trunk.position.y = 1.0;
  g.add(trunk);

  const tiers = [
    { y: 1.8, r: 0.52, h: 1.5 },
    { y: 2.6, r: 0.42, h: 1.45 },
    { y: 3.35, r: 0.28, h: 1.25 },
  ];
  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 12), foliageMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    g.add(cone);
  });

  return g;
}

function createChandelier(x: number, y: number, z: number, brassColor: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const brassMat = new THREE.MeshStandardMaterial({
    color: brassColor,
    metalness: 0.9,
    roughness: 0.2,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff6e0',
    emissive: '#ffdf9e',
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 10), brassMat);
  rod.position.y = 0.65;
  g.add(rod);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.045, 12, 36), brassMat);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  const bulbGeo = new THREE.SphereGeometry(0.095, 12, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(Math.cos(a) * 1.15, 0.09, Math.sin(a) * 1.15);
    bulb.userData.isLampGlow = true;
    g.add(bulb);
  }

  return g;
}

export function buildGalleryScene(
  preset: GalleryPreset,
  slots: ArtworkSlot[],
  maxAnisotropy: number
): BuiltGallery {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Materials
  const floorTex = track(
    createSurfaceTexture(
      preset.surfaces.floor,
      Math.max(4, Math.round(preset.dimensions.width / 3.5)),
      Math.max(4, Math.round(preset.dimensions.depth / 3.5)),
      maxAnisotropy
    )
  );
  const wallTex = track(
    createSurfaceTexture(preset.surfaces.wall, 6, 2, maxAnisotropy)
  );

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness:
        preset.surfaces.floor === 'smoked-marble' ||
        preset.surfaces.floor === 'chevron-marble' ||
        preset.surfaces.floor === 'terrazzo'
          ? 0.28
          : 0.62,
      metalness: preset.surfaces.floor === 'smoked-marble' ? 0.12 : 0.04,
    })
  );

  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: preset.surfaces.wall === 'emerald-lacquer' ? 0.35 : 0.82,
      metalness: 0.04,
    })
  );

  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.palette.ceiling,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.palette.accent,
      roughness: 0.35,
      metalness: 0.65,
    })
  );

  const { width, depth, height } = preset.dimensions;
  const wallThick = 0.5;

  const addWallBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material = wallMat,
    isCeiling = false
  ) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = !isCeiling;
    mesh.receiveShadow = true;
    if (isCeiling) mesh.userData.isCeiling = true;
    root.add(mesh);
    return mesh;
  };

  // Floor (except circular rotunda uses circular floor)
  if (preset.topology === 'brutalist-rotunda') {
    const floorGeo = track(new THREE.CylinderGeometry(20.6, 20.6, 0.2, 40));
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    root.add(floor);
  } else {
    const floorGeo = track(new THREE.PlaneGeometry(width, depth));
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);
  }

  // Build topology-specific architecture
  switch (preset.topology) {
    case 'white-cube': {
      // 4 outer walls
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);

      // 2 Central Partition Islands
      addWallBox(0.6, 3.8, 13, -5.5, 1.9, 0);
      addWallBox(0.6, 3.8, 13, 5.5, 1.9, 0);

      // Skylight ceiling grid with glowing skylight coffers
      addWallBox(width, 0.3, depth, 0, height + 0.15, 0, ceilingMat, true);
      const skylightMat = track(
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: '#fffbf2',
          emissiveIntensity: 0.72,
          roughness: 0.4,
        })
      );
      [-10, 0, 10].forEach((sx) => {
        const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(6.5, 18)), skylightMat);
        panel.rotation.x = Math.PI / 2;
        panel.position.set(sx, height - 0.02, 0);
        panel.userData.isCeiling = true;
        panel.userData.isSkylight = true;
        root.add(panel);
      });

      // Minimalist oak & steel gallery bench
      root.add(createBench(0, 0, 0, '#c8ab86', '#292524', 2.8));
      break;
    }

    case 'parisian-salon': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);
      addWallBox(width, 0.3, depth, 0, height + 0.15, 0, ceilingMat, true);

      // Gold baseboard trim
      const trimMat = track(
        new THREE.MeshStandardMaterial({ color: '#c8a258', metalness: 0.75, roughness: 0.3 })
      );
      // 2 Transverse Arched Dividers at x = -7 and x = +7
      [-7, 7].forEach((dx) => {
        addWallBox(0.6, height, 6.9, dx, height / 2, -7.55);
        addWallBox(0.6, height, 6.9, dx, height / 2, 7.55);
        // Overhead passage lintel
        addWallBox(0.6, 2.0, 8.2, dx, height - 1.0, 0);
        // Flanking fluted columns
        root.add(createFlutedColumn(dx, -4.05, 4.4, 0.34, '#e7dfd1', '#c8a258'));
        root.add(createFlutedColumn(dx, 4.05, 4.4, 0.34, '#e7dfd1', '#c8a258'));
        // Gold lintel molding
        addWallBox(0.72, 0.14, 8.4, dx, 4.4, 0, trimMat);
      });

      // 3 Grand Chandeliers
      [-14, 0, 14].forEach((cx) => {
        root.add(createChandelier(cx, height - 1.35, 0, '#c8a258'));
      });

      // Central velvet salon ottoman
      root.add(createBench(0, 0, 0, '#3a1d28', '#c8a258', 2.6));
      root.add(createBench(0, 0, Math.PI / 2, '#3a1d28', '#c8a258', 2.6));
      break;
    }

    case 'brutalist-rotunda': {
      // 20-sided concrete drum
      const bayCount = 20;
      const outerR = 19.6;
      const bayW = 2 * outerR * Math.sin(Math.PI / bayCount) + 0.45;
      for (let i = 0; i < bayCount; i++) {
        const angle = (i / bayCount) * Math.PI * 2 - Math.PI / 2;
        const wx = Math.cos(angle) * outerR;
        const wz = Math.sin(angle) * outerR;
        const wall = new THREE.Mesh(track(new THREE.BoxGeometry(bayW, height, 0.6)), wallMat);
        wall.position.set(wx, height / 2, wz);
        wall.rotation.y = Math.atan2(-wx, -wz);
        wall.receiveShadow = true;
        root.add(wall);
      }

      // Ceiling annulus with central glowing oculus
      const ceilRing = new THREE.Mesh(
        track(new THREE.RingGeometry(6.2, 20.5, 40)),
        ceilingMat
      );
      ceilRing.rotation.x = Math.PI / 2;
      ceilRing.position.y = height;
      ceilRing.userData.isCeiling = true;
      root.add(ceilRing);

      const oculusGlow = new THREE.Mesh(
        track(new THREE.CircleGeometry(6.2, 36)),
        track(
          new THREE.MeshStandardMaterial({
            color: '#eef6ff',
            emissive: '#f5faff',
            emissiveIntensity: 0.9,
            side: THREE.DoubleSide,
          })
        )
      );
      oculusGlow.rotation.x = Math.PI / 2;
      oculusGlow.position.y = height + 0.3;
      oculusGlow.userData.isCeiling = true;
      oculusGlow.userData.isSkylight = true;
      root.add(oculusGlow);

      // 10 Inner Concrete Monolith Slabs at radius 9.4
      const innerR = 9.4;
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 - Math.PI / 2 + Math.PI / 10;
        const cx = Math.cos(angle) * innerR;
        const cz = Math.sin(angle) * innerR;
        const slab = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 3.5, 0.56)), wallMat);
        slab.position.set(cx, 1.75, cz);
        slab.rotation.y = Math.atan2(cx, cz);
        slab.castShadow = true;
        slab.receiveShadow = true;
        root.add(slab);
      }

      // Central Brutalist Podium & Bronze Torus Sculpture
      const podium = new THREE.Group();
      const step1 = new THREE.Mesh(track(new THREE.CylinderGeometry(2.1, 2.2, 0.24, 24)), wallMat);
      step1.position.y = 0.12;
      const step2 = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4, 1.45, 0.72, 24)), wallMat);
      step2.position.y = 0.6;
      const bronzeMat = track(
        new THREE.MeshStandardMaterial({ color: '#8f6737', metalness: 0.85, roughness: 0.25 })
      );
      const knot = new THREE.Mesh(track(new THREE.TorusKnotGeometry(0.68, 0.17, 96, 16)), bronzeMat);
      knot.position.y = 1.95;
      knot.castShadow = true;
      podium.add(step1, step2, knot);
      root.add(podium);
      break;
    }

    case 'kyoto-pavilion': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);

      // Shoji paper ceiling with cedar beams
      const shojiMat = track(
        new THREE.MeshStandardMaterial({
          color: '#faf4e6',
          emissive: '#fff6e0',
          emissiveIntensity: 0.55,
          roughness: 0.8,
        })
      );
      const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(width, depth)), shojiMat);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.y = height;
      ceil.userData.isCeiling = true;
      ceil.userData.isSkylight = true;
      root.add(ceil);

      const beamMat = track(
        new THREE.MeshStandardMaterial({ color: '#4f3622', roughness: 0.72, metalness: 0.04 })
      );
      [-11, -6.6, 0, 6.6, 11].forEach((b) => {
        addWallBox(width, 0.24, 0.22, 0, height - 0.12, b, beamMat);
        addWallBox(0.22, 0.24, depth, b, height - 0.12, 0, beamMat);
      });

      // Inner courtyard cedar display screens around central zen garden
      addWallBox(10.0, 3.2, 0.36, 0, 1.6, -6.6);
      addWallBox(10.0, 3.2, 0.36, 0, 1.6, 6.6);
      addWallBox(0.36, 3.2, 8.2, -6.6, 1.6, 0);
      addWallBox(0.36, 3.2, 8.2, 6.6, 1.6, 0);

      // Corner cedar posts
      [
        [-6.6, -6.6],
        [6.6, -6.6],
        [-6.6, 6.6],
        [6.6, 6.6],
      ].forEach(([px, pz]) => {
        addWallBox(0.24, height, 0.24, px, height / 2, pz, beamMat);
      });

      // Central Raked Gravel Zen Garden (y = 0.04 offset above floor to avoid Z-fighting)
      const gravelCanvas = document.createElement('canvas');
      gravelCanvas.width = 512;
      gravelCanvas.height = 512;
      const gctx = gravelCanvas.getContext('2d')!;
      gctx.fillStyle = '#e5e0d4';
      gctx.fillRect(0, 0, 512, 512);
      gctx.strokeStyle = 'rgba(155, 148, 134, 0.45)';
      gctx.lineWidth = 4;
      for (let y = 12; y < 512; y += 16) {
        gctx.beginPath();
        for (let x = 0; x <= 512; x += 16) {
          gctx.lineTo(x, y + Math.sin(x * 0.05) * 4);
        }
        gctx.stroke();
      }
      const gravelTex = track(new THREE.CanvasTexture(gravelCanvas));
      gravelTex.colorSpace = THREE.SRGBColorSpace;
      gravelTex.anisotropy = maxAnisotropy;
      const gravel = new THREE.Mesh(
        track(new THREE.PlaneGeometry(12.6, 12.6)),
        track(new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.92 }))
      );
      gravel.rotation.x = -Math.PI / 2;
      gravel.position.y = 0.04;
      gravel.receiveShadow = true;
      root.add(gravel);

      // Moss mounds & Zen river stones
      const mossMat = track(new THREE.MeshStandardMaterial({ color: '#4d6143', roughness: 0.9 }));
      const rockMat = track(new THREE.MeshStandardMaterial({ color: '#4b4e52', roughness: 0.85 }));
      [
        [-2.2, -1.5, 1.3],
        [2.0, 1.6, 1.1],
        [0.4, -0.2, 1.5],
      ].forEach(([rx, rz, rs], idx) => {
        const mound = new THREE.Mesh(track(new THREE.SphereGeometry(rs, 16, 10)), mossMat);
        mound.scale.set(1.2, 0.25, 1.0);
        mound.position.set(rx, 0.06, rz);
        root.add(mound);

        const rock = new THREE.Mesh(track(new THREE.DodecahedronGeometry(rs * 0.55, 1)), rockMat);
        rock.scale.set(1.1, 0.72 + idx * 0.15, 0.9);
        rock.position.set(rx, 0.45, rz);
        rock.castShadow = true;
        root.add(rock);
      });
      break;
    }

    case 'foundry-loft': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);
      addWallBox(width, 0.3, depth, 0, height + 0.15, 0, ceilingMat, true);

      const steelMat = track(
        new THREE.MeshStandardMaterial({ color: '#222428', metalness: 0.78, roughness: 0.38 })
      );

      // 4 Central Steel-and-Brick Partition Piers
      [-12, -4, 4, 12].forEach((pz) => {
        addWallBox(4.8, 3.8, 0.52, 0, 1.9, pz);
        // Steel I-beam frame edges
        addWallBox(0.18, 4.0, 0.6, -2.45, 2.0, pz, steelMat);
        addWallBox(0.18, 4.0, 0.6, 2.45, 2.0, pz, steelMat);
      });

      // Overhead Steel Roof Trusses
      for (let z = -18; z <= 18; z += 6) {
        addWallBox(width, 0.28, 0.22, 0, height - 0.55, z, steelMat, true);
        // Vertical steel columns along perimeter walls
        addWallBox(0.24, height, 0.24, -width / 2 + 0.14, height / 2, z, steelMat);
        addWallBox(0.24, height, 0.24, width / 2 - 0.14, height / 2, z, steelMat);
      }

      // Clerestory warm skylight strip
      const clerestoryMat = track(
        new THREE.MeshStandardMaterial({
          color: '#ffe8c7',
          emissive: '#ffd59c',
          emissiveIntensity: 0.75,
        })
      );
      const strip = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, depth - 6)), clerestoryMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(0, height - 0.03, 0);
      strip.userData.isCeiling = true;
      strip.userData.isSkylight = true;
      root.add(strip);
      break;
    }

    case 'obsidian-vault': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);
      addWallBox(width, 0.3, depth, 0, height + 0.15, 0, ceilingMat, true);

      // 4 Solid Corner Masses forming the cruciform chamber
      [
        [-15, -15],
        [15, -15],
        [-15, 15],
        [15, 15],
      ].forEach(([cx, cz]) => {
        addWallBox(8, height, 8, cx, height / 2, cz);
      });

      // Central Hexagonal Obsidian Spire (circumradius = apothem / cos(30deg) = 3.88 / 0.866025 = 4.48)
      const hex = new THREE.Mesh(
        track(new THREE.CylinderGeometry(4.48, 4.48, 4.4, 6)),
        wallMat
      );
      hex.position.y = 2.2;
      hex.castShadow = true;
      hex.receiveShadow = true;
      root.add(hex);

      // Suspended Brass Halo Ring above the hexagonal spire
      const haloMat = track(
        new THREE.MeshStandardMaterial({
          color: '#d4af37',
          emissive: '#d4af37',
          emissiveIntensity: 0.65,
          metalness: 0.85,
          roughness: 0.22,
        })
      );
      const halo = new THREE.Mesh(track(new THREE.TorusGeometry(5.1, 0.07, 14, 64)), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 5.15;
      halo.userData.isLampGlow = true;
      root.add(halo);

      // Sleek obsidian & brass benches in wings
      root.add(createBench(0, -13.5, 0, '#16171a', '#b8923a', 2.4));
      root.add(createBench(0, 13.5, 0, '#16171a', '#b8923a', 2.4));
      break;
    }

    case 'mediterranean-cloister': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);

      // Covered perimeter colonnade roof (4 bands leaving center 17x17 open to the sky!)
      addWallBox(width, 0.35, 9.5, 0, height + 0.15, -13.25, ceilingMat, true);
      addWallBox(width, 0.35, 9.5, 0, height + 0.15, 13.25, ceilingMat, true);
      addWallBox(9.5, 0.35, 17, -13.25, height + 0.15, 0, ceilingMat, true);
      addWallBox(9.5, 0.35, 17, 13.25, height + 0.15, 0, ceilingMat, true);

      // Colonnade entablature & limestone columns along +-8.6
      addWallBox(18.0, 0.95, 0.6, 0, height - 0.45, -8.6);
      addWallBox(18.0, 0.95, 0.6, 0, height - 0.45, 8.6);
      addWallBox(0.6, 0.95, 18.0, -8.6, height - 0.45, 0);
      addWallBox(0.6, 0.95, 18.0, 8.6, height - 0.45, 0);

      // 4 Feature Travertine Plinth Walls in the colonnade
      addWallBox(3.6, 3.6, 0.55, 0, 1.8, -8.9);
      addWallBox(3.6, 3.6, 0.55, 0, 1.8, 8.9);
      addWallBox(0.55, 3.6, 3.6, -8.9, 1.8, 0);
      addWallBox(0.55, 3.6, 3.6, 8.9, 1.8, 0);

      // Colonnade columns
      [-8.6, -4.3, 4.3, 8.6].forEach((pos) => {
        root.add(createFlutedColumn(pos, -8.6, height - 0.9, 0.3, '#dfd3bf', '#c2b298'));
        root.add(createFlutedColumn(pos, 8.6, height - 0.9, 0.3, '#dfd3bf', '#c2b298'));
      });
      [-4.3, 4.3].forEach((pos) => {
        root.add(createFlutedColumn(-8.6, pos, height - 0.9, 0.3, '#dfd3bf', '#c2b298'));
        root.add(createFlutedColumn(8.6, pos, height - 0.9, 0.3, '#dfd3bf', '#c2b298'));
      });

      // Central Reflecting Pool (curb + water surface offset at y=0.08)
      const curbMat = track(new THREE.MeshStandardMaterial({ color: '#d8cbb6', roughness: 0.7 }));
      addWallBox(10.6, 0.28, 0.4, 0, 0.14, -5.1, curbMat);
      addWallBox(10.6, 0.28, 0.4, 0, 0.14, 5.1, curbMat);
      addWallBox(0.4, 0.28, 10.6, -5.1, 0.14, 0, curbMat);
      addWallBox(0.4, 0.28, 10.6, 5.1, 0.14, 0, curbMat);

      const water = new THREE.Mesh(
        track(new THREE.PlaneGeometry(9.8, 9.8)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: '#2c6875',
            roughness: 0.08,
            metalness: 0.15,
            clearcoat: 1.0,
          })
        )
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.09;
      root.add(water);

      // 4 Cypress trees at courtyard corners
      [
        [-6.8, -6.8],
        [6.8, -6.8],
        [-6.8, 6.8],
        [6.8, 6.8],
      ].forEach(([cx, cz]) => {
        root.add(createCypressTree(cx, cz));
      });
      break;
    }

    case 'nordic-birch': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);
      addWallBox(width, 0.3, depth, 0, height + 0.15, 0, ceilingMat, true);

      // Birchwood acoustic ceiling ribs via InstancedMesh
      const birchMat = track(
        new THREE.MeshStandardMaterial({ color: '#dcc5a1', roughness: 0.62, metalness: 0.03 })
      );
      const ribGeo = track(new THREE.BoxGeometry(0.14, 0.32, depth - 1));
      const ribCount = 32;
      const ribs = new THREE.InstancedMesh(ribGeo, birchMat, ribCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < ribCount; i++) {
        const x = -width / 2 + 1.1 + (i / (ribCount - 1)) * (width - 2.2);
        dummy.position.set(x, height - 0.16, 0);
        dummy.updateMatrix();
        ribs.setMatrixAt(i, dummy.matrix);
      }
      ribs.instanceMatrix.needsUpdate = true;
      ribs.computeBoundingSphere();
      ribs.userData.isCeiling = true;
      root.add(ribs);

      // 3 Staggered Central Baffles
      [
        { x: -8, z: -2 },
        { x: 0, z: 2 },
        { x: 8, z: -2 },
      ].forEach((b) => {
        addWallBox(0.6, 3.8, 7.0, b.x, 1.9, b.z);
        // Pale birch end caps
        addWallBox(0.64, 3.84, 0.14, b.x, 1.92, b.z - 3.52, birchMat);
        addWallBox(0.64, 3.84, 0.14, b.x, 1.92, b.z + 3.52, birchMat);
      });

      root.add(createBench(-4, 7.5, 0, '#e3d5be', '#948673', 2.4));
      root.add(createBench(4, -7.5, 0, '#e3d5be', '#948673', 2.4));
      break;
    }

    case 'art-deco-hall': {
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, -depth / 2 - wallThick / 2);
      addWallBox(width + wallThick * 2, height, wallThick, 0, height / 2, depth / 2 + wallThick / 2);
      addWallBox(wallThick, height, depth, -width / 2 - wallThick / 2, height / 2, 0);
      addWallBox(wallThick, height, depth, width / 2 + wallThick / 2, height / 2, 0);
      addWallBox(width, 0.3, depth, 0, height + 0.15, 0, ceilingMat, true);

      // Stepped ziggurat ceiling cove
      const decoGlow = track(
        new THREE.MeshStandardMaterial({
          color: '#ffe3a8',
          emissive: '#e6a84c',
          emissiveIntensity: 0.7,
        })
      );
      addWallBox(14, 0.25, 32, 0, height - 0.18, 0, accentMat, true);
      const cove = new THREE.Mesh(track(new THREE.PlaneGeometry(11, 29)), decoGlow);
      cove.rotation.x = Math.PI / 2;
      cove.position.set(0, height - 0.32, 0);
      cove.userData.isCeiling = true;
      cove.userData.isSkylight = true;
      root.add(cove);

      // Brass columns flanking perimeter bays
      [-14, -6, 6, 14].forEach((cz) => {
        root.add(createFlutedColumn(-width / 2 + 0.45, cz, height, 0.24, '#1b473b', '#d4a84f'));
        root.add(createFlutedColumn(width / 2 - 0.45, cz, height, 0.24, '#1b473b', '#d4a84f'));
      });

      // 3 Central Art Deco Lacquer & Brass Pylons
      [-8, 0, 8].forEach((pz) => {
        addWallBox(4.4, 4.0, 0.64, 0, 2.0, pz);
        addWallBox(4.56, 0.16, 0.72, 0, 4.08, pz, accentMat);
        addWallBox(4.56, 0.22, 0.72, 0, 0.11, pz, accentMat);
      });
      break;
    }

    case 'glass-conservatory': {
      const ironMat = track(
        new THREE.MeshStandardMaterial({ color: '#272c2e', metalness: 0.72, roughness: 0.35 })
      );
      const stoneKneeMat = track(
        new THREE.MeshStandardMaterial({ color: '#8f8b80', roughness: 0.8 })
      );
      const glassMat = track(
        new THREE.MeshPhysicalMaterial({
          color: '#dbece8',
          transparent: true,
          opacity: 0.26,
          roughness: 0.12,
          metalness: 0.05,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      // Low perimeter stone knee walls + tall glass conservatory enclosure
      addWallBox(width, 1.1, 0.45, 0, 0.55, -depth / 2, stoneKneeMat);
      addWallBox(width, 1.1, 0.45, 0, 0.55, depth / 2, stoneKneeMat);
      addWallBox(0.45, 1.1, depth, -width / 2, 0.55, 0, stoneKneeMat);
      addWallBox(0.45, 1.1, depth, width / 2, 0.55, 0, stoneKneeMat);

      // Translucent glass side walls & barrel vault ceiling
      const sideGlassL = new THREE.Mesh(track(new THREE.PlaneGeometry(depth, 5.2)), glassMat);
      sideGlassL.rotation.y = Math.PI / 2;
      sideGlassL.position.set(-width / 2, 3.7, 0);
      root.add(sideGlassL);

      const sideGlassR = new THREE.Mesh(track(new THREE.PlaneGeometry(depth, 5.2)), glassMat);
      sideGlassR.rotation.y = -Math.PI / 2;
      sideGlassR.position.set(width / 2, 3.7, 0);
      root.add(sideGlassR);

      // Barrel vault glass roof
      const vaultGeo = track(
        new THREE.CylinderGeometry(width / 2, width / 2, depth, 24, 1, true, 0, Math.PI)
      );
      vaultGeo.rotateZ(Math.PI / 2);
      vaultGeo.rotateY(Math.PI / 2);
      const vault = new THREE.Mesh(vaultGeo, glassMat);
      vault.position.y = 6.2;
      vault.scale.set(1, 0.25, 1);
      vault.userData.isCeiling = true;
      root.add(vault);

      // Cast-iron ribs along length
      for (let z = -18; z <= 18; z += 6) {
        addWallBox(0.18, 6.2, 0.18, -width / 2 + 0.1, 3.1, z, ironMat);
        addWallBox(0.18, 6.2, 0.18, width / 2 - 0.1, 3.1, z, ironMat);
        const arch = new THREE.Mesh(
          track(new THREE.TorusGeometry(width / 2, 0.1, 8, 28, Math.PI)),
          ironMat
        );
        arch.position.set(0, 6.2, z);
        arch.scale.set(1, 0.25, 1);
        root.add(arch);
      }

      // 15 Double-sided Slate & Bronze Exhibition Stanchion Monoliths
      const buildStanchion = (sx: number, sz: number) => {
        // Plinth base
        addWallBox(0.7, 0.24, 3.0, sx, 0.12, sz, stoneKneeMat);
        // Slate monolith body
        addWallBox(0.4, 3.2, 2.75, sx, 1.84, sz);
        // Bronze edge trim
        addWallBox(0.46, 3.3, 0.08, sx, 1.84, sz - 1.4, accentMat);
        addWallBox(0.46, 3.3, 0.08, sx, 1.84, sz + 1.4, accentMat);
        addWallBox(0.48, 0.09, 2.86, sx, 3.48, sz, accentMat);
      };

      [-15, -9, -3, 3, 9, 15].forEach((z) => {
        buildStanchion(-7.2, z);
        buildStanchion(7.2, z);
      });
      [-10, 0, 10].forEach((z) => {
        buildStanchion(0, z);
      });

      // Potted Botanical Palms down the central promenade
      [-15, -5, 5, 15].forEach((z) => {
        root.add(createBotanicalPlant(0, z, 1.15));
      });
      [
        [-11, -12],
        [-11, 12],
        [11, -12],
        [11, 12],
      ].forEach(([px, pz]) => {
        root.add(createBotanicalPlant(px, pz, 0.95));
      });
      break;
    }
  }

  // Build all 30 Framed Artwork Stations
  const frameMat = track(getFrameMaterial(preset.surfaces.frameStyle, preset.palette.frame));
  const matBoardMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.palette.mat,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const fixtureMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.lighting.isDark ? '#b8923a' : '#292524',
      metalness: 0.8,
      roughness: 0.28,
    })
  );
  const bulbMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff6e2',
      emissive: preset.lighting.spotColor,
      emissiveIntensity: 1.5,
    })
  );

  const stations: ArtworkStationHandle[] = [];
  const hitboxes: THREE.Mesh[] = [];

  preset.placements.forEach((placement) => {
    const slot = slots[placement.slotIndex] || {
      index: placement.slotIndex,
      title: `Work ${placement.slotIndex + 1}`,
      artist: 'Atelier Collection',
      year: '2026',
      isCustom: false,
      aspectRatio: 1.33,
    };

    const stationGroup = new THREE.Group();
    stationGroup.position.set(...placement.position);
    stationGroup.rotation.y = placement.rotationY;

    const frameGroup = new THREE.Group();
    stationGroup.add(frameGroup);

    const artMaterial = track(
      new THREE.MeshStandardMaterial({
        roughness: 0.42,
        metalness: 0.04,
      })
    );
    const artMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), artMaterial);
    artMesh.position.z = 0.042;
    stationGroup.add(artMesh);

    const plaqueMaterial = track(
      new THREE.MeshStandardMaterial({
        roughness: 0.65,
        metalness: 0.06,
      })
    );
    const plaqueMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.24, 0.018)), plaqueMaterial);
    stationGroup.add(plaqueMesh);

    // Overhead picture light bar
    const lampArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.05, 0.42)), fixtureMat);
    lampArm.position.set(0, 1.08, 0.2);
    stationGroup.add(lampArm);

    const lampHood = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 12)),
      fixtureMat
    );
    lampHood.rotation.z = Math.PI / 2;
    lampHood.position.set(0, 1.06, 0.42);
    stationGroup.add(lampHood);

    const lampGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.64, 0.04)), bulbMat);
    lampGlow.rotation.x = Math.PI / 2;
    lampGlow.position.set(0, 1.01, 0.42);
    lampGlow.userData.isLampGlow = true;
    stationGroup.add(lampGlow);

    // Invisible Raycast Hitbox on Layer 1
    const hitbox = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.3, 1.85)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.z = 0.08;
    hitbox.layers.set(1);
    hitbox.userData.slotIndex = placement.slotIndex;
    stationGroup.add(hitbox);
    hitboxes.push(hitbox);

    let currentArtTex: THREE.Texture | null = null;
    let currentPlaqueTex: THREE.Texture | null = null;
    let requestToken = 0;
    const artScale = placement.scale ?? 1;
    const detailFactor = THREE.MathUtils.clamp(Math.sqrt(artScale), 0.78, 1.24);

    const rebuildFrameGeometry = (aspectRatio: number) => {
      while (frameGroup.children.length > 0) {
        const child = frameGroup.children[0] as THREE.Mesh;
        frameGroup.remove(child);
        child.geometry.dispose();
      }

      const { artW, artH } = computeArtSize(aspectRatio, artScale);
      const matPad = 0.14 * detailFactor;
      const frameThick = 0.068 * detailFactor;
      const frameDepth = 0.072 * detailFactor;

      const matW = artW + matPad * 2;
      const matH = artH + matPad * 2;

      // Mat board
      const matMesh = new THREE.Mesh(new THREE.BoxGeometry(matW, matH, 0.03), matBoardMat);
      matMesh.position.z = 0.022;
      matMesh.castShadow = true;
      matMesh.receiveShadow = true;
      frameGroup.add(matMesh);

      // 4 Frame rails
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(matW + frameThick * 2, frameThick, frameDepth),
        frameMat
      );
      topRail.position.set(0, matH / 2 + frameThick / 2, frameDepth / 2);
      topRail.castShadow = true;

      const botRail = new THREE.Mesh(
        new THREE.BoxGeometry(matW + frameThick * 2, frameThick, frameDepth),
        frameMat
      );
      botRail.position.set(0, -matH / 2 - frameThick / 2, frameDepth / 2);
      botRail.castShadow = true;

      const leftRail = new THREE.Mesh(
        new THREE.BoxGeometry(frameThick, matH, frameDepth),
        frameMat
      );
      leftRail.position.set(-matW / 2 - frameThick / 2, 0, frameDepth / 2);
      leftRail.castShadow = true;

      const rightRail = new THREE.Mesh(
        new THREE.BoxGeometry(frameThick, matH, frameDepth),
        frameMat
      );
      rightRail.position.set(matW / 2 + frameThick / 2, 0, frameDepth / 2);
      rightRail.castShadow = true;

      frameGroup.add(topRail, botRail, leftRail, rightRail);

      // Size art plane
      artMesh.geometry.dispose();
      artMesh.geometry = new THREE.PlaneGeometry(artW, artH);

      // Position plaque neatly centered below frame (or slightly offset on tall works)
      plaqueMesh.position.set(0, -matH / 2 - frameThick - 0.22, 0.015);
      lampArm.position.y = matH / 2 + frameThick + 0.2;
      lampHood.position.y = matH / 2 + frameThick + 0.18;
      lampGlow.position.y = matH / 2 + frameThick + 0.13;
      const lampWidthScale = THREE.MathUtils.clamp(artW / 1.5, 0.65, 1.55);
      lampHood.scale.set(1, lampWidthScale, 1);
      lampGlow.scale.set(lampWidthScale, 1, 1);

      hitbox.geometry.dispose();
      hitbox.geometry = new THREE.PlaneGeometry(matW + 0.35, matH + 0.45);
    };

    const updateSlot = (nextSlot: ArtworkSlot) => {
      const token = ++requestToken;
      rebuildFrameGeometry(nextSlot.aspectRatio);

      if (currentPlaqueTex) currentPlaqueTex.dispose();
      currentPlaqueTex = createMuseumPlaqueTexture(
        nextSlot,
        preset.lighting.isDark,
        maxAnisotropy
      );
      plaqueMaterial.map = currentPlaqueTex;
      plaqueMaterial.needsUpdate = true;

      if (nextSlot.isCustom && nextSlot.imageUrl) {
        loadCustomImageTexture(nextSlot.imageUrl, maxAnisotropy, (tex) => {
          if (token !== requestToken) {
            tex.dispose();
            return;
          }
          if (currentArtTex) currentArtTex.dispose();
          currentArtTex = tex;
          artMaterial.map = tex;
          artMaterial.needsUpdate = true;
        });
      } else {
        const tex = createCuratedArtworkTexture(
          nextSlot.index,
          nextSlot.aspectRatio,
          maxAnisotropy
        );
        if (currentArtTex) currentArtTex.dispose();
        currentArtTex = tex;
        artMaterial.map = tex;
        artMaterial.needsUpdate = true;
      }
    };

    updateSlot(slot);
    root.add(stationGroup);

    stations.push({
      slotIndex: placement.slotIndex,
      group: stationGroup,
      hitbox,
      artMesh,
      plaqueMesh,
      frameGroup,
      placement,
      updateSlot,
    });
  });

  const dispose = () => {
    stations.forEach((st) => {
      st.frameGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      const artMat = st.artMesh.material as THREE.MeshStandardMaterial;
      artMat.map?.dispose();
      const plqMat = st.plaqueMesh.material as THREE.MeshStandardMaterial;
      plqMat.map?.dispose();
    });
    disposables.forEach((d) => d.dispose());
  };

  return { root, stations, hitboxes, dispose };
}
