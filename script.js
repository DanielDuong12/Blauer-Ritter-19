// === CONFIG ===
const FRAME_W = 400;
const KNIGHT_WALK_FRAMES = 8;
const KNIGHT_RUN_FRAMES = 7;
const KNIGHT_ATTACK_FRAMES = 4;
const KNIGHT_IDLE_FRAMES = 4;

const SPEED_WALK = 240;
const SPEED_SPRINT = 480;
const ENEMY_SPEED = 260;
const ENEMY_FRAME_COUNT = 7;
const ENEMY_DEATH_FRAMES = 4;
const ENEMY_DEATH_DURATION = 600;
const ENEMY_SPAWN_INTERVAL_BASE = 8000; // Start with 8 seconds
const ENEMY_SPAWN_INTERVAL_MIN = 2000; // Minimum 2 seconds
const ENEMY_MAX = 8;

// Spearman enemy config
const SPEARMAN_SPEED = 260;
const SPEARMAN_FRAME_COUNT = 5;
const SPEARMAN_SPAWN_INTERVAL_BASE = 8000; // Start with 8 seconds
const SPEARMAN_SPAWN_INTERVAL_MIN = 2000; // Minimum 2 seconds
const SPEARMAN_DEATH_FRAMES = 5;
const SPEARMAN_DEATH_DURATION = 600;

// Werewolf enemy config
const WEREWOLF_SPEED = 520; // Double speed
const WEREWOLF_FRAME_COUNT = 7;
const WEREWOLF_SPAWN_INTERVAL_BASE = 16000; // Double spawn time (16 seconds)
const WEREWOLF_SPAWN_INTERVAL_MIN = 4000; // Minimum 4 seconds
const WEREWOLF_DEATH_FRAMES = 2;
const WEREWOLF_DEATH_DURATION = 400;

const ATTACK_DURATION = 400;
const ATTACK_ACTIVE_START = 140;
const ATTACK_ACTIVE_END = 320;
const HITBOX_W = 120;
const HITBOX_H = 160;

const PLAYER_MAX_HEALTH = 100;
const ENEMY_DAMAGE = 34;
const DAMAGE_COOLDOWN = 1000;
const HURT_DURATION = 400;
const KNIGHT_HURT_FRAMES = 3;
const DEAD_DURATION = 1200;
const KNIGHT_DEAD_FRAMES = 6;

// POWER-UP CONFIG
const POTION_SPAWN_INTERVAL = 60000;
const POTION_HEAL_AMOUNT = 40;
const POTION_SIZE = 60;

// === STATE ===
let left = 100;
let bottom = 250;
let vx = 0, vy = 0;
let facing = 1;
let attacking = false;
let attackStartedAt = 0;
let playerHealth = PLAYER_MAX_HEALTH;
let lastDamageTime = 0;
let score = 0;
let highScore = 0;
let enemiesKilled = 0;
let gameOver = false;
let hurt = false;
let hurtStartedAt = 0;
let hurtFrame = 0;
let dying = false;
let dyingStartedAt = 0;
let deadFrame = 0;

// Power-up state
let potionSpawnTimer = 0;
const potions = [];

const keys = new Set();

let walkFrame = 0;
let runFrame = 0;
let attackFrame = 0;
let idleFrame = 0;
let enemyAnimFrame = 0;

// Screen shake variables
let shakeIntensity = 0;
let shakeDecay = 0;

const Ritter1 = document.getElementById('Ritter1');
const Ritter2 = document.getElementById('Ritter2');

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes floatUp {
    0% {
      transform: translateY(0);
      opacity: 1;
    }
    100% {
      transform: translateY(-80px);
      opacity: 0;
    }
  }
  
  .potionc {
    filter: drop-shadow(0 0 10px rgba(255, 100, 255, 0.6));
    animation: potionFloat 2s ease-in-out infinite;
  }
  
  @keyframes potionFloat {
    0%, 100% {
      transform: translateY(0px);
    }
    50% {
      transform: translateY(-10px);
    }
  }
`;
document.head.appendChild(style);

// Create UI elements
const healthBar = document.createElement('div');
healthBar.id = 'healthBar';
healthBar.style.cssText = `
  position: fixed;
  top: 20px;
  left: 20px;
  width: 200px;
  height: 30px;
  background: #333;
  border: 3px solid #fff;
  border-radius: 5px;
  overflow: hidden;
  z-index: 1000;
