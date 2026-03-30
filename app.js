'use strict';

/* ── Utils ─────────────────────────────────────────── */

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function fmtTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function fmtClock(ts) {
  return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function fmtDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function fmtDateShort(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── Storage ───────────────────────────────────────── */

const DEFAULT_SUBJECTS = () => [
  { id: uid(), name: 'Analysis I',  topics: [] },
  { id: uid(), name: 'AlgoWahr',    topics: [] },
  { id: uid(), name: 'PProg',       topics: [] },
  { id: uid(), name: 'DDCA',        topics: [] },
];

function loadSubjects() {
  const raw = localStorage.getItem('subjects');
  if (raw) return JSON.parse(raw);
  const defs = DEFAULT_SUBJECTS();
  localStorage.setItem('subjects', JSON.stringify(defs));
  return defs;
}

function saveSubjects(subjects) {
  localStorage.setItem('subjects', JSON.stringify(subjects));
}

function loadSessions() {
  const raw = localStorage.getItem('sessions');
  return raw ? JSON.parse(raw) : [];
}

function saveSessions(sessions) {
  localStorage.setItem('sessions', JSON.stringify(sessions));
}

function loadPlans() {
  const raw = localStorage.getItem('plans');
  return raw ? JSON.parse(raw) : {};
}

function savePlans(plans) {
  localStorage.setItem('plans', JSON.stringify(plans));
}

/* ── Pomodoro state (persists across module nav) ───── */

const POMO_DURATIONS = { pomodoro: 25, short: 5, long: 15 };

const pomo = {
  mode:      'pomodoro',
  running:   false,
  remaining: 25 * 60,
  total:     25 * 60,
  _interval: null,
};

/* ── Expanded subjects (persists across re-renders) ── */

const expandedSubjects = new Set();

/* ── Active module ─────────────────────────────────── */

let activeModule = 'subjects';

/* ── Calculations ──────────────────────────────────── */

function getStreak() {
  const sessions = loadSessions();
  const workDays = new Set(
    sessions
      .filter(s => s.type === 'work')
      .map(s => new Date(s.timestamp).toISOString().slice(0, 10))
  );

  let streak = 0;
  const d = new Date();

  if (!workDays.has(todayStr())) {
    d.setDate(d.getDate() - 1);
  }

  while (true) {
    const key = d.toISOString().slice(0, 10);
    if (workDays.has(key)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function getTodayHours() {
  const key = todayStr();
  const mins = loadSessions()
    .filter(s => s.type === 'work' && new Date(s.timestamp).toISOString().slice(0, 10) === key)
    .reduce((acc, s) => acc + s.duration, 0);
  return (mins / 60).toFixed(1);
}

function getHoursBySubject() {
  const map = {};
  loadSessions()
    .filter(s => s.type === 'work')
    .forEach(s => { map[s.subject] = (map[s.subject] || 0) + s.duration; });
  return map;
}

function subjectCompletion(subject) {
  if (!subject.topics.length) return 0;
  return Math.round(subject.topics.filter(t => t.done).length / subject.topics.length * 100);
}

/* ── Sidebar ───────────────────────────────────────── */

function updateSidebar() {
  const dateEl   = document.getElementById('meta-date');
  const streakEl = document.getElementById('meta-streak');
  const hoursEl  = document.getElementById('meta-hours');

  if (dateEl)   dateEl.textContent   = fmtDateShort(todayStr());
  if (streakEl) streakEl.textContent = getStreak();
  if (hoursEl)  hoursEl.textContent  = getTodayHours();
}

/* ── Navigation ────────────────────────────────────── */

function navigate(mod) {
  activeModule = mod;
  document.querySelectorAll('.nav-link').forEach(el => {
    el.classList.toggle('active', el.dataset.module === mod);
  });
  renderModule(mod);
  updateSidebar();
}

function renderModule(mod) {
  const main = document.getElementById('main');
  switch (mod) {
    case 'subjects': main.innerHTML = buildSubjectsHTML(); bindSubjects(); break;
    case 'pomodoro': main.innerHTML = buildPomodoroHTML(); bindPomodoro(); break;
    case 'planner':  main.innerHTML = buildPlannerHTML();  bindPlanner();  break;
    case 'stats':    main.innerHTML = buildStatsHTML();                    break;
  }
}

/* ══════════════════════════════════════════════════════
   SUBJECTS MODULE
══════════════════════════════════════════════════════ */

function buildSubjectsHTML() {
  const subjects = loadSubjects();

  const cards = subjects.map(subj => {
    const pct    = subjectCompletion(subj);
    const isOpen = expandedSubjects.has(subj.id);

    const topicItems = subj.topics.length
      ? subj.topics.map(t => `
          <li class="topic-item">
            <input type="checkbox" class="topic-cb" ${t.done ? 'checked' : ''}
              data-subject="${esc(subj.id)}" data-topic="${esc(t.id)}">
            <span class="topic-text ${t.done ? 'done' : ''}">${esc(t.text)}</span>
            <button class="btn btn-ghost btn-icon"
              data-action="del-topic" data-subject="${esc(subj.id)}" data-topic="${esc(t.id)}">×</button>
          </li>
        `).join('')
      : '<li class="empty" style="padding-left:2px;">No topics yet</li>';

    return `
      <div class="subject-card" data-sid="${esc(subj.id)}">
        <div class="subj-header ${isOpen ? 'open' : ''}"
          data-action="toggle-subj" data-subject="${esc(subj.id)}">
          <span class="subj-caret">▶</span>
          <span class="subj-name">${esc(subj.name)}</span>
          <div class="subj-prog">
            <div class="prog-bar"><div class="prog-fill" style="width:${pct}%"></div></div>
            <span class="prog-pct">${pct}%</span>
          </div>
          <button class="btn btn-ghost btn-icon"
            data-action="del-subj" data-subject="${esc(subj.id)}" style="margin-left:4px">×</button>
        </div>
        <div class="subj-body ${isOpen ? 'open' : ''}" id="sbody-${esc(subj.id)}">
          <ul class="topics-list">${topicItems}</ul>
          <div class="topic-add-row">
            <input type="text" class="input" placeholder="Add topic…" data-tinput="${esc(subj.id)}">
            <button class="btn btn-sm" data-action="add-topic" data-subject="${esc(subj.id)}">+ Add</button>
          </div>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="module" id="mod-subjects">
      <div class="mod-head">
        <h1 class="mod-title">Subjects</h1>
        <p class="mod-sub">Courses · topics · progress</p>
      </div>
      <div class="add-row">
        <input type="text" class="input" id="new-subj-input" placeholder="New subject name…">
        <button class="btn btn-primary" id="add-subj-btn">+ Add subject</button>
      </div>
      <div id="subjects-list">
        ${subjects.length ? cards : '<p class="empty">No subjects yet — add one above.</p>'}
      </div>
    </div>`;
}

function bindSubjects() {
  const addInput = document.getElementById('new-subj-input');
  const addBtn   = document.getElementById('add-subj-btn');
  const list     = document.getElementById('subjects-list');

  function doAddSubject() {
    const name = addInput.value.trim();
    if (!name) return;
    const subjects = loadSubjects();
    subjects.push({ id: uid(), name, topics: [] });
    saveSubjects(subjects);
    addInput.value = '';
    renderModule('subjects');
  }

  addBtn.addEventListener('click', doAddSubject);
  addInput.addEventListener('keydown', e => { if (e.key === 'Enter') doAddSubject(); });

  list.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;

    const action    = el.dataset.action;
    const subjectId = el.dataset.subject;
    const topicId   = el.dataset.topic;

    if (action === 'toggle-subj') {
      if (expandedSubjects.has(subjectId)) {
        expandedSubjects.delete(subjectId);
      } else {
        expandedSubjects.add(subjectId);
      }
      const open   = expandedSubjects.has(subjectId);
      const header = list.querySelector(`[data-action="toggle-subj"][data-subject="${subjectId}"]`);
      const body   = document.getElementById(`sbody-${subjectId}`);
      header?.classList.toggle('open', open);
      body?.classList.toggle('open', open);
      return;
    }

    if (action === 'del-subj') {
      e.stopPropagation();
      let subjects = loadSubjects();
      subjects = subjects.filter(s => s.id !== subjectId);
      saveSubjects(subjects);
      expandedSubjects.delete(subjectId);
      renderModule('subjects');
      return;
    }

    if (action === 'del-topic') {
      e.stopPropagation();
      const subjects = loadSubjects();
      const subj = subjects.find(s => s.id === subjectId);
      if (subj) subj.topics = subj.topics.filter(t => t.id !== topicId);
      saveSubjects(subjects);
      renderModule('subjects');
      return;
    }

    if (action === 'add-topic') {
      const input = list.querySelector(`[data-tinput="${subjectId}"]`);
      const text  = input?.value.trim();
      if (!text) return;
      const subjects = loadSubjects();
      const subj = subjects.find(s => s.id === subjectId);
      if (subj) subj.topics.push({ id: uid(), text, done: false });
      saveSubjects(subjects);
      expandedSubjects.add(subjectId);
      renderModule('subjects');
      return;
    }
  });

  list.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const input = e.target;
    const subjectId = input.dataset.tinput;
    if (!subjectId) return;
    const text = input.value.trim();
    if (!text) return;
    const subjects = loadSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (subj) subj.topics.push({ id: uid(), text, done: false });
    saveSubjects(subjects);
    expandedSubjects.add(subjectId);
    renderModule('subjects');
  });

  list.addEventListener('change', e => {
    const cb = e.target;
    if (!cb.classList.contains('topic-cb')) return;
    const subjectId = cb.dataset.subject;
    const topicId   = cb.dataset.topic;

    const subjects = loadSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return;
    const topic = subj.topics.find(t => t.id === topicId);
    if (!topic) return;
    topic.done = cb.checked;
    saveSubjects(subjects);

    const textEl = cb.nextElementSibling;
    if (textEl) textEl.classList.toggle('done', cb.checked);

    const pct  = subjectCompletion(subj);
    const card = list.querySelector(`[data-sid="${subjectId}"]`);
    if (card) {
      const fill  = card.querySelector('.prog-fill');
      const pctEl = card.querySelector('.prog-pct');
      if (fill)  fill.style.width    = `${pct}%`;
      if (pctEl) pctEl.textContent   = `${pct}%`;
    }

    updateSidebar();
  });
}

/* ══════════════════════════════════════════════════════
   POMODORO MODULE
══════════════════════════════════════════════════════ */

function playBeep() {
  try {
    const ctx  = new AudioContext();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.9);
  } catch (e) {}
}

function switchPomoMode(mode) {
  pomo.mode      = mode;
  pomo.remaining = POMO_DURATIONS[mode] * 60;
  pomo.total     = pomo.remaining;
  document.querySelectorAll('.pomo-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.pmode === mode);
  });
  refreshTimerUI();
}

function buildPomodoroHTML() {
  const today    = todayStr();
  const sessions = loadSessions()
    .filter(s => s.type === 'work' && new Date(s.timestamp).toISOString().slice(0, 10) === today)
    .slice()
    .reverse();

  const sessionPills = sessions.length
    ? sessions.map(s =>
        `<span class="session-pill">🍅 Pomodoro · ${s.duration}m · ${fmtClock(s.timestamp)}</span>`
      ).join('')
    : '<p class="pomo-no-sessions">No sessions yet today</p>';

  const modeClass = pomo.mode !== 'pomodoro' ? ' break-mode' : '';
  const runClass  = pomo.running ? ' running' : '';

  return `
    <div class="module" id="mod-pomodoro">
      <div class="mod-head">
        <h1 class="mod-title">Pomodoro</h1>
        <p class="mod-sub">Stay focused · take mindful breaks</p>
      </div>
      <div class="pomo-wrap">
        <div class="pomo-card">
          <div class="pomo-tabs">
            <button class="pomo-tab ${pomo.mode === 'pomodoro' ? 'active' : ''}" data-pmode="pomodoro">Pomodoro</button>
            <button class="pomo-tab ${pomo.mode === 'short'    ? 'active' : ''}" data-pmode="short">Short Break</button>
            <button class="pomo-tab ${pomo.mode === 'long'     ? 'active' : ''}" data-pmode="long">Long Break</button>
          </div>

          <div class="pomo-time-display${runClass}${modeClass}" id="pomo-time">${fmtTime(pomo.remaining)}</div>

          <div class="pomo-controls">
            <button class="btn pomo-main-btn${pomo.running ? '' : ' btn-primary'}" id="pomo-toggle">
              ${pomo.running ? '⏸ Pause' : '▶ Start'}
            </button>
            <button class="btn pomo-main-btn" id="pomo-reset">↺ Reset</button>
          </div>

          <div class="pomo-sessions" id="pomo-sessions">${sessionPills}</div>
        </div>
      </div>
    </div>`;
}

function bindPomodoro() {
  document.getElementById('pomo-toggle').addEventListener('click', () => {
    if (pomo.running) pauseTimer();
    else startTimer();
  });

  document.getElementById('pomo-reset').addEventListener('click', resetTimer);

  document.querySelectorAll('.pomo-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      if (pomo.running) return;
      switchPomoMode(tab.dataset.pmode);
    });
  });
}

