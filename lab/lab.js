(function () {
  var STORAGE_KEY = 'l2f-kids-lab-v1';

  var BADGES = [
    { id: 'first_step', icon: '🤖', title: 'Piloto de Robô', sub: 'Complete 1 fase do robô' },
    { id: 'binary_kid', icon: '💡', title: 'Mestre dos 0 e 1', sub: 'Acerte um número nas lâmpadas' },
    { id: 'logic_detective', icon: '🧩', title: 'Detetive Lógico', sub: 'Acerte 2 desafios rápidos' },
    { id: 'master_l2f', icon: '🚀', title: 'Explorador L²F', sub: 'Chegue a 300 ★ de XP' }
  ];

  var ROBOT_LEVELS = [
    {
      title: 'Fase 1: Caminho Direto',
      start: { r: 2, c: 0 },
      goal: { r: 2, c: 4 },
      walls: ['1,2', '3,2']
    },
    {
      title: 'Fase 2: Desvie do Muro!',
      start: { r: 4, c: 0 },
      goal: { r: 0, c: 4 },
      walls: ['2,0', '2,1', '2,2', '2,3']
    },
    {
      title: 'Fase 3: Labirinto em Z',
      start: { r: 0, c: 0 },
      goal: { r: 4, c: 4 },
      walls: ['1,0', '1,1', '1,2', '3,2', '3,3', '3,4']
    }
  ];

  var QUIZZES = [
    {
      id: 'q1',
      code: 'DESAFIO 01 // PADRÃO',
      title: 'Qual cor vem depois?',
      prompt: 'Observe a sequência: 🔵  🟡  🔵  🟡  🔵  ___',
      options: ['🔵 Azul', '🟡 Amarelo', '🟢 Verde', '🔴 Vermelho'],
      answer: 1,
      explain: 'Isso se chama PADRÃO (ou Loop)! A sequência repete Azul e Amarelo sem parar.'
    },
    {
      id: 'q2',
      code: 'DESAFIO 02 // REGRA SE / ENTÃO',
      title: 'Decisão do Computador',
      prompt: 'SE estiver chovendo lá fora, ENTÃO o robô deve pegar o...',
      options: ['🕶️ Óculos de sol', '☂️ Guarda-chuva', '🛹 Skate', '🍦 Sorvete'],
      answer: 1,
      explain: 'Os computadores usam regras SE / ENTÃO (if/else) o tempo todo para tomar decisões!'
    },
    {
      id: 'q3',
      code: 'DESAFIO 03 // BUG!',
      title: 'O que é um BUG?',
      prompt: 'Quando o robô bate na parede porque demos um passo errado no código, como chamamos esse erro?',
      options: ['🐞 Um BUG (inseto)', '🍕 Uma Pizza', '🎈 Um Balão', '⚽ Um Gol'],
      answer: 0,
      explain: 'BUG é o apelido famoso para qualquer erro em um programa. Consertar o erro se chama Debug!'
    },
    {
      id: 'q4',
      code: 'DESAFIO 04 // PORTA E (AND)',
      title: 'Decolagem do Foguete',
      prompt: 'Para o foguete decolar precisa de COMBUSTÍVEL e PILOTO. Se tiver combustível, mas faltar o piloto, ele decola?',
      options: ['Sim, vai sozinho', 'Não, porque faltou uma condição obrigatória'],
      answer: 1,
      explain: 'Na lógica "E" (AND), TODAS as condições precisam ser verdadeiras ao mesmo tempo!'
    }
  ];

  var state = loadState();
  var soundOn = true;
  var robotLevelIdx = 0;
  var robotPos = copyPos(ROBOT_LEVELS[0].start);
  var robotQueue = [];
  var isRunning = false;

  var lamps = [0, 0, 0, 0];
  var lampTarget = 5;
  var pixels = new Array(25).fill(0);

  function copyPos(p) {
    return { r: p.r, c: p.c };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        return {
          name: typeof p.name === 'string' ? p.name : 'Explorador',
          robotDone: Array.isArray(p.robotDone) ? p.robotDone : [],
          quizzesDone: Array.isArray(p.quizzesDone) ? p.quizzesDone : [],
          lampWins: Number(p.lampWins) || 0,
          badges: Array.isArray(p.badges) ? p.badges : []
        };
      }
    } catch (e) {}
    return { name: 'Explorador', robotDone: [], quizzesDone: [], lampWins: 0, badges: [] };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function beep(freq, duration) {
    if (!soundOn) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.value = 0.05;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(function () {
        osc.stop();
        ctx.close();
      }, duration);
    } catch (e) {}
  }

  function playWinSound() {
    beep(523, 90);
    setTimeout(function () { beep(659, 90); }, 100);
    setTimeout(function () { beep(784, 160); }, 200);
  }

  function calcXp() {
    return state.robotDone.length * 75 + state.quizzesDone.length * 50 + state.lampWins * 25;
  }

  function checkBadges() {
    var xp = calcXp();
    if (state.robotDone.length >= 1 && state.badges.indexOf('first_step') === -1) state.badges.push('first_step');
    if (state.lampWins >= 1 && state.badges.indexOf('binary_kid') === -1) state.badges.push('binary_kid');
    if (state.quizzesDone.length >= 2 && state.badges.indexOf('logic_detective') === -1) state.badges.push('logic_detective');
    if (xp >= 300 && state.badges.indexOf('master_l2f') === -1) state.badges.push('master_l2f');
  }

  function getLevelLabel(xp) {
    if (xp >= 400) return 'LVL 05 // MESTRE L²F';
    if (xp >= 300) return 'LVL 04 // COMANDANTE';
    if (xp >= 200) return 'LVL 03 // ENGENHEIRO';
    if (xp >= 100) return 'LVL 02 // PILOTO';
    return 'LVL 01 // APRENDIZ';
  }

  function updateHud() {
    checkBadges();
    saveState();
    var xp = calcXp();
    var pct = Math.min(100, Math.round((xp / 450) * 100));

    document.getElementById('hud-level').textContent = getLevelLabel(xp);
    document.getElementById('hud-xp').textContent = xp + ' ★';
    document.getElementById('hud-robot').textContent = state.robotDone.length + ' / ' + ROBOT_LEVELS.length;
    document.getElementById('hud-quiz').textContent = state.quizzesDone.length + ' / ' + QUIZZES.length;
    document.getElementById('xp-fill').style.width = pct + '%';

    renderBadges();
    updateSharePreview(xp);
  }

  function renderBadges() {
    var grid = document.getElementById('badges-grid');
    grid.innerHTML = '';
    BADGES.forEach(function (b) {
      var unlocked = state.badges.indexOf(b.id) !== -1;
      var card = document.createElement('div');
      card.className = 'badge-card' + (unlocked ? ' is-unlocked' : '');
      card.innerHTML =
        '<span class="badge-icon">' + b.icon + '</span>' +
        '<div><div class="badge-title">' + b.title + '</div><div class="badge-sub">' + b.sub + '</div></div>';
      grid.appendChild(card);
    });
  }

  function updateSharePreview(xp) {
    var nome = state.name || 'Explorador';
    var msg = nome + ' está no ' + getLevelLabel(xp) + ' com ' + xp + ' ★ no L²F / Lab! (' +
      state.robotDone.length + '/3 fases do robô, ' + state.quizzesDone.length + '/4 desafios, ' +
      state.badges.length + '/4 medalhas)';
    document.getElementById('share-preview').textContent = msg;
  }

  /* --- JOGO 1: ROBÔ --- */
  function renderRobotBoard() {
    var lvl = ROBOT_LEVELS[robotLevelIdx];
    document.getElementById('robot-level-title').textContent = lvl.title;
    var board = document.getElementById('robot-board');
    board.innerHTML = '';

    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 5; c++) {
        var key = r + ',' + c;
        var cell = document.createElement('div');
        cell.className = 'board-cell';

        if (robotPos.r === r && robotPos.c === c) {
          cell.className += ' is-robot';
          cell.textContent = '🤖';
        } else if (lvl.goal.r === r && lvl.goal.c === c) {
          cell.className += ' is-goal';
          cell.textContent = '⭐';
        } else if (lvl.walls.indexOf(key) !== -1) {
          cell.className += ' is-wall';
          cell.textContent = '🧱';
        }
        board.appendChild(cell);
      }
    }
  }

  function renderRobotQueue() {
    var box = document.getElementById('robot-queue');
    if (robotQueue.length === 0) {
      box.innerHTML = '<span style="color: var(--text-muted); font-size: 0.78rem;">Clique nas setas acima...</span>';
      return;
    }
    var map = { U: '⬆️', D: '⬇️', L: '⬅️', R: '➡️' };
    box.innerHTML = robotQueue.map(function (d) { return '<span>' + map[d] + '</span>'; }).join('');
  }

  function runRobot() {
    if (isRunning || robotQueue.length === 0) return;
    isRunning = true;
    var lvl = ROBOT_LEVELS[robotLevelIdx];
    robotPos = copyPos(lvl.start);
    renderRobotBoard();

    var fb = document.getElementById('robot-feedback');
    fb.style.display = 'none';
    document.getElementById('robot-next').style.display = 'none';

    var step = 0;
    var timer = setInterval(function () {
      if (step >= robotQueue.length) {
        clearInterval(timer);
        isRunning = false;
        fb.style.display = 'block';
        fb.className = 'mission-feedback is-err';
        fb.textContent = 'O robô parou antes da ⭐! Tente adicionar ou ajustar os passos.';
        return;
      }

      var dir = robotQueue[step];
      var nr = robotPos.r + (dir === 'U' ? -1 : dir === 'D' ? 1 : 0);
      var nc = robotPos.c + (dir === 'L' ? -1 : dir === 'R' ? 1 : 0);
      var wallHit = nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || lvl.walls.indexOf(nr + ',' + nc) !== -1;

      if (wallHit) {
        clearInterval(timer);
        isRunning = false;
        beep(180, 180);
        fb.style.display = 'block';
        fb.className = 'mission-feedback is-err';
        fb.textContent = 'Ops! O robô encontrou um obstáculo 🧱. Limpe e tente outro caminho!';
        return;
      }

      robotPos = { r: nr, c: nc };
      beep(360 + step * 30, 60);
      renderRobotBoard();

      if (robotPos.r === lvl.goal.r && robotPos.c === lvl.goal.c) {
        clearInterval(timer);
        isRunning = false;
        playWinSound();
        if (state.robotDone.indexOf(robotLevelIdx) === -1) {
          state.robotDone.push(robotLevelIdx);
        }
        updateHud();
        fb.style.display = 'block';
        fb.className = 'mission-feedback is-ok';
        fb.textContent = 'PARABÉNS! O robô chegou à estrela! (+75 ★)';
        if (robotLevelIdx < ROBOT_LEVELS.length - 1) {
          document.getElementById('robot-next').style.display = 'inline-flex';
        }
        return;
      }

      step += 1;
    }, 320);
  }

  /* --- JOGO 2: LÂMPADAS 4 BITS + PIXEL ART --- */
  function renderLamps() {
    var grid = document.getElementById('lamp-grid');
    grid.innerHTML = '';
    var weights = [8, 4, 2, 1];
    var sum = 0;
    var bin = '';

    for (var i = 0; i < 4; i++) {
      if (lamps[i] === 1) sum += weights[i];
      bin += String(lamps[i]);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bit-btn' + (lamps[i] === 1 ? ' is-on' : '');
      btn.setAttribute('data-idx', String(i));
      btn.innerHTML =
        '<span class="bit-val">' + (lamps[i] === 1 ? '💡 1' : '⚫ 0') + '</span>' +
        '<span class="bit-weight">Vale ' + weights[i] + '</span>';

      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-idx'));
        lamps[idx] = lamps[idx] === 1 ? 0 : 1;
        beep(lamps[idx] === 1 ? 480 : 280, 60);
        renderLamps();
      });
      grid.appendChild(btn);
    }

    document.getElementById('lamp-sum').textContent = String(sum);
    document.getElementById('lamp-bin').textContent = bin;

    var prompt = document.getElementById('lamp-prompt');
    if (lampTarget !== null && sum === lampTarget) {
      playWinSound();
      state.lampWins += 1;
      updateHud();
      prompt.innerHTML = '🎉 <strong>ACERTOU!</strong> O número <strong>' + lampTarget + '</strong> em código secreto é <strong>' + bin + '</strong> (+25 ★)! Clique em "Novo Número".';
      lampTarget = null;
    } else if (lampTarget !== null) {
      prompt.innerHTML = 'Acenda as lâmpadas para somar exatamente o número <strong>' + lampTarget + '</strong>!';
    }
  }

  function newLampChallenge() {
    lampTarget = Math.floor(Math.random() * 14) + 1;
    lamps = [0, 0, 0, 0];
    renderLamps();
  }

  function renderPixels() {
    var grid = document.getElementById('pixel-grid');
    grid.innerHTML = '';
    for (var i = 0; i < 25; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pixel-cell' + (pixels[i] === 1 ? ' is-on' : '');
      btn.textContent = String(pixels[i]);
      btn.setAttribute('data-p', String(i));
      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-p'));
        pixels[idx] = pixels[idx] === 1 ? 0 : 1;
        beep(pixels[idx] === 1 ? 540 : 320, 40);
        renderPixels();
      });
      grid.appendChild(btn);
    }
  }

  /* --- JOGO 3: DESAFIOS DE LÓGICA --- */
  function renderQuizzes() {
    var container = document.getElementById('missions-container');
    container.innerHTML = '';

    QUIZZES.forEach(function (q) {
      var done = state.quizzesDone.indexOf(q.id) !== -1;
      var card = document.createElement('article');
      card.className = 'mission-card' + (done ? ' is-done' : '');

      card.innerHTML =
        '<div class="mission-head">' +
          '<span class="card-code">' + q.code + '</span>' +
          '<span class="mission-badge">' + (done ? 'CONCLUÍDO · +50 ★' : '+50 ★') + '</span>' +
        '</div>' +
        '<h3 class="card-title">' + q.title + '</h3>' +
        '<p class="card-body" style="margin-top: 8px; font-size: 1rem;">' + q.prompt + '</p>';

      var fb = document.createElement('div');
      fb.className = 'mission-feedback';
      if (done) {
        fb.className = 'mission-feedback is-ok';
        fb.textContent = 'Muito bem! ' + q.explain;
      } else {
        fb.style.display = 'none';
      }

      var opts = document.createElement('div');
      opts.className = 'options-list';

      q.options.forEach(function (optText, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.textContent = optText;
        btn.disabled = done;
        btn.addEventListener('click', function () {
          fb.style.display = 'block';
          if (idx === q.answer) {
            playWinSound();
            if (state.quizzesDone.indexOf(q.id) === -1) {
              state.quizzesDone.push(q.id);
            }
            updateHud();
            renderQuizzes();
          } else {
            beep(180, 140);
            fb.className = 'mission-feedback is-err';
            fb.textContent = 'Quase! Tente outra resposta.';
          }
        });
        opts.appendChild(btn);
      });

      card.appendChild(opts);
      card.appendChild(fb);
      container.appendChild(card);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var nameInput = document.getElementById('player-name');
    nameInput.value = state.name || 'Explorador';
    nameInput.addEventListener('input', function () {
      state.name = this.value.trim() || 'Explorador';
      saveState();
      updateSharePreview(calcXp());
    });

    document.getElementById('sound-toggle').addEventListener('click', function () {
      soundOn = !soundOn;
      this.textContent = soundOn ? '[SOM: ON]' : '[SOM: OFF]';
      this.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    });

    document.querySelectorAll('.cmd-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRunning || robotQueue.length >= 16) return;
        robotQueue.push(this.getAttribute('data-dir'));
        beep(420, 45);
        renderRobotQueue();
      });
    });

    document.getElementById('robot-run').addEventListener('click', runRobot);
    document.getElementById('robot-clear').addEventListener('click', function () {
      if (isRunning) return;
      robotQueue = [];
      robotPos = copyPos(ROBOT_LEVELS[robotLevelIdx].start);
      document.getElementById('robot-feedback').style.display = 'none';
      renderRobotQueue();
      renderRobotBoard();
    });

    document.getElementById('robot-next').addEventListener('click', function () {
      if (robotLevelIdx < ROBOT_LEVELS.length - 1) {
        robotLevelIdx += 1;
        robotQueue = [];
        robotPos = copyPos(ROBOT_LEVELS[robotLevelIdx].start);
        this.style.display = 'none';
        document.getElementById('robot-feedback').style.display = 'none';
        renderRobotQueue();
        renderRobotBoard();
      }
    });

    document.getElementById('new-lamp-target').addEventListener('click', newLampChallenge);

    document.getElementById('pixel-smile').addEventListener('click', function () {
      pixels = [
        0, 1, 0, 1, 0,
        0, 1, 0, 1, 0,
        0, 0, 0, 0, 0,
        1, 0, 0, 0, 1,
        0, 1, 1, 1, 0
      ];
      playWinSound();
      renderPixels();
    });

    document.getElementById('pixel-clear').addEventListener('click', function () {
      pixels = new Array(25).fill(0);
      renderPixels();
    });

    document.getElementById('copy-share').addEventListener('click', function () {
      var text = document.getElementById('share-preview').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
      this.textContent = 'Copiado! ✅';
      var self = this;
      setTimeout(function () { self.textContent = 'Copiar Resumo 🏆'; }, 1800);
    });

    document.getElementById('reset-progress').addEventListener('click', function () {
      state = { name: state.name, robotDone: [], quizzesDone: [], lampWins: 0, badges: [] };
      robotLevelIdx = 0;
      robotQueue = [];
      robotPos = copyPos(ROBOT_LEVELS[0].start);
      lamps = [0, 0, 0, 0];
      lampTarget = 5;
      pixels = new Array(25).fill(0);
      document.getElementById('robot-feedback').style.display = 'none';
      document.getElementById('robot-next').style.display = 'none';
      saveState();
      updateHud();
      renderRobotBoard();
      renderRobotQueue();
      renderLamps();
      renderPixels();
      renderQuizzes();
    });

    updateHud();
    renderRobotBoard();
    renderRobotQueue();
    renderLamps();
    renderPixels();
    renderQuizzes();
  });
})();
