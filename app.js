/* KTC4 2단계 리뷰 아카이브
   모션 원칙: 현재 값에서 시작하고, 손가락 속도를 이어받고, 언제든 가로챌 수 있게. */

const ME = 'bgc8214';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const num = n => n.toLocaleString('ko-KR');
const esc = s => (s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 스프링 : 고정 duration 대신 현재 값에서 이어간다 ───────── */
function spring(from, to, { damping = 1, response = 0.4, velocity = 0 } = {}, onFrame, onRest) {
  if (reduced) { onFrame(to); onRest && onRest(); return () => {}; }
  const w = (2 * Math.PI) / response;       // 자연 진동수
  const z = damping;
  let x = from, v = velocity, raf = 0, last = performance.now();
  const step = now => {
    let dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    // 임계감쇠/저감쇠 모두 처리하는 반암시적 적분
    const a = -w * w * (x - to) - 2 * z * w * v;
    v += a * dt;
    x += v * dt;
    if (Math.abs(x - to) < 0.3 && Math.abs(v) < 0.6) { onFrame(to); onRest && onRest(); return; }
    onFrame(x);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
// 던진 손가락이 어디서 멈출지 (Apple의 지수 감쇠식)
const project = (v, d = 0.998) => (v / 1000) * d / (1 - d);

/* ── 데이터 : 서버 없이 열리도록 <script>로 싣는다 ──────── */
const DATA = { mentors: null, topics: null, teams: null, timeline: null, cases: null, concepts: null,
  course: null, weeks: null, voice: null };
const GLOBALS = { mentors: 'KTC4_MENTORS', topics: 'KTC4_TOPICS', teams: 'KTC4_TEAMS', timeline: 'KTC4_TIMELINE',
  cases: 'KTC4_CASES', concepts: 'KTC4_CONCEPTS', course: 'KTC4_COURSE', weeks: 'KTC4_WEEKS', voice: 'KTC4_VOICE' };
const pending = {};
function load(key) {
  if (DATA[key]) return Promise.resolve(DATA[key]);
  const g = GLOBALS[key];
  if (window[g]) return Promise.resolve(DATA[key] = window[g]);
  return pending[key] ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = `data/${key}.js`;
    s.onload = () => res(DATA[key] = window[g]);
    s.onerror = () => rej(new Error(`${key} 데이터를 불러오지 못했습니다`));
    document.head.appendChild(s);
  });
}

/* ── 내비 ───────────────────────────────────────── */
const nav = $('#nav');
addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 6), { passive: true });

