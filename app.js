// ===== Quiz App - Open Trivia DB =====

const API_BASE = 'https://opentdb.com';

// DOM Elements
const screens = {
    setup: document.getElementById('setup-screen'),
    quiz: document.getElementById('quiz-screen'),
    results: document.getElementById('results-screen'),
    scores: document.getElementById('scores-screen'),
};

const els = {
    categorySelect: document.getElementById('category-select'),
    difficultySelect: document.getElementById('difficulty-select'),
    amountSelect: document.getElementById('amount-select'),
    startBtn: document.getElementById('start-btn'),
    viewScoresBtn: document.getElementById('view-scores-btn'),
    questionCounter: document.getElementById('question-counter'),
    quizCategory: document.getElementById('quiz-category'),
    timerCircle: document.getElementById('timer-circle'),
    timerText: document.getElementById('timer-text'),
    progressBar: document.getElementById('progress-bar'),
    questionText: document.getElementById('question-text'),
    answersContainer: document.getElementById('answers-container'),
    scoreDisplay: document.getElementById('score-display'),
    nextBtn: document.getElementById('next-btn'),
    resultsEmoji: document.getElementById('results-emoji'),
    resultsTitle: document.getElementById('results-title'),
    resultsSubtitle: document.getElementById('results-subtitle'),
    statCorrect: document.getElementById('stat-correct'),
    statWrong: document.getElementById('stat-wrong'),
    statScore: document.getElementById('stat-score'),
    resultsBreakdown: document.getElementById('results-breakdown'),
    retryBtn: document.getElementById('retry-btn'),
    homeBtn: document.getElementById('home-btn'),
    resultsScoresBtn: document.getElementById('results-scores-btn'),
    scoresList: document.getElementById('scores-list'),
    scoresHomeBtn: document.getElementById('scores-home-btn'),
    clearScoresBtn: document.getElementById('clear-scores-btn'),
};

// State
let state = {
    questions: [],
    currentIndex: 0,
    score: 0,
    answers: [],       // { question, correct, selected, allAnswers, isCorrect }
    timer: null,
    timeLeft: 15,
    settings: {
        category: '',
        difficulty: 'medium',
        amount: 10,
    },
};

const TIMER_DURATION = 15;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 20; // r=20

// ===== Screen Navigation =====

function showScreen(name) {
    const current = document.querySelector('.screen.active');
    if (current) {
        current.classList.add('exiting');
        current.addEventListener('animationend', () => {
            current.classList.remove('active', 'exiting');
            screens[name].classList.add('active');
        }, { once: true });
    } else {
        screens[name].classList.add('active');
    }
}

// ===== Categories =====

async function loadCategories() {
    try {
        const res = await fetch(`${API_BASE}/api_category.php`);
        const data = await res.json();
        const categories = data.trivia_categories;

        els.categorySelect.innerHTML = '<option value="">Any Category</option>';
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = cat.name.replace(/^Entertainment:\s*|^Science:\s*/i, '');
            els.categorySelect.appendChild(opt);
        });
    } catch (err) {
        els.categorySelect.innerHTML = '<option value="">Any Category (offline)</option>';
    }
}

// ===== Fetch Questions =====

async function fetchQuestions() {
    const { category, difficulty, amount } = state.settings;
    let url = `${API_BASE}/api.php?amount=${amount}&type=multiple&difficulty=${difficulty}`;
    if (category) url += `&category=${category}`;

    const res = await fetch(url);
    const data = await res.json();

    if (data.response_code !== 0 || !data.results.length) {
        throw new Error('Could not fetch questions. Try different settings.');
    }

    return data.results.map(q => ({
        question: decodeHTML(q.question),
        correct: decodeHTML(q.correct_answer),
        incorrect: q.incorrect_answers.map(a => decodeHTML(a)),
        category: decodeHTML(q.category),
        difficulty: q.difficulty,
    }));
}

function decodeHTML(html) {
    const txt = document.createElement('textarea');
    txt.innerHTML = html;
    return txt.value;
}

// ===== Start Quiz =====

async function startQuiz() {
    state.settings.category = els.categorySelect.value;
    state.settings.difficulty = els.difficultySelect.value;
    state.settings.amount = parseInt(els.amountSelect.value);

    // Show loading
    els.startBtn.disabled = true;
    els.startBtn.textContent = 'Loading...';

    try {
        state.questions = await fetchQuestions();
        state.currentIndex = 0;
        state.score = 0;
        state.answers = [];

        showScreen('quiz');
        showQuestion();
    } catch (err) {
        alert(err.message || 'Failed to load questions. Please try again.');
    } finally {
        els.startBtn.disabled = false;
        els.startBtn.textContent = 'Start Quiz';
    }
}

// ===== Show Question =====

