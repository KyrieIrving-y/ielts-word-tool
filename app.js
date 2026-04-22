function load(key, def) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def;
  } catch {
    return def;
  }
}

function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

const TEXT = {
  archiveStatusTitle: '\u5f52\u6863\u72b6\u6001',
  reviewByDayTitle: '\u6309\u5929\u590d\u4e60',
  archiveOverviewTitle: '\u5f52\u6863\u603b\u89c8',
  startReview: '\u5f00\u59cb\u590d\u4e60',
  noArchive: '\u8fd8\u6ca1\u6709\u4efb\u4f55\u5f52\u6863\u3002',
  noReviewRecord: '\u8fd8\u6ca1\u6709\u590d\u4e60\u8bb0\u5f55\u3002',
  reviewThisDay: '\u590d\u4e60\u8fd9\u4e00\u5929',
  todayNoArchive: '\u4eca\u5929\u8fd8\u6ca1\u6709\u5f52\u6863\u3002\u7b2c\u4e00\u6b21\u5f55\u5165\u540e\uff0c\u4f1a\u81ea\u52a8\u521b\u5efa ',
  todayArchivedPrefix: '\u4eca\u5929\u7684\u5355\u8bcd\u5df2\u5f52\u6863\u5230 ',
  todayArchivedMiddle: '\uff0c\u65e5\u671f\u662f ',
  todayArchivedSuffix: '\uff0c\u5f53\u524d\u5171 ',
  todayArchivedWordUnit: ' \u4e2a\u5355\u8bcd\u3002',
  noWordsToday: '\u4eca\u5929\u8fd8\u6ca1\u6709\u5f55\u5165\u5355\u8bcd\u3002',
  matched: '\u5df2\u5339\u914d',
  needFill: '\u5f85\u8865\u5145',
  zhPlaceholder: '\u4e2d\u6587\u91ca\u4e49',
  koPlaceholder: '\u97e9\u6587\u91ca\u4e49',
  save: '\u4fdd\u5b58',
  fillBoth: '\u8bf7\u540c\u65f6\u586b\u5199\u4e2d\u6587\u548c\u97e9\u6587\u91ca\u4e49\u3002',
  selectNoArchive: '\u8fd8\u6ca1\u6709\u5f52\u6863',
  reviewGuide: '\u5148\u53bb\u5f55\u5165\u5355\u8bcd\uff0c\u7cfb\u7edf\u4f1a\u81ea\u52a8\u6309\u7b2c1\u5929\u3001\u7b2c2\u5929\u987a\u5e8f\u5f52\u6863\u3002',
  wordsUnit: '\u4e2a\u5355\u8bcd',
  recentReview: '\u6700\u8fd1\u590d\u4e60\uff1a',
  accuracy: '\u6b63\u786e\u7387',
  idleReviewPrefix: '\u8fd9\u4e00\u5929\u53ef\u590d\u4e60 ',
  canNotReview: '\u8fd9\u4e00\u5929\u8fd8\u6ca1\u6709\u53ef\u590d\u4e60\u7684\u5355\u8bcd\uff0c\u8bf7\u5148\u5f55\u5165\u6216\u8865\u5168\u91ca\u4e49\u3002',
  correct: '\u56de\u7b54\u6b63\u786e',
  wrong: '\u56de\u7b54\u9519\u8bef',
  reviewDoneSuffix: ' \u590d\u4e60\u5b8c\u6210',
  resultPrefix: '\u7b54\u5bf9 ',
  totalPrefix: ' / \u5171 ',
  wrongWordsPrefix: '\u9519\u9898\uff1a',
  retryWrong: '\u518d\u7ec3\u9519\u9898',
  allCorrect: '\u8fd9\u4e00\u8f6e\u5168\u90e8\u7b54\u5bf9\u3002',
  viewStats: '\u67e5\u770b\u7edf\u8ba1',
  wrongBookEmpty: '\u8fd8\u6ca1\u6709\u9519\u9898\u8bb0\u5f55\u3002',
  latestReviewAccuracy: '\u6700\u8fd1\u4e00\u6b21\u590d\u4e60\u6b63\u786e\u7387 ',
  dayPrefix: '\u7b2c',
  daySuffix: '\u5929',
  unarchived: '\u672a\u5f52\u6863',
  notReviewed: '\u8fd8\u6ca1\u6709\u590d\u4e60\u8bb0\u5f55',
  reviewProgressSep: ' \u00b7 ',
};