function go(view) {
  $$('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.view === view)));
  $$('.view').forEach(v => v.classList.toggle('on', v.id === `view-${view}`));
  if (location.hash.slice(1) !== view) history.replaceState(null, '', `#${view}`);
  scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  ({ home: renderHome, weeks: renderWeeks, voice: renderVoice, cases: renderCases,
     concepts: renderConcepts, mentors: renderMentors, teams: renderTeams }[view] || (() => {}))();
}
$$('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));


/* ── 사례 교재 ──────────────────────────────────── */
let caseTopic = 'all';
async function renderCases() {
  $('#myStudyCases').innerHTML = Object.entries(window.REVIEW_STUDY).filter(([,study]) => study.own.length).map(([id,s]) =>
    '<details class="concept"><summary><div class="c-main"><div class="c-name">'+esc(s.name)+'</div><div class="c-one">'+esc(s.own[0].excerpt)+'</div></div></summary><div class="c-body">'+studyComparison(s)+conceptReferences(id)+'</div></details>').join('');
  const cases = await load('cases');
  const { topicLabels } = await load('mentors');
  const fb = $('#caseFilters');
  if (!fb.children.length) {
    const used = [...new Set(cases.map(c => c.topic))];
    fb.innerHTML = [['all', `전체 ${cases.length}`],
      ...used.map(k => [k, topicLabels[k] || k])]
      .map(([k, l]) => `<button class="fbtn" data-c="${k}" aria-pressed="${k === caseTopic}">${l}</button>`).join('');
    $$('#caseFilters .fbtn').forEach(b => b.addEventListener('click', () => {
      caseTopic = b.dataset.c;
      $$('#caseFilters .fbtn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintCases();
    }));
  }
  paintCases();
}

function paintCases() {
  const cases = DATA.cases, { topicLabels } = DATA.mentors;
  const list = caseTopic === 'all' ? cases : cases.filter(c => c.topic === caseTopic);
  const sec = (label, body, cls = '') => body
    ? `<div class="block ${cls}"><h3>${label}</h3><p>${esc(body)}</p></div>` : '';

  $('#caseList').innerHTML = list.map((c, i) => `
    <article class="case" id="case-${c.id}">
      <div class="case-head">
        <div class="case-no">
          <span>사례 ${String(i + 1).padStart(2, '0')}</span>
          <span class="chip t" style="--c:var(--t-${c.topic})">${topicLabels[c.topic] || c.topic}</span>
          <span class="chip">${esc(c.level || '')}</span>
        </div>
        <h2>${esc(c.title)}</h2>
        <p class="one">${esc(c.oneLine)}</p>
        <div class="case-meta">
          <span>${esc(c.team)} · PR #${c.pr} · ${c.date}</span>
          ${c.where ? `<span>${esc(c.where)}</span>` : ''}
          <span>멘토 ${esc(c.mentor)} · ${c.turns}턴</span>
          <a href="${c.url}" target="_blank" rel="noopener">원문 ↗</a>
        </div>
      </div>
      ${sec('상황', c.situation)}
      ${sec('무엇이 문제였나', c.problem, 'key')}
      ${sec('멘토가 짚은 것', c.mentorPoint)}
      ${c.catch ? sec('눈여겨볼 지점', c.catch) : ''}
      ${c.quotes?.length ? `<div class="block"><h3>원문에서</h3>${c.quotes.map(q => `
        <blockquote class="q" style="--qc:${q.isMentor ? 'var(--accent)' : 'var(--muted)'}">
          <span class="qw">${esc(q.who)}${q.isMentor ? ' · 멘토' : ' · 학생'}</span>
          <p>${esc(q.text)}</p></blockquote>`).join('')}</div>` : ''}
      ${sec('어떻게 됐나', c.resolution)}
      ${caseReferences(c.id)}
      ${c.lessons?.length ? `<div class="block"><h3>배울 점</h3>
        <ul class="lessons">${c.lessons.map(l => `<li><span>${esc(l)}</span></li>`).join('')}</ul></div>` : ''}
      ${c.forMentors ? `<div class="formentor"><h3>리뷰하는 입장에서</h3><p>${esc(c.forMentors)}</p></div>` : ''}
    </article>`).join('');
}



/* ── 홈 : 16주 ───────────────────────────────────── */
const TAGLBL = { run:'직접 돌려봄', ask:'되묻기', praise:'칭찬', admit:'자기 정정',
                 spec:'계약·스펙 대조', next:'다음 주차 연결', link:'참고 링크', code:'코드 예시' };

async function renderHome() {
  const C = await load('course'), W = await load('weeks');
  const all = [...W.p1.map(w => ({ ...w, ph: 1 })), ...W.p2.map(w => ({ ...w, ph: 2 }))];
  const c1 = W.p1.reduce((s, w) => s + w.chars, 0), c2 = W.p2.reduce((s, w) => s + w.chars, 0);
  const prs = W.p1.reduce((s, w) => s + w.students.length, 0) + W.p2.length;
  const inl = W.p1.reduce((s, w) => s + w.inlineCount, 0) + W.p2.reduce((s, w) => s + w.inline.length, 0);

  $('#homeStats').innerHTML = [
    ['기간', 16, '주', '1단계 6주 + 2단계 10주'],
    ['리뷰한 PR', prs, '건', '1단계 30 · 2단계 9'],
    ['내가 쓴 글', Math.round((c1 + c2) / 1000), '천 자', `1단계 ${(c1/1000).toFixed(0)}k · 2단계 ${(c2/1000).toFixed(0)}k`],
    ['인라인 코멘트', inl, '건', '코드 줄에 직접'],
  ].map(([k, v, u, n]) => `<div class="card stat">
      <div class="k">${k}</div><div class="v">${num(v)}<span class="u">${u}</span></div><div class="n">${n}</div>
    </div>`).join('');

  const max = Math.max(...all.map(w => w.chars));
  $('#timeline').innerHTML = all.map(w => {
    const t = w.ph === 1 ? w.title : (w.title || '').replace(/ 개발 내용.*/, '');
    const sub = w.ph === 1 ? w.topic : `PR #${w.pr}`;
    return `<button class="tl" data-ph="${w.ph}" data-n="${w.n}" style="--c:var(--ph${w.ph})">
      <span class="tl-w">${w.ph === 1 ? '1단계' : '2단계'} ${w.n}주</span>
      <span class="tl-t">${esc(t)}</span>
      <span class="tl-bar"><i style="width:${Math.max(4, 100 * w.chars / max)}%"></i></span>
      <span class="tl-n">${num(w.chars)}자</span>
      <span class="tl-s">${esc(sub)}</span>
    </button>`;
  }).join('');
  $$('#timeline .tl').forEach(b => b.addEventListener('click', () => {
    curPhase = +b.dataset.ph; curWeek = +b.dataset.n; go('weeks');
  }));

  $('#phaseCards').innerHTML = [
    [1, C.phase1.name, C.phase1.span, C.phase1.what,
     [['PR', 30], ['내 글', `${(c1/1000).toFixed(0)}천 자`], ['주당 학생', '5명'], ['리듬', '변경요청 → 반영 → 컨펌']]],
    [2, C.phase2.name, C.phase2.span, C.phase2.what,
     [['PR', 9], ['내 글', `${(c2/1000).toFixed(0)}천 자`], ['담당', '1팀'], ['끝', '심사표 100점']]],
  ].map(([ph, name, span, what, kv]) => `<div class="card phase" style="--c:var(--ph${ph})">
      <div class="ph-no">${ph}단계</div>
      <div class="ph-name">${esc(name)}</div>
      <div class="ph-span">${esc(span)}</div>
      <p class="ph-what">${esc(what)}</p>
      <dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    </div>`).join('');

  $('#homeGuide').innerHTML = [
    ['주차별', '과제가 뭘 요구했고 내가 뭐라 했는지를 한 주씩. 내년에 가장 많이 펼칠 곳입니다.', 'weeks'],
    ['내 리뷰 사전', '"크래시를 봤을 때" "칭찬할 때" 같은 상황별로 내가 쓴 실제 문장.', 'voice'],
    ['개념 사전', '리뷰에 나온 기술 개념 29개 — 코드·그림·공식 문서 링크.', 'concepts'],
  ].map(([t, d, v]) => `<button class="card guide" data-go="${v}">
      <div class="g-t">${t} →</div><p>${esc(d)}</p></button>`).join('');
  $$('#homeGuide .guide').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
}

/* ── 주차별 ──────────────────────────────────────── */
let curPhase = 1, curWeek = 1, curStudent = 0;

async function renderWeeks() {
  const C = await load('course'), W = await load('weeks');
  const list = [...W.p1.map(w => ({ ph: 1, n: w.n })), ...W.p2.map(w => ({ ph: 2, n: w.n }))];
  $('#weekBar').innerHTML = list.map(x => {
    const on = x.ph === curPhase && x.n === curWeek;
    return `<button class="wk ${on ? 'on' : ''}" data-ph="${x.ph}" data-n="${x.n}"
      style="--c:var(--ph${x.ph})"><b>${x.ph}-${x.n}</b></button>`;
  }).join('');
  $$('#weekBar .wk').forEach(b => b.addEventListener('click', () => {
    curPhase = +b.dataset.ph; curWeek = +b.dataset.n; curStudent = 0; renderWeeks();
    $('#weekBody').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }));
  curPhase === 1 ? paintWeek1(C, W) : paintWeek2(C, W);
}

function tagChips(tags) {
  return (tags || []).map(t => `<span class="tg tg-${t}">${TAGLBL[t] || t}</span>`).join('');
}
function reviewBlock(items, label) {
  if (!items.length) return '';
  return `<div class="block"><h3>${label} ${items.length}건</h3>
    <div class="revs">${items.map(r => `
      <article class="rev ${r.kind}">
        <header>
          ${r.state ? `<span class="st st-${r.state}">${r.state === 'CHANGES_REQUESTED' ? '변경 요청'
            : r.state === 'APPROVED' ? '승인' : '코멘트'}</span>` : '<span class="st st-INLINE">인라인</span>'}
          ${r.path ? `<code class="loc">${esc(r.path)}${r.line ? ':' + r.line : ''}</code>` : ''}
          <span class="at">${esc(r.at || '')}</span>
          <span class="tags">${tagChips(r.tags)}</span>
        </header>
        <div class="rv-body">${esc(r.body)}</div>
      </article>`).join('')}</div></div>`;
}

function paintWeek1(C, W) {
  const def = C.phase1.weeks.find(x => x.n === curWeek);
  const dat = W.p1.find(x => x.n === curWeek);
  if (!def || !dat) { $('#weekBody').innerHTML = '<div class="card">자료 없음</div>'; return; }
  const st = dat.students[Math.min(curStudent, dat.students.length - 1)];

  $('#weekBody').innerHTML = `
    <div class="wk-head" style="--c:var(--ph1)">
      <div class="wk-eyebrow">1단계 · ${def.school} · ${def.n}주차</div>
      <h2>${esc(def.title)}</h2>
      <p class="wk-topic">${esc(def.topic)}</p>
      <div class="wk-links">
        <a href="${def.doc}" target="_blank" rel="noopener">강의 ↗</a>
        <a href="${def.code}" target="_blank" rel="noopener">기준 구현 ↗</a>
        <code>${esc(def.file)}</code>
      </div>
    </div>

    <div class="grid g2">
      <div class="card">
        <div class="eyebrow" style="margin-bottom:9px">메인 과제</div>
        <p class="md">${md(def.main)}</p>
        ${def.extra ? `<div class="eyebrow" style="margin:16px 0 9px">추가 과제</div><p class="md">${md(def.extra)}</p>` : ''}
        ${def.note ? `<div class="note">${md(def.note)}</div>` : ''}
      </div>
      <div class="card">
        <div class="eyebrow" style="margin-bottom:9px">멘토가 꼭 봐야 할 것</div>
        <table class="mini-t"><tbody>
          ${def.checks.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
        </tbody></table>
      </div>
    </div>

    <div class="grid g2" style="margin-top:14px">
      <div class="card">
        <div class="eyebrow" style="margin-bottom:9px">자주 나는 오류</div>
        <ul class="signs">${def.bugs.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
      </div>
      <div class="card">
        <div class="eyebrow" style="margin-bottom:9px">최종 컨펌 기준</div>
        <ul class="lessons">${def.confirm.map(b => `<li><span>${esc(b)}</span></li>`).join('')}</ul>
      </div>
    </div>

    <h2 class="sec">학생 ${dat.students.length}명 · 내 글 ${num(dat.chars)}자</h2>
    <p class="sub">모두 변경 요청을 거쳐 컨펌됐습니다. 학생을 눌러 그 PR의 리뷰 전문을 봅니다.</p>
    <div class="stu-tabs">
      ${dat.students.map((s, i) => `<button class="stu ${i === Math.min(curStudent, dat.students.length-1) ? 'on' : ''}" data-i="${i}">
        <b>${esc(s.student)}</b><span>#${s.pr}</span>
        <small>${num(s.chars)}자 · 변경요청 ${s.rounds}회</small></button>`).join('')}
    </div>

    <div class="card stu-detail">
      <div class="sd-head">
        <div>
          <div class="sd-title">${esc(st.title)}</div>
          <div class="sd-meta">${esc(st.student)} · #${st.pr} · ${st.date} ·
            파일 ${st.files} (+${st.add}/-${st.del}) ·
            <a href="${st.url}" target="_blank" rel="noopener">GitHub ↗</a></div>
        </div>
      </div>
      ${st.body ? `<details class="fold"><summary>학생이 쓴 PR 본문</summary><div class="rv-body">${esc(st.body)}</div></details>` : ''}
      ${reviewBlock(st.reviews, '내 리뷰 본문')}
      ${reviewBlock(st.inline, '내 인라인 코멘트')}
      ${st.replies.length ? `<div class="block"><h3>학생 답변 ${st.replies.length}건</h3>
        <div class="revs">${st.replies.map(r => `<article class="rev reply">
          <header><span class="st st-REPLY">학생</span><span class="at">${esc(r.at)}</span></header>
          <div class="rv-body">${esc(r.body)}</div></article>`).join('')}</div></div>` : ''}
    </div>`;

  $$('.stu').forEach(b => b.addEventListener('click', () => {
    curStudent = +b.dataset.i; paintWeek1(C, W);
  }));
}

function paintWeek2(C, W) {
  const dat = W.p2.find(x => x.n === curWeek);
  const def = C.phase2.weeks.find(x => x.n === curWeek);
  if (!dat) {
    $('#weekBody').innerHTML = `<div class="wk-head" style="--c:var(--ph2)">
      <div class="wk-eyebrow">2단계 · ${curWeek}주차</div><h2>${esc(def?.title || '')}</h2>
      <p class="wk-topic">이 주차에는 제 리뷰 기록이 없습니다 (최종 제출 주차).</p></div>`;
    return;
  }
  $('#weekBody').innerHTML = `
    <div class="wk-head" style="--c:var(--ph2)">
      <div class="wk-eyebrow">2단계 · 경북대 1팀 Gitory · ${dat.n}주차</div>
      <h2>${esc(dat.title)}</h2>
      <p class="wk-topic">${dat.date} · PR #${dat.pr} · 변경 요청 ${dat.rounds}회 → 승인 · 내 글 ${num(dat.chars)}자</p>
      <div class="wk-links"><a href="${dat.url}" target="_blank" rel="noopener">GitHub ↗</a></div>
    </div>
    <div class="card">
      ${dat.body ? `<details class="fold"><summary>팀이 쓴 PR 본문</summary><div class="rv-body">${esc(dat.body)}</div></details>` : ''}
      ${reviewBlock(dat.reviews, '내 리뷰 본문')}
      ${reviewBlock(dat.inline, '내 인라인 코멘트')}
    </div>`;
}

/* ── 내 리뷰 사전 ────────────────────────────────── */
let curTag = 'run';
async function renderVoice() {
  const V = await load('voice');
  const fb = $('#voiceFilters');
  if (!fb.children.length) {
    fb.innerHTML = Object.keys(TAGLBL).filter(k => (V[k] || []).length)
      .map(k => `<button class="fbtn" data-v="${k}" aria-pressed="${k === curTag}">${TAGLBL[k]} <span style="color:var(--faint)">${(V[k]||[]).length}</span></button>`).join('');
    $$('#voiceFilters .fbtn').forEach(b => b.addEventListener('click', () => {
      curTag = b.dataset.v;
      $$('#voiceFilters .fbtn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintVoice();
    }));
  }
  paintVoice();
}
const VOICE_NOTE = {
  run: '추측 대신 직접 실행해 보고 쓴 글. 재현 방법을 같이 주면 학생이 반박 대신 바로 고칩니다.',
  ask: '답을 주지 않고 확인하게 만든 글. 1단계 전체 리뷰의 40%가 여기 해당합니다.',
  praise: '구체적으로 칭찬한 글. 2단계에서 멘토 23명 중 칭찬 비율 1위였습니다.',
  admit: '내가 틀렸거나 놓친 걸 먼저 말한 글. 드물지만 신뢰를 크게 바꿉니다.',
  spec: '과제 계약·가이드와 코드를 대조한 글. 주관이 아니라 기준으로 말하는 방식입니다.',
  next: '이번 주 결과가 다음 주차와 어떻게 이어지는지 짚은 글. 멘토 가이드의 컨펌 기준 중 하나입니다.',
  link: '참고 자료를 붙인 글. 2·3주차에 집중됐습니다.',
  code: '코드 예시를 직접 쓴 글.',
};
function paintVoice() {
  const V = DATA.voice, list = V[curTag] || [];
  $('#voiceBody').innerHTML = `
    <div class="note b" style="margin-bottom:16px">${esc(VOICE_NOTE[curTag] || '')}</div>
    <div class="quotes">${list.map(v => `
      <article class="quote">
        <header>
          <span class="chip">${esc(v.where)}</span>
          <span class="meta">${esc(v.who)}${v.path ? ' · ' + esc(v.path) : ''} · ${v.kind === 'inline' ? '인라인' : '리뷰 본문'}</span>
          <a class="meta" href="${v.url}" target="_blank" rel="noopener" style="color:var(--accent);margin-left:auto">원문 ↗</a>
        </header>
        <div class="rv-body">${esc(v.body)}</div>
      </article>`).join('')}</div>`;
}

const md = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

/* ── 개념 사전 ──────────────────────────────────── */
let cGroup = 'all';
async function renderConcepts() {
  const list = await load('concepts');
  const fb = $('#conceptFilters');
  if (!fb.children.length) {
    const groups = [...new Set(list.map(c => c.group))];
    fb.innerHTML = [['all', `전체 ${list.length}`], ...groups.map(g => [g, g])]
      .map(([k, l]) => `<button class="fbtn" data-g="${k}" aria-pressed="${k === cGroup}">${l}</button>`).join('');
    $$('#conceptFilters .fbtn').forEach(b => b.addEventListener('click', () => {
      cGroup = b.dataset.g;
      $$('#conceptFilters .fbtn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintConcepts();
    }));
  }
  paintConcepts();
}

function studyComparison(s) {
  const records = (items, empty) => items.length ? items.map(r =>
    '<article class="review-note"><small>'+esc([r.author,r.stage ? r.stage+'단계' : '', r.label].filter(Boolean).join(' · '))+'</small><blockquote>'+esc(r.excerpt || preview(r.body))+'</blockquote><details><summary>댓글 전체 읽기</summary><small>'+esc(r.path || 'PR 대화')+'</small><p class="original">'+esc(r.body)+'</p></details><a target="_blank" rel="noopener" href="'+esc(r.url)+'">'+esc(r.title)+' ↗</a></article>').join('') : '<p>'+empty+'</p>';
  return '<div class="block"><h3>내가 남긴 리뷰</h3>'+records(s.own,'이 개념에 연결한 내 원문은 아직 없습니다.')+'</div><div class="block"><h3>다른 멘토가 본 부분</h3>'+records(s.others,'이번에 선정한 다른 멘토 원문은 없습니다.')+'</div><div class="block key"><h3>다음 PR에서 확인할 질문</h3><p>'+esc(s.question)+'</p></div>';
}

function conceptEvidence(evidence,study) {
  const week=String(evidence.week).padStart(2,'0');
  const lesson='<div class="block key"><h3>과제에서 서비스까지</h3><p>'+esc(evidence.lesson)+'</p><a target="_blank" rel="noopener" href="https://github.com/Ssojux2/kakao_clone_coding_lecture/blob/main/docs/week'+week+'.md">'+week+'주차 강의 ↗</a></div>';
  return lesson+studyComparison(study);
}

function preview(body) {
  const line = body.trim().split(/\n+/).find(x => x.trim().length >= 18) || body.trim();
  return line.length > 170 ? line.slice(0,170)+'…' : line;
}

function paintConcepts() {
  const all = DATA.concepts;
  const list = cGroup === 'all' ? all : all.filter(c => c.group === cGroup);
  const byGroup = {};
  list.forEach(c => (byGroup[c.group] ??= []).push(c));

  $('#conceptList').innerHTML = Object.entries(byGroup).map(([g, items]) => `
    <h2 class="sec" style="margin-top:38px">${esc(g)}</h2>
    <div class="concepts">
      ${items.map(c => `
      <details class="concept">
        <summary>
          <div class="c-main">
            <div class="reading-term">${esc(c.name)}</div>
            <div class="reading-title">${esc(window.READING_QUESTIONS[c.id] || c.one)}</div>
            <div class="reading-by">${window.REVIEW_STUDY[c.id].own.length ? '내 리뷰 · ' : ''}다른 멘토: ${esc([...new Set(window.REVIEW_STUDY[c.id].others.map(r=>r.author))].join(', '))}</div>
          </div>
          <div class="c-stat"><b>${new Set([...window.REVIEW_STUDY[c.id].own,...window.REVIEW_STUDY[c.id].others].map(x=>x.url)).size}</b><small>선정 PR</small></div>
        </summary>
        <div class="c-body">
          <div class="block"><h3>${esc(c.name)}</h3><p>${c.what}</p></div>
          ${conceptEvidence(window.CONCEPT_EVIDENCE[c.id],window.REVIEW_STUDY[c.id])}
          ${conceptReferences(c.id)}
          ${atlasRelated(c.id)}
          ${c.diagram ? `<div class="block"><div class="diagram">${c.diagram}</div></div>` : ''}
          ${c.why ? `<div class="block key"><h3>왜 문제가 되나</h3><p>${c.why}</p></div>` : ''}
          ${c.code?.length ? c.code.map(k => `<div class="block"><h3>코드로 보면 — ${esc(k.label)}</h3>
            <div class="codepair">
              <div class="cp cp-bad"><div class="cp-h">이런 코드</div><pre><code>${esc(k.bad)}</code></pre></div>
              <div class="cp cp-good"><div class="cp-h">이렇게</div><pre><code>${esc(k.good)}</code></pre></div>
            </div></div>`).join('') : ''}
          ${c.signs?.length ? `<div class="block"><h3>이런 증상으로 나타난다</h3>
            <ul class="signs">${c.signs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${c.checks?.length ? `<div class="block"><h3>리뷰할 때 볼 것</h3>
            <ul class="lessons">${c.checks.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}
          ${c.links?.length ? `<div class="block"><h3>더 읽기</h3>
            <div class="links">${c.links.map(l =>
              `<a href="${l.u}" target="_blank" rel="noopener">${esc(l.t)} <span>↗</span></a>`).join('')}</div></div>` : ''}
          ${c.cases?.length ? `<div class="block"><h3>이 개념이 나온 사례</h3>
            <div class="links">${c.cases.map(id => {
              const cs = (DATA.cases || []).find(x => x.id === id);
              return cs ? `<a href="#cases" data-case="${id}" class="caselink">사례 — ${esc(cs.title)}</a>` : '';
            }).join('')}</div></div>` : ''}
        </div>
      </details>`).join('')}
    </div>`).join('');

  $$('#conceptList .caselink').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const id = a.dataset.case;
    caseTopic = 'all';
    go('cases');
    setTimeout(() => {
      $$('#caseFilters .fbtn').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === 'all')));
      paintCases();
      const el = $('#case-' + id);
      el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }, 60);
  }));
}

