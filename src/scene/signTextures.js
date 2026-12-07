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
  if (typeof document !== 'undefined' && document.fonts?.load) {
    Promise.all([
      document.fonts.load('400 184px "Lilita One"'),
      document.fonts.load('700 184px "Caveat"'),
      document.fonts.load('400 160px Anton'),
    ]).then(() => {
      ctx.clearRect(0, 0, width, height);
      drawFn(ctx, width, height);
      texture.needsUpdate = true;
    }).catch(() => {});
  }
  return texture;
}

// Draws organic slightly bounced/tilted typography so street signage feels hand-stamped & alive
function drawOrganicType(
  ctx,
  text,
  cx,
  cy,
  pxSize,
  color,
  { align = 'center', strokePad = 6, jitter = 1.0, letterGap = 1.02 } = {}
) {
  ctx.save();
  ctx.font = `400 ${pxSize}px Anton, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.min(strokePad, Math.max(1.5, pxSize * 0.014));

  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width * letterGap);
  const totalW = widths.reduce((a, b) => a + b, 0);

  let cursorX = align === 'left' ? cx : align === 'right' ? cx - totalW : cx - totalW / 2;

  chars.forEach((ch, idx) => {
    const w = widths[idx];
    const seed = Math.sin(idx * 12.7 + cx * 0.13);
    const angle = jitter * seed * 0.055;
    const dy = jitter * Math.cos(idx * 7.3) * (pxSize * 0.025);
    if (ch !== ' ') {
      ctx.save();
      ctx.translate(cursorX + w / 2, cy + dy);
      ctx.rotate(angle);
      ctx.strokeText(ch, 0, 0);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    cursorX += w;
  });
  ctx.restore();
}

// Crisp uniform type fallback for directional icons & small tags
function drawHeavyType(ctx, text, x, y, pxSize, color, { align = 'center', strokePad = 6 } = {}) {
  ctx.save();
  ctx.font = `400 ${pxSize}px Anton, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.min(strokePad, Math.max(1.5, pxSize * 0.014));
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Asymmetric aerosol spray burst + irregular splatter & uneven gravity drips
function drawSprayTag(ctx, x, y, scale, color, { angleDeg = -14, drips = 4 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  const puffs = [
    { ox: -14, oy: -4, rx: 52, ry: 22 },
    { ox: 18, oy: 7, rx: 38, ry: 28 },
    { ox: 4, oy: -12, rx: 24, ry: 18 },
  ];
  puffs.forEach(({ ox, oy, rx, ry }) => {
    const puff = ctx.createRadialGradient(ox, oy, 2, ox, oy, rx);
    puff.addColorStop(0, color);
    puff.addColorStop(0.42, color);
    puff.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = color;
  const dots = 22;
  for (let i = 0; i < dots; i++) {
    const a = i * 1.83 + angleDeg;
    const r = 16 + ((i * 13) % 44);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.65, 1.4 + (i % 4) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gravity drips hang vertically regardless of burst slant
  ctx.rotate((-angleDeg * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const offsets = [-31, -8, 13, 36, 52];
  for (let d = 0; d < Math.min(drips, offsets.length); d++) {
    const dx = offsets[d];
    const len = 26 + ((d * 29 + Math.abs(Math.round(x))) % 58);
    ctx.lineWidth = d % 2 === 0 ? 4.4 : 2.8;
    ctx.beginPath();
    ctx.moveTo(dx, 6);
    ctx.quadraticCurveTo(dx + (d % 2 === 0 ? 2 : -2.5), 6 + len * 0.55, dx + (d % 3 === 0 ? -1.5 : 1), 6 + len);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx + (d % 3 === 0 ? -1.5 : 1), 6 + len, ctx.lineWidth * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Hand-scrawled marker doodles, arrows, crowns & short throw-up words
function drawGraffitiDoodle(ctx, x, y, rotDeg, kind, color, { scale = 1, text = '' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'crown') {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-42, 22);
    ctx.lineTo(-48, -18);
    ctx.lineTo(-18, 4);
    ctx.lineTo(0, -30);
    ctx.lineTo(18, 4);
    ctx.lineTo(48, -18);
    ctx.lineTo(42, 22);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-46, 32);
    ctx.lineTo(46, 28);
    ctx.stroke();
  } else if (kind === 'arrow') {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-68, 12);
    ctx.bezierCurveTo(-24, -18, 22, 18, 62, -6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(38, -22);
    ctx.lineTo(66, -7);
    ctx.lineTo(44, 16);
    ctx.stroke();
  } else if (kind === 'slashes') {
    ctx.lineWidth = 7.5;
    [-22, 0, 22].forEach((dx, i) => {
      ctx.beginPath();
      ctx.moveTo(dx - 8, 22);
      ctx.lineTo(dx + 12, -22 - (i === 1 ? 6 : 0));
      ctx.stroke();
    });
  } else if (kind === 'asterisk') {
    ctx.lineWidth = 6.5;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + 0.15;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * 24, -Math.sin(a) * 24);
      ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
      ctx.stroke();
    }
  } else if (kind === 'word') {
    ctx.font = '400 56px "Lilita One", Anton, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
  }
  ctx.restore();
}

// Loose angled paint-marker tag swash
function drawMarkerUnderline(ctx, x1, x2, y, color, width = 10, slant = -10) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.bezierCurveTo(
    x1 + (x2 - x1) * 0.32,
    y - 12,
    x1 + (x2 - x1) * 0.68,
    y + slant + 14,
    x2,
    y + slant
  );
  ctx.stroke();
  ctx.restore();
}

// Die-cut vinyl slap sticker with soft drop shadow & raised bump silhouette
function drawVinylSticker(ctx, x, y, rotDeg, pass, drawStickerFace) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);

  if (pass === 'color') {
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
  }
  drawStickerFace(ctx, pass);
  ctx.restore();
}

function drawSmileySticker(ctx, x, y, rotDeg, r, bgColor, pass) {
  drawVinylSticker(ctx, x, y, rotDeg, pass, (c, p) => {
    c.beginPath();
    c.arc(0, 0, r + 9, 0, Math.PI * 2);
    c.fillStyle = p === 'color' ? '#ffffff' : p === 'bumpLip' ? '#fafafa' : p === 'bumpCarve' ? '#cccccc' : '#404040';
    c.fill();
    if (p !== 'color') return;
    c.shadowColor = 'transparent';
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = bgColor;
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#18181b';
    c.stroke();
    c.fillStyle = '#18181b';
    c.beginPath();
    c.arc(-r * 0.32, -r * 0.18, r * 0.11, 0, Math.PI * 2);
    c.arc(r * 0.32, -r * 0.18, r * 0.11, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(0, r * 0.06, r * 0.45, 0.25, Math.PI - 0.25);
    c.stroke();
  });
}

function drawTagLabelSticker(ctx, x, y, rotDeg, w, h, topHex, titleText, pass) {
  drawVinylSticker(ctx, x, y, rotDeg, pass, (c, p) => {
    c.beginPath();
    c.roundRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 16);
    c.fillStyle = p === 'color' ? '#ffffff' : p === 'bumpLip' ? '#fafafa' : p === 'bumpCarve' ? '#cccccc' : '#3a3a3a';
    c.fill();
    if (p !== 'color') return;
    c.shadowColor = 'transparent';
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, 10);
    c.fillStyle = '#fffdf7';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#18181b';
    c.stroke();
    c.fillStyle = topHex;
    c.beginPath();
    c.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h * 0.38, [8, 8, 0, 0]);
    c.fill();
    c.fillStyle = '#18181b';
    c.font = `900 ${Math.round(h * 0.32)}px "Lilita One", Anton, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(titleText, 0, h * 0.2);
  });
}

function drawStarSticker(ctx, x, y, rotDeg, r, col, pass) {
  drawVinylSticker(ctx, x, y, rotDeg, pass, (c, p) => {
    const drawPoly = (rad) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const dist = i % 2 === 0 ? rad : rad * 0.48;
        if (i === 0) c.moveTo(Math.cos(ang) * dist, Math.sin(ang) * dist);
        else c.lineTo(Math.cos(ang) * dist, Math.sin(ang) * dist);
      }
      c.closePath();
    };
    drawPoly(r + 9);
    c.fillStyle = p === 'color' ? '#ffffff' : p === 'bumpLip' ? '#fafafa' : p === 'bumpCarve' ? '#cccccc' : '#404040';
    c.fill();
    if (p !== 'color') return;
    c.shadowColor = 'transparent';
    drawPoly(r);
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 4.5;
    c.strokeStyle = '#18181b';
    c.stroke();
  });
}

function drawLightningSticker(ctx, x, y, rotDeg, scale, col, pass) {
  drawVinylSticker(ctx, x, y, rotDeg, pass, (c, p) => {
    c.scale(scale, scale);
    const traceBolt = (pad) => {
      c.beginPath();
      c.moveTo(8, -42 - pad);
      c.lineTo(-26 - pad, 4);
      c.lineTo(-2, 4);
      c.lineTo(-14 - pad, 44 + pad);
      c.lineTo(28 + pad, -6);
      c.lineTo(4, -6);
      c.closePath();
    };
    traceBolt(7);
    c.fillStyle = p === 'color' ? '#ffffff' : p === 'bumpLip' ? '#fafafa' : p === 'bumpCarve' ? '#cccccc' : '#404040';
    c.fill();
    if (p !== 'color') return;
    c.shadowColor = 'transparent';
    traceBolt(0);
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 4.5;
    c.strokeStyle = '#18181b';
    c.stroke();
  });
}

function drawHeartSticker(ctx, x, y, rotDeg, scale, col, pass) {
  drawVinylSticker(ctx, x, y, rotDeg, pass, (c, p) => {
    c.scale(scale, scale);
    c.beginPath();
    c.arc(0, 0, 44, 0, Math.PI * 2);
    c.fillStyle = p === 'color' ? '#ffffff' : p === 'bumpLip' ? '#fafafa' : p === 'bumpCarve' ? '#cccccc' : '#404040';
    c.fill();
    if (p !== 'color') return;
    c.shadowColor = 'transparent';
    c.beginPath();
    c.arc(0, 0, 36, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#18181b';
    c.stroke();
    c.fillStyle = '#fffdf8';
    c.beginPath();
    c.moveTo(0, 18);
    c.bezierCurveTo(-22, 2, -24, -18, -10, -21);
    c.bezierCurveTo(-2, -23, 0, -13, 0, -11);
    c.bezierCurveTo(0, -13, 2, -23, 10, -21);
    c.bezierCurveTo(24, -18, 22, 2, 0, 18);
    c.fill();
  });
}

// Paints brushed anodized aluminum grain + subtle street-worn weathering patina
function paintBrushedMetalBase(ctx, w, h, baseHex, shadeHex, isRough = false) {
  const grad = ctx.createLinearGradient(0, 0, w * 0.25, h);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.55, shadeHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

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

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.15, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(255,255,255,0.08)');
  vig.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function makeEngravedSignPBR(w, h, { bgHex, shadeHex, drawArtwork }) {
  const map = makeCanvas(w, h, (ctx) => {
    paintBrushedMetalBase(ctx, w, h, bgHex, shadeHex, false);
    drawArtwork(ctx, w, h, 'color');
  }, true);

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

export function createPoleStickerTexture(kind = 'heart') {
  return makeCanvas(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    if (kind === 'smiley') {
      drawSmileySticker(ctx, 128, 128, -10, 92, '#fde047', 'color');
    } else if (kind === 'star') {
      drawStarSticker(ctx, 128, 128, 12, 92, '#38bdf8', 'color');
    } else {
      drawVinylSticker(ctx, 128, 128, -8, 'color', (c) => {
        c.beginPath();
        c.arc(0, 0, 98, 0, Math.PI * 2);
        c.fillStyle = '#ffffff';
        c.fill();
        c.shadowColor = 'transparent';
        c.beginPath();
        c.arc(0, 0, 86, 0, Math.PI * 2);
        c.fillStyle = '#fb7185';
        c.fill();
        c.lineWidth = 6;
        c.strokeStyle = '#18181b';
        c.stroke();
        c.fillStyle = '#fffdf8';
        c.beginPath();
        c.moveTo(0, 38);
        c.bezierCurveTo(-48, 4, -52, -38, -22, -46);
        c.bezierCurveTo(-4, -50, 0, -28, 0, -24);
        c.bezierCurveTo(0, -28, 4, -50, 22, -46);
        c.bezierCurveTo(52, -38, 48, 4, 0, 38);
        c.fill();
      });
    }
  }, true);
}

export function createArrowTexture({ fg, label, align = 'left', direction = 'right' }) {
  const drawRelief = (ctx, w, h, color, pass = 'color') => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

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
      drawHeavyType(ctx, '←', 222, h / 2 + 2, 42, color, { align: 'center', strokePad: 3 });
      ctx.restore();
    } else if (align === 'left') {
      ctx.save();
      ctx.lineWidth = 8;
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

    drawOrganicType(ctx, label, xPos, h * 0.51, 58, color, { align, strokePad: 4, jitter: 0.9 });

    if (pass === 'color') {
      if (direction === 'left') {
        drawLightningSticker(ctx, 212, 46, -18, 0.72, '#f472b6', 'color');
        drawGraffitiDoodle(ctx, 905, 198, -10, 'word', '#38bdf8', { scale: 0.9, text: 'v2' });
      } else if (label === 'PROJECTS') {
        drawStarSticker(ctx, 118, 206, 22, 34, '#a3e635', 'color');
        drawSmileySticker(ctx, 174, 178, -14, 28, '#f472b6', 'color');
      } else if (label === 'SYSTEMS') {
        drawMarkerUnderline(ctx, 72, 428, h * 0.79, '#38bdf8', 7, -14);
        drawGraffitiDoodle(ctx, 88, 72, 12, 'asterisk', '#fde047', { scale: 0.78 });
      } else {
        drawTagLabelSticker(ctx, 640, 208, 9, 126, 62, '#ef4444', '01!', 'color');
      }
    }
  };

  const map = makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    drawRelief(ctx, w, h, fg, 'color');
  }, true);

  const bumpMap = makeCanvas(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 2;
    drawRelief(ctx, w, h, '#222222', 'bump');
  }, false);

  return { map, bumpMap };
}

// Capsule Sign: Cream Enamel Sticker-Bombed & Hand-Tagged ("ABOUT ME / ILAN HAWWARI PRASOJO")
export function createStreetSignTexture() {
  return makeEngravedSignPBR(2048, 720, {
    bgHex: '#ece5d8',
    shadeHex: '#dbd1c0',
    drawArtwork: (ctx, w, h, pass) => {
      const ink =
        pass === 'color'
          ? '#18181b'
          : pass === 'bumpLip'
            ? '#dcdcdc'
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

      const pad = 62;
      const iw = w - pad * 2;
      const ih = h - pad * 2;
      ctx.strokeStyle = ink;
      ctx.lineJoin = 'round';
      ctx.lineWidth = pass === 'bumpCarve' ? 14 : 16;
      ctx.beginPath();
      ctx.roundRect(pad, pad, iw, ih, ih / 2);
      ctx.stroke();

      // Asymmetric oversized spray burst + tilted ink scribbles (varied sizes)
      if (pass === 'color') {
        drawSprayTag(ctx, 1880, 145, 1.35, 'rgba(56, 189, 248, 0.62)', { angleDeg: -22, drips: 3 });
        drawSprayTag(ctx, 395, 575, 0.95, 'rgba(244, 114, 182, 0.52)', { angleDeg: 18, drips: 2 });
        drawMarkerUnderline(ctx, 560, 1460, h * 0.84, '#2563eb', 12, -16);
        drawGraffitiDoodle(ctx, 1635, 620, -8, 'slashes', '#18181b', { scale: 0.55 });
      }

      drawOrganicType(ctx, 'ABOUT ME', w / 2, h * 0.385, 170, ink, { strokePad: 11, jitter: 1.15 });

      // Keep small enamel stickers below the name so the lettering stays clear.
      drawTagLabelSticker(ctx, 228, 545, -21, 220, 104, '#ef4444', 'ITS · ENG', pass);
      drawStarSticker(ctx, 355, 608, 28, 24, '#facc15', pass);
      drawLightningSticker(ctx, 152, 412, -26, 0.58, '#38bdf8', pass);
      drawSmileySticker(ctx, 1830, 500, -11, 56, '#fde047', pass);
      drawHeartSticker(ctx, 1740, 560, 19, 0.5, '#fb7185', pass);

      ctx.save();
      ctx.font = '700 220px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.translate(w * 0.505, h * 0.565);
      ctx.rotate(-0.028);
      const nameWidth = ctx.measureText('Ilan Hawwari Prasojo').width;
      if (nameWidth > w * 0.78) ctx.scale((w * 0.78) / nameWidth, 1);
      if (pass === 'color') {
        ctx.strokeStyle = 'rgba(236, 229, 216, 0.92)';
        ctx.lineWidth = 14;
        ctx.strokeText('Ilan Hawwari Prasojo', 0, 0);
      }
      ctx.strokeStyle = accent;
      ctx.lineWidth = pass === 'bumpCarve' ? 5 : 7;
      ctx.strokeText('Ilan Hawwari Prasojo', 0, 0);
      ctx.fillStyle = accent;
      ctx.fillText('Ilan Hawwari Prasojo', 0, 0);
      ctx.restore();
    },
  });
}

// Arched Shield: Brass/Ochre Street-Bombed Plaque ("PROJECTS / SYSTEMS & CODE")
export function createRouteBoardTexture() {
  return makeEngravedSignPBR(1408, 960, {
    bgHex: '#ead078',
    shadeHex: '#d5b148',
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

      const px = 76;
      const pyBottom = h - 76;
      const springY = h * 0.56;
      const rx = w / 2 - px;
      const ry = springY - 76;
      ctx.strokeStyle = ink;
      ctx.lineJoin = 'round';
      ctx.lineWidth = pass === 'bumpCarve' ? 14 : 16;
      ctx.beginPath();
      ctx.moveTo(px + 54, pyBottom);
      ctx.lineTo(w - px - 54, pyBottom);
      ctx.quadraticCurveTo(w - px, pyBottom, w - px, pyBottom - 54);
      ctx.lineTo(w - px, springY);
      ctx.ellipse(w / 2, springY, rx, ry, 0, 0, Math.PI, true);
      ctx.lineTo(px, pyBottom - 54);
      ctx.quadraticCurveTo(px, pyBottom, px + 54, pyBottom);
      ctx.closePath();
      ctx.stroke();

      if (pass === 'color') {
        drawSprayTag(ctx, 1085, 240, 2.55, 'rgba(225, 29, 72, 0.72)', { angleDeg: 18, drips: 5 });
        drawMarkerUnderline(ctx, 310, 790, h * 0.58, '#ef4444', 9, -16);
        drawGraffitiDoodle(ctx, 255, 340, -14, 'word', '#1d4ed8', { scale: 1.45, text: 'RAW' });
        drawGraffitiDoodle(ctx, 1140, 625, 11, 'arrow', '#b91c1c', { scale: 0.75 });
      }

      drawOrganicType(ctx, 'PROJECTS', w / 2, h * 0.48, 176, ink, { strokePad: 11, jitter: 1.25 });
      drawOrganicType(ctx, 'SYSTEMS & CODE', w / 2, h * 0.71, 128, sub, { strokePad: 7, jitter: 0.85 });

      // Oversized upper-right tag cluster vs tiny corner smiley on bottom-left
      drawTagLabelSticker(ctx, 1160, 355, 19, 186, 88, '#38bdf8', 'AIoT!', pass);
      drawStarSticker(ctx, 1250, 422, -25, 23, '#fde047', pass);
      drawSmileySticker(ctx, 185, 815, 12, 34, '#f97316', pass);
    },
  });
}

// Diamond Lozenge Crest: Gunmetal Navy Street-Tagged & Neon Stickered ("DESIGN & MOTION")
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

      const cx = w / 2;
      const cy = h / 2;
      const rx = w * 0.415;
      const ry = h * 0.415;
      ctx.strokeStyle = accent;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx * 0.72, cy - ry * 0.56);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx + rx * 0.72, cy + ry * 0.56);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx * 0.72, cy + ry * 0.56);
      ctx.lineTo(cx - rx, cy);
      ctx.lineTo(cx - rx * 0.72, cy - ry * 0.56);
      ctx.closePath();
      ctx.stroke();

      if (pass === 'color') {
        drawSprayTag(ctx, 175, 295, 2.25, 'rgba(236, 72, 153, 0.76)', { angleDeg: -26, drips: 4 });
        drawGraffitiDoodle(ctx, 770, 185, 16, 'crown', '#38bdf8', { scale: 1.25 });
      }

      drawOrganicType(ctx, 'DESIGN &', cx, h * 0.39, 108, primary, { strokePad: 8, jitter: 1.2 });
      drawOrganicType(ctx, 'MOTION', cx, h * 0.63, 112, accent, { strokePad: 8, jitter: 1.3 });

      drawLightningSticker(ctx, 138, 368, -24, 0.54, '#fde047', pass);
      drawTagLabelSticker(ctx, 785, 468, -11, 212, 98, '#a3e635', 'LAB', pass);
      drawHeartSticker(ctx, 705, 512, 22, 0.62, '#fb7185', pass);
      drawStarSticker(ctx, 882, 430, -14, 20, '#fde047', pass);
    },
  });
}

// Asymmetric Folder-Tab Plaque: Stickered & Graffiti-Bombed ("EXPERIENCE & CV")
export function createCvBadgeTexture() {
  return makeEngravedSignPBR(1024, 680, {
    bgHex: '#eae3d6',
    shadeHex: '#d5cbb9',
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

      const px = 46;
      const r = 36;
      const lowTop = h * 0.24;
      const highTop = 44;
      const stepRight = w * 0.54;
      const stepLeft = w * 0.44;

      if (pass === 'color') {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(0, lowTop - 2);
        ctx.lineTo(w, lowTop - 2);
        ctx.lineTo(w, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = ink;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(px + r, h - 46);
      ctx.lineTo(w - px - r, h - 46);
      ctx.quadraticCurveTo(w - px, h - 46, w - px, h - 46 - r);
      ctx.lineTo(w - px, lowTop + 34);
      ctx.lineTo(stepRight, lowTop + 34);
      ctx.lineTo(stepLeft, highTop);
      ctx.lineTo(px + r, highTop);
      ctx.quadraticCurveTo(px, highTop, px, highTop + r);
      ctx.lineTo(px, h - 46 - r);
      ctx.quadraticCurveTo(px, h - 46, px + r, h - 46);
      ctx.closePath();
      ctx.stroke();

      if (pass === 'color') {
        drawSprayTag(ctx, 865, 275, 2.35, 'rgba(139, 92, 246, 0.72)', { angleDeg: -16, drips: 5 });
        drawGraffitiDoodle(ctx, 305, 98, 12, 'asterisk', '#fde047', { scale: 0.56 });
        drawGraffitiDoodle(ctx, 148, 560, -18, 'slashes', '#ea580c', { scale: 0.85 });
      }

      drawHeavyType(ctx, 'PROFILE', 84, 102, 42, pass === 'color' ? '#fde047' : ink, {
        align: 'left',
        strokePad: 3,
      });
      drawOrganicType(ctx, 'EXPERIENCE', w / 2, h * 0.51, 116, ink, { strokePad: 9, jitter: 1.2 });
      drawOrganicType(ctx, '& CV', w / 2, h * 0.74, 108, accent, { strokePad: 8, jitter: 1.1 });

      drawSmileySticker(ctx, 818, 520, 9, 64, '#f97316', pass);
      drawTagLabelSticker(ctx, 725, 562, -17, 168, 80, '#34d399', 'OPEN!', pass);
      drawStarSticker(ctx, 895, 466, 31, 22, '#ec4899', pass);
      drawLightningSticker(ctx, 142, 285, 15, 0.95, '#38bdf8', pass);
    },
  });
}