function startTimer() {
  if (pomo._interval) clearInterval(pomo._interval);
  pomo.running   = true;
  pomo._interval = setInterval(timerTick, 1000);
  refreshTimerUI();
}

function pauseTimer() {
  pomo.running = false;
  clearInterval(pomo._interval);
  pomo._interval = null;
  refreshTimerUI();
}

function resetTimer() {
  pauseTimer();
  pomo.remaining = POMO_DURATIONS[pomo.mode] * 60;
  pomo.total     = pomo.remaining;
  refreshTimerUI();
}

function timerTick() {
  if (pomo.remaining > 0) {
    pomo.remaining--;
    refreshTimerUI();
  }
  if (pomo.remaining <= 0) {
    onTimerDone();
  }
}

function onTimerDone() {
  clearInterval(pomo._interval);
  pomo._interval = null;
  pomo.running   = false;

  playBeep();

  /* Log completed pomodoro sessions only */
  if (pomo.mode === 'pomodoro') {
    const sessions = loadSessions();
    sessions.push({
      type:      'work',
      duration:  POMO_DURATIONS.pomodoro,
      timestamp: Date.now(),
    });
    saveSessions(sessions);
    updateSidebar();
    refreshSessionLog();
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('study.sh', {
      body: pomo.mode === 'pomodoro'
        ? 'Focus session complete — take a break!'
        : 'Break over — back to work!',
    });
  }

  /* Flash, then auto-switch mode — do NOT auto-start */
  const timeEl = document.getElementById('pomo-time');
  if (timeEl) {
    timeEl.classList.add('flash');
    setTimeout(() => timeEl.classList.remove('flash'), 1400);
  }

  const next = pomo.mode === 'pomodoro' ? 'short' : 'pomodoro';
  switchPomoMode(next);
}

