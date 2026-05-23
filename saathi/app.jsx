const { useState, useEffect, useMemo, useRef } = React;

// ============================================================
// DATA LOADING
// ============================================================
const DATA = JSON.parse(document.getElementById('dashboard-data').textContent);

// ============================================================
// UTILITIES
// ============================================================
const fmtDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};
const daysAgo = (iso) => {
  const d = new Date(iso);
  return Math.round((Date.now() - d.getTime()) / (1000*60*60*24));
};
const cls = (...xs) => xs.filter(Boolean).join(' ');

const tierColor = {
  T1: 'text-rust border-rust/30 bg-rust/5',
  T2: 'text-teal border-teal/30 bg-teal/5',
  T3: 'text-sage border-sage/30 bg-sage/5',
};

const affinityIcon = {
  supportive: '◆',
  neutral:    '◇',
  opposition: '◈',
};
const affinityColor = {
  supportive: 'text-teal',
  neutral:    'text-muted',
  opposition: 'text-rust',
};

const healthColor = {
  healthy:  'bg-teal/15 text-teal border-teal/30',
  moderate: 'bg-sage/15 text-sage border-sage/30',
  warning:  'bg-rustlt/15 text-rust border-rustlt/40',
  critical: 'bg-rust/15 text-rust border-rust/40',
};

const trendIcon = {
  rising:  '↑',
  stable:  '→',
  cooling: '↓',
};

const driverLabel = {
  influence:        'High influence',
  decay:            'Relationship cold',
  trigger:          'Recent trigger',
  reciprocity_debt: 'Owes acknowledgment',
  strategic_value:  'Coverage gap',
  issue_velocity:   'Local issue rising',
  affinity_bonus:   'Strong supporter',
};

// ============================================================
// SIDEBAR
// ============================================================
function Sidebar({ active, setActive, onOpenMpView }) {
  const items = [
    { id: 'today',    label: "Today's Brief",     icon: '◐' },
    { id: 'contacts', label: 'Contacts',          icon: '◉', badge: DATA.all_contacts_scored.length },
    { id: 'issues',   label: 'Issue Radar',       icon: '◎', badge: DATA.issue_radar.length },
    { id: 'leaders',  label: 'Emerging Leaders',  icon: '◇', badge: DATA.emerging_leaders.length },
    { id: 'news',     label: 'Local News',        icon: 'N', badge: DATA.news_digest?.items?.length || 0 },
    { id: 'map',      label: 'Coverage Map',      icon: '⬡' },
    { id: 'time',     label: 'Time Budget',       icon: '◔' },
    { id: 'algo',     label: 'Algorithm',         icon: 'ƒ' },
  ];
  
  return (
    <aside className="w-64 bg-cream border-r border-dust/20 flex flex-col">
      {/* Logo */}
      <div className="px-6 py-7 border-b border-dust/20">
        <div className="flex items-baseline gap-2">
          <h1 className="font-display text-2xl font-semibold text-ink tracking-tight">Saathi</h1>
          <span className="text-xs text-muted font-mono">v0.1</span>
        </div>
        <p className="text-xs text-muted mt-1 leading-snug">
          AI-assisted constituency engagement<br/>
          <span className="text-ink/70">Guntur · Andhra Pradesh</span>
        </p>
      </div>
      
      {/* Nav */}
      <nav className="flex-1 py-4 px-3">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => setActive(item.id)}
            className={cls(
              'w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
              'mb-0.5',
              active === item.id
                ? 'bg-ink text-paper shadow-sm'
                : 'text-ink/75 hover:bg-paper hover:text-ink'
            )}
          >
            <span className="flex items-center gap-3">
              <span className={cls('text-base', active === item.id ? 'text-rustlt' : 'text-dust')}>{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span className={cls(
                'text-xs font-mono px-1.5 py-0.5 rounded',
                active === item.id ? 'bg-paper/15 text-paper/90' : 'bg-dust/20 text-muted'
              )}>{item.badge}</span>
            )}
          </button>
        ))}
      </nav>
      
      {/* MP View launcher */}
      <div className="px-3 pb-4">
        <button
          onClick={onOpenMpView}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg
                     border border-rust/30 text-rust hover:bg-rust hover:text-paper
                     text-sm font-medium transition-all duration-150"
        >
          <span>📱</span>
          <span>Preview MP View</span>
        </button>
      </div>
      
      {/* Office team */}
      <div className="px-6 py-4 border-t border-dust/20 text-xs">
        <div className="text-muted mb-1.5 font-medium uppercase tracking-wider text-[10px]">Office Team</div>
        <div className="flex -space-x-1.5">
          {['R', 'S', 'P'].map((c, i) => (
            <div key={i} className={cls(
              'w-7 h-7 rounded-full border-2 border-cream flex items-center justify-center text-[10px] font-semibold',
              ['bg-teal text-paper', 'bg-rust text-paper', 'bg-sage text-paper'][i]
            )}>{c}</div>
          ))}
        </div>
        <div className="text-muted mt-2 text-[11px]">3 operators · MP read-only</div>
      </div>
    </aside>
  );
}

// ============================================================
// TODAY'S BRIEF
// ============================================================
function TodayBrief({ onSelectContact, approved, setApproved }) {
  const today = DATA.todays_brief;
  const todayDate = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  
  return (
    <div className="fade-up max-w-5xl">
      <Header
        eyebrow="Today's Brief"
        title="Who needs you today"
        subtitle={`Top 10 priorities · ${todayDate}`}
        right={
          <button
            onClick={() => setApproved(!approved)}
            className={cls(
              'px-4 py-2 rounded-lg font-medium text-sm transition-all',
              approved
                ? 'bg-teal text-paper'
                : 'bg-ink text-paper hover:bg-ink/90'
            )}
          >
            {approved ? '✓ Approved for MP' : 'Approve & send to MP →'}
          </button>
        }
      />
      
      <div className="mt-8 space-y-3">
        {today.map((c, i) => (
          <ContactRow
            key={c.id}
            contact={c}
            rank={i + 1}
            onClick={() => onSelectContact(c)}
          />
        ))}
      </div>
      
      <div className="mt-8 p-5 bg-cream/50 border border-dust/30 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-rust">◐</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">How this list is built</span>
        </div>
        <p className="text-sm text-ink/75 leading-relaxed">
          Each contact gets a <span className="font-mono text-ink">Political Priority Score</span> from
          7 components: influence, relationship decay, recent triggers, reciprocity debt,
          strategic value, local issue velocity, and affinity. Weights are tuned for governance-mode
          (issue-heavy). Recent contacts get a cooldown penalty so the same people don't appear daily.
          See the <span className="font-medium text-ink">Algorithm</span> doc for the full formula.
        </p>
      </div>
    </div>
  );
}

