import * as THREE from 'three';
import type { ArtworkSlot, SurfaceStyle } from '../types/gallery';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSurfaceTexture(
  style: SurfaceStyle,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(style.length * 131 + style.charCodeAt(0) * 37);

  switch (style) {
    case 'plaster-white':
    case 'birch-plaster': {
      ctx.fillStyle = style === 'plaster-white' ? '#f4f1ea' : '#f1efe9';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 4000; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const a = 0.018 + rand() * 0.025;
        ctx.fillStyle = rand() > 0.5 ? `rgba(180,172,158,${a})` : `rgba(255,255,255,${a})`;
        ctx.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 3);
      }
      break;
    }

    case 'terrazzo': {
      ctx.fillStyle = '#ddd7cd';
      ctx.fillRect(0, 0, size, size);
      const chips = ['#b8afa2', '#9b9183', '#ece8e0', '#70685f', '#c7baa8'];
      for (let i = 0; i < 650; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 2 + rand() * 8;
        ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 1; k <= 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + rand() * 0.5;
          ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'prussian-wainscot': {
      ctx.fillStyle = '#1f3046';
      ctx.fillRect(0, 0, size, size);
      // Lower wainscot panel
      ctx.fillStyle = '#182538';
      ctx.fillRect(0, size * 0.72, size, size * 0.28);
      // Gold chair rail trim
      ctx.fillStyle = '#b4924c';
      ctx.fillRect(0, size * 0.71, size, 6);
      // Framed molding squares on upper wall
      ctx.strokeStyle = 'rgba(202, 168, 96, 0.22)';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 36, size - 56, size * 0.62);
      ctx.strokeStyle = 'rgba(15, 23, 35, 0.45)';
      ctx.strokeRect(34, 42, size - 68, size * 0.62 - 12);
      break;
    }

    case 'oak-parquet': {
      ctx.fillStyle = '#7b5535';
      ctx.fillRect(0, 0, size, size);
      const plankW = 64;
      const plankH = 16;
      for (let row = 0; row < size / plankH; row++) {
        for (let col = 0; col < size / plankW; col++) {
          const offset = (row % 2) * (plankW / 2);
          const x = (col * plankW + offset) % size;
          const y = row * plankH;
          const shade = Math.floor((rand() - 0.5) * 24);
          ctx.fillStyle = `rgb(${120 + shade}, ${82 + Math.floor(shade * 0.7)}, ${50 + Math.floor(shade * 0.5)})`;
          ctx.fillRect(x, y, plankW - 1, plankH - 1);
          ctx.fillStyle = 'rgba(38, 22, 10, 0.25)';
          ctx.fillRect(x, y + plankH - 1, plankW, 1);
          ctx.fillRect(x + plankW - 1, y, 1, plankH);
        }
      }
      break;
    }

    case 'board-concrete': {
      ctx.fillStyle = '#9b9fa3';
      ctx.fillRect(0, 0, size, size);
      const boards = 8;
      const bh = size / boards;
      for (let i = 0; i < boards; i++) {
        const v = 148 + Math.floor((rand() - 0.5) * 16);
        ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
        ctx.fillRect(0, i * bh, size, bh - 2);
        ctx.fillStyle = 'rgba(55, 60, 65, 0.25)';
        ctx.fillRect(0, i * bh + bh - 2, size, 2);
        // Subtle tie-rod dimples
        ctx.fillStyle = 'rgba(70, 74, 78, 0.45)';
        ctx.beginPath();
        ctx.arc(size * 0.25, i * bh + bh * 0.5, 4, 0, Math.PI * 2);
        ctx.arc(size * 0.75, i * bh + bh * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = `rgba(60,65,70,${rand() * 0.06})`;
        ctx.fillRect(rand() * size, rand() * size, 3, 2);
      }
      break;
    }

    case 'slate-stone':
    case 'basalt-tile': {
      const dark = style === 'basalt-tile';
      ctx.fillStyle = dark ? '#36383b' : '#565b61';
      ctx.fillRect(0, 0, size, size);
      const tile = 128;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const base = dark ? 52 : 84;
          const v = base + Math.floor((rand() - 0.5) * 12);
          ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
          ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
        }
      }
      break;
    }

    case 'cedar-slats': {
      ctx.fillStyle = '#c5a074';
      ctx.fillRect(0, 0, size, size);
      const slats = 16;
      const sw = size / slats;
      for (let i = 0; i < slats; i++) {
        const shade = Math.floor((rand() - 0.5) * 18);
        ctx.fillStyle = `rgb(${198 + shade}, ${160 + shade}, ${116 + Math.floor(shade * 0.7)})`;
        ctx.fillRect(i * sw, 0, sw - 3, size);
        ctx.fillStyle = 'rgba(70, 45, 22, 0.28)';
        ctx.fillRect(i * sw + sw - 3, 0, 3, size);
      }
      break;
    }

    case 'aged-brick': {
      ctx.fillStyle = '#6f3e32';
      ctx.fillRect(0, 0, size, size);
      // Mortar lines
      const rows = 16;
      const cols = 8;
      const bh = size / rows;
      const bw = size / cols;
      ctx.fillStyle = '#9a8f82';
      ctx.fillRect(0, 0, size, size);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw / 2);
        for (let c = -1; c <= cols; c++) {
          const red = 112 + Math.floor((rand() - 0.5) * 34);
          const green = 58 + Math.floor((rand() - 0.5) * 18);
          const blue = 46 + Math.floor((rand() - 0.5) * 14);
          ctx.fillStyle = `rgb(${red},${green},${blue})`;
          ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
        }
      }
      break;
    }

    case 'polished-concrete': {
      ctx.fillStyle = '#4d4c49';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 4000; i++) {
        const a = rand() * 0.08;
        ctx.fillStyle = rand() > 0.5 ? `rgba(210,205,198,${a})` : `rgba(30,28,26,${a})`;
        ctx.beginPath();
        ctx.arc(rand() * size, rand() * size, 1 + rand() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(25,25,25,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, size - 2, size - 2);
      break;
    }

    case 'obsidian-plaster': {
      ctx.fillStyle = '#181a1f';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 3000; i++) {
        const a = rand() * 0.04;
        ctx.fillStyle = rand() > 0.5 ? `rgba(70,75,88,${a})` : `rgba(8,9,12,${a})`;
        ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 6, 3 + rand() * 4);
      }
      break;
    }

    case 'smoked-marble': {
      ctx.fillStyle = '#141519';
      ctx.fillRect(0, 0, size, size);
      // Subtle marble veins
      for (let v = 0; v < 14; v++) {
        ctx.strokeStyle = v % 3 === 0 ? 'rgba(195, 165, 95, 0.14)' : 'rgba(140, 145, 155, 0.12)';
        ctx.lineWidth = 1 + rand() * 2;
        ctx.beginPath();
        let x = rand() * size;
        let y = 0;
        ctx.moveTo(x, y);
        while (y < size) {
          x += (rand() - 0.5) * 44;
          y += 28;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeRect(0, 0, size, size);
      break;
    }

    case 'travertine': {
      ctx.fillStyle = '#ded2be';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 6) {
        const a = 0.04 + rand() * 0.08;
        ctx.fillStyle = rand() > 0.5 ? `rgba(182,164,136,${a})` : `rgba(246,240,228,${a})`;
        ctx.fillRect(0, y, size, 2 + rand() * 4);
      }
      ctx.strokeStyle = 'rgba(140,124,102,0.22)';
      ctx.strokeRect(2, 2, size - 4, size / 2 - 4);
      ctx.strokeRect(2, size / 2 + 2, size - 4, size / 2 - 4);
      break;
    }

    case 'terracotta-stone':
    case 'botanical-stone': {
      const isBotanical = style === 'botanical-stone';
      ctx.fillStyle = isBotanical ? '#8b877d' : '#c69e7d';
      ctx.fillRect(0, 0, size, size);
      const cell = 128;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const d = Math.floor((rand() - 0.5) * 16);
          ctx.fillStyle = isBotanical
            ? `rgb(${136 + d}, ${133 + d}, ${123 + d})`
            : `rgb(${198 + d}, ${156 + Math.floor(d * 0.7)}, ${123 + Math.floor(d * 0.6)})`;
          ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
        }
      }
      break;
    }

    case 'pale-limestone': {
      ctx.fillStyle = '#ddd8cf';
      ctx.fillRect(0, 0, size, size);
      const w = 128;
      const h = 256;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const v = 218 + Math.floor((rand() - 0.5) * 10);
          ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 11})`;
          ctx.fillRect(c * w + 2, r * h + 2, w - 4, h - 4);
        }
      }
      break;
    }

    case 'emerald-lacquer': {
      ctx.fillStyle = '#15362d';
      ctx.fillRect(0, 0, size, size);
      // Fluted Art Deco vertical stripes + gold pinstripe
      const strips = 16;
      const sw = size / strips;
      for (let i = 0; i < strips; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#183e34' : '#122f27';
        ctx.fillRect(i * sw, 0, sw, size);
      }
      ctx.fillStyle = 'rgba(212, 168, 79, 0.35)';
      ctx.fillRect(0, size * 0.78, size, 5);
      ctx.fillRect(0, size * 0.08, size, 3);
      break;
    }

    case 'chevron-marble': {
      ctx.fillStyle = '#17171a';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#d4a84f';
      ctx.lineWidth = 3;
      const step = 64;
      for (let y = -size; y < size * 2; y += step) {
        ctx.beginPath();
        for (let x = 0; x <= size; x += step) {
          const py = y + ((x / step) % 2 === 0 ? 0 : step * 0.5);
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
      break;
    }

    case 'slate-monolith': {
      ctx.fillStyle = '#3c4347';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = `rgba(255,255,255,${rand() * 0.035})`;
        ctx.fillRect(rand() * size, rand() * size, 6, 2);
      }
      break;
    }
  }

  return finalizeTexture(canvas, repeatX, repeatY, maxAnisotropy);
}

export function createMuseumPlaqueTexture(
  slot: ArtworkSlot,
  isDarkWall: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDarkWall ? '#1f2126' : '#f7f4ee';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = isDarkWall ? 'rgba(212,175,55,0.45)' : 'rgba(41,37,36,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  const num = String(slot.index + 1).padStart(2, '0');
  ctx.fillStyle = isDarkWall ? '#d4af37' : '#78716c';
  ctx.font = '600 22px monospace';
  ctx.fillText(`NO. ${num}`, 28, 44);

  ctx.fillStyle = isDarkWall ? '#f5f5f4' : '#1c1917';
  ctx.font = '600 30px Georgia, serif';
  const titleText = slot.title.length > 26 ? `${slot.title.slice(0, 25)}…` : slot.title;
  ctx.fillText(titleText, 28, 96);

  ctx.fillStyle = isDarkWall ? '#a8a29e' : '#57534e';
  ctx.font = '400 22px sans-serif';
  const metaText = `${slot.artist}${slot.year ? ` · ${slot.year}` : ''}`;
  ctx.fillText(metaText.length > 34 ? `${metaText.slice(0, 33)}…` : metaText, 28, 144);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

const ART_PALETTES: Array<[string, string, string, string]> = [
  ['#1a2b3c', '#d97736', '#f2e8d5', '#5a7d8c'],
  ['#2c2420', '#c49b56', '#ebe2d0', '#8f5238'],
  ['#111827', '#3b82f6', '#dbeafe', '#e11d48'],
  ['#f4efe6', '#1c1917', '#9a3412', '#d6cfc2'],
  ['#16302b', '#7a9e7e', '#e8ede4', '#c9a659'],
  ['#331d2c', '#a78295', '#efe1d1', '#3f2e3e'],
  ['#1e3a5f', '#e0a96d', '#f6f1e9', '#3e6b89'],
  ['#27272a', '#d97706', '#f4f4f5', '#71717a'],
  ['#2d3a3a', '#8c9a84', '#f2efe9', '#5a4636'],
  ['#1d2d44', '#748cab', '#f0ebd8', '#3e5c76'],
];

export function createCuratedArtworkTexture(
  slotIndex: number,
  aspectRatio: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const base = 768;
  const w = aspectRatio >= 1 ? base : Math.round(base * aspectRatio);
  const h = aspectRatio >= 1 ? Math.round(base / aspectRatio) : base;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom((slotIndex + 1) * 9973);
  const pal = ART_PALETTES[slotIndex % ART_PALETTES.length];
  const style = slotIndex % 6;

  // Base canvas wash
  const bgGrad = ctx.createLinearGradient(0, 0, w * 0.8, h);
  bgGrad.addColorStop(0, pal[2]);
  bgGrad.addColorStop(1, pal[3]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (style === 0) {
    // Horizon colorfield
    const topG = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    topG.addColorStop(0, pal[0]);
    topG.addColorStop(1, pal[3]);
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, w, h * 0.62);

    ctx.fillStyle = pal[1];
    ctx.beginPath();
    ctx.arc(w * (0.35 + rand() * 0.3), h * 0.44, Math.min(w, h) * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal[2];
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, h * 0.62, w, 4);
  } else if (style === 1) {
    // Bauhaus geometric composition
    ctx.fillStyle = pal[2];
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = pal[0];
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.48, Math.min(w, h) * 0.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal[1];
    ctx.fillRect(w * 0.16, h * 0.2, w * 0.28, h * 0.56);

    ctx.strokeStyle = pal[0];
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, h * 0.82);
    ctx.lineTo(w * 0.85, h * 0.22);
    ctx.stroke();
  } else if (style === 2) {
    // Rothko-inspired luminous rectangles
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = pal[1];
    ctx.fillRect(w * 0.1, h * 0.1, w * 0.8, h * 0.36);
    ctx.fillStyle = pal[2];
    ctx.fillRect(w * 0.1, h * 0.52, w * 0.8, h * 0.36);
    ctx.globalAlpha = 1;
  } else if (style === 3) {
    // Expressive sweeping arcs & impasto strokes
    ctx.fillStyle = pal[2];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = pal[i % 4];
      ctx.globalAlpha = 0.35 + rand() * 0.45;
      ctx.lineWidth = 10 + rand() * 34;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const x1 = rand() * w;
      const y1 = rand() * h;
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(rand() * w, rand() * h, rand() * w, rand() * h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (style === 4) {
    // Sumi-e ink & architectural arches
    ctx.fillStyle = '#f3eee4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = pal[0];
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, 0.2, Math.PI * 1.88);
    ctx.stroke();

    ctx.fillStyle = pal[1];
    ctx.fillRect(w * 0.68, h * 0.68, w * 0.1, w * 0.1);
  } else {
    // Layered modernist strata
    const bands = 5;
    for (let b = 0; b < bands; b++) {
      ctx.fillStyle = pal[b % pal.length];
      ctx.beginPath();
      const baseY = (b / bands) * h;
      ctx.moveTo(0, baseY);
      ctx.bezierCurveTo(
        w * 0.33,
        baseY + (rand() - 0.5) * 90,
        w * 0.66,
        baseY + (rand() - 0.5) * 90,
        w,
        baseY + (rand() - 0.5) * 40
      );
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle linen canvas weave texture
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 1200; i++) {
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function loadCustomImageTexture(
  dataUrl: string,
  maxAnisotropy: number,
  onLoaded: (tex: THREE.Texture) => void
): void {
  const loader = new THREE.TextureLoader();
  loader.load(dataUrl, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    onLoaded(tex);
  });
}
