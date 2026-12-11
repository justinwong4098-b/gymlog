(() => {
  'use strict';

  const APP_VERSION = 'v2.13';
  const STORAGE_KEY = 'ironlog_sets_v1';
  const SETTINGS_KEY = 'ironlog_settings_v1';
  const TEMPLATES_KEY = 'ironlog_templates_v1';
  const DAY_NAMES_KEY = 'ironlog_day_names_v1';
  const ACTIVE_PLAN_KEY = 'ironlog_active_plan_v1';
  const CHECKINS_KEY = 'ironlog_checkins_v1';
  const WEEKLY_CHECKINS_KEY = 'ironlog_weekly_checkins_v1';
  const CLOUD_CONFIG_KEY = 'ironlog_cloud_v1';
  const CLOUD_BACKUP_FILE = 'ironlog-backup.json';
  const WEIGHIN_DISMISS_KEY = 'ironlog_weighin_dismiss_v1';

  const TEMPLATE_COLORS = [
    { id: 'amber',  label: 'Amber',  hex: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', border: 'rgba(245, 158, 11, 0.45)' },
    { id: 'blue',   label: 'Blue',   hex: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.45)' },
    { id: 'green',  label: 'Green',  hex: '#22c55e', bg: 'rgba(34, 197, 94, 0.15)',  border: 'rgba(34, 197, 94, 0.45)' },
    { id: 'rose',   label: 'Rose',   hex: '#fb7185', bg: 'rgba(251, 113, 133, 0.15)', border: 'rgba(251, 113, 133, 0.45)' },
    { id: 'purple', label: 'Purple', hex: '#a78bfa', bg: 'rgba(167, 139, 250, 0.15)', border: 'rgba(167, 139, 250, 0.45)' },
    { id: 'teal',   label: 'Teal',   hex: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.15)', border: 'rgba(45, 212, 191, 0.45)' },
    { id: 'silver', label: 'Silver', hex: '#e4e4e7', bg: 'rgba(228, 228, 231, 0.14)', border: 'rgba(228, 228, 231, 0.4)' }
  ];

  const SET_TYPE_META = {
    top: { label: 'Top Set', short: 'Top', badgeClass: 'badge-top' },
    backoff: { label: 'Backoff', short: 'Backoff', badgeClass: 'badge-backoff' },
    normal: { label: 'Normal', short: 'Normal', badgeClass: 'badge-normal' }
  };

  // --- State ---
  let sets = loadSets();
  let settings = loadSettings();
  let templates = loadTemplates();
  let dayNames = loadDayNames();
  let checkins = loadCheckins();
  let weeklyCheckins = loadWeeklyCheckins();
  let cloudConfig = loadCloudConfig();
  let cloudSyncTimer = null;
  let isCloudSyncing = false;
  let suppressAutoSync = false;
  let weighinPromptShownForDate = null;
  let activePlan = loadActivePlan();
  let pendingTemplateDateKey = null;
  let pendingTemplateExercises = [];
  let editingTemplateId = null;
  let selectedTemplateColor = 'amber';
  let activeTab = 'log';
  let reviewScope = 'day'; // 'day' | 'week'
  let reviewDateKey = getTodayKey();
  let reviewWeekStartKey = getMondayOfDateKey(getTodayKey());
  let progressMode = 'lifts'; // 'lifts' | 'bodyweight' | 'calendar'
  let bwChartRange = '30'; // '14' | '30' | 'all'
  let calendarYear = new Date().getFullYear();
  let calendarMonth = new Date().getMonth();
  let selectedCalendarDate = getTodayKey();
  let selectedSetType = 'normal';
  let selectedRestTime = '';
  let editSetType = 'normal';
  let editRestTime = '';
  let historyFilterType = 'all';
  let historySearchQuery = '';
  let toastTimer = null;
  let swRegistration = null;
  let isReloadingForUpdate = false;
  let lastUpdateCheckAt = 0;

  // --- DOM Elements ---
  const headerTitle = document.getElementById('header-title');
  const headerSubtitle = document.getElementById('header-subtitle');
  const appVersionBadge = document.getElementById('app-version-badge');
  const settingsVersionText = document.getElementById('settings-version-text');
  const settingsVersionInline = document.getElementById('settings-version-inline');
  const checkUpdateBtn = document.getElementById('check-update-btn');
  const cloudHeaderBtn = document.getElementById('cloud-header-btn');
  const cloudHeaderDot = document.getElementById('cloud-header-dot');
  const cloudHeaderText = document.getElementById('cloud-header-text');
  const settingsCloudStatus = document.getElementById('settings-cloud-status');
  const openCloudModalBtn = document.getElementById('open-cloud-modal-btn');
  const cloudModal = document.getElementById('cloud-modal');
  const cloudCloseBtn = document.getElementById('cloud-close-btn');
  const cloudForm = document.getElementById('cloud-form');
  const cloudRepoInput = document.getElementById('cloud-repo-input');
  const cloudTokenInput = document.getElementById('cloud-token-input');
  const cloudAutoCheckbox = document.getElementById('cloud-auto-checkbox');
  const cloudStatusNote = document.getElementById('cloud-status-note');
  const cloudSaveBackupBtn = document.getElementById('cloud-save-backup-btn');
  const cloudRestoreBtn = document.getElementById('cloud-restore-btn');
  const cloudDisconnectBtn = document.getElementById('cloud-disconnect-btn');
  const unitToggleBtn = document.getElementById('unit-toggle-btn');
  const unitLabel = document.getElementById('unit-label');
  const modalUnitBtn = document.getElementById('modal-unit-btn');

  const setForm = document.getElementById('set-form');
  const quickWeighinCard = document.getElementById('quick-weighin-card');
  const quickBwRef = document.getElementById('quick-bw-ref');
  const quickBwInput = document.getElementById('quick-bw-input');
  const quickBwDismissBtn = document.getElementById('quick-bw-dismiss-btn');
  const workoutInput = document.getElementById('workout-input');
  const clearWorkoutBtn = document.getElementById('clear-workout-btn');
  const workoutSuggestions = document.getElementById('workout-suggestions');
  const lastSessionHint = document.getElementById('last-session-hint');
  const backoffCalcBox = document.getElementById('backoff-calc-box');
  const backoffRefLabel = document.getElementById('backoff-ref-label');
  const backoffCalcPills = document.getElementById('backoff-calc-pills');
  const weightInput = document.getElementById('weight-input');
  const repsInput = document.getElementById('reps-input');
  const restTimePills = document.getElementById('rest-time-pills');
  const remarkInput = document.getElementById('remark-input');
  const remarkQuickChips = document.getElementById('remark-quick-chips');
  const todaySummaryMeta = document.getElementById('today-summary-meta');
  const todayDayNamePill = document.getElementById('today-day-name-pill');
  const todayList = document.getElementById('today-list');
  const saveTodayTemplateBtn = document.getElementById('save-today-template-btn');

  const activePlanCard = document.getElementById('active-plan-card');
  const activePlanName = document.getElementById('active-plan-name');
  const activePlanProgress = document.getElementById('active-plan-progress');
  const activePlanList = document.getElementById('active-plan-list');
  const exitPlanBtn = document.getElementById('exit-plan-btn');
  const planNextBar = document.getElementById('plan-next-bar');
  const planNextBtn = document.getElementById('plan-next-btn');

  const templatesList = document.getElementById('templates-list');
  const templatesSummaryMeta = document.getElementById('templates-summary-meta');
  const newTemplateBtn = document.getElementById('new-template-btn');

  const reviewScopeControl = document.getElementById('review-scope-control');
  const reviewDateNav = document.getElementById('review-date-nav');
  const reviewPrevDayBtn = document.getElementById('review-prev-day-btn');
  const reviewNextDayBtn = document.getElementById('review-next-day-btn');
  const reviewDateLabel = document.getElementById('review-date-label');
  const reviewDateSub = document.getElementById('review-date-sub');
  const reviewWeekNav = document.getElementById('review-week-nav');
  const reviewPrevWeekBtn = document.getElementById('review-prev-week-btn');
  const reviewNextWeekBtn = document.getElementById('review-next-week-btn');
  const reviewWeekLabel = document.getElementById('review-week-label');
  const reviewWeekSub = document.getElementById('review-week-sub');
  const reviewGoalPills = document.getElementById('review-goal-pills');
  const reviewCheckinCard = document.getElementById('review-checkin-card');
  const checkinDayTypeControl = document.getElementById('checkin-day-type-control');
  const checkinTrainingFields = document.getElementById('checkin-training-fields');
  const reviewBwDisplay = document.getElementById('review-bw-display');
  const reviewBwEditBtn = document.getElementById('review-bw-edit-btn');
  const reviewWeeklyCard = document.getElementById('review-weekly-card');
  const weeklyMfpCsvInput = document.getElementById('weekly-mfp-csv-input');
  const weeklyStatsGrid = document.getElementById('weekly-stats-grid');
  const weeklyDaysList = document.getElementById('weekly-days-list');
  const weeklySundayNoteInput = document.getElementById('weekly-sunday-note');
  const settingsMfpCsvInput = document.getElementById('settings-mfp-csv-input');
  const checkinJointsPills = document.getElementById('checkin-joints-pills');
  const checkinNoteInput = document.getElementById('checkin-note');
  const promptLangBtn = document.getElementById('prompt-lang-btn');
  const geminiSummaryMeta = document.getElementById('gemini-summary-meta');
  const geminiPromptPreview = document.getElementById('gemini-prompt-preview');
  const copyGeminiBtn = document.getElementById('copy-gemini-btn');
  const copyOpenGeminiBtn = document.getElementById('copy-open-gemini-btn');

  const saveTemplateModal = document.getElementById('save-template-modal');
  const saveTemplateTitle = document.getElementById('save-template-title');
  const saveTemplateForm = document.getElementById('save-template-form');
  const saveTemplateCloseBtn = document.getElementById('save-template-close-btn');
  const templateNameInput = document.getElementById('template-name-input');
  const templateColorPicker = document.getElementById('template-color-picker');
  const templateExCountLabel = document.getElementById('template-ex-count-label');
  const templateAddExerciseInput = document.getElementById('template-add-exercise-input');
  const templateAddExerciseBtn = document.getElementById('template-add-exercise-btn');
  const templateExSuggestions = document.getElementById('template-ex-suggestions');
  const templateEditorList = document.getElementById('template-editor-list');
  const saveToTemplatesRow = document.getElementById('save-to-templates-row');
  const saveToTemplatesCheckbox = document.getElementById('save-to-templates-checkbox');
  const saveTemplateSubmitBtn = document.getElementById('save-template-submit-btn');

  const historySearch = document.getElementById('history-search');
  const historyTypeFilters = document.getElementById('history-type-filters');
  const historyList = document.getElementById('history-list');

  const progressModeControl = document.getElementById('progress-mode-control');
  const progressLiftsPanel = document.getElementById('progress-lifts-panel');
  const progressBwPanel = document.getElementById('progress-bw-panel');
  const progressCalendarPanel = document.getElementById('progress-calendar-panel');
  const progressWorkoutSelect = document.getElementById('progress-workout-select');
  const progressMergeBtn = document.getElementById('progress-merge-btn');
  const progressContent = document.getElementById('progress-content');
  const progressStats = document.getElementById('progress-stats');
  const progressChart = document.getElementById('progress-chart');
  const progressEntries = document.getElementById('progress-entries');
  const progressCountMeta = document.getElementById('progress-count-meta');
  const calPrevMonthBtn = document.getElementById('cal-prev-month-btn');
  const calNextMonthBtn = document.getElementById('cal-next-month-btn');
  const calMonthTitle = document.getElementById('cal-month-title');
  const calMonthMeta = document.getElementById('cal-month-meta');
  const calGrid = document.getElementById('cal-grid');
  const calLegend = document.getElementById('cal-legend');
  const calDayDetail = document.getElementById('cal-day-detail');
  const bwLogForm = document.getElementById('bw-log-form');
  const bwLogDate = document.getElementById('bw-log-date');
  const bwLogInput = document.getElementById('bw-log-input');
  const bwTargetBtn = document.getElementById('bw-target-btn');
  const bwReminderStatus = document.getElementById('bw-reminder-status');
  const reminderWeekdayTime = document.getElementById('reminder-weekday-time');
  const reminderWeekendTime = document.getElementById('reminder-weekend-time');
  const exportReminderIcsBtn = document.getElementById('export-reminder-ics-btn');
  const bwRangePills = document.getElementById('bw-range-pills');
  const bwTargetLegend = document.getElementById('bw-target-legend');
  const bwTrendMeta = document.getElementById('bw-trend-meta');
  const bwStatsGrid = document.getElementById('bw-stats-grid');
  const bwTrendChart = document.getElementById('bw-trend-chart');
  const bwHistoryMeta = document.getElementById('bw-history-meta');
  const bwHistoryList = document.getElementById('bw-history-list');

  const editModal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');
  const editIdInput = document.getElementById('edit-id');
  const editWorkoutInput = document.getElementById('edit-workout');
  const editWeightInput = document.getElementById('edit-weight');
  const editRepsInput = document.getElementById('edit-reps');
  const editRemarkInput = document.getElementById('edit-remark');
  const editUnitLabel = document.getElementById('edit-unit-label');
  const editCloseBtn = document.getElementById('edit-close-btn');
  const editDeleteBtn = document.getElementById('edit-delete-btn');
  const editTypeControl = document.getElementById('edit-type-control');
  const editRestTimePills = document.getElementById('edit-rest-time-pills');
  const editRemarkQuickChips = document.getElementById('edit-remark-quick-chips');

  const mergeExerciseModal = document.getElementById('merge-exercise-modal');
  const mergeCloseBtn = document.getElementById('merge-close-btn');
  const mergeExerciseForm = document.getElementById('merge-exercise-form');
  const mergeFromSelect = document.getElementById('merge-from-select');
  const mergeToInput = document.getElementById('merge-to-input');
  const mergeTargetChips = document.getElementById('merge-target-chips');
  const mergePreviewNote = document.getElementById('merge-preview-note');
  const openMergeExerciseBtn = document.getElementById('open-merge-exercise-btn');

  const backupModal = document.getElementById('backup-modal');
  const backupOpenBtn = document.getElementById('backup-open-btn');
  const backupCloseBtn = document.getElementById('backup-close-btn');
  const exportBtn = document.getElementById('export-btn');
  const importInput = document.getElementById('import-input');
  const clearAllBtn = document.getElementById('clear-all-btn');

  const toastEl = document.getElementById('toast');
  const weighinPromptModal = document.getElementById('weighin-prompt-modal');
  const weighinPromptCloseBtn = document.getElementById('weighin-prompt-close-btn');
  const weighinPromptForm = document.getElementById('weighin-prompt-form');
  const weighinPromptInput = document.getElementById('weighin-prompt-input');
  const weighinPromptRef = document.getElementById('weighin-prompt-ref');
  const weighinPromptLaterBtn = document.getElementById('weighin-prompt-later-btn');
  const weighinPromptSkipBtn = document.getElementById('weighin-prompt-skip-btn');
  const updateOverlay = document.getElementById('update-overlay');
  const updateOverlayTitle = document.getElementById('update-overlay-title');
  const updateOverlayStatus = document.getElementById('update-overlay-status');

  // --- Storage ---
  function loadSets() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveSets() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sets));
    scheduleCloudSync();
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const tw = parsed.targetWeight;
      const validTime = (t, fallback) =>
        typeof t === 'string' && /^\d{2}:\d{2}$/.test(t) ? t : fallback;
      return {
        unit: parsed.unit === 'lb' ? 'lb' : 'kg',
        goal: typeof parsed.goal === 'string' && parsed.goal ? parsed.goal : 'Hypertrophy',
        promptLang: parsed.promptLang === 'en' ? 'en' : 'zh',
        singleDayNutrition: ['screenshot', 'manual', 'none'].includes(parsed.singleDayNutrition)
          ? parsed.singleDayNutrition
          : 'screenshot',
        targetWeight: tw !== null && tw !== undefined && tw !== '' && Number.isFinite(Number(tw)) && Number(tw) > 0
          ? Number(tw)
          : null,
        reminderWeekday: validTime(parsed.reminderWeekday, '08:05'),
        reminderWeekend: validTime(parsed.reminderWeekend, '11:00')
      };
    } catch {
      return {
        unit: 'kg',
        goal: 'Hypertrophy',
        promptLang: 'zh',
        singleDayNutrition: 'screenshot',
        targetWeight: null,
        reminderWeekday: '08:05',
        reminderWeekend: '11:00'
      };
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    scheduleCloudSync();
  }

  function extractOrderedExercises(list) {
    const out = [];
    const seen = new Set();
    for (const item of list) {
      const name = typeof item === 'string' ? item : item && item.workout;
      if (!name) continue;
      const clean = normalizeWorkoutName(name);
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    }
    return out;
  }

  function getColorMeta(colorId) {
    return TEMPLATE_COLORS.find((c) => c.id === colorId) || TEMPLATE_COLORS[0];
  }

  function getNextAutoColorId() {
    const used = new Set(templates.map((t) => t.color));
    const unused = TEMPLATE_COLORS.find((c) => !used.has(c.id));
    return unused ? unused.id : TEMPLATE_COLORS[templates.length % TEMPLATE_COLORS.length].id;
  }

  function getColorStyleVars(colorId) {
    const c = getColorMeta(colorId);
    return `--tpl-color:${c.hex};--tpl-bg:${c.bg};--tpl-border:${c.border};`;
  }

  function getColorForWorkoutDayName(dayName) {
    if (!dayName) return TEMPLATE_COLORS[0];
    const match = templates.find((t) => t.name.toLowerCase() === dayName.toLowerCase());
    return getColorMeta(match ? match.color : 'amber');
  }

  function loadTemplates() {
    try {
      const raw = localStorage.getItem(TEMPLATES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((t, idx) => {
          if (!t || typeof t.name !== 'string') return null;
          const exercises = Array.isArray(t.exercises)
            ? extractOrderedExercises(t.exercises)
            : Array.isArray(t.items)
              ? extractOrderedExercises(t.items)
              : [];
          if (exercises.length === 0) return null;
          const fallbackColor = TEMPLATE_COLORS[idx % TEMPLATE_COLORS.length].id;
          return {
            id: t.id || generateId(),
            name: normalizeWorkoutName(t.name),
            color: TEMPLATE_COLORS.some((c) => c.id === t.color) ? t.color : fallbackColor,
            createdAt: t.createdAt || new Date().toISOString(),
            exercises
          };
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  function saveTemplates() {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
    scheduleCloudSync();
  }

  function loadDayNames() {
    try {
      const raw = localStorage.getItem(DAY_NAMES_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveDayNames() {
    localStorage.setItem(DAY_NAMES_KEY, JSON.stringify(dayNames));
    scheduleCloudSync();
  }

  function loadCheckins() {
    try {
      const raw = localStorage.getItem(CHECKINS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveCheckins() {
    localStorage.setItem(CHECKINS_KEY, JSON.stringify(checkins));
    scheduleCloudSync();
  }

  function loadWeeklyCheckins() {
    try {
      const raw = localStorage.getItem(WEEKLY_CHECKINS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveWeeklyCheckins() {
    localStorage.setItem(WEEKLY_CHECKINS_KEY, JSON.stringify(weeklyCheckins));
    scheduleCloudSync();
  }

  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
      if (!raw) {
        return { repo: '', token: '', autoSync: true, lastSyncedAt: null, pending: false, lastError: '' };
      }
      const p = JSON.parse(raw);
      return {
        repo: typeof p.repo === 'string' ? p.repo : '',
        token: typeof p.token === 'string' ? p.token : '',
        autoSync: p.autoSync !== false,
        lastSyncedAt: typeof p.lastSyncedAt === 'string' ? p.lastSyncedAt : null,
        pending: Boolean(p.pending),
        lastError: typeof p.lastError === 'string' ? p.lastError : ''
      };
    } catch {
      return { repo: '', token: '', autoSync: true, lastSyncedAt: null, pending: false, lastError: '' };
    }
  }

  function saveCloudConfig() {
    localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cloudConfig));
    updateCloudStatusUI();
  }

  function getOrCreateWeeklyCheckin(weekStartKey) {
    if (!weeklyCheckins[weekStartKey]) {
      weeklyCheckins[weekStartKey] = {
        recovery: '',
        adherence: '',
        note: ''
      };
    }
    return weeklyCheckins[weekStartKey];
  }

  function loadActivePlan() {
    try {
      const raw = localStorage.getItem(ACTIVE_PLAN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.name !== 'string') return null;
      const exercises = Array.isArray(parsed.exercises)
        ? extractOrderedExercises(parsed.exercises)
        : Array.isArray(parsed.items)
          ? extractOrderedExercises(parsed.items)
          : [];
      if (exercises.length === 0) return null;
      const todayKey = getTodayKey();
      const sameDay = parsed.startedDate === todayKey;
      const safeIndex =
        Number.isInteger(parsed.activeIndex) &&
        parsed.activeIndex >= 0 &&
        parsed.activeIndex < exercises.length
          ? parsed.activeIndex
          : 0;
      return {
        name: parsed.name,
        color: TEMPLATE_COLORS.some((c) => c.id === parsed.color) ? parsed.color : 'amber',
        exercises,
        startedDate: todayKey,
        activeIndex: safeIndex,
        manualDone: sameDay && Array.isArray(parsed.manualDone) ? parsed.manualDone : []
      };
    } catch {
      return null;
    }
  }

  function saveActivePlan() {
    if (!activePlan) {
      localStorage.removeItem(ACTIVE_PLAN_KEY);
    } else {
      localStorage.setItem(ACTIVE_PLAN_KEY, JSON.stringify(activePlan));
    }
  }

  // --- Helpers ---
  function getTodayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDisplayDate(dateKey) {
    const todayKey = getTodayKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = getTodayKey(yesterday);

    if (dateKey === todayKey) return 'Today';
    if (dateKey === yesterdayKey) return 'Yesterday';

    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: dt.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  }

  function formatShortDate(dateKey) {
    const [, m, d] = dateKey.split('-').map(Number);
    return `${m}/${d}`;
  }

  function formatTime(isoString) {
    try {
      return new Date(isoString).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function formatWeight(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return '0';
    return Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(2)));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `set_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function normalizeWorkoutName(name) {
    return name.trim().replace(/\s+/g, ' ');
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 1800);
  }

  function getUniqueWorkouts() {
    // Ordered by most recently logged
    const seen = new Map();
    const sorted = [...sets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    for (const s of sorted) {
      const key = s.workout.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, s.workout);
      }
    }
    return Array.from(seen.values());
  }

  // --- Unit Management ---
  function applyUnitUI() {
    const u = settings.unit;
    unitLabel.textContent = u;
    modalUnitBtn.textContent = u;
    document.querySelectorAll('.dynamic-unit').forEach((el) => {
      el.textContent = u;
    });

    const stepVal = u === 'lb' ? 5 : 2.5;
    document.querySelectorAll('.step-btn[data-step="weight"]').forEach((btn) => {
      const sign = Number(btn.dataset.delta) < 0 ? -1 : 1;
      btn.dataset.delta = String(sign * stepVal);
    });
  }

  function toggleUnit() {
    settings.unit = settings.unit === 'kg' ? 'lb' : 'kg';
    saveSettings();
    applyUnitUI();
    renderBackoffCalculator();
    if (activeTab === 'review') renderReviewView();
    if (activeTab === 'progress') renderProgressView();
    showToast(`Unit switched to ${settings.unit.toUpperCase()}`);
  }

  // --- Header & Tabs ---
  function updateHeader() {
    if (activeTab === 'log') {
      headerTitle.textContent = 'Today';
      headerSubtitle.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      });
    } else if (activeTab === 'templates') {
      headerTitle.textContent = 'Templates';
      headerSubtitle.textContent = `${templates.length} saved ${templates.length === 1 ? 'template' : 'templates'}`;
    } else if (activeTab === 'review') {
      headerTitle.textContent = 'Review';
      headerSubtitle.textContent =
        reviewScope === 'week' ? 'Sunday weekly review · Gemini' : 'Daily check-in · Gemini coach';
    } else if (activeTab === 'history') {
      headerTitle.textContent = 'History';
      headerSubtitle.textContent = `${sets.length} total ${sets.length === 1 ? 'set' : 'sets'} logged`;
    } else {
      headerTitle.textContent = 'Progress';
      const count = getUniqueWorkouts().length;
      headerSubtitle.textContent = `${count} tracked ${count === 1 ? 'workout' : 'workouts'}`;
    }
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isActive = btn.dataset.tab === tab;
      btn.classList.toggle('active', isActive);
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === `view-${tab}`);
    });

    updateHeader();
    if (tab === 'log') renderLogView();
    if (tab === 'templates') renderTemplatesView();
    if (tab === 'review') renderReviewView();
    if (tab === 'history') renderHistoryView();
    if (tab === 'progress') renderProgressView();
  }

  // --- Form Controls ---
  function setFormType(type) {
    selectedSetType = type;
    document.querySelectorAll('#set-form .seg-btn').forEach((btn) => {
      const active = btn.dataset.type === type;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    renderBackoffCalculator();
  }

  function renderLastSessionHint() {
    if (!lastSessionHint) return;
    const rawName = workoutInput.value.trim();
    if (!rawName) {
      lastSessionHint.classList.add('hidden');
      lastSessionHint.innerHTML = '';
      return;
    }

    const key = rawName.toLowerCase();
    const matching = sets.filter((s) => s.workout.toLowerCase() === key);
    if (matching.length === 0) {
      lastSessionHint.classList.add('hidden');
      lastSessionHint.innerHTML = '';
      return;
    }

    const todayKey = getTodayKey();
    const prevDays = matching.filter((s) => s.date < todayKey);
    const isPrevDay = prevDays.length > 0;
    const pool = isPrevDay ? prevDays : matching;
    const targetDate = pool.reduce((max, s) => (s.date > max ? s.date : max), pool[0].date);
    const sessionSets = pool
      .filter((s) => s.date === targetDate)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    const summary = sessionSets
      .slice(0, 5)
      .map((s) => {
        const tag = s.setType === 'top' ? 'Top ' : s.setType === 'backoff' ? 'Backoff ' : '';
        return `${tag}${formatWeight(s.weight)}${escapeHtml(s.unit || 'kg')}×${s.reps}`;
      })
      .join(' · ');
    const moreText = sessionSets.length > 5 ? ` +${sessionSets.length - 5}` : '';

    const remarks = sessionSets.map((s) => (s.remark || '').trim()).filter(Boolean);
    const latestRemark = remarks.length > 0 ? remarks[remarks.length - 1] : '';

    const labelText = isPrevDay ? `Last (${formatShortDate(targetDate)}):` : 'Earlier today:';
    lastSessionHint.innerHTML = `
      <div class="last-session-line"><span class="last-session-label">${labelText}</span>${summary}${moreText}</div>
      ${latestRemark ? `<div class="last-session-note">Note: ${escapeHtml(latestRemark)}</div>` : ''}
    `;
    lastSessionHint.classList.remove('hidden');
  }

  function renderBackoffCalculator() {
    if (!backoffCalcBox) return;
    if (selectedSetType !== 'backoff') {
      backoffCalcBox.classList.add('hidden');
      return;
    }

    const workoutKey = workoutInput.value.trim().toLowerCase();
    const todayKey = getTodayKey();
    let baseWeight = 0;
    let refSource = '';

    if (workoutKey) {
      const todayMatching = sets.filter(
        (s) => s.date === todayKey && s.workout.toLowerCase() === workoutKey
      );
      const todayTop = todayMatching.filter((s) => s.setType === 'top');
      if (todayTop.length > 0) {
        baseWeight = Math.max(...todayTop.map((s) => s.weight));
        refSource = `From today's Top Set (${formatWeight(baseWeight)} ${settings.unit})`;
      } else if (todayMatching.length > 0) {
        baseWeight = Math.max(...todayMatching.map((s) => s.weight));
        refSource = `From today's best (${formatWeight(baseWeight)} ${settings.unit})`;
      } else {
        const allTop = sets
          .filter((s) => s.workout.toLowerCase() === workoutKey && s.setType === 'top')
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        if (allTop.length > 0) {
          baseWeight = allTop[0].weight;
          refSource = `From last Top Set (${formatWeight(baseWeight)} ${settings.unit})`;
        }
      }
    }

    if (!baseWeight || baseWeight <= 0) {
      const typed = parseFloat(weightInput.value);
      if (Number.isFinite(typed) && typed > 0) {
        baseWeight = typed;
        refSource = `From ${formatWeight(baseWeight)} ${settings.unit}`;
      }
    }

    if (!baseWeight || baseWeight <= 0) {
      backoffCalcBox.classList.add('hidden');
      return;
    }

    const step = settings.unit === 'lb' ? 5 : 2.5;
    const drops = [10, 15, 20];

    backoffRefLabel.textContent = refSource;
    backoffCalcPills.innerHTML = drops
      .map((pct) => {
        const raw = baseWeight * (1 - pct / 100);
        const rounded = Math.max(step, Math.round(raw / step) * step);
        const valText = formatWeight(rounded);
        return `
          <button type="button" class="backoff-pill" data-backoff-weight="${valText}">
            <span class="backoff-pill-pct">-${pct}%</span>
            <span class="backoff-pill-val">${valText} ${escapeHtml(settings.unit)}</span>
          </button>
        `;
      })
      .join('');
    backoffCalcBox.classList.remove('hidden');
  }

  function setEditFormType(type) {
    editSetType = type;
    editTypeControl.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.type === type);
    });
  }

  function setFormRestTime(val) {
    selectedRestTime = val || '';
    if (!restTimePills) return;
    restTimePills.querySelectorAll('.opt-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.rest === selectedRestTime);
    });
  }

  function setEditRestTime(val) {
    editRestTime = val || '';
    if (!editRestTimePills) return;
    editRestTimePills.querySelectorAll('.opt-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.rest === editRestTime);
    });
  }

  function syncRemarkChipHighlights(inputEl, chipsContainer) {
    if (!inputEl || !chipsContainer) return;
    const tokens = inputEl.value
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    chipsContainer.querySelectorAll('[data-remark-tag]').forEach((btn) => {
      const tag = btn.dataset.remarkTag.toLowerCase();
      btn.classList.toggle('selected', tokens.includes(tag));
    });
  }

  function toggleRemarkTag(inputEl, chipsContainer, tag) {
    if (!inputEl || !tag) return;
    let tokens = inputEl.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const lowerTag = tag.toLowerCase();
    const existsIdx = tokens.findIndex((t) => t.toLowerCase() === lowerTag);

    if (existsIdx !== -1) {
      tokens.splice(existsIdx, 1);
    } else {
      // If picking an RPE tag, replace any existing RPE tag cleanly
      if (/^rpe\s+\d/i.test(tag)) {
        tokens = tokens.filter((t) => !/^rpe\s+\d/i.test(t));
      }
      tokens.push(tag);
    }

    inputEl.value = tokens.join(', ');
    syncRemarkChipHighlights(inputEl, chipsContainer);
  }

  // --- Rename / Merge Exercise Tool ---
  function getAllKnownExercisesWithCounts() {
    const map = new Map(); // lower -> { name, setCount, tplCount }
    for (const s of sets) {
      const clean = normalizeWorkoutName(s.workout);
      const key = clean.toLowerCase();
      if (!map.has(key)) map.set(key, { name: clean, setCount: 0, tplCount: 0 });
      map.get(key).setCount++;
    }
    for (const tpl of templates) {
      for (const ex of tpl.exercises) {
        const clean = normalizeWorkoutName(ex);
        const key = clean.toLowerCase();
        if (!map.has(key)) map.set(key, { name: clean, setCount: 0, tplCount: 0 });
        map.get(key).tplCount++;
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    );
  }

  function renderMergeTargetSuggestions() {
    const all = getAllKnownExercisesWithCounts();
    const fromKey = (mergeFromSelect.value || '').toLowerCase();
    const query = mergeToInput.value.trim().toLowerCase();

    const targets = all
      .filter((e) => e.name.toLowerCase() !== fromKey)
      .filter((e) => !query || e.name.toLowerCase().includes(query))
      .slice(0, 8);

    mergeTargetChips.innerHTML = targets
      .map(
        (e) =>
          `<button type="button" class="chip ${e.name.toLowerCase() === query ? 'selected' : ''}" data-merge-target="${escapeHtml(e.name)}">${escapeHtml(e.name)}</button>`
      )
      .join('');

    const targetClean = normalizeWorkoutName(mergeToInput.value);
    const fromEntry = all.find((e) => e.name.toLowerCase() === fromKey);
    if (!fromEntry) return;

    if (!targetClean || targetClean.toLowerCase() === fromKey) {
      mergePreviewNote.textContent = `Selected "${fromEntry.name}" (${fromEntry.setCount} sets, ${fromEntry.tplCount} templates). Enter a new name or tap an existing exercise to merge into.`;
      return;
    }

    const existingTarget = all.find((e) => e.name.toLowerCase() === targetClean.toLowerCase());
    if (existingTarget) {
      mergePreviewNote.textContent = `Will MERGE "${fromEntry.name}" (${fromEntry.setCount} sets) into existing "${existingTarget.name}" (${existingTarget.setCount} sets) across history & templates.`;
    } else {
      mergePreviewNote.textContent = `Will RENAME "${fromEntry.name}" → "${targetClean}" across ${fromEntry.setCount} sets & ${fromEntry.tplCount} templates.`;
    }
  }

  function openMergeExerciseModal(preselectName = '') {
    const all = getAllKnownExercisesWithCounts();
    if (all.length === 0) {
      showToast('No exercises to rename yet');
      return;
    }

    backupModal.classList.add('hidden');
    mergeFromSelect.innerHTML = all
      .map(
        (e) =>
          `<option value="${escapeHtml(e.name)}">${escapeHtml(e.name)} (${e.setCount} ${e.setCount === 1 ? 'set' : 'sets'})</option>`
      )
      .join('');

    if (preselectName) {
      const matched = all.find((e) => e.name.toLowerCase() === preselectName.toLowerCase());
      if (matched) mergeFromSelect.value = matched.name;
    }

    mergeToInput.value = '';
    renderMergeTargetSuggestions();
    mergeExerciseModal.classList.remove('hidden');
    setTimeout(() => mergeToInput.focus(), 30);
  }

  function closeMergeExerciseModal() {
    mergeExerciseModal.classList.add('hidden');
  }

  function handleMergeExerciseSubmit(e) {
    e.preventDefault();
    const fromName = normalizeWorkoutName(mergeFromSelect.value);
    const toName = normalizeWorkoutName(mergeToInput.value);
    if (!fromName || !toName) {
      showToast('Enter a target exercise name');
      return;
    }
    if (fromName === toName) {
      showToast('Name is unchanged');
      return;
    }

    const fromKey = fromName.toLowerCase();
    let updatedSets = 0;
    for (const s of sets) {
      if (s.workout.toLowerCase() === fromKey) {
        s.workout = toName;
        updatedSets++;
      }
    }
    if (updatedSets > 0) saveSets();

    let updatedTemplates = 0;
    for (const tpl of templates) {
      const hadMatch = tpl.exercises.some((ex) => ex.toLowerCase() === fromKey);
      if (hadMatch) {
        tpl.exercises = extractOrderedExercises(
          tpl.exercises.map((ex) => (ex.toLowerCase() === fromKey ? toName : ex))
        );
        updatedTemplates++;
      }
    }
    if (updatedTemplates > 0) saveTemplates();

    if (activePlan && Array.isArray(activePlan.exercises)) {
      const hadActive = activePlan.exercises.some((ex) => ex.toLowerCase() === fromKey);
      if (hadActive) {
        activePlan.exercises = extractOrderedExercises(
          activePlan.exercises.map((ex) => (ex.toLowerCase() === fromKey ? toName : ex))
        );
        activePlan.manualDone = activePlan.manualDone.map((k) =>
          k === fromKey ? toName.toLowerCase() : k
        );
        if (activePlan.activeIndex >= activePlan.exercises.length) {
          activePlan.activeIndex = 0;
        }
        saveActivePlan();
      }
    }

    if (workoutInput.value.trim().toLowerCase() === fromKey) {
      workoutInput.value = toName;
    }

    closeMergeExerciseModal();
    if (activeTab === 'progress') {
      progressWorkoutSelect.value = toName;
    }
    refreshActiveView();
    showToast(`Merged ${updatedSets} sets → ${toName}`);
  }

  function updateClearWorkoutBtn() {
    clearWorkoutBtn.classList.toggle('hidden', workoutInput.value.trim().length === 0);
  }

  function prefillFromWorkout(workoutName) {
    workoutInput.value = workoutName;
    updateClearWorkoutBtn();

    // Find most recent set of this workout to prefill weight & reps conveniently
    const recent = [...sets]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .find((s) => s.workout.toLowerCase() === workoutName.toLowerCase());

    if (recent) {
      weightInput.value = formatWeight(recent.weight);
      repsInput.value = String(recent.reps);
    }

    renderWorkoutSuggestions();
    renderLastSessionHint();
    renderBackoffCalculator();
    weightInput.focus();
  }

  function renderWorkoutSuggestions() {
    const query = workoutInput.value.trim().toLowerCase();
    const recentWorkouts = getUniqueWorkouts();
    const filtered = query
      ? recentWorkouts.filter((w) => w.toLowerCase().includes(query)).slice(0, 8)
      : recentWorkouts.slice(0, 8);

    if (filtered.length === 0) {
      workoutSuggestions.innerHTML = '';
      return;
    }

    workoutSuggestions.innerHTML = filtered
      .map((name) => {
        const isSelected = name.toLowerCase() === query;
        return `<button type="button" class="chip ${isSelected ? 'selected' : ''}" data-workout="${escapeHtml(name)}">${escapeHtml(name)}</button>`;
      })
      .join('');
  }

  // --- Rendering Shared Set Rows ---
  function renderSetRowHtml(set, indexNumber) {
    const meta = SET_TYPE_META[set.setType] || SET_TYPE_META.normal;
    const unit = set.unit || 'kg';
    const restHtml = set.restTime
      ? `<span class="set-rest-tag">Rest ${escapeHtml(set.restTime)}</span>`
      : '';
    const remarkHtml = set.remark
      ? `<div class="set-remark">${escapeHtml(set.remark)}</div>`
      : '';

    return `
      <div class="set-row" data-set-id="${escapeHtml(set.id)}">
        <div class="set-left">
          <span class="set-index">${indexNumber}</span>
          <div class="set-main">
            <div class="set-metrics">
              <span class="set-weight">${formatWeight(set.weight)} ${escapeHtml(unit)}</span>
              <span class="set-x">×</span>
              <span class="set-reps">${set.reps} ${set.reps === 1 ? 'rep' : 'reps'}</span>
              ${restHtml}
            </div>
            ${remarkHtml}
          </div>
        </div>
        <div class="set-right">
          <span class="badge ${meta.badgeClass}">${meta.short}</span>
          <span class="set-time">${formatTime(set.createdAt)}</span>
        </div>
      </div>
    `;
  }

  function groupSetsByWorkout(setList) {
    const groups = [];
    const map = new Map();

    // Sort chronologically ascending within a day so Set 1, Set 2, Set 3 read naturally
    const chronological = [...setList].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    for (const s of chronological) {
      const key = s.workout.toLowerCase();
      if (!map.has(key)) {
        const group = { name: s.workout, sets: [] };
        map.set(key, group);
        groups.push(group);
      }
      map.get(key).sets.push(s);
    }

    // Show the most recently worked exercise at the top for quick viewing
    groups.reverse();
    return groups;
  }

  // --- Active Plan / Exercise-Level Follow Logic ---
  function getLatestSetForWorkout(workoutName) {
    const key = workoutName.toLowerCase();
    return [...sets]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .find((s) => s.workout.toLowerCase() === key);
  }

  function getLastSessionReference(workoutName) {
    const key = workoutName.toLowerCase();
    const todayKey = getTodayKey();
    const matching = sets.filter((s) => s.workout.toLowerCase() === key);
    if (matching.length === 0) return null;

    // Prefer most recent previous day; fall back to today if only logged today
    const prevDays = matching.filter((s) => s.date !== todayKey);
    const pool = prevDays.length > 0 ? prevDays : matching;
    const latestDate = pool.reduce((max, s) => (s.date > max ? s.date : max), pool[0].date);
    const daySets = pool.filter((s) => s.date === latestDate);

    // Highlight best top set, or heaviest set from that session
    const topSets = daySets.filter((s) => s.setType === 'top');
    const highlight = (topSets.length > 0 ? topSets : daySets).reduce((best, cur) =>
      cur.weight > best.weight ? cur : best
    );
    return {
      set: highlight,
      totalSets: daySets.length
    };
  }

  function getTodaySetCountForWorkout(workoutName) {
    const todayKey = getTodayKey();
    const key = workoutName.toLowerCase();
    return sets.filter((s) => s.date === todayKey && s.workout.toLowerCase() === key).length;
  }

  function selectPlanExercise(index, shouldFocus = false) {
    if (!activePlan || !activePlan.exercises[index]) return;
    activePlan.activeIndex = index;
    saveActivePlan();

    const workoutName = activePlan.exercises[index];
    workoutInput.value = workoutName;
    remarkInput.value = '';

    const recent = getLatestSetForWorkout(workoutName);
    if (recent) {
      weightInput.value = formatWeight(recent.weight);
      repsInput.value = String(recent.reps);
      setFormType(recent.setType || 'normal');
      if (recent.unit && recent.unit !== settings.unit) {
        settings.unit = recent.unit === 'lb' ? 'lb' : 'kg';
        saveSettings();
        applyUnitUI();
      }
    } else {
      weightInput.value = '';
      repsInput.value = '';
      setFormType('normal');
    }

    updateClearWorkoutBtn();
    renderWorkoutSuggestions();
    renderActivePlan();
    renderLastSessionHint();
    renderBackoffCalculator();

    if (shouldFocus) {
      weightInput.focus();
    }
  }

  function startFollowingWorkout(name, exercisesList, colorId) {
    const exercises = extractOrderedExercises(exercisesList);
    if (exercises.length === 0) {
      showToast('No exercises to follow');
      return;
    }

    const resolvedColor = colorId
      ? getColorMeta(colorId).id
      : getColorForWorkoutDayName(name).id;

    activePlan = {
      name,
      color: resolvedColor,
      exercises,
      startedDate: getTodayKey(),
      activeIndex: 0,
      manualDone: []
    };
    saveActivePlan();

    // Auto-label today with this workout name if today isn't named yet
    const todayKey = getTodayKey();
    if (!dayNames[todayKey]) {
      dayNames[todayKey] = name;
      saveDayNames();
    }

    switchTab('log');
    // Always start with the FIRST exercise in the workout routine
    selectPlanExercise(0, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Following "${name}" · Start: ${exercises[0]}`);
  }

  function startFollowingDate(dateKey) {
    const daySets = sets
      .filter((s) => s.date === dateKey)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    if (daySets.length === 0) return;
    const planName = dayNames[dateKey] || formatDisplayDate(dateKey);
    const matchedColor = getColorForWorkoutDayName(dayNames[dateKey]).id;
    startFollowingWorkout(planName, daySets, matchedColor);
  }

  function exitActivePlan() {
    activePlan = null;
    saveActivePlan();
    renderActivePlan();
    showToast('Exited routine');
  }

  function toggleManualExerciseDone(workoutName) {
    if (!activePlan) return;
    const key = workoutName.toLowerCase();
    const exists = activePlan.manualDone.includes(key);
    if (exists) {
      activePlan.manualDone = activePlan.manualDone.filter((k) => k !== key);
    } else {
      activePlan.manualDone.push(key);
    }
    saveActivePlan();
    renderActivePlan();
  }

  function getNextUnfinishedExerciseIndex() {
    if (!activePlan) return -1;
    const isDone = (ex) =>
      getTodaySetCountForWorkout(ex) > 0 || activePlan.manualDone.includes(ex.toLowerCase());

    for (let i = activePlan.activeIndex + 1; i < activePlan.exercises.length; i++) {
      if (!isDone(activePlan.exercises[i])) return i;
    }
    for (let i = 0; i < activePlan.exercises.length; i++) {
      if (i !== activePlan.activeIndex && !isDone(activePlan.exercises[i])) return i;
    }
    return -1;
  }

  function renderActivePlan() {
    if (!activePlan || !Array.isArray(activePlan.exercises) || activePlan.exercises.length === 0) {
      activePlanCard.classList.add('hidden');
      return;
    }

    activePlanCard.classList.remove('hidden');
    const planColor = getColorMeta(activePlan.color);
    activePlanCard.style.setProperty('--tpl-color', planColor.hex);
    activePlanCard.style.setProperty('--tpl-bg', planColor.bg);
    activePlanCard.style.setProperty('--tpl-border', planColor.border);
    activePlanName.textContent = activePlan.name;

    const currentTyped = workoutInput.value.trim().toLowerCase();
    let doneCount = 0;

    activePlanList.innerHTML = activePlan.exercises
      .map((exName, idx) => {
        const todayCount = getTodaySetCountForWorkout(exName);
        const manual = activePlan.manualDone.includes(exName.toLowerCase());
        const isDone = todayCount > 0 || manual;
        if (isDone) doneCount++;

        const isCurrent =
          currentTyped === exName.toLowerCase() ||
          (!currentTyped && idx === activePlan.activeIndex);

        const ref = getLastSessionReference(exName);
        let refText = 'No previous record';
        if (ref) {
          const typeTag = ref.set.setType === 'top' ? ' Top' : '';
          refText = `Last: ${formatWeight(ref.set.weight)} ${escapeHtml(ref.set.unit || 'kg')} × ${ref.set.reps}${typeTag} (${ref.totalSets} ${ref.totalSets === 1 ? 'set' : 'sets'})`;
        }

        const countLabel =
          todayCount > 0 ? `${todayCount} ${todayCount === 1 ? 'set' : 'sets'}` : '0 sets';

        return `
          <div class="plan-row ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}" data-plan-index="${idx}">
            <div class="plan-row-left">
              <button type="button" class="plan-check-btn" data-plan-check="${escapeHtml(exName)}" aria-label="Toggle exercise done">${isDone ? '✓' : idx + 1}</button>
              <div class="plan-row-info">
                <div class="plan-row-workout">${escapeHtml(exName)}</div>
                <div class="plan-row-meta">${refText}</div>
              </div>
            </div>
            <span class="plan-sets-count ${todayCount > 0 ? 'has-sets' : ''}">${countLabel}</span>
          </div>
        `;
      })
      .join('');

    activePlanProgress.textContent = `${doneCount} / ${activePlan.exercises.length}`;

    const nextIdx = getNextUnfinishedExerciseIndex();
    if (nextIdx !== -1 && activePlan.exercises[nextIdx]) {
      planNextBar.classList.remove('hidden');
      planNextBtn.textContent = `Next → ${activePlan.exercises[nextIdx]}`;
      planNextBtn.dataset.nextIndex = String(nextIdx);
    } else {
      planNextBar.classList.add('hidden');
    }
  }

  // --- Name Day & Create / Edit Template Modal ---
  function renderTemplateColorPicker() {
    templateColorPicker.innerHTML = TEMPLATE_COLORS.map((c) => {
      const isSelected = c.id === selectedTemplateColor;
      return `<button type="button" class="color-swatch ${isSelected ? 'selected' : ''}" data-color-id="${c.id}" style="--swatch-color:${c.hex}" aria-label="${c.label}" aria-checked="${isSelected}" role="radio" title="${c.label}"></button>`;
    }).join('');
  }

  function renderTemplateEditorExercises() {
    const count = pendingTemplateExercises.length;
    templateExCountLabel.textContent = `${count} ${count === 1 ? 'exercise' : 'exercises'}`;

    // Quick-add suggestions from logged history (excluding already-added ones)
    const addedSet = new Set(pendingTemplateExercises.map((e) => e.toLowerCase()));
    const query = templateAddExerciseInput.value.trim().toLowerCase();
    const candidates = getUniqueWorkouts()
      .filter((w) => !addedSet.has(w.toLowerCase()))
      .filter((w) => !query || w.toLowerCase().includes(query))
      .slice(0, 8);

    templateExSuggestions.innerHTML = candidates
      .map(
        (name) =>
          `<button type="button" class="chip" data-tpl-suggest="${escapeHtml(name)}">+ ${escapeHtml(name)}</button>`
      )
      .join('');

    if (count === 0) {
      templateEditorList.innerHTML =
        '<div class="tpl-editor-empty">Add at least 1 exercise above (in the order you train them).</div>';
      return;
    }

    templateEditorList.innerHTML = pendingTemplateExercises
      .map(
        (exName, idx) => `
          <div class="tpl-editor-item">
            <div class="tpl-editor-left">
              <span class="tpl-editor-num">${idx + 1}</span>
              <span class="tpl-editor-name">${escapeHtml(exName)}</span>
            </div>
            <div class="tpl-editor-controls">
              <button type="button" class="tpl-ctrl-btn" data-tpl-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
              <button type="button" class="tpl-ctrl-btn" data-tpl-move-down="${idx}" ${idx === count - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
              <button type="button" class="tpl-ctrl-btn danger" data-tpl-remove="${idx}" aria-label="Remove">✕</button>
            </div>
          </div>
        `
      )
      .join('');
  }

  function addExerciseToPendingTemplate(rawName) {
    const clean = normalizeWorkoutName(rawName);
    if (!clean) return false;
    if (pendingTemplateExercises.some((e) => e.toLowerCase() === clean.toLowerCase())) {
      showToast('Already in template');
      return false;
    }
    pendingTemplateExercises.push(clean);
    templateAddExerciseInput.value = '';
    renderTemplateEditorExercises();
    return true;
  }

  function openCreateTemplateModal() {
    editingTemplateId = null;
    pendingTemplateDateKey = null;
    pendingTemplateExercises = [];
    selectedTemplateColor = getNextAutoColorId();

    saveTemplateTitle.textContent = 'New Template';
    saveTemplateSubmitBtn.textContent = 'Create Template';
    saveToTemplatesRow.classList.add('hidden');
    templateNameInput.value = '';
    templateAddExerciseInput.value = '';

    renderTemplateColorPicker();
    renderTemplateEditorExercises();

    saveTemplateModal.classList.remove('hidden');
    setTimeout(() => {
      templateNameInput.focus();
    }, 30);
  }

  function openSaveTemplateModal(dateKey, sourceSets) {
    const sorted = [...sourceSets].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const exercises = extractOrderedExercises(sorted);
    if (exercises.length === 0) {
      showToast('No exercises to save');
      return;
    }

    editingTemplateId = null;
    pendingTemplateDateKey = dateKey;
    pendingTemplateExercises = exercises;

    const existingDayName = dayNames[dateKey] || '';
    const existingTpl = existingDayName
      ? templates.find((t) => t.name.toLowerCase() === existingDayName.toLowerCase())
      : null;

    selectedTemplateColor = existingTpl ? existingTpl.color : getNextAutoColorId();
    templateAddExerciseInput.value = '';
    renderTemplateColorPicker();
    renderTemplateEditorExercises();

    saveTemplateTitle.textContent = 'Name Workout & Save';
    saveTemplateSubmitBtn.textContent = 'Save';
    saveToTemplatesRow.classList.remove('hidden');
    templateNameInput.value = existingDayName;
    saveToTemplatesCheckbox.checked = true;

    saveTemplateModal.classList.remove('hidden');
    setTimeout(() => {
      templateNameInput.focus();
      templateNameInput.select();
    }, 30);
  }

  function openEditTemplateModal(templateId) {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;

    editingTemplateId = tpl.id;
    pendingTemplateDateKey = null;
    pendingTemplateExercises = [...tpl.exercises];
    selectedTemplateColor = getColorMeta(tpl.color).id;
    templateAddExerciseInput.value = '';

    renderTemplateColorPicker();
    renderTemplateEditorExercises();

    saveTemplateTitle.textContent = 'Edit Template';
    saveTemplateSubmitBtn.textContent = 'Save Changes';
    saveToTemplatesRow.classList.add('hidden');
    templateNameInput.value = tpl.name;

    saveTemplateModal.classList.remove('hidden');
    setTimeout(() => {
      templateNameInput.focus();
      templateNameInput.select();
    }, 30);
  }

  function closeSaveTemplateModal() {
    saveTemplateModal.classList.add('hidden');
    editingTemplateId = null;
    pendingTemplateDateKey = null;
    pendingTemplateExercises = [];
    templateAddExerciseInput.value = '';
  }

  function handleSaveTemplateSubmit(e) {
    e.preventDefault();
    const name = normalizeWorkoutName(templateNameInput.value);
    if (!name) {
      templateNameInput.focus();
      showToast('Enter a template name');
      return;
    }

    // Auto-include any text typed in the "Add exercise" box that user didn't tap Add on yet
    if (templateAddExerciseInput.value.trim()) {
      addExerciseToPendingTemplate(templateAddExerciseInput.value);
    }

    const creatingDirectTemplate = !editingTemplateId && !pendingTemplateDateKey;
    const needsExercises = editingTemplateId || creatingDirectTemplate || saveToTemplatesCheckbox.checked;

    if (needsExercises && pendingTemplateExercises.length === 0) {
      templateAddExerciseInput.focus();
      showToast('Add at least 1 exercise');
      return;
    }

    // Mode 1: Editing an existing saved template (name, color, and exercises)
    if (editingTemplateId) {
      const tpl = templates.find((t) => t.id === editingTemplateId);
      if (tpl) {
        const oldName = tpl.name;
        tpl.name = name;
        tpl.color = selectedTemplateColor;
        tpl.exercises = [...pendingTemplateExercises];
        saveTemplates();

        if (activePlan && activePlan.name.toLowerCase() === oldName.toLowerCase()) {
          activePlan.name = name;
          activePlan.color = selectedTemplateColor;
          activePlan.exercises = [...pendingTemplateExercises];
          if (activePlan.activeIndex >= activePlan.exercises.length) {
            activePlan.activeIndex = 0;
          }
          saveActivePlan();
        }
      }
      closeSaveTemplateModal();
      refreshActiveView();
      showToast(`Updated "${name}"`);
      return;
    }

    // Mode 2: Creating a brand-new template directly from Templates tab
    if (creatingDirectTemplate) {
      const existing = templates.find((t) => t.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        existing.name = name;
        existing.color = selectedTemplateColor;
        existing.exercises = [...pendingTemplateExercises];
        existing.createdAt = new Date().toISOString();
      } else {
        templates.unshift({
          id: generateId(),
          name,
          color: selectedTemplateColor,
          createdAt: new Date().toISOString(),
          exercises: [...pendingTemplateExercises]
        });
      }
      saveTemplates();
      closeSaveTemplateModal();
      refreshActiveView();
      showToast(`Created template "${name}"`);
      return;
    }

    // Mode 3: Naming a day & optionally saving to Templates
    if (pendingTemplateDateKey) {
      dayNames[pendingTemplateDateKey] = name;
      saveDayNames();
    }

    if (saveToTemplatesCheckbox.checked) {
      const existing = templates.find((t) => t.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        existing.name = name;
        existing.color = selectedTemplateColor;
        existing.exercises = [...pendingTemplateExercises];
        existing.createdAt = new Date().toISOString();
      } else {
        templates.unshift({
          id: generateId(),
          name,
          color: selectedTemplateColor,
          createdAt: new Date().toISOString(),
          exercises: [...pendingTemplateExercises]
        });
      }
      saveTemplates();
    }

    if (activePlan && pendingTemplateDateKey === getTodayKey()) {
      activePlan.name = name;
      activePlan.color = selectedTemplateColor;
      saveActivePlan();
    }

    closeSaveTemplateModal();
    refreshActiveView();
    showToast(
      saveToTemplatesCheckbox.checked
        ? `Saved "${name}" to Templates`
        : `Named workout "${name}"`
    );
  }

  // --- Standalone Quick Weigh-In Card, Auto-Prompt Modal & iPhone Calendar Reminder (.ics) ---
  function hasTodayBodyweight() {
    const todayKey = getTodayKey();
    const todayCi = checkins[todayKey];
    return Boolean(
      todayCi &&
        todayCi.bodyweight !== null &&
        todayCi.bodyweight !== undefined &&
        todayCi.bodyweight !== '' &&
        Number.isFinite(Number(todayCi.bodyweight)) &&
        Number(todayCi.bodyweight) > 0
    );
  }

  function closeWeighinPromptModal() {
    if (weighinPromptModal) weighinPromptModal.classList.add('hidden');
  }

  function maybePromptDailyWeighin() {
    if (!weighinPromptModal || isReloadingForUpdate) return;
    const todayKey = getTodayKey();
    if (hasTodayBodyweight()) return;
    if (localStorage.getItem(WEIGHIN_DISMISS_KEY) === todayKey) return;
    if (weighinPromptShownForDate === todayKey) return;

    // Don't interrupt if another modal is currently open
    const anyModalOpen = [editModal, saveTemplateModal, mergeExerciseModal, cloudModal, backupModal].some(
      (m) => m && !m.classList.contains('hidden')
    );
    if (anyModalOpen) return;

    weighinPromptShownForDate = todayKey;
    const prevBw = getPreviousBodyweightEntry(todayKey);
    if (weighinPromptRef) {
      weighinPromptRef.textContent = prevBw
        ? `Last: ${formatWeight(prevBw.weight)} ${prevBw.unit}`
        : '';
    }
    if (weighinPromptInput) {
      weighinPromptInput.value = '';
      weighinPromptInput.placeholder = prevBw ? formatWeight(prevBw.weight) : '0.0';
    }
    weighinPromptModal.classList.remove('hidden');
    setTimeout(() => weighinPromptInput && weighinPromptInput.focus(), 120);
  }

  function renderQuickWeighinCard() {
    if (!quickWeighinCard) return;
    const todayKey = getTodayKey();
    const dismissedDate = localStorage.getItem(WEIGHIN_DISMISS_KEY);
    if (hasTodayBodyweight() || dismissedDate === todayKey) {
      quickWeighinCard.classList.add('hidden');
      return;
    }

    const prevBw = getPreviousBodyweightEntry(todayKey);
    if (quickBwRef) {
      quickBwRef.textContent = prevBw
        ? `· last ${formatWeight(prevBw.weight)} ${prevBw.unit}`
        : `(${settings.unit})`;
    }
    if (quickBwInput) {
      quickBwInput.placeholder = prevBw
        ? `e.g. ${formatWeight(prevBw.weight)} ${settings.unit} (fasted)`
        : `Fasted weight (${settings.unit})`;
    }
    quickWeighinCard.classList.remove('hidden');
  }

  function formatIcsLocalDateTime(dateObj, hhmm) {
    const [hh, mm] = hhmm.split(':').map((n) => String(parseInt(n, 10) || 0).padStart(2, '0'));
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}${m}${d}T${hh}${mm}00`;
  }

  function formatIcsEndDateTime(dateObj, hhmm, addMinutes = 10) {
    const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
    const end = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), h, m + addMinutes, 0);
    const y = end.getFullYear();
    const mo = String(end.getMonth() + 1).padStart(2, '0');
    const d = String(end.getDate()).padStart(2, '0');
    const eh = String(end.getHours()).padStart(2, '0');
    const em = String(end.getMinutes()).padStart(2, '0');
    return `${y}${mo}${d}T${eh}${em}00`;
  }

  function getNextMatchingDay(allowedWeekdays) {
    const dt = new Date();
    dt.setHours(0, 0, 0, 0);
    for (let i = 0; i < 7; i++) {
      const candidate = new Date(dt);
      candidate.setDate(dt.getDate() + i);
      if (allowedWeekdays.includes(candidate.getDay())) return candidate;
    }
    return dt;
  }

  function exportWeighinReminderIcs() {
    const wdTime = settings.reminderWeekday || '08:05';
    const weTime = settings.reminderWeekend || '11:00';
    const appBaseUrl = `${window.location.origin}${window.location.pathname}?tab=progress&pmode=bodyweight`;

    const nextWeekday = getNextMatchingDay([1, 2, 3, 4, 5]); // Mon-Fri
    const nextWeekend = getNextMatchingDay([0, 6]); // Sat-Sun
    const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const seq = Math.floor(Date.now() / 1000);

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//IronLog//Weigh-In Reminders//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:IronLog Weigh-In',
      'BEGIN:VEVENT',
      'UID:ironlog-weighin-weekday@ironlog.app',
      `SEQUENCE:${seq}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${formatIcsLocalDateTime(nextWeekday, wdTime)}`,
      `DTEND:${formatIcsEndDateTime(nextWeekday, wdTime, 10)}`,
      'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      'SUMMARY:IronLog · Morning Weigh-In',
      `DESCRIPTION:Weigh in fasted (before food & drink) and log in IronLog.\\n${appBaseUrl}`,
      `URL:${appBaseUrl}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Time for your fasted morning weigh-in!',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:ironlog-weighin-weekend@ironlog.app',
      `SEQUENCE:${seq}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${formatIcsLocalDateTime(nextWeekend, weTime)}`,
      `DTEND:${formatIcsEndDateTime(nextWeekend, weTime, 10)}`,
      'RRULE:FREQ=WEEKLY;BYDAY=SA,SU',
      'SUMMARY:IronLog · Morning Weigh-In',
      `DESCRIPTION:Weigh in fasted (before food & drink) and log in IronLog.\\n${appBaseUrl}`,
      `URL:${appBaseUrl}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Time for your fasted morning weigh-in!',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ];

    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ironlog-weighin-reminders.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(`Reminder file ready (${wdTime} / ${weTime})`);
  }

  // --- TAB 1: LOG VIEW ---
  function renderLogView() {
    renderQuickWeighinCard();
    renderActivePlan();
    renderWorkoutSuggestions();
    updateClearWorkoutBtn();
    renderLastSessionHint();
    renderBackoffCalculator();

    const todayKey = getTodayKey();
    const todaySets = sets.filter((s) => s.date === todayKey);

    const todayName = dayNames[todayKey];
    if (todayName) {
      const pillColor = getColorForWorkoutDayName(todayName);
      todayDayNamePill.textContent = todayName;
      todayDayNamePill.style.setProperty('--tpl-color', pillColor.hex);
      todayDayNamePill.style.setProperty('--tpl-bg', pillColor.bg);
      todayDayNamePill.style.setProperty('--tpl-border', pillColor.border);
      todayDayNamePill.classList.remove('hidden');
    } else {
      todayDayNamePill.classList.add('hidden');
    }

    const topCount = todaySets.filter((s) => s.setType === 'top').length;
    const summaryParts = [`${todaySets.length} ${todaySets.length === 1 ? 'set' : 'sets'}`];
    if (topCount > 0) summaryParts.push(`${topCount} top`);
    todaySummaryMeta.textContent = summaryParts.join(' · ');

    saveTodayTemplateBtn.classList.toggle('hidden', todaySets.length === 0);
    saveTodayTemplateBtn.textContent = todayName ? 'Edit Name / Save' : 'Name & Save';

    if (todaySets.length === 0) {
      todayList.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">No sets logged today</div>
          <div class="empty-desc">Enter your workout above, or open Templates / History to follow a previous workout day.</div>
        </div>
      `;
      return;
    }

    const groups = groupSetsByWorkout(todaySets);
    todayList.innerHTML = groups
      .map((g) => {
        const rows = g.sets.map((s, idx) => renderSetRowHtml(s, idx + 1)).join('');
        return `
          <article class="workout-card">
            <div class="workout-card-header">
              <h3 class="workout-name-title">${escapeHtml(g.name)}</h3>
              <button type="button" class="quick-add-btn" data-quick-workout="${escapeHtml(g.name)}">+ Set</button>
            </div>
            <div class="set-list">${rows}</div>
          </article>
        `;
      })
      .join('');
  }

  // --- TAB 2: TEMPLATES VIEW ---
  function renderTemplatesView() {
    templatesSummaryMeta.textContent = `${templates.length} ${templates.length === 1 ? 'template' : 'templates'}`;

    if (templates.length === 0) {
      const sortedDates = Array.from(new Set(sets.map((s) => s.date))).sort((a, b) =>
        b.localeCompare(a)
      );
      const latestDate = sortedDates[0];
      const latestLabel = latestDate
        ? dayNames[latestDate] || formatDisplayDate(latestDate)
        : '';
      const quickFollowHtml = latestDate
        ? `<div style="margin-top:14px"><button type="button" class="mini-action-btn primary" data-follow-date="${escapeHtml(latestDate)}">Follow Latest (${escapeHtml(latestLabel)})</button></div>`
        : '';

      templatesList.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">No saved workouts yet</div>
          <div class="empty-desc">Finish a workout day, tap "Name &amp; Save" (e.g. Push), and next time tap Follow — no retyping exercise names.</div>
          ${quickFollowHtml}
        </div>
      `;
      return;
    }

    templatesList.innerHTML = templates
      .map((tpl) => {
        const previewHtml = tpl.exercises
          .map((exName, idx) => {
            const ref = getLastSessionReference(exName);
            const rightText = ref
              ? `${formatWeight(ref.set.weight)}${escapeHtml(ref.set.unit || 'kg')} × ${ref.set.reps}`
              : '—';
            return `
              <div class="template-ex-line">
                <span>${idx + 1}. ${escapeHtml(exName)}</span>
                <span class="template-ex-sets">Last: ${rightText}</span>
              </div>
            `;
          })
          .join('');

        const colorStyle = getColorStyleVars(tpl.color);
        return `
          <article class="template-card" style="${colorStyle}" data-template-id="${escapeHtml(tpl.id)}">
            <div class="template-card-top">
              <div>
                <div class="template-name-row">
                  <button type="button" class="template-color-dot" data-cycle-color="${escapeHtml(tpl.id)}" title="Tap to change color" aria-label="Change template color"></button>
                  <h3 class="template-card-name">${escapeHtml(tpl.name)}</h3>
                </div>
                <div class="template-card-meta">${tpl.exercises.length} ${tpl.exercises.length === 1 ? 'exercise' : 'exercises'}</div>
              </div>
              <button type="button" class="template-follow-btn" data-follow-template="${escapeHtml(tpl.id)}">Follow</button>
            </div>
            <div class="template-exercises-preview">${previewHtml}</div>
            <div class="template-card-actions">
              <button type="button" class="text-btn" data-edit-template="${escapeHtml(tpl.id)}">Edit</button>
              <button type="button" class="text-btn" style="color: var(--danger)" data-delete-template="${escapeHtml(tpl.id)}">Delete</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // --- TAB 3: REVIEW & GEMINI ANALYSIS ---
  function shiftDateKey(dateKey, deltaDays) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    return getTodayKey(dt);
  }

  function getMondayOfDateKey(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const offset = (dt.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
    dt.setDate(dt.getDate() - offset);
    return getTodayKey(dt);
  }

  function getWeekDates(mondayKey) {
    const out = [];
    for (let i = 0; i < 7; i++) {
      out.push(shiftDateKey(mondayKey, i));
    }
    return out;
  }

  function getOrCreateCheckin(dateKey) {
    if (!checkins[dateKey]) {
      checkins[dateKey] = {
        isRestDay: false,
        bodyweight: null,
        bodyweightUnit: settings.unit,
        calories: null,
        protein: null,
        carbsG: null,
        fat: null,
        caffeine: '',
        carbs: '',
        fatigue: '',
        pump: '',
        effort: '',
        sleep: '',
        joints: [],
        note: ''
      };
    }
    return checkins[dateKey];
  }

  function hasMacroData(ci) {
    if (!ci) return false;
    return [ci.calories, ci.protein, ci.carbsG, ci.fat].some(
      (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))
    );
  }

  function formatMacroLine(ci, isZh) {
    if (!hasMacroData(ci)) return '';
    const parts = [];
    if (Number.isFinite(Number(ci.calories)) && ci.calories !== null && ci.calories !== '') {
      parts.push(`${Math.round(Number(ci.calories))} kcal`);
    }
    if (Number.isFinite(Number(ci.protein)) && ci.protein !== null && ci.protein !== '') {
      parts.push(isZh ? `蛋白質 ${formatWeight(ci.protein)}g` : `P ${formatWeight(ci.protein)}g`);
    }
    if (Number.isFinite(Number(ci.carbsG)) && ci.carbsG !== null && ci.carbsG !== '') {
      parts.push(isZh ? `碳水 ${formatWeight(ci.carbsG)}g` : `C ${formatWeight(ci.carbsG)}g`);
    }
    if (Number.isFinite(Number(ci.fat)) && ci.fat !== null && ci.fat !== '') {
      parts.push(isZh ? `脂肪 ${formatWeight(ci.fat)}g` : `F ${formatWeight(ci.fat)}g`);
    }
    return parts.join(' | ');
  }

  function formatCompactMacro(ci) {
    if (!hasMacroData(ci)) return '';
    const bits = [];
    if (Number.isFinite(Number(ci.calories)) && ci.calories !== null && ci.calories !== '') {
      bits.push(`${Math.round(Number(ci.calories))}kcal`);
    }
    const pcf = [];
    if (Number.isFinite(Number(ci.protein)) && ci.protein !== null && ci.protein !== '') {
      pcf.push(`P${Math.round(Number(ci.protein))}`);
    }
    if (Number.isFinite(Number(ci.carbsG)) && ci.carbsG !== null && ci.carbsG !== '') {
      pcf.push(`C${Math.round(Number(ci.carbsG))}`);
    }
    if (Number.isFinite(Number(ci.fat)) && ci.fat !== null && ci.fat !== '') {
      pcf.push(`F${Math.round(Number(ci.fat))}`);
    }
    if (pcf.length > 0) bits.push(`(${pcf.join('/')})`);
    return bits.join(' ');
  }

  // --- MyFitnessPal Premium CSV Parser ---
  function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
    }
    out.push(cur.trim());
    return out;
  }

  function normalizeCsvDate(raw) {
    if (!raw) return null;
    const s = raw.trim();
    // YYYY-MM-DD or YYYY/M/D
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) {
      return `${m[1]}-${String(Number(m[2])).padStart(2, '0')}-${String(Number(m[3])).padStart(2, '0')}`;
    }
    // M/D/YYYY or MM/DD/YYYY (US MFP format)
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) {
      return `${m[3]}-${String(Number(m[1])).padStart(2, '0')}-${String(Number(m[2])).padStart(2, '0')}`;
    }
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      return getTodayKey(dt);
    }
    return null;
  }

  function parseCsvNum(raw) {
    if (raw === undefined || raw === null) return 0;
    const cleaned = String(raw).replace(/,/g, '').trim();
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : 0;
  }

  function handleMfpCsvImport(file, inputEl) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '');
        const rawLines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (rawLines.length < 2) throw new Error('Empty CSV');

        const headers = parseCsvLine(rawLines[0]).map((h) => h.toLowerCase());
        const dateIdx = headers.findIndex((h) => h === 'date' || h.startsWith('date'));
        if (dateIdx === -1) throw new Error('No Date column');

        const calIdx = headers.findIndex((h) => h === 'calories' || h.startsWith('calories'));
        const proteinIdx = headers.findIndex((h) => h.startsWith('protein'));
        const carbsIdx = headers.findIndex((h) => h.startsWith('carbohydrate') || h.startsWith('carbs'));
        // Exact match for total fat (avoid saturated/polyunsaturated/monounsaturated/trans fat)
        const fatIdx = headers.findIndex((h) => h === 'fat (g)' || h === 'fat');
        const weightIdx = headers.findIndex((h) => h === 'weight' || h.startsWith('weight'));

        const isNutritionCsv = calIdx !== -1 || proteinIdx !== -1 || carbsIdx !== -1 || fatIdx !== -1;
        const isWeightCsv = !isNutritionCsv && weightIdx !== -1;

        if (!isNutritionCsv && !isWeightCsv) {
          throw new Error('Unrecognized MFP CSV format');
        }

        if (isNutritionCsv) {
          // MFP Nutrition-Summary CSV has one row per meal; sum all meals per date
          const dailyTotals = new Map();
          for (let i = 1; i < rawLines.length; i++) {
            const cols = parseCsvLine(rawLines[i]);
            const dk = normalizeCsvDate(cols[dateIdx]);
            if (!dk) continue;
            if (!dailyTotals.has(dk)) {
              dailyTotals.set(dk, { calories: 0, protein: 0, carbsG: 0, fat: 0 });
            }
            const t = dailyTotals.get(dk);
            if (calIdx !== -1) t.calories += parseCsvNum(cols[calIdx]);
            if (proteinIdx !== -1) t.protein += parseCsvNum(cols[proteinIdx]);
            if (carbsIdx !== -1) t.carbsG += parseCsvNum(cols[carbsIdx]);
            if (fatIdx !== -1) t.fat += parseCsvNum(cols[fatIdx]);
          }

          let importedDays = 0;
          for (const [dk, t] of dailyTotals.entries()) {
            const ci = getOrCreateCheckin(dk);
            ci.calories = Math.round(t.calories);
            ci.protein = Math.round(t.protein);
            ci.carbsG = Math.round(t.carbsG);
            ci.fat = Math.round(t.fat);
            importedDays++;
          }

          if (importedDays === 0) throw new Error('No valid rows');
          saveCheckins();
          backupModal.classList.add('hidden');
          refreshActiveView();
          showToast(`Imported MFP nutrition (${importedDays} ${importedDays === 1 ? 'day' : 'days'})`);
          return;
        }

        if (isWeightCsv) {
          let importedDays = 0;
          for (let i = 1; i < rawLines.length; i++) {
            const cols = parseCsvLine(rawLines[i]);
            const dk = normalizeCsvDate(cols[dateIdx]);
            const w = parseCsvNum(cols[weightIdx]);
            if (!dk || w <= 0) continue;
            const ci = getOrCreateCheckin(dk);
            ci.bodyweight = Math.round(w * 10) / 10;
            ci.bodyweightUnit = settings.unit;
            importedDays++;
          }
          if (importedDays === 0) throw new Error('No valid weight rows');
          saveCheckins();
          backupModal.classList.add('hidden');
          refreshActiveView();
          showToast(`Imported MFP weight (${importedDays} ${importedDays === 1 ? 'day' : 'days'})`);
        }
      } catch {
        showToast('Invalid MFP CSV — use Nutrition or Measurement CSV');
      } finally {
        if (inputEl) inputEl.value = '';
      }
    };
    reader.readAsText(file);
  }

  function getPreviousBodyweightEntry(beforeDateKey) {
    const keys = Object.keys(checkins)
      .filter((k) => k < beforeDateKey && Number.isFinite(Number(checkins[k]?.bodyweight)))
      .sort((a, b) => b.localeCompare(a));
    if (keys.length === 0) return null;
    const dk = keys[0];
    return {
      date: dk,
      weight: Number(checkins[dk].bodyweight),
      unit: checkins[dk].bodyweightUnit || settings.unit
    };
  }

  function getPreviousSessionComparison(workoutName, beforeDateKey) {
    const key = workoutName.toLowerCase();
    const prevSets = sets.filter(
      (s) => s.workout.toLowerCase() === key && s.date < beforeDateKey
    );
    if (prevSets.length === 0) return null;

    const latestDate = prevSets.reduce((max, s) => (s.date > max ? s.date : max), prevSets[0].date);
    const sessionSets = prevSets.filter((s) => s.date === latestDate);
    const topSets = sessionSets.filter((s) => s.setType === 'top');
    const best = (topSets.length > 0 ? topSets : sessionSets).reduce((b, cur) =>
      cur.weight > b.weight || (cur.weight === b.weight && cur.reps > b.reps) ? cur : b
    );

    return {
      date: latestDate,
      best,
      totalSets: sessionSets.length
    };
  }

  function buildSingleDayPrompt(dateKey) {
    const isZh = settings.promptLang === 'zh';
    const daySets = sets
      .filter((s) => s.date === dateKey)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const dayName = dayNames[dateKey] || '';
    const ci = checkins[dateKey] || {};
    const prevBw = getPreviousBodyweightEntry(dateKey);

    const isToday = dateKey === getTodayKey();
    const isRest = Boolean(ci.isRestDay);
    const lines = [];
    if (isZh) {
      if (isRest) {
        lines.push(
          isToday
            ? '今天是休息日，以下是今天的空腹體重、飲食與恢復狀態，幫我看一下：'
            : `${dateKey} 是休息日，以下是當天的空腹體重、飲食與恢復狀態，幫我看一下：`
        );
      } else {
        lines.push(
          isToday
            ? '以下是今天的訓練紀錄與體感，幫我分析一下：'
            : `以下是 ${dateKey} 的訓練紀錄與體感，幫我分析一下：`
        );
      }
      lines.push('');
      lines.push('【基本資訊】');
      lines.push(
        `- 日期：${dateKey}${isRest ? '（休息日）' : dayName ? `（課表：${dayName}）` : ''}`
      );
      lines.push(`- 訓練目標：${settings.goal}`);
    } else {
      if (isRest) {
        lines.push(
          isToday
            ? 'Today is a rest day. Below is my fasted weight, nutrition, and recovery check-in:'
            : `${dateKey} was a rest day. Below is my fasted weight, nutrition, and recovery check-in:`
        );
      } else {
        lines.push(
          isToday
            ? "Below is today's workout and check-in, please help me analyze it:"
            : `Below is my workout and check-in for ${dateKey}, please help me analyze it:`
        );
      }
      lines.push('');
      lines.push('[SESSION CONTEXT]');
      lines.push(
        `- Date: ${dateKey}${isRest ? ' (Rest Day)' : dayName ? ` (Routine: ${dayName})` : ''}`
      );
      lines.push(`- Training Goal: ${settings.goal}`);
    }

    // Body weight & check-in details
    if (Number.isFinite(Number(ci.bodyweight)) && ci.bodyweight !== null && ci.bodyweight !== '') {
      const bwVal = Number(ci.bodyweight);
      const bwUnit = ci.bodyweightUnit || settings.unit;
      let deltaText = '';
      if (prevBw && prevBw.unit === bwUnit) {
        const diff = Math.round((bwVal - prevBw.weight) * 10) / 10;
        const sign = diff > 0 ? '+' : '';
        deltaText = isZh
          ? `（對比上次 ${prevBw.date} 的 ${formatWeight(prevBw.weight)} ${bwUnit}：${sign}${diff} ${bwUnit}）`
          : ` (vs ${formatWeight(prevBw.weight)} ${bwUnit} on ${prevBw.date}: ${sign}${diff} ${bwUnit})`;
      }
      lines.push(
        isZh
          ? `- 早晨空腹體重（未進食未喝水）：${formatWeight(bwVal)} ${bwUnit}${deltaText}`
          : `- Morning Fasted Weight (before food/drink): ${formatWeight(bwVal)} ${bwUnit}${deltaText}`
      );
    }

    if (!isRest && ci.caffeine) {
      lines.push(isZh ? `- 練前咖啡 / 提神：${ci.caffeine}` : `- Pre-Workout Caffeine: ${ci.caffeine}`);
    }
    if (!isRest && ci.carbs) {
      lines.push(isZh ? `- 練前碳水攝取：${ci.carbs}` : `- Pre-Workout Carbs: ${ci.carbs}`);
    }
    if (ci.sleep) {
      lines.push(isZh ? `- 昨晚睡眠品質：${ci.sleep}` : `- Last Night's Sleep: ${ci.sleep}`);
    }
    if (ci.fatigue) {
      lines.push(isZh ? `- 精力 / 疲勞狀態：${ci.fatigue}` : `- Energy / Fatigue: ${ci.fatigue}`);
    }
    if (!isRest && ci.pump) {
      lines.push(isZh ? `- 目標肌群感受度 / 充血：${ci.pump}` : `- Muscle Feel / Pump: ${ci.pump}`);
    }
    if (!isRest && ci.effort) {
      lines.push(isZh ? `- 整體訓練強度：${ci.effort}` : `- Overall Effort: ${ci.effort}`);
    }
    if (Array.isArray(ci.joints) && ci.joints.length > 0) {
      lines.push(
        isZh
          ? `- 關節 / 身體不適：${ci.joints.join(', ')}`
          : `- Joints / Discomfort: ${ci.joints.join(', ')}`
      );
    }
    if (ci.note && ci.note.trim()) {
      lines.push(isZh ? `- 補充筆記：${ci.note.trim()}` : `- Extra Note: ${ci.note.trim()}`);
    }

    if (!(isRest && daySets.length === 0)) {
      lines.push('');
      lines.push(isZh ? '【當日訓練明細】' : '[WORKOUT LOG]');

      if (daySets.length === 0) {
        lines.push(isZh ? '（當日未記錄任何訓練組數 / 休息日）' : '(No workout sets logged — rest day)');
      } else {
        // Group chronologically in the order performed
        const exOrder = [];
        const exMap = new Map();
        for (const s of daySets) {
          const key = s.workout.toLowerCase();
          if (!exMap.has(key)) {
            exMap.set(key, { name: s.workout, sets: [] });
            exOrder.push(key);
          }
          exMap.get(key).sets.push(s);
        }

        const comparisons = [];
        exOrder.forEach((key, idx) => {
          const grp = exMap.get(key);
          lines.push(`${idx + 1}. ${grp.name} (${grp.sets.length} sets)`);
          grp.sets.forEach((s, sIdx) => {
            const typeLabel = (SET_TYPE_META[s.setType] || SET_TYPE_META.normal).label;
            const restPart = s.restTime ? ` | Rest: ${s.restTime}` : '';
            const remarkPart = s.remark ? ` | Note: ${s.remark}` : '';
            lines.push(
              `   - Set ${sIdx + 1} [${typeLabel}]: ${formatWeight(s.weight)} ${s.unit || 'kg'} × ${s.reps} reps${restPart}${remarkPart}`
            );
          });

          // Build comparison vs last session
          const prev = getPreviousSessionComparison(grp.name, dateKey);
          if (prev) {
            const todayTop = grp.sets.filter((s) => s.setType === 'top');
            const todayBest = (todayTop.length > 0 ? todayTop : grp.sets).reduce((b, cur) =>
              cur.weight > b.weight || (cur.weight === b.weight && cur.reps > b.reps) ? cur : b
            );
            const diffW = Math.round((todayBest.weight - prev.best.weight) * 100) / 100;
            const diffR = todayBest.reps - prev.best.reps;
            const deltaStr =
              todayBest.unit === prev.best.unit
                ? diffW !== 0
                  ? `${diffW > 0 ? '+' : ''}${formatWeight(diffW)} ${todayBest.unit}`
                  : diffR !== 0
                    ? `${diffR > 0 ? '+' : ''}${diffR} reps`
                    : 'Same weight & reps'
                : '';
            comparisons.push(
              `- ${grp.name}: Today ${formatWeight(todayBest.weight)}${todayBest.unit || 'kg'} × ${todayBest.reps} vs Last (${prev.date}) ${formatWeight(prev.best.weight)}${prev.best.unit || 'kg'} × ${prev.best.reps}${deltaStr ? ` (${deltaStr})` : ''}`
            );
          }
        });

        if (comparisons.length > 0) {
          lines.push('');
          lines.push(isZh ? '【與上一次同動作最佳組對比】' : '[COMPARISON VS PREVIOUS SESSION]');
          comparisons.forEach((c) => lines.push(c));
        }
      }
    }

    lines.push('');
    if (isZh) {
      if (isRest) {
        lines.push('幫我看一下今天的恢復與飲食狀況，以及下次訓練需要注意的地方。');
      } else {
        lines.push(
          `幫我看一下這次的進步與恢復狀況，以及下次練${dayName ? `「${dayName}」` : '這套課表'}的重量／次數建議。`
        );
      }
    } else {
      if (isRest) {
        lines.push('Please check my recovery and nutrition today, and let me know anything to keep in mind for my next session.');
      } else {
        lines.push(
          `Please review my progress & recovery today, and suggest weight/rep adjustments for my next ${dayName ? `"${dayName}" ` : ''}session.`
        );
      }
    }

    return lines.join('\n');
  }

  function buildWeeklyPrompt(weekStartKey = reviewWeekStartKey) {
    const isZh = settings.promptLang === 'zh';
    const dates = getWeekDates(weekStartKey);
    const startDate = dates[0];
    const endDate = dates[6];

    const weekSets = sets.filter((s) => s.date >= startDate && s.date <= endDate);
    const activeDays = dates.filter((dk) => weekSets.some((s) => s.date === dk));
    const wci = weeklyCheckins[weekStartKey] || {};

    // Collect morning weights across Mon - Sun
    const bwEntries = dates
      .map((dk) => {
        const ci = checkins[dk];
        if (!ci || ci.bodyweight === null || ci.bodyweight === '' || !Number.isFinite(Number(ci.bodyweight))) {
          return null;
        }
        return { date: dk, weight: Number(ci.bodyweight), unit: ci.bodyweightUnit || settings.unit };
      })
      .filter(Boolean);

    const lines = [];
    if (isZh) {
      lines.push(`以下是我這週（${startDate} 週一 ～ ${endDate} 週日）的訓練、空腹體重與 MyFitnessPal 飲食紀錄，幫我做一下週日總結分析：`);
      lines.push('');
      lines.push('【本週總覽（Mon – Sun）】');
      lines.push(`- 區間：${startDate} ～ ${endDate}`);
      lines.push(`- 訓練目標：${settings.goal}`);
      lines.push(`- 訓練天數：${activeDays.length} 天｜總組數：${weekSets.length} 組`);
    } else {
      lines.push(`Below is my Sunday weekly summary (${startDate} Mon – ${endDate} Sun) with workouts, fasted weight, and MyFitnessPal nutrition — please help me review it:`);
      lines.push('');
      lines.push('[WEEKLY OVERVIEW (MON – SUN)]');
      lines.push(`- Range: ${startDate} to ${endDate}`);
      lines.push(`- Training Goal: ${settings.goal}`);
      lines.push(`- Training Days: ${activeDays.length} | Total Sets: ${weekSets.length}`);
    }

    if (bwEntries.length > 0) {
      const unit = bwEntries[bwEntries.length - 1].unit;
      const sameUnit = bwEntries.filter((e) => e.unit === unit);
      const avg =
        Math.round((sameUnit.reduce((sum, e) => sum + e.weight, 0) / sameUnit.length) * 10) / 10;
      const first = sameUnit[0];
      const last = sameUnit[sameUnit.length - 1];
      const diff = Math.round((last.weight - first.weight) * 10) / 10;
      const sign = diff > 0 ? '+' : '';
      lines.push(
        isZh
          ? `- 空腹晨間體重趨勢：${formatWeight(first.weight)} → ${formatWeight(last.weight)} ${unit}（${sign}${diff} ${unit}，7 日平均 ${formatWeight(avg)} ${unit}，共量 ${sameUnit.length} 次）`
          : `- Morning Fasted Weight Trend: ${formatWeight(first.weight)} -> ${formatWeight(last.weight)} ${unit} (${sign}${diff} ${unit}, avg ${formatWeight(avg)} ${unit} over ${sameUnit.length} weigh-ins)`
      );
    }

    // Collect 7-day nutrition averages if any days have macro data
    const macroDays = dates
      .map((dk) => checkins[dk])
      .filter((ci) => hasMacroData(ci));

    if (macroDays.length > 0) {
      const avgField = (field) => {
        const vals = macroDays
          .map((ci) => ci[field])
          .filter((v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)))
          .map(Number);
        if (vals.length === 0) return null;
        return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      };
      const avgCal = avgField('calories');
      const avgP = avgField('protein');
      const avgC = avgField('carbsG');
      const avgF = avgField('fat');
      const parts = [];
      if (avgCal !== null) parts.push(`${avgCal} kcal`);
      if (avgP !== null) parts.push(isZh ? `蛋白質 ${avgP}g` : `P ${avgP}g`);
      if (avgC !== null) parts.push(isZh ? `碳水 ${avgC}g` : `C ${avgC}g`);
      if (avgF !== null) parts.push(isZh ? `脂肪 ${avgF}g` : `F ${avgF}g`);
      if (parts.length > 0) {
        lines.push(
          isZh
            ? `- 7 日平均飲食（共 ${macroDays.length} 天）：${parts.join(' | ')}`
            : `- 7-Day Avg Nutrition (${macroDays.length} days): ${parts.join(' | ')}`
        );
      }
    }

    if (wci.recovery) {
      lines.push(isZh ? `- 週日恢復／疲勞感受：${wci.recovery}` : `- Weekly Recovery / Fatigue: ${wci.recovery}`);
    }
    if (wci.adherence) {
      lines.push(isZh ? `- 本週飲食達標度：${wci.adherence}` : `- Diet Adherence: ${wci.adherence}`);
    }
    if (wci.note && wci.note.trim()) {
      lines.push(isZh ? `- 週日心得備註：${wci.note.trim()}` : `- Sunday Reflection: ${wci.note.trim()}`);
    }

    lines.push('');
    lines.push(isZh ? '【逐日紀錄】' : '[DAY-BY-DAY LOG]');

    let anyDayContent = false;
    for (const dk of dates) {
      const dSets = weekSets
        .filter((s) => s.date === dk)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      const ci = checkins[dk];
      const dName = dayNames[dk] || '';

      if (dSets.length === 0 && !ci) continue;
      anyDayContent = true;

      const headerLabel = `${dk}${dName ? ` [${dName}]` : dSets.length === 0 ? ' [Rest]' : ''}`;
      lines.push(`• ${headerLabel}`);

      if (ci) {
        const metaParts = [];
        const isRestDayRow = Boolean(ci.isRestDay) && dSets.length === 0;
        if (ci.bodyweight !== null && ci.bodyweight !== '' && Number.isFinite(Number(ci.bodyweight))) {
          metaParts.push(`BW ${formatWeight(ci.bodyweight)}${ci.bodyweightUnit || settings.unit}`);
        }
        const compactMacro = formatCompactMacro(ci);
        if (compactMacro) metaParts.push(compactMacro);
        if (!isRestDayRow && ci.caffeine) metaParts.push(`Caffeine: ${ci.caffeine}`);
        if (!isRestDayRow && ci.carbs) metaParts.push(`Carbs: ${ci.carbs}`);
        if (ci.sleep) metaParts.push(`Sleep: ${ci.sleep}`);
        if (ci.fatigue) metaParts.push(`Energy: ${ci.fatigue}`);
        if (!isRestDayRow && ci.pump) metaParts.push(`Pump: ${ci.pump}`);
        if (!isRestDayRow && ci.effort) metaParts.push(`Effort: ${ci.effort}`);
        if (Array.isArray(ci.joints) && ci.joints.length > 0 && !(ci.joints.length === 1 && ci.joints[0] === 'None')) {
          metaParts.push(`Joints: ${ci.joints.join('/')}`);
        }
        if (ci.note && ci.note.trim()) metaParts.push(`Note: ${ci.note.trim()}`);
        if (metaParts.length > 0) {
          lines.push(`  Check-in: ${metaParts.join(' | ')}`);
        }
      }

      if (dSets.length > 0) {
        const exOrder = [];
        const exMap = new Map();
        for (const s of dSets) {
          const k = s.workout.toLowerCase();
          if (!exMap.has(k)) {
            exMap.set(k, { name: s.workout, sets: [] });
            exOrder.push(k);
          }
          exMap.get(k).sets.push(s);
        }
        for (const k of exOrder) {
          const grp = exMap.get(k);
          const setSummary = grp.sets
            .map((s) => {
              const tag = s.setType === 'top' ? 'T' : s.setType === 'backoff' ? 'B' : '';
              return `${formatWeight(s.weight)}${s.unit || 'kg'}×${s.reps}${tag ? `(${tag})` : ''}`;
            })
            .join(', ');
          lines.push(`  - ${grp.name}: ${setSummary}`);
        }
      }
    }

    if (!anyDayContent) {
      lines.push(isZh ? '（最近 7 天尚無訓練或回饋紀錄）' : '(No logs or check-ins in the last 7 days)');
    }

    lines.push('');
    if (isZh) {
      lines.push('幫我看一下這週的訓練量、體重與疲勞恢復狀況，以及下週該怎麼調整。');
    } else {
      lines.push('Please review my weekly volume, weight trend, and recovery, and let me know what to adjust next week.');
    }

    return lines.join('\n');
  }

  function renderReviewView() {
    // Scope toggle UI
    reviewScopeControl.querySelectorAll('.seg-btn').forEach((btn) => {
      const isAct = btn.dataset.scope === reviewScope;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-checked', String(isAct));
    });

    // Goal pills UI
    reviewGoalPills.querySelectorAll('.opt-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.goal === settings.goal);
    });

    // Prompt language button
    promptLangBtn.textContent = settings.promptLang === 'zh' ? '繁中' : 'EN';

    const isWeek = reviewScope === 'week';
    reviewDateNav.classList.toggle('hidden', isWeek);
    reviewCheckinCard.classList.toggle('hidden', isWeek);
    if (reviewWeekNav) reviewWeekNav.classList.toggle('hidden', !isWeek);
    if (reviewWeeklyCard) reviewWeeklyCard.classList.toggle('hidden', !isWeek);

    if (!isWeek) {
      const todayKey = getTodayKey();
      reviewDateLabel.textContent = formatDisplayDate(reviewDateKey);
      const daySets = sets.filter((s) => s.date === reviewDateKey);
      const dName = dayNames[reviewDateKey];
      const subParts = [];
      if (dName) subParts.push(dName);
      subParts.push(
        daySets.length > 0
          ? `${daySets.length} ${daySets.length === 1 ? 'set' : 'sets'}`
          : 'No sets logged'
      );
      reviewDateSub.textContent = subParts.join(' · ');
      reviewNextDayBtn.disabled = reviewDateKey >= todayKey;

      // Populate check-in card for reviewDateKey
      const ci = checkins[reviewDateKey] || {};
      const isRest = Boolean(ci.isRestDay);
      if (checkinDayTypeControl) {
        checkinDayTypeControl.querySelectorAll('.seg-btn').forEach((btn) => {
          const isAct = (btn.dataset.dayType === 'rest') === isRest;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-checked', String(isAct));
        });
      }
      if (checkinTrainingFields) {
        checkinTrainingFields.classList.toggle('hidden', isRest);
      }
      if (isRest && daySets.length === 0) {
        reviewDateSub.textContent = 'Rest Day';
      }

      if (reviewBwDisplay) {
        const hasBw =
          ci.bodyweight !== null &&
          ci.bodyweight !== undefined &&
          ci.bodyweight !== '' &&
          Number.isFinite(Number(ci.bodyweight)) &&
          Number(ci.bodyweight) > 0;
        const prevBw = getPreviousBodyweightEntry(reviewDateKey);
        if (hasBw) {
          const u = ci.bodyweightUnit || settings.unit;
          let diffStr = '';
          if (prevBw && prevBw.unit === u) {
            const d = Math.round((Number(ci.bodyweight) - prevBw.weight) * 10) / 10;
            if (d !== 0) diffStr = ` (${d > 0 ? '+' : ''}${formatWeight(d)} ${u})`;
          }
          reviewBwDisplay.textContent = `${formatWeight(ci.bodyweight)} ${u}${diffStr}`;
        } else {
          reviewBwDisplay.textContent = prevBw
            ? `Not logged · Last: ${formatWeight(prevBw.weight)} ${prevBw.unit}`
            : 'Not logged yet';
        }
      }

      reviewCheckinCard.querySelectorAll('[data-checkin-field]').forEach((group) => {
        const field = group.dataset.checkinField;
        const val = ci[field] || '';
        group.querySelectorAll('.opt-pill').forEach((btn) => {
          btn.classList.toggle('selected', btn.dataset.val === val);
        });
      });

      const selectedJoints = Array.isArray(ci.joints) ? ci.joints : [];
      checkinJointsPills.querySelectorAll('.opt-pill').forEach((btn) => {
        const j = btn.dataset.joint;
        const isSel = selectedJoints.includes(j);
        btn.classList.toggle('selected', isSel && j === 'None');
        btn.classList.toggle('selected-warn', isSel && j !== 'None');
      });

      checkinNoteInput.value = ci.note || '';
      geminiSummaryMeta.textContent = isRest
        ? 'Rest day mode · includes fasted weight, nutrition & recovery'
        : 'Includes today’s sets, comparison vs last session & check-in';
    } else {
      renderSundayWeeklyCard();
      geminiSummaryMeta.textContent = 'Includes Mon–Sun workouts, MyFitnessPal 7-day macros, fasted weight & Sunday review';
    }

    geminiPromptPreview.textContent = isWeek
      ? buildWeeklyPrompt(reviewWeekStartKey)
      : buildSingleDayPrompt(reviewDateKey);
  }

  function renderSundayWeeklyCard() {
    const currentWeekMonday = getMondayOfDateKey(getTodayKey());
    const lastWeekMonday = shiftDateKey(currentWeekMonday, -7);
    const dates = getWeekDates(reviewWeekStartKey);
    const startDate = dates[0];
    const endDate = dates[6];

    if (reviewWeekStartKey === currentWeekMonday) {
      reviewWeekLabel.textContent = 'This Week (Sun Review)';
    } else if (reviewWeekStartKey === lastWeekMonday) {
      reviewWeekLabel.textContent = 'Last Week';
    } else {
      reviewWeekLabel.textContent = `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
    }
    reviewWeekSub.textContent = `Mon ${formatShortDate(startDate)} – Sun ${formatShortDate(endDate)}`;
    reviewNextWeekBtn.disabled = reviewWeekStartKey >= currentWeekMonday;

    // 4-Stat Weekly Overview
    const weekSets = sets.filter((s) => s.date >= startDate && s.date <= endDate);
    const trainedCount = dates.filter((dk) => weekSets.some((s) => s.date === dk)).length;

    const macroDays = dates.map((dk) => checkins[dk]).filter((ci) => hasMacroData(ci));
    const avgOf = (arr) =>
      arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;

    const calVals = macroDays
      .map((ci) => ci.calories)
      .filter((v) => v !== null && v !== '' && Number.isFinite(Number(v)))
      .map(Number);
    const proVals = macroDays
      .map((ci) => ci.protein)
      .filter((v) => v !== null && v !== '' && Number.isFinite(Number(v)))
      .map(Number);
    const bwVals = dates
      .map((dk) => checkins[dk]?.bodyweight)
      .filter((v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)))
      .map(Number);

    const avgCal = avgOf(calVals);
    const avgPro = avgOf(proVals);
    const avgBw =
      bwVals.length > 0
        ? Math.round((bwVals.reduce((a, b) => a + b, 0) / bwVals.length) * 10) / 10
        : null;

    weeklyStatsGrid.innerHTML = `
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${trainedCount}/7</div>
        <div class="weekly-stat-lbl">Sessions</div>
      </div>
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${avgCal !== null ? avgCal : '—'}</div>
        <div class="weekly-stat-lbl">Avg kcal</div>
      </div>
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${avgPro !== null ? `${avgPro}g` : '—'}</div>
        <div class="weekly-stat-lbl">Avg Pro</div>
      </div>
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${avgBw !== null ? formatWeight(avgBw) : '—'}</div>
        <div class="weekly-stat-lbl">Avg ${escapeHtml(settings.unit)}</div>
      </div>
    `;

    // Mon - Sun compact daily breakdown
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    weeklyDaysList.innerHTML = dates
      .map((dk, idx) => {
        const dSets = weekSets.filter((s) => s.date === dk);
        const rName = (dayNames[dk] || '').trim();
        const ci = checkins[dk];
        const color = getColorForWorkoutDayName(rName);

        let routineHtml = '<span class="weekly-day-routine rest">Rest</span>';
        if (dSets.length > 0) {
          const label = rName || `${dSets.length} ${dSets.length === 1 ? 'set' : 'sets'}`;
          routineHtml = `<span class="weekly-day-routine"><span class="filter-pill-dot" style="background:${color.hex}"></span>${escapeHtml(label)}</span>`;
        }

        const rightParts = [];
        const macroStr = formatCompactMacro(ci);
        if (macroStr) rightParts.push(macroStr);
        if (ci && ci.bodyweight !== null && ci.bodyweight !== '' && Number.isFinite(Number(ci.bodyweight))) {
          rightParts.push(`${formatWeight(ci.bodyweight)}${ci.bodyweightUnit || settings.unit}`);
        }
        const rightText = rightParts.length > 0 ? rightParts.join(' · ') : '—';

        return `
          <div class="weekly-day-row ${idx === 6 ? 'is-sunday' : ''}" data-open-review-date="${dk}">
            <div class="weekly-day-left">
              <span class="weekly-day-tag">${dayLabels[idx]} ${formatShortDate(dk)}</span>
              ${routineHtml}
            </div>
            <span class="weekly-day-right">${escapeHtml(rightText)}</span>
          </div>
        `;
      })
      .join('');

    // Sunday Weekly Check-in fields
    const wci = weeklyCheckins[reviewWeekStartKey] || {};
    reviewWeeklyCard.querySelectorAll('[data-weekly-field]').forEach((group) => {
      const field = group.dataset.weeklyField;
      const val = wci[field] || '';
      group.querySelectorAll('.opt-pill').forEach((btn) => {
        const isSel = btn.dataset.val === val;
        btn.classList.toggle('selected', isSel && val !== 'Need Deload' && val !== 'Off Track');
        btn.classList.toggle('selected-warn', isSel && (val === 'Need Deload' || val === 'Off Track'));
      });
    });
    weeklySundayNoteInput.value = wci.note || '';
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function parseWeightText(rawText) {
    if (!rawText) return null;
    const text = String(rawText).trim();
    const numMatch = text.match(/(\d+(?:[.,]\d+)?)/);
    if (!numMatch) return null;
    const value = parseFloat(numMatch[1].replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0 || value > 500) return null;
    const lower = text.toLowerCase();
    let detectedUnit = null;
    if (/\blb\b|\blbs\b|磅/.test(lower)) detectedUnit = 'lb';
    else if (/\bkg\b|公斤/.test(lower)) detectedUnit = 'kg';
    return {
      value: Math.round(value * 10) / 10,
      unit: detectedUnit
    };
  }

  function applyUrlSyncParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawBw = params.get('bw');
      const targetTab = params.get('tab');
      const targetPmode = params.get('pmode');
      const justUpdated = params.get('updated');
      let syncedMessage = '';

      if (justUpdated) {
        syncedMessage = `Updated to ${APP_VERSION}!`;
      }

      if (rawBw !== null) {
        const parsed = parseWeightText(rawBw);
        if (parsed) {
          const todayKey = getTodayKey();
          const unitParam = (params.get('unit') || '').toLowerCase();
          const finalUnit =
            unitParam === 'lb' || unitParam === 'kg'
              ? unitParam
              : parsed.unit || settings.unit;
          const ci = getOrCreateCheckin(todayKey);
          ci.bodyweight = parsed.value;
          ci.bodyweightUnit = finalUnit;
          saveCheckins();
          reviewDateKey = todayKey;
          syncedMessage = `Synced weight: ${formatWeight(parsed.value)} ${finalUnit}`;
        }
      }

      if (targetPmode && ['lifts', 'bodyweight', 'calendar'].includes(targetPmode)) {
        progressMode = targetPmode;
      }

      if (rawBw !== null || justUpdated || params.has('t') || targetTab || targetPmode) {
        // Clean URL query params so reload won't re-apply stale values
        window.history.replaceState({}, '', window.location.pathname);
      }

      if (targetTab && ['log', 'templates', 'review', 'history', 'progress'].includes(targetTab)) {
        switchTab(targetTab);
      }
      if (syncedMessage) {
        showToast(syncedMessage);
      }
    } catch {
      // Ignore malformed URL params
    }
  }

  async function handleCopyForGemini(openAfter = false) {
    const promptText =
      reviewScope === 'week'
        ? buildWeeklyPrompt(reviewWeekStartKey)
        : buildSingleDayPrompt(reviewDateKey);
    const copied = await copyTextToClipboard(promptText);
    if (copied) {
      showToast(openAfter ? 'Copied! Opening Gemini...' : 'Copied! Paste into Gemini');
    } else {
      showToast('Copy failed — select text above');
    }
    if (openAfter) {
      window.open('https://gemini.google.com/app', '_blank', 'noopener');
    }
  }
  // --- TAB 4: HISTORY VIEW ---
  function renderHistoryRoutineFilters() {
    // Gather unique logged dates and count sessions per routine/day name
    const allDates = Array.from(new Set(sets.map((s) => s.date)));
    const routineMap = new Map(); // lowerName -> { label, count }
    let unnamedCount = 0;

    for (const dk of allDates) {
      const name = (dayNames[dk] || '').trim();
      if (!name) {
        unnamedCount++;
        continue;
      }
      const key = name.toLowerCase();
      if (!routineMap.has(key)) {
        routineMap.set(key, { key, label: name, count: 0 });
      }
      routineMap.get(key).count++;
    }

    const routines = Array.from(routineMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' })
    );

    // Reset filter to 'all' if previously selected routine no longer exists
    const validFilters = new Set(['all', ...routines.map((r) => r.key)]);
    if (unnamedCount > 0) validFilters.add('__unnamed__');
    if (!validFilters.has(historyFilterType)) {
      historyFilterType = 'all';
    }

    const pills = [];
    pills.push(`
      <button type="button" class="filter-pill ${historyFilterType === 'all' ? 'active' : ''}" data-filter="all">
        All <span class="filter-pill-count">${allDates.length}</span>
      </button>
    `);

    for (const r of routines) {
      const color = getColorForWorkoutDayName(r.label);
      const isAct = historyFilterType === r.key;
      pills.push(`
        <button type="button" class="filter-pill ${isAct ? 'active' : ''}" data-filter="${escapeHtml(r.key)}">
          <span class="filter-pill-dot" style="background:${color.hex}"></span>
          ${escapeHtml(r.label)}
          <span class="filter-pill-count">${r.count}</span>
        </button>
      `);
    }

    if (unnamedCount > 0 && routines.length > 0) {
      pills.push(`
        <button type="button" class="filter-pill ${historyFilterType === '__unnamed__' ? 'active' : ''}" data-filter="__unnamed__">
          Unnamed <span class="filter-pill-count">${unnamedCount}</span>
        </button>
      `);
    }

    historyTypeFilters.innerHTML = pills.join('');
  }

  function renderHistoryView() {
    renderHistoryRoutineFilters();

    const q = historySearchQuery.trim().toLowerCase();
    const filtered = sets.filter((s) => {
      const dayRoutine = (dayNames[s.date] || '').trim();
      const dayRoutineKey = dayRoutine.toLowerCase();

      if (historyFilterType === '__unnamed__') {
        if (dayRoutineKey !== '') return false;
      } else if (historyFilterType !== 'all') {
        if (dayRoutineKey !== historyFilterType) return false;
      }

      if (q) {
        const matchRoutine = dayRoutineKey.includes(q);
        const matchWorkout = s.workout.toLowerCase().includes(q);
        const matchRemark = (s.remark || '').toLowerCase().includes(q);
        if (!matchRoutine && !matchWorkout && !matchRemark) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      historyList.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">No matching workouts</div>
          <div class="empty-desc">${sets.length === 0 ? 'Your logged workouts will appear here.' : 'Try clearing your search or switching routine filter.'}</div>
        </div>
      `;
      return;
    }

    // Group by date descending
    const dayMap = new Map();
    for (const s of filtered) {
      if (!dayMap.has(s.date)) dayMap.set(s.date, []);
      dayMap.get(s.date).push(s);
    }

    const sortedDays = Array.from(dayMap.keys()).sort((a, b) => b.localeCompare(a));

    historyList.innerHTML = sortedDays
      .map((dateKey) => {
        const daySets = dayMap.get(dateKey);
        const groups = groupSetsByWorkout(daySets);
        const cardsHtml = groups
          .map((g) => {
            const rows = g.sets.map((s, idx) => renderSetRowHtml(s, idx + 1)).join('');
            return `
              <article class="workout-card">
                <div class="workout-card-header">
                  <h3 class="workout-name-title">${escapeHtml(g.name)}</h3>
                  <span class="section-meta">${g.sets.length} ${g.sets.length === 1 ? 'set' : 'sets'}</span>
                </div>
                <div class="set-list">${rows}</div>
              </article>
            `;
          })
          .join('');

        const dayName = dayNames[dateKey];
        const dayColorStyle = dayName ? getColorStyleVars(getColorForWorkoutDayName(dayName).id) : '';
        const dayNameBadge = dayName
          ? `<span class="day-name-pill" style="${dayColorStyle}">${escapeHtml(dayName)}</span>`
          : '';

        // Optional daily check-in strip if user logged morning weight / feel on this day
        const ci = checkins[dateKey];
        let checkinStripHtml = '';
        if (ci) {
          const parts = [];
          if (ci.bodyweight !== null && ci.bodyweight !== '' && Number.isFinite(Number(ci.bodyweight))) {
            parts.push(`BW ${formatWeight(ci.bodyweight)}${ci.bodyweightUnit || settings.unit}`);
          }
          const compactMacro = formatCompactMacro(ci);
          if (compactMacro) parts.push(compactMacro);
          if (ci.caffeine && ci.caffeine !== 'None') parts.push(ci.caffeine);
          if (ci.fatigue) parts.push(ci.fatigue);
          if (ci.sleep) parts.push(`Sleep: ${ci.sleep}`);
          if (parts.length > 0) {
            checkinStripHtml = `
              <div class="day-checkin-strip">
                <span class="day-checkin-text">${escapeHtml(parts.join(' · '))}</span>
                <button type="button" class="text-btn" data-open-review-date="${escapeHtml(dateKey)}">Review →</button>
              </div>
            `;
          }
        }

        return `
          <div class="day-group">
            <div class="day-section-header">
              <div class="day-header-left">
                <span class="day-label">${escapeHtml(formatDisplayDate(dateKey))}</span>
                ${dayNameBadge}
                <span class="section-meta">${daySets.length} ${daySets.length === 1 ? 'set' : 'sets'}</span>
              </div>
              <div class="day-header-actions">
                <button type="button" class="mini-action-btn" data-save-date="${escapeHtml(dateKey)}">${dayName ? 'Rename' : 'Name'}</button>
                <button type="button" class="mini-action-btn primary" data-follow-date="${escapeHtml(dateKey)}">Follow</button>
              </div>
            </div>
            ${checkinStripHtml}
            <div class="workout-groups">${cardsHtml}</div>
          </div>
        `;
      })
      .join('');
  }

  // --- TAB 5: PROGRESS VIEW ---
  function renderProgressView() {
    if (progressModeControl) {
      progressModeControl.querySelectorAll('.seg-btn').forEach((btn) => {
        const isAct = btn.dataset.pmode === progressMode;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-checked', String(isAct));
      });
    }

    const isLifts = progressMode === 'lifts';
    const isBw = progressMode === 'bodyweight';
    const isCalendar = progressMode === 'calendar';

    if (progressLiftsPanel) progressLiftsPanel.classList.toggle('hidden', !isLifts);
    if (progressBwPanel) progressBwPanel.classList.toggle('hidden', !isBw);
    if (progressCalendarPanel) progressCalendarPanel.classList.toggle('hidden', !isCalendar);

    if (isBw) {
      renderBodyweightProgressView();
      return;
    }

    if (isCalendar) {
      renderTrainingCalendar();
      return;
    }

    const workouts = getUniqueWorkouts();
    if (workouts.length === 0) {
      progressWorkoutSelect.innerHTML = '<option value="">No workouts yet</option>';
      progressWorkoutSelect.disabled = true;
      progressContent.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">No progress data yet</div>
          <div class="empty-desc">Log sets to see your weight progression, best lifts, and estimated 1RM.</div>
        </div>
      `;
      return;
    }

    // Rebuild static progress containers if replaced by empty state earlier
    if (!document.getElementById('progress-stats')) {
      progressContent.innerHTML = `
        <div class="stats-grid" id="progress-stats"></div>
        <div class="card chart-card">
          <div class="chart-header">
            <h3 class="chart-title">Weight Progression</h3>
            <span class="chart-legend">
              <span class="legend-item"><i class="seg-dot dot-top"></i>Top</span>
              <span class="legend-item"><i class="seg-dot dot-normal"></i>Best</span>
            </span>
          </div>
          <div id="progress-chart" class="chart-container"></div>
        </div>
        <div class="section-header">
          <h2 class="section-title">All Logged Sets</h2>
          <span class="section-meta" id="progress-count-meta"></span>
        </div>
        <div id="progress-entries" class="workout-groups"></div>
      `;
    }

    const statsEl = document.getElementById('progress-stats');
    const chartEl = document.getElementById('progress-chart');
    const entriesEl = document.getElementById('progress-entries');
    const countMetaEl = document.getElementById('progress-count-meta');

    progressWorkoutSelect.disabled = false;
    const prevValue = progressWorkoutSelect.value;
    progressWorkoutSelect.innerHTML = workouts
      .map((w) => `<option value="${escapeHtml(w)}">${escapeHtml(w)}</option>`)
      .join('');

    const selected = workouts.includes(prevValue) ? prevValue : workouts[0];
    progressWorkoutSelect.value = selected;

    const matching = sets
      .filter((s) => s.workout.toLowerCase() === selected.toLowerCase())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const primaryUnit = matching[0]?.unit || settings.unit;
    const maxWeightSet = matching.reduce((best, cur) =>
      cur.weight > best.weight ? cur : best
    );
    const topSets = matching.filter((s) => s.setType === 'top');
    const bestTopWeight = topSets.length
      ? Math.max(...topSets.map((s) => s.weight))
      : null;

    // Epley estimated 1RM
    const bestE1RM = matching.reduce((best, s) => {
      const e1rm = s.reps === 1 ? s.weight : s.weight * (1 + s.reps / 30);
      return Math.max(best, e1rm);
    }, 0);

    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${formatWeight(maxWeightSet.weight)}<small> ${escapeHtml(primaryUnit)}</small></div>
        <div class="stat-label">Best Weight</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${bestTopWeight !== null ? `${formatWeight(bestTopWeight)}<small> ${escapeHtml(primaryUnit)}</small>` : '—'}</div>
        <div class="stat-label">Top Set PR</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${formatWeight(Math.round(bestE1RM * 10) / 10)}<small> ${escapeHtml(primaryUnit)}</small></div>
        <div class="stat-label">Est. 1RM</div>
      </div>
    `;

    renderProgressChart(chartEl, matching, primaryUnit);

    countMetaEl.textContent = `${matching.length} ${matching.length === 1 ? 'set' : 'sets'}`;

    // Group matching sets by date
    const byDay = new Map();
    for (const s of matching) {
      if (!byDay.has(s.date)) byDay.set(s.date, []);
      byDay.get(s.date).push(s);
    }
    const dayKeys = Array.from(byDay.keys()).sort((a, b) => b.localeCompare(a));

    entriesEl.innerHTML = dayKeys
      .map((dk) => {
        const daySets = byDay.get(dk).sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );
        return `
          <article class="workout-card">
            <div class="workout-card-header">
              <h3 class="workout-name-title">${escapeHtml(formatDisplayDate(dk))}</h3>
              <span class="section-meta">${daySets.length} ${daySets.length === 1 ? 'set' : 'sets'}</span>
            </div>
            <div class="set-list">
              ${daySets.map((s, idx) => renderSetRowHtml(s, idx + 1)).join('')}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderProgressChart(container, matchingSets, unit) {
    // Aggregate daily peak weight (preferring top set if logged that day)
    const dayMap = new Map();
    for (const s of matchingSets) {
      const existing = dayMap.get(s.date);
      if (!existing) {
        dayMap.set(s.date, { date: s.date, weight: s.weight, isTop: s.setType === 'top' });
      } else {
        if (s.weight > existing.weight || (s.weight === existing.weight && s.setType === 'top')) {
          dayMap.set(s.date, {
            date: s.date,
            weight: s.weight,
            isTop: existing.isTop || s.setType === 'top'
          });
        } else if (s.setType === 'top') {
          existing.isTop = true;
        }
      }
    }

    const points = Array.from(dayMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    if (points.length === 0) {
      container.innerHTML = '<span class="empty-desc">No chart data</span>';
      return;
    }

    const width = 340;
    const height = 165;
    const padL = 42;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const weights = points.map((p) => p.weight);
    let minW = Math.min(...weights);
    let maxW = Math.max(...weights);
    if (minW === maxW) {
      minW = Math.max(0, minW - 5);
      maxW = maxW + 5;
    } else {
      const span = maxW - minW;
      minW = Math.max(0, minW - span * 0.15);
      maxW = maxW + span * 0.15;
    }

    const getX = (i) =>
      points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
    const getY = (w) => padT + plotH - ((w - minW) / (maxW - minW)) * plotH;

    const coords = points.map((p, i) => ({
      ...p,
      x: getX(i),
      y: getY(p.weight)
    }));

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [minW, (minW + maxW) / 2, maxW];
    const gridLines = yTicks
      .map((val) => {
        const y = getY(val).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#242429" stroke-dasharray="3 3" />
          <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="#71717a" font-size="10">${formatWeight(Math.round(val * 10) / 10)}</text>
        `;
      })
      .join('');

    const labelStep = Math.max(1, Math.ceil(coords.length / 5));
    const xLabels = coords
      .filter((_, i) => i % labelStep === 0 || i === coords.length - 1)
      .map(
        (c) =>
          `<text x="${c.x.toFixed(1)}" y="${height - 8}" text-anchor="middle" fill="#71717a" font-size="10">${formatShortDate(c.date)}</text>`
      )
      .join('');

    const dots = coords
      .map((c) => {
        const fill = c.isTop ? '#f59e0b' : '#ffffff';
        return `
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${fill}" stroke="#000000" stroke-width="2">
            <title>${c.date}: ${formatWeight(c.weight)} ${escapeHtml(unit)}</title>
          </circle>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Weight progression chart">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${areaPath ? `<path d="${areaPath}" fill="url(#areaGrad)" />` : ''}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${dots}
        ${xLabels}
      </svg>
    `;
  }

  function renderCalendarAndWeight() {
    renderTrainingCalendar();
    renderBodyweightTrend();
  }

  function renderTrainingCalendar() {
    const todayKey = getTodayKey();
    const monthDate = new Date(calendarYear, calendarMonth, 1);
    calMonthTitle.textContent = monthDate.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric'
    });

    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const firstWeekday = (monthDate.getDay() + 6) % 7;

    const monthPrefix = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-`;
    const trainedMap = new Map(); // dateKey -> sets[]
    for (const s of sets) {
      if (s.date.startsWith(monthPrefix)) {
        if (!trainedMap.has(s.date)) trainedMap.set(s.date, []);
        trainedMap.get(s.date).push(s);
      }
    }

    calMonthMeta.textContent = `${trainedMap.size} ${trainedMap.size === 1 ? 'session' : 'sessions'} this month`;

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push('<div class="cal-cell empty"></div>');
    }

    const legendMap = new Map(); // label -> hex

    for (let day = 1; day <= daysInMonth; day++) {
      const dk = `${monthPrefix}${String(day).padStart(2, '0')}`;
      const daySets = trainedMap.get(dk) || [];
      const trained = daySets.length > 0;
      const ci = checkins[dk];
      const hasBw =
        ci &&
        ci.bodyweight !== null &&
        ci.bodyweight !== '' &&
        Number.isFinite(Number(ci.bodyweight));

      const rName = (dayNames[dk] || '').trim();
      const color = getColorForWorkoutDayName(rName);

      if (trained) {
        const legendLabel = rName || 'Workout';
        if (!legendMap.has(legendLabel.toLowerCase())) {
          legendMap.set(legendLabel.toLowerCase(), { label: legendLabel, hex: color.hex });
        }
      }

      const classes = ['cal-cell'];
      if (dk === todayKey) classes.push('today');
      if (trained) classes.push('trained');
      if (dk === selectedCalendarDate) classes.push('selected');

      const styleAttr = trained
        ? `style="--cal-bg:${color.bg};--cal-border:${color.border};"`
        : '';

      const dots = [];
      if (trained) {
        dots.push(`<span class="cal-dot" style="background:${color.hex}"></span>`);
      }
      if (hasBw) {
        dots.push('<span class="cal-dot" style="background:#38bdf8"></span>');
      }

      cells.push(`
        <button type="button" class="${classes.join(' ')}" data-cal-date="${dk}" ${styleAttr}>
          <span class="cal-day-num">${day}</span>
          <span class="cal-dots">${dots.join('')}</span>
        </button>
      `);
    }

    calGrid.innerHTML = cells.join('');

    const legendItems = Array.from(legendMap.values()).map(
      (item) =>
        `<span class="legend-item"><i class="seg-dot" style="background:${item.hex}"></i>${escapeHtml(item.label)}</span>`
    );
    legendItems.push(
      '<span class="legend-item"><i class="seg-dot" style="background:#38bdf8"></i>Morning BW</span>'
    );
    calLegend.innerHTML = legendItems.join('');

    renderSelectedCalendarDetail();
  }

  function renderSelectedCalendarDetail() {
    if (!selectedCalendarDate) {
      calDayDetail.classList.add('hidden');
      return;
    }

    const dk = selectedCalendarDate;
    const daySets = sets
      .filter((s) => s.date === dk)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const ci = checkins[dk];
    const rName = (dayNames[dk] || '').trim();
    const color = getColorForWorkoutDayName(rName);

    const hasBw =
      ci &&
      ci.bodyweight !== null &&
      ci.bodyweight !== '' &&
      Number.isFinite(Number(ci.bodyweight));

    if (daySets.length === 0 && !ci) {
      calDayDetail.innerHTML = `
        <div class="cal-detail-top">
          <span class="cal-detail-date">${escapeHtml(formatDisplayDate(dk))}</span>
          <button type="button" class="text-btn" data-open-review-date="${escapeHtml(dk)}">Check-in →</button>
        </div>
        <div class="cal-detail-body">Rest day — no workout sets or morning weight logged.</div>
      `;
      calDayDetail.classList.remove('hidden');
      return;
    }

    const exercises = extractOrderedExercises(daySets);
    const bodyLines = [];
    if (exercises.length > 0) {
      bodyLines.push(`${daySets.length} ${daySets.length === 1 ? 'set' : 'sets'}: ${exercises.join(' · ')}`);
    }
    if (ci) {
      const ciParts = [];
      if (hasBw) ciParts.push(`Morning BW: ${formatWeight(ci.bodyweight)} ${ci.bodyweightUnit || settings.unit}`);
      const compactMacro = formatCompactMacro(ci);
      if (compactMacro) ciParts.push(compactMacro);
      if (ci.caffeine && ci.caffeine !== 'None') ciParts.push(ci.caffeine);
      if (ci.fatigue) ciParts.push(`Energy: ${ci.fatigue}`);
      if (ci.sleep) ciParts.push(`Sleep: ${ci.sleep}`);
      if (ciParts.length > 0) bodyLines.push(ciParts.join(' · '));
    }

    const badgeHtml = rName
      ? `<span class="day-name-pill" style="${getColorStyleVars(color.id)}">${escapeHtml(rName)}</span>`
      : '';

    calDayDetail.innerHTML = `
      <div class="cal-detail-top">
        <div class="cal-detail-title-row">
          <span class="cal-detail-date">${escapeHtml(formatDisplayDate(dk))}</span>
          ${badgeHtml}
        </div>
      </div>
      <div class="cal-detail-body">${bodyLines.map((l) => `<div>${escapeHtml(l)}</div>`).join('')}</div>
      <div class="cal-detail-actions">
        ${daySets.length > 0 ? `<button type="button" class="mini-action-btn primary" data-follow-date="${escapeHtml(dk)}">Follow</button>` : ''}
        <button type="button" class="mini-action-btn" data-open-review-date="${escapeHtml(dk)}">Open Review</button>
      </div>
    `;
    calDayDetail.classList.remove('hidden');
  }

  function renderBodyweightProgressView() {
    if (bwLogDate && !bwLogDate.value) {
      bwLogDate.value = getTodayKey();
    }
    if (bwLogInput) {
      bwLogInput.placeholder = settings.unit;
    }
    if (bwTargetBtn) {
      bwTargetBtn.textContent =
        settings.targetWeight !== null
          ? `Target: ${formatWeight(settings.targetWeight)} ${settings.unit}`
          : 'Set Target';
    }
    if (reminderWeekdayTime) reminderWeekdayTime.value = settings.reminderWeekday || '08:05';
    if (reminderWeekendTime) reminderWeekendTime.value = settings.reminderWeekend || '11:00';
    if (bwReminderStatus) {
      bwReminderStatus.textContent = `Mon–Fri ${settings.reminderWeekday || '08:05'} · Sat–Sun ${settings.reminderWeekend || '11:00'}`;
    }
    if (bwRangePills) {
      bwRangePills.querySelectorAll('.bw-range-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.range === bwChartRange);
      });
    }

    const entries = Object.keys(checkins)
      .map((dk) => {
        const ci = checkins[dk];
        if (
          !ci ||
          ci.bodyweight === null ||
          ci.bodyweight === undefined ||
          ci.bodyweight === '' ||
          !Number.isFinite(Number(ci.bodyweight)) ||
          Number(ci.bodyweight) <= 0
        ) {
          return null;
        }
        return {
          date: dk,
          weight: Number(ci.bodyweight),
          unit: ci.bodyweightUnit || settings.unit
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (entries.length === 0) {
      bwTrendMeta.textContent = '0 weigh-ins';
      bwStatsGrid.innerHTML = '';
      if (bwTargetLegend) bwTargetLegend.classList.add('hidden');
      bwTrendChart.innerHTML =
        '<span class="empty-desc">Log your fasted morning weight above to track your progress.</span>';
      bwHistoryMeta.textContent = '0 entries';
      bwHistoryList.innerHTML =
        '<div class="empty-state" style="border:none"><div class="empty-desc">No weigh-ins recorded yet.</div></div>';
      return;
    }

    const primaryUnit = entries[entries.length - 1].unit;
    const sameUnit = entries.filter((e) => e.unit === primaryUnit);
    const latest = sameUnit[sameUnit.length - 1];
    const todayKey = getTodayKey();
    const sevenDaysAgo = shiftDateKey(todayKey, -6);

    const last7 = sameUnit.filter((e) => e.date >= sevenDaysAgo);
    const avg7 =
      last7.length > 0
        ? Math.round((last7.reduce((sum, e) => sum + e.weight, 0) / last7.length) * 10) / 10
        : null;

    // Filter points for selected chart timeframe
    let points = sameUnit;
    if (bwChartRange === '14') {
      const cutoff = shiftDateKey(todayKey, -13);
      points = sameUnit.filter((e) => e.date >= cutoff);
      if (points.length === 0) points = sameUnit.slice(-14);
    } else if (bwChartRange === '30') {
      const cutoff = shiftDateKey(todayKey, -29);
      points = sameUnit.filter((e) => e.date >= cutoff);
      if (points.length === 0) points = sameUnit.slice(-30);
    }

    const rangeDelta =
      points.length >= 2
        ? Math.round((points[points.length - 1].weight - points[0].weight) * 10) / 10
        : null;
    const lowest = Math.min(...sameUnit.map((e) => e.weight));
    const target = settings.targetWeight;
    const toGoal =
      target !== null ? Math.round((latest.weight - target) * 10) / 10 : null;

    bwTrendMeta.textContent = `${points.length} ${points.length === 1 ? 'weigh-in' : 'weigh-ins'} shown`;

    const fourthLabel = target !== null ? 'To Target' : 'Lowest';
    const fourthVal =
      target !== null
        ? toGoal === 0
          ? 'Hit!'
          : `${toGoal > 0 ? '-' : '+'}${formatWeight(Math.abs(toGoal))}`
        : formatWeight(lowest);

    bwStatsGrid.innerHTML = `
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${formatWeight(latest.weight)}</div>
        <div class="weekly-stat-lbl">Latest ${escapeHtml(primaryUnit)}</div>
      </div>
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${avg7 !== null ? formatWeight(avg7) : '—'}</div>
        <div class="weekly-stat-lbl">7D Avg</div>
      </div>
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${rangeDelta !== null ? `${rangeDelta > 0 ? '+' : ''}${formatWeight(rangeDelta)}` : '—'}</div>
        <div class="weekly-stat-lbl">${bwChartRange === 'all' ? 'Total Δ' : `${bwChartRange}D Δ`}</div>
      </div>
      <div class="weekly-stat-box">
        <div class="weekly-stat-val">${fourthVal}</div>
        <div class="weekly-stat-lbl">${fourthLabel}</div>
      </div>
    `;

    // Compute 7-day rolling average for each plotted point
    const movingAvgs = points.map((p) => {
      const winStart = shiftDateKey(p.date, -6);
      const win = sameUnit.filter((e) => e.date >= winStart && e.date <= p.date);
      const avg = win.reduce((s, e) => s + e.weight, 0) / win.length;
      return Math.round(avg * 10) / 10;
    });

    const width = 340;
    const height = 180;
    const padL = 44;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const allY = [...points.map((p) => p.weight), ...movingAvgs];
    const showTargetLine =
      target !== null &&
      Math.abs(target - latest.weight) <= Math.max(15, (Math.max(...allY) - Math.min(...allY)) * 2.5);
    if (showTargetLine) allY.push(target);
    if (bwTargetLegend) bwTargetLegend.classList.toggle('hidden', !showTargetLine);

    let minW = Math.min(...allY);
    let maxW = Math.max(...allY);
    if (minW === maxW) {
      minW = Math.max(0, minW - 1);
      maxW = maxW + 1;
    } else {
      const span = maxW - minW;
      minW = Math.max(0, minW - span * 0.16);
      maxW = maxW + span * 0.16;
    }

    const getX = (i) =>
      points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
    const getY = (w) => padT + plotH - ((w - minW) / (maxW - minW)) * plotH;

    const coords = points.map((p, i) => ({
      ...p,
      x: getX(i),
      y: getY(p.weight),
      avgY: getY(movingAvgs[i])
    }));

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const avgPath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.avgY.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [minW, (minW + maxW) / 2, maxW];
    const gridLines = yTicks
      .map((val) => {
        const y = getY(val).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#242429" stroke-dasharray="3 3" />
          <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="#71717a" font-size="10">${formatWeight(Math.round(val * 10) / 10)}</text>
        `;
      })
      .join('');

    const targetLineSvg = showTargetLine
      ? `<line x1="${padL}" y1="${getY(target).toFixed(1)}" x2="${width - padR}" y2="${getY(target).toFixed(1)}" stroke="#f59e0b" stroke-width="1.3" stroke-dasharray="4 4" opacity="0.85" />`
      : '';

    const labelStep = Math.max(1, Math.ceil(coords.length / 5));
    const xLabels = coords
      .filter((_, i) => i % labelStep === 0 || i === coords.length - 1)
      .map(
        (c) =>
          `<text x="${c.x.toFixed(1)}" y="${height - 8}" text-anchor="middle" fill="#71717a" font-size="10">${formatShortDate(c.date)}</text>`
      )
      .join('');

    const dots = coords
      .map(
        (c) => `
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.8" fill="#38bdf8" stroke="#000000" stroke-width="1.8">
            <title>${c.date}: ${formatWeight(c.weight)} ${escapeHtml(primaryUnit)}</title>
          </circle>
        `
      )
      .join('');

    bwTrendChart.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Body weight progress chart">
        <defs>
          <linearGradient id="bwAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${targetLineSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#bwAreaGrad)" />` : ''}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${coords.length > 1 ? `<path d="${avgPath}" fill="none" stroke="#e4e4e7" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.85" />` : ''}
        ${dots}
        ${xLabels}
      </svg>
    `;

    // Render Weigh-in History List (newest first)
    bwHistoryMeta.textContent = `${sameUnit.length} ${sameUnit.length === 1 ? 'entry' : 'entries'}`;
    const desc = [...sameUnit].reverse();
    bwHistoryList.innerHTML = desc
      .map((entry, idx) => {
        const prev = desc[idx + 1];
        let deltaHtml = '';
        if (prev) {
          const d = Math.round((entry.weight - prev.weight) * 10) / 10;
          if (d !== 0) {
            const cls = d < 0 ? 'down' : 'up';
            deltaHtml = `<span class="bw-delta-pill ${cls}">${d > 0 ? '+' : ''}${formatWeight(d)}</span>`;
          }
        }
        const routine = (dayNames[entry.date] || '').trim();
        return `
          <div class="bw-history-row" data-bw-edit-date="${entry.date}" data-bw-edit-val="${formatWeight(entry.weight)}">
            <div class="bw-history-left">
              <span class="bw-history-date">${escapeHtml(formatDisplayDate(entry.date))}</span>
              <span class="bw-history-sub">${entry.date}${routine ? ` · ${escapeHtml(routine)}` : ''}</span>
            </div>
            <div class="bw-history-right">
              ${deltaHtml}
              <span class="bw-history-val">${formatWeight(entry.weight)} ${escapeHtml(entry.unit)}</span>
              <button type="button" class="tpl-ctrl-btn danger" data-bw-delete-date="${entry.date}" aria-label="Delete weigh-in">✕</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // --- CRUD Actions ---
  function handleLogSubmit(e) {
    e.preventDefault();
    const workout = normalizeWorkoutName(workoutInput.value);
    const weight = parseFloat(weightInput.value);
    const reps = parseInt(repsInput.value, 10);
    const remark = remarkInput.value.trim();

    if (!workout) {
      workoutInput.focus();
      showToast('Enter a workout name');
      return;
    }
    if (!Number.isFinite(weight) || weight < 0) {
      weightInput.focus();
      showToast('Enter a valid weight');
      return;
    }
    if (!Number.isFinite(reps) || reps < 1) {
      repsInput.focus();
      showToast('Enter valid reps');
      return;
    }

    const newSet = {
      id: generateId(),
      date: getTodayKey(),
      createdAt: new Date().toISOString(),
      workout,
      weight,
      unit: settings.unit,
      setType: selectedSetType,
      reps,
      restTime: selectedRestTime,
      remark
    };

    sets.push(newSet);
    saveSets();

    // Sync active exercise highlight if following a workout routine
    if (activePlan) {
      const matchIdx = activePlan.exercises.findIndex(
        (ex) => ex.toLowerCase() === workout.toLowerCase()
      );
      if (matchIdx !== -1) {
        activePlan.activeIndex = matchIdx;
        saveActivePlan();
      }
    }

    // Keep workout, weight, and reps populated for fast consecutive set logging; clear remark
    remarkInput.value = '';
    syncRemarkChipHighlights(remarkInput, remarkQuickChips);
    updateHeader();
    renderLogView();

    const typeLabel = SET_TYPE_META[selectedSetType].label;
    showToast(`${typeLabel} logged · ${formatWeight(weight)}${settings.unit} × ${reps}`);
  }

  function openEditModal(setId) {
    const item = sets.find((s) => s.id === setId);
    if (!item) return;

    editIdInput.value = item.id;
    editWorkoutInput.value = item.workout;
    editWeightInput.value = formatWeight(item.weight);
    editRepsInput.value = String(item.reps);
    editRemarkInput.value = item.remark || '';
    editUnitLabel.textContent = item.unit || settings.unit;
    setEditFormType(item.setType || 'normal');
    setEditRestTime(item.restTime || '');
    syncRemarkChipHighlights(editRemarkInput, editRemarkQuickChips);

    editModal.classList.remove('hidden');
  }

  function closeEditModal() {
    editModal.classList.add('hidden');
  }

  function handleEditSubmit(e) {
    e.preventDefault();
    const id = editIdInput.value;
    const item = sets.find((s) => s.id === id);
    if (!item) return;

    const workout = normalizeWorkoutName(editWorkoutInput.value);
    const weight = parseFloat(editWeightInput.value);
    const reps = parseInt(editRepsInput.value, 10);
    const remark = editRemarkInput.value.trim();

    if (!workout || !Number.isFinite(weight) || weight < 0 || !Number.isFinite(reps) || reps < 1) {
      showToast('Please check your inputs');
      return;
    }

    item.workout = workout;
    item.weight = weight;
    item.reps = reps;
    item.setType = editSetType;
    item.restTime = editRestTime;
    item.remark = remark;

    saveSets();
    closeEditModal();
    refreshActiveView();
    showToast('Set updated');
  }

  function handleDeleteSet() {
    const id = editIdInput.value;
    sets = sets.filter((s) => s.id !== id);
    saveSets();
    closeEditModal();
    refreshActiveView();
    showToast('Set deleted');
  }

  function refreshActiveView() {
    updateHeader();
    if (activeTab === 'log') renderLogView();
    if (activeTab === 'templates') renderTemplatesView();
    if (activeTab === 'review') renderReviewView();
    if (activeTab === 'history') renderHistoryView();
    if (activeTab === 'progress') renderProgressView();
  }

  // --- Backup / Restore & GitHub Cloud Auto-Sync ---
  function buildBackupPayload() {
    return {
      app: 'IronLog',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
      sets,
      templates,
      dayNames,
      checkins,
      weeklyCheckins
    };
  }

  function hasAnyLocalData() {
    return (
      sets.length > 0 ||
      templates.length > 0 ||
      Object.keys(checkins).length > 0 ||
      Object.keys(weeklyCheckins).length > 0
    );
  }

  function applyImportedBackupPayload(parsed) {
    const incoming = Array.isArray(parsed) ? parsed : parsed.sets;
    if (!Array.isArray(incoming)) throw new Error('Invalid format');

    suppressAutoSync = true;
    try {
      const valid = incoming.filter(
        (s) =>
          s &&
          typeof s.workout === 'string' &&
          Number.isFinite(Number(s.weight)) &&
          Number.isFinite(Number(s.reps))
      );

      const existingIds = new Set(sets.map((s) => s.id));
      let added = 0;
      for (const item of valid) {
        const id = item.id || generateId();
        if (!existingIds.has(id)) {
          sets.push({
            id,
            date: item.date || getTodayKey(new Date(item.createdAt || Date.now())),
            createdAt: item.createdAt || new Date().toISOString(),
            workout: normalizeWorkoutName(item.workout),
            weight: Number(item.weight),
            unit: item.unit === 'lb' ? 'lb' : 'kg',
            setType: ['top', 'backoff', 'normal'].includes(item.setType) ? item.setType : 'normal',
            reps: Math.max(1, parseInt(item.reps, 10)),
            restTime: typeof item.restTime === 'string' ? item.restTime : '',
            remark: typeof item.remark === 'string' ? item.remark : ''
          });
          existingIds.add(id);
          added++;
        }
      }
      saveSets();

      // Restore settings if present
      if (parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)) {
        if (parsed.settings.unit === 'lb' || parsed.settings.unit === 'kg') {
          settings.unit = parsed.settings.unit;
        }
        if (typeof parsed.settings.goal === 'string' && parsed.settings.goal) {
          settings.goal = parsed.settings.goal;
        }
        if (parsed.settings.promptLang === 'en' || parsed.settings.promptLang === 'zh') {
          settings.promptLang = parsed.settings.promptLang;
        }
        if (['screenshot', 'manual', 'none'].includes(parsed.settings.singleDayNutrition)) {
          settings.singleDayNutrition = parsed.settings.singleDayNutrition;
        }
        if (
          parsed.settings.targetWeight !== null &&
          parsed.settings.targetWeight !== undefined &&
          Number.isFinite(Number(parsed.settings.targetWeight)) &&
          Number(parsed.settings.targetWeight) > 0
        ) {
          settings.targetWeight = Number(parsed.settings.targetWeight);
        }
        if (
          typeof parsed.settings.reminderWeekday === 'string' &&
          /^\d{2}:\d{2}$/.test(parsed.settings.reminderWeekday)
        ) {
          settings.reminderWeekday = parsed.settings.reminderWeekday;
        }
        if (
          typeof parsed.settings.reminderWeekend === 'string' &&
          /^\d{2}:\d{2}$/.test(parsed.settings.reminderWeekend)
        ) {
          settings.reminderWeekend = parsed.settings.reminderWeekend;
        }
        saveSettings();
        applyUnitUI();
      }

      // Import templates
      if (Array.isArray(parsed.templates)) {
        const existingTplIds = new Set(templates.map((t) => t.id));
        const existingTplNames = new Set(templates.map((t) => t.name.toLowerCase()));
        for (const t of parsed.templates) {
          if (!t || typeof t.name !== 'string') continue;
          const exercises = Array.isArray(t.exercises)
            ? extractOrderedExercises(t.exercises)
            : Array.isArray(t.items)
              ? extractOrderedExercises(t.items)
              : [];
          const cleanName = normalizeWorkoutName(t.name);
          if (exercises.length > 0 && cleanName) {
            const id = t.id || generateId();
            if (!existingTplIds.has(id) && !existingTplNames.has(cleanName.toLowerCase())) {
              templates.push({
                id,
                name: cleanName,
                color: TEMPLATE_COLORS.some((c) => c.id === t.color)
                  ? t.color
                  : getNextAutoColorId(),
                createdAt: t.createdAt || new Date().toISOString(),
                exercises
              });
              existingTplIds.add(id);
              existingTplNames.add(cleanName.toLowerCase());
            }
          }
        }
        saveTemplates();
      }

      // Import day names
      if (parsed.dayNames && typeof parsed.dayNames === 'object' && !Array.isArray(parsed.dayNames)) {
        for (const [dk, name] of Object.entries(parsed.dayNames)) {
          if (typeof name === 'string' && name.trim() && !dayNames[dk]) {
            dayNames[dk] = normalizeWorkoutName(name);
          }
        }
        saveDayNames();
      }

      // Import daily check-ins
      if (parsed.checkins && typeof parsed.checkins === 'object' && !Array.isArray(parsed.checkins)) {
        for (const [dk, ci] of Object.entries(parsed.checkins)) {
          if (ci && typeof ci === 'object' && !checkins[dk]) {
            checkins[dk] = ci;
          }
        }
        saveCheckins();
      }

      // Import weekly Sunday check-ins
      if (
        parsed.weeklyCheckins &&
        typeof parsed.weeklyCheckins === 'object' &&
        !Array.isArray(parsed.weeklyCheckins)
      ) {
        for (const [wk, wci] of Object.entries(parsed.weeklyCheckins)) {
          if (wci && typeof wci === 'object' && !weeklyCheckins[wk]) {
            weeklyCheckins[wk] = wci;
          }
        }
        saveWeeklyCheckins();
      }

      return added;
    } finally {
      suppressAutoSync = false;
    }
  }

  function handleExport() {
    const payload = buildBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironlog-backup-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
  }

  function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const added = applyImportedBackupPayload(parsed);
        backupModal.classList.add('hidden');
        refreshActiveView();
        scheduleCloudSync();
        showToast(`Imported ${added} ${added === 1 ? 'set' : 'sets'}`);
      } catch {
        showToast('Invalid backup file');
      } finally {
        importInput.value = '';
      }
    };
    reader.readAsText(file);
  }

  function normalizeRepoSlug(raw) {
    return String(raw || '')
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
  }

  function isCloudConfigured() {
    return Boolean(cloudConfig.repo && cloudConfig.token);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function formatRelativeSyncTime(iso) {
    if (!iso) return 'Never';
    try {
      const dt = new Date(iso);
      const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
      if (diffSec < 60) return 'Just now';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
      return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function updateCloudStatusUI() {
    const configured = isCloudConfigured();

    if (cloudHeaderBtn) {
      cloudHeaderBtn.classList.toggle('hidden', !configured);
    }
    if (configured && cloudHeaderDot && cloudHeaderText) {
      cloudHeaderDot.classList.remove('syncing', 'pending', 'error');
      if (isCloudSyncing) {
        cloudHeaderDot.classList.add('syncing');
        cloudHeaderText.textContent = 'Syncing';
      } else if (cloudConfig.lastError) {
        cloudHeaderDot.classList.add('error');
        cloudHeaderText.textContent = 'Sync Err';
      } else if (cloudConfig.pending) {
        cloudHeaderDot.classList.add('pending');
        cloudHeaderText.textContent = 'Pending';
      } else {
        cloudHeaderText.textContent = 'Synced';
      }
    }

    if (settingsCloudStatus) {
      if (!configured) {
        settingsCloudStatus.textContent = 'Off · Tap to connect private repo';
      } else if (isCloudSyncing) {
        settingsCloudStatus.textContent = `Syncing to ${cloudConfig.repo}...`;
      } else if (cloudConfig.lastError) {
        settingsCloudStatus.textContent = `Error · ${cloudConfig.lastError}`;
      } else if (cloudConfig.pending) {
        settingsCloudStatus.textContent = `Pending sync · ${cloudConfig.repo}`;
      } else {
        settingsCloudStatus.textContent = `Synced ${formatRelativeSyncTime(cloudConfig.lastSyncedAt)} · ${cloudConfig.repo}`;
      }
    }

    if (openCloudModalBtn) {
      openCloudModalBtn.textContent = configured ? 'Manage' : 'Setup';
    }

    if (cloudStatusNote) {
      if (!configured) {
        cloudStatusNote.textContent = 'Not connected yet. Create a Private GitHub repo (e.g. lazyrat021/gymlog-data) and paste a token with Contents: Read & Write permission.';
      } else if (isCloudSyncing) {
        cloudStatusNote.textContent = `Syncing backup to ${cloudConfig.repo}...`;
      } else if (cloudConfig.lastError) {
        cloudStatusNote.textContent = `Last sync failed: ${cloudConfig.lastError}`;
      } else if (cloudConfig.lastSyncedAt) {
        cloudStatusNote.textContent = `Connected to ${cloudConfig.repo} · Last synced: ${formatRelativeSyncTime(cloudConfig.lastSyncedAt)} (${sets.length} sets, ${templates.length} templates)`;
      } else {
        cloudStatusNote.textContent = `Connected to ${cloudConfig.repo} · Ready to backup or restore.`;
      }
    }

    if (cloudDisconnectBtn) {
      cloudDisconnectBtn.classList.toggle('hidden', !configured);
    }
  }

  function openCloudModal() {
    backupModal.classList.add('hidden');
    cloudRepoInput.value = cloudConfig.repo || 'lazyrat021/gymlog-data';
    cloudTokenInput.value = cloudConfig.token || '';
    cloudAutoCheckbox.checked = cloudConfig.autoSync !== false;
    updateCloudStatusUI();
    cloudModal.classList.remove('hidden');
  }

  function closeCloudModal() {
    cloudModal.classList.add('hidden');
  }

  function scheduleCloudSync() {
    if (suppressAutoSync || !isCloudConfigured() || !cloudConfig.autoSync) return;
    cloudConfig.pending = true;
    saveCloudConfig();

    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      pushBackupToGitHub({ manual: false });
    }, 4000);
  }

  async function fetchCloudBackupFile(repo, token) {
    const url = `https://api.github.com/repos/${repo}/contents/${CLOUD_BACKUP_FILE}?t=${Date.now()}`;
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });

    if (res.status === 404) {
      // Distinguish between missing repo vs missing file
      const repoRes = await fetch(`https://api.github.com/repos/${repo}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json'
        }
      });
      if (!repoRes.ok) {
        throw new Error('Repo not found or token lacks access');
      }
      return { exists: false, sha: null, data: null };
    }

    if (res.status === 401) throw new Error('Invalid GitHub token');
    if (res.status === 403) throw new Error('Token needs Contents: Read & Write permission');
    if (!res.ok) throw new Error(`GitHub API error (${res.status})`);

    const json = await res.json();
    let parsedData = null;
    if (json && typeof json.content === 'string') {
      parsedData = JSON.parse(base64ToUtf8(json.content));
    }
    return { exists: true, sha: json.sha, data: parsedData };
  }

  async function pushBackupToGitHub({ manual = false, retry = true } = {}) {
    if (!isCloudConfigured()) return false;
    if (isCloudSyncing) return false;

    if (!navigator.onLine) {
      cloudConfig.pending = true;
      saveCloudConfig();
      if (manual) showToast('Offline — will auto-backup when online');
      return false;
    }

    isCloudSyncing = true;
    cloudConfig.lastError = '';
    updateCloudStatusUI();

    try {
      const existing = await fetchCloudBackupFile(cloudConfig.repo, cloudConfig.token);

      // Safeguard: never overwrite an existing cloud backup with an empty local phone!
      if (!hasAnyLocalData() && existing.exists && existing.data) {
        isCloudSyncing = false;
        cloudConfig.pending = false;
        saveCloudConfig();
        if (manual) {
          const wantRestore = window.confirm(
            'Your phone has no local workouts yet, but a cloud backup already exists in GitHub. Restore from GitHub instead?'
          );
          if (wantRestore) {
            await restoreBackupFromGitHub();
          }
        }
        return false;
      }

      const payload = buildBackupPayload();
      const encoded = utf8ToBase64(JSON.stringify(payload, null, 2));
      const putUrl = `https://api.github.com/repos/${cloudConfig.repo}/contents/${CLOUD_BACKUP_FILE}`;

      const body = {
        message: `IronLog backup (${getTodayKey()} · ${sets.length} sets)`,
        content: encoded
      };
      if (existing.exists && existing.sha) {
        body.sha = existing.sha;
      }

      const putRes = await fetch(putUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${cloudConfig.token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28'
        },
        body: JSON.stringify(body)
      });

      if (putRes.status === 409 && retry) {
        isCloudSyncing = false;
        return pushBackupToGitHub({ manual, retry: false });
      }
      if (putRes.status === 401) throw new Error('Invalid GitHub token');
      if (putRes.status === 403) throw new Error('Token needs Contents: Read & Write');
      if (!putRes.ok) throw new Error(`Upload failed (${putRes.status})`);

      cloudConfig.lastSyncedAt = new Date().toISOString();
      cloudConfig.pending = false;
      cloudConfig.lastError = '';
      isCloudSyncing = false;
      saveCloudConfig();
      if (manual) showToast('Backed up to GitHub!');
      return true;
    } catch (err) {
      isCloudSyncing = false;
      cloudConfig.lastError = err && err.message ? err.message : 'Sync failed';
      cloudConfig.pending = true;
      saveCloudConfig();
      if (manual) showToast(`Cloud error: ${cloudConfig.lastError}`);
      return false;
    }
  }

  async function restoreBackupFromGitHub() {
    const repo = normalizeRepoSlug(cloudRepoInput.value || cloudConfig.repo);
    const token = (cloudTokenInput.value || cloudConfig.token || '').trim();
    if (!repo || !token) {
      showToast('Enter repo and token first');
      return;
    }
    if (!navigator.onLine) {
      showToast("You're offline");
      return;
    }

    cloudConfig.repo = repo;
    cloudConfig.token = token;
    cloudConfig.autoSync = cloudAutoCheckbox.checked;
    isCloudSyncing = true;
    cloudConfig.lastError = '';
    updateCloudStatusUI();

    try {
      const existing = await fetchCloudBackupFile(repo, token);
      if (!existing.exists || !existing.data) {
        throw new Error('No ironlog-backup.json found in repo yet');
      }

      const added = applyImportedBackupPayload(existing.data);
      cloudConfig.lastSyncedAt = new Date().toISOString();
      cloudConfig.pending = false;
      cloudConfig.lastError = '';
      isCloudSyncing = false;
      saveCloudConfig();
      closeCloudModal();
      refreshActiveView();
      showToast(`Restored from GitHub (+${added} sets)`);
    } catch (err) {
      isCloudSyncing = false;
      cloudConfig.lastError = err && err.message ? err.message : 'Restore failed';
      saveCloudConfig();
      showToast(`Restore failed: ${cloudConfig.lastError}`);
    }
  }

  async function handleCloudFormSubmit(e) {
    e.preventDefault();
    const repo = normalizeRepoSlug(cloudRepoInput.value);
    const token = cloudTokenInput.value.trim();
    if (!repo || !repo.includes('/')) {
      showToast('Use format: username/repo-name');
      cloudRepoInput.focus();
      return;
    }
    if (!token) {
      showToast('Enter your GitHub token');
      cloudTokenInput.focus();
      return;
    }

    cloudConfig.repo = repo;
    cloudConfig.token = token;
    cloudConfig.autoSync = cloudAutoCheckbox.checked;
    cloudConfig.lastError = '';
    saveCloudConfig();

    const ok = await pushBackupToGitHub({ manual: true });
    if (ok) {
      closeCloudModal();
    }
  }

  function handleCloudDisconnect() {
    if (!window.confirm('Disconnect GitHub Cloud Auto-Backup on this device? (Your local & GitHub data will NOT be deleted.)')) {
      return;
    }
    clearTimeout(cloudSyncTimer);
    cloudConfig = { repo: '', token: '', autoSync: true, lastSyncedAt: null, pending: false, lastError: '' };
    saveCloudConfig();
    closeCloudModal();
    showToast('Cloud backup disconnected');
  }

  function handleClearAll() {
    if (!window.confirm('Delete ALL logged gym sets, templates, and check-ins on this device? This cannot be undone.')) {
      return;
    }
    sets = [];
    templates = [];
    dayNames = {};
    checkins = {};
    weeklyCheckins = {};
    activePlan = null;
    saveSets();
    saveTemplates();
    saveDayNames();
    saveCheckins();
    saveWeeklyCheckins();
    saveActivePlan();
    backupModal.classList.add('hidden');
    refreshActiveView();
    showToast('All data cleared');
  }

  // --- Event Listeners ---
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Unit toggles
    unitToggleBtn.addEventListener('click', toggleUnit);
    modalUnitBtn.addEventListener('click', toggleUnit);

    // Set type segmented control (Log form)
    document.querySelectorAll('#set-form .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setFormType(btn.dataset.type));
    });

    // Set type segmented control (Edit modal)
    editTypeControl.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setEditFormType(btn.dataset.type));
    });

    // Rest time pills (Log form & Edit modal — tap again to toggle off)
    if (restTimePills) {
      restTimePills.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-rest]');
        if (!btn) return;
        const val = btn.dataset.rest;
        setFormRestTime(selectedRestTime === val ? '' : val);
      });
    }
    if (editRestTimePills) {
      editRestTimePills.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-rest]');
        if (!btn) return;
        const val = btn.dataset.rest;
        setEditRestTime(editRestTime === val ? '' : val);
      });
    }

    // Quick Remark Tag chips (Log form & Edit modal)
    if (remarkQuickChips) {
      remarkQuickChips.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-remark-tag]');
        if (!chip) return;
        toggleRemarkTag(remarkInput, remarkQuickChips, chip.dataset.remarkTag);
      });
    }
    remarkInput.addEventListener('input', () =>
      syncRemarkChipHighlights(remarkInput, remarkQuickChips)
    );
    if (editRemarkQuickChips) {
      editRemarkQuickChips.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-remark-tag]');
        if (!chip) return;
        toggleRemarkTag(editRemarkInput, editRemarkQuickChips, chip.dataset.remarkTag);
      });
    }
    editRemarkInput.addEventListener('input', () =>
      syncRemarkChipHighlights(editRemarkInput, editRemarkQuickChips)
    );

    // Stepper buttons
    document.querySelectorAll('.step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.step === 'weight' ? weightInput : repsInput;
        const delta = parseFloat(btn.dataset.delta);
        const current = parseFloat(target.value) || 0;
        const min = btn.dataset.step === 'weight' ? 0 : 1;
        const next = Math.max(min, Math.round((current + delta) * 100) / 100);
        target.value = btn.dataset.step === 'weight' ? formatWeight(next) : String(Math.round(next));
      });
    });

    // Workout input & suggestions
    workoutInput.addEventListener('input', () => {
      updateClearWorkoutBtn();
      renderWorkoutSuggestions();
      renderActivePlan();
      renderLastSessionHint();
      renderBackoffCalculator();
    });

    weightInput.addEventListener('input', () => {
      if (selectedSetType === 'backoff') renderBackoffCalculator();
    });

    backoffCalcPills.addEventListener('click', (e) => {
      const pill = e.target.closest('.backoff-pill');
      if (!pill) return;
      weightInput.value = pill.dataset.backoffWeight;
      repsInput.focus();
      showToast(`Backoff set to ${pill.dataset.backoffWeight} ${settings.unit}`);
    });

    clearWorkoutBtn.addEventListener('click', () => {
      workoutInput.value = '';
      weightInput.value = '';
      repsInput.value = '';
      remarkInput.value = '';
      setFormRestTime('');
      syncRemarkChipHighlights(remarkInput, remarkQuickChips);
      updateClearWorkoutBtn();
      renderWorkoutSuggestions();
      renderActivePlan();
      renderLastSessionHint();
      renderBackoffCalculator();
      workoutInput.focus();
    });

    workoutSuggestions.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      prefillFromWorkout(chip.dataset.workout);
    });

    // Morning Weigh-In Auto-Prompt Modal events
    if (weighinPromptForm) {
      weighinPromptForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = parseFloat(weighinPromptInput.value);
        if (!Number.isFinite(val) || val <= 0 || val > 500) {
          showToast('Enter a valid body weight');
          return;
        }
        const todayKey = getTodayKey();
        const ci = getOrCreateCheckin(todayKey);
        ci.bodyweight = Math.round(val * 10) / 10;
        ci.bodyweightUnit = settings.unit;
        saveCheckins();
        closeWeighinPromptModal();
        refreshActiveView();
        showToast(`Morning weight saved: ${formatWeight(ci.bodyweight)} ${settings.unit}`);
      });
    }
    if (weighinPromptCloseBtn) {
      weighinPromptCloseBtn.addEventListener('click', closeWeighinPromptModal);
    }
    if (weighinPromptLaterBtn) {
      weighinPromptLaterBtn.addEventListener('click', closeWeighinPromptModal);
    }
    if (weighinPromptSkipBtn) {
      weighinPromptSkipBtn.addEventListener('click', () => {
        localStorage.setItem(WEIGHIN_DISMISS_KEY, getTodayKey());
        closeWeighinPromptModal();
        renderQuickWeighinCard();
        showToast('Skipped weigh-in for today');
      });
    }
    if (weighinPromptModal) {
      weighinPromptModal.addEventListener('click', (e) => {
        if (e.target === weighinPromptModal) closeWeighinPromptModal();
      });
    }

    // Standalone Quick Weigh-In card on Log home
    if (quickWeighinCard) {
      quickWeighinCard.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = parseFloat(quickBwInput.value);
        if (!Number.isFinite(val) || val <= 0 || val > 500) {
          showToast('Enter a valid body weight');
          return;
        }
        const todayKey = getTodayKey();
        const ci = getOrCreateCheckin(todayKey);
        ci.bodyweight = Math.round(val * 10) / 10;
        ci.bodyweightUnit = settings.unit;
        saveCheckins();
        quickBwInput.value = '';
        renderQuickWeighinCard();
        showToast(`Morning weight saved: ${formatWeight(ci.bodyweight)} ${settings.unit}`);
      });
    }
    if (quickBwDismissBtn) {
      quickBwDismissBtn.addEventListener('click', () => {
        localStorage.setItem(WEIGHIN_DISMISS_KEY, getTodayKey());
        renderQuickWeighinCard();
      });
    }

    // Log form submit
    setForm.addEventListener('submit', handleLogSubmit);

    // Save Today as Template button
    saveTodayTemplateBtn.addEventListener('click', () => {
      const todayKey = getTodayKey();
      const todaySets = sets.filter((s) => s.date === todayKey);
      openSaveTemplateModal(todayKey, todaySets);
    });

    // New Template button on Templates tab
    newTemplateBtn.addEventListener('click', openCreateTemplateModal);

    // Save / Edit Template Modal
    saveTemplateForm.addEventListener('submit', handleSaveTemplateSubmit);
    saveTemplateCloseBtn.addEventListener('click', closeSaveTemplateModal);
    saveTemplateModal.addEventListener('click', (e) => {
      if (e.target === saveTemplateModal) closeSaveTemplateModal();
    });
    templateColorPicker.addEventListener('click', (e) => {
      const swatch = e.target.closest('.color-swatch');
      if (!swatch) return;
      selectedTemplateColor = swatch.dataset.colorId;
      renderTemplateColorPicker();
    });
    templateAddExerciseBtn.addEventListener('click', () => {
      addExerciseToPendingTemplate(templateAddExerciseInput.value);
      templateAddExerciseInput.focus();
    });
    templateAddExerciseInput.addEventListener('input', renderTemplateEditorExercises);
    templateAddExerciseInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addExerciseToPendingTemplate(templateAddExerciseInput.value);
      }
    });
    templateExSuggestions.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-tpl-suggest]');
      if (!chip) return;
      addExerciseToPendingTemplate(chip.dataset.tplSuggest);
    });
    templateEditorList.addEventListener('click', (e) => {
      const upBtn = e.target.closest('[data-tpl-move-up]');
      if (upBtn) {
        const idx = parseInt(upBtn.dataset.tplMoveUp, 10);
        if (idx > 0) {
          const tmp = pendingTemplateExercises[idx - 1];
          pendingTemplateExercises[idx - 1] = pendingTemplateExercises[idx];
          pendingTemplateExercises[idx] = tmp;
          renderTemplateEditorExercises();
        }
        return;
      }
      const downBtn = e.target.closest('[data-tpl-move-down]');
      if (downBtn) {
        const idx = parseInt(downBtn.dataset.tplMoveDown, 10);
        if (idx < pendingTemplateExercises.length - 1) {
          const tmp = pendingTemplateExercises[idx + 1];
          pendingTemplateExercises[idx + 1] = pendingTemplateExercises[idx];
          pendingTemplateExercises[idx] = tmp;
          renderTemplateEditorExercises();
        }
        return;
      }
      const removeBtn = e.target.closest('[data-tpl-remove]');
      if (removeBtn) {
        const idx = parseInt(removeBtn.dataset.tplRemove, 10);
        pendingTemplateExercises.splice(idx, 1);
        renderTemplateEditorExercises();
      }
    });

    // Active Plan controls
    exitPlanBtn.addEventListener('click', exitActivePlan);
    planNextBtn.addEventListener('click', () => {
      const nextIdx = parseInt(planNextBtn.dataset.nextIndex, 10);
      if (Number.isInteger(nextIdx)) {
        selectPlanExercise(nextIdx, true);
      }
    });

    activePlanList.addEventListener('click', (e) => {
      const checkBtn = e.target.closest('[data-plan-check]');
      if (checkBtn) {
        e.stopPropagation();
        toggleManualExerciseDone(checkBtn.dataset.planCheck);
        return;
      }
      const row = e.target.closest('[data-plan-index]');
      if (row) {
        const idx = parseInt(row.dataset.planIndex, 10);
        selectPlanExercise(idx, true);
      }
    });

    // Click delegation for Set rows, Quick "+ Set", Templates & History Follow/Save
    document.querySelector('.main-content').addEventListener('click', (e) => {
      const openReviewBtn = e.target.closest('[data-open-review-date]');
      if (openReviewBtn) {
        e.stopPropagation();
        reviewScope = 'day';
        reviewDateKey = openReviewBtn.dataset.openReviewDate;
        switchTab('review');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const followDateBtn = e.target.closest('[data-follow-date]');
      if (followDateBtn) {
        e.stopPropagation();
        startFollowingDate(followDateBtn.dataset.followDate);
        return;
      }

      const saveDateBtn = e.target.closest('[data-save-date]');
      if (saveDateBtn) {
        e.stopPropagation();
        const dk = saveDateBtn.dataset.saveDate;
        const daySets = sets.filter((s) => s.date === dk);
        openSaveTemplateModal(dk, daySets);
        return;
      }

      const followTplBtn = e.target.closest('[data-follow-template]');
      if (followTplBtn) {
        const tpl = templates.find((t) => t.id === followTplBtn.dataset.followTemplate);
        if (tpl) startFollowingWorkout(tpl.name, tpl.exercises, tpl.color);
        return;
      }

      const cycleColorBtn = e.target.closest('[data-cycle-color]');
      if (cycleColorBtn) {
        const tpl = templates.find((t) => t.id === cycleColorBtn.dataset.cycleColor);
        if (!tpl) return;
        const curIdx = TEMPLATE_COLORS.findIndex((c) => c.id === tpl.color);
        const nextColor = TEMPLATE_COLORS[(curIdx + 1) % TEMPLATE_COLORS.length];
        tpl.color = nextColor.id;
        saveTemplates();
        if (activePlan && activePlan.name.toLowerCase() === tpl.name.toLowerCase()) {
          activePlan.color = nextColor.id;
          saveActivePlan();
        }
        renderTemplatesView();
        showToast(`${tpl.name} → ${nextColor.label}`);
        return;
      }

      const editTplBtn = e.target.closest('[data-edit-template]');
      if (editTplBtn) {
        openEditTemplateModal(editTplBtn.dataset.editTemplate);
        return;
      }

      const deleteTplBtn = e.target.closest('[data-delete-template]');
      if (deleteTplBtn) {
        const id = deleteTplBtn.dataset.deleteTemplate;
        if (!window.confirm('Delete this template?')) return;
        templates = templates.filter((t) => t.id !== id);
        saveTemplates();
        updateHeader();
        renderTemplatesView();
        showToast('Template deleted');
        return;
      }

      const quickBtn = e.target.closest('.quick-add-btn');
      if (quickBtn) {
        e.stopPropagation();
        prefillFromWorkout(quickBtn.dataset.quickWorkout);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const row = e.target.closest('.set-row');
      if (row && row.dataset.setId) {
        openEditModal(row.dataset.setId);
      }
    });

    // History search & filters
    historySearch.addEventListener('input', () => {
      historySearchQuery = historySearch.value;
      renderHistoryView();
    });

    historyTypeFilters.addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      historyFilterType = pill.dataset.filter;
      renderHistoryView();
    });

    // Progress mode, workout select, body weight & calendar controls
    progressModeControl.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const m = btn.dataset.pmode;
      progressMode = ['lifts', 'bodyweight', 'calendar'].includes(m) ? m : 'lifts';
      renderProgressView();
    });

    if (bwLogForm) {
      bwLogForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const dk = bwLogDate.value || getTodayKey();
        const val = parseFloat(bwLogInput.value);
        if (!Number.isFinite(val) || val <= 0 || val > 500) {
          showToast('Enter a valid body weight');
          return;
        }
        const ci = getOrCreateCheckin(dk);
        ci.bodyweight = Math.round(val * 10) / 10;
        ci.bodyweightUnit = settings.unit;
        saveCheckins();
        bwLogInput.value = '';
        renderBodyweightProgressView();
        showToast(`Saved ${formatWeight(ci.bodyweight)} ${settings.unit} (${formatDisplayDate(dk)})`);
      });
    }

    if (bwTargetBtn) {
      bwTargetBtn.addEventListener('click', () => {
        const cur = settings.targetWeight !== null ? String(settings.targetWeight) : '';
        const ans = window.prompt(
          `Target body weight (${settings.unit}) — leave blank to clear:`,
          cur
        );
        if (ans === null) return;
        const trimmed = ans.trim();
        if (trimmed === '') {
          settings.targetWeight = null;
          saveSettings();
          renderBodyweightProgressView();
          showToast('Target weight cleared');
          return;
        }
        const num = parseFloat(trimmed);
        if (!Number.isFinite(num) || num <= 0 || num > 500) {
          showToast('Enter a valid target weight');
          return;
        }
        settings.targetWeight = Math.round(num * 10) / 10;
        saveSettings();
        renderBodyweightProgressView();
        showToast(`Target set to ${formatWeight(settings.targetWeight)} ${settings.unit}`);
      });
    }

    if (bwRangePills) {
      bwRangePills.addEventListener('click', (e) => {
        const btn = e.target.closest('.bw-range-btn');
        if (!btn) return;
        bwChartRange = btn.dataset.range;
        renderBodyweightProgressView();
      });
    }

    if (reminderWeekdayTime) {
      reminderWeekdayTime.addEventListener('change', () => {
        if (/^\d{2}:\d{2}$/.test(reminderWeekdayTime.value)) {
          settings.reminderWeekday = reminderWeekdayTime.value;
          saveSettings();
          renderBodyweightProgressView();
          showToast(`Mon–Fri reminder set to ${settings.reminderWeekday}`);
        }
      });
    }
    if (reminderWeekendTime) {
      reminderWeekendTime.addEventListener('change', () => {
        if (/^\d{2}:\d{2}$/.test(reminderWeekendTime.value)) {
          settings.reminderWeekend = reminderWeekendTime.value;
          saveSettings();
          renderBodyweightProgressView();
          showToast(`Sat–Sun reminder set to ${settings.reminderWeekend}`);
        }
      });
    }
    if (exportReminderIcsBtn) {
      exportReminderIcsBtn.addEventListener('click', exportWeighinReminderIcs);
    }

    if (bwHistoryList) {
      bwHistoryList.addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-bw-delete-date]');
        if (delBtn) {
          e.stopPropagation();
          const dk = delBtn.dataset.bwDeleteDate;
          if (!window.confirm(`Remove morning weight for ${formatDisplayDate(dk)}?`)) return;
          if (checkins[dk]) {
            checkins[dk].bodyweight = null;
            saveCheckins();
          }
          renderBodyweightProgressView();
          showToast('Weigh-in removed');
          return;
        }
        const row = e.target.closest('[data-bw-edit-date]');
        if (row) {
          bwLogDate.value = row.dataset.bwEditDate;
          bwLogInput.value = row.dataset.bwEditVal;
          bwLogInput.focus();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }

    calPrevMonthBtn.addEventListener('click', () => {
      calendarMonth--;
      if (calendarMonth < 0) {
        calendarMonth = 11;
        calendarYear--;
      }
      renderTrainingCalendar();
    });

    calNextMonthBtn.addEventListener('click', () => {
      calendarMonth++;
      if (calendarMonth > 11) {
        calendarMonth = 0;
        calendarYear++;
      }
      renderTrainingCalendar();
    });

    calGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-date]');
      if (!cell) return;
      selectedCalendarDate = cell.dataset.calDate;
      renderTrainingCalendar();
    });

    progressWorkoutSelect.addEventListener('change', renderProgressView);
    if (progressMergeBtn) {
      progressMergeBtn.addEventListener('click', () =>
        openMergeExerciseModal(progressWorkoutSelect.value)
      );
    }

    // Rename / Merge Exercise Modal
    if (openMergeExerciseBtn) {
      openMergeExerciseBtn.addEventListener('click', () => openMergeExerciseModal());
    }
    if (mergeCloseBtn) {
      mergeCloseBtn.addEventListener('click', closeMergeExerciseModal);
    }
    if (mergeExerciseModal) {
      mergeExerciseModal.addEventListener('click', (e) => {
        if (e.target === mergeExerciseModal) closeMergeExerciseModal();
      });
    }
    if (mergeFromSelect) {
      mergeFromSelect.addEventListener('change', renderMergeTargetSuggestions);
    }
    if (mergeToInput) {
      mergeToInput.addEventListener('input', renderMergeTargetSuggestions);
    }
    if (mergeTargetChips) {
      mergeTargetChips.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-merge-target]');
        if (!chip) return;
        mergeToInput.value = chip.dataset.mergeTarget;
        renderMergeTargetSuggestions();
      });
    }
    if (mergeExerciseForm) {
      mergeExerciseForm.addEventListener('submit', handleMergeExerciseSubmit);
    }

    // Review / Check-in events
    reviewScopeControl.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      reviewScope = btn.dataset.scope === 'week' ? 'week' : 'day';
      updateHeader();
      renderReviewView();
    });

    reviewPrevDayBtn.addEventListener('click', () => {
      reviewDateKey = shiftDateKey(reviewDateKey, -1);
      renderReviewView();
    });

    reviewNextDayBtn.addEventListener('click', () => {
      const todayKey = getTodayKey();
      if (reviewDateKey < todayKey) {
        reviewDateKey = shiftDateKey(reviewDateKey, 1);
        renderReviewView();
      }
    });

    reviewPrevWeekBtn.addEventListener('click', () => {
      reviewWeekStartKey = shiftDateKey(reviewWeekStartKey, -7);
      renderReviewView();
    });

    reviewNextWeekBtn.addEventListener('click', () => {
      const currentWeekMonday = getMondayOfDateKey(getTodayKey());
      if (reviewWeekStartKey < currentWeekMonday) {
        reviewWeekStartKey = shiftDateKey(reviewWeekStartKey, 7);
        renderReviewView();
      }
    });

    if (weeklyMfpCsvInput) {
      weeklyMfpCsvInput.addEventListener('change', (e) =>
        handleMfpCsvImport(e.target.files?.[0], weeklyMfpCsvInput)
      );
    }

    reviewWeeklyCard.addEventListener('click', (e) => {
      const optBtn = e.target.closest('[data-weekly-field] .opt-pill');
      if (!optBtn) return;
      const field = optBtn.closest('[data-weekly-field]').dataset.weeklyField;
      const val = optBtn.dataset.val;
      const wci = getOrCreateWeeklyCheckin(reviewWeekStartKey);
      wci[field] = wci[field] === val ? '' : val;
      saveWeeklyCheckins();
      renderReviewView();
    });

    weeklySundayNoteInput.addEventListener('input', () => {
      const wci = getOrCreateWeeklyCheckin(reviewWeekStartKey);
      wci.note = weeklySundayNoteInput.value;
      saveWeeklyCheckins();
      geminiPromptPreview.textContent = buildWeeklyPrompt(reviewWeekStartKey);
    });

    reviewGoalPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.opt-pill');
      if (!btn) return;
      settings.goal = btn.dataset.goal;
      saveSettings();
      renderReviewView();
    });

    if (reviewBwEditBtn) {
      reviewBwEditBtn.addEventListener('click', () => {
        progressMode = 'bodyweight';
        if (bwLogDate) bwLogDate.value = reviewDateKey;
        const ci = checkins[reviewDateKey];
        if (bwLogInput) {
          bwLogInput.value =
            ci && ci.bodyweight !== null && ci.bodyweight !== undefined && ci.bodyweight !== ''
              ? String(ci.bodyweight)
              : '';
        }
        switchTab('progress');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => bwLogInput && bwLogInput.focus(), 80);
      });
    }

    if (checkinDayTypeControl) {
      checkinDayTypeControl.addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        const ci = getOrCreateCheckin(reviewDateKey);
        ci.isRestDay = btn.dataset.dayType === 'rest';
        saveCheckins();
        renderReviewView();
      });
    }

    if (settingsMfpCsvInput) {
      settingsMfpCsvInput.addEventListener('change', (e) =>
        handleMfpCsvImport(e.target.files?.[0], settingsMfpCsvInput)
      );
    }

    reviewCheckinCard.addEventListener('click', (e) => {
      const jointBtn = e.target.closest('[data-joint]');
      if (jointBtn) {
        const j = jointBtn.dataset.joint;
        const ci = getOrCreateCheckin(reviewDateKey);
        if (!Array.isArray(ci.joints)) ci.joints = [];
        if (j === 'None') {
          ci.joints = ci.joints.includes('None') ? [] : ['None'];
        } else {
          ci.joints = ci.joints.filter((x) => x !== 'None');
          if (ci.joints.includes(j)) {
            ci.joints = ci.joints.filter((x) => x !== j);
          } else {
            ci.joints.push(j);
          }
        }
        saveCheckins();
        renderReviewView();
        return;
      }

      const optBtn = e.target.closest('[data-checkin-field] .opt-pill');
      if (optBtn) {
        const field = optBtn.closest('[data-checkin-field]').dataset.checkinField;
        const val = optBtn.dataset.val;
        const ci = getOrCreateCheckin(reviewDateKey);
        ci[field] = ci[field] === val ? '' : val;
        saveCheckins();
        renderReviewView();
      }
    });

    checkinNoteInput.addEventListener('input', () => {
      const ci = getOrCreateCheckin(reviewDateKey);
      ci.note = checkinNoteInput.value;
      saveCheckins();
      geminiPromptPreview.textContent = buildSingleDayPrompt(reviewDateKey);
    });

    promptLangBtn.addEventListener('click', () => {
      settings.promptLang = settings.promptLang === 'zh' ? 'en' : 'zh';
      saveSettings();
      renderReviewView();
    });

    copyGeminiBtn.addEventListener('click', () => handleCopyForGemini(false));
    copyOpenGeminiBtn.addEventListener('click', () => handleCopyForGemini(true));

    // Edit Modal
    editForm.addEventListener('submit', handleEditSubmit);
    editCloseBtn.addEventListener('click', closeEditModal);
    editDeleteBtn.addEventListener('click', handleDeleteSet);
    editModal.addEventListener('click', (e) => {
      if (e.target === editModal) closeEditModal();
    });

    // Backup Modal
    backupOpenBtn.addEventListener('click', () => backupModal.classList.remove('hidden'));
    backupCloseBtn.addEventListener('click', () => backupModal.classList.add('hidden'));
    backupModal.addEventListener('click', (e) => {
      if (e.target === backupModal) backupModal.classList.add('hidden');
    });
    exportBtn.addEventListener('click', handleExport);
    importInput.addEventListener('change', handleImport);
    clearAllBtn.addEventListener('click', handleClearAll);
    if (checkUpdateBtn) {
      checkUpdateBtn.addEventListener('click', () => checkForUpdates(true));
    }

    // Cloud Auto-Backup Modal & Network Retry Listeners
    if (cloudHeaderBtn) {
      cloudHeaderBtn.addEventListener('click', openCloudModal);
    }
    if (openCloudModalBtn) {
      openCloudModalBtn.addEventListener('click', openCloudModal);
    }
    if (cloudCloseBtn) {
      cloudCloseBtn.addEventListener('click', closeCloudModal);
    }
    if (cloudModal) {
      cloudModal.addEventListener('click', (e) => {
        if (e.target === cloudModal) closeCloudModal();
      });
    }
    if (cloudForm) {
      cloudForm.addEventListener('submit', handleCloudFormSubmit);
    }
    if (cloudRestoreBtn) {
      cloudRestoreBtn.addEventListener('click', restoreBackupFromGitHub);
    }
    if (cloudDisconnectBtn) {
      cloudDisconnectBtn.addEventListener('click', handleCloudDisconnect);
    }
    window.addEventListener('online', () => {
      if (isCloudConfigured() && cloudConfig.pending) {
        pushBackupToGitHub({ manual: false });
      }
    });
  }

  // --- Auto-Update & Service Worker Registration ---
  function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showUpdateOverlay(title, status) {
    if (!updateOverlay) return;
    if (updateOverlayTitle) updateOverlayTitle.textContent = title;
    if (updateOverlayStatus) updateOverlayStatus.textContent = status;
    updateOverlay.classList.remove('hidden');
  }

  async function applyAppUpdate(nextVersionLabel) {
    if (isReloadingForUpdate) return;
    isReloadingForUpdate = true;

    // Close settings modal if open
    backupModal.classList.add('hidden');

    const title = nextVersionLabel
      ? `Updating to ${nextVersionLabel}...`
      : 'Updating IronLog...';
    showUpdateOverlay(title, 'Clearing old cache (your gym logs stay safe)');

    // 1. Unregister all old Service Workers so iOS Safari cannot serve stale cached pages
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Proceed even if unregister fails
    }

    // 2. Delete all Cache Storage buckets (does NOT touch localStorage!)
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Safe to ignore
    }

    // 3. Prime fresh index.html from network & give iOS a moment to flush SW state
    showUpdateOverlay(title, 'Downloading latest version...');
    try {
      await fetch(`./index.html?t=${Date.now()}`, { cache: 'reload' });
    } catch {
      // Ignore if transient
    }

    showUpdateOverlay(title, 'Restarting app in 2 seconds...');
    await waitMs(1200);
    showUpdateOverlay(title, 'Restarting app in 1 second...');
    await waitMs(1000);

    // 4. Hard-navigate with unique query string to bypass iOS standalone PWA memory cache
    const stamp = Date.now();
    const verParam = encodeURIComponent(nextVersionLabel || 'latest');
    window.location.replace(`${window.location.pathname}?updated=${verParam}&t=${stamp}`);
  }

  async function checkForUpdates(manual = false) {
    if (!navigator.onLine) {
      if (manual) showToast("You're offline");
      return;
    }

    const now = Date.now();
    if (!manual && now - lastUpdateCheckAt < 30000) return;
    lastUpdateCheckAt = now;

    if (manual && checkUpdateBtn) {
      checkUpdateBtn.disabled = true;
      checkUpdateBtn.textContent = 'Checking...';
    }

    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.version === 'string' && data.version !== APP_VERSION) {
          await applyAppUpdate(data.version);
          return;
        }
      }

      if (swRegistration) {
        await swRegistration.update();
        if (swRegistration.waiting) {
          await applyAppUpdate();
          return;
        }
      }

      if (manual) {
        showToast(`Up to date (${APP_VERSION})`);
      }
    } catch {
      if (manual) {
        showToast('Could not check updates');
      }
    } finally {
      if (manual && checkUpdateBtn) {
        checkUpdateBtn.disabled = false;
        checkUpdateBtn.textContent = 'Check Now';
      }
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !isReloadingForUpdate) {
          applyAppUpdate();
        }
      });

      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js', { updateViaCache: 'none' })
          .then((reg) => {
            swRegistration = reg;
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
            reg.addEventListener('updatefound', () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                  installing.postMessage({ type: 'SKIP_WAITING' });
                }
              });
            });
          })
          .catch(() => {
            // Safe to ignore if opened via file:// or unsupported context
          });

        // Silent version check on load
        checkForUpdates(false);
      });
    } else {
      window.addEventListener('load', () => checkForUpdates(false));
    }

    // Re-check when returning to the iPhone PWA from background
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates(false);
        maybePromptDailyWeighin();
        if (isCloudConfigured() && cloudConfig.pending && navigator.onLine) {
          pushBackupToGitHub({ manual: false });
        }
      }
    });
  }

  // --- Init ---
  function init() {
    if (appVersionBadge) appVersionBadge.textContent = APP_VERSION;
    if (settingsVersionText) settingsVersionText.textContent = APP_VERSION;
    if (settingsVersionInline) settingsVersionInline.textContent = APP_VERSION;
    applyUnitUI();
    bindEvents();
    updateHeader();
    renderLogView();
    applyUrlSyncParams();
    updateCloudStatusUI();
    if (isCloudConfigured() && cloudConfig.pending && navigator.onLine) {
      pushBackupToGitHub({ manual: false });
    }
    registerServiceWorker();
    setTimeout(() => maybePromptDailyWeighin(), 350);
  }

  init();
})();
