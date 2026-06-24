const SCREEN_WIDTH = 800;
const SCREEN_HEIGHT = 480;
const GRAVITY = 0.09;
const ALIVE = 0;
const CURSOR_DEATH = 1;
const HOLE_DEATH = 2;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const loadingEl = document.getElementById('loading');

const mouse = { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 };

const images = {};
const sounds = {};

let gameRunning = true;
let mainMenu = true;
let startTime = 0;
let playedDeathSfx = false;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function loadSound(src) {
  const audio = new Audio(src);
  audio.preload = 'auto';
  return audio;
}

function playSound(name) {
  const sound = sounds[name];
  if (!sound) return;
  const clone = sound.cloneNode();
  clone.volume = 0.6;
  clone.play().catch(() => {});
}

function getMousePos(evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (evt.clientX - rect.left) * scaleX,
    y: (evt.clientY - rect.top) * scaleY
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

class GroundTile {
  constructor(index) {
    this.x = index * 64;
    this.y = SCREEN_HEIGHT - 64;
    this.status = 1;
  }

  getStatus() {
    return this.status;
  }

  setStatus(status) {
    this.status = status;
  }
}

class Ground {
  constructor() {
    this.groundTiles = [];
    for (let i = 0; i < 14; i++) {
      this.groundTiles.push(new GroundTile(i));
    }
    this.lastStatus = 1;
    this.holeCount = 0;
  }

  getTile(index) {
    return this.groundTiles[index];
  }

  getStatus(index) {
    return this.groundTiles[index].getStatus();
  }

  getLength() {
    return this.groundTiles.length;
  }

  isTileBelow(x, width) {
    for (let i = 0; i < this.getLength(); i++) {
      const tile = this.groundTiles[i];
      switch (this.getStatus(i)) {
        case 0:
          if (x + width > tile.x + 24 && x < tile.x + 64) return true;
          break;
        case 1:
          if (x + width > tile.x && x < tile.x + 64) return true;
          break;
        case 2:
          if (x + width > tile.x && x < tile.x + 40) return true;
          break;
      }
    }
    return false;
  }

  reset() {
    for (let i = 0; i < 14; i++) {
      this.groundTiles[i].setStatus(1);
      this.groundTiles[i].x = i * 64;
    }
    this.lastStatus = 1;
    this.holeCount = 0;
  }

  update(score) {
    for (let i = 0; i < this.getLength(); i++) {
      const tile = this.groundTiles[i];
      tile.x -= 1;
      if (tile.x + 64 < 0) {
        tile.x = 64 * (this.getLength() - 1) - 1;
        switch (this.lastStatus) {
          case 0:
            tile.setStatus(1);
            this.lastStatus = 1;
            this.holeCount = 0;
            break;
          case 1: {
            const randomInt = (Math.random() * 2 | 0) + 1;
            tile.setStatus(randomInt);
            this.lastStatus = randomInt;
            this.holeCount = 0;
            break;
          }
          case 2:
            tile.setStatus(3);
            this.lastStatus = 3;
            this.holeCount = 0;
            break;
          case 3: {
            let randomInt = Math.random() < 0.5 ? 3 : 0;
            if (randomInt === 3) {
              this.holeCount++;
            } else {
              this.holeCount = 0;
            }
            if ((this.holeCount > 4 && score > 99) || (this.holeCount > 3 && score < 100)) {
              randomInt = 0;
              this.holeCount = 0;
            }
            tile.setStatus(randomInt);
            this.lastStatus = randomInt;
            break;
          }
        }
      }
    }
  }
}

class Player {
  constructor() {
    this.reset();
    this.highscore = parseInt(localStorage.getItem('cursorCustodianBest') || '0', 10);
    this.width = images.player0.width;
    this.height = images.player0.height;
    this.animOffsetsX = [0, 0, 0, 0, 0];
    this.animOffsetsY = [0, 0, 0, 0, 0];
  }

  distanceFromCursor() {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    return Math.hypot(cx - mouse.x, cy - mouse.y);
  }

  jump() {
    const dist = this.distanceFromCursor();
    if (dist < 100 && this.grounded) {
      this.velocityY = -(1 / dist * 200);
      this.grounded = false;
      return true;
    }
    return false;
  }

  animEyes() {
    this.animOffsetsX[0] = clamp(mouse.x - this.x - this.width / 2, -2.5, 2.5);
    this.animOffsetsY[0] = clamp(mouse.y - this.y - this.height / 2 + 15, -2.5, 2.5);
  }

  update(ground) {
    this.timer++;
    this.score = Math.floor(this.timer / 50);
    if (this.score > this.highscore) {
      this.highscore = this.score;
      localStorage.setItem('cursorCustodianBest', String(this.highscore));
    }

    this.x -= 1;
    this.animEyes();
    this.animOffsetsY[3] = 0;
    this.animOffsetsY[4] = 0;

    const dist = this.distanceFromCursor();
    if (dist < 100) {
      const t = performance.now();
      this.animOffsetsY[3] = Math.sin(t / 50) * this.velocityX - 2;
      this.animOffsetsY[4] = -Math.sin(t / 50) * this.velocityX - 2;
      if (mouse.x < this.x) {
        this.velocityX = (1 / dist) * 100;
      } else if (mouse.x > this.x + this.width) {
        this.velocityX = (1 / dist) * -100;
      } else {
        this.velocityX = 0;
        if (mouse.y > this.y && mouse.y < this.y + this.height) {
          this.dead = CURSOR_DEATH;
        }
      }
    } else {
      this.velocityX = 0;
    }
    this.x += this.velocityX;

    this.y += this.velocityY;
    if (ground.isTileBelow(this.x, this.width)) {
      if (this.y + this.height < SCREEN_HEIGHT - 64) {
        this.velocityY += GRAVITY;
        this.grounded = false;
      } else if (this.y < SCREEN_HEIGHT - this.height - 64 + 20) {
        this.y = SCREEN_HEIGHT - this.height - 64;
        this.grounded = true;
      }
    } else {
      this.velocityY += GRAVITY;
      this.grounded = false;
      if (this.y > SCREEN_HEIGHT) {
        this.dead = HOLE_DEATH;
      }
    }
  }

  isDead() {
    return this.dead;
  }

  getScoreInt() {
    return this.score;
  }

  reset() {
    this.width = images.player0.width;
    this.height = images.player0.height;
    this.x = SCREEN_WIDTH / 2 - this.width / 2;
    this.y = SCREEN_HEIGHT - this.height - 64;
    this.score = 0;
    this.timer = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    this.dead = ALIVE;
    this.grounded = true;
    this.animOffsetsX = [0, 0, 0, 0, 0];
    this.animOffsetsY = [0, 0, 0, 0, 0];
  }
}

const groundTexKeys = ['groundLeft', 'groundCenter', 'groundRight', 'groundHole'];
const playerTexKeys = ['player0', 'player1', 'player2', 'player3', 'player4'];

let player;
let ground;

function drawText(text, x, y, size, color, outline = false) {
  ctx.font = `bold ${size}px Cocogoose, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (outline) {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawTextCenter(text, offsetX, offsetY, size, color) {
  ctx.font = `bold ${size}px Cocogoose, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, SCREEN_WIDTH / 2 + offsetX, SCREEN_HEIGHT / 2 + offsetY);
}