function refreshTimerUI() {
  const timeEl   = document.getElementById('pomo-time');
  const toggleEl = document.getElementById('pomo-toggle');

  if (!timeEl) return;

  timeEl.textContent = fmtTime(pomo.remaining);
  const modeClass = pomo.mode !== 'pomodoro' ? ' break-mode' : '';
  const runClass  = pomo.running ? ' running' : '';
  timeEl.className = `pomo-time-display${runClass}${modeClass}`;

  if (toggleEl) {
    toggleEl.textContent = pomo.running ? '⏸ Pause' : '▶ Start';
    toggleEl.className   = `btn pomo-main-btn${pomo.running ? '' : ' btn-primary'}`;
  }
}

function refreshSessionLog() {
  const el = document.getElementById('pomo-sessions');
  if (!el) return;

  const today    = todayStr();
  const sessions = loadSessions()
    .filter(s => s.type === 'work' && new Date(s.timestamp).toISOString().slice(0, 10) === today)
    .slice()
    .reverse();

  if (!sessions.length) {
    el.innerHTML = '<p class="pomo-no-sessions">No sessions yet today</p>';
    return;
  }

  el.innerHTML = sessions.map(s =>
    `<span class="session-pill">🍅 Pomodoro · ${s.duration}m · ${fmtClock(s.timestamp)}</span>`
  ).join('');
}