const importedDict = window.IMPORTED_DICT || {};
const savedDictionary = load('dictionary', {});
let dictionary = { ...BUILTIN_DICT, ...importedDict, ...savedDictionary };
let dailyLists = load('dailyLists', {});
let reviewStats = load('reviewStats', {});
let wrongBook = load('wrongBook', {});
let dayOrder = load('dayOrder', []);

const today = new Date().toISOString().slice(0, 10);
let selectedReviewDate = today;

let session = {
  queue: [],
  idx: 0,
  correct: 0,
  wrong: 0,
  wrongWords: [],
  mode: 'idle',
  reviewDate: today,
};

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function normalizeWord(word) {
  return word.trim().toLowerCase().replace(/[^a-z0-9\-'%/. ]/g, '').replace(/\s+/g, ' ').trim();
}

function getWordDomKey(word) {
  return encodeURIComponent(word);
}

function getArchiveDates() {
  const known = new Set();
  const ordered = [];

  dayOrder.forEach(date => {
    if (dailyLists[date] && !known.has(date)) {
      known.add(date);
      ordered.push(date);
    }
  });

  Object.keys(dailyLists).sort().forEach(date => {
    if (!known.has(date)) {
      known.add(date);
      ordered.push(date);
    }
  });

  return ordered;
}

function syncDayOrder() {
  dayOrder = getArchiveDates();
  save('dayOrder', dayOrder);
}

function ensureArchiveForDate(date) {
  if (!dailyLists[date]) {
    dailyLists[date] = [];
  }
  if (!dayOrder.includes(date)) {
    dayOrder.push(date);
    save('dayOrder', dayOrder);
  }
}

function getWordsByDate(date) {
  return dailyLists[date] || [];
}

function getDayNumber(date) {
  const index = getArchiveDates().indexOf(date);
  return index >= 0 ? index + 1 : null;
}

function getDayLabel(date) {
  const number = getDayNumber(date);
  return number ? `${TEXT.dayPrefix}${number}${TEXT.daySuffix}` : TEXT.unarchived;
}

function getLatestArchiveDate() {
  const dates = getArchiveDates();
  return dates[dates.length - 1] || today;
}

function buildQueue(date) {
  return shuffle(getWordsByDate(date).filter(word => dictionary[word]));
}

function getDistractors(correctWord, count) {
  const pool = Object.keys(dictionary).filter(word => word !== correctWord);
  return shuffle(pool).slice(0, count);
}

function ensureEnhancedLayout() {
  const inputPage = document.getElementById('page-input');
  const reviewPage = document.getElementById('page-review');
  const statsPage = document.getElementById('page-stats');

  if (inputPage && !document.getElementById('archive-summary-card')) {
    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'archive-summary-card';
    card.innerHTML = `
      <h2>${TEXT.archiveStatusTitle}</h2>
      <div id="archive-summary" class="archive-summary"></div>
      <div id="archive-list" class="archive-list" style="margin-top:12px"></div>
    `;
    inputPage.appendChild(card);
  }

  if (reviewPage && !document.getElementById('review-day-card')) {
    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'review-day-card';
    card.innerHTML = `
      <h2>${TEXT.reviewByDayTitle}</h2>
      <div class="review-toolbar">
        <select id="review-day-select"></select>
        <button class="btn btn-primary" onclick="startReview()">${TEXT.startReview}</button>
      </div>
      <div id="review-day-meta" class="review-day-meta"></div>
    `;
    reviewPage.insertBefore(card, reviewPage.firstChild);
  }

  if (statsPage && !document.getElementById('archive-overview-card')) {
    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'archive-overview-card';
    card.innerHTML = `
      <h2>${TEXT.archiveOverviewTitle}</h2>
      <div id="stat-archive-list" class="archive-list"></div>
    `;
    statsPage.appendChild(card);
  }
}

function showPage(id) {
  document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(button => button.classList.remove('active'));
  document.getElementById(`page-${id}`).classList.add('active');
  document.getElementById(`nav-${id}`).classList.add('active');

  if (id === 'input') renderInputPage();
  if (id === 'review') renderReviewPage();
  if (id === 'stats') renderStatsPage();
}

function jumpToReview(date) {
  selectedReviewDate = date;
  session.mode = 'idle';
  showPage('review');
}

function renderArchiveSummary() {
  const summary = document.getElementById('archive-summary');
  if (!summary) return;

  const archiveDates = getArchiveDates();
  const count = getWordsByDate(today).length;

  if (!count) {
    summary.innerHTML = `${TEXT.todayNoArchive}<strong>${TEXT.dayPrefix}${archiveDates.length + 1}${TEXT.daySuffix}</strong>\u3002`;
    return;
  }

  summary.innerHTML = `${TEXT.todayArchivedPrefix}<strong>${getDayLabel(today)}</strong>${TEXT.todayArchivedMiddle}<strong>${today}</strong>${TEXT.todayArchivedSuffix}<strong>${count}</strong>${TEXT.todayArchivedWordUnit}`;
}

function renderArchiveList(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const archiveDates = getArchiveDates();
  if (!archiveDates.length) {
    container.innerHTML = `<p style="color:#aaa;font-size:13px;">${TEXT.noArchive}</p>`;
    return;
  }

  container.innerHTML = archiveDates.map(date => {
    const stat = reviewStats[date];
    const statText = stat
      ? `${TEXT.recentReview}${stat.correct}/${stat.total}\uff0c${TEXT.accuracy} ${stat.accuracy}%`
      : TEXT.notReviewed;

    return `
      <div class="archive-item">
        <div class="archive-main">
          <div class="archive-title">${getDayLabel(date)}</div>
          <div class="archive-meta">${date}${TEXT.reviewProgressSep}${getWordsByDate(date).length} ${TEXT.wordsUnit}${TEXT.reviewProgressSep}${statText}</div>
        </div>
        <div class="archive-actions">
          <button class="btn btn-primary" onclick="jumpToReview('${date}')">${TEXT.reviewThisDay}</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderInputPage() {
  renderArchiveSummary();
  renderWordList();
  renderArchiveList('archive-list');
}

function addWords() {
  const raw = document.getElementById('word-input').value;
  const words = raw.split('\n').map(normalizeWord).filter(Boolean);

  if (!words.length) return;

  ensureArchiveForDate(today);

  const existing = new Set(getWordsByDate(today));
  words.forEach(word => existing.add(word));
  dailyLists[today] = [...existing];

  save('dailyLists', dailyLists);
  syncDayOrder();

  selectedReviewDate = today;
  document.getElementById('word-input').value = '';
  renderInputPage();
}

function renderWordList() {
  const list = getWordsByDate(today);
  const container = document.getElementById('today-word-list');
  const countNode = document.getElementById('today-count');

  if (countNode) {
    countNode.textContent = list.length;
  }

  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<p style="color:#aaa;font-size:13px;">${TEXT.noWordsToday}</p>`;
    return;
  }

  container.innerHTML = list.map(word => {
    const entry = dictionary[word];
    const safeWord = escapeHtml(word);
    const wordKey = getWordDomKey(word);

    if (entry) {
      return `
        <div class="word-item">
          <span class="word-en">${safeWord}</span>
          <span class="word-zh">${escapeHtml(entry.zh)}</span>
          <span class="word-ko">${escapeHtml(entry.ko)}</span>
          <span class="badge badge-ok">${TEXT.matched}</span>
        </div>
      `;
    }

    return `
      <div class="word-item">
        <span class="word-en">${safeWord}</span>
        <span class="badge badge-miss">${TEXT.needFill}</span>
        <div class="manual-fill" style="width:100%">
          <input id="zh-${wordKey}" placeholder="${TEXT.zhPlaceholder}" />
          <input id="ko-${wordKey}" placeholder="${TEXT.koPlaceholder}" />
          <button class="btn btn-warning" onclick="saveManual('${wordKey}')">${TEXT.save}</button>
        </div>
      </div>
    `;
  }).join('');
}

function saveManual(wordKey) {
  const word = decodeURIComponent(wordKey);
  const zh = document.getElementById(`zh-${wordKey}`).value.trim();
  const ko = document.getElementById(`ko-${wordKey}`).value.trim();

  if (!zh || !ko) {
    alert(TEXT.fillBoth);
    return;
  }

  dictionary[word] = { zh, ko };
  save('dictionary', dictionary);
  renderWordList();
}

function renderReviewSelector() {
  const select = document.getElementById('review-day-select');
  const meta = document.getElementById('review-day-meta');
  if (!select || !meta) return;

  const archiveDates = getArchiveDates();
  if (!archiveDates.length) {
    select.innerHTML = `<option value="">${TEXT.selectNoArchive}</option>`;
    meta.textContent = TEXT.reviewGuide;
    return;
  }

  if (!archiveDates.includes(selectedReviewDate)) {
    selectedReviewDate = archiveDates[archiveDates.length - 1];
  }

  select.innerHTML = archiveDates.map(date => {
    const selected = date === selectedReviewDate ? 'selected' : '';
    return `<option value="${date}" ${selected}>${getDayLabel(date)}${TEXT.reviewProgressSep}${date}${TEXT.reviewProgressSep}${getWordsByDate(date).length}${TEXT.wordsUnit}</option>`;
  }).join('');

  select.onchange = event => {
    selectedReviewDate = event.target.value;
    session.mode = 'idle';
    showReviewIdle();
  };

  const stat = reviewStats[selectedReviewDate];
  meta.textContent = stat
    ? `${getDayLabel(selectedReviewDate)}${TEXT.latestReviewAccuracy}${stat.accuracy}%\u3002`
    : `${getDayLabel(selectedReviewDate)} ${TEXT.notReviewed}\u3002`;
}

function renderReviewPage() {
  renderReviewSelector();

  if (session.mode === 'idle' || session.mode === 'done') {
    showReviewIdle();
    return;
  }

  if (session.reviewDate !== selectedReviewDate) {
    session.mode = 'idle';
    showReviewIdle();
    return;
  }

  showQuestion();
}

function showReviewIdle() {
  const idle = document.getElementById('review-idle');
  const quiz = document.getElementById('review-quiz');
  const count = document.getElementById('idle-count');

  if (idle) idle.style.display = 'block';
  if (quiz) quiz.style.display = 'none';
  if (count) count.textContent = buildQueue(selectedReviewDate).length;
}

function startReview() {
  const queue = buildQueue(selectedReviewDate);
  if (!queue.length) {
    alert(TEXT.canNotReview);
    return;
  }

  session = {
    queue,
    idx: 0,
    correct: 0,
    wrong: 0,
    wrongWords: [],
    mode: 'quiz',
    reviewDate: selectedReviewDate,
  };

  const idle = document.getElementById('review-idle');
  const quiz = document.getElementById('review-quiz');
  if (idle) idle.style.display = 'none';
  if (quiz) quiz.style.display = 'block';
  showQuestion();
}

function startRetry() {
  const retryWords = [...session.wrongWords];
  if (!retryWords.length) return;

  session = {
    queue: shuffle(retryWords),
    idx: 0,
    correct: 0,
    wrong: 0,
    wrongWords: [],
    mode: 'retry',
    reviewDate: selectedReviewDate,
  };

  showQuestion();
}

function showQuestion() {
  if (session.idx >= session.queue.length) {
    endRound();
    return;
  }

  const word = session.queue[session.idx];
  const entry = dictionary[word];
  const total = session.queue.length;

  document.getElementById('question-word').textContent = word;
  document.getElementById('progress-text').textContent = `${getDayLabel(session.reviewDate)}${TEXT.reviewProgressSep}${session.idx + 1} / ${total}`;
  document.getElementById('progress-bar').style.width = `${(session.idx / total) * 100}%`;
  document.getElementById('feedback-msg').textContent = '';
  document.getElementById('feedback-msg').className = '';

  const correctLabel = `${entry.ko}\n${entry.zh}`;
  const distractors = getDistractors(word, 3).map(item => `${dictionary[item].ko}\n${dictionary[item].zh}`);
  const options = shuffle([correctLabel, ...distractors]);

  document.getElementById('options-grid').innerHTML = options.map(option => {
    const isCorrect = option === correctLabel;
    return `<button class="option-btn" onclick="answer(this, ${isCorrect})">${escapeHtml(option).replace('\n', '<br>')}</button>`;
  }).join('');
}

function answer(button, isCorrect) {
  document.querySelectorAll('.option-btn').forEach(option => {
    option.disabled = true;
  });

  const word = session.queue[session.idx];
  if (isCorrect) {
    button.classList.add('correct');
    session.correct += 1;
    document.getElementById('feedback-msg').textContent = TEXT.correct;
    document.getElementById('feedback-msg').className = 'msg-correct';
  } else {
    button.classList.add('wrong');
    session.wrong += 1;
    session.wrongWords.push(word);
    wrongBook[word] = (wrongBook[word] || 0) + 1;
    save('wrongBook', wrongBook);

    const answerEntry = dictionary[word];
    document.querySelectorAll('.option-btn').forEach(option => {
      if (option.innerText.includes(answerEntry.ko) && option.innerText.includes(answerEntry.zh)) {
        option.classList.add('correct');
      }
    });

    document.getElementById('feedback-msg').textContent = TEXT.wrong;
    document.getElementById('feedback-msg').className = 'msg-wrong';
  }

  session.idx += 1;
  setTimeout(showQuestion, 900);
}

function endRound() {
  const total = session.correct + session.wrong;
  const accuracy = total ? Math.round(session.correct / total * 100) : 0;

  if (session.mode === 'quiz') {
    reviewStats[session.reviewDate] = {
      total,
      correct: session.correct,
      wrong: session.wrong,
      accuracy,
      wrongWords: session.wrongWords,
      reviewedAt: new Date().toISOString(),
    };
    save('reviewStats', reviewStats);
  }

  const hasWrong = session.wrongWords.length > 0;
  document.getElementById('options-grid').innerHTML = `
    <div style="grid-column:1/-1;text-align:center;padding:10px 0">
      <div style="font-size:22px;font-weight:bold;margin-bottom:8px">${getDayLabel(session.reviewDate)}${TEXT.reviewDoneSuffix}</div>
      <div style="font-size:16px;margin-bottom:4px">${TEXT.resultPrefix}${session.correct}${TEXT.totalPrefix}${total}\uff0c${TEXT.accuracy} ${accuracy}%</div>
      ${hasWrong ? `<div style="margin:8px 0;color:#dc3545">${TEXT.wrongWordsPrefix}${escapeHtml(session.wrongWords.join('\u3001'))}</div><button class="btn btn-warning" onclick="startRetry()" style="margin-right:8px">${TEXT.retryWrong}</button>` : `<div style="color:#28a745;margin:8px 0">${TEXT.allCorrect}</div>`}
      <button class="btn btn-primary" onclick="showPage('stats')">${TEXT.viewStats}</button>
    </div>
  `;

  document.getElementById('question-word').textContent = '';
  document.getElementById('progress-text').textContent = '';
  document.getElementById('progress-bar').style.width = '100%';
  document.getElementById('feedback-msg').textContent = '';
  session.mode = 'done';
}

function renderStatsPage() {
  const latestDate = getLatestArchiveDate();
  const stat = reviewStats[latestDate];

  const total = document.getElementById('stat-total');
  const correct = document.getElementById('stat-correct');
  const wrong = document.getElementById('stat-wrong');
  const acc = document.getElementById('stat-acc');

  if (total) total.textContent = stat ? stat.total : '-';
  if (correct) correct.textContent = stat ? stat.correct : '-';
  if (wrong) wrong.textContent = stat ? stat.wrong : '-';
  if (acc) acc.textContent = stat ? `${stat.accuracy}%` : '-';

  const wrongList = document.getElementById('wrong-book-list');
  const wrongEntries = Object.entries(wrongBook).sort((a, b) => b[1] - a[1]);
  if (wrongList) {
    if (!wrongEntries.length) {
      wrongList.innerHTML = `<li style="color:#aaa;font-size:13px">${TEXT.wrongBookEmpty}</li>`;
    } else {
      wrongList.innerHTML = wrongEntries.map(([word, count]) => {
        const entry = dictionary[word] || { zh: '?', ko: '?' };
        return `<li><span class="word-en">${escapeHtml(word)}</span><span class="word-zh">${escapeHtml(entry.zh)}</span><span class="word-ko">${escapeHtml(entry.ko)}</span><span class="wrong-count">x${count}</span></li>`;
      }).join('');
    }
  }

  const history = document.getElementById('history-list');
  const reviewedDates = getArchiveDates().filter(date => reviewStats[date]);
  if (history) {
    if (!reviewedDates.length) {
      history.innerHTML = `<p style="color:#aaa;font-size:13px">${TEXT.noReviewRecord}</p>`;
    } else {
      history.innerHTML = reviewedDates.slice().reverse().map(date => {
        const item = reviewStats[date];
        return `<div class="history-item"><span>${getDayLabel(date)}${TEXT.reviewProgressSep}${date}</span><span>${item.correct}/${item.total}${TEXT.reviewProgressSep}${item.accuracy}%</span></div>`;
      }).join('');
    }
  }

  renderArchiveList('stat-archive-list');
}

ensureEnhancedLayout();
syncDayOrder();
if (!getArchiveDates().includes(selectedReviewDate)) {
  selectedReviewDate = getLatestArchiveDate();
}
showPage('input');