/* ── 멘토 표 ────────────────────────────────────── */
const COLS = [
  { k: 'id', t: '멘토', s: false },
  { k: 'teamLabel', t: '팀', s: false },
  { k: 'chars', t: '분량', n: 1, bar: 1 },
  { k: 'units', t: '글 수', n: 1 },
  { k: 'inline', t: '인라인', n: 1 },
  { k: 'avg', t: '평균 길이', n: 1 },
  { k: 'ask', t: '질문형', n: 1, pct: 1 },
  { k: 'tell', t: '지시형', n: 1, pct: 1 },
  { k: 'cite', t: '근거', n: 1, pct: 1 },
  { k: 'praise', t: '칭찬', n: 1, pct: 1 },
  { k: 'topTopic', t: '1순위 주제', s: false },
];
let sortKey = 'chars', sortDir = -1;

async function renderMentors() {
  const { mentors, topicLabels } = await load('mentors');
  const val = (m, k) => k === 'topTopic' ? (Object.keys(m.topics)[0] || '')
    : ['ask', 'tell', 'cite', 'praise', 'hedge'].includes(k) ? (m.style[k] || 0) : m[k];

  $('#mentorHead').innerHTML = COLS.map(c =>
    `<th class="${c.n ? 'num' : ''}" data-k="${c.k}" ${sortKey === c.k ? `data-dir="${sortDir < 0 ? '↓' : '↑'}"` : ''}>${c.t}</th>`).join('');
  $$('#mentorHead th').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.k;
    if (COLS.find(c => c.k === k)?.s === false) return;
    sortDir = sortKey === k ? -sortDir : -1; sortKey = k; renderMentors();
  }));

  const rows = [...mentors].sort((a, b) => {
    const x = val(a, sortKey), y = val(b, sortKey);
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sortDir;
  });
  const maxChars = Math.max(...mentors.map(m => m.chars));

  $('#mentorBody').innerHTML = rows.map(m => {
    const tk = Object.keys(m.topics)[0];
    return `<tr data-id="${m.id}" class="${m.isMe ? 'me' : ''}">
      <td><div class="who ${m.isMe ? 'is-me' : ''}"><span class="dot"></span>${esc(m.id)}${m.isMe ? '<span class="mark">나</span>' : ''}</div></td>
      <td style="color:var(--muted);font-size:13.5px">${esc(m.teamLabel || '')}</td>
      <td class="num">${num(m.chars)}<div class="mini" style="margin-top:5px"><i style="width:${100 * m.chars / maxChars}%"></i></div></td>
      <td class="num">${m.units}</td>
      <td class="num">${m.inline}</td>
      <td class="num">${num(m.avg)}</td>
      <td class="num">${m.style.ask || 0}%</td>
      <td class="num">${m.style.tell || 0}%</td>
      <td class="num">${m.style.cite || 0}%</td>
      <td class="num">${m.style.praise || 0}%</td>
      <td>${tk ? `<span class="chip t" style="--c:var(--t-${tk})">${topicLabels[tk]}</span>` : ''}</td>
    </tr>`;
  }).join('');

  $$('#mentorBody tr').forEach(tr => tr.addEventListener('click', () => openMentor(tr.dataset.id)));
}

