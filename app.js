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
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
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

/* ── Timer state (persists across module nav) ──────── */

const timer = {
  running:       false,
  type:          'work',
  remaining:     25 * 60,
  total:         25 * 60,
  subject:       null,
  workDuration:  25,
  breakDuration: 5,
  _interval:     null,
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

  // if no session today, check whether yesterday starts the streak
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
  const dateEl    = document.getElementById('meta-date');
  const streakEl  = document.getElementById('meta-streak');
  const hoursEl   = document.getElementById('meta-hours');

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
    const pct = subjectCompletion(subj);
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
      : '<li class="empty" style="padding-left:2px;">no topics yet</li>';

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
            data-action="del-subj" data-subject="${esc(subj.id)}" style="margin-left:6px">×</button>
        </div>
        <div class="subj-body ${isOpen ? 'open' : ''}" id="sbody-${esc(subj.id)}">
          <ul class="topics-list">${topicItems}</ul>
          <div class="topic-add-row">
            <input type="text" class="input" placeholder="Add topic…" data-tinput="${esc(subj.id)}">
            <button class="btn btn-sm" data-action="add-topic" data-subject="${esc(subj.id)}">+ add</button>
          </div>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="module" id="mod-subjects">
      <div class="mod-head">
        <h1 class="mod-title">Subjects</h1>
        <p class="mod-sub">courses · topics · progress</p>
      </div>
      <div class="add-row">
        <input type="text" class="input" id="new-subj-input" placeholder="New subject name…">
        <button class="btn btn-primary" id="add-subj-btn">+ add subject</button>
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

  /* event delegation */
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

  /* enter key in topic inputs */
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

  /* checkbox toggle — in-place update for smoothness */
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

    /* update sibling text decoration */
    const textEl = cb.nextElementSibling;
    if (textEl) textEl.classList.toggle('done', cb.checked);

    /* update progress bar */
    const pct  = subjectCompletion(subj);
    const card = list.querySelector(`[data-sid="${subjectId}"]`);
    if (card) {
      const fill = card.querySelector('.prog-fill');
      const pctEl = card.querySelector('.prog-pct');
      if (fill)  fill.style.width   = `${pct}%`;
      if (pctEl) pctEl.textContent  = `${pct}%`;
    }

    updateSidebar();
  });
}

/* ══════════════════════════════════════════════════════
   POMODORO MODULE
══════════════════════════════════════════════════════ */

function buildPomodoroHTML() {
  const subjects    = loadSubjects();
  const sessions    = loadSessions();
  const today       = todayStr();
  const todaySess   = sessions
    .filter(s => new Date(s.timestamp).toISOString().slice(0, 10) === today)
    .slice()
    .reverse();

  const opts = subjects.map(s =>
    `<option value="${esc(s.name)}" ${timer.subject === s.name ? 'selected' : ''}>${esc(s.name)}</option>`
  ).join('');

  const logRows = todaySess.length
    ? todaySess.map(s => `
        <li class="log-item">
          <span class="log-badge ${s.type}">${s.type}</span>
          <span class="log-subj">${esc(s.subject || '—')}</span>
          <span class="log-meta">${s.duration}min · ${fmtClock(s.timestamp)}</span>
        </li>`).join('')
    : '<li class="log-item" style="color:var(--c-text-xs);font-style:italic;">no sessions today</li>';

  const ringArcClass = `ring-arc${timer.type === 'break' ? ' break' : ''}`;
  const timeClass    = `pomo-time${timer.running ? ' running' : ''}${timer.type === 'break' ? ' break-mode' : ''}`;
  const progress     = 1 - (timer.remaining / timer.total);
  const circumference = 2 * Math.PI * 58;
  const dashOffset   = circumference * (1 - progress);

  return `
    <div class="module" id="mod-pomodoro">
      <div class="mod-head">
        <h1 class="mod-title">Pomodoro</h1>
        <p class="mod-sub">focused sessions · structured breaks</p>
      </div>
      <div class="pomo-layout">
        <div class="pomo-card">
          <span class="pomo-badge ${timer.type}" id="pomo-badge">
            ${timer.type === 'work' ? '● FOCUS' : '◎ BREAK'}
          </span>

          <select class="input pomo-select" id="pomo-subject">
            <option value="">— select subject —</option>
            ${opts}
          </select>

          <div class="pomo-ring-wrap">
            <svg class="pomo-ring" viewBox="0 0 140 140">
              <circle class="ring-track" cx="70" cy="70" r="58"/>
              <circle class="${ringArcClass}" id="pomo-arc" cx="70" cy="70" r="58"
                style="stroke-dashoffset:${dashOffset.toFixed(2)}"/>
            </svg>
            <div class="pomo-time-center">
              <span class="${timeClass}" id="pomo-time">${fmtTime(timer.remaining)}</span>
            </div>
          </div>

          <div class="pomo-controls">
            <button class="btn ${timer.running ? '' : 'btn-primary'}" id="pomo-toggle">
              ${timer.running ? '⏸ pause' : '▶ start'}
            </button>
            <button class="btn" id="pomo-reset">↺ reset</button>
          </div>

          <div class="pomo-config">
            <div class="cfg-group">
              <span class="cfg-label">work</span>
              <input type="number" class="input cfg-input" id="cfg-work"
                value="${timer.workDuration}" min="1" max="99">
              <span class="cfg-label">min</span>
            </div>
            <div class="cfg-group">
              <span class="cfg-label">break</span>
              <input type="number" class="input cfg-input" id="cfg-break"
                value="${timer.breakDuration}" min="1" max="99">
              <span class="cfg-label">min</span>
            </div>
          </div>
        </div>

        <div class="log-card">
          <p class="sec-label">Today's Sessions</p>
          <ul class="log-list" id="session-log">${logRows}</ul>
        </div>
      </div>
    </div>`;
}

