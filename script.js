const createGame = doc => {
  const get = id => doc.getElementById(id);
  const ui = {
    cells: doc.querySelectorAll('.cell'),
    status: get('status-text'),
    reset: get('btn-reset'),
    resetScores: get('btn-reset-scores'),
    startingPlayer: get('btn-starting-player'),
    pvp: get('pvp'),
    computer: get('computer'),
    difficulty: get('difficulty'),
    difficultyControls: get('difficulty-controls'),
    difficultyValue: get('difficulty-value'),
    difficultyLabels: doc.querySelectorAll('.difficulty-options span'),
    playerNames: get('player-names'),
    nameOField: get('name-o-field'),
    nameXLabel: get('name-x-label'),
    names: [get('name-x'), get('name-o')],
    scoreLabels: [get('label-x'), get('label-o')],
    scoreValues: [get('score-x'), get('score-o'), get('score-draws')]
  };
  const state = {
    board: Array(9).fill(''),
    turn: 'X',
    starter: 'X',
    active: true,
    vsComputer: true,
    scores: { X: 0, O: 0, draws: 0 }
  };
  const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  const difficultyNames = ['Easy', 'Medium', 'Hard', 'Impossible'];
  const emptyCells = board => board.reduce((empty, cell, index) => {
    if (!cell) empty.push(index);
    return empty;
  }, []);
  const hasWon = (board, player) => winningConditions.some(([a, b, c]) =>
    board[a] === player && board[b] === player && board[c] === player
  );
  const randomMove = empty => empty[Math.floor(Math.random() * empty.length)];
  const playerName = player => {
    if (state.vsComputer && player === 'O') return 'Computer';
    const index = player === 'X' ? 0 : 1;
    return ui.names[index].value.trim() || (state.vsComputer ? 'Player' : `Player ${index + 1}`);
  };
  const renderStartingPlayer = () => {
    ui.startingPlayer.innerText = `Next starter: ${playerName(state.starter)} (change)`;
  };
  const renderScores = () => {
    ui.scoreLabels.forEach((label, index) => {
      label.innerText = playerName(index === 0 ? 'X' : 'O');
    });
    [state.scores.X, state.scores.O, state.scores.draws]
      .forEach((score, index) => { ui.scoreValues[index].innerText = score; });
  };
  const updateStatus = () => { ui.status.innerText = `${playerName(state.turn)}'s Turn`; };
  const resetGame = () => {
    state.board = Array(9).fill('');
    state.turn = state.starter;
    state.active = true;
    updateStatus();
    renderStartingPlayer();
    ui.cells.forEach(cell => { cell.innerText = ''; });
    if (state.vsComputer && state.turn === 'O') setTimeout(makeComputerMove, 600);
  };
  const resetScores = () => { state.scores = { X: 0, O: 0, draws: 0 }; };
  const resetScoresAndNames = () => {
    resetScores();
    ui.names.forEach(input => { input.value = ''; });
    updateNames();
  };
  const changeStarter = () => {
    state.starter = state.starter === 'X' ? 'O' : 'X';
    resetGame();
  };
  const checkResult = () => {
    if (hasWon(state.board, state.turn)) {
      ui.status.innerText = `${playerName(state.turn)} Wins!`;
      state.active = false;
      state.scores[state.turn]++;
      state.starter = state.turn === 'X' ? 'O' : 'X';
      renderStartingPlayer();
      renderScores();
    } else if (!state.board.includes('')) {
      ui.status.innerText = 'Game ended in a draw!';
      state.active = false;
      state.scores.draws++;
      state.starter = state.starter === 'X' ? 'O' : 'X';
      renderStartingPlayer();
      renderScores();
    } else {
      state.turn = state.turn === 'X' ? 'O' : 'X';
      updateStatus();
    }
  };
  const play = (index, computerMove = false) => {
    if (!state.active || state.board[index] || (state.vsComputer && state.turn === 'O' && !computerMove)) return;
    state.board[index] = state.turn;
    ui.cells[index].innerText = state.turn;
    checkResult();
    if (state.vsComputer && state.active && state.turn === 'O') {
      setTimeout(makeComputerMove, 600);
    }
  };
  const findImmediateMove = player => {
    for (const index of emptyCells(state.board)) {
      state.board[index] = player;
      const wins = hasWon(state.board, player);
      state.board[index] = '';
      if (wins) return index;
    }
    return -1;
  };
  const findTacticalMove = empty => {
    let move = findImmediateMove('O');
    if (move === -1) move = findImmediateMove('X');
    return move === -1 ? randomMove(empty) : move;
  };
  const minimax = (board, depth, maximizing) => {
    if (hasWon(board, 'O')) return 10 - depth;
    if (hasWon(board, 'X')) return depth - 10;
    const empty = emptyCells(board);
    if (!empty.length) return 0;
    let best = maximizing ? -Infinity : Infinity;
    const player = maximizing ? 'O' : 'X';
    for (const index of empty) {
      board[index] = player;
      const score = minimax(board, depth + 1, !maximizing);
      board[index] = '';
      best = maximizing ? Math.max(best, score) : Math.min(best, score);
    }
    return best;
  };
  const findBestMove = () => {
    let best = -Infinity, move = -1;
    for (const index of emptyCells(state.board)) {
      state.board[index] = 'O';
      const score = minimax(state.board, 0, false);
      state.board[index] = '';
      if (score > best) [best, move] = [score, index];
    }
    return move;
  };
  function makeComputerMove() {
    const empty = emptyCells(state.board);
    if (!empty.length || !state.active || !state.vsComputer || state.turn !== 'O') return;
    let move;
    switch (Number(ui.difficulty.value)) {
      case 1: move = findTacticalMove(empty); break;
      case 2: move = Math.random() < 0.15 ? findTacticalMove(empty) : findBestMove(); break;
      case 3: move = findBestMove(); break;
      default: move = randomMove(empty);
    }
    play(move, true);
  }
  const setMode = vsComputer => {
    const changed = state.vsComputer !== vsComputer;
    state.vsComputer = vsComputer;
    ui.playerNames.hidden = false;
    ui.nameXLabel.innerText = vsComputer ? 'Player name' : 'Player 1 name';
    ui.names[0].placeholder = vsComputer ? 'Player' : 'Player 1';
    ui.nameOField.hidden = vsComputer;
    ui.difficultyControls.hidden = !vsComputer;
    ui.computer.classList.toggle('active', vsComputer);
    ui.pvp.classList.toggle('active', !vsComputer);
    if (changed) {
      ui.names.forEach(input => { input.value = ''; });
      state.starter = 'X';
      resetScores();
    }
    renderScores();
    resetGame();
  };
  const updateDifficulty = () => {
    const index = Number(ui.difficulty.value);
    ui.difficultyValue.innerText = difficultyNames[index];
    ui.difficulty.setAttribute('aria-valuetext', difficultyNames[index]);
    ui.difficultyLabels.forEach((label, i) => {
      label.classList.toggle('selected', i === index);
    });
  };
  const updateNames = () => {
    renderScores();
    renderStartingPlayer();
    if (state.active) updateStatus();
    else if (hasWon(state.board, state.turn)) {
      ui.status.innerText = `${playerName(state.turn)} Wins!`;
    }
  };
  const initialize = () => {
    ui.cells.forEach((cell, index) => cell.addEventListener('click', () => play(index)));
    ui.nameXLabel.innerText = state.vsComputer ? 'Player name' : 'Player 1 name';
    ui.names[0].placeholder = state.vsComputer ? 'Player' : 'Player 1';
    ui.reset.addEventListener('click', resetGame);
    ui.resetScores.addEventListener('click', resetScoresAndNames);
    ui.startingPlayer.addEventListener('click', changeStarter);
    ui.pvp.addEventListener('click', () => setMode(false));
    ui.computer.addEventListener('click', () => setMode(true));
    ui.difficulty.addEventListener('input', updateDifficulty);
    ui.names.forEach(input => input.addEventListener('input', updateNames));
    updateDifficulty();
    renderScores();
    renderStartingPlayer();
    updateStatus();
  };
  return initialize;
};

createGame(document)();
