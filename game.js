const GRID_SIZE = 20;
const CELL_SIZE = 32;
const SPEEDS = { chill: 180, classic: 130, fast: 85 };
const elements = {
  score: document.querySelector('#score'),
  best: document.querySelector('#best'),
  status: document.querySelector('#status-label'),
  overlay: document.querySelector('#overlay'),
  kicker: document.querySelector('#overlay-kicker'),
  title: document.querySelector('#overlay-title'),
  description: document.querySelector('#overlay-description'),
  start: document.querySelector('#start-button'),
  pause: document.querySelector('#pause-button'),
  restart: document.querySelector('#restart-button')
};

if (window.lucide) lucide.createIcons();

let bestScore = 0;
try { bestScore = Number(localStorage.getItem('snake-club-best')) || 0; } catch (error) { /* Storage is optional. */ }
elements.best.textContent = String(bestScore).padStart(2, '0');

class SnakeScene extends Phaser.Scene {
  constructor() {
    super('snake');
    this.speed = 'classic';
    this.state = 'ready';
  }

  create() {
    this.graphics = this.add.graphics();
    this.resetBoard();
    this.input.keyboard.on('keydown', (event) => {
      const directions = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
      if (directions[event.key]) {
        event.preventDefault();
        this.turn(directions[event.key]);
      } else if (event.code === 'Space') {
        event.preventDefault();
        this.togglePause();
      }
    });
    let touchStart;
    this.input.on('pointerdown', (pointer) => { touchStart = { x: pointer.x, y: pointer.y }; });
    this.input.on('pointerup', (pointer) => {
      if (!touchStart) return;
      const deltaX = pointer.x - touchStart.x;
      const deltaY = pointer.y - touchStart.y;
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) > 20) {
        this.turn(Math.abs(deltaX) > Math.abs(deltaY) ? (deltaX > 0 ? 'right' : 'left') : (deltaY > 0 ? 'down' : 'up'));
      }
      touchStart = null;
    });
  }

  resetBoard() {
    this.snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.turned = false;
    this.score = 0;
    this.elapsed = 0;
    this.placeFood();
    this.updateScore();
    this.drawBoard();
  }

  startGame() {
    this.resetBoard();
    this.state = 'playing';
    elements.overlay.classList.add('hidden');
    elements.status.textContent = 'GAME IN PROGRESS';
    elements.pause.disabled = false;
    this.updatePauseButton();
  }

  turn(name) {
    if (this.state !== 'playing' || this.turned) return;
    const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const next = directions[name];
    if (next.x === -this.direction.x && next.y === -this.direction.y) return;
    this.nextDirection = next;
    this.turned = true;
  }

  update(time, delta) {
    if (this.state !== 'playing') return;
    this.elapsed += delta;
    if (this.elapsed < SPEEDS[this.speed]) return;
    this.elapsed = 0;
    this.direction = this.nextDirection;
    this.turned = false;
    const head = { x: this.snake[0].x + this.direction.x, y: this.snake[0].y + this.direction.y };
    const eating = head.x === this.food.x && head.y === this.food.y;
    const body = eating ? this.snake : this.snake.slice(0, -1);
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE || body.some((part) => part.x === head.x && part.y === head.y)) {
      this.endGame(false);
      return;
    }
    this.snake.unshift(head);
    if (eating) {
      this.score += 1;
      this.updateScore();
      if (this.snake.length === GRID_SIZE * GRID_SIZE) {
        this.drawBoard();
        this.endGame(true);
        return;
      }
      this.placeFood();
    } else {
      this.snake.pop();
    }
    this.drawBoard();
  }

  placeFood() {
    const empty = [];
    for (let y = 0; y < GRID_SIZE; y += 1) {
      for (let x = 0; x < GRID_SIZE; x += 1) {
        if (!this.snake.some((part) => part.x === x && part.y === y)) empty.push({ x, y });
      }
    }
    this.food = Phaser.Utils.Array.GetRandom(empty);
  }

  updateScore() {
    elements.score.textContent = String(this.score).padStart(2, '0');
    if (this.score > bestScore) {
      bestScore = this.score;
      elements.best.textContent = String(bestScore).padStart(2, '0');
      try { localStorage.setItem('snake-club-best', String(bestScore)); } catch (error) { /* Storage is optional. */ }
    }
  }

  drawBoard() {
    const graphics = this.graphics;
    graphics.clear();
    for (let y = 0; y < GRID_SIZE; y += 1) {
      for (let x = 0; x < GRID_SIZE; x += 1) {
        graphics.fillStyle((x + y) % 2 ? 0x204b3c : 0x224f40);
        graphics.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      }
    }
    if (this.food) {
      const foodX = this.food.x * CELL_SIZE + CELL_SIZE / 2;
      const foodY = this.food.y * CELL_SIZE + CELL_SIZE / 2;
      graphics.fillStyle(0xff806d);
      graphics.fillCircle(foodX, foodY + 2, 11);
      graphics.fillStyle(0xbde76c);
      graphics.fillRoundedRect(foodX + 1, foodY - 13, 8, 5, 3);
    }
    this.snake.forEach((part, index) => {
      graphics.fillStyle(index === 0 ? 0xe4fa81 : 0xc5eb69);
      graphics.fillRoundedRect(part.x * CELL_SIZE + 1, part.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2, 8);
    });
    const head = this.snake[0];
    const centerX = head.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = head.y * CELL_SIZE + CELL_SIZE / 2;
    const forwardX = this.direction.x * 6;
    const forwardY = this.direction.y * 6;
    const sideX = this.direction.y * 6;
    const sideY = this.direction.x * 6;
    graphics.fillStyle(0x173c32);
    graphics.fillCircle(centerX + forwardX + sideX, centerY + forwardY + sideY, 2.5);
    graphics.fillCircle(centerX + forwardX - sideX, centerY + forwardY - sideY, 2.5);
  }

  togglePause() {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this.state = this.state === 'playing' ? 'paused' : 'playing';
    elements.status.textContent = this.state === 'paused' ? 'GAME PAUSED' : 'GAME IN PROGRESS';
    if (this.state === 'paused') this.showOverlay('TAKE YOUR TIME', 'Taking a breather?', 'Your game is right where you left it.', 'Resume game');
    else elements.overlay.classList.add('hidden');
    this.updatePauseButton();
  }

  updatePauseButton() {
    elements.pause.querySelector('span').textContent = this.state === 'paused' ? 'Resume game' : 'Pause game';
  }

  endGame(won) {
    this.state = 'over';
    elements.status.textContent = won ? 'YOU WON' : 'GAME OVER';
    elements.pause.disabled = true;
    this.showOverlay(won ? 'INCREDIBLE WORK' : 'NICE RUN', won ? 'You did it!' : 'That was fun.', `You scored ${this.score}. Ready for another round?`, 'Play again');
  }

  showOverlay(kicker, title, description, button) {
    elements.kicker.textContent = kicker;
    elements.title.textContent = title;
    elements.description.textContent = description;
    elements.start.querySelector('span').textContent = button;
    elements.overlay.classList.remove('hidden');
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GRID_SIZE * CELL_SIZE,
  height: GRID_SIZE * CELL_SIZE,
  backgroundColor: '#204b3c',
  scene: SnakeScene,
  audio: { noAudio: true }
});

const scene = game.scene.keys.snake;
elements.start.addEventListener('click', () => scene.state === 'paused' ? scene.togglePause() : scene.startGame());
elements.pause.addEventListener('click', () => scene.togglePause());
elements.restart.addEventListener('click', () => scene.startGame());
document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => scene.turn(button.dataset.direction)));
document.querySelectorAll('[data-speed]').forEach((button) => {
  button.setAttribute('aria-pressed', String(button.classList.contains('active')));
  button.addEventListener('click', () => {
    scene.speed = button.dataset.speed;
    document.querySelectorAll('[data-speed]').forEach((option) => {
      option.classList.toggle('active', option === button);
      option.setAttribute('aria-pressed', String(option === button));
    });
  });
});