function renderPlayer() {
  for (let i = playerTexKeys.length - 1; i >= 0; i--) {
    const img = images[playerTexKeys[i]];
    ctx.drawImage(
      img,
      player.x + player.animOffsetsX[i],
      player.y + player.animOffsetsY[i]
    );
  }
}

function renderGround() {
  for (let i = 0; i < ground.getLength(); i++) {
    const tile = ground.getTile(i);
    const img = images[groundTexKeys[tile.getStatus()]];
    ctx.drawImage(img, tile.x, tile.y);
  }
}

function gameLoop() {
  if (!gameRunning) return;

  if (mainMenu) {
    const elapsed = performance.now() - startTime;
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    if (elapsed < 2500) {
      drawTextCenter('FinalBoss', 0, Math.sin(elapsed / 100) * 2 - 4, 24, '#fff');
    } else {
      const logo = images.logo;
      ctx.drawImage(logo, SCREEN_WIDTH / 2 - 234, SCREEN_HEIGHT / 2 - 94 - 30);
      drawTextCenter('Click to start', 0, 90 + Math.sin(elapsed / 100) * 2, 24, '#fff');
      renderGround();
    }
  } else {
    if (player.isDead() !== CURSOR_DEATH) {
      ground.update(player.getScoreInt());
    }

    if (player.isDead() === ALIVE) {
      player.update(ground);
    } else if (!playedDeathSfx) {
      playSound(player.isDead() === CURSOR_DEATH ? 'hit' : 'fall');
      playedDeathSfx = true;
    }

    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    renderPlayer();
    renderGround();

    ctx.drawImage(images.arrow, 25, 30);
    drawText(`DISTANCE: ${player.score}`, 65, 23, 32, '#fff', true);
    ctx.drawImage(images.highscoreBox, 0, 65);
    drawText(`BEST: ${player.highscore}`, 65, 64, 16, '#fff');

    if (player.isDead() !== ALIVE) {
      ctx.drawImage(images.deathOverlay, 0, 0);
      if (player.isDead() === CURSOR_DEATH) {
        drawTextCenter('The cursor is deadly to the player...', 0, -24, 24, '#fff');
      } else {
        drawTextCenter('The hole had no bottom...', 0, -24, 24, '#fff');
      }
      drawTextCenter('Click to retry.', 0, 12, 16, '#fff');
    }
  }

  requestAnimationFrame(gameLoop);
}

