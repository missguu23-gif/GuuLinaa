const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = 400, H = 600;
canvas.width = W;
canvas.height = H;

// ---- Audio ----
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function initAudio() {
  if (!audioCtx) audioCtx = new AudioCtx();
}

function playSound(type) {
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'flap') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.08);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'score') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.06);
      osc.frequency.setValueAtTime(784, now + 0.12);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.35);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'swoosh') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.2);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch(e) { /* audio not available */ }
}

// ---- Game Constants ----
const GRAVITY = 0.38;
const JUMP = -7.8;
const PIPE_W = 54;
const PIPE_GAP = 185;
const PIPE_SPEED = 2;
const GROUND_H = 85;

let bird, pipes, score, bestScore, state, frameId;

function reset() {
  bird = { x: 80, y: H / 2, w: 32, h: 32, vy: 0, rot: 0, wingPhase: 0 };
  pipes = [];
  score = 0;
  state = 'ready';
}

// ---- Pipe generation ----
function spawnPipe() {
  const minTop = 70;
  const maxTop = H - PIPE_GAP - GROUND_H - 70;
  const top = Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;
  pipes.push({ x: W, top, scored: false });
}

// ---- Collision ----
function collide(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

function checkCollisions() {
  if (bird.y + bird.h >= H - GROUND_H || bird.y <= 0) return true;
  for (const p of pipes) {
    const topPipe = { x: p.x, y: 0, w: PIPE_W, h: p.top };
    const botPipe = { x: p.x, y: p.top + PIPE_GAP, w: PIPE_W, h: H - GROUND_H - p.top - PIPE_GAP };
    const margin = 3;
    topPipe.x += margin; topPipe.w -= margin * 2;
    botPipe.x += margin; botPipe.w -= margin * 2;
    if (collide(bird, topPipe) || collide(bird, botPipe)) return true;
  }
  return false;
}

// ---- Update ----
function update() {
  if (state === 'playing') {
    bird.vy += GRAVITY;
    bird.y += bird.vy;
    bird.rot = Math.min(Math.PI / 3, Math.max(-Math.PI / 6, bird.vy * 0.07));
    bird.wingPhase += 0.2;

    for (const p of pipes) p.x -= PIPE_SPEED;
    pipes = pipes.filter(p => p.x + PIPE_W > -10);

    for (const p of pipes) {
      if (!p.scored && p.x + PIPE_W < bird.x) {
        p.scored = true;
        score++;
        playSound('score');
        if (score > bestScore) bestScore = score;
      }
    }

    if (pipes.length === 0 || pipes[pipes.length - 1].x < W - 260) {
      spawnPipe();
    }

    if (checkCollisions()) {
      state = 'dead';
      playSound('hit');
    }
  }
}

// ---- Drawing ----
function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1a8fc4');
  sky.addColorStop(0.5, '#4dc9f6');
  sky.addColorStop(1, '#b5e6fa');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // sun
  ctx.fillStyle = '#fff9c4';
  ctx.shadowColor = 'rgba(255,249,196,0.4)';
  ctx.shadowBlur = 60;
  ctx.beginPath();
  ctx.arc(320, 80, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // distant hills
  ctx.fillStyle = '#9bc9a0';
  ctx.beginPath();
  ctx.moveTo(0, H - GROUND_H);
  for (let x = 0; x <= W; x += 2) {
    const hill = Math.sin(x * 0.008) * 30 + Math.sin(x * 0.015) * 15 + Math.sin(x * 0.003) * 40;
    ctx.lineTo(x, H - GROUND_H - hill - 20);
  }
  ctx.lineTo(W, H - GROUND_H);
  ctx.closePath();
  ctx.fill();

  // closer hills
  ctx.fillStyle = '#7fb57a';
  ctx.beginPath();
  ctx.moveTo(0, H - GROUND_H);
  for (let x = 0; x <= W; x += 2) {
    const hill = Math.sin(x * 0.012 + 1) * 20 + Math.sin(x * 0.025 + 2) * 10;
    ctx.lineTo(x, H - GROUND_H - hill);
  }
  ctx.lineTo(W, H - GROUND_H);
  ctx.closePath();
  ctx.fill();

  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 4; i++) {
    const cx = (Date.now() * 0.015 + i * 130 + i * 50) % (W + 120) - 60;
    const cy = 40 + i * 35 + Math.sin(i * 2) * 15;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 45, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 22, cy - 8, 35, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy + 2, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPipes() {
  for (const p of pipes) {
    const grad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
    grad.addColorStop(0, '#4a8f1c');
    grad.addColorStop(0.15, '#7ecf3a');
    grad.addColorStop(0.5, '#8fd84a');
    grad.addColorStop(0.85, '#6abf2e');
    grad.addColorStop(1, '#3d7a16');

    const gradCap = ctx.createLinearGradient(p.x - 5, 0, p.x + PIPE_W + 5, 0);
    gradCap.addColorStop(0, '#558b2f');
    gradCap.addColorStop(0.2, '#8bc34a');
    gradCap.addColorStop(0.5, '#9ccc4f');
    gradCap.addColorStop(0.8, '#7cb342');
    gradCap.addColorStop(1, '#33691e');

    // top pipe body
    ctx.fillStyle = grad;
    ctx.fillRect(p.x, 0, PIPE_W, p.top);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(p.x + 8, 0, 4, p.top);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(p.x + PIPE_W - 12, 0, 4, p.top);

    // top cap
    ctx.fillStyle = gradCap;
    ctx.fillRect(p.x - 5, p.top - 22, PIPE_W + 10, 22);
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(p.x + 6, p.top - 22, 4, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(p.x + PIPE_W - 10, p.top - 22, 3, 22);

    // bottom pipe
    const by = p.top + PIPE_GAP;
    const bh = H - GROUND_H - by;
    ctx.fillStyle = grad;
    ctx.fillRect(p.x, by, PIPE_W, bh);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(p.x + 8, by, 4, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(p.x + PIPE_W - 12, by, 4, bh);

    // bottom cap
    ctx.fillStyle = gradCap;
    ctx.fillRect(p.x - 5, by, PIPE_W + 10, 22);
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(p.x + 6, by, 4, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(p.x + PIPE_W - 10, by, 3, 22);
  }
}

function drawGround() {
  // grass top strip
  ctx.fillStyle = '#7cb342';
  ctx.fillRect(0, H - GROUND_H, W, 12);
  ctx.fillStyle = '#689f38';
  ctx.fillRect(0, H - GROUND_H, W, 3);

  // dirt
  const dirt = ctx.createLinearGradient(0, H - GROUND_H + 12, 0, H);
  dirt.addColorStop(0, '#c8a96e');
  dirt.addColorStop(0.3, '#b8955a');
  dirt.addColorStop(1, '#a07d45');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, H - GROUND_H + 12, W, GROUND_H - 12);

  // ground line
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, H - GROUND_H);
  ctx.lineTo(W, H - GROUND_H);
  ctx.stroke();

  // texture dots
  ctx.fillStyle = 'rgba(90,60,30,0.15)';
  for (let i = 0; i < 40; i++) {
    const dx = (i * 37 + 13) % W;
    const dy = H - GROUND_H + 20 + (i * 23) % (GROUND_H - 25);
    ctx.beginPath();
    ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // grass blades
  ctx.strokeStyle = '#558b2f';
  ctx.lineWidth = 1.5;
  for (let x = 2; x < W; x += 6) {
    const h = 4 + Math.sin(x * 0.5 + Date.now() * 0.002) * 2;
    ctx.beginPath();
    ctx.moveTo(x, H - GROUND_H);
    ctx.lineTo(x - 1, H - GROUND_H - h);
    ctx.stroke();
  }
}

function drawBird(x, y, size, rot, wingPhase, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha || 1;
  ctx.translate(x, y);
  ctx.rotate(rot);

  // body shadow
  ctx.shadowColor = 'rgba(0,0,0,0.15)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;

  // body
  const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, size * 0.6);
  grad.addColorStop(0, '#ffe066');
  grad.addColorStop(0.6, '#f5c842');
  grad.addColorStop(1, '#e0a800');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.55, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#c49a1e';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // belly
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.ellipse(2, 4, size * 0.3, size * 0.25, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // wing
  const wingY = Math.sin(wingPhase) * 4;
  ctx.fillStyle = '#d4a017';
  ctx.beginPath();
  ctx.ellipse(-5, wingY, size * 0.28, size * 0.2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 1;
  ctx.stroke();

  // tail
  ctx.fillStyle = '#c49a1e';
  ctx.beginPath();
  ctx.moveTo(-size * 0.45, -2);
  ctx.lineTo(-size * 0.6, -6);
  ctx.lineTo(-size * 0.45, 2);
  ctx.lineTo(-size * 0.6, 6);
  ctx.closePath();
  ctx.fill();

  // eye white
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(size * 0.2, -size * 0.12, size * 0.17, 0, Math.PI * 2);
  ctx.fill();

  // pupil
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(size * 0.24, -size * 0.1, size * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // eye highlight
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(size * 0.28, -size * 0.16, size * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // beak
  ctx.fillStyle = '#ef6c00';
  ctx.beginPath();
  ctx.moveTo(size * 0.35, -size * 0.02);
  ctx.lineTo(size * 0.6, size * 0.03);
  ctx.lineTo(size * 0.35, size * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#bf360c';
  ctx.lineWidth = 1;
  ctx.stroke();

  // beak line
  ctx.strokeStyle = '#bf360c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(size * 0.35, size * 0.03);
  ctx.lineTo(size * 0.58, size * 0.03);
  ctx.stroke();

  ctx.restore();
}

function drawScore() {
  const s = score.toString();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 52px Arial';
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 5;
  ctx.strokeText(s, W / 2, 62);
  ctx.fillText(s, W / 2, 62);
  ctx.shadowBlur = 0;
}

function drawReadyScreen() {
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(0, 0, W, H);

  // title background
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, W / 2 - 130, H / 2 - 120, 260, 180, 16);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 38px Arial';
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.strokeText('Flappy Bird', W / 2, H / 2 - 70);
  ctx.fillText('Flappy Bird', W / 2, H / 2 - 70);

  ctx.font = '20px Arial';
  ctx.strokeText('Пробел / ЛКМ', W / 2, H / 2 - 30);
  ctx.fillText('Пробел / ЛКМ', W / 2, H / 2 - 30);

  ctx.shadowBlur = 0;

  ctx.font = '14px Arial';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Рекорд: ' + (bestScore || 0), W / 2, H / 2 + 10);

  // bouncing bird preview
  const bobY = Math.sin(Date.now() * 0.004) * 6;
  drawBird(W / 2, H / 2 - 95 + bobY, 28, Math.sin(Date.now() * 0.003) * 0.1, Date.now() * 0.01, 1);
}

function drawGameOver() {
  // darken background
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, H);

  // panel
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, W / 2 - 130, H / 2 - 105, 260, 170, 16);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;

  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 38px Arial';
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.strokeText('Game Over', W / 2, H / 2 - 60);
  ctx.fillText('Game Over', W / 2, H / 2 - 60);

  ctx.shadowBlur = 0;

  ctx.fillStyle = '#fff';
  ctx.font = '22px Arial';
  ctx.fillText('Счёт: ' + score, W / 2, H / 2 - 15);
  ctx.fillStyle = '#ffd54f';
  ctx.font = '18px Arial';
  ctx.fillText('Рекорд: ' + bestScore, W / 2, H / 2 + 15);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '18px Arial';
  ctx.fillText('Пробел / ЛКМ — рестарт', W / 2, H / 2 + 55);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function draw() {
  drawBackground();
  drawPipes();
  drawGround();
  drawBird(bird.x + bird.w / 2, bird.y + bird.h / 2, 34, state === 'dead' ? Math.PI / 2.5 : bird.rot, bird.wingPhase, 1);
  drawScore();

  if (state === 'ready') drawReadyScreen();
  if (state === 'dead') drawGameOver();
}

// ---- Game loop ----
let lastTime = 0;

function loop(time) {
  const dt = Math.min((time - lastTime) / 16.667, 3);
  lastTime = time;
  if (dt < 100) {
    update(dt);
    draw();
  }
  frameId = requestAnimationFrame(loop);
}

// ---- Controls ----
function handleAction(e) {
  if (e && e.type === 'keydown' && e.key !== ' ' && e.key !== 'Space') return;
  if (e) e.preventDefault();
  playSound('flap');
  if (state === 'ready') {
    state = 'playing';
    bird.vy = JUMP;
  } else if (state === 'playing') {
    bird.vy = JUMP;
  } else if (state === 'dead') {
    reset();
    state = 'playing';
    bird.vy = JUMP;
    playSound('swoosh');
  }
}

function handleKey(e) {
  if (e.key === ' ' || e.key === 'Space') handleAction(e);
}

document.addEventListener('keydown', handleKey);
canvas.addEventListener('click', handleAction);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); handleAction(e); });

// ---- Init ----
if (typeof localStorage !== 'undefined') {
  bestScore = parseInt(localStorage.getItem('flappyBest')) || 0;
} else {
  bestScore = 0;
}

reset();
frameId = requestAnimationFrame(loop);
