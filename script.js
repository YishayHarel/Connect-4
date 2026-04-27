const ROWS = 6;
const COLS = 7;

let board = [];
let currentPlayer = 1;
let gameOver = false;
let vsAI = false;
let aiDifficulty = "basic";
let isAnimating = false;

let player1Score = 0;
let player2Score = 0;

const boardDiv = document.getElementById("board");
const fallingPiece = document.getElementById("fallingPiece");
const turnText = document.getElementById("turnText");
const message = document.getElementById("message");
const resetBtn = document.getElementById("resetBtn");
const twoPlayerBtn = document.getElementById("twoPlayerBtn");
const aiBtn = document.getElementById("aiBtn");
const aiLevel = document.getElementById("aiLevel");
const p1Score = document.getElementById("p1Score");
const p2Score = document.getElementById("p2Score");

function createEmptyBoard() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function renderBoard() {
  boardDiv.innerHTML = "";

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");

      if (board[r][c] === 1) cell.classList.add("red");
      if (board[r][c] === 2) cell.classList.add("yellow");

      cell.dataset.row = r;
      cell.dataset.col = c;

      cell.addEventListener("click", () => handleMove(c));
      cell.addEventListener("mouseenter", () => showPreview(c));
      cell.addEventListener("mouseleave", clearPreview);

      boardDiv.appendChild(cell);
    }
  }
}

function handleMove(col) {
  if (gameOver || isAnimating) return;
  if (vsAI && currentPlayer === 2) return;

  makeMove(col);
}

function makeMove(col) {
  const row = getAvailableRow(col);
  if (row === -1) return;

  animateDrop(row, col, currentPlayer, () => {
    board[row][col] = currentPlayer;
    playMoveSound();
    renderBoard();

    if (checkWin(row, col)) {
      gameOver = true;

      if (currentPlayer === 1) {
        player1Score++;
        message.textContent = "Player 1 Wins!";
      } else {
        player2Score++;
        message.textContent = vsAI ? "AI Wins!" : "Player 2 Wins!";
      }

      updateScores();
      playVictorySound();
      return;
    }

    if (checkDraw()) {
      gameOver = true;
      message.textContent = "It's a Draw!";
      playDrawSound();
      return;
    }

    switchPlayer();

    if (vsAI && currentPlayer === 2 && !gameOver) {
      setTimeout(aiMove, 500);
    }
  });
}

function animateDrop(row, col, player, callback) {
  isAnimating = true;

  const cell = boardDiv.children[row * COLS + col];
  const boardRect = boardDiv.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();

  const startX = cellRect.left - boardRect.left;
  const endY = cellRect.top - boardRect.top;

  fallingPiece.className = "";
  fallingPiece.id = "fallingPiece";
  fallingPiece.classList.add(player === 1 ? "red" : "yellow");

  fallingPiece.style.display = "block";
  fallingPiece.style.left = `${startX}px`;
  fallingPiece.style.top = `-${cellRect.height}px`;
  fallingPiece.style.width = `${cellRect.width}px`;

  fallingPiece.animate(
    [
      { top: `-${cellRect.height}px` },
      { top: `${endY}px` }
    ],
    {
      duration: 450,
      easing: "cubic-bezier(.25,.8,.25,1)"
    }
  ).onfinish = () => {
    fallingPiece.style.display = "none";
    isAnimating = false;
    callback();
  };
}

function getAvailableRow(col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }

  return -1;
}

function switchPlayer() {
  currentPlayer = currentPlayer === 1 ? 2 : 1;
  turnText.textContent =
    currentPlayer === 1
      ? "Player 1's Turn"
      : vsAI
      ? "AI's Turn"
      : "Player 2's Turn";
}

function checkWin(row, col) {
  const player = board[row][col];

  return (
    countPieces(row, col, 0, 1, player) >= 4 ||
    countPieces(row, col, 1, 0, player) >= 4 ||
    countPieces(row, col, 1, 1, player) >= 4 ||
    countPieces(row, col, 1, -1, player) >= 4
  );
}

function countPieces(row, col, rowDir, colDir, player) {
  let count = 1;
  count += countDirection(row, col, rowDir, colDir, player);
  count += countDirection(row, col, -rowDir, -colDir, player);
  return count;
}