function showQuestion() {
    const q = state.questions[state.currentIndex];
    const total = state.questions.length;

    // Header
    els.questionCounter.textContent = `Question ${state.currentIndex + 1} / ${total}`;
    els.quizCategory.textContent = q.category;
    els.scoreDisplay.textContent = `Score: ${state.score}`;

    // Progress bar
    els.progressBar.style.width = `${((state.currentIndex) / total) * 100}%`;

    // Question
    const container = document.getElementById('question-container');
    container.style.animation = 'none';
    container.offsetHeight; // trigger reflow
    container.style.animation = '';

    els.questionText.textContent = q.question;

    // Shuffle answers
    const answers = shuffle([q.correct, ...q.incorrect]);
    const letters = ['A', 'B', 'C', 'D'];

    els.answersContainer.innerHTML = answers.map((ans, i) => `
        <button class="answer-btn" data-answer="${escapeAttr(ans)}">
            <span class="answer-letter">${letters[i]}</span>
            <span class="answer-text">${ans}</span>
            <span class="answer-icon"></span>
        </button>
    `).join('');

    // Add click listeners
    els.answersContainer.querySelectorAll('.answer-btn').forEach(btn => {
        btn.addEventListener('click', () => handleAnswer(btn));
    });

    // Reset and start timer
    els.nextBtn.disabled = true;
    startTimer();
}