function bindPomodoro() {
  const toggleBtn  = document.getElementById('pomo-toggle');
  const resetBtn   = document.getElementById('pomo-reset');
  const subjSelect = document.getElementById('pomo-subject');
  const cfgWork    = document.getElementById('cfg-work');
  const cfgBreak   = document.getElementById('cfg-break');

  subjSelect.addEventListener('change', () => {
    timer.subject = subjSelect.value || null;
  });

  cfgWork.addEventListener('change', () => {
    const v = parseInt(cfgWork.value);
    if (v > 0) {
      timer.workDuration = v;
      if (timer.type === 'work' && !timer.running) {
        timer.remaining = v * 60;
        timer.total     = v * 60;
        refreshTimerUI();
      }
    }
  });

  cfgBreak.addEventListener('change', () => {
    const v = parseInt(cfgBreak.value);
    if (v > 0) {
      timer.breakDuration = v;
      if (timer.type === 'break' && !timer.running) {
        timer.remaining = v * 60;
        timer.total     = v * 60;
        refreshTimerUI();
      }
    }
  });

  toggleBtn.addEventListener('click', () => {
    if (timer.running) pauseTimer();
    else startTimer();
  });

  resetBtn.addEventListener('click', resetTimer);
}

function startTimer() {
  if (timer._interval) clearInterval(timer._interval);
  timer.running   = true;
  timer._interval = setInterval(timerTick, 1000);
  refreshTimerUI();
}

function pauseTimer() {
  timer.running = false;
  clearInterval(timer._interval);
  timer._interval = null;
  refreshTimerUI();
}

function resetTimer() {
  pauseTimer();
  timer.remaining = (timer.type === 'work' ? timer.workDuration : timer.breakDuration) * 60;
  timer.total     = timer.remaining;
  refreshTimerUI();
}

function timerTick() {
  if (timer.remaining > 0) {
    timer.remaining--;
    refreshTimerUI();
  }
  if (timer.remaining <= 0) {
    onTimerDone();
  }
}

function onTimerDone() {
  clearInterval(timer._interval);
  timer._interval = null;
  timer.running   = false;

  /* log session */
  const sessions = loadSessions();
  sessions.push({
    subject:   timer.subject || '—',
    type:      timer.type,
    duration:  timer.type === 'work' ? timer.workDuration : timer.breakDuration,
    timestamp: Date.now(),
  });
  saveSessions(sessions);
  updateSidebar();

  /* flash */
  const timeEl = document.getElementById('pomo-time');
  if (timeEl) {
    timeEl.classList.add('flash');
    setTimeout(() => timeEl.classList.remove('flash'), 1400);
  }

  /* browser notification */
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('study.sh', {
      body: timer.type === 'work' ? 'Focus session complete — take a break!' : 'Break over — back to work!',
    });
  }

  /* switch mode */
  timer.type      = timer.type === 'work' ? 'break' : 'work';
  timer.remaining = (timer.type === 'work' ? timer.workDuration : timer.breakDuration) * 60;
  timer.total     = timer.remaining;

  refreshTimerUI();
  refreshSessionLog();
}