function countDirection(row, col, rowDir, colDir, player) {
  let count = 0;
  let r = row + rowDir;
  let c = col + colDir;

  while (
    r >= 0 &&
    r < ROWS &&
    c >= 0 &&
    c < COLS &&
    board[r][c] === player
  ) {
    count++;
    r += rowDir;
    c += colDir;
  }

  return count;
}

function checkDraw() {
  return board.every(row => row.every(cell => cell !== 0));
}

function showPreview(col) {
  if (gameOver || isAnimating) return;
  if (vsAI && currentPlayer === 2) return;

  const row = getAvailableRow(col);
  if (row === -1) return;

  const index = row * COLS + col;
  const cell = boardDiv.children[index];

  cell.classList.add(currentPlayer === 1 ? "preview-red" : "preview-yellow");
}

function clearPreview() {
  document.querySelectorAll(".cell").forEach(cell => {
    cell.classList.remove("preview-red", "preview-yellow");
  });
}

function aiMove() {
  if (gameOver) return;

  let col;

  if (aiDifficulty === "basic") {
    col = getBasicAIColumn();
  } else if (aiDifficulty === "random") {
    col = getRandomAIColumn();
  } else {
    col = getAdvancedAIColumn();
  }

  makeMove(col);
}

function getRandomAIColumn() {
  const availableCols = getAvailableColumns();
  return availableCols[Math.floor(Math.random() * availableCols.length)];
}

function getBasicAIColumn() {
  const availableCols = getAvailableColumns();

  if (availableCols.includes(3)) return 3;

  return availableCols[Math.floor(Math.random() * availableCols.length)];
}

function getAdvancedAIColumn() {
  const availableCols = getAvailableColumns();

  for (let col of availableCols) {
    const row = getAvailableRow(col);
    board[row][col] = 2;

    if (checkWin(row, col)) {
      board[row][col] = 0;
      return col;
    }

    board[row][col] = 0;
  }

  for (let col of availableCols) {
    const row = getAvailableRow(col);
    board[row][col] = 1;

    if (checkWin(row, col)) {
      board[row][col] = 0;
      return col;
    }

    board[row][col] = 0;
  }

  if (availableCols.includes(3)) return 3;

  const preferred = [2, 4, 1, 5, 0, 6];

  for (let col of preferred) {
    if (availableCols.includes(col)) return col;
  }

  return getRandomAIColumn();
}

function getAvailableColumns() {
  const cols = [];

  for (let c = 0; c < COLS; c++) {
    if (getAvailableRow(c) !== -1) cols.push(c);
  }

  return cols;
}

function updateScores() {
  p1Score.textContent = player1Score;
  p2Score.textContent = player2Score;
}

function resetGame() {
  createEmptyBoard();
  currentPlayer = 1;
  gameOver = false;
  isAnimating = false;
  message.textContent = "";
  turnText.textContent = "Player 1's Turn";
  fallingPiece.style.display = "none";
  renderBoard();
}

function playMoveSound() {
  playTone(350, 0.08, 100);
}

function playDrawSound() {
  playTone(180, 0.08, 200);
}

function playVictorySound() {
  const audio = new AudioContext();

  const notes = [523, 659, 784, 1046];

  notes.forEach((freq, index) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.frequency.value = freq;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(0.08, audio.currentTime + index * 0.15);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audio.currentTime + index * 0.15 + 0.12
    );

    oscillator.start(audio.currentTime + index * 0.15);
    oscillator.stop(audio.currentTime + index * 0.15 + 0.13);
  });

  setTimeout(() => audio.close(), 1000);
}

function playTone(frequency, volume, duration) {
  const audio = new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();

  oscillator.connect(gain);
  gain.connect(audio.destination);

  oscillator.frequency.value = frequency;
  oscillator.type = "sine";

  gain.gain.value = volume;

  oscillator.start();

  setTimeout(() => {
    oscillator.stop();
    audio.close();
  }, duration);
}

resetBtn.addEventListener("click", resetGame);

twoPlayerBtn.addEventListener("click", () => {
  vsAI = false;
  player1Score = 0;
  player2Score = 0;
  updateScores();
  resetGame();
});

aiBtn.addEventListener("click", () => {
  vsAI = true;
  aiDifficulty = aiLevel.value;
  player1Score = 0;
  player2Score = 0;
  updateScores();
  resetGame();
});

aiLevel.addEventListener("change", () => {
  aiDifficulty = aiLevel.value;
});

createEmptyBoard();
renderBoard();
updateScores();