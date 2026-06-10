/**
 * Neon Slicer
 * Slicing Kinematics, Vector Collision checks, Fading Blade Trail, Particle splatters, and Synthesizers
 */

class SoundSynth {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
    }
  }

  playSwoosh() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      // High-to-low sweep sounds like a slice
      osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.12);
      
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.13);
    } catch (e) {}
  }

  playSplat() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.08);
      
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.09);
    } catch (e) {}
  }

  playExplosion() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const now = this.ctx.currentTime;
      
      // Rumbler saw oscillator
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.linearRampToValueAtTime(10, now + 0.65);
      
      // Sub oscillator
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(50, now);
      subOsc.frequency.linearRampToValueAtTime(10, now + 0.5);
      
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      
      subGain.gain.setValueAtTime(0.4, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      subOsc.connect(subGain);
      subGain.connect(this.ctx.destination);
      
      osc.start();
      subOsc.start();
      osc.stop(now + 0.7);
      subOsc.stop(now + 0.55);
    } catch (e) {}
  }
}

const synth = new SoundSynth();

// Fruit categories
const FRUIT_TYPES = {
  WATERMELON: {
    colorOuter: '#39ff14', // Green skin
    colorInner: '#ff0055', // Red core
    radius: 38,
    points: 10
  },
  APPLE: {
    colorOuter: '#ff003c', // Red skin
    colorInner: '#ffdddd', // Pale pink core
    radius: 25,
    points: 15
  },
  ORANGE: {
    colorOuter: '#ff5e00', // Orange skin
    colorInner: '#ffaa00', // Light orange core
    radius: 27,
    points: 15
  },
  LEMON: {
    colorOuter: '#ffd700', // Yellow skin
    colorInner: '#ffffbb', // Light yellow core
    radius: 23,
    points: 20
  },
  GRAPES: {
    colorOuter: '#bd00ff', // Purple skin
    colorInner: '#ff00ff', // Pink/purple core
    radius: 21,
    points: 25
  },
  BOMB: {
    colorOuter: '#333333', // Dark grey skin
    colorInner: '#ff007f', // Glowing red core/spikes
    radius: 28,
    points: 0,
    isBomb: true
  }
};

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Core game metrics
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('neon_slicer_highscore')) || 0;
    this.lives = 3;
    this.state = 'playing'; // 'playing', 'gameover'
    
    // Launch physics config
    this.gravity = 0.17;
    this.fruits = [];
    this.splits = [];
    this.particles = [];
    
    // Swipe trail variables
    this.swipePoints = [];
    this.isDragging = false;
    this.prevPointer = null;
    
    // Launch timer thresholds (speeds up as score increases)
    this.spawnTimer = 0;
    this.spawnInterval = 90; // frames
    
    // Connect DOM UI
    this.scoreValEl = document.getElementById('score-val');
    this.gameOverOverlay = document.getElementById('game-over-overlay');
    this.restartBtn = document.getElementById('restart-btn');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalHighScoreEl = document.getElementById('final-highscore');
    
    this.setupResponsiveness();
    this.setupInputs();
    this.updateUI();
    
    // Start Loop
    this.loop();
  }

  setupResponsiveness() {
    const resize = () => {
      this.pixelRatio = window.devicePixelRatio || 1;
      this.canvas.width = window.innerWidth * this.pixelRatio;
      this.canvas.height = window.innerHeight * this.pixelRatio;
      
      this.ctx.scale(this.pixelRatio, this.pixelRatio);
      
      this.width = window.innerWidth;
      this.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();
  }

  setupInputs() {
    const startDrag = (x, y) => {
      synth.init(); // Init Audio Context
      if (this.state !== 'playing') return;
      this.isDragging = true;
      this.swipePoints = [];
      this.prevPointer = { x, y };
      this.addSwipePoint(x, y);
    };

    const drag = (x, y) => {
      if (!this.isDragging || this.state !== 'playing') return;
      this.addSwipePoint(x, y);
      
      // Perform slice check between previous coordinate and current coordinate
      if (this.prevPointer) {
        this.checkSlices(this.prevPointer, { x, y });
      }
      this.prevPointer = { x, y };
    };

    const stopDrag = () => {
      this.isDragging = false;
      this.prevPointer = null;
    };

    // --- Mobile Touch Events ---
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      startDrag(touch.clientX - rect.left, touch.clientY - rect.top);
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      drag(touch.clientX - rect.left, touch.clientY - rect.top);
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      stopDrag();
    }, { passive: false });

    // --- Desktop Mouse Events ---
    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      startDrag(e.clientX - rect.left, e.clientY - rect.top);
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      drag(e.clientX - rect.left, e.clientY - rect.top);
    });

    window.addEventListener('mouseup', stopDrag);

    // Restart game click listener
    this.restartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resetGame();
    });
  }

  addSwipePoint(x, y) {
    this.swipePoints.push({ x, y, age: 1.0 });
    
    // Swoosh SFX on swift swipes
    if (this.swipePoints.length > 2) {
      const p1 = this.swipePoints[this.swipePoints.length - 3];
      const p2 = this.swipePoints[this.swipePoints.length - 1];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (dist > 35 && Math.random() < 0.25) {
        synth.playSwoosh();
      }
    }
  }

  // --- FRUIT SPAWNER ---
  spawnFruitGroup() {
    // Determine spawn counts based on score difficulty
    const countChance = Math.random();
    let count = 1;
    if (this.score > 800 && countChance > 0.8) count = 3;
    else if (this.score > 200 && countChance > 0.5) count = 2;
    
    const fruitKeys = Object.keys(FRUIT_TYPES);
    
    for (let i = 0; i < count; i++) {
      // Pick random fruit configuration
      let key = fruitKeys[Math.floor(Math.random() * fruitKeys.length)];
      
      // Tweak bomb chance based on progress
      if (key === 'BOMB') {
        const bombChance = Math.min(0.35, 0.1 + (this.score / 1500));
        if (Math.random() > bombChance) {
          // Re-roll to fruit if bomb chance misses
          const fruitsOnly = fruitKeys.filter(k => k !== 'BOMB');
          key = fruitsOnly[Math.floor(Math.random() * fruitsOnly.length)];
        }
      }
      
      const typeData = FRUIT_TYPES[key];
      
      // Calculate parabolic launch forces
      const pad = 50;
      const startX = Math.random() * (this.width - pad * 2) + pad;
      const startY = this.height + typeData.radius + 10;
      
      // Steer fruits towards grid center to keep them in frame
      const centerSteer = (this.width / 2 - startX) * 0.006;
      const vx = (Math.random() * 2 - 1) + centerSteer;
      
      // Gravity speed adjusted by height
      const baselineForce = Math.sqrt(2 * this.gravity * (this.height * (Math.random() * 0.25 + 0.5)));
      const vy = -baselineForce;
      
      this.fruits.push({
        type: key,
        x: startX,
        y: startY,
        vx: vx,
        vy: vy,
        radius: typeData.radius,
        colorOuter: typeData.colorOuter,
        colorInner: typeData.colorInner,
        points: typeData.points,
        isBomb: typeData.isBomb || false,
        angle: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.05,
        sliced: false
      });
    }
  }

  // --- COLLISION MATRIX (Swipe segment to Fruit Circle projection) ---
  checkSlices(p1, p2) {
    this.fruits.forEach((fruit) => {
      if (fruit.sliced) return;
      
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const segLen = Math.hypot(dx, dy);
      
      if (segLen === 0) return;
      
      // Vector Projection parameter t (clamps between 0 and 1 segment bounds)
      const t = Math.max(0, Math.min(1, ((fruit.x - p1.x) * dx + (fruit.y - p1.y) * dy) / (segLen * segLen)));
      
      // Closest point coordinates on segment line
      const closestX = p1.x + t * dx;
      const closestY = p1.y + t * dy;
      
      const dist = Math.hypot(fruit.x - closestX, fruit.y - closestY);
      
      if (dist <= fruit.radius) {
        this.sliceFruit(fruit, p1, p2);
      }
    });
  }

  sliceFruit(fruit, p1, p2) {
    fruit.sliced = true;
    
    if (fruit.isBomb) {
      this.triggerBombExplosion(fruit);
      return;
    }
    
    // Add score points
    this.score += fruit.points;
    this.updateUI();
    synth.playSplat();
    
    // Calculate slice angle to drift the split halves perpendicular to swipe
    const sliceAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const splitForce = 2.5;
    const driftX = Math.cos(sliceAngle + Math.PI/2) * splitForce;
    const driftY = Math.sin(sliceAngle + Math.PI/2) * splitForce;
    
    // Spawn two halves
    // Left Half
    this.splits.push({
      x: fruit.x,
      y: fruit.y,
      vx: fruit.vx - driftX,
      vy: fruit.vy - driftY,
      radius: fruit.radius,
      colorOuter: fruit.colorOuter,
      colorInner: fruit.colorInner,
      angle: fruit.angle,
      rotationSpeed: fruit.rotationSpeed - 0.08,
      halfType: 'left',
      sliceAngle: sliceAngle,
      opacity: 1.0
    });
    
    // Right Half
    this.splits.push({
      x: fruit.x,
      y: fruit.y,
      vx: fruit.vx + driftX,
      vy: fruit.vy + driftY,
      radius: fruit.radius,
      colorOuter: fruit.colorOuter,
      colorInner: fruit.colorInner,
      angle: fruit.angle,
      rotationSpeed: fruit.rotationSpeed + 0.08,
      halfType: 'right',
      sliceAngle: sliceAngle,
      opacity: 1.0
    });
    
    // Spawn splatter juice particle bursts
    for (let i = 0; i < 15; i++) {
      const pAngle = sliceAngle + (Math.random() - 0.5) * Math.PI;
      const pSpeed = Math.random() * 5 + 2;
      this.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(pAngle) * pSpeed,
        vy: Math.sin(pAngle) * pSpeed,
        radius: Math.random() * 3 + 2,
        color: fruit.colorOuter,
        alpha: 1.0,
        decay: Math.random() * 0.02 + 0.015
      });
    }
  }

  triggerBombExplosion(bomb) {
    this.state = 'gameover';
    synth.playExplosion();
    
    // Flash overlay screen effect trigger (screenshake logic inside game draw)
    this.screenShakeVal = 25;
    
    // Massive orange explosion particle ring
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 12 + 4;
      this.particles.push({
        x: bomb.x,
        y: bomb.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 6 + 3,
        color: Math.random() > 0.4 ? 'var(--neon-pink)' : 'var(--neon-yellow)',
        alpha: 1.0,
        decay: Math.random() * 0.015 + 0.008
      });
    }
    
    this.triggerGameOver();
  }

  triggerGameOver() {
    this.state = 'gameover';
    
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('neon_slicer_highscore', this.highScore);
    }
    
    this.finalScoreEl.textContent = String(this.score).padStart(4, '0');
    this.finalHighScoreEl.textContent = String(this.highScore).padStart(4, '0');
    
    this.gameOverOverlay.classList.add('active');
  }

  updateUI() {
    this.scoreValEl.textContent = String(this.score).padStart(4, '0');
    
    // Toggle glowing life hearts
    for (let i = 1; i <= 3; i++) {
      const heart = document.getElementById(`heart-${i}`);
      if (heart) {
        if (i <= this.lives) {
          heart.classList.remove('lost');
        } else {
          heart.classList.add('lost');
        }
      }
    }
  }

  resetGame() {
    this.score = 0;
    this.lives = 3;
    this.fruits = [];
    this.splits = [];
    this.particles = [];
    this.swipePoints = [];
    this.isDragging = false;
    this.screenShakeVal = 0;
    
    this.updateUI();
    this.gameOverOverlay.classList.remove('active');
    this.state = 'playing';
  }

  // --- CORE SYSTEM KINEMATICS UPDATES ---
  update() {
    if (this.state !== 'playing') {
      // Still update particles and split fruits when game over for cool explosion background physics
      this.updateProjectiles();
      return;
    }
    
    // Screenshake damping
    if (this.screenShakeVal > 0) {
      this.screenShakeVal -= 0.8;
    }
    
    // 1. Spawning timers (accelerates as scores rise)
    this.spawnTimer++;
    const currentInterval = Math.max(30, this.spawnInterval - Math.floor(this.score * 0.04));
    if (this.spawnTimer >= currentInterval) {
      this.spawnTimer = 0;
      this.spawnFruitGroup();
    }
    
    this.updateProjectiles();
  }

  updateProjectiles() {
    // 2. Update active fruits
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const fruit = this.fruits[i];
      
      fruit.x += fruit.vx;
      fruit.y += fruit.vy;
      fruit.vy += this.gravity;
      fruit.angle += fruit.rotationSpeed;
      
      // Fall past screen boundaries
      if (fruit.y > this.height + fruit.radius + 15 && fruit.vy > 0) {
        if (!fruit.sliced && !fruit.isBomb && this.state === 'playing') {
          this.lives--;
          this.updateUI();
          if (this.lives <= 0) {
            this.triggerGameOver();
          }
        }
        this.fruits.splice(i, 1);
      }
    }
    
    // 3. Update split halves
    for (let i = this.splits.length - 1; i >= 0; i--) {
      const s = this.splits[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += this.gravity;
      s.angle += s.rotationSpeed;
      s.opacity -= 0.012; // slowly dissolve half pieces
      
      if (s.y > this.height + s.radius || s.opacity <= 0) {
        this.splits.splice(i, 1);
      }
    }
    
    // 4. Update juice particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += this.gravity * 0.4; // lighter gravity on juice drops
      p.alpha -= p.decay;
      
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
    
    // 5. Fade swipe points
    this.swipePoints.forEach(pt => {
      pt.age -= 0.07;
    });
    this.swipePoints = this.swipePoints.filter(pt => pt.age > 0);
  }

  // --- RENDERING ROUTINES ---
  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    this.ctx.save();
    
    // Shake screen on bomb crash
    if (this.screenShakeVal > 0) {
      const dx = (Math.random() * 2 - 1) * this.screenShakeVal;
      const dy = (Math.random() * 2 - 1) * this.screenShakeVal;
      this.ctx.translate(dx, dy);
    }
    
    // 1. Draw static grid retro background
    this.drawBackgroundGrid();
    
    // 2. Draw juice particles
    this.particles.forEach(p => {
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, p.alpha);
      this.ctx.shadowBlur = 8;
      this.ctx.shadowColor = p.color;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    });
    
    // 3. Draw split fruit halves
    this.splits.forEach(s => {
      this.drawSplitHalf(s);
    });
    
    // 4. Draw active launching fruits
    this.fruits.forEach(f => {
      if (!f.sliced) {
        this.drawFruit(f);
      }
    });
    
    // 5. Draw neon blade trail
    this.drawSwipeTrail();
    
    this.ctx.restore();
  }

  drawBackgroundGrid() {
    this.ctx.strokeStyle = 'rgba(189, 0, 255, 0.03)';
    this.ctx.lineWidth = 1;
    const space = 45;
    for (let x = 0; x < this.width; x += space) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.height; y += space) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }
  }

  drawFruit(f) {
    this.ctx.save();
    this.ctx.translate(f.x, f.y);
    this.ctx.rotate(f.angle);
    
    // Set neon outlines glows
    this.ctx.shadowBlur = 12;
    this.ctx.shadowColor = f.colorOuter;
    
    if (f.isBomb) {
      // Render spiky glowing bomb outline
      this.ctx.strokeStyle = '#333';
      this.ctx.lineWidth = 3;
      this.ctx.fillStyle = '#0f0515';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Glow warning spiky cores
      this.ctx.strokeStyle = 'var(--neon-pink)';
      this.ctx.shadowBlur = 18;
      this.ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(Math.cos(a) * (f.radius + 6), Math.sin(a) * (f.radius + 6));
      }
      this.ctx.stroke();
      
      // Draw bomb core circle
      this.ctx.fillStyle = 'var(--neon-pink)';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, f.radius * 0.45, 0, Math.PI * 2);
      this.ctx.fill();
    } else {
      // Draw normal neon circular fruit bodies
      this.ctx.fillStyle = '#0f0515';
      this.ctx.strokeStyle = f.colorOuter;
      this.ctx.lineWidth = 3.5;
      
      this.ctx.beginPath();
      this.ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Draw interior pulp cores with neon inner color
      this.ctx.shadowBlur = 4;
      this.ctx.shadowColor = f.colorInner;
      this.ctx.strokeStyle = f.colorInner;
      this.ctx.lineWidth = 1.5;
      
      // Draw segment patterns
      this.ctx.beginPath();
      this.ctx.arc(0, 0, f.radius * 0.7, 0, Math.PI * 2);
      this.ctx.stroke();
      
      this.ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.ctx.moveTo(0, 0);
        this.ctx.lineTo(Math.cos(a) * (f.radius * 0.7), Math.sin(a) * (f.radius * 0.7));
      }
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }

  drawSplitHalf(s) {
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, s.opacity);
    this.ctx.translate(s.x, s.y);
    
    // Halves rotate around their own offsets relative to slice angles
    this.ctx.rotate(s.angle);
    
    this.ctx.shadowBlur = 12;
    this.ctx.shadowColor = s.colorOuter;
    
    this.ctx.fillStyle = '#0f0515';
    this.ctx.strokeStyle = s.colorOuter;
    this.ctx.lineWidth = 3.5;
    
    // Draw half-arc paths relative to halfType (left / right side of split)
    this.ctx.beginPath();
    const startAngle = s.halfType === 'left' ? Math.PI / 2 : -Math.PI / 2;
    const endAngle = s.halfType === 'left' ? -Math.PI / 2 : Math.PI / 2;
    
    // Arcs drawn around centered vertical slash
    this.ctx.arc(0, 0, s.radius, startAngle, endAngle);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();
    
    // Draw interior pulp patterns (flat horizontal slash face)
    this.ctx.save();
    this.ctx.clip(); // clip to half bounds
    this.ctx.strokeStyle = s.colorInner;
    this.ctx.shadowBlur = 4;
    this.ctx.shadowColor = s.colorInner;
    this.ctx.lineWidth = 2.5;
    
    this.ctx.beginPath();
    this.ctx.arc(0, 0, s.radius * 0.75, 0, Math.PI * 2);
    this.ctx.stroke();
    
    // Draw cut spokes
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.ctx.moveTo(0, 0);
      this.ctx.lineTo(Math.cos(a) * s.radius, Math.sin(a) * s.radius);
    }
    this.ctx.stroke();
    this.ctx.restore();
    
    this.ctx.restore();
  }

  drawSwipeTrail() {
    if (this.swipePoints.length < 2) return;
    
    this.ctx.save();
    this.ctx.shadowBlur = 15;
    this.ctx.shadowColor = 'var(--neon-cyan)';
    
    // Draw blade lines with fading thickness
    for (let i = 1; i < this.swipePoints.length; i++) {
      const pt1 = this.swipePoints[i - 1];
      const pt2 = this.swipePoints[i];
      const alpha = pt2.age;
      
      this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      this.ctx.lineWidth = 6 * alpha; // get thinner as it ages
      this.ctx.lineCap = 'round';
      
      this.ctx.beginPath();
      this.ctx.moveTo(pt1.x, pt1.y);
      this.ctx.lineTo(pt2.x, pt2.y);
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }

  // --- GAME SYSTEM LOOP ---
  loop(time) {
    this.update();
    this.draw();
    requestAnimationFrame(() => this.loop());
  }
}

// Auto instantiate on load
window.addEventListener('DOMContentLoaded', () => {
  new Game();
});