function ContactRow({ contact, rank, onClick }) {
  const days = daysAgo(contact.last_contact_date);
  const isHot = contact.pps_score > 75;
  
  return (
    <button
      onClick={onClick}
      className="w-full text-left group bg-paper border border-dust/20 hover:border-ink/30 hover:shadow-sm
                 rounded-xl px-5 py-4 transition-all duration-150 flex items-center gap-5"
    >
      {/* Rank + score */}
      <div className="flex-shrink-0 flex items-center gap-4">
        <span className="font-display text-2xl text-dust w-7 text-center">{rank}</span>
        <div className={cls(
          'w-14 h-14 rounded-xl flex flex-col items-center justify-center border',
          isHot ? 'border-rust/40 bg-rust/5 pulse-high' : 'border-dust/30 bg-cream/40'
        )}>
          <span className={cls('font-mono text-lg font-semibold leading-none', isHot ? 'text-rust' : 'text-ink')}>
            {contact.pps_score.toFixed(0)}
          </span>
          <span className="text-[9px] text-muted uppercase tracking-wider mt-0.5">PPS</span>
        </div>
      </div>
      
      {/* Name + role */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <h3 className="font-display text-lg font-medium text-ink truncate">{contact.name}</h3>
          <span className={cls('text-xs px-1.5 py-0.5 rounded border font-mono', tierColor[contact.tier])}>
            {contact.tier}
          </span>
          <span className={cls('text-xs', affinityColor[contact.affinity])} title={contact.affinity}>
            {affinityIcon[contact.affinity]}
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted">
          <span>{contact.role}</span>
          <span className="text-dust">·</span>
          <span>{contact.mandal}</span>
          <span className="text-dust">·</span>
          <span className="text-xs">{contact.community}</span>
        </div>
        {/* Top drivers */}
        <div className="flex gap-1.5 mt-2">
          {contact.top_drivers.map(d => (
            <span key={d} className="text-[11px] px-1.5 py-0.5 rounded bg-cream border border-dust/20 text-ink/70">
              {driverLabel[d] || d}
            </span>
          ))}
        </div>
      </div>
      
      {/* Last contact */}
      <div className="flex-shrink-0 text-right">
        <div className="text-xs text-muted">last contact</div>
        <div className={cls('font-mono text-sm font-medium', days > 60 ? 'text-rust' : days > 30 ? 'text-rustlt' : 'text-ink/70')}>
          {days}d ago
        </div>
      </div>
      
      <span className="text-dust group-hover:text-ink transition-colors">→</span>
    </button>
  );
}

// ============================================================
// CONTACTS LIST (FULL 100)
// ============================================================
function ContactsList({ onSelectContact }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('pps');
  
  const filtered = useMemo(() => {
    let list = DATA.all_contacts_scored;
    if (filter !== 'all') list = list.filter(c => c.tier === filter);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(c =>
        c.name.toLowerCase().includes(s) ||
        c.mandal.toLowerCase().includes(s) ||
        c.role.toLowerCase().includes(s)
      );
    }
    if (sort === 'pps') list = [...list].sort((a,b) => b.pps_score - a.pps_score);
    else if (sort === 'recent') list = [...list].sort((a,b) => new Date(b.last_contact_date) - new Date(a.last_contact_date));
    else if (sort === 'stale') list = [...list].sort((a,b) => new Date(a.last_contact_date) - new Date(b.last_contact_date));
    return list;
  }, [filter, search, sort]);
  
  return (
    <div className="fade-up max-w-6xl">
      <Header
        eyebrow="Contacts"
        title="All managed relationships"
        subtitle={`${DATA.all_contacts_scored.length} contacts · POC sample of ${DATA.metadata.production_target_contacts.toLocaleString()} planned at scale`}
      />
      
      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search by name, mandal, role..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 min-w-[280px] px-4 py-2 bg-paper border border-dust/30 rounded-lg
                     text-sm focus:outline-none focus:border-ink/50"
        />
        <div className="flex gap-1 bg-cream/60 p-1 rounded-lg border border-dust/20">
          {['all', 'T1', 'T2', 'T3'].map(t => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={cls(
                'px-3 py-1.5 text-xs font-medium rounded transition-all',
                filter === t ? 'bg-ink text-paper' : 'text-ink/60 hover:text-ink'
              )}
            >{t === 'all' ? 'All' : t}</button>
          ))}
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className="px-3 py-2 bg-paper border border-dust/30 rounded-lg text-sm focus:outline-none"
        >
          <option value="pps">Sort: Priority score</option>
          <option value="recent">Sort: Most recent contact</option>
          <option value="stale">Sort: Most overdue</option>
        </select>
      </div>
      
      {/* Table */}
      <div className="mt-6 bg-paper border border-dust/20 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-cream/60 border-b border-dust/20 text-xs text-muted uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Name</th>
              <th className="px-3 py-3 text-left font-semibold">Tier</th>
              <th className="px-3 py-3 text-left font-semibold">Role</th>
              <th className="px-3 py-3 text-left font-semibold">Mandal</th>
              <th className="px-3 py-3 text-left font-semibold">Community</th>
              <th className="px-3 py-3 text-right font-semibold">Reach</th>
              <th className="px-3 py-3 text-right font-semibold">Last</th>
              <th className="px-3 py-3 text-right font-semibold">PPS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr
                key={c.id}
                onClick={() => onSelectContact(c)}
                className="border-b border-dust/10 last:border-0 hover:bg-cream/40 cursor-pointer transition-colors"
              >
                <td className="px-4 py-3 font-medium text-ink">
                  <div className="flex items-center gap-2">
                    {c.name}
                    <span className={cls('text-xs', affinityColor[c.affinity])}>{affinityIcon[c.affinity]}</span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <span className={cls('text-xs px-1.5 py-0.5 rounded border font-mono', tierColor[c.tier])}>{c.tier}</span>
                </td>
                <td className="px-3 py-3 text-ink/75">{c.role}</td>
                <td className="px-3 py-3 text-ink/75">{c.mandal}</td>
                <td className="px-3 py-3 text-ink/60 text-xs">{c.community}</td>
                <td className="px-3 py-3 text-right font-mono text-ink/70">{c.estimated_reach.toLocaleString()}</td>
                <td className="px-3 py-3 text-right font-mono text-ink/70 text-xs">{daysAgo(c.last_contact_date)}d</td>
                <td className="px-3 py-3 text-right">
                  <span className="font-mono font-semibold text-ink">{c.pps_score.toFixed(0)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted text-sm">No contacts match your filters.</div>
        )}
      </div>
      <div className="mt-3 text-xs text-muted px-1">
        Showing {filtered.length} of {DATA.all_contacts_scored.length} contacts
      </div>
    </div>
  );
}

// ============================================================
// ISSUE RADAR
// ============================================================
function IssueRadar() {
  return (
    <div className="fade-up max-w-5xl">
      <Header
        eyebrow="Issue Radar"
        title="What's bubbling up across Guntur"
        subtitle="Issues clustered by topic × mandal · ranked by heat (velocity + severity + unresolved %)"
      />
      
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {DATA.issue_radar.map((issue, i) => (
          <IssueCard key={i} issue={issue} />
        ))}
      </div>
      
      <div className="mt-8 p-5 bg-cream/50 border border-dust/30 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-rust">◎</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">How heat is calculated</span>
        </div>
        <p className="text-sm text-ink/75 leading-relaxed">
          Heat = 0.45 × velocity (acceleration of grievances week-over-week) + 0.30 × severity mix +
          0.25 × unresolved ratio. A small but fast-growing cluster ranks higher than a large stable one —
          this is what surfaces emerging crises before they explode.
        </p>
      </div>
    </div>
  );
}

