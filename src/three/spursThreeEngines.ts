import * as THREE from 'three';

export type BallVariant =
  | 'GOLDEN_FILIGREE'
  | 'FILIGREE_GOLD'
  | 'MIRROR_TROPHY_BALL'
  | 'FILIGREE_SILVER_GOLD'
  | 'SILVER_SPURS'
  | 'BLACK_SPURS'
  | 'FIESTA_CLASSIC'
  | 'PRO_ORANGE';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

export function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

// =========================================================================
// PROCEDURAL STUDIO HDRI ENVIRONMENT MAP (HIGH-CONTRAST SOFTBOX REFLECTIONS)
// =========================================================================
function createStudioEnvMap(
  renderer: THREE.WebGLRenderer,
  disposables: Array<{ dispose: () => void }>
): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep Obsidian Studio Walls
  ctx.fillStyle = '#030405';
  ctx.fillRect(0, 0, 1024, 512);

  const addSoftbox = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string
  ) => {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  };

  // Overhead White-Gold Key Strip
  addSoftbox(110, 18, 804, 78, 'rgba(255, 250, 235, 0.96)');
  // Left Crisp White Rim Strip
  addSoftbox(36, 105, 92, 285, 'rgba(255, 255, 255, 0.88)');
  // Right Champagne Gold Studio Strip
  addSoftbox(856, 105, 114, 285, 'rgba(255, 215, 100, 0.88)');
  // Subtle Fiesta Teal & Pink Edge Reflections
  addSoftbox(255, 155, 64, 185, 'rgba(0, 178, 169, 0.48)');
  addSoftbox(685, 155, 64, 185, 'rgba(239, 66, 111, 0.48)');
  // Warm Gold Floor Bounce Strip
  addSoftbox(140, 412, 744, 48, 'rgba(212, 175, 55, 0.54)');

  const eqTex = new THREE.CanvasTexture(canvas);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const envTarget = pmremGenerator.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmremGenerator.dispose();
  disposables.push(envTarget);

  return envTarget.texture;
}

