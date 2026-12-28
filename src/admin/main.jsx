import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { api, Btn, Icon, Mark, Overlays, Problems, Skeleton, Text, useRoute, whenSignedOut, go, Empty } from './lib.jsx';
import { PostList, PostEditor } from './posts.jsx';
import { PageList, PageEditor } from './pages.jsx';
import { LetterList, LetterEditor, Subscribers } from './letters.jsx';
import { MediaPage } from './media.jsx';
import { Activity, Banners, Dashboard, Demos, Inbox, Organise, Password, Redirects, Settings, Team } from './people.jsx';

const menu = [
  ['', [['/', 'Overview', 'chart']]],
  ['Content', [['/articles', 'Articles', 'openbook'], ['/pages', 'Pages', 'document'], ['/media', 'Media', 'eye'], ['/organise', 'Organise', 'bookmark'], ['/banners', 'Banners and buttons', 'target']]],
  ['Audience', [['/newsletters', 'Newsletters', 'mail'], ['/subscribers', 'Subscribers', 'people', true], ['/enquiries', 'Enquiries', 'briefcase'], ['/demos', 'Demo requests', 'calendar']]],
  ['Website', [['/redirects', 'Redirects', 'branch'], ['/settings', 'Settings', 'system'], ['/team', 'Team', 'shield', true], ['/activity', 'Activity', 'clock', true]]],
];
function screen(r, user, ai) {
  const [, a, b] = r.split('/'), p = { user };
  if (r === '/') return <Dashboard {...p} />;
  if (a === 'articles') return b ? <PostEditor key={b} id={b} ai={ai} {...p} /> : <PostList />;
  if (a === 'pages') { const path = b === 'home' ? '/' : b === 'at' ? r.slice('/pages/at'.length) : ''; return path ? <PageEditor key={path} path={path} /> : <PageList />; }
  if (a === 'newsletters') return b ? <LetterEditor key={b} id={b} {...p} /> : <LetterList />;
  if (a === 'organise') return <Organise key={b} tab={b || 'categories'} />;
  const one = { media: MediaPage, banners: Banners, subscribers: Subscribers, enquiries: Inbox, demos: Demos, redirects: Redirects, settings: Settings, team: Team, activity: Activity }[a];
  const adminOnly = menu.flatMap(m => m[1]).find(m => m[0] === '/' + a)?.[3];
  if (!one) return <Empty title="That screen does not exist" action={<Btn href="#/">Go to Overview</Btn>}>Choose another from the menu.</Empty>;
  if (adminOnly && user.role !== 'admin') return <Empty title="Only admins can open this">Ask an admin if you need something from here.</Empty>;
  const S = one; return <S {...p} />;
}
function Login({ onDone, again }) {
  const [v, set] = useState({ email: '', password: '' }), [error, fail] = useState(null), [busy, act] = useState(false);
  const save = async e => { e.preventDefault(); act(true); fail(null); try { onDone((await api('login', 'POST', v)).user); } catch (x) { fail(x); act(false); } };
  return <form class="stack" onSubmit={save}><h1>{again ? 'Sign in again' : 'Content studio'}</h1>{again && <p class="hint">Your session ended. The page behind this keeps your work.</p>}<Problems error={error} /><Text label="Email" type="email" autoComplete="username" required value={v.email} onChange={email => set({ ...v, email })} /><Text label="Password" type="password" autoComplete="current-password" required value={v.password} onChange={password => set({ ...v, password })} /><button class="b b-solid" disabled={busy} aria-busy={busy ? 'true' : undefined}>Sign in</button>{!again && <p class="hint">Forgotten it? An admin can give you a temporary one.</p>}</form>;
}
const Gate = ({ children }) => <div class="gate g-f g-wash"><main class="gate-in"><a class="brand" href="/"><Mark />Pathwisse</a>{children}</main></div>;
function Studio() {
  const [s, set] = useState(null), [out, setOut] = useState(false), [nav, setNav] = useState(false), r = useRoute();
  const load = () => api('session').then(set, e => set({ error: e }));
  useEffect(() => { load(); whenSignedOut(() => setOut(true)); }, []);
  useEffect(() => { setNav(false); if (s?.user) { const name = menu.flatMap(m => m[1]).filter(m => r === m[0] || (m[0] !== '/' && r.startsWith(m[0]))).pop()?.[1] || 'Overview'; document.title = `${name} | Pathwisse content studio`; document.getElementById('main')?.focus({ preventScroll: true }); scrollTo(0, 0); } }, [r, !!s?.user]);
  if (!s) return <Gate><Skeleton rows={3} /></Gate>;
  if (s.error) return <Gate><h1>The studio did not open</h1><p>{s.error.message}</p><Btn kind="solid" onClick={load}>Try again</Btn></Gate>;
  if (!s.configured) return <Gate><h1>No database yet</h1><p>The website works as it is. To edit it here, a developer connects a PostgreSQL database with DATABASE_URL and runs the setup once. The steps are in the README.</p></Gate>;
  if (!s.ready) return <Gate><h1>One step left</h1><p>The database is connected but has no accounts. A developer runs the setup command from the README to create the first admin.</p><Btn kind="solid" onClick={load}>Check again</Btn></Gate>;
  if (!s.user) return <Gate><Login onDone={user => set({ ...s, user })} /></Gate>;
  if (s.user.mustChange) return <Gate><Password first onDone={load} /></Gate>;
  const on = p => r === p || (p !== '/' && r.startsWith(p));
  return <div class="shell"><a class="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a><header class="topbar"><button type="button" class="ibtn" aria-label="Menu" aria-expanded={nav} onClick={() => setNav(!nav)}><Icon name={nav ? 'close' : 'menu'} /></button><a class="brand" href="#/"><Mark />Pathwisse</a></header>
    <nav class={nav ? 'side open' : 'side'} aria-label="Content studio"><a class="brand" href="#/"><Mark />Pathwisse</a><div class="side-list">{menu.map(([t, items]) => <div key={t}>{t && <h2>{t}</h2>}<ul>{items.filter(i => !i[3] || s.user.role === 'admin').map(([p, n, i]) => <li key={p}><a href={'#' + p} aria-current={on(p) ? 'page' : undefined}><Icon name={i} size={19} />{n}</a></li>)}</ul></div>)}</div><div class="side-end"><a href="/" target="_blank" rel="noopener">View website</a><p><b>{s.user.name}</b><span>{s.user.role === 'admin' ? 'Admin' : 'Editor'}</span></p><button type="button" onClick={async () => { await api('logout', 'POST').catch(() => {}); go('/'); set({ ...s, user: null }); }}>Sign out</button></div></nav>{nav && <button type="button" class="scrim" aria-label="Close menu" onClick={() => setNav(false)} />}
    <main id="main" class="main" tabIndex={-1}>{screen(r, s.user, s.ai)}</main>{out && <div class="again" role="dialog" aria-modal="true" aria-label="Sign in again"><div class="gate-in"><Login again onDone={() => setOut(false)} /></div></div>}</div>;
}
document.getElementById('app').textContent = '';
render(<><Studio /><Overlays /></>, document.getElementById('app'));
