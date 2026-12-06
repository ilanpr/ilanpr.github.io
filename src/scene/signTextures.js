import * as THREE from 'three';

function makeCanvas(width, height, drawFn, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

// Draws ultra-heavy weighty typography with micro-chamfered dark stroke widening
function drawHeavyType(ctx, text, x, y, pxSize, color, { align = 'center', strokePad = 6 } = {}) {
  ctx.save();
  ctx.font = `900 ${pxSize}px "Plus Jakarta Sans", "Arial Black", "Impact", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = strokePad;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Paints realistic brushed anodized aluminum micro-grain + subtle vignette patina
function paintBrushedMetalBase(ctx, w, h, baseHex, shadeHex, isRough = false) {
  const grad = ctx.createLinearGradient(0, 0, w * 0.25, h);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.55, shadeHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed-metal striations
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 420; i++) {
    const y = (i / 420) * h;
    ctx.strokeStyle =
      i % 2 === 0
        ? isRough
          ? 'rgba(255,255,255,0.06)'
          : 'rgba(255,255,255,0.045)'
        : isRough
          ? 'rgba(0,0,0,0.05)'
          : 'rgba(0,0,0,0.035)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Soft studio perimeter shading
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.15, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(255,255,255,0.08)');
  vig.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

// Creates true 3D PBR triad { map, bumpMap, roughnessMap } with deep engraved/carved channels
function makeEngravedSignPBR(w, h, { bgHex, shadeHex, drawArtwork }) {
  const map = makeCanvas(w, h, (ctx) => {
    paintBrushedMetalBase(ctx, w, h, bgHex, shadeHex, false);
    drawArtwork(ctx, w, h, 'color');
  }, true);

  // Crisp engraved heightmap: recessed dark glyph interior + tight chamfer lip
  const bumpMap = makeCanvas(w, h, (ctx) => {
    paintBrushedMetalBase(ctx, w, h, '#9e9e9e', '#8c8c8c', false);
    ctx.save();
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 0;
    drawArtwork(ctx, w, h, 'bumpLip');
    ctx.restore();
    drawArtwork(ctx, w, h, 'bumpCarve');
  }, false);

  const roughnessMap = makeCanvas(w, h, (ctx) => {
    paintBrushedMetalBase(ctx, w, h, '#525252', '#646464', true);
    drawArtwork(ctx, w, h, 'rough');
  }, false);

  return { map, bumpMap, roughnessMap };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function createArrowTexture({ fg, label, align = 'left', direction = 'right' }) {
  const drawRelief = (ctx, w, h, color) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = 8;
    ctx.beginPath();
    if (direction === 'left') {
      ctx.moveTo(52, h / 2);
      ctx.lineTo(172, 30);
      ctx.lineTo(w - 26, 30);
      ctx.lineTo(w - 26, h - 30);
      ctx.lineTo(172, h - 30);
    } else {
      ctx.moveTo(26, 30);
      ctx.lineTo(w - 172, 30);
      ctx.lineTo(w - 52, h / 2);
      ctx.lineTo(w - 172, h - 30);
      ctx.lineTo(26, h - 30);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.textBaseline = 'middle';

    if (direction === 'left') {
      ctx.save();
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(222, h / 2, 38, 0, Math.PI * 2);
      ctx.stroke();
      drawHeavyType(ctx, '←', 222, h / 2 + 2, 42, color, { align: 'center', strokePad: 3 });
      ctx.restore();
    } else if (align === 'left') {
      ctx.save();
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(w - 222, h / 2, 38, 0, Math.PI * 2);
      ctx.stroke();
      drawHeavyType(ctx, '→', w - 222, h / 2 + 2, 42, color, { align: 'center', strokePad: 3 });
      ctx.restore();
    }

    const xPos =
      direction === 'left'
        ? align === 'center'
          ? 610
          : align === 'right'
            ? w - 72
            : 292
        : align === 'left'
          ? 72
          : align === 'right'
            ? w - 292
            : w / 2;

    drawHeavyType(ctx, label, xPos, h * 0.51, 60, color, { align, strokePad: 4 });
  };

  const map = makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    drawRelief(ctx, w, h, fg);
  }, true);

  const bumpMap = makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 4;
    drawRelief(ctx, w, h, '#222222');
  }, false);

  return { map, bumpMap };
}

// Capsule Sign: Brushed Cream Porcelain Enamel with deep-stamped 3D lettering ("ABOUT ME")
export function createStreetSignTexture() {
  return makeEngravedSignPBR(2048, 720, {
    bgHex: '#e5ddd0',
    shadeHex: '#d3c8b7',
    drawArtwork: (ctx, w, h, pass) => {
      const ink =
        pass === 'color'
          ? '#18181b'
          : pass === 'bumpLip'
            ? '#d4d4d4'
            : pass === 'bumpCarve'
              ? '#181818'
              : '#9e9e9e';
      const accent =
        pass === 'color'
          ? '#c2410c'
          : pass === 'bumpLip'
            ? '#cccccc'
            : pass === 'bumpCarve'
              ? '#242424'
              : '#a8a8a8';

      ctx.strokeStyle = ink;
      ctx.lineWidth = pass === 'bumpCarve' ? 28 : 30;
      roundRect(ctx, 44, 44, w - 88, h - 88, 300);
      ctx.stroke();

      drawHeavyType(ctx, 'ABOUT ME', w / 2, h * 0.42, 174, ink, { strokePad: 11 });
      drawHeavyType(ctx, 'ILAN PRASOJO', w / 2, h * 0.70, 74, accent, { strokePad: 5 });
    },
  });
}

// Arched Cathedral Shield: Aged Brass/Ochre Anodized Plate with deep stamped 3D ("PROJECTS")
export function createRouteBoardTexture() {
  return makeEngravedSignPBR(1408, 960, {
    bgHex: '#e8c45e',
    shadeHex: '#cf9e32',
    drawArtwork: (ctx, w, h, pass) => {
      const ink =
        pass === 'color'
          ? '#18140e'
          : pass === 'bumpLip'
            ? '#dddddd'
            : pass === 'bumpCarve'
              ? '#141414'
              : '#9a9a9a';
      const sub =
        pass === 'color'
          ? '#7c2d12'
          : pass === 'bumpLip'
            ? '#cccccc'
            : pass === 'bumpCarve'
              ? '#262626'
              : '#a2a2a2';

      ctx.strokeStyle = ink;
      ctx.lineWidth = pass === 'bumpCarve' ? 28 : 32;
      ctx.beginPath();
      ctx.moveTo(68, h - 62);
      ctx.lineTo(w - 68, h - 62);
      ctx.lineTo(w - 68, h * 0.44);
      ctx.ellipse(w / 2, h * 0.44, w / 2 - 68, h * 0.37, 0, 0, Math.PI, true);
      ctx.closePath();
      ctx.stroke();

      drawHeavyType(ctx, 'PROJECTS', w / 2, h * 0.46, 184, ink, { strokePad: 12 });
      drawHeavyType(ctx, 'SYSTEMS & CODE', w / 2, h * 0.69, 66, sub, { strokePad: 5 });
    },
  });
}

// Diamond Lozenge Crest: Gunmetal Navy Enamel with machined recessed silver lettering ("DESIGN & MOTION")
export function createOvalCrestTexture() {
  return makeEngravedSignPBR(1024, 640, {
    bgHex: '#181e2c',
    shadeHex: '#10141f',
    drawArtwork: (ctx, w, h, pass) => {
      const primary =
        pass === 'color'
          ? '#f8fafc'
          : pass === 'bumpLip'
            ? '#ffffff'
            : pass === 'bumpCarve'
              ? '#161616'
              : '#b5b5b5';
      const accent =
        pass === 'color'
          ? '#7dd3fc'
          : pass === 'bumpLip'
            ? '#eaeaea'
            : pass === 'bumpCarve'
              ? '#1e1e1e'
              : '#9e9e9e';

      ctx.strokeStyle = pass === 'color' ? 'rgba(186,230,253,0.34)' : accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 420, 248, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 460, 280, 0, 0, Math.PI * 2);
      ctx.stroke();

      drawHeavyType(ctx, 'DESIGN &', w / 2, h * 0.40, 114, primary, { strokePad: 8 });
      drawHeavyType(ctx, 'MOTION', w / 2, h * 0.64, 118, accent, { strokePad: 8 });
    },
  });
}

// Asymmetric Folder-Tab Plaque: Heavy Ceramic Stone Enamel with deep stamped 3D ("EXPERIENCE & CV")
export function createCvBadgeTexture() {
  return makeEngravedSignPBR(1024, 680, {
    bgHex: '#e4ddd1',
    shadeHex: '#cfc4b4',
    drawArtwork: (ctx, w, h, pass) => {
      const ink =
        pass === 'color'
          ? '#18181b'
          : pass === 'bumpLip'
            ? '#dadada'
            : pass === 'bumpCarve'
              ? '#141414'
              : '#9c9c9c';
      const accent =
        pass === 'color'
          ? '#c2410c'
          : pass === 'bumpLip'
            ? '#d0d0d0'
            : pass === 'bumpCarve'
              ? '#202020'
              : '#a5a5a5';

      if (pass === 'color') {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, w, 134);
      }

      ctx.strokeStyle = ink;
      ctx.lineWidth = 22;
      roundRect(ctx, 28, 28, w - 56, h - 56, 46);
      ctx.stroke();

      drawHeavyType(ctx, 'PROFILE', 74, 78, 44, pass === 'color' ? '#fde047' : ink, {
        align: 'left',
        strokePad: 3,
      });
      drawHeavyType(ctx, 'EXPERIENCE', w / 2, h * 0.50, 124, ink, { strokePad: 9 });
      drawHeavyType(ctx, '& CV', w / 2, h * 0.74, 114, accent, { strokePad: 8 });
    },
  });
}