/* ══════════════════════════════════════════════════════
   DAILY PLANNER MODULE
══════════════════════════════════════════════════════ */

function buildPlannerHTML() {
  const subjects = loadSubjects();
  const plans    = loadPlans();
  const today    = todayStr();
  const dayPlans = plans[today] || {};

  const cards = subjects.map(subj => {
    const plan = dayPlans[subj.name] || null;

    if (plan && plan.goal) {
      return `
        <div class="plan-card">
          <div class="plan-card-head">
            <span class="plan-subj-name">${esc(subj.name)}</span>
            <span class="plan-done-tag ${plan.done ? 'show' : ''}">✓ Done</span>
          </div>
          <div class="plan-goal-row">
            <span class="plan-goal-text ${plan.done ? 'done' : ''}">${esc(plan.goal)}</span>
            <button class="btn btn-sm ${plan.done ? 'btn-green' : ''}"
              data-action="toggle-plan" data-subject="${esc(subj.name)}">
              ${plan.done ? '✓ Done' : '○ Mark done'}
            </button>
            <button class="btn btn-ghost btn-sm"
              data-action="clear-plan" data-subject="${esc(subj.name)}">×</button>
          </div>
        </div>`;
    } else {
      return `
        <div class="plan-card">
          <div class="plan-card-head">
            <span class="plan-subj-name">${esc(subj.name)}</span>
          </div>
          <div class="plan-input-row">
            <input type="text" class="input" placeholder="Today's goal for ${esc(subj.name)}…"
              data-plan-input="${esc(subj.name)}">
            <button class="btn btn-sm btn-primary"
              data-action="set-plan" data-subject="${esc(subj.name)}">Set goal</button>
          </div>
        </div>`;
    }
  }).join('');

  return `
    <div class="module" id="mod-planner">
      <div class="mod-head">
        <h1 class="mod-title">Daily Planner</h1>
        <p class="mod-sub">${fmtDate(today)}</p>
      </div>
      <div id="plans-list">
        ${subjects.length ? cards : '<p class="empty">Add subjects first to set daily goals.</p>'}
      </div>
    </div>`;
}

