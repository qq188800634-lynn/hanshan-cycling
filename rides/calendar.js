(() => {
  const labels = { club: '协会约骑', race: '周边赛事' };
  const create = (tag, cls, content) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (content) el.textContent = content;
    return el;
  };
  const date = (value, end = false) => {
    if (typeof value !== 'string') return NaN;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      if (new Date(value + 'T00:00:00Z').toJSON()?.slice(0, 10) !== value) return NaN;
      return Date.parse(value + (end ? 'T23:59:59.999+08:00' : 'T00:00:00+08:00'));
    }
    return /T\d{2}:\d{2}(?::\d{2})?\+08:00$/.test(value) ? Date.parse(value) : NaN;
  };
  const safeLink = (value) => {
    if (typeof value !== 'string' || !value) return '';
    try {
      const u = new URL(value, location.href);
      return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
    } catch { return ''; }
  };
  const fmt = (ms, time = false) => new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', month:'numeric', day:'numeric',
    ...(time ? { hour:'2-digit', minute:'2-digit', hourCycle:'h23' } : {})
  }).format(ms);
  const card = (event, now) => {
    const root = create('article','ride-card');
    const day = create('time','ride-date',fmt(event.start));
    day.dateTime = event.date;
    const body = create('div','ride-content');
    const status = Number.isFinite(event.deadline) && now > event.deadline ? ' · 报名已截止' : '';
    body.append(create('div','ride-kind', labels[event.kind] + status),create('h3','',event.title));
    const meta = [event.location, event.date.includes('T') ? fmt(event.start,true).split(' ')[1] : '', event.distance, event.difficulty, event.category].filter(Boolean).join(' · ');
    if (meta) body.append(create('p','',meta));
    if (event.notes) body.append(create('p','',event.notes));
    if (Number.isFinite(event.deadline)) body.append(create('p','', '报名截止：' + fmt(event.deadline,event.registrationDeadline.includes('T'))));
    if (event.link) {
      const a = create('a','', event.kind === 'race' ? '查看主办方公告 ↗' : '查看约骑通知 →');
      a.href = event.link;
      body.append(a);
    }
    root.append(day,body);
    return root;
  };
  for (const root of document.querySelectorAll('[data-ride-calendar]')) {
    const filters = root.querySelector('[data-filters]');
    const panels = [...root.querySelectorAll('[data-kind]')];
    const list = root.querySelector('[data-events]');
    const summary = root.querySelector('[data-summary]');
    const compact = root.hasAttribute('data-compact');
    if (filters) filters.hidden = false;
    let entries = [], filter = 'all';
    const render = () => {
      const now = Date.now();
      const upcoming = entries.filter(e => e.end >= now && (filter === 'all' || e.kind === filter));
      const visible = compact ? upcoming.slice(0,3) : upcoming;
      list.replaceChildren(...visible.map(e => card(e,now)));
      for (const panel of panels) panel.hidden = (filter !== 'all' && panel.dataset.kind !== filter) || upcoming.some(e => e.kind === panel.dataset.kind);
      summary.textContent = visible.length ? '显示 ' + visible.length + ' 项骑行活动' : (compact ? '' : '没有符合条件的近期活动');
    };
    filters?.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-filter]');
      if (!btn) return;
      filter = btn.dataset.filter;
      for (const b of filters.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === btn));
      render();
    });
    fetch(root.dataset.feed, { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw Error('feed'); return r.json(); })
      .then(items => {
        if (!Array.isArray(items)) throw Error('feed');
        entries = items.filter(e => e && e.status === 'confirmed' && Object.hasOwn(labels,e.kind) && typeof e.date === 'string' && typeof e.title === 'string' && e.title.trim() && typeof e.location === 'string' && e.location.trim())
          .map(e => ({...e,start:date(e.date),end:date(e.endDate || e.date.slice(0,10),true),deadline:date(e.registrationDeadline,true),link:safeLink(e.source)}))
          .filter(e => Number.isFinite(e.start) && e.end >= e.start && (e.kind !== 'race' || e.link))
          .sort((a,b) => a.start-b.start);
        render();
      }).catch(() => {
        if (!compact) {
          root.querySelector('[data-error]').hidden = false;
          for (const panel of panels) panel.hidden = true;
          if (filters) filters.hidden = true;
        }
      });
  }
})();