async function openMentor(id) {
  const { mentors, topicLabels } = DATA.mentors;
  const m = mentors.find(x => x.id === id);
  if (!m) return;
  const tmax = Math.max(...Object.values(m.topics), 1);
  const stLabel = { CHANGES_REQUESTED: '변경 요청', APPROVED: '승인', COMMENTED: '코멘트', DISMISSED: '무효' };
  $('#sheetIn').innerHTML = `
    <button class="close" id="sheetClose" aria-label="닫기">✕</button>
    <h3>${esc(m.id)}${m.isMe ? ' <span class="mark">나</span>' : ''}</h3>
    <p class="sub">${esc(m.teamLabel || '')} 담당 · 글 ${m.units}건 · ${num(m.chars)}자</p>
    <dl class="kv">
      <dt>제출 리뷰</dt><dd>${m.reviews}건</dd>
      <dt>인라인 코멘트</dt><dd>${m.inline}건</dd>
      <dt>대화 댓글</dt><dd>${m.convo}건</dd>
      <dt>평균 길이</dt><dd>${num(m.avg)}자</dd>
      <dt>중앙값</dt><dd>${num(m.median)}자</dd>
      <dt>가장 긴 글</dt><dd>${num(m.longest)}자</dd>
      <dt>링크</dt><dd>${m.links}개</dd>
    </dl>
    <div class="eyebrow" style="margin:0 0 10px">무엇을 보는가</div>
    <div class="bars" style="margin-bottom:24px">
      ${Object.entries(m.topics).map(([k, v]) => `<div class="bar-row">
        <div class="lbl">${topicLabels[k]}</div>
        <div class="track"><div class="fill" style="width:${100 * v / tmax}%;background:var(--t-${k})"></div></div>
        <div class="num">${v}</div></div>`).join('')}
    </div>
    <div class="eyebrow" style="margin:0 0 10px">어떻게 말하는가</div>
    <div class="bars" style="margin-bottom:24px">
      ${[['ask', '질문형'], ['tell', '지시형'], ['cite', '근거 제시'], ['praise', '칭찬'], ['hedge', '유보']]
        .map(([k, l]) => `<div class="bar-row">
          <div class="lbl">${l}</div>
          <div class="track"><div class="fill" style="width:${m.style[k] || 0}%;background:var(--accent)"></div></div>
          <div class="num">${m.style[k] || 0}%</div></div>`).join('')}
    </div>
    <div class="eyebrow" style="margin:0 0 10px">리뷰 강도</div>
    <div class="filters">${Object.entries(m.states).map(([k, v]) =>
      `<span class="chip">${stLabel[k] || k} ${v}</span>`).join('')}</div>`;
  $('#sheetClose').addEventListener('click', closeSheet);
  openSheet();
}

