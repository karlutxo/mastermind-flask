import random
from flask import Flask, render_template, session, request, jsonify

app = Flask(__name__)
app.secret_key = random.randbytes(32)

COLORS = ['red', 'blue', 'green', 'yellow', 'orange', 'purple']
CODE_LENGTH = 4
MAX_ATTEMPTS = 10


def generate_secret():
    return [random.choice(COLORS) for _ in range(CODE_LENGTH)]


def compute_feedback(secret, guess):
    black = 0
    secret_remaining = []
    guess_remaining = []

    for s, g in zip(secret, guess):
        if s == g:
            black += 1
        else:
            secret_remaining.append(s)
            guess_remaining.append(g)

    white = 0
    for g in guess_remaining:
        if g in secret_remaining:
            white += 1
            secret_remaining.remove(g)

    return black, white


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/new-game', methods=['POST'])
def new_game():
    session['secret'] = generate_secret()
    session['guesses'] = []
    session['game_over'] = False
    session['won'] = False
    return jsonify({'status': 'ok'})


@app.route('/guess', methods=['POST'])
def guess():
    if session.get('game_over'):
        return jsonify({'error': 'Game is over. Start a new game.'}), 400

    data = request.get_json()
    guess_colors = data.get('guess', [])

    if len(guess_colors) != CODE_LENGTH:
        return jsonify({'error': f'Guess must have {CODE_LENGTH} colors.'}), 400

    if any(c not in COLORS for c in guess_colors):
        return jsonify({'error': 'Invalid color in guess.'}), 400

    secret = session['secret']
    black, white = compute_feedback(secret, guess_colors)

    guesses = session['guesses']
    guesses.append({'guess': guess_colors, 'black': black, 'white': white})
    session['guesses'] = guesses

    won = black == CODE_LENGTH
    game_over = won or len(guesses) >= MAX_ATTEMPTS

    session['game_over'] = game_over
    session['won'] = won

    result = {
        'black': black,
        'white': white,
        'attempt': len(guesses),
        'game_over': game_over,
        'won': won,
    }

    if game_over:
        result['secret'] = secret

    return jsonify(result)


if __name__ == '__main__':
    app.run(debug=True)
