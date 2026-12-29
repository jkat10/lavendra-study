import { getState, mutate } from '../core/store.js';
import { escapeHtml, toDateKey, formatMMSS, formatShortDate, uid } from '../core/utils.js';
import { icon } from '../components/icons.js';
import { openModal, closeModal, showToast } from '../components/ui.js';

let mcqState = {
  screen: 'setup', // 'setup' | 'quiz' | 'result'
  subject: 'All',
  difficulty: 'All',
  count: 10,
  mode: 'practice', // 'practice' | 'exam'
  poolType: 'all', // 'all' | 'bookmarked' | 'wrong'
  marking: '2/-0.66', // '2/-0.66' | '4/-1' | '1/0'
  questions: [],
  currentIndex: 0,
  answers: {}, // qId -> optionIndex
  startedAt: null,
  elapsedSecs: 0,
  timerInterval: null,
  lastResult: null,
  keyHandler: null
};

function clearMcqTimers() {
  if (mcqState.timerInterval) {
    clearInterval(mcqState.timerInterval);
    mcqState.timerInterval = null;
  }
  if (mcqState.keyHandler) {
    document.removeEventListener('keydown', mcqState.keyHandler);
    mcqState.keyHandler = null;
  }
}

export function leaveMcqView() {
  clearMcqTimers();
}

function parseMarking(str) {
  const [pos, neg] = str.split('/').map(Number);
  return { pos: pos || 1, neg: Math.abs(neg || 0) };
}

export function renderMcq(container) {
  clearMcqTimers();
  if (mcqState.screen === 'quiz') {
    renderQuizScreen(container);
  } else if (mcqState.screen === 'result') {
    renderResultScreen(container);
  } else {
    renderSetupScreen(container);
  }
}