function IssueCard({ issue }) {
  const heatPct = Math.round(issue.heat * 100);
  const heatTextClass = issue.heat > 0.75 ? 'text-rust' : issue.heat > 0.5 ? 'text-rustlt' : 'text-sage';
  const heatBgClass   = issue.heat > 0.75 ? 'bg-rust'   : issue.heat > 0.5 ? 'bg-rustlt'   : 'bg-sage';
  
  return (
    <div className="bg-paper border border-dust/20 rounded-xl p-5 hover:border-ink/30 transition-colors">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-lg font-medium text-ink leading-tight">{issue.issue}</h3>
          <p className="text-sm text-muted mt-0.5">{issue.mandal} · {issue.assembly_segment}</p>
        </div>
        <span className={cls(
          'text-xs px-2 py-1 rounded-full font-medium',
          issue.trend === 'rising' ? 'bg-rust/10 text-rust' :
          issue.trend === 'stable' ? 'bg-dust/20 text-muted' :
          'bg-teal/10 text-teal'
        )}>
          {trendIcon[issue.trend]} {issue.trend}
        </span>
      </div>
      
      {/* Heat bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-1 text-xs">
          <span className="text-muted uppercase tracking-wider">Heat</span>
          <span className={cls('font-mono font-semibold', heatTextClass)}>{heatPct}</span>
        </div>
        <div className="h-1.5 bg-cream rounded-full overflow-hidden">
          <div
            className={cls('h-full rounded-full', heatBgClass)}
            style={{ width: `${heatPct}%` }}
          />
        </div>
      </div>
      
      {/* Stats */}
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Stat label="Last 7d" value={issue.count_last_7d} />
        <Stat label="Prior 7d" value={issue.count_prior_7d} />
        <Stat label="Total 14d" value={issue.total_count_14d} />
      </div>
      
      {issue.unresolved_ratio > 0.5 && (
        <div className="mt-3 text-xs text-muted bg-cream/50 px-2.5 py-1.5 rounded">
          {Math.round(issue.unresolved_ratio * 100)}% unresolved
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="font-mono text-lg font-semibold text-ink">{value}</div>
      <div className="text-[10px] text-muted uppercase tracking-wider">{label}</div>
    </div>
  );
}

// ============================================================
// EMERGING LEADERS
// ============================================================
function EmergingLeaders({ onSelectContact }) {
  return (
    <div className="fade-up max-w-5xl">
      <Header
        eyebrow="Emerging Leaders"
        title="Names worth knowing"
        subtitle="Bottom-up signals: people who organize, mobilize, and get mentioned — not yet in our top tier"
      />
      
      <div className="mt-8 space-y-3">
        {DATA.emerging_leaders.map((l, i) => (
          <LeaderCard key={l.contact_id} leader={l} rank={i + 1} onSelect={() => {
            const c = DATA.all_contacts_scored.find(x => x.id === l.contact_id);
            if (c) onSelectContact(c);
          }} />
        ))}
      </div>
      
      <div className="mt-8 p-5 bg-cream/50 border border-dust/30 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-rust">◇</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">How emergence is detected</span>
        </div>
        <p className="text-sm text-ink/75 leading-relaxed">
          For each non-T1 contact, we score signals like field-report mentions, unprompted event organization,
          WhatsApp tagging, and bottom-up interactions. These are the people likely to be tomorrow's
          BLAs, sarpanchs, or party workers. Field team verifies, MP decides whether to engage.
        </p>
      </div>
    </div>
  );
}

function LeaderCard({ leader, rank, onSelect }) {
  return (
    <div className="bg-paper border border-dust/20 rounded-xl p-5 hover:border-ink/30 transition-colors">
      <div className="flex items-start gap-5">
        <div className="flex-shrink-0">
          <div className="w-12 h-12 rounded-full bg-rust/10 border border-rust/20 flex items-center justify-center">
            <span className="font-display text-xl text-rust font-semibold">{leader.name.charAt(0)}</span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-display text-lg font-medium text-ink">{leader.name}</h3>
            <span className={cls('text-xs px-1.5 py-0.5 rounded border font-mono', tierColor[leader.current_tier])}>
              {leader.current_tier} → T2?
            </span>
          </div>
          <p className="text-sm text-muted mb-3">
            {leader.role} · {leader.mandal} · {leader.community}
          </p>
          
          <div className="space-y-1.5">
            {leader.signals.slice(0, 3).map((sig, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-ink/75">
                <span className="text-rust mt-0.5">▸</span>
                <span>{sig}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-4 flex items-center gap-2">
            <button className="text-xs px-3 py-1.5 rounded-lg bg-ink text-paper hover:bg-ink/90 transition-colors">
              Assign field team to verify
            </button>
            <button onClick={onSelect} className="text-xs px-3 py-1.5 rounded-lg border border-dust/30 text-ink hover:bg-cream transition-colors">
              View contact →
            </button>
          </div>
        </div>
        
        <div className="flex-shrink-0 text-right">
          <div className="font-mono text-2xl font-semibold text-ink">{(leader.emergence_score * 100).toFixed(0)}</div>
          <div className="text-[10px] text-muted uppercase tracking-wider">Emergence</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// LOCAL NEWS
// ============================================================
function LocalNews() {
  const news = DATA.news_digest?.items || [];
  const highPriority = news.filter(n => n.priority === 'high').length;
  const generatedAt = DATA.news_digest?.generated_at ? fmtDate(DATA.news_digest.generated_at) : 'today';

  return (
    <div className="fade-up max-w-6xl">
      <Header
        eyebrow="Local News"
        title="What the MP should know today"
        subtitle={`${news.length} local signals reviewed · ${highPriority} high priority · refreshed ${generatedAt}`}
      />

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
        <NewsStat label="High priority" value={highPriority} tone="rust" />
        <NewsStat label="Youth-facing" value={news.filter(n => String(n.category).toLowerCase().includes('youth')).length} tone="teal" />
        <NewsStat label="Narrative risks" value={news.filter(n => String(n.category).toLowerCase().includes('narrative') || String(n.narrative_risk).length > 70).length} tone="sage" />
      </div>

      <div className="mt-8 space-y-4">
        {news.map((item, i) => (
          <NewsCard key={`${item.headline}-${i}`} item={item} />
        ))}
      </div>

      <div className="mt-8 p-5 bg-cream/50 border border-dust/30 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-rust">N</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">Daily scrape workflow</span>
        </div>
        <p className="text-sm text-ink/75 leading-relaxed">
          In production this section should be filled by a backend job that checks trusted local news,
          district administration updates, social media monitoring, and field reports every morning.
          The frontend should only display the reviewed digest; it should not scrape directly from the browser.
        </p>
      </div>
    </div>
  );
}

function NewsStat({ label, value, tone }) {
  const color = {
    rust: 'text-rust',
    teal: 'text-teal',
    sage: 'text-sage',
  }[tone] || 'text-ink';
  return (
    <div className="bg-paper border border-dust/20 rounded-xl p-5">
      <div className={cls('font-mono text-3xl font-semibold', color)}>{value}</div>
      <div className="text-xs text-muted uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function NewsCard({ item }) {
  const priorityClass = item.priority === 'high'
    ? 'bg-rust/10 text-rust border-rust/30'
    : item.priority === 'medium'
      ? 'bg-rustlt/10 text-rust border-rustlt/30'
      : 'bg-sage/10 text-sage border-sage/30';

  return (
    <div className="bg-paper border border-dust/20 rounded-xl p-5 hover:border-ink/30 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className={cls('text-xs px-2 py-1 rounded-full border font-medium', priorityClass)}>
              {item.priority} priority
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-cream border border-dust/20 text-ink/70">
              {item.category}
            </span>
            <span className="text-xs text-muted">{item.source} · {fmtDate(item.published_at)}</span>
          </div>
          <h3 className="font-display text-xl font-medium text-ink leading-tight">{item.headline}</h3>
          <p className="text-sm text-muted mt-1">{item.mandal} · {item.assembly_segment}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
        <NewsBrief label="Why it matters" text={item.why_mp_should_see} />
        <NewsBrief label="Recommended action" text={item.recommended_action} />
        <NewsBrief label="Narrative risk" text={item.narrative_risk} />
      </div>
    </div>
  );
}

function NewsBrief({ label, text }) {
  return (
    <div className="bg-cream/40 border border-dust/20 rounded-lg p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">{label}</div>
      <div className="text-sm text-ink/75 leading-relaxed">{text}</div>
    </div>
  );
}

// ============================================================
// COVERAGE MAP (colored grid of mandals)
// ============================================================
function CoverageMap() {
  const byMandal = useMemo(() => {
    const m = {};
    DATA.coverage.forEach(c => { m[c.mandal] = c; });
    return m;
  }, []);
  
  // Compute issue overlay
  const issuesByMandal = useMemo(() => {
    const m = {};
    DATA.issue_radar.forEach(i => {
      if (!m[i.mandal]) m[i.mandal] = [];
      m[i.mandal].push(i);
    });
    return m;
  }, []);
  
  return (
    <div className="fade-up max-w-6xl">
      <Header
        eyebrow="Coverage Map"
        title="Where the MP has been (and hasn't)"
        subtitle="Mandals colored by relationship freshness · 7 assembly segments × 3 mandals each"
      />
      
      {/* Map grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-7 gap-4">
        {Object.entries(DATA.geography).map(([segment, mandals]) => (
          <div key={segment} className="flex flex-col">
            <div className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 pb-2 border-b border-dust/30">
              {segment}
            </div>
            <div className="space-y-2 flex-1">
              {mandals.map(mandal => {
                const cov = byMandal[mandal];
                if (!cov) return (
                  <div key={mandal} className="p-3 rounded-lg border border-dust/20 bg-cream/30">
                    <div className="text-sm text-muted">{mandal}</div>
                    <div className="text-[10px] text-muted mt-1">no contacts</div>
                  </div>
                );
                const issues = issuesByMandal[mandal] || [];
                return (
                  <div
                    key={mandal}
                    className={cls(
                      'p-3 rounded-lg border transition-all',
                      healthColor[cov.health]
                    )}
                  >
                    <div className="font-medium text-sm leading-tight">{mandal}</div>
                    <div className="text-[11px] mt-1 opacity-80 font-mono">
                      {cov.last_touch_days !== null ? `${Math.round(cov.last_touch_days)}d ago` : 'never'}
                    </div>
                    <div className="text-[10px] mt-0.5 opacity-70">{cov.contact_count} contacts</div>
                    {issues.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-current/20 text-[10px] flex items-center gap-1">
                        <span>🔥</span>
                        <span>{issues.length} issue{issues.length>1?'s':''}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      
      {/* Legend */}
      <div className="mt-6 flex flex-wrap items-center gap-4 text-xs">
        <span className="text-muted uppercase tracking-wider">Legend:</span>
        {['healthy', 'moderate', 'warning', 'critical'].map(h => (
          <div key={h} className="flex items-center gap-1.5">
            <div className={cls('w-3 h-3 rounded border', healthColor[h])} />
            <span className="capitalize text-ink/75">{h}</span>
          </div>
        ))}
      </div>
      
      {/* Worst coverage list */}
      <div className="mt-8 bg-paper border border-dust/20 rounded-xl p-5">
        <h3 className="font-display text-lg font-medium text-ink mb-3">Mandals needing attention</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {DATA.coverage.filter(c => c.health === 'critical' || c.health === 'warning').map(c => (
            <div key={c.mandal} className="flex items-center justify-between px-3 py-2 bg-cream/40 rounded-lg">
              <div>
                <div className="font-medium text-sm text-ink">{c.mandal}</div>
                <div className="text-xs text-muted">{c.assembly_segment}</div>
              </div>
              <div className="text-right">
                <div className={cls('font-mono text-sm font-semibold',
                  c.health === 'critical' ? 'text-rust' : 'text-rustlt'
                )}>
                  {c.last_touch_days !== null ? `${Math.round(c.last_touch_days)}d` : 'never'}
                </div>
                <div className="text-[10px] text-muted uppercase">{c.health}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TIME BUDGET
// ============================================================
function TimeBudget() {
  const cal = DATA.calendar;
  const usedPct = (cal.used_hours / cal.total_hours) * 100;
  const freeHrs = cal.total_hours - cal.used_hours;
  
  // Group slots by day
  const byDay = useMemo(() => {
    const m = {};
    cal.slots.forEach(s => {
      if (!m[s.day]) m[s.day] = [];
      m[s.day].push(s);
    });
    return m;
  }, []);
  
  // Suggested optimal allocation for free hours: top contacts that haven't been called
  const suggestions = useMemo(() => {
    return DATA.todays_brief.slice(0, 6).map(c => ({
      name: c.name,
      mandal: c.mandal,
      duration: c.tier === 'T1' ? 0.5 : 0.25,
      tier: c.tier,
      pps: c.pps_score,
    }));
  }, []);
  
  return (
    <div className="fade-up max-w-5xl">
      <Header
        eyebrow="Time Budget"
        title="20 hours, 30,000 contacts"
        subtitle="The MP is the scarce resource — this is the optimization layer"
      />
      
      {/* Top stats */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <BigStat label="Hours allocated" value={`${cal.used_hours}`} suffix={`/ ${cal.total_hours}`} accent="ink" />
        <BigStat label="Hours free" value={`${freeHrs}`} accent="teal" />
        <BigStat label="At theoretical max" value="2.4s" subtitle="per contact / week" accent="rust" />
      </div>
      
      {/* Allocation bar */}
      <div className="mt-8 bg-paper border border-dust/20 rounded-xl p-5">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="font-display text-lg font-medium text-ink">This week's allocation</h3>
          <span className="text-sm text-muted">{usedPct.toFixed(0)}% used</span>
        </div>
        <div className="h-3 bg-cream rounded-full overflow-hidden mb-4">
          <div className="h-full bg-ink rounded-full transition-all" style={{ width: `${usedPct}%` }} />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {Object.entries(
            cal.slots.reduce((acc, s) => {
              const key = s.status === 'free' ? 'Available' : s.activity;
              acc[key] = (acc[key] || 0) + s.duration_hours;
              return acc;
            }, {})
          ).map(([act, hrs]) => (
            <div key={act} className="bg-cream/40 px-3 py-2 rounded-lg">
              <div className="text-xs text-muted">{act}</div>
              <div className="font-mono font-semibold text-ink">{hrs.toFixed(1)}h</div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Calendar */}
      <div className="mt-6 bg-paper border border-dust/20 rounded-xl p-5">
        <h3 className="font-display text-lg font-medium text-ink mb-4">Week view</h3>
        <div className="grid grid-cols-7 gap-2">
          {Object.entries(byDay).slice(0, 7).map(([day, slots]) => (
            <div key={day} className="bg-cream/40 rounded-lg p-3 min-h-[160px]">
              <div className="text-xs font-semibold text-ink mb-2 pb-1 border-b border-dust/30">{day}</div>
              <div className="space-y-1.5">
                {slots.map((s, i) => (
                  <div
                    key={i}
                    className={cls(
                      'text-[10px] px-1.5 py-1 rounded',
                      s.status === 'free'
                        ? 'bg-teal/10 text-teal border border-dashed border-teal/30'
                        : 'bg-paper text-ink border border-dust/30'
                    )}
                  >
                    <div className="font-medium leading-tight">{s.activity}</div>
                    <div className="font-mono text-[9px] opacity-60">{s.duration_hours}h</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Optimizer suggestions */}
      <div className="mt-6 bg-paper border border-rust/20 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-rust">◐</span>
          <h3 className="font-display text-lg font-medium text-ink">Suggested fill for {freeHrs}h free</h3>
        </div>
        <p className="text-sm text-muted mb-4">
          Greedy optimizer matches top-PPS contacts to free slots, biased toward geographic clustering
          to minimize travel time.
        </p>
        <div className="space-y-2">
          {suggestions.map((s, i) => (
            <div key={i} className="flex items-center justify-between bg-cream/40 px-3 py-2 rounded-lg text-sm">
              <div className="flex items-center gap-3">
                <span className="font-display text-dust w-5 text-center">{i+1}</span>
                <div>
                  <div className="font-medium text-ink">{s.name}</div>
                  <div className="text-xs text-muted">{s.mandal} · {s.tier}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted font-mono">{s.duration}h</span>
                <span className="font-mono text-sm font-semibold text-rust">{s.pps.toFixed(0)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BigStat({ label, value, suffix, subtitle, accent }) {
  const colors = {
    ink: 'text-ink',
    teal: 'text-teal',
    rust: 'text-rust',
  };
  return (
    <div className="bg-paper border border-dust/20 rounded-xl p-5">
      <div className="text-xs text-muted uppercase tracking-wider mb-2">{label}</div>
      <div className={cls('flex items-baseline gap-1', colors[accent])}>
        <span className="font-display text-4xl font-semibold">{value}</span>
        {suffix && <span className="font-mono text-sm text-muted">{suffix}</span>}
      </div>
      {subtitle && <div className="text-xs text-muted mt-1">{subtitle}</div>}
    </div>
  );
}

// ============================================================
// CONTACT DETAIL SIDE PANEL
// ============================================================
function ContactPanel({ contact, onClose }) {
  const [aiSummary, setAiSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Get this contact's interactions, grievances, reciprocity
  const interactions = useMemo(() =>
    DATA.interactions.filter(i => i.contact_id === contact.id).slice(0, 8),
    [contact.id]
  );
  const grievances = useMemo(() =>
    DATA.grievances.filter(g => g.linked_contact_id === contact.id),
    [contact.id]
  );
  const reciprocity = useMemo(() =>
    DATA.reciprocity.filter(r => r.contact_id === contact.id),
    [contact.id]
  );
  
  const days = daysAgo(contact.last_contact_date);
  
  async function generateLiveSummary() {
    setLoading(true);
    try {
      // Build a prompt for Claude
      const prompt = `You are an aide writing a 2-3 sentence briefing for an MP about why they should engage with a specific contact today. Be specific, factual, and actionable. Avoid generic statements.

CONTACT:
- Name: ${contact.name}
- Role: ${contact.role}
- Mandal: ${contact.mandal}, ${contact.assembly_segment}
- Community: ${contact.community}
- Tier: ${contact.tier}
- Estimated reach: ${contact.estimated_reach} voters
- Affinity: ${contact.affinity}
- Last contact: ${days} days ago
- Priority drivers: ${contact.top_drivers.join(', ')}
- Score: ${contact.pps_score}/100

RECENT INTERACTIONS (${interactions.length}):
${interactions.slice(0, 4).map(i => `- ${i.date.split('T')[0]}: ${i.type} re: ${i.context} (${i.outcome})`).join('\n')}

UNACKNOWLEDGED FAVORS:
${reciprocity.filter(r => !r.acknowledged && r.direction === 'to_mp').map(r => `- ${r.description}`).join('\n') || 'None'}

LOCAL GRIEVANCES THEY'VE RAISED:
${grievances.map(g => `- ${g.issue_type} (${g.severity})`).join('\n') || 'None'}

Write a 2-3 sentence briefing in plain prose. Lead with the most important reason to engage. End with one specific recommended action. No headers, no bullets.`;
      
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 300,
          messages: [{ role: "user", content: prompt }]
        })
      });
      const data = await response.json();
      const text = data.content?.[0]?.text || 'Unable to generate.';
      setAiSummary(text);
    } catch (e) {
      setAiSummary(`[Live AI unavailable in this preview. Showing template-generated context.]\n\n${contact.ai_reason_template}`);
    } finally {
      setLoading(false);
    }
  }
  
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={onClose} />
      
      {/* Panel */}
      <div className="relative w-full max-w-xl bg-paper shadow-2xl overflow-y-auto panel-enter-active">
        {/* Header */}
        <div className="sticky top-0 bg-paper border-b border-dust/20 px-6 py-4 flex items-center justify-between z-10">
          <button onClick={onClose} className="text-muted hover:text-ink text-sm flex items-center gap-1">
            ← Back
          </button>
          <div className="flex items-center gap-2">
            <button className="text-xs px-3 py-1.5 rounded-lg border border-dust/30 text-ink hover:bg-cream">Edit</button>
            <button className="text-xs px-3 py-1.5 rounded-lg bg-ink text-paper hover:bg-ink/90">Log call</button>
          </div>
        </div>
        
        {/* Identity */}
        <div className="px-6 py-6 border-b border-dust/20">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-rust/10 border border-rust/20 flex items-center justify-center flex-shrink-0">
              <span className="font-display text-2xl text-rust font-semibold">{contact.name.charAt(0)}</span>
            </div>
            <div className="flex-1">
              <h2 className="font-display text-2xl font-semibold text-ink leading-tight">{contact.name}</h2>
              <p className="text-sm text-muted mt-0.5">{contact.role}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className={cls('text-xs px-2 py-0.5 rounded border font-mono', tierColor[contact.tier])}>
                  Tier {contact.tier.slice(1)}
                </span>
                <span className={cls('text-xs px-2 py-0.5 rounded border', 
                  contact.affinity === 'supportive' ? 'border-teal/30 text-teal bg-teal/5' :
                  contact.affinity === 'neutral' ? 'border-dust/40 text-muted bg-cream' :
                  'border-rust/30 text-rust bg-rust/5'
                )}>
                  {affinityIcon[contact.affinity]} {contact.affinity}
                </span>
                <span className="text-xs px-2 py-0.5 rounded border border-dust/30 text-ink/75 bg-cream">
                  {contact.community}
                </span>
              </div>
            </div>
          </div>
          
          <div className="mt-4 grid grid-cols-3 gap-3 pt-4 border-t border-dust/20">
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">PPS</div>
              <div className="font-mono text-2xl font-semibold text-rust">{contact.pps_score.toFixed(0)}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">Reach</div>
              <div className="font-mono text-2xl font-semibold text-ink">{contact.estimated_reach.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">Last contact</div>
              <div className="font-mono text-2xl font-semibold text-ink">{days}d</div>
            </div>
          </div>
          
          <div className="mt-3 text-xs text-muted">
            {contact.mandal} · {contact.assembly_segment} · Age {contact.age} · {contact.phone}
          </div>
        </div>
        
        {/* AI BRIEF (the hero feature) */}
        <div className="px-6 py-5 border-b border-dust/20">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
              <span className="text-rust">◐</span>
              Why now
            </h3>
            <button
              onClick={generateLiveSummary}
              disabled={loading}
              className="text-xs px-3 py-1.5 rounded-lg bg-rust text-paper hover:bg-rust/90 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              {loading ? (
                <>
                  <span className="inline-block w-3 h-3 border-2 border-paper border-t-transparent rounded-full animate-spin" />
                  <span>Generating...</span>
                </>
              ) : aiSummary ? (
                'Regenerate ✨'
              ) : (
                'Generate live with Claude ✨'
              )}
            </button>
          </div>
          <div className="bg-cream/50 border border-dust/30 rounded-xl p-4">
            <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
              {aiSummary || contact.ai_reason_template}
            </p>
            {!aiSummary && (
              <p className="text-[11px] text-muted mt-2 italic">
                Template-generated context. Click "Generate live with Claude" for an AI-written briefing.
              </p>
            )}
          </div>
          
          {/* PPS components breakdown */}
          <details className="mt-4">
            <summary className="text-xs text-muted cursor-pointer hover:text-ink select-none">
              Score breakdown ▾
            </summary>
            <div className="mt-3 space-y-1.5">
              {Object.entries(contact.pps_components).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="text-xs text-ink/75 w-32">{driverLabel[k] || k}</span>
                  <div className="flex-1 h-1.5 bg-cream rounded-full overflow-hidden">
                    <div className="h-full bg-rust/60" style={{ width: `${v*100}%` }} />
                  </div>
                  <span className="text-xs font-mono text-muted w-10 text-right">{(v*100).toFixed(0)}</span>
                </div>
              ))}
              {contact.penalty > 0 && (
                <div className="flex items-center gap-2 pt-2 border-t border-dust/20 mt-2">
                  <span className="text-xs text-rust w-32">Cooldown penalty</span>
                  <span className="text-xs font-mono text-rust">−{(contact.penalty*100).toFixed(0)}</span>
                </div>
              )}
            </div>
          </details>
        </div>
        
        {/* Reciprocity */}
        {reciprocity.length > 0 && (
          <div className="px-6 py-5 border-b border-dust/20">
            <h3 className="font-display text-base font-semibold text-ink mb-3">Reciprocity ledger</h3>
            <div className="space-y-2">
              {reciprocity.map((r, i) => (
                <div key={i} className={cls(
                  'flex items-start gap-3 px-3 py-2 rounded-lg text-sm',
                  r.direction === 'to_mp' && !r.acknowledged ? 'bg-rust/5 border border-rust/20' : 'bg-cream/40'
                )}>
                  <span className={cls('text-xs font-mono', r.direction === 'to_mp' ? 'text-rust' : 'text-teal')}>
                    {r.direction === 'to_mp' ? '←' : '→'}
                  </span>
                  <div className="flex-1">
                    <div className="text-ink/85">{r.description}</div>
                    <div className="text-xs text-muted mt-0.5">
                      {fmtDate(r.date)}
                      {r.direction === 'to_mp' && !r.acknowledged && (
                        <span className="ml-2 text-rust font-medium">· unacknowledged</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Grievances linked */}
        {grievances.length > 0 && (
          <div className="px-6 py-5 border-b border-dust/20">
            <h3 className="font-display text-base font-semibold text-ink mb-3">Grievances raised</h3>
            <div className="space-y-2">
              {grievances.map((g, i) => (
                <div key={i} className="flex items-start gap-3 px-3 py-2 bg-cream/40 rounded-lg text-sm">
                  <span className={cls('text-xs px-1.5 py-0.5 rounded font-mono',
                    g.severity === 'high' ? 'bg-rust/20 text-rust' :
                    g.severity === 'medium' ? 'bg-rustlt/20 text-rust' :
                    'bg-dust/20 text-muted'
                  )}>{g.severity}</span>
                  <div className="flex-1">
                    <div className="text-ink/85">{g.issue_type}</div>
                    <div className="text-xs text-muted">{fmtDate(g.date)} · {g.status.replace('_', ' ')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Interaction history */}
        <div className="px-6 py-5">
          <h3 className="font-display text-base font-semibold text-ink mb-3">Recent interactions</h3>
          <div className="space-y-2">
            {interactions.map((i, idx) => (
              <div key={idx} className="flex items-start gap-3 px-3 py-2 bg-cream/40 rounded-lg text-sm">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">{i.type}</span>
                    <span className="text-xs text-muted">·</span>
                    <span className="text-xs text-muted">{i.context}</span>
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    {fmtDate(i.date)} · initiated by {i.initiated_by === 'MP_office' ? 'office' : 'contact'} · {i.outcome.replace('_', ' ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ALGORITHM PAGE (methodology / about)
// ============================================================
function AlgorithmPage() {
  const W = DATA.weights_used;
  return (
    <div className="fade-up max-w-4xl">
      <Header
        eyebrow="Algorithm"
        title="How Saathi thinks"
        subtitle="The scoring model, signal detection, and design principles behind the system"
      />
      
      {/* Core insight */}
      <div className="mt-8 bg-ink text-paper rounded-2xl p-7">
        <div className="text-xs uppercase tracking-widest text-rustlt mb-3">Core insight</div>
        <p className="font-display text-2xl leading-snug mb-4">
          "20 hours ÷ 30,000 contacts = 2.4 seconds per contact per week.
          This isn't a contact-management problem — it's a triage problem."
        </p>
        <p className="text-sm text-paper/75 leading-relaxed">
          The MP is the scarce resource. Saathi's job is not to "manage 30k people" — it is to
          surface the 20-50 humans the MP <em>must</em> engage with this week, and make those interactions
          feel personal and consequential.
        </p>
      </div>
      
      {/* PPS Formula */}
      <Section title="The Political Priority Score (PPS)">
        <p className="text-sm text-ink/80 leading-relaxed mb-4">
          For every contact, every night, we compute a 0–100 score that decides today's call list.
          It is a weighted sum of seven signals, minus a recent-touch penalty.
        </p>
        <div className="bg-cream/50 border border-dust/30 rounded-xl p-5 font-mono text-sm overflow-x-auto">
          <div className="text-ink">
            <span className="text-rust">PPS</span> = w₁·Influence + w₂·Decay + w₃·Trigger + w₄·ReciprocityDebt<br/>
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;+ w₅·StrategicValue + w₆·IssueVelocity + w₇·AffinityBonus<br/>
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;− <span className="text-rust">λ</span>·RecentTouchPenalty
          </div>
        </div>
        
        <div className="mt-5 space-y-2">
          {Object.entries(W).map(([k, w]) => (
            <div key={k} className="flex items-center gap-3">
              <div className="font-mono text-xs text-muted w-32">w {Object.keys(W).indexOf(k)+1}</div>
              <div className="text-sm text-ink w-40 capitalize">{k.replace(/_/g, ' ')}</div>
              <div className="flex-1 h-1.5 bg-cream rounded-full overflow-hidden">
                <div className="h-full bg-rust" style={{ width: `${w*400}%`, maxWidth: '100%' }} />
              </div>
              <div className="font-mono text-xs text-muted w-12 text-right">{w.toFixed(2)}</div>
            </div>
          ))}
        </div>
        
        <p className="text-xs text-muted mt-5 leading-relaxed">
          Weights are mode-dependent: governance-mode (shown above) pumps Issue Velocity to 0.18 and Decay to 0.20.
          Election-mode would shift these toward Influence and Strategic Value. The MP's office can re-tune via UI.
        </p>
      </Section>
      
      {/* Components */}
      <Section title="What each component measures">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Card title="Influence" sub="log(reach) × role_multiplier">
            Reach-based, log-scaled. A sarpanch with 1500 voters scores higher than a citizen activist with 200,
            but the gap is narrower than the raw numbers suggest. Log-scaling prevents superstars from dominating.
          </Card>
          <Card title="Decay" sub="1 − exp(−days / tier_halflife)">
            Tier-1 contacts decay with a 14-day half-life. T2 = 30 days. T3 = 90 days.
            A T1 untouched for 60 days is a bigger fire than a T3 for 90.
          </Card>
          <Card title="Trigger" sub="Event-based boost (last 7-21 days)">
            +0.15 per local grievance, +0.30 for direct linkage, +0.40 for unfollowed-up interactions.
            Captures "something just happened" without overwhelming the baseline.
          </Card>
          <Card title="Reciprocity Debt" sub="Unacknowledged favors, age-weighted">
            They mobilized booths, hosted the MP, defended in meetings — and we never acknowledged.
            Age weight: 0.5 fresh → 1.0 after 60 days. Old debt is heavier.
          </Card>
          <Card title="Strategic Value" sub="Coverage gap + community freshness">
            How long since the MP touched this mandal at all? How under-represented is this community
            in recent engagement? Pushes the algorithm to *break* its own echo chamber.
          </Card>
          <Card title="Issue Velocity" sub="Max heat of issues in their mandal">
            If pension delays are spiking in Sattenapalli, every Sattenapalli contact gets a boost.
            Their network is the channel back to ground truth.
          </Card>
        </div>
      </Section>
      
      {/* Cooldown */}
      <Section title="The cooldown — why we don't repeat">
        <p className="text-sm text-ink/80 leading-relaxed">
          Without dampening, the algorithm would surface the same high-PPS contacts every day.
          Each tier has a cooldown window: T1 = 5d, T2 = 10d, T3 = 21d. If contacted within
          this window, the contact's score is dampened linearly. This forces the MP's attention
          to <em>circulate</em>, not concentrate.
        </p>
      </Section>
      
      {/* Issue clustering */}
      <Section title="Issue clustering & velocity">
        <p className="text-sm text-ink/80 leading-relaxed mb-4">
          Grievances flow in from forms, WhatsApp field reports, social mentions, and news.
          Each is tagged (issue_type, mandal). We cluster, then compute:
        </p>
        <div className="bg-cream/50 border border-dust/30 rounded-xl p-5 font-mono text-sm">
          <div className="text-ink space-y-1">
            <div>velocity_raw = (count_last_7d − count_prior_7d) / max(count_prior_7d, 1)</div>
            <div>heat = 0.45·velocity + 0.30·severity_mix + 0.25·unresolved_ratio</div>
          </div>
        </div>
        <p className="text-sm text-ink/80 leading-relaxed mt-4">
          A <em>small but accelerating</em> cluster outranks a <em>large but stable</em> one.
          This is what catches problems before they explode.
        </p>
      </Section>
      
      {/* Emerging leaders */}
      <Section title="Emerging leader detection">
        <p className="text-sm text-ink/80 leading-relaxed">
          For each non-T1 contact, we count: field-report mentions, unprompted event organization,
          WhatsApp tagging by other contacts, and bottom-up interactions (they reached out to us, not vice versa).
          A weighted score surfaces 5 candidates per week. Field team verifies via phone. MP decides whether
          to engage. This turns the system from <em>defensive</em> (managing existing relationships) to
          <em>offensive</em> (finding tomorrow's allies).
        </p>
      </Section>
      
      {/* AI usage */}
      <Section title="Where the LLM earns its keep">
        <p className="text-sm text-ink/80 leading-relaxed mb-4">
          The scoring engine produces numbers. The LLM converts numbers into <em>decisions</em>.
          For each top-10 contact, Claude generates a 2-3 sentence briefing answering:
          "Why him? Why today? What do I do?"
        </p>
        <div className="bg-ink text-paper rounded-xl p-5 font-mono text-xs overflow-x-auto leading-relaxed">
          <div className="text-rustlt mb-2">// AI prompt template</div>
          <div className="opacity-80">
            "You are an aide writing a 2-3 sentence briefing for an MP<br/>
            about why they should engage with this contact today.<br/>
            Be specific, factual, actionable. Lead with the strongest reason.<br/>
            End with one specific action. No headers, no bullets.<br/>
            <br/>
            CONTACT: [contact_facts]<br/>
            RECENT INTERACTIONS: [last_4_interactions]<br/>
            UNACKNOWLEDGED FAVORS: [reciprocity_debts]<br/>
            LOCAL GRIEVANCES: [linked_grievances]<br/>
            PRIORITY DRIVERS: [top_2_drivers]"
          </div>
        </div>
        <p className="text-sm text-ink/80 leading-relaxed mt-4">
          The system also pre-generates template-based briefings as a fallback — so even if the LLM
          is down, the MP gets a usable list. AI is augmentation, not dependency.
        </p>
      </Section>
      
      {/* Production architecture */}
      <Section title="Scaling from POC (100) to production (30,000)">
        <div className="bg-cream/50 border border-dust/30 rounded-xl p-5">
          <pre className="font-mono text-xs leading-relaxed text-ink/85 overflow-x-auto whitespace-pre">{"Inbound Data\n  \u251C\u2500 Grievance forms (web/app)\n  \u251C\u2500 Field-team WhatsApp reports (NLP-tagged)\n  \u251C\u2500 Social mentions (Twitter/Insta scrape)\n  \u2514\u2500 Manual office entries\n                    \u2193\nStream Layer:  Kafka / Redis Streams\n                    \u2193\nStorage: PostgreSQL (contacts, interactions)\n         + Vector DB (embeddings for clustering)\n                    \u2193\nNightly Batch Job:\n  \u251C\u2500 Recompute PPS for all 30k contacts (~3 min)\n  \u251C\u2500 Re-cluster issues (incremental)\n  \u2514\u2500 Score emerging leaders\n                    \u2193\nReal-time Layer:\n  \u251C\u2500 FastAPI serving dashboard JSON\n  \u2514\u2500 Live LLM calls for context cards (on-demand)\n                    \u2193\nTwo Surfaces:\n  \u251C\u2500 Team Dashboard (web, this app)\n  \u2514\u2500 MP Mobile View (read-only, push notifs)"}</pre>
        </div>
      </Section>
      
      {/* Principles */}
      <Section title="Design principles">
        <div className="space-y-3">
          <Principle n="1" title="AI augments, never replaces, political judgment.">
            The MP makes every relationship decision. The system never sends anything on the MP's behalf
            without approval.
          </Principle>
          <Principle n="2" title="The team owns the workflow; the MP consumes the brief.">
            Two surfaces, same brain. The OSD/team operates with full controls; the MP gets a clean read.
          </Principle>
          <Principle n="3" title="Score, but explain.">
            Every PPS comes with its top 2 drivers. No black-box numbers.
          </Principle>
          <Principle n="4" title="Force circulation, not concentration.">
            Cooldowns prevent the same 50 people from showing up every day.
          </Principle>
          <Principle n="5" title="Track favors. Politics is reciprocity.">
            Most CRMs don't model debt. We do — and surface unacknowledged debt as a priority signal.
          </Principle>
          <Principle n="6" title="Find tomorrow's leaders, not just yesterday's.">
            Emerging-leader detection flips the system from defensive to offensive.
          </Principle>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mt-10">
      <h3 className="font-display text-2xl font-semibold text-ink mb-4">{title}</h3>
      {children}
    </div>
  );
}

function Card({ title, sub, children }) {
  return (
    <div className="bg-paper border border-dust/20 rounded-xl p-4">
      <div className="font-display text-base font-semibold text-ink">{title}</div>
      <div className="text-xs font-mono text-rust mt-0.5 mb-2">{sub}</div>
      <div className="text-sm text-ink/75 leading-relaxed">{children}</div>
    </div>
  );
}

function Principle({ n, title, children }) {
  return (
    <div className="flex gap-4 items-start">
      <div className="font-display text-3xl text-rust w-8 flex-shrink-0 leading-none">{n}</div>
      <div>
        <div className="font-medium text-ink text-sm">{title}</div>
        <div className="text-sm text-ink/70 leading-relaxed mt-0.5">{children}</div>
      </div>
    </div>
  );
}

// ============================================================
// MP VIEW (phone mockup)
// ============================================================
function MpView({ onClose }) {
  const today = DATA.todays_brief.slice(0, 5);
  const issues = DATA.issue_radar.slice(0, 3);
  const news = (DATA.news_digest?.items || []).slice(0, 2);
  const leader = DATA.emerging_leaders[0];
  const todayDate = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="relative">
        <div className="phone-frame bg-paper">
          <div className="h-full overflow-y-auto pt-8 pb-4">
            {/* Status bar */}
            <div className="sticky top-0 z-20 bg-paper/95 backdrop-blur px-5 pt-2 pb-3 border-b border-dust/20">
              <div className="text-xs text-muted font-mono flex items-center justify-between">
                <span>9:42 AM</span>
                <span>5G</span>
              </div>
              <button
                onClick={onClose}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-rust hover:text-ink"
              >
                <span>←</span>
                <span>Back to dashboard</span>
              </button>
            </div>
            
            {/* Greeting */}
            <div className="px-5 pb-4 border-b border-dust/20">
              <div className="font-display text-2xl text-ink font-semibold leading-tight">
                Good morning, MP garu
              </div>
              <div className="text-xs text-muted mt-1">{todayDate}</div>
            </div>
            
            {/* Today's contacts */}
            <div className="px-5 pt-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-rust">◐</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Today's 5</span>
              </div>
              <div className="space-y-2">
                {today.map((c, i) => (
                  <div key={c.id} className="bg-cream/60 border border-dust/20 rounded-lg px-3 py-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-medium text-sm text-ink">{c.name}</div>
                      <span className="text-[10px] font-mono px-1 py-0.5 bg-rust/10 text-rust rounded">{c.tier}</span>
                    </div>
                    <div className="text-[11px] text-muted leading-snug">
                      {c.mandal} · {c.ai_reason_template.split('.')[0]}.
                    </div>
                  </div>
                ))}
              </div>
              <button className="w-full mt-3 text-[11px] text-rust font-medium">
                See all 10 →
              </button>
            </div>
            
            {/* Issues */}
            <div className="px-5 pt-5 mt-3 border-t border-dust/20">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-rust">🔥</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">3 issues brewing</span>
              </div>
              <div className="space-y-2">
                {issues.map((iss, i) => (
                  <div key={i} className="flex items-center justify-between bg-cream/60 rounded-lg px-3 py-2">
                    <div>
                      <div className="text-sm font-medium text-ink leading-tight">{iss.issue}</div>
                      <div className="text-[11px] text-muted">{iss.mandal}</div>
                    </div>
                    <span className={cls('text-xs',
                      iss.trend === 'rising' ? 'text-rust' : 'text-muted'
                    )}>{trendIcon[iss.trend]}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Local news */}
            {news.length > 0 && (
              <div className="px-5 pt-5 mt-3 border-t border-dust/20">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-rust">N</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">Local news watch</span>
                </div>
                <div className="space-y-2">
                  {news.map((item, i) => (
                    <div key={i} className="bg-cream/60 border border-dust/20 rounded-lg px-3 py-2.5">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cls(
                          'text-[10px] font-mono px-1.5 py-0.5 rounded',
                          item.priority === 'high' ? 'bg-rust/10 text-rust' : 'bg-sage/10 text-sage'
                        )}>{item.priority}</span>
                        <span className="text-[11px] text-muted">{item.mandal}</span>
                      </div>
                      <div className="text-sm font-medium text-ink leading-tight">{item.headline}</div>
                      <div className="text-[11px] text-ink/70 mt-1 leading-snug">{item.recommended_action}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Emerging leader */}
            {leader && (
              <div className="px-5 pt-5 mt-3 border-t border-dust/20">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-rust">◇</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted">Name to know</span>
                </div>
                <div className="bg-rust/5 border border-rust/20 rounded-lg p-3">
                  <div className="font-medium text-sm text-ink">{leader.name}</div>
                  <div className="text-[11px] text-muted">{leader.mandal} · {leader.role}</div>
                  <div className="text-[11px] text-ink/75 mt-1.5 leading-snug">
                    {leader.signals[0]}
                  </div>
                </div>
              </div>
            )}
            
            {/* Time */}
            <div className="px-5 pt-5 mt-3 border-t border-dust/20 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted uppercase tracking-wider">This week</span>
                <span className="font-mono text-sm text-ink">{DATA.calendar.used_hours}/{DATA.calendar.total_hours}h</span>
              </div>
              <div className="h-1.5 bg-cream rounded-full overflow-hidden mt-2">
                <div className="h-full bg-rust rounded-full" style={{ width: `${(DATA.calendar.used_hours/DATA.calendar.total_hours)*100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// HEADER (reusable)
// ============================================================
function Header({ eyebrow, title, subtitle, right }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-xs font-semibold text-rust uppercase tracking-widest mb-2">{eyebrow}</div>
        <h2 className="font-display text-4xl font-semibold text-ink leading-tight">{title}</h2>
        {subtitle && <p className="text-sm text-muted mt-2 max-w-2xl">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

// ============================================================
// MAIN APP
// ============================================================
function App() {
  const [active, setActive] = useState('today');
  const [selectedContact, setSelectedContact] = useState(null);
  const [mpViewOpen, setMpViewOpen] = useState(false);
  const [approved, setApproved] = useState(false);
  
  // Re-mount section on tab change for fade animation
  const sectionKey = active;
  
  return (
    <div className="min-h-screen bg-paper flex">
      <Sidebar active={active} setActive={setActive} onOpenMpView={() => setMpViewOpen(true)} />
      
      <main className="flex-1 overflow-x-hidden">
        <div className="px-10 py-10" key={sectionKey}>
          {active === 'today'    && <TodayBrief onSelectContact={setSelectedContact} approved={approved} setApproved={setApproved} />}
          {active === 'contacts' && <ContactsList onSelectContact={setSelectedContact} />}
          {active === 'issues'   && <IssueRadar />}
          {active === 'leaders'  && <EmergingLeaders onSelectContact={setSelectedContact} />}
          {active === 'news'     && <LocalNews />}
          {active === 'map'      && <CoverageMap />}
          {active === 'time'     && <TimeBudget />}
          {active === 'algo'     && <AlgorithmPage />}
        </div>
      </main>
      
      {selectedContact && <ContactPanel contact={selectedContact} onClose={() => setSelectedContact(null)} />}
      {mpViewOpen && <MpView onClose={() => setMpViewOpen(false)} />}
    </div>
  );
}

// Error boundary
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return React.createElement('div', { style: { padding: '40px', fontFamily: 'monospace' } },
        React.createElement('h1', { style: { color: '#C8541E' } }, 'Saathi — Render Error'),
        React.createElement('pre', { style: { whiteSpace: 'pre-wrap', marginTop: '20px', fontSize: '13px' } },
          this.state.error.toString() + '\n\n' + (this.state.error.stack || ''))
      );
    }
    return this.props.children;
  }
}

try {
  ReactDOM.createRoot(document.getElementById('root')).render(
    React.createElement(ErrorBoundary, null, React.createElement(App))
  );
} catch (e) {
  document.getElementById('root').innerHTML = '<div style="padding:40px;font-family:monospace"><h1 style="color:#C8541E">Saathi — Init Error</h1><pre>' + e.toString() + '\n\n' + (e.stack||'') + '</pre></div>';
}