canvas.addEventListener('mousemove', (e) => {
  const pos = getMousePos(e);
  mouse.x = pos.x;
  mouse.y = pos.y;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  const elapsed = performance.now() - startTime;

  if (mainMenu) {
    if (elapsed > 2500) {
      mainMenu = false;
      playSound('click');
    }
    return;
  }

  if (player.isDead() === ALIVE) {
    if (player.jump()) {
      playSound('jump');
    }
  } else {
    playSound('click');
    player.reset();
    ground.reset();
    playedDeathSfx = false;
  }
});

async function init() {
  try {
    const [
      player0, player1, player2, player3, player4,
      groundLeft, groundCenter, groundRight, groundHole,
      arrow, highscoreBox, deathOverlay, logo
    ] = await Promise.all([
      loadImage('res/textures/player/player_0.png'),
      loadImage('res/textures/player/player_1.png'),
      loadImage('res/textures/player/player_2.png'),
      loadImage('res/textures/player/player_3.png'),
      loadImage('res/textures/player/player_4.png'),
      loadImage('res/textures/ground/left.png'),
      loadImage('res/textures/ground/center.png'),
      loadImage('res/textures/ground/right.png'),
      loadImage('res/textures/ground/hole.png'),
      loadImage('res/textures/arrow.png'),
      loadImage('res/textures/highscore_box.png'),
      loadImage('res/textures/death_overlay.png'),
      loadImage('res/textures/logo.png')
    ]);

    Object.assign(images, {
      player0, player1, player2, player3, player4,
      groundLeft, groundCenter, groundRight, groundHole,
      arrow, highscoreBox, deathOverlay, logo
    });

    sounds.jump = loadSound('res/sounds/jump.wav');
    sounds.fall = loadSound('res/sounds/fall.wav');
    sounds.hit = loadSound('res/sounds/hit.wav');
    sounds.click = loadSound('res/sounds/click.wav');

    const font = new FontFace('Cocogoose', 'url(res/fonts/cocogoose.ttf)');
    await font.load();
    document.fonts.add(font);

    player = new Player();
    ground = new Ground();
    startTime = performance.now();
    loadingEl.classList.add('hidden');
    requestAnimationFrame(gameLoop);
  } catch (err) {
    loadingEl.textContent = 'Failed to load game assets.';
    console.error(err);
  }
}

init();