function escapeAttr(str) {
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ===== Handle Answer =====

function handleAnswer(selectedBtn) {
    stopTimer();

    const q = state.questions[state.currentIndex];
    const selected = selectedBtn.dataset.answer;
    // Decode the attribute back
    const decodedSelected = selected.replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const isCorrect = decodedSelected === q.correct;

    if (isCorrect) state.score++;

    // Record answer
    state.answers.push({
        question: q.question,
        correct: q.correct,
        selected: decodedSelected,
        isCorrect,
    });

    // Visual feedback
    const allBtns = els.answersContainer.querySelectorAll('.answer-btn');
    allBtns.forEach(btn => {
        btn.disabled = true;
        const btnAnswer = btn.dataset.answer.replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        if (btnAnswer === q.correct) {
            btn.classList.add('correct');
            btn.querySelector('.answer-icon').textContent = '\u2713';
        } else if (btn === selectedBtn && !isCorrect) {
            btn.classList.add('wrong');
            btn.querySelector('.answer-icon').textContent = '\u2717';
        } else {
            btn.classList.add('dimmed');
        }
    });

    // Update score display
    els.scoreDisplay.textContent = `Score: ${state.score}`;

    // Enable next
    els.nextBtn.disabled = false;
}

function handleTimeout() {
    // Record as wrong (no selection)
    const q = state.questions[state.currentIndex];
    state.answers.push({
        question: q.question,
        correct: q.correct,
        selected: null,
        isCorrect: false,
    });

    // Show correct answer
    const allBtns = els.answersContainer.querySelectorAll('.answer-btn');
    allBtns.forEach(btn => {
        btn.disabled = true;
        const btnAnswer = btn.dataset.answer.replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        if (btnAnswer === q.correct) {
            btn.classList.add('correct');
            btn.querySelector('.answer-icon').textContent = '\u2713';
        } else {
            btn.classList.add('dimmed');
        }
    });

    els.nextBtn.disabled = false;
}

// ===== Timer =====

function startTimer() {
    state.timeLeft = TIMER_DURATION;
    updateTimerDisplay();

    els.timerCircle.classList.remove('warning', 'danger');
    els.timerText.classList.remove('warning', 'danger');

    state.timer = setInterval(() => {
        state.timeLeft--;
        updateTimerDisplay();

        if (state.timeLeft <= 5 && state.timeLeft > 3) {
            els.timerCircle.classList.add('warning');
            els.timerText.classList.add('warning');
        } else if (state.timeLeft <= 3) {
            els.timerCircle.classList.remove('warning');
            els.timerCircle.classList.add('danger');
            els.timerText.classList.remove('warning');
            els.timerText.classList.add('danger');
        }

        if (state.timeLeft <= 0) {
            stopTimer();
            handleTimeout();
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(state.timer);
    state.timer = null;
}

function updateTimerDisplay() {
    els.timerText.textContent = state.timeLeft;
    const offset = CIRCLE_CIRCUMFERENCE * (1 - state.timeLeft / TIMER_DURATION);
    els.timerCircle.style.strokeDashoffset = offset;
}

// ===== Next Question / Show Results =====

function nextQuestion() {
    state.currentIndex++;
    if (state.currentIndex < state.questions.length) {
        showQuestion();
    } else {
        showResults();
    }
}

// ===== Results =====

function showResults() {
    stopTimer();

    const total = state.questions.length;
    const correct = state.score;
    const wrong = total - correct;
    const pct = Math.round((correct / total) * 100);

    // Emoji and title
    let emoji, title;
    if (pct === 100) { emoji = '\uD83C\uDFC6'; title = 'Perfect Score!'; }
    else if (pct >= 80) { emoji = '\uD83C\uDF1F'; title = 'Excellent!'; }
    else if (pct >= 60) { emoji = '\uD83D\uDC4D'; title = 'Good Job!'; }
    else if (pct >= 40) { emoji = '\uD83E\uDD14'; title = 'Not Bad!'; }
    else { emoji = '\uD83D\uDCAA'; title = 'Keep Trying!'; }

    els.resultsEmoji.textContent = emoji;
    els.resultsTitle.textContent = title;
    els.resultsSubtitle.textContent = `You scored ${correct} out of ${total} (${pct}%)`;

    els.statCorrect.textContent = correct;
    els.statWrong.textContent = wrong;
    els.statScore.textContent = `${pct}%`;

    // Breakdown
    els.resultsBreakdown.innerHTML = state.answers.map((a, i) => {
        const icon = a.isCorrect ? '\u2705' : '\u274C';
        let answerHtml;
        if (a.isCorrect) {
            answerHtml = `Your answer: <span class="correct-answer">${a.selected}</span>`;
        } else if (a.selected === null) {
            answerHtml = `Time's up! Correct: <span class="correct-answer">${a.correct}</span>`;
        } else {
            answerHtml = `Your answer: <span class="your-answer">${a.selected}</span> &mdash; Correct: <span class="correct-answer">${a.correct}</span>`;
        }
        return `
            <div class="breakdown-item">
                <span class="breakdown-icon">${icon}</span>
                <div class="breakdown-content">
                    <div class="breakdown-question">${i + 1}. ${a.question}</div>
                    <div class="breakdown-answer">${answerHtml}</div>
                </div>
            </div>
        `;
    }).join('');

    // Save high score
    saveHighScore(pct, correct, total);

    // Update progress bar to 100%
    els.progressBar.style.width = '100%';

    showScreen('results');
}

// ===== High Scores =====

function getHighScores() {
    try {
        return JSON.parse(localStorage.getItem('quizAppHighScores')) || [];
    } catch {
        return [];
    }
}

function saveHighScore(pct, correct, total) {
    const scores = getHighScores();
    const categoryName = els.quizCategory.textContent || 'Mixed';
    const difficulty = state.settings.difficulty;

    scores.push({
        pct,
        correct,
        total,
        category: categoryName,
        difficulty: difficulty.charAt(0).toUpperCase() + difficulty.slice(1),
        date: new Date().toLocaleDateString(),
    });

    // Sort by pct desc, keep top 20
    scores.sort((a, b) => b.pct - a.pct || b.correct - a.correct);
    localStorage.setItem('quizAppHighScores', JSON.stringify(scores.slice(0, 20)));
}

function renderHighScores() {
    const scores = getHighScores();

    if (!scores.length) {
        els.scoresList.innerHTML = '<p class="no-scores">No scores yet. Play a quiz!</p>';
        return;
    }

    els.scoresList.innerHTML = scores.map((s, i) => {
        let rankClass = '';
        if (i === 0) rankClass = 'gold';
        else if (i === 1) rankClass = 'silver';
        else if (i === 2) rankClass = 'bronze';

        return `
            <div class="score-entry">
                <span class="score-rank ${rankClass}">${i + 1}</span>
                <div class="score-details">
                    <div class="score-meta">${s.category} &middot; ${s.difficulty}</div>
                    <div class="score-info">${s.correct}/${s.total} correct &middot; ${s.date}</div>
                </div>
                <span class="score-pct">${s.pct}%</span>
            </div>
        `;
    }).join('');
}

// ===== Utilities =====

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ===== Event Listeners =====

els.startBtn.addEventListener('click', startQuiz);

els.nextBtn.addEventListener('click', nextQuestion);

els.viewScoresBtn.addEventListener('click', () => {
    renderHighScores();
    showScreen('scores');
});

els.retryBtn.addEventListener('click', startQuiz);

els.homeBtn.addEventListener('click', () => showScreen('setup'));

els.resultsScoresBtn.addEventListener('click', () => {
    renderHighScores();
    showScreen('scores');
});

els.scoresHomeBtn.addEventListener('click', () => showScreen('setup'));

els.clearScoresBtn.addEventListener('click', () => {
    if (confirm('Clear all high scores?')) {
        localStorage.removeItem('quizAppHighScores');
        renderHighScores();
    }
});

// Keyboard shortcut: Enter for next
document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !els.nextBtn.disabled && screens.quiz.classList.contains('active')) {
        nextQuestion();
    }
});

// ===== Init =====
loadCategories();
