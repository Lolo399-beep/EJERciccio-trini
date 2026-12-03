const imageInput = document.getElementById('imageInput');
const uploadArea = document.getElementById('uploadArea');
const selectBtn = document.getElementById('selectBtn');
const previewSection = document.getElementById('previewSection');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const effectSelect = document.getElementById('effectSelect');
const durationInput = document.getElementById('duration');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const status = document.getElementById('status');

let currentImage = null;
let recordedChunks = [];
let mediaRecorder = null;

selectBtn.addEventListener('click', () => imageInput.click());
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
  if (e.dataTransfer.files[0]) {
    handleImage(e.dataTransfer.files[0]);
  }
});

imageInput.addEventListener('change', (e) => {
  if (e.target.files[0]) {
    handleImage(e.target.files[0]);
  }
});

function handleImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      currentImage = img;
      previewSection.style.display = 'block';
      drawPreview();
      downloadBtn.disabled = true;
      status.textContent = '';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function drawPreview() {
  if (!currentImage) return;
  const maxWidth = 700;
  const scale = Math.min(1, maxWidth / currentImage.width);
  canvas.width = currentImage.width * scale;
  canvas.height = currentImage.height * scale;
  ctx.drawImage(currentImage, 0, 0, canvas.width, canvas.height);
}

generateBtn.addEventListener('click', async () => {
  if (!currentImage) return;

  const duration = parseInt(durationInput.value) || 5;
  const effect = effectSelect.value;
  const fps = 30;
  const totalFrames = duration * fps;

  status.textContent = 'Generando video...';
  generateBtn.disabled = true;
  downloadBtn.disabled = true;
  recordedChunks = [];

  // Configurar tamaño del canvas (más grande para mejor calidad)
  const outputWidth = Math.min(currentImage.width, 1280);
  const scale = outputWidth / currentImage.width;
  canvas.width = outputWidth;
  canvas.height = currentImage.height * scale;

  const stream = canvas.captureStream(fps);
  mediaRecorder = new MediaRecorder(stream, {
    mimeType: 'video/webm;codecs=vp9',
    videoBitsPerSecond: 5000000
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
      a.download = 'animacion.webm';
      a.click();
    };
    downloadBtn.disabled = false;
    status.textContent = '¡Video listo! Ya podés descargarlo.';
    generateBtn.disabled = false;
  };

  mediaRecorder.start();

  // Animación frame por frame
  for (let i = 0; i < totalFrames; i++) {
    const progress = i / totalFrames;
    drawFrame(progress, effect);
    await new Promise(r => setTimeout(r, 1000 / fps));
  }

  mediaRecorder.stop();
});

function drawFrame(progress, effect) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  switch (effect) {
    case 'zoom':
      scale = 1 + progress * 0.25;
      break;

    case 'pan':
      offsetX = (progress - 0.5) * canvas.width * 0.15;
      break;

    case 'bounce':
      scale = 1 + Math.sin(progress * Math.PI * 6) * 0.04;
      offsetY = Math.sin(progress * Math.PI * 6) * 8;
      break;

    case 'breathe':
      scale = 1 + Math.sin(progress * Math.PI * 2) * 0.03;
      break;

    case 'kenburns':
      scale = 1 + progress * 0.3;
      offsetX = (progress - 0.5) * canvas.width * 0.1;
      offsetY = (progress - 0.5) * canvas.height * 0.08;
      break;
  }

  const drawWidth = canvas.width * scale;
  const drawHeight = canvas.height * scale;
  const x = (canvas.width - drawWidth) / 2 + offsetX;
  const y = (canvas.height - drawHeight) / 2 + offsetY;

  ctx.drawImage(currentImage, x, y, drawWidth, drawHeight);
}