function refreshTimerUI() {
  const timeEl   = document.getElementById('pomo-time');
  const badgeEl  = document.getElementById('pomo-badge');
  const toggleEl = document.getElementById('pomo-toggle');
  const arcEl    = document.getElementById('pomo-arc');

  if (!timeEl) return; /* not on pomodoro */

  /* time text */
  timeEl.textContent = fmtTime(timer.remaining);
  timeEl.className   = `pomo-time${timer.running ? ' running' : ''}${timer.type === 'break' ? ' break-mode' : ''}`;

  /* badge */
  if (badgeEl) {
    badgeEl.textContent = timer.type === 'work' ? '● FOCUS' : '◎ BREAK';
    badgeEl.className   = `pomo-badge ${timer.type}`;
  }

  /* toggle button */
  if (toggleEl) {
    toggleEl.textContent = timer.running ? '⏸ pause' : '▶ start';
    toggleEl.className   = `btn${timer.running ? '' : ' btn-primary'}`;
  }

  /* ring arc */
  if (arcEl) {
    const circumference = 2 * Math.PI * 58;
    const progress      = timer.total > 0 ? 1 - (timer.remaining / timer.total) : 0;
    arcEl.style.strokeDashoffset = (circumference * (1 - progress)).toFixed(2);
    arcEl.className = `ring-arc${timer.type === 'break' ? ' break' : ''}`;
  }
}

function refreshSessionLog() {
  const logEl = document.getElementById('session-log');
  if (!logEl) return;

  const today   = todayStr();
  const sessions = loadSessions()
    .filter(s => new Date(s.timestamp).toISOString().slice(0, 10) === today)
    .slice()
    .reverse();

  if (!sessions.length) {
    logEl.innerHTML = '<li class="log-item" style="color:var(--c-text-xs);font-style:italic;">no sessions today</li>';
    return;
  }

  logEl.innerHTML = sessions.map(s => `
    <li class="log-item">
      <span class="log-badge ${s.type}">${s.type}</span>
      <span class="log-subj">${esc(s.subject || '—')}</span>
      <span class="log-meta">${s.duration}min · ${fmtClock(s.timestamp)}</span>
    </li>`).join('');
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
            <span class="plan-done-tag ${plan.done ? 'show' : ''}">✓ done</span>
          </div>
          <div class="plan-goal-row">
            <span class="plan-goal-text ${plan.done ? 'done' : ''}">${esc(plan.goal)}</span>
            <button class="btn btn-sm ${plan.done ? 'btn-green' : ''}"
              data-action="toggle-plan" data-subject="${esc(subj.name)}">
              ${plan.done ? '✓ done' : '○ mark done'}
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
              data-action="set-plan" data-subject="${esc(subj.name)}">set goal</button>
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
    const plans   = loadPlans();
    const today   = todayStr();
    if (!plans[today]) plans[today] = {};
    plans[today][subjectName] = { goal, done: false };
    savePlans(plans);
    renderModule('planner');
  }

  list.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;

    const action  = el.dataset.action;
    const subjName = el.dataset.subject;
    const plans   = loadPlans();
    const today   = todayStr();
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
  const subjects     = loadSubjects();
  const hoursBySubj  = getHoursBySubject();
  const totalMins    = Object.values(hoursBySubj).reduce((a, b) => a + b, 0);
  const totalHours   = (totalMins / 60).toFixed(1);
  const streak       = getStreak();
  const workSessions = loadSessions().filter(s => s.type === 'work').length;

  /* hours chart */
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

  /* completion chart */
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
    : '<div style="padding:14px 16px"><p class="empty">No subjects added yet.</p></div>';

  return `
    <div class="module" id="mod-stats">
      <div class="mod-head">
        <h1 class="mod-title">Stats</h1>
        <p class="mod-sub">study analytics · progress tracking</p>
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
  /* request notification permission proactively */
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  /* nav links */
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