function bindPlanner() {
  const list = document.getElementById('plans-list');
  if (!list) return;

  function getInput(subjectName) {
    return Array.from(list.querySelectorAll('[data-plan-input]'))
      .find(el => el.dataset.planInput === subjectName);
  }

  function setGoal(subjectName) {
    const input = getInput(subjectName);
    const goal  = input?.value.trim();
    if (!goal) return;
    const plans = loadPlans();
    const today = todayStr();
    if (!plans[today]) plans[today] = {};
    plans[today][subjectName] = { goal, done: false };
    savePlans(plans);
    renderModule('planner');
  }

  list.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;

    const action   = el.dataset.action;
    const subjName = el.dataset.subject;
    const plans    = loadPlans();
    const today    = todayStr();
    if (!plans[today]) plans[today] = {};

    if (action === 'set-plan') {
      setGoal(subjName);
      return;
    }

    if (action === 'toggle-plan') {
      if (plans[today][subjName]) {
        plans[today][subjName].done = !plans[today][subjName].done;
        savePlans(plans);
        renderModule('planner');
      }
      return;
    }

    if (action === 'clear-plan') {
      delete plans[today][subjName];
      savePlans(plans);
      renderModule('planner');
      return;
    }
  });

  list.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const input = e.target;
    const sn    = input.dataset.planInput;
    if (!sn) return;
    setGoal(sn);
  });
}

/* ══════════════════════════════════════════════════════
   STATS MODULE
══════════════════════════════════════════════════════ */

function buildStatsHTML() {
  const subjects    = loadSubjects();
  const hoursBySubj = getHoursBySubject();
  const totalMins   = Object.values(hoursBySubj).reduce((a, b) => a + b, 0);
  const totalHours  = (totalMins / 60).toFixed(1);
  const streak      = getStreak();
  const workSessions = loadSessions().filter(s => s.type === 'work').length;

  const maxMins = Math.max(...subjects.map(s => hoursBySubj[s.name] || 0), 1);
  const hoursChart = subjects.length
    ? subjects.map(s => {
        const mins = hoursBySubj[s.name] || 0;
        const pct  = Math.round((mins / maxMins) * 100);
        return `
          <div class="bar-row">
            <span class="bar-label">${esc(s.name)}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            <span class="bar-val">${(mins / 60).toFixed(1)}h</span>
          </div>`;
      }).join('')
    : '<p class="empty">No study data yet — complete some Pomodoro sessions.</p>';

  const complChart = subjects.length
    ? subjects.map(s => {
        const pct = subjectCompletion(s);
        return `
          <div class="completion-row">
            <span class="compl-name">${esc(s.name)}</span>
            <div class="compl-track"><div class="compl-fill" style="width:${pct}%"></div></div>
            <span class="compl-pct">${pct}%</span>
          </div>`;
      }).join('')
    : '<div style="padding:14px 20px"><p class="empty">No subjects added yet.</p></div>';

  return `
    <div class="module" id="mod-stats">
      <div class="mod-head">
        <h1 class="mod-title">Stats</h1>
        <p class="mod-sub">Study analytics · progress tracking</p>
      </div>

      <div class="stats-kpis">
        <div class="kpi-card">
          <p class="kpi-label">Total Hours</p>
          <p class="kpi-value c-blue">${totalHours}</p>
          <p class="kpi-unit">hours studied</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Streak</p>
          <p class="kpi-value c-green">${streak}</p>
          <p class="kpi-unit">consecutive days</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Sessions</p>
          <p class="kpi-value">${workSessions}</p>
          <p class="kpi-unit">work sessions total</p>
        </div>
      </div>

      <p class="sec-label">Hours by Subject</p>
      <div class="chart-card" style="margin-bottom:20px;">${hoursChart}</div>

      <p class="sec-label">Topic Completion</p>
      <div class="completion-list">${complChart}</div>
    </div>`;
}

/* ── Init ──────────────────────────────────────────── */

function init() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  document.querySelectorAll('.nav-link').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.dataset.module);
    });
  });

  updateSidebar();
  renderModule(activeModule);
}

document.addEventListener('DOMContentLoaded', init);