/* ── 시트 : 스프링 + 드래그로 닫기 ──────────────────── */
const sheet = $('#sheet'), scrim = $('#scrim');
let sheetX = sheet.getBoundingClientRect().width || 520, stop = null, open = false;
const W = () => sheet.getBoundingClientRect().width || 520;
const put = x => { sheetX = x; sheet.style.transform = `translateX(${x}px)`; };

function openSheet() {
  open = true;
  sheet.setAttribute('aria-hidden', 'false');
  scrim.classList.add('on');
  stop?.();
  // 지금 화면에 있는 값에서 이어간다 — 목표값에서 다시 시작하지 않는다
  stop = spring(sheetX, 0, { damping: 0.8, response: 0.3 }, put);
  sheet.focus?.();
}
function closeSheet(v = 0) {
  open = false;
  scrim.classList.remove('on');
  stop?.();
  stop = spring(sheetX, W(), { damping: 1, response: 0.3, velocity: v }, put,
    () => sheet.setAttribute('aria-hidden', 'true'));
}
put(W());
scrim.addEventListener('click', () => closeSheet());
addEventListener('keydown', e => { if (e.key === 'Escape' && open) closeSheet(); });

// 오른쪽으로 끌어서 닫기 — 손가락과 1:1, 뗄 때 속도를 이어받는다
let drag = null;
sheet.addEventListener('pointerdown', e => {
  if (e.target.closest('a, button, input, pre')) return;
  if (sheet.scrollTop > 0) return;
  sheet.setPointerCapture(e.pointerId);
  stop?.();
  drag = { x0: e.clientX, base: sheetX, hist: [[performance.now(), e.clientX]], moved: false };
});
sheet.addEventListener('pointermove', e => {
  if (!drag) return;
  let dx = e.clientX - drag.x0;
  if (Math.abs(dx) < 10 && !drag.moved) return;      // 히스테리시스
  drag.moved = true;
  // 왼쪽(열린 방향)으로는 고무줄처럼 저항
  if (dx < 0) dx = -(-dx * 0.55 * W()) / (W() + 0.55 * -dx);
  put(Math.max(0, drag.base + dx));
  drag.hist.push([performance.now(), e.clientX]);
  if (drag.hist.length > 6) drag.hist.shift();
});
sheet.addEventListener('pointerup', e => {
  if (!drag) return;
  const h = drag.hist, [t0, x0] = h[0], [t1, x1] = [performance.now(), e.clientX];
  const v = (t1 - t0) > 0 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0;   // px/s
  const landed = sheetX + project(v);                            // 던진 곳이 어디인지로 결정
  const wasDrag = drag.moved;
  drag = null;
  if (!wasDrag) return;
  landed > W() * 0.35 ? closeSheet(v) : (stop?.(), stop = spring(sheetX, 0, { damping: 0.8, response: 0.3, velocity: v }, put));
});

