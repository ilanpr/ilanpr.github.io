import * as THREE from 'three';

function makeCanvas(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function createArrowTexture({ bg, fg, label, sublabel, align = 'left' }) {
  return makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle specular sheen band
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.28)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    const xPos = align === 'left' ? 76 : align === 'right' ? w - 76 : w / 2;

    // 2D vector emblem badge on the arrow
    if (align === 'left') {
      ctx.save();
      ctx.strokeStyle = fg;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w - 130, h / 2, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.font = '800 38px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label.includes('AIoT') ? '</>' : '▶', w - 130, h / 2 + 2);
      ctx.restore();
    }

    if (sublabel) {
      ctx.font = '800 54px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillText(label, xPos, h * 0.42);
      ctx.font = '700 32px "Space Grotesk", sans-serif';
      ctx.globalAlpha = 0.85;
      ctx.fillText(sublabel, xPos, h * 0.72);
      ctx.globalAlpha = 1;
    } else {
      ctx.font = '800 58px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillText(label, xPos, h * 0.52);
    }
  });
}

export function createStreetSignTexture() {
  return makeCanvas(2048, 682, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Crisp outer border
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 26;
    roundRect(ctx, 32, 32, w - 64, h - 64, 42);
    ctx.stroke();

    // Top rule bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(92, 144, w - 184, 12);

    // Corner location tags
    ctx.font = '800 48px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.fillText('SURABAYA · ITS', 96, 106);
    ctx.textAlign = 'right';
    ctx.fillText('MALANG, ID', w - 96, 106);

    // Main Name — high contrast & bold
    ctx.fillStyle = '#090d16';
    ctx.textAlign = 'center';
    ctx.font = '800 124px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ILAN HAWWARI', w / 2, 316);
    ctx.font = '800 112px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#1d4ed8';
    ctx.fillText('PRASOJO', w / 2, 444);

    // Bottom credential bar
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 46px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('COMPUTER ENGINEERING · VISUAL & MOTION', w / 2, 566);
  });
}

export function createRouteBoardTexture() {
  return makeCanvas(1408, 768, (ctx, w, h) => {
    // Warm butter-yellow transit board
    ctx.fillStyle = '#f8ec9c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1a202c';
    ctx.lineWidth = 22;
    roundRect(ctx, 28, 28, w - 56, h - 56, 56);
    ctx.stroke();

    // Schematic transit route lines
    ctx.strokeStyle = '#1a202c';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(220, 440);
    ctx.lineTo(1040, 440);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(640, 440);
    ctx.lineTo(640, 210);
    ctx.stroke();

    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(640, 320);
    ctx.lineTo(860, 240);
    ctx.lineTo(1060, 240);
    ctx.stroke();

    // Arrowheads
    ctx.fillStyle = '#1a202c';
    ctx.beginPath();
    ctx.moveTo(180, 440);
    ctx.lineTo(245, 402);
    ctx.lineTo(245, 478);
    ctx.closePath();
    ctx.fill();

    // Route Badge (E)
    ctx.beginPath();
    ctx.arc(1210, 245, 68, 0, Math.PI * 2);
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.font = '800 66px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', 1210, 248);

    // Station labels
    ctx.textAlign = 'left';
    ctx.font = '800 54px "Space Grotesk", sans-serif';
    ctx.fillText('AEROSENSE', 150, 170);
    ctx.font = '700 36px "JetBrains Mono", monospace';
    ctx.fillText('AIoT · ESG', 150, 224);

    ctx.font = '800 48px "Space Grotesk", sans-serif';
    ctx.fillText('SPOTS APP', 740, 175);

    ctx.font = '800 44px "Space Grotesk", sans-serif';
    ctx.fillText('C++ / PYTHON', 155, 560);

    ctx.textAlign = 'right';
    ctx.fillText('CAR DETECTION', 1240, 560);
  });
}

export function createOvalCrestTexture() {
  return makeCanvas(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#18213a';
    ctx.fillRect(0, 0, w, h);

    // Fine globe grid lines
    ctx.strokeStyle = 'rgba(186, 220, 255, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 430, 260, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 230, 260, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(90, h / 2);
    ctx.lineTo(w - 90, h / 2);
    ctx.stroke();

    // White outer ring
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 465, 285, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Bold title
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 96px "Space Grotesk", sans-serif';
    ctx.fillText('DESIGN &', w / 2, h * 0.40);
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('MOTION', w / 2, h * 0.62);
  });
}

export function createCvBadgeTexture() {
  return makeCanvas(1024, 640, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c4b5fd');
    grad.addColorStop(1, '#93c5fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 18;
    roundRect(ctx, 28, 28, w - 56, h - 56, 72);
    ctx.stroke();

    // 2D vector 4-point sparkle accents
    const drawSparkle = (cx, cy, r) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx, cy, cx + r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + r);
      ctx.quadraticCurveTo(cx, cy, cx - r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy - r);
      ctx.fill();
    };
    drawSparkle(128, 130, 32);
    drawSparkle(w - 128, h - 130, 26);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 84px "Space Grotesk", sans-serif';
    ctx.fillText('EXPERIENCE', w / 2, h * 0.38);
    ctx.fillStyle = '#312e81';
    ctx.font = '800 86px "Space Grotesk", sans-serif';
    ctx.fillText('& FULL CV', w / 2, h * 0.60);

    ctx.fillStyle = '#1e293b';
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText('HIMATEKKOM · MAGE12 · ITS', w / 2, h * 0.80);
  });
}

export function createSignalLensTexture({ bg, label, iconType }) {
  return makeCanvas(512, 512, (ctx, w, h) => {
    const rad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
    rad.addColorStop(0, '#ffffff');
    rad.addColorStop(0.22, bg);
    rad.addColorStop(1, bg);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Subtle concentric Fresnel rings
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    for (let r = 80; r < 240; r += 36) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (iconType === 'email') {
      roundRect(ctx, 136, 176, 240, 160, 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(146, 188);
      ctx.lineTo(256, 272);
      ctx.lineTo(366, 188);
      ctx.stroke();
    } else {
      // Link / arrow icon
      ctx.beginPath();
      ctx.arc(256, 256, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(216, 296);
      ctx.lineTo(296, 216);
      ctx.moveTo(232, 216);
      ctx.lineTo(296, 216);
      ctx.lineTo(296, 280);
      ctx.stroke();
    }

    ctx.font = '800 44px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, w / 2, 412);
  });
}
