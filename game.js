(function () {
  'use strict';

  const BASE = ''; // относительно корня tarot_game для GitHub Pages
  const BACKS_COUNT = 7;
  const BACK_EXT = '.svg';

  let cards = [];
  let descriptions = {};
  let gameDeck = [];
  let currentIndex = 0;
  let totalCount = 0;
  let correctCount = 0;
  let chosenBack = 1;
  let answered = false;

  const screens = {
    welcome: document.getElementById('screen-welcome'),
    quiz: document.getElementById('screen-quiz'),
    final: document.getElementById('screen-final'),
  };
  const progressEl = document.getElementById('progress');
  const card3d = document.getElementById('card-3d');
  const cardBackImg = document.getElementById('card-back-img');
  const cardFrontImg = document.getElementById('card-front-img');
  const cardNameEl = document.getElementById('card-name');
  const answersEl = document.getElementById('answers');
  const resultBlock = document.getElementById('result-block');
  const cardDescriptionEl = document.getElementById('card-description');
  const btnNext = document.getElementById('btn-next');
  const finalContent = document.getElementById('final-content');
  const btnRestart = document.getElementById('btn-restart');

  function showScreen(id) {
    Object.keys(screens).forEach(function (key) {
      screens[key].classList.toggle('active', screens[key].id === 'screen-' + id);
    });
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getRandomBack() {
    return 1 + Math.floor(Math.random() * BACKS_COUNT);
  }

  function getBackUrl(n) {
    return BASE + 'backs/back' + n + BACK_EXT;
  }

  function getCardImageUrl(id) {
    return BASE + 'tarot_cards/' + id + '.jpg';
  }

  function buildAnswerOptions(correctCard) {
    const values = cards.map(function (c) { return c.value; });
    const other = values.filter(function (v) { return v !== correctCard.value; });
    const wrong = shuffle(other).slice(0, 3);
    const options = shuffle([correctCard.value].concat(wrong));
    return options;
  }

  function renderQuestion() {
    answered = false;
    card3d.classList.remove('is-flipped');
    resultBlock.classList.add('hidden');

    const card = gameDeck[currentIndex];
    if (!card) return;

    progressEl.textContent = 'Карта ' + (currentIndex + 1) + ' из ' + totalCount;
    cardNameEl.textContent = card.name;

    cardBackImg.src = getBackUrl(chosenBack);
    cardBackImg.alt = 'Рубашка карты';
    cardFrontImg.src = getCardImageUrl(card.id);
    cardFrontImg.alt = card.name;

    const options = buildAnswerOptions(card);
    answersEl.innerHTML = '';
    options.forEach(function (value) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'answer-btn';
      btn.textContent = value;
      btn.addEventListener('click', function () { onAnswer(btn, value, card); });
      answersEl.appendChild(btn);
    });
  }

  function onAnswer(btn, value, card) {
    if (answered) return;
    answered = true;

    const isCorrect = value === card.value;
    if (isCorrect) correctCount++;

    const buttons = answersEl.querySelectorAll('.answer-btn');
    buttons.forEach(function (b) {
      b.classList.add('disabled');
      if (b.textContent === card.value) b.classList.add('correct');
      else if (b === btn && !isCorrect) b.classList.add('wrong');
    });

    card3d.classList.add('is-flipped');

    const desc = descriptions[card.id] || 'Описание недоступно.';
    cardDescriptionEl.innerHTML = desc.replace(/&mdash;/g, '—').replace(/&nbsp;/g, '\u00A0');
    resultBlock.classList.remove('hidden');
  }

  function runConfetti(options) {
    if (typeof confetti !== 'function') return;
    const opts = options || { particleCount: 80, spread: 60, origin: { y: 0.7 } };
    confetti(opts);
    setTimeout(function () {
      confetti({ particleCount: 50, spread: 100, origin: { y: 0.6 } });
    }, 200);
  }

  function runSuperConfetti() {
    if (typeof confetti !== 'function') return;
    const duration = 3000;
    const end = Date.now() + duration;
    (function frame() {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#c9a227', '#ffd700', '#fff', '#1a1225'],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#c9a227', '#ffd700', '#fff', '#1a1225'],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }

  function showFinal() {
    showScreen('final');
    const total = totalCount;
    const correct = correctCount;
    const isSuper = total === 35;
    const allCorrect = correct === total;
    const goodEnough = total > 0 && correct >= Math.ceil(total * 0.8);

    let title = '';
    let text = '';

    if (isSuper && allCorrect) {
      title = 'Поздравляем! Вы настоящий колдун!';
      text = 'Теперь вы можете преподавать в Хогвартсе и ещё где-нибудь в магическом мире. Все карты отгаданы!';
      runSuperConfetti();
    } else if (allCorrect && !isSuper) {
      title = 'Поздравляем!';
      text = 'Вы отгадали все карты!';
      runConfetti();
    } else if (goodEnough) {
      title = 'Игра окончена';
      text = 'Вы хорошо постарались и отгадали почти все карты!';
      runConfetti({ particleCount: 50 });
    } else {
      title = 'Игра окончена';
      text = 'В следующий раз попробуй угадать больше!';
    }

    finalContent.innerHTML = '<h2>' + title + '</h2><p>' + text + '</p>';
  }

  function nextQuestion() {
    currentIndex++;
    if (currentIndex >= totalCount) {
      showFinal();
      return;
    }
    renderQuestion();
  }

  function startGame(count) {
    totalCount = Math.min(count, cards.length);
    gameDeck = shuffle(cards).slice(0, totalCount);
    currentIndex = 0;
    correctCount = 0;
    chosenBack = getRandomBack();
    showScreen('quiz');
    renderQuestion();
  }

  function init() {
    var modeButtons = document.querySelectorAll('.mode-btn');
    Promise.all([
      fetch(BASE + 'data/cards.json').then(function (r) { return r.json(); }),
      fetch(BASE + 'data/descriptions.json').then(function (r) { return r.json(); }),
    ]).then(function (results) {
      cards = results[0];
      descriptions = results[1];
      modeButtons.forEach(function (b) { b.disabled = false; });
    }).catch(function (err) {
      console.error(err);
      cards = [];
      descriptions = {};
    });

    modeButtons.forEach(function (btn) {
      btn.disabled = true;
      btn.addEventListener('click', function () {
        const count = parseInt(btn.getAttribute('data-count'), 10);
        if (cards.length > 0) startGame(count);
      });
    });

    btnNext.addEventListener('click', nextQuestion);
    btnRestart.addEventListener('click', function () {
      showScreen('welcome');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
