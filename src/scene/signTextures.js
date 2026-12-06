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

export function createArrowTexture({ fg, label, sublabel, align = 'left', direction = 'right' }) {
  const drawRelief = (ctx, w, h, color) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Exact inset relief channel matching createArrowShape(2.05, 0.44, 0.32) silhouette
    ctx.lineWidth = 7;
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
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(222, h / 2, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '800 40px "Allo", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('←', 222, h / 2 + 2);
      ctx.restore();
    } else if (align === 'left') {
      ctx.save();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(w - 222, h / 2, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '800 34px "Allo", "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label.includes('AIoT') ? '</>' : '▶', w - 222, h / 2 + 2);
      ctx.restore();
    }

    ctx.textAlign = align;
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

    if (sublabel) {
      ctx.font = '800 52px "Allo", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(label, xPos, h * 0.42);
      ctx.font = '700 30px "Allo", "Space Grotesk", sans-serif';
      ctx.fillText(sublabel, xPos, h * 0.72);
    } else {
      ctx.font = '800 54px "Allo", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(label, xPos, h * 0.51);
    }
  };

  const map = makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    drawRelief(ctx, w, h, fg);
  });

  const bumpMap = makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 4;
    drawRelief(ctx, w, h, '#ffffff');
  });

  return { map, bumpMap };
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
    // Crisp brushed ivory-cream enamel plaque (matches municipal street signage family, zero pastel AI gradients)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, 128);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    roundRect(ctx, 24, 24, w - 48, h - 48, 54);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('CREDENTIALS', 64, 72);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('ITS 2024', w - 64, 72);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '800 88px "Space Grotesk", sans-serif';
    ctx.fillText('EXPERIENCE', w / 2, h * 0.48);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '800 76px "Space Grotesk", sans-serif';
    ctx.fillText('CURRICULUM VITAE', w / 2, h * 0.69);

    ctx.fillStyle = '#475569';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HIMATEKKOM ITS & MAGE12 SIDECOMP', w / 2, h * 0.86);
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
