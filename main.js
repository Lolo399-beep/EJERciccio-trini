const imageInput = document.getElementById('imageInput');
const uploadArea = document.getElementById('uploadArea');
const selectBtn = document.getElementById('selectBtn');
const previewSection = document.getElementById('previewSection');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const promptInput = document.getElementById('promptInput');
const durationInput = document.getElementById('duration');
const previewAnimBtn = document.getElementById('previewAnimBtn');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const detectedEffects = document.getElementById('detectedEffects');
const statusText = document.getElementById('status');

let currentImage = null;
let recordedChunks = [];
let mediaRecorder = null;
let previewAnimId = null;
let particles = [];

// Eventos de subida
selectBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  imageInput.click();
});
uploadArea.addEventListener('click', () => imageInput.click());

uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  if (e.dataTransfer.files[0]) handleImage(e.dataTransfer.files[0]);
});

imageInput.addEventListener('change', (e) => {
  if (e.target.files[0]) handleImage(e.target.files[0]);
});

// Chips de sugerencias rápidas
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    promptInput.value = chip.dataset.prompt;
    startPreviewLoop();
  });
});

promptInput.addEventListener('input', () => {
  if (currentImage) {
    const config = parsePrompt(promptInput.value);
    updateDetectedLabel(config);
  }
});

function handleImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      currentImage = img;
      previewSection.style.display = 'block';
      resizeCanvas(700);
      drawStaticPreview();
      downloadBtn.disabled = true;
      statusText.textContent = '';
      updateDetectedLabel(parsePrompt(promptInput.value));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function resizeCanvas(maxWidth) {
  if (!currentImage) return;
  const scale = Math.min(1, maxWidth / currentImage.width);
  canvas.width = Math.round(currentImage.width * scale);
  canvas.height = Math.round(currentImage.height * scale);
}

function drawStaticPreview() {
  if (!currentImage) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(currentImage, 0, 0, canvas.width, canvas.height);
}

// ==========================================
// INTÉRPRETE DE PROMPTS (NLP Básico Local)
// ==========================================
function parsePrompt(text) {
  const p = text.toLowerCase();
  
  const config = {
    camera: 'breathe', // defecto
    intensity: p.includes('intenso') || p.includes('fuerte') || p.includes('rapido') || p.includes('rápido') ? 1.8 : 1.0,
    particleType: 'none',
    wave: false,
    glitch: false,
    filter: 'none',
    tags: []
  };

  // 1. Movimiento de cámara
  if (p.includes('zoom out') || p.includes('alejar')) {
    config.camera = 'zoomOut';
    config.tags.push('Zoom Out');
  } else if (p.includes('zoom') || p.includes('acercar') || p.includes('cinematografico') || p.includes('cinematográfico')) {
    config.camera = 'zoomIn';
    config.tags.push('Zoom In');
  } else if (p.includes('terremoto') || p.includes('temblor') || p.includes('shake') || p.includes('golpe') || p.includes('accion') || p.includes('acción')) {
    config.camera = 'shake';
    config.tags.push('Temblor de cámara');
  } else if (p.includes('pan') || p.includes('costado') || p.includes('horizontal') || p.includes('recorrer')) {
    config.camera = 'pan';
    config.tags.push('Paneo');
  } else if (p.includes('rotar') || p.includes('girar') || p.includes('mareo')) {
    config.camera = 'rotate';
    config.tags.push('Rotación');
  } else {
    config.tags.push('Respiración suave');
  }

  // 2. Partículas y clima
  if (p.includes('lluvia') || p.includes('tormenta') || p.includes('agua')) {
    config.particleType = 'rain';
    config.tags.push('Lluvia');
  } else if (p.includes('nieve') || p.includes('invierno') || p.includes('frio') || p.includes('frío')) {
    config.particleType = 'snow';
    config.tags.push('Nieve');
  } else if (p.includes('fuego') || p.includes('chispas') || p.includes('explosion') || p.includes('explosión') || p.includes('brasas')) {
    config.particleType = 'fire';
    config.tags.push('Chispas/Fuego');
  } else if (p.includes('magia') || p.includes('magico') || p.includes('mágico') || p.includes('brillo') || p.includes('estrellas') || p.includes('polvo')) {
    config.particleType = 'magic';
    config.tags.push('Partículas mágicas');
  }

  // 3. Deformaciones y efectos especiales
  if (p.includes('onda') || p.includes('viento') || p.includes('flotar') || p.includes('mar') || p.includes('calor')) {
    config.wave = true;
    config.tags.push('Ondulación');
  }
  if (p.includes('glitch') || p.includes('falla') || p.includes('cyberpunk') || p.includes('error')) {
    config.glitch = true;
    config.tags.push('Glitch');
  }

  // 4. Atmósfera / Color
  if (p.includes('oscuro') || p.includes('terror') || p.includes('sombrio') || p.includes('sombrío')) {
    config.filter = 'contrast(125%) brightness(75%)';
    config.tags.push('Tono oscuro');
  } else if (p.includes('vintage') || p.includes('retro') || p.includes('antiguo') || p.includes('recuerdo')) {
    config.filter = 'sepia(55%) contrast(105%)';
    config.tags.push('Filtro Vintage');
  } else if (p.includes('neon') || p.includes('neón') || p.includes('vibrante')) {
    config.filter = 'saturate(170%) contrast(115%)';
    config.tags.push('Color Neón');
  } else if (p.includes('triste') || p.includes('melancolico') || p.includes('frio')) {
    config.filter = 'saturate(60%) brightness(90%)';
    config.tags.push('Tono frío');
  }

  return config;
}