/* ── 주제별 ─────────────────────────────────────── */
let curTopic = 'ai', q = '';
async function renderTopics() {
  const { labels, items } = await load('topics');
  if (!$('#topicFilters').children.length) {
    $('#topicFilters').innerHTML = Object.entries(labels)
      .filter(([k]) => (items[k] || []).length)
      .map(([k, l]) => `<button class="fbtn" data-t="${k}" aria-pressed="${k === curTopic}">${l} <span style="color:var(--faint)">${(items[k] || []).length}</span></button>`).join('');
    $$('#topicFilters .fbtn').forEach(b => b.addEventListener('click', () => {
      curTopic = b.dataset.t;
      $$('#topicFilters .fbtn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      paintQuotes();
    }));
    $('#topicSearch').addEventListener('input', e => { q = e.target.value.trim(); paintQuotes(); });
  }
  paintQuotes();
}
function paintQuotes() {
  const { items } = DATA.topics;
  let list = items[curTopic] || [];
  if (q) {
    const needle = q.toLowerCase();
    list = list.filter(e => e.body.toLowerCase().includes(needle));
  }
  $('#quoteList').innerHTML = list.length ? list.map((e, i) => `
    <article class="quote">
      <header>
        <span class="author ${e.author === ME ? 'is-me' : ''}">${esc(e.author)}${e.author === ME ? ' (나)' : ''}</span>
        <span class="meta">${esc(e.team)} #${e.pr} · ${e.date}${e.path ? ` · ${esc(e.path)}:${e.line ?? ''}` : ''}</span>
        <a class="meta" href="${e.url}" target="_blank" rel="noopener" style="color:var(--accent);margin-left:auto">원문 ↗</a>
      </header>
      <div class="body" id="q${i}">${esc(e.body)}</div>
      ${e.body.length > 420 ? `<button class="more" data-q="q${i}">더 보기</button>` : ''}
    </article>`).join('')
    : `<div class="card" style="color:var(--muted)">검색 결과가 없습니다.</div>`;
  $$('#quoteList .more').forEach(b => b.addEventListener('click', () => {
    const el = $('#' + b.dataset.q);
    const opened = el.classList.toggle('open');
    b.textContent = opened ? '접기' : '더 보기';
  }));
}

/* ── 팀 ─────────────────────────────────────────── */
async function renderTeams() {
  const teams = await load('teams');
  $('#teamList').innerHTML = teams.map(t => `
    <div class="card">
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:4px">
        <div style="font-size:17px;font-weight:650;letter-spacing:-.018em">${esc(t.label || t.team)}</div>
        <div style="font:500 12.5px var(--mono);color:var(--muted)">PR ${t.prs}</div>
      </div>
      <div style="font:400 12.5px var(--mono);color:var(--faint);margin-bottom:12px">
        ${esc(t.team)}${t.mentors?.length ? ` · 멘토 ${esc(t.mentors[0])}` : ''}</div>
      <div style="display:flex;flex-direction:column;gap:5px;max-height:220px;overflow-y:auto">
        ${(t.prList || []).map(p => `<a href="${p.url}" target="_blank" rel="noopener"
            style="display:grid;grid-template-columns:40px 1fr auto;gap:9px;align-items:baseline;
                   text-decoration:none;color:inherit;font-size:13.5px;padding:3px 0">
            <span style="font:500 12px var(--mono);color:var(--faint)">#${p.n}</span>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-2)">${esc(p.title)}</span>
            <span style="font:500 11.5px var(--mono);color:${p.mentorUnits ? 'var(--accent)' : 'var(--faint)'}">${p.mentorUnits}</span>
          </a>`).join('')}
      </div>
    </div>`).join('');
}

/* ── 시작 ───────────────────────────────────────── */
renderHome();
const start = location.hash.slice(1);
if (['home','weeks','voice','cases','concepts','mentors','teams'].includes(start)) go(start);
addEventListener('resize', () => { if (!open) put(W()); });
