/* ============================================
   ShadowTrace – Landing Page Interactions
   Enhanced particles, parallax, cursor glow
   ============================================ */

// ---- Cursor Glow (subtle follow) ----
const cursorGlow = document.getElementById('cursor-glow');
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let glowX = mouseX;
let glowY = mouseY;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

function updateGlow() {
  glowX += (mouseX - glowX) * 0.08;
  glowY += (mouseY - glowY) * 0.08;
  cursorGlow.style.left = glowX + 'px';
  cursorGlow.style.top = glowY + 'px';
  requestAnimationFrame(updateGlow);
}
updateGlow();

// ---- Parallax on text layers ----
const parallaxEls = document.querySelectorAll('[data-parallax]');

document.addEventListener('mousemove', (e) => {
  const cx = (e.clientX / window.innerWidth - 0.5);
  const cy = (e.clientY / window.innerHeight - 0.5);

  parallaxEls.forEach((el) => {
    const depth = parseFloat(el.dataset.parallax) || 0;
    const moveX = cx * depth * 800;
    const moveY = cy * depth * 800;
    el.style.transform = `translate(${moveX}px, ${moveY}px)`;
  });
});

// ---- Enhanced Particle / Star System ----
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let stars = [];
const PARTICLE_COUNT = 90;
const STAR_COUNT = 120;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

// Twinkling background stars
class Star {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.size = Math.random() * 1.8 + 0.2;
    this.baseOpacity = Math.random() * 0.6 + 0.15;
    this.opacity = this.baseOpacity;
    this.twinkleSpeed = Math.random() * 0.02 + 0.005;
    this.twinklePhase = Math.random() * Math.PI * 2;
    // Some stars get a color tint
    const roll = Math.random();
    if (roll < 0.15) {
      this.color = '0, 255, 213';   // cyan
    } else if (roll < 0.25) {
      this.color = '255, 60, 111';  // pink
    } else if (roll < 0.32) {
      this.color = '160, 140, 255'; // purple
    } else {
      this.color = '255, 255, 255'; // white
    }
  }

  update() {
    this.twinklePhase += this.twinkleSpeed;
    this.opacity = this.baseOpacity * (0.5 + 0.5 * Math.sin(this.twinklePhase));
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${this.color}, ${this.opacity})`;
    ctx.fill();

    // Glow for brighter stars
    if (this.size > 1.2 && this.opacity > 0.3) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${this.opacity * 0.08})`;
      ctx.fill();
    }
  }
}

// Floating particles with connections
class Particle {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.size = Math.random() * 2 + 0.5;
    this.speedX = (Math.random() - 0.5) * 0.4;
    this.speedY = (Math.random() - 0.5) * 0.3;
    this.opacity = Math.random() * 0.4 + 0.1;
    this.drift = Math.random() * Math.PI * 2;
    this.driftSpeed = Math.random() * 0.004 + 0.001;
    // Color variety
    const roll = Math.random();
    if (roll < 0.3) {
      this.color = '0, 255, 213';
    } else if (roll < 0.45) {
      this.color = '255, 60, 111';
    } else {
      this.color = '255, 255, 255';
    }
  }

  update() {
    this.drift += this.driftSpeed;
    this.x += this.speedX + Math.sin(this.drift) * 0.2;
    this.y += this.speedY + Math.cos(this.drift) * 0.15;

    // Mouse influence
    const dx = this.x - mouseX;
    const dy = this.y - mouseY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 180) {
      const force = (180 - dist) / 180;
      this.x += (dx / dist) * force * 1.5;
      this.y += (dy / dist) * force * 1.5;
    }

    if (this.x < -10) this.x = canvas.width + 10;
    if (this.x > canvas.width + 10) this.x = -10;
    if (this.y < -10) this.y = canvas.height + 10;
    if (this.y > canvas.height + 10) this.y = -10;
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${this.color}, ${this.opacity})`;
    ctx.fill();
  }
}

function initParticles() {
  particles = [];
  stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push(new Star());
  }
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(new Particle());
  }
}

function drawConnections() {
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 130) {
        const alpha = 0.06 * (1 - dist / 130);
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(0, 255, 213, ${alpha})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw stars first (background layer)
  stars.forEach(s => {
    s.update();
    s.draw();
  });

  // Draw particles + connections on top
  particles.forEach(p => {
    p.update();
    p.draw();
  });
  drawConnections();

  requestAnimationFrame(animateParticles);
}

window.addEventListener('resize', () => {
  resizeCanvas();
  // Reposition stars on resize
  stars.forEach(s => {
    s.x = Math.random() * canvas.width;
    s.y = Math.random() * canvas.height;
  });
});
resizeCanvas();
initParticles();
animateParticles();

// ---- Start Button ----
const startBtn = document.getElementById('start-btn');
const landingPage = document.getElementById('landing-page');
const gamePage = document.getElementById('game-page');

startBtn.addEventListener('click', () => {
  landingPage.classList.add('fade-out');
  setTimeout(() => {
    landingPage.classList.add('hidden');
    gamePage.classList.remove('hidden');
    gamePage.style.animation = 'fadeInUp 0.6s ease-out';
    window.dispatchEvent(new CustomEvent('startGame'));
  }, 800);
});
