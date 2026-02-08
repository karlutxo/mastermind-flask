const CODE_LENGTH = 4;
const MAX_ATTEMPTS = 10;

let currentGuess = [null, null, null, null];
let selectedSlot = 0;
let gameOver = false;
let attempt = 0;

const board = document.getElementById('board');
const message = document.getElementById('message');
const submitBtn = document.getElementById('submit-btn');
const clearBtn = document.getElementById('clear-btn');
const newGameBtn = document.getElementById('new-game-btn');
const secretRow = document.getElementById('secret-row');
const secretPegs = document.getElementById('secret-pegs');
const slots = document.querySelectorAll('.peg-slot');
const colorBtns = document.querySelectorAll('.color-btn');

function initBoard() {
    board.innerHTML = '';
    for (let i = MAX_ATTEMPTS; i >= 1; i--) {
        const row = document.createElement('div');
        row.className = 'board-row';
        row.id = `row-${i}`;
        row.innerHTML = `
            <div class="row-number">${i}</div>
            <div class="row-pegs">
                <div class="peg"></div>
                <div class="peg"></div>
                <div class="peg"></div>
                <div class="peg"></div>
            </div>
            <div class="feedback-pegs">
                <div class="feedback-peg"></div>
                <div class="feedback-peg"></div>
                <div class="feedback-peg"></div>
                <div class="feedback-peg"></div>
            </div>
        `;
        board.appendChild(row);
    }
}

function resetGuess() {
    currentGuess = [null, null, null, null];
    selectedSlot = 0;
    updateSlots();
    submitBtn.disabled = true;
}

function updateSlots() {
    slots.forEach((slot, i) => {
        slot.className = 'peg-slot';
        if (currentGuess[i]) {
            slot.classList.add(currentGuess[i]);
        } else {
            slot.classList.add('empty');
        }
        if (i === selectedSlot && !gameOver) {
            slot.style.borderStyle = 'solid';
            slot.style.borderColor = '#ecf0f1';
        } else {
            slot.style.borderStyle = currentGuess[i] ? 'solid' : 'dashed';
            slot.style.borderColor = currentGuess[i] ? 'transparent' : '#7f8c8d';
        }
    });
}

function updateBoard(rowNum, guess, black, white) {
    const row = document.getElementById(`row-${rowNum}`);
    const pegs = row.querySelectorAll('.peg');
    guess.forEach((color, i) => {
        pegs[i].className = `peg ${color}`;
    });

    const feedbackPegs = row.querySelectorAll('.feedback-peg');
    let idx = 0;
    for (let i = 0; i < black; i++) feedbackPegs[idx++].className = 'feedback-peg black';
    for (let i = 0; i < white; i++) feedbackPegs[idx++].className = 'feedback-peg white';
}

function showSecret(secret) {
    secretPegs.innerHTML = '';
    secret.forEach(color => {
        const peg = document.createElement('div');
        peg.className = `peg ${color}`;
        secretPegs.appendChild(peg);
    });
    secretRow.classList.remove('hidden');
}

function setMessage(text, type) {
    message.textContent = text;
    message.className = type || '';
}

// Color selection
colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (gameOver) return;
        const color = btn.dataset.color;
        currentGuess[selectedSlot] = color;
        selectedSlot = Math.min(selectedSlot + 1, CODE_LENGTH - 1);
        updateSlots();
        submitBtn.disabled = currentGuess.includes(null);
    });
});

// Slot selection
slots.forEach((slot, i) => {
    slot.addEventListener('click', () => {
        if (gameOver) return;
        selectedSlot = i;
        updateSlots();
    });
});

// Clear
clearBtn.addEventListener('click', () => {
    if (gameOver) return;
    resetGuess();
});

// Submit guess
submitBtn.addEventListener('click', async () => {
    if (gameOver || currentGuess.includes(null)) return;
    submitBtn.disabled = true;

    const res = await fetch('/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guess: currentGuess }),
    });

    const data = await res.json();
    if (data.error) {
        setMessage(data.error, 'lose');
        return;
    }

    attempt = data.attempt;
    updateBoard(attempt, currentGuess, data.black, data.white);

    if (data.won) {
        gameOver = true;
        setMessage(`You won in ${attempt} attempt${attempt > 1 ? 's' : ''}!`, 'win');
        showSecret(data.secret);
    } else if (data.game_over) {
        gameOver = true;
        setMessage('Game over! You ran out of attempts.', 'lose');
        showSecret(data.secret);
    } else {
        setMessage(`Attempt ${attempt}/${MAX_ATTEMPTS} — ${data.black} black, ${data.white} white`);
    }

    if (!gameOver) {
        resetGuess();
    }
});

// New game
newGameBtn.addEventListener('click', async () => {
    await fetch('/new-game', { method: 'POST' });
    gameOver = false;
    attempt = 0;
    initBoard();
    resetGuess();
    secretRow.classList.add('hidden');
    setMessage('New game started. Make your guess!');
});

// Start on load
(async () => {
    await fetch('/new-game', { method: 'POST' });
    initBoard();
    resetGuess();
    setMessage('Choose 4 colors and submit your guess.');
})();