// =========================================================================
// PROCEDURAL 3D BASKETBALL & DEEP FILIGREE RELIEF TEXTURE GENERATOR
// =========================================================================
export function build3DBasketballTextures(
  variant: BallVariant,
  maxAnisotropy = 4
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, W, H);

  rCtx.fillStyle =
    variant === 'PRO_ORANGE'
      ? '#989898'
      : variant === 'MIRROR_TROPHY_BALL'
      ? '#242424'
      : '#565656';
  rCtx.fillRect(0, 0, W, H);

  // Brushed metallic grain & micro-pebble relief
  for (let y = 0; y < H; y += 2) {
    const shade = 135 + Math.floor(Math.sin(y * 0.7) * 16);
    if (variant !== 'PRO_ORANGE' && variant !== 'MIRROR_TROPHY_BALL' && y % 4 === 0) {
      rCtx.fillStyle = `rgba(${Math.round(shade * 0.3)},${Math.round(shade * 0.3)},${Math.round(shade * 0.3)},0.35)`;
      rCtx.fillRect(0, y, W, 1);
    }
  }

  if (variant !== 'MIRROR_TROPHY_BALL') {
    bCtx.fillStyle = '#C4C4C4';
    for (let y = 4; y < H; y += 7) {
      for (let x = 4; x < W; x += 7) {
        bCtx.beginPath();
        bCtx.arc(x + ((y / 7) % 2) * 3.5, y, 1.35, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  if (variant === 'SILVER_SPURS') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.32, '#DCE3E8');
    grad.addColorStop(0.68, '#9AA6B2');
    grad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (variant === 'BLACK_SPURS') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#3F3F46');
    grad.addColorStop(0.45, '#09090B');
    grad.addColorStop(1, '#27272A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (variant === 'FIESTA_CLASSIC') {
    const gTeal = ctx.createLinearGradient(0, 0, 171, H);
    gTeal.addColorStop(0, '#2DD4BF');
    gTeal.addColorStop(0.5, '#00B2A9');
    gTeal.addColorStop(1, '#0F766E');
    ctx.fillStyle = gTeal;
    ctx.fillRect(0, 0, 171, H);

    const gPink = ctx.createLinearGradient(171, 0, 341, H);
    gPink.addColorStop(0, '#FB7185');
    gPink.addColorStop(0.5, '#EF426F');
    gPink.addColorStop(1, '#BE185D');
    ctx.fillStyle = gPink;
    ctx.fillRect(171, 0, 170, H);

    const gGold = ctx.createLinearGradient(341, 0, W, H);
    gGold.addColorStop(0, '#FEF08A');
    gGold.addColorStop(0.5, '#FFCD00');
    gGold.addColorStop(1, '#CA8A04');
    ctx.fillStyle = gGold;
    ctx.fillRect(341, 0, 171, H);
  } else if (variant === 'FILIGREE_GOLD') {
    // Rich 24K Baroque Filigree Gold Vault Box Relief
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.32, '#D97706');
    grad.addColorStop(0.68, '#92400E');
    grad.addColorStop(1, '#451A03');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.6;
    bCtx.strokeStyle = '#FFFFFF';
    bCtx.lineWidth = 5.2;
    rCtx.strokeStyle = '#1E1E1E';
    rCtx.lineWidth = 4;

    for (let y = 24; y < H; y += 48) {
      for (let x = 24; x < W; x += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 1.65);
        ctx.stroke();

        bCtx.beginPath();
        bCtx.arc(x, y, 16, 0, Math.PI * 1.65);
        bCtx.stroke();

        bCtx.beginPath();
        bCtx.arc(x + 14, y + 14, 12, Math.PI * 0.4, Math.PI * 1.9);
        bCtx.stroke();

        rCtx.beginPath();
        rCtx.arc(x, y, 16, 0, Math.PI * 1.65);
        rCtx.stroke();
      }
    }
  } else if (variant === 'MIRROR_TROPHY_BALL') {
    // High-Polish Mirror Gold Ball with Bright Silver-White Seam Inlays
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.48, '#CA8A04');
    grad.addColorStop(1, '#713F12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (variant === 'FILIGREE_SILVER_GOLD') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.32, '#E2E8F0');
    grad.addColorStop(0.65, '#C4CED4');
    grad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else if (variant === 'GOLDEN_FILIGREE') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(0.28, '#FBBF24');
    grad.addColorStop(0.65, '#B45309');
    grad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FB923C');
    grad.addColorStop(0.5, '#EA580C');
    grad.addColorStop(1, '#9A3412');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Ornate Filigree Scrollwork on Non-Pro/Non-Box Basketballs
  if (
    variant !== 'PRO_ORANGE' &&
    variant !== 'FILIGREE_GOLD' &&
    variant !== 'MIRROR_TROPHY_BALL'
  ) {
    const drawFiligree = (
      targetCtx: CanvasRenderingContext2D,
      stroke: string,
      width: number
    ) => {
      targetCtx.save();
      targetCtx.strokeStyle = stroke;
      targetCtx.lineWidth = width;
      targetCtx.lineCap = 'round';

      for (let cx = 64; cx < W; cx += 128) {
        targetCtx.beginPath();
        targetCtx.moveTo(cx - 42, 64);
        targetCtx.bezierCurveTo(cx - 32, 22, cx + 10, 22, cx + 22, 54);
        targetCtx.bezierCurveTo(cx + 30, 74, cx + 4, 92, cx - 12, 74);
        targetCtx.stroke();

        targetCtx.beginPath();
        targetCtx.moveTo(cx + 42, 64);
        targetCtx.bezierCurveTo(cx + 32, 22, cx - 10, 22, cx - 22, 54);
        targetCtx.stroke();

        targetCtx.beginPath();
        targetCtx.moveTo(cx - 42, 192);
        targetCtx.bezierCurveTo(cx - 32, 234, cx + 10, 234, cx + 22, 202);
        targetCtx.bezierCurveTo(cx + 30, 182, cx + 4, 164, cx - 12, 182);
        targetCtx.stroke();

        targetCtx.beginPath();
        targetCtx.moveTo(cx + 42, 192);
        targetCtx.bezierCurveTo(cx + 32, 234, cx - 10, 234, cx - 22, 202);
        targetCtx.stroke();
      }
      targetCtx.restore();
    };

    drawFiligree(bCtx, '#3A3A3A', 6);
    drawFiligree(bCtx, '#FFFFFF', 3);
    drawFiligree(rCtx, '#1A1A1A', 3.5);

    const filigreeTint =
      variant === 'GOLDEN_FILIGREE'
        ? 'rgba(255, 251, 235, 0.55)'
        : variant === 'BLACK_SPURS'
        ? 'rgba(226, 232, 240, 0.35)'
        : variant === 'SILVER_SPURS' || variant === 'FILIGREE_SILVER_GOLD'
        ? 'rgba(255, 255, 255, 0.68)'
        : 'rgba(255, 255, 255, 0.42)';
    drawFiligree(ctx, filigreeTint, 2.2);
  }

  // Basketball Seams
  if (variant !== 'FILIGREE_GOLD') {
    const drawSeams = (
      c: CanvasRenderingContext2D,
      strokeColor: string,
      lineWidth: number
    ) => {
      c.save();
      c.strokeStyle = strokeColor;
      c.lineWidth = lineWidth;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 128);
      c.lineTo(W, 128);
      c.moveTo(128, 0);
      c.lineTo(128, H);
      c.moveTo(384, 0);
      c.lineTo(384, H);
      c.stroke();

      c.beginPath();
      c.ellipse(128, 128, 86, 118, 0, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(384, 128, 86, 118, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    };

    const seamColor =
      variant === 'MIRROR_TROPHY_BALL'
        ? '#FFFFFF'
        : variant === 'BLACK_SPURS'
        ? '#CBD5E1'
        : variant === 'GOLDEN_FILIGREE'
        ? '#18181B'
        : '#09090B';

    drawSeams(ctx, seamColor, variant === 'MIRROR_TROPHY_BALL' ? 9 : 11);
    drawSeams(bCtx, variant === 'MIRROR_TROPHY_BALL' ? '#FFFFFF' : '#000000', 13);
    drawSeams(rCtx, variant === 'MIRROR_TROPHY_BALL' ? '#121212' : '#E5E5E5', 11);
  }

  if (
    variant !== 'PRO_ORANGE' &&
    variant !== 'FILIGREE_GOLD' &&
    variant !== 'MIRROR_TROPHY_BALL'
  ) {
    const drawWordmark = (
      targetCtx: CanvasRenderingContext2D,
      fill: string,
      stroke?: string
    ) => {
      targetCtx.save();
      targetCtx.font = '900 32px Impact, "Arial Black", sans-serif';
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';
      if (stroke) {
        targetCtx.strokeStyle = stroke;
        targetCtx.lineWidth = 4;
        targetCtx.strokeText('SPURS', 128, 128);
        targetCtx.strokeText('SPURS', 384, 128);
      }
      targetCtx.fillStyle = fill;
      targetCtx.fillText('SPURS', 128, 128);
      targetCtx.fillText('SPURS', 384, 128);
      targetCtx.restore();
    };

    const stampColor =
      variant === 'SILVER_SPURS' || variant === 'FILIGREE_SILVER_GOLD'
        ? '#0F172A'
        : '#FFFFFF';
    drawWordmark(ctx, stampColor, '#000000');
    drawWordmark(bCtx, '#FFFFFF');
    drawWordmark(rCtx, '#121212');
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createSoftRadialTexture(
  stops: Array<[number, string]>,
  size = 128
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAfterDrawPacer(
  renderer: THREE.WebGLRenderer,
  isCancelled: () => boolean,
  setFrameId: (id: number) => void
) {
  return (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      setFrameId(window.setTimeout(cb, 80));
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (isCancelled()) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        setFrameId(window.setTimeout(poll, 5));
      } else {
        if (sync) gl.deleteSync(sync);
        setFrameId(window.setTimeout(cb, 80));
      }
    };
    setFrameId(window.setTimeout(poll, 5));
  };
}

// =========================================================================
// TRUE 3D SCULPTED LARRY O'BRIEN TROPHY (SOLID TUBULAR LATTICE + MIRROR PBR)
// Zero wireframes — every strut is extruded 3D TubeGeometry along CatmullRomCurve3
// =========================================================================
interface SharedTrophyAssets {
  step1Geo: THREE.CylinderGeometry;
  ringBandGeo: THREE.CylinderGeometry;
  step2Geo: THREE.CylinderGeometry;
  step3Geo: THREE.CylinderGeometry;
  colGeo: THREE.CylinderGeometry;
  topRimGeo: THREE.TorusGeometry;
  botRimGeo: THREE.TorusGeometry;
  strutGeos: THREE.TubeGeometry[];
  crownGeo: THREE.SphereGeometry;
  crownBallTex: {
    map: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  };
}

function createSharedTrophyAssets(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): SharedTrophyAssets {
  const step1Geo = new THREE.CylinderGeometry(1.18, 1.26, 0.22, 48);
  const ringBandGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.08, 48);
  const step2Geo = new THREE.CylinderGeometry(0.94, 1.02, 0.2, 48);
  const step3Geo = new THREE.CylinderGeometry(0.72, 0.8, 0.18, 48);
  const colGeo = new THREE.CylinderGeometry(0.48, 0.23, 2.55, 36);
  const topRimGeo = new THREE.TorusGeometry(0.62, 0.032, 12, 36);
  const botRimGeo = new THREE.TorusGeometry(0.29, 0.028, 12, 36);

  const strutGeos: THREE.TubeGeometry[] = [];
  const strutCount = 10;
  for (let i = 0; i < strutCount; i++) {
    const baseAngle = (i / strutCount) * Math.PI * 2;
    [-1, 1].forEach(dir => {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 12; s++) {
        const frac = s / 12;
        const y = -1.35 + frac * 2.7;
        const r = 0.29 + frac * 0.33;
        const ang = baseAngle + dir * frac * 1.15;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.019, 8, false);
      strutGeos.push(tubeGeo);
    });
  }

  const crownGeo = new THREE.SphereGeometry(0.88, 44, 32);
  const crownBallTex = build3DBasketballTextures('MIRROR_TROPHY_BALL', maxAniso);

  disposables.push(
    step1Geo,
    ringBandGeo,
    step2Geo,
    step3Geo,
    colGeo,
    topRimGeo,
    botRimGeo,
    ...strutGeos,
    crownGeo,
    crownBallTex.map,
    crownBallTex.bumpMap,
    crownBallTex.roughnessMap
  );

  return {
    step1Geo,
    ringBandGeo,
    step2Geo,
    step3Geo,
    colGeo,
    topRimGeo,
    botRimGeo,
    strutGeos,
    crownGeo,
    crownBallTex,
  };
}

function createChampionshipRingTexture(
  year: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#1C1404');
  grad.addColorStop(0.5, '#3B2806');
  grad.addColorStop(1, '#1C1404');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 64);

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 2, 512, 60);

  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 22px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${year} NBA CHAMPIONS  •  SPURS`, 128, 33);
  ctx.fillText(`${year} NBA CHAMPIONS  •  SPURS`, 384, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createEtchedBackboardTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 320);

  // Subtle emerald-tinted tempered glass sheen
  const glassGrad = ctx.createLinearGradient(0, 0, 512, 320);
  glassGrad.addColorStop(0, 'rgba(224, 242, 254, 0.24)');
  glassGrad.addColorStop(0.45, 'rgba(253, 230, 138, 0.1)');
  glassGrad.addColorStop(1, 'rgba(16, 85, 62, 0.18)');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, 512, 320);

  // Outer tempered frame border
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.36)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 296);

  // Etched 24K Gold Texas + U-Spur Crest Watermark at Top Center
  ctx.save();
  ctx.translate(226, 22);
  ctx.scale(0.48, 0.48);
  ctx.fillStyle = 'rgba(253, 224, 71, 0.38)';
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(44, 10);
  ctx.lineTo(68, 10);
  ctx.lineTo(68, 38);
  ctx.lineTo(104, 42);
  ctx.lineTo(112, 58);
  ctx.lineTo(105, 76);
  ctx.lineTo(82, 92);
  ctx.lineTo(68, 112);
  ctx.lineTo(54, 114);
  ctx.lineTo(44, 92);
  ctx.lineTo(26, 84);
  ctx.lineTo(12, 92);
  ctx.lineTo(4, 72);
  ctx.lineTo(24, 56);
  ctx.lineTo(44, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(6, 36, 25, 0.72)';
  ctx.beginPath();
  ctx.moveTo(52, 24);
  ctx.lineTo(62, 24);
  ctx.lineTo(59, 50);
  ctx.lineTo(74, 50);
  ctx.lineTo(79, 24);
  ctx.lineTo(89, 24);
  ctx.lineTo(82, 62);
  ctx.lineTo(61, 62);
  ctx.lineTo(52, 86);
  ctx.lineTo(43, 86);
  ctx.lineTo(51, 62);
  ctx.lineTo(41, 62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font = '900 15px Impact, "Arial Black", sans-serif';
  ctx.fillStyle = 'rgba(254, 243, 199, 0.42)';
  ctx.textAlign = 'center';
  ctx.fillText('FROST BANK CENTER · TASK HUD', 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLarryOBrienTrophy(
  scale: number,
  isCenterHero: boolean,
  year: string,
  maxAniso: number,
  assets: SharedTrophyAssets,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; crownBall: THREE.Mesh } {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  // Mirror-Polished 24K Gold PBR Material (Uses scene.environment reflections)
  const mirrorGoldMat = new THREE.MeshPhysicalMaterial({
    color: isCenterHero ? 0xffdf73 : 0xd4af37,
    metalness: 0.98,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: isCenterHero ? 0x523900 : 0x261a00,
    emissiveIntensity: isCenterHero ? 0.24 : 0.1,
  });

  const ringTex = createChampionshipRingTexture(year, maxAniso);
  const darkObsidianGoldMat = new THREE.MeshPhysicalMaterial({
    map: ringTex,
    metalness: 0.88,
    roughness: 0.16,
    clearcoat: 0.9,
  });
  disposables.push(ringTex);

  // 1. Stepped Circular Championship Pedestal Base with Engraved Gold Ring Band
  const step1 = new THREE.Mesh(assets.step1Geo, mirrorGoldMat);
  step1.position.y = 0.11;
  const ringBand1 = new THREE.Mesh(assets.ringBandGeo, darkObsidianGoldMat);
  ringBand1.position.y = 0.11;
  const step2 = new THREE.Mesh(assets.step2Geo, mirrorGoldMat);
  step2.position.y = 0.32;
  const step3 = new THREE.Mesh(assets.step3Geo, mirrorGoldMat);
  step3.position.y = 0.51;
  group.add(step1, ringBand1, step2, step3);

  // 2. Sculpted Conical Backboard Column
  const solidColumn = new THREE.Mesh(assets.colGeo, mirrorGoldMat);
  solidColumn.position.set(-0.22, 1.85, 0);
  solidColumn.rotation.z = 0.09;
  group.add(solidColumn);

  // 3. Solid 3D Tubular Diamond-Lattice Net Basket
  const netGroup = new THREE.Group();
  netGroup.position.set(0.24, 2.0, 0.04);
  netGroup.rotation.z = -0.08;

  const topRimRing = new THREE.Mesh(assets.topRimGeo, mirrorGoldMat);
  topRimRing.rotation.x = Math.PI / 2;
  topRimRing.position.y = 1.35;

  const botRimRing = new THREE.Mesh(assets.botRimGeo, mirrorGoldMat);
  botRimRing.rotation.x = Math.PI / 2;
  botRimRing.position.y = -1.35;
  netGroup.add(topRimRing, botRimRing);

  assets.strutGeos.forEach(tubeGeo => {
    const tubeMesh = new THREE.Mesh(tubeGeo, mirrorGoldMat);
    netGroup.add(tubeMesh);
  });
  group.add(netGroup);

  // 4. Mirror-Gold Crown Basketball with Crisp White-Silver Seams
  const crownMat = new THREE.MeshPhysicalMaterial({
    map: assets.crownBallTex.map,
    bumpMap: assets.crownBallTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: assets.crownBallTex.roughnessMap,
    metalness: 0.96,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const crownBall = new THREE.Mesh(assets.crownGeo, crownMat);
  crownBall.position.set(0.28, 3.88, 0.05);
  group.add(crownBall);

  disposables.push(mirrorGoldMat, darkObsidianGoldMat, crownMat);

  return { group, crownBall };
}

// =========================================================================
function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.48);
  const s = new THREE.Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
  return s;
}

// =========================================================================
// TRUE 3D EXTRUDED TEXAS + U-SPUR MONUMENT (24K FILIGREE GOLD & CHROME)
// =========================================================================
function create3DTexasSpursMonument(
  disposables: Array<{ dispose: () => void }>,
  maxAniso = 4
): THREE.Group {
  const group = new THREE.Group();

  const filigreeTex = build3DBasketballTextures('FILIGREE_GOLD', maxAniso);
  disposables.push(filigreeTex.map, filigreeTex.bumpMap, filigreeTex.roughnessMap);

  const txShape = new THREE.Shape();
  txShape.moveTo(-0.5, 2.2);
  txShape.lineTo(0.45, 2.2);
  txShape.lineTo(0.45, 1.05);
  txShape.lineTo(1.75, 0.95);
  txShape.lineTo(2.05, 0.35);
  txShape.lineTo(1.85, -0.35);
  txShape.lineTo(0.95, -0.95);
  txShape.lineTo(0.45, -1.95);
  txShape.lineTo(-0.05, -2.05);
  txShape.lineTo(-0.45, -1.15);
  txShape.lineTo(-1.15, -0.85);
  txShape.lineTo(-1.75, -1.25);
  txShape.lineTo(-2.35, -0.45);
  txShape.lineTo(-1.45, 0.25);
  txShape.lineTo(-0.5, 0.25);
  txShape.closePath();

  // 1. Embossed 24K Baroque Gold Outer Bevel Frame
  const goldBevelGeo = new THREE.ExtrudeGeometry(txShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.16,
    bevelSegments: 4,
  });
  const goldBevelMat = new THREE.MeshPhysicalMaterial({
    map: filigreeTex.map,
    bumpMap: filigreeTex.bumpMap,
    bumpScale: 0.11,
    roughnessMap: filigreeTex.roughnessMap,
    color: 0xffdf7a,
    metalness: 0.96,
    roughness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const goldBevelMesh = new THREE.Mesh(goldBevelGeo, goldBevelMat);
  goldBevelMesh.position.z = -0.18;
  group.add(goldBevelMesh);

  // 2. Sculpted Satin-Gold Filigree Inlay Texas Body
  const goldFaceGeo = new THREE.ExtrudeGeometry(txShape, {
    depth: 0.33,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  const goldFaceMat = new THREE.MeshPhysicalMaterial({
    map: filigreeTex.map,
    bumpMap: filigreeTex.bumpMap,
    bumpScale: 0.14,
    roughnessMap: filigreeTex.roughnessMap,
    color: 0xfde68a,
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });
  const goldFaceMesh = new THREE.Mesh(goldFaceGeo, goldFaceMat);
  goldFaceMesh.position.z = -0.15;
  group.add(goldFaceMesh);

  // 3. Raised 3D Obsidian & Mirror-Chrome U-Spur Crest Overlaid on Texas
  const spurShape = new THREE.Shape();
  spurShape.moveTo(-0.35, 1.35);
  spurShape.lineTo(0.05, 1.35);
  spurShape.lineTo(-0.08, 0.45);
  spurShape.lineTo(0.45, 0.45);
  spurShape.lineTo(0.62, 1.35);
  spurShape.lineTo(1.02, 1.35);
  spurShape.lineTo(0.78, 0.05);
  spurShape.lineTo(0.05, 0.05);
  spurShape.lineTo(-0.25, -0.75);
  spurShape.lineTo(-0.55, -0.75);
  spurShape.lineTo(-0.28, 0.05);
  spurShape.lineTo(-0.62, 0.05);
  spurShape.closePath();

  const spurObsidianBevelGeo = new THREE.ExtrudeGeometry(spurShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.085,
    bevelSegments: 3,
  });
  const spurObsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x05140e,
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
  });
  const spurObsidianBevel = new THREE.Mesh(spurObsidianBevelGeo, spurObsidianMat);
  spurObsidianBevel.position.set(0.25, -0.1, 0.17);
  group.add(spurObsidianBevel);

  const spurChromeTopGeo = new THREE.ExtrudeGeometry(spurShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  const spurChromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.98,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const spurChromeTop = new THREE.Mesh(spurChromeTopGeo, spurChromeMat);
  spurChromeTop.position.set(0.25, -0.1, 0.19);
  group.add(spurChromeTop);

  // 4. Faceted 3D Star Rowel Wheel at Base of Spur (Brushed 24K Gold + Chrome Core)
  const starShape = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const r = i % 2 === 0 ? 0.46 : 0.18;
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const rowelGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  const rowelMesh = new THREE.Mesh(rowelGeo, spurChromeMat);
  rowelMesh.position.set(-0.22, -0.95, 0.22);
  group.add(rowelMesh);

  const rowelHubGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.24, 24);
  const rowelHub = new THREE.Mesh(rowelHubGeo, goldBevelMat);
  rowelHub.rotation.x = Math.PI / 2;
  rowelHub.position.set(-0.22, -0.95, 0.3);
  group.add(rowelHub);

  disposables.push(
    goldBevelGeo,
    goldBevelMat,
    goldFaceGeo,
    goldFaceMat,
    spurObsidianBevelGeo,
    spurObsidianMat,
    spurChromeTopGeo,
    spurChromeMat,
    rowelGeo,
    rowelHubGeo
  );

  return group;
}

// =========================================================================
// STAGE 1A: STUDIO PBR 24K FILIGREE EMERALD-OBSIDIAN & TEXAS SPURS CREST
// Rounded-square jewel frame + 24K filigree crest + mirror reflection + bokeh
// =========================================================================
export function mountVaultTriggerScene(
  container: HTMLDivElement
): { cleanup: () => void } {
  const isSoftwareGl = detectSoftwareGl();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020705);

  const aspect = width / height;
  const portraitScale = aspect < 0.72 ? 0.72 / Math.max(0.42, aspect) : 1;
  const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 100);
  camera.position.set(0, 1.05 * (0.85 + 0.15 * portraitScale), 7.8 * portraitScale);
  camera.lookAt(0, 0.22, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

  while (container.firstChild) container.removeChild(container.firstChild);
  container.appendChild(renderer.domElement);

  const disposables: Array<{ dispose: () => void }> = [];
  scene.environment = createStudioEnvMap(renderer, disposables);

  // Dramatic Studio Spotlight Pool + Top-Left Specular Flare & Rim Lights
  const keySpot = new THREE.SpotLight(0xfff5d6, 155, 36, Math.PI / 5, 0.62, 1.2);
  keySpot.position.set(-3.8, 7.6, 5.8);
  scene.add(keySpot);

  const rimLight = new THREE.PointLight(0xffffff, 34, 24, 1.3);
  rimLight.position.set(4.2, 4.2, -3.8);
  scene.add(rimLight);

  const goldBounce = new THREE.PointLight(0xfbbf24, 18, 20, 1.35);
  goldBounce.position.set(-2.6, 1.2, 3.8);
  scene.add(goldBounce);

  const emeraldRim = new THREE.PointLight(0x10b981, 14, 22, 1.4);
  emeraldRim.position.set(0, 0.4, -3.2);
  scene.add(emeraldRim);

  // Pitch-Black Emerald-Tinted Glossy Mirror Floor
  const floorGeo = new THREE.PlaneGeometry(48, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x020806,
    roughness: 0.08,
    metalness: 0.94,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.65;
  scene.add(floor);

  // Deep Emerald-Gold Ambient Studio Aura Behind Rounded-Square Crest Showcase
  const auraTex = createSoftRadialTexture([
    [0, 'rgba(245, 185, 45, 0.28)'],
    [0.34, 'rgba(16, 95, 68, 0.34)'],
    [0.68, 'rgba(4, 38, 26, 0.16)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const auraGeo = new THREE.PlaneGeometry(11.5, 11.5);
  const auraMat = new THREE.MeshBasicMaterial({
    map: auraTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.95,
  });
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.position.set(0, 0.35, -2.2);
  scene.add(auraMesh);

  // Localized Radial Spotlight Reflection Pool Directly Beneath the Crest
  const poolTex = createSoftRadialTexture([
    [0, 'rgba(253, 224, 71, 0.36)'],
    [0.32, 'rgba(217, 119, 6, 0.18)'],
    [0.68, 'rgba(6, 36, 25, 0.08)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const poolGeo = new THREE.PlaneGeometry(6.8, 6.8);
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.set(0, -1.62, 0);
  scene.add(poolMesh);

  // Composite Multi-Part 3D Rounded-Square Obsidian-Emerald & 24K Filigree Crest Showcase
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const goldFiligreeTex = build3DBasketballTextures('FILIGREE_GOLD', maxAniso);

  const goldFiligreeMat = new THREE.MeshPhysicalMaterial({
    map: goldFiligreeTex.map,
    bumpMap: goldFiligreeTex.bumpMap,
    bumpScale: 0.13,
    roughnessMap: goldFiligreeTex.roughnessMap,
    color: 0xffe082,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const emeraldObsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x031810,
    metalness: 0.65,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const silverMedallionMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    metalness: 0.98,
    roughness: 0.07,
    clearcoat: 1.0,
  });

  const crestShowcaseGroup = new THREE.Group();
  crestShowcaseGroup.position.y = 0.25;

  // 1. Beveled 24K Gold Rounded-Square Outer Trim Frame
  const outerPlaqueShape = createRoundedSquareShape(3.16, 0.66);
  const outerPlaqueGeo = new THREE.ExtrudeGeometry(outerPlaqueShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  const outerPlaqueMesh = new THREE.Mesh(outerPlaqueGeo, goldFiligreeMat);
  outerPlaqueMesh.position.z = -0.14;

  // 2. Deep Emerald-Obsidian Rounded-Square Jewel Backdrop Plate
  const innerPlaqueShape = createRoundedSquareShape(2.96, 0.58);
  const innerPlaqueGeo = new THREE.ExtrudeGeometry(innerPlaqueShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  const innerPlaqueMesh = new THREE.Mesh(innerPlaqueGeo, emeraldObsidianMat);
  innerPlaqueMesh.position.z = -0.1;

  // 3. Sculpted 24K Filigree Halo Ring Framing the Crest
  const haloRingGeo = new THREE.TorusGeometry(1.16, 0.046, 20, 64);
  const haloRingMesh = new THREE.Mesh(haloRingGeo, goldFiligreeMat);
  haloRingMesh.position.set(0, 0.06, 0.16);

  const innerRingGeo = new THREE.TorusGeometry(1.06, 0.018, 16, 64);
  const innerRingMesh = new THREE.Mesh(innerRingGeo, silverMedallionMat);
  innerRingMesh.position.set(0, 0.06, 0.17);

  // 4. Multi-Layered 3D Texas + Chrome U-Spur + Gold Star Rowel Hero Emblem
  const crestEmblem = create3DTexasSpursMonument(disposables, maxAniso);
  crestEmblem.scale.setScalar(0.46);
  crestEmblem.position.set(0.02, 0.08, 0.26);

  // 5. 5 Championship Diamond Studs Across Lower Medallion Arc (1999, 2003, 2005, 2007, 2014)
  const diamondGeo = new THREE.OctahedronGeometry(0.068, 0);
  const diamondCoords: Array<[number, number]> = [
    [-0.78, -1.04],
    [-0.4, -1.16],
    [0, -1.2],
    [0.4, -1.16],
    [0.78, -1.04],
  ];
  const diamonds = diamondCoords.map(([dx, dy]) => {
    const d = new THREE.Mesh(diamondGeo, silverMedallionMat);
    d.position.set(dx, dy, 0.18);
    return d;
  });

  crestShowcaseGroup.add(
    outerPlaqueMesh,
    innerPlaqueMesh,
    haloRingMesh,
    innerRingMesh,
    crestEmblem,
    ...diamonds
  );
  scene.add(crestShowcaseGroup);

  // Inverted Ghost Reflection Underneath Crest Showcase
  const reflectionGroup = crestShowcaseGroup.clone();
  reflectionGroup.scale.y = -0.78;
  reflectionGroup.position.y = -3.12;
  reflectionGroup.traverse((child: THREE.Object3D) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      const clonedMat = (mesh.material as THREE.Material).clone();
      clonedMat.transparent = true;
      clonedMat.opacity = 0.2;
      mesh.material = clonedMat;
      disposables.push(clonedMat);
    }
  });
  scene.add(reflectionGroup);

  // Soft Floating Golden & White Bokeh Embers (Points)
  const MOTE_COUNT = 58;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteCol = new Float32Array(MOTE_COUNT * 3);
  const moteSpd = new Float32Array(MOTE_COUNT);
  const cGold = new THREE.Color(0xfde047);
  const cWhite = new THREE.Color(0xffffff);

  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 9.5;
    motePos[i * 3 + 1] = -2.2 + Math.random() * 6.8;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 6.0;
    moteSpd[i] = 0.26 + Math.random() * 0.46;
    const c = i % 3 === 0 ? cWhite : cGold;
    moteCol[i * 3] = c.r;
    moteCol[i * 3 + 1] = c.g;
    moteCol[i * 3 + 2] = c.b;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
  const moteTex = createSoftRadialTexture([
    [0, 'rgba(255, 255, 255, 1)'],
    [0.35, 'rgba(253, 224, 71, 0.85)'],
    [0.7, 'rgba(217, 119, 6, 0.2)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const moteMat = new THREE.PointsMaterial({
    size: 0.24,
    map: moteTex,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.9,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  disposables.push(
    floorGeo,
    floorMat,
    auraTex,
    auraGeo,
    auraMat,
    poolTex,
    poolGeo,
    poolMat,
    goldFiligreeTex.map,
    goldFiligreeTex.bumpMap,
    goldFiligreeTex.roughnessMap,
    goldFiligreeMat,
    emeraldObsidianMat,
    silverMedallionMat,
    outerPlaqueGeo,
    innerPlaqueGeo,
    haloRingGeo,
    innerRingGeo,
    diamondGeo,
    moteGeo,
    moteTex,
    moteMat
  );

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let isCancelled = false;
  let frameId = 0;
  const clock = new THREE.Clock();
  let elapsed = 0;

  const afterDraw = makeAfterDrawPacer(
    renderer,
    () => isCancelled,
    id => {
      frameId = id;
    }
  );

  const tick = () => {
    if (isCancelled) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    const rotY = Math.sin(elapsed * 0.65) * 0.28;
    const floatY = Math.sin(elapsed * 1.45) * 0.08;

    crestShowcaseGroup.rotation.y = rotY;
    crestShowcaseGroup.position.y = 0.25 + floatY;
    reflectionGroup.rotation.y = rotY;
    reflectionGroup.position.y = -3.12 - floatY * 0.78;
    poolMesh.scale.setScalar(1 - floatY * 0.35);

    const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < MOTE_COUNT; i++) {
      let y = posAttr.getY(i) + moteSpd[i] * dt;
      if (y > 4.4) {
        y = -2.2;
        posAttr.setX(i, (Math.random() - 0.5) * 9.5);
      }
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;

    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  };

  tick();

  const onResize = () => {
    if (!container) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const nextAspect = w / h;
    const nextPortraitScale = nextAspect < 0.72 ? 0.72 / Math.max(0.42, nextAspect) : 1;
    camera.aspect = nextAspect;
    camera.position.set(0, 1.05 * (0.85 + 0.15 * nextPortraitScale), 7.8 * nextPortraitScale);
    camera.lookAt(0, 0.22, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  return {
    cleanup: () => {
      isCancelled = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach(d => d.dispose());
      renderer.dispose();
    },
  };
}

// =========================================================================
// STAGE 1B: 3D TEXAS SPURS MONUMENT + 5 SOLID-TUBULAR LARRY O'BRIEN TROPHIES
// + 48 SCULPTED 3D BASKETBALL SWARM
// =========================================================================
export function mountTrophyRevealScene(
  container: HTMLDivElement,
  onBounceThump: () => void
): { cleanup: () => void } {
  const isSoftwareGl = detectSoftwareGl();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020304);
  scene.fog = new THREE.FogExp2(0x020304, 0.015);

  const aspect = width / height;
  const portraitScale = aspect < 0.78 ? 0.78 / Math.max(0.43, aspect) : 1;
  const cameraZ = 21.5 * portraitScale;
  const camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 200);
  camera.position.set(0, 6.0, cameraZ);
  camera.lookAt(0, 2.7, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

  while (container.firstChild) container.removeChild(container.firstChild);
  container.appendChild(renderer.domElement);

  const disposables: Array<{ dispose: () => void }> = [];
  scene.environment = createStudioEnvMap(renderer, disposables);

  // Focused Overhead Studio Spotlights (No washed-out gray ambient!)
  const topLeftKey = new THREE.SpotLight(0xffffff, 130, 85, Math.PI / 4, 0.55, 1.15);
  topLeftKey.position.set(-12, 28, 20);
  scene.add(topLeftKey);

  const goldTrophySpot = new THREE.SpotLight(0xffe066, 115, 75, Math.PI / 4.2, 0.5, 1.15);
  goldTrophySpot.position.set(4, 24, 15);
  scene.add(goldTrophySpot);

  const tealAccent = new THREE.PointLight(0x00b2a9, 34, 50, 1.4);
  tealAccent.position.set(-14, 6, -5);
  const pinkAccent = new THREE.PointLight(0xef426f, 34, 50, 1.4);
  pinkAccent.position.set(14, 6, -5);
  scene.add(tealAccent, pinkAccent);

  // Pitch-Black Obsidian Mirror Floor
  const floorGeo = new THREE.PlaneGeometry(95, 95);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x020304,
    roughness: 0.1,
    metalness: 0.92,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.8;
  scene.add(floor);

  // Localized Radial Spotlight Floor Pool beneath the 5 Trophies
  const reflectionTex = createSoftRadialTexture([
    [0, 'rgba(251, 191, 36, 0.42)'],
    [0.35, 'rgba(245, 158, 11, 0.18)'],
    [0.7, 'rgba(0, 0, 0, 0.42)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const dynastyFloorDiscGeo = new THREE.PlaneGeometry(14.5, 10);
  const dynastyFloorDiscMat = new THREE.MeshBasicMaterial({
    map: reflectionTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  });
  const dynastyFloorDisc = new THREE.Mesh(dynastyFloorDiscGeo, dynastyFloorDiscMat);
  dynastyFloorDisc.rotation.x = -Math.PI / 2;
  dynastyFloorDisc.position.set(0, -3.77, 5.2);
  scene.add(dynastyFloorDisc);

  disposables.push(floorGeo, floorMat, reflectionTex, dynastyFloorDiscGeo, dynastyFloorDiscMat);

  // 1. Extruded 3D Texas + U-Spur Crest Backdrop Monument
  const texasMonument = create3DTexasSpursMonument(disposables);
  texasMonument.position.set(0, 4.4, 1.2);
  texasMonument.scale.setScalar(1.35);
  scene.add(texasMonument);

  // 2. 5 Solid-Tubular Mirror PBR Larry O'Brien Trophies (1999, 2003, 2005, 2007, 2014)
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sharedTrophyAssets = createSharedTrophyAssets(maxAniso, disposables);

  const dynastyGroup = new THREE.Group();
  dynastyGroup.position.set(0, -1.6, 5.2);

  const trophySpecs = [
    { x: -3.9, z: -1.6, scale: 0.68, hero: false, year: '1999' },
    { x: -2.05, z: -0.7, scale: 0.82, hero: false, year: '2003' },
    { x: 0.0, z: 0.5, scale: 1.06, hero: true, year: '2005' },
    { x: 2.05, z: -0.7, scale: 0.82, hero: false, year: '2007' },
    { x: 3.9, z: -1.6, scale: 0.68, hero: false, year: '2014' },
  ];

  const trophyInstances = trophySpecs.map(spec => {
    const tObj = createLarryOBrienTrophy(
      spec.scale,
      spec.hero,
      spec.year,
      maxAniso,
      sharedTrophyAssets,
      disposables
    );
    tObj.group.position.set(spec.x, 0, spec.z);
    dynastyGroup.add(tObj.group);
    return tObj;
  });

  // Diagonal Specular Sweep Beam across the 5 Trophies
  const sweepGeo = new THREE.PlaneGeometry(0.42, 7.5);
  const sweepMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sweepBeam = new THREE.Mesh(sweepGeo, sweepMat);
  sweepBeam.position.set(0, 2.8, 1.6);
  sweepBeam.rotation.z = -0.65;
  dynastyGroup.add(sweepBeam);
  disposables.push(sweepGeo, sweepMat);

  scene.add(dynastyGroup);

  // Subtle Inverted Floor Reflection beneath the 5 Trophies
  const dynastyRefl = dynastyGroup.clone();
  dynastyRefl.scale.y = -0.65;
  dynastyRefl.position.set(0, -4.45, 5.2);
  dynastyRefl.traverse((child: THREE.Object3D) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      const m = (mesh.material as THREE.Material).clone();
      m.transparent = true;
      m.opacity = 0.16;
      mesh.material = m;
      disposables.push(m);
    }
  });
  scene.add(dynastyRefl);

  // 3. 48 Sculpted 3D Basketballs (Spurs Silver, Black & Classic Fiesta)
  const texSilver = build3DBasketballTextures('SILVER_SPURS', maxAniso);
  const texBlack = build3DBasketballTextures('BLACK_SPURS', maxAniso);
  const texFiesta = build3DBasketballTextures('FIESTA_CLASSIC', maxAniso);
  [texSilver, texBlack, texFiesta].forEach(t => {
    disposables.push(t.map, t.bumpMap, t.roughnessMap);
  });

  const matSilver = new THREE.MeshPhysicalMaterial({
    map: texSilver.map,
    bumpMap: texSilver.bumpMap,
    bumpScale: 0.08,
    roughnessMap: texSilver.roughnessMap,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const matBlack = new THREE.MeshPhysicalMaterial({
    map: texBlack.map,
    bumpMap: texBlack.bumpMap,
    bumpScale: 0.085,
    roughnessMap: texBlack.roughnessMap,
    metalness: 0.78,
    roughness: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
  });
  const matFiesta = new THREE.MeshPhysicalMaterial({
    map: texFiesta.map,
    bumpMap: texFiesta.bumpMap,
    bumpScale: 0.08,
    roughnessMap: texFiesta.roughnessMap,
    metalness: 0.56,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const ballGeo = new THREE.SphereGeometry(0.9, 28, 22);
  const ballReflectionGeo = new THREE.PlaneGeometry(2.7, 2.7);
  const ballShadowTex = createSoftRadialTexture([
    [0, 'rgba(245, 158, 11, 0.34)'],
    [0.35, 'rgba(15, 23, 42, 0.52)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const ballReflMat = new THREE.MeshBasicMaterial({
    map: ballShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  disposables.push(
    matSilver,
    matBlack,
    matFiesta,
    ballGeo,
    ballReflectionGeo,
    ballShadowTex,
    ballReflMat
  );

  const BALL_COUNT = 48;
  const ballMats = [matSilver, matBlack, matFiesta];
  const swarm: Array<{
    mesh: THREE.Mesh;
    refl: THREE.Mesh;
    vy: number;
    vx: number;
    vz: number;
    spinX: number;
    spinY: number;
    scale: number;
    floorY: number;
  }> = [];

  for (let i = 0; i < BALL_COUNT; i++) {
    const mesh = new THREE.Mesh(ballGeo, ballMats[i % ballMats.length]);
    const scale = 0.6 + Math.random() * 0.45;
    mesh.scale.setScalar(scale);
    const side = i % 2 === 0 ? 1 : -1;
    const px = side * (5.2 + Math.random() * 11);
    const py = 9 + Math.random() * 36;
    const pz = (Math.random() - 0.5) * 20;
    mesh.position.set(px, py, pz);
    scene.add(mesh);

    const refl = new THREE.Mesh(ballReflectionGeo, ballReflMat);
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(px, -3.77, pz);
    scene.add(refl);

    swarm.push({
      mesh,
      refl,
      vy: -Math.random() * 4,
      vx: (Math.random() - 0.5) * 3.5,
      vz: (Math.random() - 0.5) * 3.5,
      spinX: (Math.random() - 0.5) * 3.0,
      spinY: (Math.random() - 0.5) * 3.6,
      scale,
      floorY: -3.8 + 0.9 * scale,
    });
  }

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let isCancelled = false;
  let frameId = 0;
  const clock = new THREE.Clock();
  let elapsed = 0;

  const afterDraw = makeAfterDrawPacer(
    renderer,
    () => isCancelled,
    id => {
      frameId = id;
    }
  );

  const tick = () => {
    if (isCancelled) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    texasMonument.rotation.y = Math.sin(elapsed * 0.7) * 0.22;
    const trophyBob = Math.sin(elapsed * 1.2) * 0.14;
    dynastyGroup.position.y = -1.6 + trophyBob;
    dynastyRefl.position.y = -4.45 - trophyBob * 0.45;

    trophyInstances.forEach((tObj, idx) => {
      tObj.crownBall.rotation.y += dt * (0.85 + idx * 0.1);
    });

    const sweepCycle = (elapsed * 0.55) % 2.4;
    if (sweepCycle < 1.0) {
      sweepBeam.visible = true;
      sweepBeam.position.x = -4.5 + sweepCycle * 9.0;
      sweepMat.opacity = Math.sin(sweepCycle * Math.PI) * 0.34;
    } else {
      sweepBeam.visible = false;
    }

    camera.position.x = Math.sin(elapsed * 0.25) * 2.0;
    camera.lookAt(0, 2.5, 0);

    for (let i = 0; i < swarm.length; i++) {
      const b = swarm[i];
      b.vy -= 26 * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.z += b.vz * dt;
      b.mesh.rotation.x += b.spinX * dt;
      b.mesh.rotation.y += b.spinY * dt;

      if (b.mesh.position.y <= b.floorY) {
        b.mesh.position.y = b.floorY;
        b.vy = -b.vy * 0.74;
        if (i < 3 && Math.abs(b.vy) > 7.5) {
          onBounceThump();
        }
      }

      if (Math.abs(b.mesh.position.x) > 18.5) b.vx = -b.vx * 0.85;
      if (Math.abs(b.mesh.position.z) > 14) b.vz = -b.vz * 0.85;

      if (b.mesh.position.y <= b.floorY + 0.1 && Math.abs(b.vy) < 1.8) {
        const side = i % 2 === 0 ? 1 : -1;
        b.mesh.position.y = 28 + Math.random() * 15;
        b.mesh.position.x = side * (5.2 + Math.random() * 11);
        b.mesh.position.z = (Math.random() - 0.5) * 19;
        b.vy = -1.5;
      }

      const hAboveFloor = Math.max(0, b.mesh.position.y - b.floorY);
      const reflFade = Math.max(0, 1 - hAboveFloor / 14);
      b.refl.position.x = b.mesh.position.x;
      b.refl.position.z = b.mesh.position.z;
      b.refl.visible = reflFade > 0.04;
      b.refl.scale.setScalar(b.scale * (0.65 + reflFade * 0.55));
    }

    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  };

  tick();

  const onResize = () => {
    if (!container) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const nextAspect = w / h;
    const nextPortraitScale = nextAspect < 0.78 ? 0.78 / Math.max(0.43, nextAspect) : 1;
    camera.aspect = nextAspect;
    camera.position.z = 21.5 * nextPortraitScale;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  return {
    cleanup: () => {
      isCancelled = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach(d => d.dispose());
      renderer.dispose();
    },
  };
}

// =========================================================================
// STAGE 3: REAL-TIME 3D WEBGL BASKETBALL HOOP & SHOT ARC IN TASK HUD
// =========================================================================
export function mountStrikeHoopScene(container: HTMLDivElement): {
  triggerShot: (type: 'swish' | 'brick') => void;
  cleanup: () => void;
} {
  const isSoftwareGl = detectSoftwareGl();
  const width = container.clientWidth || 180;
  const height = container.clientHeight || 112;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
  camera.position.set(0, 0.35, 6.4);
  camera.lookAt(0, 0.1, 0);

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

  while (container.firstChild) container.removeChild(container.firstChild);
  container.appendChild(renderer.domElement);

  const disposables: Array<{ dispose: () => void }> = [];
  scene.environment = createStudioEnvMap(renderer, disposables);

  const topLeftRim = new THREE.SpotLight(0xffffff, 78, 30, Math.PI / 3, 0.45, 1.2);
  topLeftRim.position.set(-4.5, 6.5, 5.5);
  scene.add(topLeftRim);

  const goldRim = new THREE.PointLight(0xfbbf24, 28, 25, 1.4);
  goldRim.position.set(3.5, 3.8, 3.5);
  scene.add(goldRim);

  const hoopGroup = new THREE.Group();
  hoopGroup.position.set(0, 0.18, 0);
  scene.add(hoopGroup);

  // 1. Beveled Tempered Glass Backboard with Etched Frost Bank Center Frame
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const glassTex = createEtchedBackboardTexture(maxAniso);
  disposables.push(glassTex);

  const boardGeo = new THREE.BoxGeometry(3.85, 2.35, 0.12);
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: glassTex,
    color: 0xe0f2fe,
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const glassBoard = new THREE.Mesh(boardGeo, glassMat);
  glassBoard.position.set(0, 0.65, -0.55);
  glassBoard.renderOrder = 2;
  hoopGroup.add(glassBoard);

  // 2. Brushed Steel Outer Frame
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.15,
    clearcoat: 0.9,
  });
  const topBarGeo = new THREE.BoxGeometry(3.96, 0.08, 0.16);
  const sideBarGeo = new THREE.BoxGeometry(0.08, 2.35, 0.16);
  const topRail = new THREE.Mesh(topBarGeo, frameMat);
  topRail.position.set(0, 0.65 + 1.18, -0.55);
  const botRail = new THREE.Mesh(topBarGeo, frameMat);
  botRail.position.set(0, 0.65 - 1.18, -0.55);
  const leftRail = new THREE.Mesh(sideBarGeo, frameMat);
  leftRail.position.set(-1.94, 0.65, -0.55);
  const rightRail = new THREE.Mesh(sideBarGeo, frameMat);
  rightRail.position.set(1.94, 0.65, -0.55);
  hoopGroup.add(topRail, botRail, leftRail, rightRail);

  // 3. Glowing Metallic 24K Gold Shooter's Square
  const targetGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.72,
    metalness: 0.94,
    roughness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const sqHorizGeo = new THREE.BoxGeometry(1.18, 0.065, 0.04);
  const sqVertGeo = new THREE.BoxGeometry(0.065, 0.88, 0.04);
  const sqTop = new THREE.Mesh(sqHorizGeo, targetGoldMat);
  sqTop.position.set(0, 0.88, -0.47);
  const sqBot = new THREE.Mesh(sqHorizGeo, targetGoldMat);
  sqBot.position.set(0, 0.06, -0.47);
  const sqLeft = new THREE.Mesh(sqVertGeo, targetGoldMat);
  sqLeft.position.set(-0.56, 0.47, -0.47);
  const sqRight = new THREE.Mesh(sqVertGeo, targetGoldMat);
  sqRight.position.set(0.56, 0.47, -0.47);
  hoopGroup.add(sqTop, sqBot, sqLeft, sqRight);

  // 4. Extruded Brushed-Copper/Gold 3D Rim
  const rimPivot = new THREE.Group();
  rimPivot.position.set(0, -0.15, -0.46);
  hoopGroup.add(rimPivot);

  const bracketGeo = new THREE.BoxGeometry(0.52, 0.24, 0.18);
  const bracketMat = new THREE.MeshPhysicalMaterial({
    color: 0xb45309,
    metalness: 0.92,
    roughness: 0.22,
  });
  const bracket = new THREE.Mesh(bracketGeo, bracketMat);
  bracket.position.set(0, 0, 0.08);
  rimPivot.add(bracket);

  const rimGeo = new THREE.TorusGeometry(0.76, 0.068, 18, 48);
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x9a3412,
    emissiveIntensity: 0.28,
    metalness: 0.95,
    roughness: 0.14,
    clearcoat: 1.0,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.set(0, 0, 0.94);
  rimPivot.add(rimMesh);

  // 5. Reactive Physics Net
  const NET_RINGS = 5;
  const NET_RADIAL = 12;
  const netLines: number[] = [];
  const netRest: number[] = [];

  const getNetNode = (ringIdx: number, segIdx: number) => {
    const t = ringIdx / (NET_RINGS - 1);
    const radius = 0.72 * (1 - t * 0.42) + Math.sin(t * Math.PI) * 0.03;
    const angle = (segIdx / NET_RADIAL) * Math.PI * 2 + ringIdx * (Math.PI / NET_RADIAL);
    const y = -t * 0.92;
    return [Math.cos(angle) * radius, y, 0.94 + Math.sin(angle) * radius];
  };

  for (let r = 0; r < NET_RINGS - 1; r++) {
    for (let s = 0; s < NET_RADIAL; s++) {
      const p0 = getNetNode(r, s);
      const pLeft = getNetNode(r + 1, s);
      const pRight = getNetNode(r + 1, (s + 1) % NET_RADIAL);
      const pRingNext = getNetNode(r, (s + 1) % NET_RADIAL);

      netLines.push(...p0, ...pLeft);
      netLines.push(...p0, ...pRight);
      if (r > 0) netLines.push(...p0, ...pRingNext);
    }
  }
  netRest.push(...netLines);

  const netPosArr = new Float32Array(netLines);
  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.BufferAttribute(netPosArr, 3));
  const netMat = new THREE.LineBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.85,
  });
  const netMesh = new THREE.LineSegments(netGeo, netMat);
  rimPivot.add(netMesh);

  // 6. Sculpted 3D Filigree Gold-and-Chrome Basketball
  const ballTex = build3DBasketballTextures('GOLDEN_FILIGREE', maxAniso);
  const ballGeo = new THREE.SphereGeometry(0.45, 32, 24);
  const ballMat = new THREE.MeshPhysicalMaterial({
    map: ballTex.map,
    bumpMap: ballTex.bumpMap,
    bumpScale: 0.075,
    roughnessMap: ballTex.roughnessMap,
    metalness: 0.9,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  const IDLE_POS = new THREE.Vector3(-1.85, -0.78, 1.35);
  ballMesh.position.copy(IDLE_POS);
  scene.add(ballMesh);

  // 7. 3D Burst Embers + Golden Smoke Sprite Flash
  const BURST_COUNT = 44;
  const burstPositions = new Float32Array(BURST_COUNT * 3);
  const burstVelocities: Array<{ vx: number; vy: number; vz: number }> = Array.from(
    { length: BURST_COUNT },
    () => ({ vx: 0, vy: 0, vz: 0 })
  );
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
  const emberTex = createSoftRadialTexture([
    [0, 'rgba(255, 255, 255, 1)'],
    [0.3, 'rgba(251, 191, 36, 0.9)'],
    [0.7, 'rgba(245, 158, 11, 0.25)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const burstMat = new THREE.PointsMaterial({
    size: 0.28,
    color: 0xfbbf24,
    map: emberTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  scene.add(burstPoints);

  const swishSmokeMat = new THREE.SpriteMaterial({
    map: emberTex,
    color: 0xf59e0b,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
  });
  const swishSmokeSprite = new THREE.Sprite(swishSmokeMat);
  swishSmokeSprite.position.set(0, -0.1, 0.48);
  scene.add(swishSmokeSprite);

  disposables.push(
    boardGeo,
    glassMat,
    frameMat,
    topBarGeo,
    sideBarGeo,
    targetGoldMat,
    sqHorizGeo,
    sqVertGeo,
    bracketGeo,
    bracketMat,
    rimGeo,
    rimMat,
    netGeo,
    netMat,
    ballTex.map,
    ballTex.bumpMap,
    ballTex.roughnessMap,
    ballGeo,
    ballMat,
    burstGeo,
    emberTex,
    burstMat,
    swishSmokeMat
  );

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let shotMode: 'idle' | 'swish' | 'brick' = 'idle';
  let shotTime = 0;
  let burstActive = false;
  let burstOpacity = 0;
  let smokeOpacity = 0;
  let netWave = 0;
  let rimRecoil = 0;

  const spawnBurst = (
    type: 'swish' | 'brick',
    originX: number,
    originY: number,
    originZ: number
  ) => {
    burstActive = true;
    burstOpacity = 1.0;
    smokeOpacity = type === 'swish' ? 0.55 : 0.22;
    swishSmokeSprite.position.set(originX, originY, originZ);
    swishSmokeSprite.scale.setScalar(1.2);
    swishSmokeMat.color.setHex(type === 'swish' ? 0xfbbf24 : 0xef426f);
    burstMat.color.setHex(type === 'swish' ? 0xfbbf24 : 0xff3b1f);
    const pos = burstGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < BURST_COUNT; i++) {
      pos.setXYZ(i, originX, originY, originZ);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 1.8 + Math.random() * 4.2;
      burstVelocities[i].vx = Math.cos(theta) * Math.sin(phi) * spd;
      burstVelocities[i].vy = Math.abs(Math.cos(phi)) * spd + (type === 'swish' ? 1.2 : 0.6);
      burstVelocities[i].vz = Math.sin(theta) * Math.sin(phi) * spd;
    }
    pos.needsUpdate = true;
  };

  const triggerShot = (type: 'swish' | 'brick') => {
    shotMode = type;
    shotTime = 0;
    burstActive = false;
    burstOpacity = 0;
    smokeOpacity = 0;
  };

  let isCancelled = false;
  let frameId = 0;
  const clock = new THREE.Clock();
  let elapsed = 0;

  const afterDraw = makeAfterDrawPacer(
    renderer,
    () => isCancelled,
    id => {
      frameId = id;
    }
  );

  const tick = () => {
    if (isCancelled) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (shotMode === 'idle') {
      _vec3A.set(IDLE_POS.x, IDLE_POS.y + Math.sin(elapsed * 2.4) * 0.08, IDLE_POS.z);
      ballMesh.position.lerp(_vec3A, 1 - Math.exp(-8 * dt));
      ballMesh.scale.setScalar(1);
      ballMesh.rotation.y += dt * 1.4;
      ballMesh.rotation.x += dt * 0.5;
    } else if (shotMode === 'swish') {
      shotTime += dt;
      const dur = 0.85;
      const p = Math.min(1, shotTime / dur);

      if (p < 0.62) {
        const a = p / 0.62;
        _vec3A.set(-1.85, -0.78, 2.25);
        _vec3B.set(0, 0.25, 0.48);
        ballMesh.position.lerpVectors(_vec3A, _vec3B, a);
        ballMesh.position.y += Math.sin(a * Math.PI) * 1.65;
        ballMesh.rotation.x -= dt * 11;
        ballMesh.rotation.z += dt * 3;
      } else {
        const d = (p - 0.62) / 0.38;
        ballMesh.position.set(0, 0.25 - d * 1.65, 0.48);
        ballMesh.rotation.y += dt * 8;
        if (!burstActive) {
          netWave = 1.0;
          spawnBurst('swish', 0, -0.15, 0.48);
        }
      }

      if (p >= 1) shotMode = 'idle';
    } else if (shotMode === 'brick') {
      shotTime += dt;
      const dur = 0.82;
      const p = Math.min(1, shotTime / dur);

      if (p < 0.52) {
        const a = p / 0.52;
        _vec3A.set(-1.85, -0.78, 2.25);
        _vec3B.set(0.62, 0.14, 1.02);
        ballMesh.position.lerpVectors(_vec3A, _vec3B, a);
        ballMesh.position.y += Math.sin(a * Math.PI) * 1.2;
        ballMesh.rotation.x -= dt * 10;
      } else {
        const b = (p - 0.52) / 0.48;
        if (!burstActive) {
          rimRecoil = 1.0;
          netWave = 0.35;
          spawnBurst('brick', 0.62, 0.12, 1.02);
        }
        ballMesh.position.set(
          0.62 + b * 2.35,
          0.14 + Math.sin(b * Math.PI) * 0.85 - b * 1.65,
          1.02 + b * 1.6
        );
        ballMesh.rotation.z -= dt * 18;
        ballMesh.rotation.y += dt * 12;
      }

      if (p >= 1) shotMode = 'idle';
    }

    if (netWave > 0.002) {
      netWave *= Math.exp(-3.6 * dt);
      const pos = netGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const rx = netRest[i * 3];
        const ry = netRest[i * 3 + 1];
        const rz = netRest[i * 3 + 2];
        const depthNorm = Math.min(1, Math.abs(ry) / 0.92);
        const ripple = Math.sin(elapsed * 22 + depthNorm * 4) * netWave * depthNorm * 0.22;
        const flare = 1 + netWave * Math.sin(depthNorm * Math.PI) * 0.38;
        pos.setXYZ(
          i,
          rx * flare + ripple * 0.4,
          ry - netWave * depthNorm * 0.22,
          0.94 + (rz - 0.94) * flare + ripple * 0.4
        );
      }
      pos.needsUpdate = true;
    }

    if (rimRecoil > 0.002) {
      rimRecoil *= Math.exp(-7 * dt);
      rimPivot.rotation.x = Math.sin(elapsed * 42) * rimRecoil * 0.16;
      rimPivot.rotation.z = Math.cos(elapsed * 34) * rimRecoil * 0.08;
    } else {
      rimPivot.rotation.x = 0;
      rimPivot.rotation.z = 0;
    }

    if (burstOpacity > 0.01) {
      burstOpacity = Math.max(0, burstOpacity - dt * 1.35);
      burstMat.opacity = burstOpacity;
      const pos = burstGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < BURST_COUNT; i++) {
        burstVelocities[i].vy -= 6.5 * dt;
        pos.setXYZ(
          i,
          pos.getX(i) + burstVelocities[i].vx * dt,
          pos.getY(i) + burstVelocities[i].vy * dt,
          pos.getZ(i) + burstVelocities[i].vz * dt
        );
      }
      pos.needsUpdate = true;
    }

    if (smokeOpacity > 0.01) {
      smokeOpacity = Math.max(0, smokeOpacity - dt * 0.9);
      swishSmokeMat.opacity = smokeOpacity;
      swishSmokeSprite.position.y += dt * 0.9;
      swishSmokeSprite.scale.addScalar(dt * 2.1);
    }

    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  };

  tick();

  const onResize = () => {
    if (!container) return;
    const w = container.clientWidth || 180;
    const h = container.clientHeight || 112;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  return {
    triggerShot,
    cleanup: () => {
      isCancelled = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach(d => d.dispose());
      renderer.dispose();
    },
  };
}
