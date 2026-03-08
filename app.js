const CONFIG = {
  gridSize: 16,
  tickMs: 140
};

const DELTAS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

const board = document.getElementById("board");
const scoreEl = document.getElementById("score");
const statusEl = document.getElementById("status");
const restartBtn = document.getElementById("restartBtn");
const pauseBtn = document.getElementById("pauseBtn");
const mobileControls = document.querySelector(".mobile-controls");

let timerRef = null;
let game = createInitialState();

function posKey(pos) {
  return `${pos.x},${pos.y}`;
}

function equals(a, b) {
  return a.x === b.x && a.y === b.y;
}

function isOpposite(a, b) {
  return (a === "up" && b === "down") ||
    (a === "down" && b === "up") ||
    (a === "left" && b === "right") ||
    (a === "right" && b === "left");
}

function contains(snake, pos) {
  return snake.some((part) => equals(part, pos));
}

function outOfBounds(pos, gridSize) {
  return pos.x < 0 || pos.y < 0 || pos.x >= gridSize || pos.y >= gridSize;
}

function nextHead(head, direction) {
  const d = DELTAS[direction];
  return { x: head.x + d.x, y: head.y + d.y };
}

function placeFood(snake, gridSize, randomFn = Math.random) {
  const occupied = new Set(snake.map(posKey));
  const free = [];

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const cell = { x, y };
      if (!occupied.has(posKey(cell))) {
        free.push(cell);
      }
    }
  }

  if (!free.length) {
    return null;
  }
  const idx = Math.floor(randomFn() * free.length);
  return free[Math.max(0, Math.min(free.length - 1, idx))];
}

function createInitialState(randomFn = Math.random) {
  const center = Math.floor(CONFIG.gridSize / 2);
  const snake = [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center }
  ];
  return {
    gridSize: CONFIG.gridSize,
    snake,
    direction: "right",
    nextDirection: "right",
    food: placeFood(snake, CONFIG.gridSize, randomFn),
    score: 0,
    over: false,
    paused: false,
    running: true
  };
}

function setDirection(state, dir) {
  if (!DELTAS[dir]) {
    return state;
  }
  if (isOpposite(state.direction, dir)) {
    return state;
  }
  return { ...state, nextDirection: dir };
}

function step(state, randomFn = Math.random) {
  if (!state.running || state.paused || state.over) {
    return state;
  }

  const dir = state.nextDirection;
  const head = nextHead(state.snake[0], dir);
  const eats = state.food && equals(head, state.food);
  const bodyToCheck = eats ? state.snake : state.snake.slice(0, -1);

  if (outOfBounds(head, state.gridSize) || contains(bodyToCheck, head)) {
    return {
      ...state,
      direction: dir,
      running: false,
      over: true
    };
  }

  const moved = [head, ...state.snake];
  if (!eats) {
    moved.pop();
  }

  return {
    ...state,
    direction: dir,
    snake: moved,
    food: eats ? placeFood(moved, state.gridSize, randomFn) : state.food,
    score: eats ? state.score + 1 : state.score
  };
}

function render() {
  const occupied = new Set(game.snake.map(posKey));
  const foodKey = game.food ? posKey(game.food) : "";
  const cells = [];

  for (let y = 0; y < game.gridSize; y++) {
    for (let x = 0; x < game.gridSize; x++) {
      const key = `${x},${y}`;
      const classes = ["cell"];
      if (occupied.has(key)) {
        classes.push("snake");
      } else if (foodKey === key) {
        classes.push("food");
      }
      cells.push(`<div class="${classes.join(" ")}"></div>`);
    }
  }

  board.innerHTML = cells.join("");
  scoreEl.textContent = String(game.score);
  statusEl.textContent = game.over ? "Game Over" : game.paused ? "Pausiert" : "Laeuft";
  pauseBtn.textContent = game.paused ? "Fortsetzen" : "Pause";
}

function startLoop() {
  if (timerRef) {
    return;
  }
  timerRef = setInterval(() => {
    game = step(game);
    render();
    if (game.over) {
      stopLoop();
    }
  }, CONFIG.tickMs);
}

function stopLoop() {
  clearInterval(timerRef);
  timerRef = null;
}

function resetGame() {
  game = createInitialState();
  render();
  startLoop();
}

function togglePause() {
  if (game.over) {
    return;
  }
  game = { ...game, paused: !game.paused };
  render();
}

restartBtn.addEventListener("click", resetGame);
pauseBtn.addEventListener("click", togglePause);

mobileControls.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-dir]");
  if (!btn) {
    return;
  }
  game = setDirection(game, btn.dataset.dir);
});

document.addEventListener("keydown", (e) => {
  const map = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    a: "left",
    s: "down",
    d: "right"
  };

  const dir = map[e.key] || map[e.key.toLowerCase()];
  if (dir) {
    e.preventDefault();
    game = setDirection(game, dir);
    return;
  }
  if (e.key.toLowerCase() === "p") {
    e.preventDefault();
    togglePause();
    return;
  }
  if (e.key.toLowerCase() === "r") {
    e.preventDefault();
    resetGame();
  }
});

window.SnakeLogic = {
  createInitialState,
  setDirection,
  step,
  placeFood,
  outOfBounds,
  equals
};

render();
startLoop();