function renderSetupScreen(container) {
  const state = getState();
  const subjects = ['All', ...Array.from(new Set(state.mcqs.map(q => q.subjectName)))];
  const bookmarkedCount = state.bookmarkedMcqIds.filter(id => state.mcqs.some(q => q.id === id)).length;
  const wrongCount = state.wrongMcqIds.filter(id => state.mcqs.some(q => q.id === id)).length;

  const matchingPool = getFilteredPool(state);

  container.innerHTML = `
    <div class="stack-lg">
      <section class="grid-dash">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Configure MCQ Practice Session</h2>
              <p class="card-subtitle">${state.mcqs.length} curated exam questions with explanations</p>
            </div>
            <button class="btn btn-soft btn-sm" type="button" id="mcq-add-q-btn">
              ${icon('plus', 14)} Add Question
            </button>
          </div>

          <div class="stack-md">
            <div>
              <div class="field-label mb-2">Question Pool</div>
              <div class="pill-tabs">
                <button class="pill-tab ${mcqState.poolType === 'all' ? 'active' : ''}" type="button" data-pool="all">All (${state.mcqs.length})</button>
                <button class="pill-tab ${mcqState.poolType === 'bookmarked' ? 'active' : ''}" type="button" data-pool="bookmarked">Bookmarked (${bookmarkedCount})</button>
                <button class="pill-tab ${mcqState.poolType === 'wrong' ? 'active' : ''}" type="button" data-pool="wrong">Wrong Review (${wrongCount})</button>
              </div>
            </div>

            <div class="form-grid">
              <div class="field">
                <label class="field-label" for="mcq-sel-subject">Subject</label>
                <select class="select" id="mcq-sel-subject">
                  ${subjects.map(sub => `<option value="${escapeHtml(sub)}" ${mcqState.subject === sub ? 'selected' : ''}>${escapeHtml(sub)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="mcq-sel-diff">Difficulty</label>
                <select class="select" id="mcq-sel-diff">
                  ${['All', 'Easy', 'Medium', 'Hard'].map(d => `<option value="${d}" ${mcqState.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="mcq-sel-count">Question Count</label>
                <select class="select" id="mcq-sel-count">
                  ${[5, 10, 15, 25, 999].map(c => `<option value="${c}" ${mcqState.count === c ? 'selected' : ''}>${c === 999 ? `All Available (${matchingPool.length})` : `${c} Questions`}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="mcq-sel-mark">Marking Scheme</label>
                <select class="select" id="mcq-sel-mark">
                  <option value="2/-0.66" ${mcqState.marking === '2/-0.66' ? 'selected' : ''}>UPSC Style (+2 / −0.66)</option>
                  <option value="4/-1" ${mcqState.marking === '4/-1' ? 'selected' : ''}>JEE / NEET (+4 / −1)</option>
                  <option value="1/0" ${mcqState.marking === '1/0' ? 'selected' : ''}>Practice (+1 / No negative)</option>
                </select>
              </div>
            </div>

            <div>
              <div class="field-label mb-2">Quiz Mode</div>
              <div class="grid-2" style="gap:10px;">
                <button class="card" type="button" data-mode="practice" style="text-align:left; padding:14px; cursor:pointer; border-color:${mcqState.mode === 'practice' ? 'var(--lav-400)' : 'var(--border-subtle)'}; background:${mcqState.mode === 'practice' ? 'var(--lav-50)' : 'var(--bg-surface)'};">
                  <div style="font-weight:600; font-size:13.5px; color:var(--ink-900);">Instant Practice</div>
                  <div style="font-size:12px; color:var(--ink-500); margin-top:2px;">Immediate answer check & detailed explanation after each pick.</div>
                </button>
                <button class="card" type="button" data-mode="exam" style="text-align:left; padding:14px; cursor:pointer; border-color:${mcqState.mode === 'exam' ? 'var(--pink-400)' : 'var(--border-subtle)'}; background:${mcqState.mode === 'exam' ? 'var(--pink-50)' : 'var(--bg-surface)'};">
                  <div style="font-weight:600; font-size:13.5px; color:var(--ink-900);">Exam Mode</div>
                  <div style="font-size:12px; color:var(--ink-500); margin-top:2px;">No hints while attempting; complete scorecard revealed on submit.</div>
                </button>
              </div>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; padding-top:6px;">
              <span style="font-size:13px; color:var(--ink-500);">
                <strong style="color:var(--ink-900);">${matchingPool.length}</strong> question${matchingPool.length === 1 ? '' : 's'} match your filters
              </span>
              <button class="btn btn-gradient btn-lg" type="button" id="mcq-start-btn" ${matchingPool.length ? '' : 'disabled'}>
                ${icon('play', 16)} Start Session
              </button>
            </div>
          </div>
        </div>

        <!-- Practice History Sidebar -->
        <aside class="stack-md">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Recent Practice</h2>
                <p class="card-subtitle">Saved automatically to your streak</p>
              </div>
            </div>
            ${state.mcqHistory.length ? `
              <div class="stack-sm">
                ${[...state.mcqHistory].reverse().slice(0, 6).map(h => {
                  const acc = h.total ? Math.round((h.correct / h.total) * 100) : 0;
                  return `
                    <div class="session-log-item">
                      <div style="min-width:0;">
                        <div style="font-size:13px; font-weight:600; color:var(--ink-900); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(h.subjectName)}</div>
                        <div style="font-size:11.5px; color:var(--ink-400);">${formatShortDate(h.date)} · ${h.correct}/${h.total} right</div>
                      </div>
                      <span class="chip ${acc >= 75 ? 'chip-mint' : acc >= 55 ? 'chip-lav' : 'chip-rose'} tabular">${acc}%</span>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="empty-state" style="padding:20px 10px;"><div class="empty-state-desc">Complete a quiz to track accuracy here.</div></div>
            `}
          </div>

          <div class="card-soft">
            <div style="font-size:12.5px; font-weight:600; color:var(--lav-700); margin-bottom:4px;">Keyboard Shortcuts</div>
            <p style="font-size:12.5px; color:var(--ink-700); line-height:1.55;">
              Use keys <strong>1–4</strong> (or <strong>A–D</strong>) to select an option, <strong>← / →</strong> to move between questions, and <strong>B</strong> to bookmark tricky ones for later.
            </p>
          </div>
        </aside>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-pool]').forEach(b => {
    b.addEventListener('click', () => {
      mcqState.poolType = b.getAttribute('data-pool');
      renderSetupScreen(container);
    });
  });

  container.querySelector('#mcq-sel-subject')?.addEventListener('change', e => {
    mcqState.subject = e.target.value;
    renderSetupScreen(container);
  });

  container.querySelector('#mcq-sel-diff')?.addEventListener('change', e => {
    mcqState.difficulty = e.target.value;
    renderSetupScreen(container);
  });

  container.querySelector('#mcq-sel-count')?.addEventListener('change', e => {
    mcqState.count = Number(e.target.value);
  });

  container.querySelector('#mcq-sel-mark')?.addEventListener('change', e => {
    mcqState.marking = e.target.value;
  });

  container.querySelectorAll('[data-mode]').forEach(b => {
    b.addEventListener('click', () => {
      mcqState.mode = b.getAttribute('data-mode');
      renderSetupScreen(container);
    });
  });

  container.querySelector('#mcq-add-q-btn')?.addEventListener('click', () => openAddQuestionModal(container));

  container.querySelector('#mcq-start-btn')?.addEventListener('click', () => {
    const pool = shuffle([...getFilteredPool(getState())]);
    const selected = pool.slice(0, mcqState.count);
    if (!selected.length) return;
    startQuizWithQuestions(selected, container);
  });
}

function getFilteredPool(state) {
  let pool = state.mcqs;
  if (mcqState.poolType === 'bookmarked') {
    const set = new Set(state.bookmarkedMcqIds);
    pool = pool.filter(q => set.has(q.id));
  } else if (mcqState.poolType === 'wrong') {
    const set = new Set(state.wrongMcqIds);
    pool = pool.filter(q => set.has(q.id));
  }
  if (mcqState.subject !== 'All') pool = pool.filter(q => q.subjectName === mcqState.subject);
  if (mcqState.difficulty !== 'All') pool = pool.filter(q => q.difficulty === mcqState.difficulty);
  return pool;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function startQuizWithQuestions(questions, container) {
  mcqState.screen = 'quiz';
  mcqState.questions = questions;
  mcqState.currentIndex = 0;
  mcqState.answers = {};
  mcqState.startedAt = Date.now();
  mcqState.elapsedSecs = 0;
  renderQuizScreen(container);
}

function renderQuizScreen(container) {
  const state = getState();
  const q = mcqState.questions[mcqState.currentIndex];
  if (!q) {
    mcqState.screen = 'setup';
    renderSetupScreen(container);
    return;
  }

  const picked = mcqState.answers[q.id];
  const isAnswered = picked !== undefined;
  const revealNow = mcqState.mode === 'practice' && isAnswered;
  const isBookmarked = state.bookmarkedMcqIds.includes(q.id);
  const letters = ['A', 'B', 'C', 'D'];

  const dotsHtml = mcqState.questions.map((item, idx) => {
    const ans = mcqState.answers[item.id];
    const cls = ['mcq-dot'];
    if (idx === mcqState.currentIndex) cls.push('current');
    else if (ans !== undefined) {
      if (mcqState.mode === 'practice') cls.push(ans === item.correctIndex ? 'correct' : 'wrong');
      else cls.push('answered');
    }
    if (state.bookmarkedMcqIds.includes(item.id)) cls.push('bookmarked');
    return `<button class="${cls.join(' ')}" type="button" data-jump-q="${idx}">${idx + 1}</button>`;
  }).join('');

  container.innerHTML = `
    <div class="mcq-card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" type="button" id="mcq-exit-btn">${icon('chevLeft', 15)} Exit</button>
          <span class="chip chip-lav">${escapeHtml(q.subjectName)}</span>
          <span class="chip ${q.difficulty === 'Hard' ? 'chip-rose' : q.difficulty === 'Easy' ? 'chip-mint' : 'chip-amber'}">${q.difficulty}</span>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="chip chip-neutral tabular" id="mcq-elapsed-chip">${icon('clock', 13)} ${formatMMSS(mcqState.elapsedSecs)}</span>
          <button class="icon-btn" type="button" id="mcq-bookmark-btn" title="Bookmark question (B)" style="${isBookmarked ? 'color:var(--pink-500); background:var(--pink-50);' : ''}">
            ${icon(isBookmarked ? 'bookmarkFill' : 'bookmark', 17)}
          </button>
        </div>
      </div>

      <div class="mcq-nav-dots">${dotsHtml}</div>

      <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--ink-400); margin-bottom:6px;">
        <span>Question ${mcqState.currentIndex + 1} of ${mcqState.questions.length}</span>
        <span>${Object.keys(mcqState.answers).length} answered</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${Math.round(((mcqState.currentIndex + 1) / mcqState.questions.length) * 100)}%;"></div>
      </div>

      <h2 class="mcq-q-text">${escapeHtml(q.question)}</h2>

      <div class="mcq-options">
        ${q.options.map((opt, idx) => {
          let cls = 'mcq-option';
          if (revealNow) {
            if (idx === q.correctIndex) cls += ' correct';
            else if (idx === picked && picked !== q.correctIndex) cls += ' wrong';
          } else if (picked === idx) {
            cls += ' selected';
          }
          return `
            <button class="${cls}" type="button" data-pick-opt="${idx}" ${revealNow ? 'disabled' : ''}>
              <span class="mcq-letter">${letters[idx]}</span>
              <span style="flex:1; line-height:1.45; font-size:14.5px; color:var(--ink-900);">${escapeHtml(opt)}</span>
              ${revealNow && idx === q.correctIndex ? `<span style="color:var(--mint-600);">${icon('check', 18)}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${revealNow ? `
        <div class="mcq-explanation" style="background:${picked === q.correctIndex ? 'var(--mint-50)' : 'var(--rose-50)'}; border-color:${picked === q.correctIndex ? 'var(--mint-100)' : 'var(--rose-100)'};">
          <div style="font-weight:700; color:${picked === q.correctIndex ? 'var(--mint-600)' : 'var(--rose-600)'}; margin-bottom:4px;">
            ${picked === q.correctIndex ? 'Correct Answer!' : `Incorrect — Correct option is ${letters[q.correctIndex]}`}
          </div>
          <div>${escapeHtml(q.explanation || 'No explanation provided.')}</div>
        </div>
      ` : ''}

      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:24px; padding-top:18px; border-top:1px solid var(--border-subtle); flex-wrap:wrap;">
        <button class="btn btn-outline" type="button" id="mcq-prev-btn" ${mcqState.currentIndex === 0 ? 'disabled' : ''}>
          ${icon('chevLeft', 15)} Previous
        </button>
        <div style="display:flex; gap:10px;">
          ${mcqState.currentIndex < mcqState.questions.length - 1 ? `
            <button class="btn btn-primary" type="button" id="mcq-next-btn">
              Next ${icon('chevRight', 15)}
            </button>
          ` : ''}
          <button class="btn btn-gradient" type="button" id="mcq-submit-btn">
            Submit & Review
          </button>
        </div>
      </div>
    </div>
  `;

  // Start elapsed timer
  mcqState.timerInterval = setInterval(() => {
    mcqState.elapsedSecs = Math.floor((Date.now() - mcqState.startedAt) / 1000);
    const chip = document.getElementById('mcq-elapsed-chip');
    if (chip) chip.innerHTML = `${icon('clock', 13)} ${formatMMSS(mcqState.elapsedSecs)}`;
  }, 1000);

  // Handlers
  container.querySelector('#mcq-exit-btn')?.addEventListener('click', () => {
    clearMcqTimers();
    mcqState.screen = 'setup';
    renderSetupScreen(container);
  });

  container.querySelector('#mcq-bookmark-btn')?.addEventListener('click', () => {
    mutate(s => {
      const idx = s.bookmarkedMcqIds.indexOf(q.id);
      if (idx === -1) s.bookmarkedMcqIds.push(q.id);
      else s.bookmarkedMcqIds.splice(idx, 1);
    });
    renderQuizScreen(container);
  });

  container.querySelectorAll('[data-jump-q]').forEach(b => {
    b.addEventListener('click', () => {
      mcqState.currentIndex = Number(b.getAttribute('data-jump-q'));
      renderQuizScreen(container);
    });
  });

  container.querySelectorAll('[data-pick-opt]').forEach(b => {
    b.addEventListener('click', () => {
      const optIdx = Number(b.getAttribute('data-pick-opt'));
      mcqState.answers[q.id] = optIdx;
      renderQuizScreen(container);
    });
  });

  container.querySelector('#mcq-prev-btn')?.addEventListener('click', () => {
    if (mcqState.currentIndex > 0) {
      mcqState.currentIndex--;
      renderQuizScreen(container);
    }
  });

  container.querySelector('#mcq-next-btn')?.addEventListener('click', () => {
    if (mcqState.currentIndex < mcqState.questions.length - 1) {
      mcqState.currentIndex++;
      renderQuizScreen(container);
    }
  });

  container.querySelector('#mcq-submit-btn')?.addEventListener('click', () => finishQuiz(container));

  // Keyboard shortcuts
  mcqState.keyHandler = e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (document.getElementById('active-modal-backdrop')) return;
    const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
    const low = e.key.toLowerCase();
    if (low === 'b' && e.shiftKey) return;
    if (low in keyMap && !revealNow && low !== 'b') {
      mcqState.answers[q.id] = keyMap[low];
      renderQuizScreen(container);
    } else if (e.key === 'ArrowRight' && mcqState.currentIndex < mcqState.questions.length - 1) {
      mcqState.currentIndex++;
      renderQuizScreen(container);
    } else if (e.key === 'ArrowLeft' && mcqState.currentIndex > 0) {
      mcqState.currentIndex--;
      renderQuizScreen(container);
    } else if (low === 'b') {
      mutate(s => {
        const idx = s.bookmarkedMcqIds.indexOf(q.id);
        if (idx === -1) s.bookmarkedMcqIds.push(q.id);
        else s.bookmarkedMcqIds.splice(idx, 1);
      });
      renderQuizScreen(container);
    }
  };
  document.addEventListener('keydown', mcqState.keyHandler);
}

function finishQuiz(container) {
  clearMcqTimers();
  const elapsed = Math.floor((Date.now() - mcqState.startedAt) / 1000);
  const { pos, neg } = parseMarking(mcqState.marking);
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  const wrongIds = [];
  const clearedIds = [];

  mcqState.questions.forEach(q => {
    const ans = mcqState.answers[q.id];
    if (ans === undefined) skipped++;
    else if (ans === q.correctIndex) {
      correct++;
      clearedIds.push(q.id);
    } else {
      wrong++;
      wrongIds.push(q.id);
    }
  });

  const netScore = Number((correct * pos - wrong * neg).toFixed(2));
  const maxScore = Number((mcqState.questions.length * pos).toFixed(2));
  const accuracy = (correct + wrong) > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0;

  const subjectLabel = mcqState.subject === 'All' ? 'Mixed Practice' : mcqState.subject;

  mcqState.lastResult = {
    correct,
    wrong,
    skipped,
    netScore,
    maxScore,
    accuracy,
    elapsed,
    wrongIds,
    questions: [...mcqState.questions],
    answers: { ...mcqState.answers }
  };
  mcqState.screen = 'result';

  mutate(s => {
    // Update wrong bank: add newly missed, remove correctly answered
    const wrongSet = new Set(s.wrongMcqIds || []);
    wrongIds.forEach(id => wrongSet.add(id));
    clearedIds.forEach(id => wrongSet.delete(id));
    s.wrongMcqIds = Array.from(wrongSet);

    s.mcqHistory.push({
      id: uid('ma'),
      date: toDateKey(),
      subjectName: subjectLabel,
      total: mcqState.questions.length,
      correct,
      wrong,
      skipped,
      netScore,
      timeSecs: elapsed,
      wrongIds
    });
  });

  showToast(`Session logged: ${correct}/${mcqState.questions.length} correct`, 'success');
}

function renderResultScreen(container) {
  const res = mcqState.lastResult;
  if (!res) {
    mcqState.screen = 'setup';
    renderSetupScreen(container);
    return;
  }
  const letters = ['A', 'B', 'C', 'D'];
  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - res.accuracy / 100);

  container.innerHTML = `
    <div class="stack-lg" style="max-width:820px; margin:0 auto;">
      <section class="card-soft" style="text-align:center; padding:30px 24px;">
        <div style="position:relative; width:126px; height:126px; margin:0 auto 14px;">
          <svg width="126" height="126" viewBox="0 0 126 126" style="transform:rotate(-90deg);">
            <circle cx="63" cy="63" r="${r}" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="10" />
            <circle cx="63" cy="63" r="${r}" fill="none" stroke="#8768D0" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" />
          </svg>
          <div style="position:absolute; inset:0; display:grid; place-items:center;">
            <div>
              <div class="serif tabular" style="font-size:28px; color:var(--ink-900); line-height:1;">${res.accuracy}%</div>
              <div style="font-size:10.5px; color:var(--ink-400); font-weight:600; text-transform:uppercase;">Accuracy</div>
            </div>
          </div>
        </div>
        <h2 class="section-heading" style="font-size:25px;">Session Complete</h2>
        <p style="font-size:13.5px; color:var(--ink-500); margin-top:4px;">
          Net Score: <strong class="tabular">${res.netScore} / ${res.maxScore}</strong> · Time: <strong class="tabular">${formatMMSS(res.elapsed)}</strong>
        </p>

        <div class="grid-3 mt-3" style="max-width:440px; margin-left:auto; margin-right:auto; gap:10px;">
          <div style="padding:10px; border-radius:12px; background:#FFFFFF; border:1px solid var(--mint-100);">
            <div class="serif tabular" style="font-size:22px; color:var(--mint-600);">${res.correct}</div>
            <div style="font-size:11px; color:var(--ink-400);">Correct</div>
          </div>
          <div style="padding:10px; border-radius:12px; background:#FFFFFF; border:1px solid var(--rose-100);">
            <div class="serif tabular" style="font-size:22px; color:var(--rose-600);">${res.wrong}</div>
            <div style="font-size:11px; color:var(--ink-400);">Wrong</div>
          </div>
          <div style="padding:10px; border-radius:12px; background:#FFFFFF; border:1px solid var(--border-subtle);">
            <div class="serif tabular" style="font-size:22px; color:var(--ink-500);">${res.skipped}</div>
            <div style="font-size:11px; color:var(--ink-400);">Skipped</div>
          </div>
        </div>

        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-top:20px;">
          ${res.wrongIds.length ? `
            <button class="btn btn-pink" type="button" id="mcq-retry-wrong">
              ${icon('revision', 15)} Retry Wrong (${res.wrongIds.length})
            </button>
          ` : ''}
          <button class="btn btn-primary" type="button" id="mcq-new-session">New Practice Session</button>
        </div>
      </section>

      <section class="card">
        <h3 class="card-title mb-3">Detailed Question Review</h3>
        <div class="stack-sm">
          ${res.questions.map((q, idx) => {
            const ans = res.answers[q.id];
            const isOk = ans === q.correctIndex;
            const isSkip = ans === undefined;
            return `
              <div style="padding:14px; border-radius:14px; border:1px solid ${isOk ? 'var(--mint-100)' : isSkip ? 'var(--border-subtle)' : 'var(--rose-100)'}; background:${isOk ? 'var(--mint-50)' : isSkip ? 'var(--bg-surface-soft)' : 'var(--rose-50)'};">
                <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:5px; flex-wrap:wrap;">
                  <span style="font-size:12px; font-weight:700; color:var(--ink-700);">Q${idx + 1} · ${escapeHtml(q.subjectName)}</span>
                  <span class="chip ${isOk ? 'chip-mint' : isSkip ? 'chip-neutral' : 'chip-rose'}">${isOk ? 'Correct' : isSkip ? 'Skipped' : 'Wrong'}</span>
                </div>
                <div style="font-size:13.5px; font-weight:500; color:var(--ink-900); margin-bottom:6px;">${escapeHtml(q.question)}</div>
                <div style="font-size:12.5px; color:var(--ink-700);">
                  ${!isSkip ? `Your answer: <strong>${letters[ans]}. ${escapeHtml(q.options[ans])}</strong> · ` : ''}
                  Correct: <strong style="color:var(--mint-600);">${letters[q.correctIndex]}. ${escapeHtml(q.options[q.correctIndex])}</strong>
                </div>
                ${q.explanation ? `<div style="font-size:12px; color:var(--ink-500); margin-top:5px;">${escapeHtml(q.explanation)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  container.querySelector('#mcq-new-session')?.addEventListener('click', () => {
    mcqState.screen = 'setup';
    renderSetupScreen(container);
  });

  container.querySelector('#mcq-retry-wrong')?.addEventListener('click', () => {
    const wrongQs = res.questions.filter(q => res.wrongIds.includes(q.id));
    if (wrongQs.length) startQuizWithQuestions(wrongQs, container);
  });
}

function openAddQuestionModal(parentContainer) {
  const subjects = Array.from(new Set([
    ...getState().subjects.map(s => s.name),
    ...getState().mcqs.map(q => q.subjectName)
  ]));

  openModal({
    title: 'Add Custom MCQ',
    subtitle: 'Build your own mistake-flashcard question bank.',
    wide: true,
    bodyHtml: `
      <form id="custom-mcq-form" class="form-grid">
        <div class="field">
          <label class="field-label" for="cq-sub">Subject</label>
          <select class="select" id="cq-sub">
            ${subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="cq-diff">Difficulty</label>
          <select class="select" id="cq-diff">
            ${['Easy', 'Medium', 'Hard'].map(d => `<option value="${d}">${d}</option>`).join('')}
          </select>
        </div>
        <div class="field full">
          <label class="field-label" for="cq-q">Question prompt *</label>
          <textarea class="textarea" id="cq-q" required placeholder="Enter the multiple-choice question..."></textarea>
        </div>
        <div class="field"><label class="field-label" for="cq-o0">Option A *</label><input class="input" id="cq-o0" required /></div>
        <div class="field"><label class="field-label" for="cq-o1">Option B *</label><input class="input" id="cq-o1" required /></div>
        <div class="field"><label class="field-label" for="cq-o2">Option C *</label><input class="input" id="cq-o2" required /></div>
        <div class="field"><label class="field-label" for="cq-o3">Option D *</label><input class="input" id="cq-o3" required /></div>
        <div class="field">
          <label class="field-label" for="cq-ans">Correct option</label>
          <select class="select" id="cq-ans">
            <option value="0">Option A</option>
            <option value="1">Option B</option>
            <option value="2">Option C</option>
            <option value="3">Option D</option>
          </select>
        </div>
        <div class="field full">
          <label class="field-label" for="cq-exp">Explanation</label>
          <textarea class="textarea" id="cq-exp" placeholder="Why is this option correct?"></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button class="btn btn-outline" type="button" data-modal-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="custom-mcq-form">Save Question</button>
    `,
    onMount: el => {
      el.querySelector('#custom-mcq-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const question = el.querySelector('#cq-q').value.trim();
        const options = [0, 1, 2, 3].map(i => el.querySelector(`#cq-o${i}`).value.trim());
        if (!question || options.some(o => !o)) return;
        mutate(s => {
          s.mcqs.unshift({
            id: uid('mcq'),
            subjectName: el.querySelector('#cq-sub').value,
            difficulty: el.querySelector('#cq-diff').value,
            question,
            options,
            correctIndex: Number(el.querySelector('#cq-ans').value) || 0,
            explanation: el.querySelector('#cq-exp').value.trim()
          });
        });
        closeModal();
        showToast('Custom question added to bank!', 'success');
        renderSetupScreen(parentContainer);
      });
    }
  });
}