function updateDetectedLabel(config) {
  detectedEffects.textContent = `Efectos interpretados: ${config.tags.join(' • ')}`;
}

// ==========================================
// SISTEMA DE PARTÍCULAS
// ==========================================
function initParticles(type, width, height) {
  particles = [];
  if (type === 'none') return;

  const count = type === 'rain' ? 120 : 60;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: type === 'rain' ? Math.random() * 15 + 10 : Math.random() * 4 + 1.5,
      speedX: type === 'rain' ? -2 : (Math.random() - 0.5) * 1.5,
      speedY: type === 'rain' ? Math.random() * 12 + 10 : (type === 'fire' ? -(Math.random() * 3 + 1) : Math.random() * 1.5 + 0.5),
      alpha: Math.random() * 0.7 + 0.3
    });
  }
}

function updateAndDrawParticles(type, width, height) {
  if (type === 'none') return;

  ctx.save();
  for (let p of particles) {
    p.x += p.speedX;
    p.y += p.speedY;

    // Reciclar partículas fuera de pantalla
    if (p.y > height) { p.y = -10; p.x = Math.random() * width; }
    if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
    if (p.x > width) p.x = 0;
    if (p.x < 0) p.x = width;

    ctx.globalAlpha = p.alpha;

    if (type === 'rain') {
      ctx.strokeStyle = '#a4c8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 3, p.y + p.size);
      ctx.stroke();
    } else if (type === 'snow') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'fire') {
      ctx.fillStyle = Math.random() > 0.5 ? '#ff6b00' : '#ffd000';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'magic') {
      ctx.fillStyle = '#70f3ff';
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#70f3ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}

// ==========================================
// RENDERIZADO DE CADA FRAME
// ==========================================
function drawFrame(progress, config) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.filter = config.filter;

  let scale = 1.05; // ligero margen para evitar bordes negros al mover
  let offsetX = 0;
  let offsetY = 0;
  let rotation = 0;

  const mult = config.intensity;

  switch (config.camera) {
    case 'zoomIn':
      scale = 1 + progress * 0.25 * mult;
      break;
    case 'zoomOut':
      scale = (1 + 0.25 * mult) - progress * 0.25 * mult;
      break;
    case 'pan':
      scale = 1.18;
      offsetX = Math.sin(progress * Math.PI * 2) * (w * 0.06 * mult);
      break;
    case 'shake':
      scale = 1.12;
      offsetX = (Math.random() - 0.5) * 18 * mult;
      offsetY = (Math.random() - 0.5) * 18 * mult;
      break;
    case 'rotate':
      scale = 1.15;
      rotation = Math.sin(progress * Math.PI * 2) * 0.04 * mult;
      break;
    case 'breathe':
    default:
      scale = 1.03 + Math.sin(progress * Math.PI * 2) * 0.03 * mult;
      break;
  }

  ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
  ctx.rotate(rotation);

  const drawW = w * scale;
  const drawH = h * scale;

  // Dibujo base o con deformación de ondas
  if (config.wave) {
    const slices = 40;
    const sliceH = drawH / slices;
    const imgSliceH = currentImage.height / slices;

    for (let i = 0; i < slices; i++) {
      const waveOffset = Math.sin(progress * Math.PI * 6 + i * 0.3) * (6 * mult);
      ctx.drawImage(
        currentImage,
        0, i * imgSliceH, currentImage.width, imgSliceH,
        -drawW / 2 + waveOffset, -drawH / 2 + i * sliceH, drawW, sliceH + 1
      );
    }
  } else {
    ctx.drawImage(currentImage, -drawW / 2, -drawH / 2, drawW, drawH);
  }

  ctx.restore();

  // Efecto Glitch (cortes horizontales aleatorios)
  if (config.glitch && Math.random() < 0.25 * mult) {
    const sliceY = Math.random() * h;
    const sliceHeight = Math.random() * 25 + 5;
    const shiftX = (Math.random() - 0.5) * 40 * mult;
    ctx.drawImage(canvas, 0, sliceY, w, sliceHeight, shiftX, sliceY, w, sliceHeight);
  }

  // Dibujar partículas por encima
  updateAndDrawParticles(config.particleType, w, h);
}

// ==========================================
// VISTA PREVIA EN VIVO Y EXPORTACIÓN
// ==========================================
function startPreviewLoop() {
  if (!currentImage) return;
  if (previewAnimId) cancelAnimationFrame(previewAnimId);

  resizeCanvas(700);
  const config = parsePrompt(promptInput.value);
  updateDetectedLabel(config);
  initParticles(config.particleType, canvas.width, canvas.height);

  const durationMs = (parseInt(durationInput.value) || 5) * 1000;
  const startTime = performance.now();

  function loop(now) {
    const elapsed = (now - startTime) % durationMs;
    const progress = elapsed / durationMs;
    drawFrame(progress, config);
    previewAnimId = requestAnimationFrame(loop);
  }

  previewAnimId = requestAnimationFrame(loop);
}

previewAnimBtn.addEventListener('click', startPreviewLoop);

generateBtn.addEventListener('click', async () => {
  if (!currentImage) return;
  if (previewAnimId) cancelAnimationFrame(previewAnimId);

  const duration = parseInt(durationInput.value) || 5;
  const config = parsePrompt(promptInput.value);
  updateDetectedLabel(config);

  const fps = 30;
  const totalFrames = duration * fps;

  statusText.textContent = 'Renderizando animación...';
  generateBtn.disabled = true;
  previewAnimBtn.disabled = true;
  downloadBtn.disabled = true;
  recordedChunks = [];

  resizeCanvas(1280);
  initParticles(config.particleType, canvas.width, canvas.height);

  const stream = canvas.captureStream(fps);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  mediaRecorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6000000
  });

  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) recordedChunks.push(e.data);
  };

  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    downloadBtn.onclick = () => {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'animacion-prompt.webm';
      a.click();
    };
    downloadBtn.disabled = false;
    generateBtn.disabled = false;
    previewAnimBtn.disabled = false;
    statusText.textContent = '¡Video listo! Ya podés descargarlo.';
  };

  mediaRecorder.start();

  for (let i = 0; i < totalFrames; i++) {
    const progress = i / totalFrames;
    drawFrame(progress, config);
    await new Promise(r => setTimeout(r, 1000 / fps));
  }

  mediaRecorder.stop();
});