`;

const healthFill = document.createElement('div');
healthFill.id = 'healthFill';
healthFill.style.cssText = `
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #ff0000, #ff6666);
  transition: width 0.3s;
`;
healthBar.appendChild(healthFill);
document.body.appendChild(healthBar);

const scoreDisplay = document.createElement('div');
scoreDisplay.id = 'score';
scoreDisplay.style.cssText = `
  position: fixed;
  top: 60px;
  left: 20px;
  font-size: 24px;
  color: #fff;
  font-family: Arial, sans-serif;
  text-shadow: 2px 2px 4px #000;
  z-index: 1000;
`;
scoreDisplay.textContent = 'Score: 0';
document.body.appendChild(scoreDisplay);

const highScoreDisplay = document.createElement('div');
highScoreDisplay.id = 'highScore';
highScoreDisplay.style.cssText = `
  position: fixed;
  top: 95px;
  left: 20px;
  font-size: 20px;
  color: #ffd700;
  font-family: Arial, sans-serif;
  text-shadow: 2px 2px 4px #000;
  z-index: 1000;
`;
highScoreDisplay.textContent = 'High Score: 0';
document.body.appendChild(highScoreDisplay);

const gameOverScreen = document.createElement('div');
gameOverScreen.id = 'gameOver';
gameOverScreen.style.cssText = `
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 48px;
  color: #ff0000;
  font-family: Arial, sans-serif;
  text-shadow: 3px 3px 6px #000;
  display: none;
  z-index: 1000;
  text-align: center;
`;
gameOverScreen.innerHTML = 'GAME OVER<br><span style="font-size: 24px;">Press R to Restart</span>';
document.body.appendChild(gameOverScreen);

// Load high score from storage
async function loadHighScore() {
  try {
    const result = await window.storage.get('knight-game-highscore');
    if (result && result.value) {
      highScore = parseInt(result.value);
      highScoreDisplay.textContent = 'High Score: ' + highScore;
    }
  } catch (error) {
    highScore = 0;
  }
}

// Save high score to storage
async function saveHighScore() {
  try {
    await window.storage.set('knight-game-highscore', highScore.toString());
  } catch (error) {
    console.error('Failed to save high score:', error);
  }
}

window.addEventListener('load', () => {
  document.querySelectorAll('.enemyc').forEach(el => el.remove());
  document.querySelectorAll('.potionc').forEach(el => el.remove());
  document.querySelectorAll('.spearmanc').forEach(el => el.remove());
  document.querySelectorAll('.werewolfc').forEach(el => el.remove());
});

const enemies = [];
const spearmen = [];
const werewolves = [];
let spearmanSpawnTimer = 0;
let werewolfSpawnTimer = 0;
// === INPUT ===
function onKeyDown(e){
  if (gameOver && e.code === 'KeyR') {
    restartGame();
    return;
  }
  if (gameOver || hurt || dying) return;
  
  keys.add(e.code);
  if (e.code === 'KeyD' && !attacking){
    startAttack();
  }
}
function onKeyUp(e){
  keys.delete(e.code);
}
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

// === ATTACK ===
function startAttack(){
  if (hurt || dying) return; // Can't attack while hurt or dying
  
  attacking = true;
  attackStartedAt = performance.now();
  attackFrame = 0;
  Ritter1.src = 'img/Knight_1/Attack 2.png';
}

function attackWindowActive(now){
  const elapsed = now - attackStartedAt;
  return elapsed >= ATTACK_ACTIVE_START && elapsed <= ATTACK_ACTIVE_END;
}

function endAttack(){
  attacking = false;
  if (!hurt) {
    Ritter1.src = 'img/Knight_1/Idle.png';
  }
}

// === HURT ===
function startHurt(){
  hurt = true;
  hurtStartedAt = performance.now();
  hurtFrame = 0;
  
  // Cancel attack if active
  if (attacking) {
    attacking = false;
  }
  
  // Set both knights to hurt animation
  Ritter1.src = 'img/Knight_1/Hurt.png';
  Ritter2.src = 'img/Knight_1/Hurt.png';
  Ritter1.style.objectPosition = '0px';
  Ritter2.style.objectPosition = '0px';
}

function endHurt(){
  hurt = false;
  if (!attacking) {
    Ritter1.src = 'img/Knight_1/Walk.png';
    Ritter2.src = 'img/Knight_1/Run.png';
  }
}

// === DEATH ===
function startDeath(){
  dying = true;
  dyingStartedAt = performance.now();
  deadFrame = 0;
  Ritter1.src = 'img/Knight_1/Dead.png';
  Ritter2.src = 'img/Knight_1/Dead.png';
  Ritter1.style.objectPosition = '0px';
  Ritter2.style.objectPosition = '0px';
  Ritter1.style.visibility = 'visible';
  Ritter2.style.visibility = 'hidden';
}

function endDeath(){
  dying = false;
  gameOver = true;
  
  let gameOverText = 'GAME OVER<br>';
  gameOverText += `<span style="font-size: 32px; color: #fff;">Score: ${score}</span><br>`;
  if (score === highScore && score > 0) {
    gameOverText += `<span style="font-size: 28px; color: #ffd700;">🏆 NEW HIGH SCORE! 🏆</span><br>`;
  }
  gameOverText += '<span style="font-size: 24px;">Press R to Restart</span>';
  gameOverScreen.innerHTML = gameOverText;
  
  gameOverScreen.style.display = 'block';
}

// === ENEMIES ===
function spawnEnemy(){
  if (gameOver) return;
  
  // Count total enemies
  const totalEnemies = enemies.length + spearmen.length + werewolves.length;
  if (totalEnemies >= ENEMY_MAX) return;
  const img = document.createElement('img');
  img.className = 'enemyc';
  img.src = 'img/Skeleton_Warrior/Run+attack.png';
  img.style.position = 'absolute';
  img.style.pointerEvents = 'none';

  const minBottom = 120;
  const maxBottom = Math.max(minBottom + 50, Math.min(window.innerHeight - 250, 520));
  const bottomPos = Math.floor(minBottom + Math.random() * (maxBottom - minBottom));

  const enemy = {
    el: img,
    left: window.innerWidth + 80,
    bottom: bottomPos,
    width: FRAME_W,
    height: 200,
    speed: ENEMY_SPEED,
    frame: 0,
    alive: true,
    dying: false,
    deathStartTime: 0
  };

  img.style.left = enemy.left + 'px';
  img.style.bottom = enemy.bottom + 'px';
  img.style.objectPosition = '0px';
  document.body.appendChild(img);
  enemies.push(enemy);
}
let spawnTimer = 0;

// === SPEARMAN ENEMIES (Right to Left) ===
function spawnSpearman(){
  if (gameOver) return;
  
  // Count total enemies
  const totalEnemies = enemies.length + spearmen.length + werewolves.length;
  if (totalEnemies >= ENEMY_MAX) return;
  const img = document.createElement('img');
  img.className = 'spearmanc';
  img.src = 'Run+attack.png';
  img.style.position = 'absolute';
  img.style.pointerEvents = 'none';
  img.style.width = FRAME_W + 'px';
  img.style.height = '400px';
  img.style.objectFit = 'cover';
  img.style.objectPosition = '0px';
  img.style.transform = 'scaleX(-1)'; // Mirror the sprite

  const minBottom = 120;
  const maxBottom = Math.max(minBottom + 50, Math.min(window.innerHeight - 250, 520));
  const bottomPos = Math.floor(minBottom + Math.random() * (maxBottom - minBottom));

  const spearman = {
    el: img,
    left: window.innerWidth + 80, // Start from right side
    bottom: bottomPos,
    width: FRAME_W,
    height: 400,
    speed: SPEARMAN_SPEED,
    frame: 0,
    alive: true,
    dying: false,
    deathStartTime: 0
  };

  img.style.left = spearman.left + 'px';
  img.style.bottom = spearman.bottom + 'px';
  document.body.appendChild(img);
  spearmen.push(spearman);
}

// === WEREWOLF ENEMIES (Right to Left, Fast) ===
function spawnWerewolf(){
  if (gameOver) return;
  
  // Count total enemies
  const totalEnemies = enemies.length + spearmen.length + werewolves.length;
  if (totalEnemies >= ENEMY_MAX) return;
  
  const img = document.createElement('img');
  img.className = 'werewolfc';
  img.src = 'werewolf.png';
  img.style.position = 'absolute';
  img.style.pointerEvents = 'none';
  img.style.width = FRAME_W + 'px';
  img.style.height = '400px';
  img.style.objectFit = 'cover';
  img.style.objectPosition = '0px';
  img.style.transform = 'scaleX(-1)'; // Mirror the sprite

  const minBottom = 120;
  const maxBottom = Math.max(minBottom + 50, Math.min(window.innerHeight - 250, 520));
  const bottomPos = Math.floor(minBottom + Math.random() * (maxBottom - minBottom));

  const werewolf = {
    el: img,
    left: window.innerWidth + 80, // Start from right side
    bottom: bottomPos,
    width: FRAME_W,
    height: 400,
    speed: WEREWOLF_SPEED,
    frame: 0,
    alive: true,
    dying: false,
    deathStartTime: 0
  };

  img.style.left = werewolf.left + 'px';
  img.style.bottom = werewolf.bottom + 'px';
  document.body.appendChild(img);
  werewolves.push(werewolf);
  
  console.log('Werewolf spawned! Total werewolves:', werewolves.length);
}

// === POTION POWER-UPS ===
function spawnPotion() {
  if (gameOver) return;
  
  const img = document.createElement('img');
  img.className = 'potionc';
  img.src = 'potion.png';
  img.style.position = 'absolute';
  img.style.pointerEvents = 'none';
  img.style.width = POTION_SIZE + 'px';
  img.style.height = POTION_SIZE + 'px';

  const minBottom = 150;
  const maxBottom = Math.max(minBottom + 50, Math.min(window.innerHeight - 250, 500));
  const bottomPos = Math.floor(minBottom + Math.random() * (maxBottom - minBottom));
  const leftPos = Math.floor(200 + Math.random() * (window.innerWidth - 400));

  const potion = {
    el: img,
    left: leftPos,
    bottom: bottomPos,
    collected: false,
    spawnTime: performance.now()
  };

  img.style.left = potion.left + 'px';
  img.style.bottom = potion.bottom + 'px';
  document.body.appendChild(img);
  potions.push(potion);
}

function collectPotion(potion) {
  potion.collected = true;
  
  potion.el.style.transition = 'transform 0.3s, opacity 0.3s';
  potion.el.style.transform = 'scale(1.5)';
  potion.el.style.opacity = '0';
  
  const oldHealth = playerHealth;
  updateHealth(POTION_HEAL_AMOUNT);
  const actualHeal = playerHealth - oldHealth;
  
  showHealText(potion.left + POTION_SIZE / 2, potion.bottom + POTION_SIZE, actualHeal);
  
  setTimeout(() => {
    potion.el.remove();
    const idx = potions.indexOf(potion);
    if (idx > -1) potions.splice(idx, 1);
  }, 300);
}

function showHealText(x, y, amount) {
  const healText = document.createElement('div');
  healText.textContent = '+' + amount + ' HP';
  healText.style.cssText = `
    position: absolute;
    left: ${x}px;
    bottom: ${y}px;
    font-size: 24px;
    font-weight: bold;
    color: #00ff00;
    font-family: Arial, sans-serif;
    text-shadow: 2px 2px 4px #000;
    pointer-events: none;
    z-index: 1000;
    animation: floatUp 1s ease-out forwards;
  `;
  
  document.body.appendChild(healText);
  setTimeout(() => healText.remove(), 1000);
}

// === GAME MANAGEMENT ===
function updateHealth(amount) {
  playerHealth = Math.max(0, Math.min(PLAYER_MAX_HEALTH, playerHealth + amount));
  const healthPercent = (playerHealth / PLAYER_MAX_HEALTH) * 100;
  healthFill.style.width = healthPercent + '%';
  
  if (playerHealth <= 0 && !dying && !gameOver) {
    hurt = false;
    attacking = false;
    startDeath();
    return true;
  }
  return false;
}

function updateScore(points) {
  score += points;
  scoreDisplay.textContent = 'Score: ' + score;
  
  if (score > highScore) {
    highScore = score;
    highScoreDisplay.textContent = 'High Score: ' + highScore;
    highScoreDisplay.style.color = '#00ff00';
    saveHighScore();
  }
}

function restartGame() {
  gameOver = false;
  dying = false;
  hurt = false;
  attacking = false;
  playerHealth = PLAYER_MAX_HEALTH;
  score = 0;
  enemiesKilled = 0;
  left = 100;
  bottom = 250;
  lastDamageTime = 0;
  
  updateHealth(0);
  updateScore(0);
  gameOverScreen.style.display = 'none';
  
  highScoreDisplay.style.color = '#ffd700';
  
  enemies.forEach(e => e.el.remove());
  enemies.length = 0;
  
  spearmen.forEach(s => s.el.remove());
  spearmen.length = 0;
  spearmanSpawnTimer = 0;
  
  werewolves.forEach(w => w.el.remove());
  werewolves.length = 0;
  werewolfSpawnTimer = 0;
  
  potions.forEach(p => p.el.remove());
  potions.length = 0;
  potionSpawnTimer = 0;
  
  spawnTimer = 0;
  
  Ritter1.src = 'img/Knight_1/Walk.png';
  Ritter2.src = 'img/Knight_1/Run.png';
  Ritter1.style.objectPosition = '0px';
  Ritter2.style.objectPosition = '0px';
  Ritter1.style.visibility = 'visible';
  Ritter2.style.visibility = 'hidden';
  
  setTimeout(spawnEnemy, 600);
}

function killEnemy(enemy) {
  enemy.dying = true;
  enemy.deathStartTime = performance.now();
  enemy.deathFrame = 0;
  enemy.el.src = 'img/Skeleton_Warrior/Dead.png';
  enemy.el.style.objectPosition = '0px';
  updateScore(100);
  enemiesKilled++;
}

function killSpearman(spearman) {
  spearman.dying = true;
  spearman.deathStartTime = performance.now();
  spearman.deathFrame = 0;
  spearman.el.src = 'Dead.png';
  spearman.el.style.objectPosition = '0px';
  updateScore(100);
  enemiesKilled++;
}

function killWerewolf(werewolf) {
  werewolf.dying = true;
  werewolf.deathStartTime = performance.now();
  werewolf.deathFrame = 0;
  werewolf.el.src = 'Werwolftot.png';
  werewolf.el.style.objectPosition = '0px';
  werewolf.el.style.transform = 'scaleX(-1)'; // Keep mirrored
  updateScore(150); // More points for faster enemy
  enemiesKilled++;
  console.log('Werewolf killed! Death animation started.');
}

// Calculate spawn interval based on enemies killed
function getEnemySpawnInterval() {
  const reduction = Math.floor(enemiesKilled / 5) * 1000; // Reduce by 1 second every 5 kills
  return Math.max(ENEMY_SPAWN_INTERVAL_MIN, ENEMY_SPAWN_INTERVAL_BASE - reduction);
}

function getSpearmanSpawnInterval() {
  const reduction = Math.floor(enemiesKilled / 5) * 1000; // Reduce by 1 second every 5 kills
  return Math.max(SPEARMAN_SPAWN_INTERVAL_MIN, SPEARMAN_SPAWN_INTERVAL_BASE - reduction);
}

function getWerewolfSpawnInterval() {
  const reduction = Math.floor(enemiesKilled / 5) * 1000; // Reduce by 1 second every 5 kills
  return Math.max(WEREWOLF_SPAWN_INTERVAL_MIN, WEREWOLF_SPAWN_INTERVAL_BASE - reduction);
}

// === UTILS ===
function clamp(v, min, max){ return v < min ? min : (v > max ? max : v); }
function rectsOverlap(a, b){
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function getKnightRect(){
  return { x: left + 40, y: bottom, w: 80, h: 180 };
}
function getKnightHitbox(){
  const k = getKnightRect();
  const hx = facing === 1 ? k.x + k.w : k.x - HITBOX_W;
  const hy = k.y + (k.h - HITBOX_H) * 0.5;
  return { x: hx, y: hy, w: HITBOX_W, h: HITBOX_H };
}

function addScreenShake(intensity) {
  shakeIntensity = intensity;
  shakeDecay = intensity * 0.9;
}

function updateScreenShake(dt) {
  if (shakeIntensity > 0.1) {
    const shakeX = (Math.random() - 0.5) * shakeIntensity;
    const shakeY = (Math.random() - 0.5) * shakeIntensity;
    document.body.style.transform = `translate(${shakeX}px, ${shakeY}px)`;
    shakeIntensity *= (1 - shakeDecay * dt * 10);
  } else {
    document.body.style.transform = '';
    shakeIntensity = 0;
  }
}

// === MAIN LOOP ===
let last = performance.now();
function loop(now){
  if (gameOver) {
    requestAnimationFrame(loop);
    return;
  }
  
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  updateScreenShake(dt);

  if (dying) {
    const elapsed = now - dyingStartedAt;
    if (elapsed >= (deadFrame + 1) * (DEAD_DURATION / KNIGHT_DEAD_FRAMES)){
      deadFrame = Math.min(deadFrame + 1, KNIGHT_DEAD_FRAMES - 1);
      Ritter1.style.objectPosition = `-${deadFrame * FRAME_W}px`;
      Ritter2.style.objectPosition = `-${deadFrame * FRAME_W}px`;
    }
    if (elapsed >= DEAD_DURATION){
      endDeath();
    }
    requestAnimationFrame(loop);
    return;
  }

  spawnTimer += dt * 1000;
  const currentEnemyInterval = getEnemySpawnInterval();
  if (spawnTimer >= currentEnemyInterval){
    spawnTimer = 0;
    spawnEnemy();
  }

  // Spearman spawn timer
  spearmanSpawnTimer += dt * 1000;
  const currentSpearmanInterval = getSpearmanSpawnInterval();
  if (spearmanSpawnTimer >= currentSpearmanInterval){
    spearmanSpawnTimer = 0;
    spawnSpearman();
  }

  // Werewolf spawn timer
  werewolfSpawnTimer += dt * 1000;
  const currentWerewolfInterval = getWerewolfSpawnInterval();
  if (werewolfSpawnTimer >= currentWerewolfInterval){
    werewolfSpawnTimer = 0;
    spawnWerewolf();
  }

  // Potion spawn timer
  potionSpawnTimer += dt * 1000;
  if (potionSpawnTimer >= POTION_SPAWN_INTERVAL) {
    potionSpawnTimer = 0;
    spawnPotion();
  }

  const up = keys.has('ArrowUp');
  const down = keys.has('ArrowDown');
  const leftKey = keys.has('ArrowLeft');
  const rightKey = keys.has('ArrowRight');
  const sprint = keys.has('ControlLeft') || keys.has('ControlRight');

  vx = (rightKey ? 1 : 0) - (leftKey ? 1 : 0);
  vy = (up ? 1 : 0) - (down ? 1 : 0);

  if (vx !== 0 && vy !== 0){
    const inv = 1 / Math.sqrt(2);
    vx *= inv; vy *= inv;
  }

  if (rightKey && !leftKey) facing = 1;
  else if (leftKey && !rightKey) facing = -1;

  const speed = sprint ? SPEED_SPRINT : SPEED_WALK;
  left += vx * speed * dt;
  bottom += vy * speed * dt;

  const margin = 10;
  const groundMin = 100;
  left = clamp(left, margin, window.innerWidth - FRAME_W - margin);
  bottom = clamp(bottom, groundMin, window.innerHeight - 200);

  Ritter1.style.visibility = sprint ? 'hidden' : 'visible';
  Ritter2.style.visibility = sprint ? 'visible' : 'hidden';

  Ritter1.style.left = left + 'px';
  Ritter1.style.bottom = bottom + 'px';
  Ritter2.style.left = left + 'px';
  Ritter2.style.bottom = bottom + 'px';

  const moving = vx !== 0 || vy !== 0;

  if (hurt){
    const elapsed = now - hurtStartedAt;
    if (elapsed >= (hurtFrame + 1) * (HURT_DURATION / KNIGHT_HURT_FRAMES)){
      hurtFrame = Math.min(hurtFrame + 1, KNIGHT_HURT_FRAMES - 1);
      Ritter1.style.objectPosition = `-${hurtFrame * FRAME_W}px`;
      Ritter2.style.objectPosition = `-${hurtFrame * FRAME_W}px`;
    }
    if (elapsed >= HURT_DURATION){
      endHurt();
    }
  } else if (attacking){
    const elapsed = now - attackStartedAt;
    if (elapsed >= (attackFrame + 1) * (ATTACK_DURATION / KNIGHT_ATTACK_FRAMES)){
      attackFrame = Math.min(attackFrame + 1, KNIGHT_ATTACK_FRAMES - 1);
      Ritter1.style.objectPosition = `-${attackFrame * FRAME_W}px`;
    }
    if (attackWindowActive(now)){
      const hb = getKnightHitbox();
      for (let i = enemies.length - 1; i >= 0; i--){
        const e = enemies[i];
        if (!e.alive || e.dying) continue;
        const er = { x: e.left + 40, y: e.bottom, w: 100, h: 170 };
        if (rectsOverlap(hb, er)){
          killEnemy(e);
        }
      }
      // Check spearman hits
      for (let i = spearmen.length - 1; i >= 0; i--){
        const s = spearmen[i];
        if (!s.alive || s.dying) continue;
        const sr = { x: s.left + 40, y: s.bottom, w: 100, h: 170 };
        if (rectsOverlap(hb, sr)){
          killSpearman(s);
        }
      }
      // Check werewolf hits
      for (let i = werewolves.length - 1; i >= 0; i--){
        const w = werewolves[i];
        if (!w.alive || w.dying) continue;
        const wr = { x: w.left + 40, y: w.bottom, w: 100, h: 170 };
        if (rectsOverlap(hb, wr)){
          killWerewolf(w);
        }
      }
    }
    if (elapsed >= ATTACK_DURATION){
      endAttack();
    }
  } else if (moving) {
    const advance = 12 * dt;
    if (sprint){
      // Switch to run animation
      if (Ritter2.src.indexOf('Run.png') === -1) {
        Ritter2.src = 'img/Knight_1/Run.png';
      }
      runFrame = (runFrame + advance) % KNIGHT_RUN_FRAMES;
      Ritter2.style.objectPosition = `-${Math.floor(runFrame) * FRAME_W}px`;
    } else {
      // Switch to walk animation
      if (Ritter1.src.indexOf('Walk.png') === -1) {
        Ritter1.src = 'img/Knight_1/Walk.png';
      }
      walkFrame = (walkFrame + advance) % KNIGHT_WALK_FRAMES;
      Ritter1.style.objectPosition = `-${Math.floor(walkFrame) * FRAME_W}px`;
    }
  } else {
    // IDLE - not moving, not attacking, not hurt
    const advance = 8 * dt;
    idleFrame = (idleFrame + advance) % KNIGHT_IDLE_FRAMES;
    
    // Switch to idle animation for both sprites
    if (Ritter1.src.indexOf('Idle.png') === -1) {
      Ritter1.src = 'img/Knight_1/Idle.png';
      Ritter1.style.objectPosition = '0px';
      idleFrame = 0;
    }
    if (Ritter2.src.indexOf('Idle.png') === -1) {
      Ritter2.src = 'img/Knight_1/Idle.png';
      Ritter2.style.objectPosition = '0px';
      idleFrame = 0;
    }
    
    Ritter1.style.objectPosition = `-${Math.floor(idleFrame) * FRAME_W}px`;
    Ritter2.style.objectPosition = `-${Math.floor(idleFrame) * FRAME_W}px`;
  }

  const scaleX = '1';
  Ritter1.style.transform = `scaleX(${scaleX})`;
  Ritter2.style.transform = `scaleX(${scaleX})`;
  Ritter1.style.transformOrigin = 'center';
  Ritter2.style.transformOrigin = 'center';

  // Update potions
  for (let i = potions.length - 1; i >= 0; i--) {
    const p = potions[i];
    if (p.collected) continue;

    const k = getKnightRect();
    const pr = {
      x: p.left,
      y: p.bottom,
      w: POTION_SIZE,
      h: POTION_SIZE
    };

    if (rectsOverlap(k, pr) && playerHealth < PLAYER_MAX_HEALTH) {
      collectPotion(p);
    }
  }

  enemyAnimFrame = (enemyAnimFrame + 12 * dt) % ENEMY_FRAME_COUNT;
  for (let i = enemies.length - 1; i >= 0; i--){
    const e = enemies[i];
    if (!e.alive){
      enemies.splice(i, 1);
      continue;
    }

    if (e.dying) {
      const elapsed = now - e.deathStartTime;
      const frameTime = ENEMY_DEATH_DURATION / ENEMY_DEATH_FRAMES;
      
      if (elapsed >= (e.deathFrame + 1) * frameTime){
        e.deathFrame = Math.min(e.deathFrame + 1, ENEMY_DEATH_FRAMES - 1);
        e.el.style.objectPosition = `-${e.deathFrame * FRAME_W}px`;
      }
      
      if (elapsed >= ENEMY_DEATH_DURATION){
        e.alive = false;
        e.el.remove();
      }
      continue;
    }

    e.left -= e.speed * dt;
    e.el.style.left = e.left + 'px';
    e.el.style.bottom = e.bottom + 'px';
    e.el.style.objectPosition = `-${Math.floor(enemyAnimFrame) * FRAME_W}px`;

    const k = getKnightRect();
    const er = { x: e.left + 40, y: e.bottom, w: 100, h: 170 };
    if (rectsOverlap(k, er)){
      if (now - lastDamageTime > DAMAGE_COOLDOWN && !hurt && !dying) {
        const died = updateHealth(-ENEMY_DAMAGE);
        lastDamageTime = now;
        
        if (!died) {
          startHurt();
          left = clamp(left + facing * -80, margin, window.innerWidth - FRAME_W - margin);
        }
      }
    }

    if (e.left < -FRAME_W - 20){
      e.el.remove();
      enemies.splice(i, 1);
    }
  }

  // Update spearmen (move right to left)
  let spearmanAnimFrame = (enemyAnimFrame * SPEARMAN_FRAME_COUNT / ENEMY_FRAME_COUNT) % SPEARMAN_FRAME_COUNT;
  for (let i = spearmen.length - 1; i >= 0; i--){
    const s = spearmen[i];
    if (!s.alive){
      spearmen.splice(i, 1);
      continue;
    }

    if (s.dying) {
      const elapsed = now - s.deathStartTime;
      const frameTime = SPEARMAN_DEATH_DURATION / SPEARMAN_DEATH_FRAMES;
      
      if (elapsed >= (s.deathFrame + 1) * frameTime){
        s.deathFrame = Math.min(s.deathFrame + 1, SPEARMAN_DEATH_FRAMES - 1);
        s.el.style.objectPosition = `-${s.deathFrame * FRAME_W}px`;
      }
      
      if (elapsed >= SPEARMAN_DEATH_DURATION){
        s.alive = false;
        s.el.remove();
      }
      continue;
    }

    s.left -= s.speed * dt; // Move left
    s.el.style.left = s.left + 'px';
    s.el.style.bottom = s.bottom + 'px';
    s.el.style.objectPosition = `-${Math.floor(spearmanAnimFrame) * FRAME_W}px`;

    const k = getKnightRect();
    const sr = { x: s.left + 40, y: s.bottom, w: 100, h: 170 };
    if (rectsOverlap(k, sr)){
      if (now - lastDamageTime > DAMAGE_COOLDOWN && !hurt && !dying) {
        const died = updateHealth(-ENEMY_DAMAGE);
        lastDamageTime = now;
        
        if (!died) {
          startHurt();
          left = clamp(left + facing * -80, margin, window.innerWidth - FRAME_W - margin);
        }
      }
    }

    if (s.left < -FRAME_W - 20){
      s.el.remove();
      spearmen.splice(i, 1);
    }
  }

  // Update werewolves (move right to left, FAST)
  for (let i = werewolves.length - 1; i >= 0; i--){
    const w = werewolves[i];
    if (!w.alive){
      werewolves.splice(i, 1);
      continue;
    }

    if (w.dying) {
      const elapsed = now - w.deathStartTime;
      const frameTime = WEREWOLF_DEATH_DURATION / WEREWOLF_DEATH_FRAMES;
      
      if (elapsed >= (w.deathFrame + 1) * frameTime && w.deathFrame < WEREWOLF_DEATH_FRAMES - 1){
        w.deathFrame++;
        w.el.style.objectPosition = `-${w.deathFrame * FRAME_W}px`;
      }
      
      if (elapsed >= WEREWOLF_DEATH_DURATION){
        w.alive = false;
        w.el.remove();
      }
      continue;
    }

    w.left -= w.speed * dt; // Move left (fast!)
    w.el.style.left = w.left + 'px';
    w.el.style.bottom = w.bottom + 'px';
    const werewolfFrame = Math.floor(enemyAnimFrame) % WEREWOLF_FRAME_COUNT;
    w.el.style.objectPosition = `-${werewolfFrame * FRAME_W}px`;

    const k = getKnightRect();
    const wr = { x: w.left + 40, y: w.bottom, w: 100, h: 170 };
    if (rectsOverlap(k, wr)){
      if (now - lastDamageTime > DAMAGE_COOLDOWN && !hurt && !dying) {
        const died = updateHealth(-ENEMY_DAMAGE);
        lastDamageTime = now;
        
        if (!died) {
          startHurt();
          left = clamp(left + facing * -80, margin, window.innerWidth - FRAME_W - margin);
        }
      }
    }

    if (w.left < -FRAME_W - 20){
      w.el.remove();
      werewolves.splice(i, 1);
    }
  }

  requestAnimationFrame(loop);
}

function initSprites(){
  for (const el of [Ritter1, Ritter2]){
    el.style.position = 'absolute';
    el.style.left = left + 'px';
    el.style.bottom = bottom + 'px';
    el.style.pointerEvents = 'none';
    el.draggable = false;
  }
  Ritter1.src = 'img/Knight_1/Walk.png';
  Ritter2.src = 'img/Knight_1/Run.png';

  document.querySelectorAll('.enemyc').forEach(el => el.remove());
  document.querySelectorAll('.potionc').forEach(el => el.remove());
}

initSprites();
loadHighScore();
requestAnimationFrame(loop);
setTimeout(spawnEnemy, 600);
setTimeout(spawnSpearman, 800);
setTimeout(spawnWerewolf, 1200);