/* Pathwisse Responsive Capsule Header interactions + cross-domain session awareness */
(() => {
  'use strict';
  const header = document.querySelector('.header.site-nav');
  if (!header) return;

  const triggers = [...header.querySelectorAll('[data-menu]')];
  const mobileToggle = header.querySelector('#mobile-menu-toggle');
  const mobilePanel = header.querySelector('#mobilepanel');
  let active = null;

  function closeAllDropdowns(restore = false) {
    if (!active) return;
    const { button, menu } = active;
    active = null;
    button.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
    if (restore) button.focus();
  }

  function closeMobile(restore = false) {
    closeAllDropdowns();
    if (mobilePanel) mobilePanel.hidden = true;
    if (mobileToggle) {
      mobileToggle.setAttribute('aria-expanded', 'false');
      mobileToggle.setAttribute('aria-label', 'Open navigation menu');
      if (restore) mobileToggle.focus();
    }
  }

  for (const btn of triggers) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const menuId = btn.getAttribute('aria-controls');
      const menu = menuId ? document.getElementById(menuId) : null;
      if (!menu) return;
      const wasOpen = active?.button === btn;
      closeAllDropdowns();
      if (!wasOpen) {
        menu.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        active = { button: btn, menu };
      }
    });
  }

  if (mobileToggle && mobilePanel) {
    mobileToggle.addEventListener('click', () => {
      const willOpen = mobilePanel.hidden;
      closeAllDropdowns();
      mobilePanel.hidden = !willOpen;
      mobileToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      mobileToggle.setAttribute('aria-label', willOpen ? 'Close navigation menu' : 'Open navigation menu');
      if (willOpen) mobilePanel.querySelector('summary')?.focus();
    });
  }

  header.addEventListener('click', (e) => {
    if (e.target.closest('a[href]')) closeMobile();
  });

  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) closeMobile();
  });

  window.addEventListener('hashchange', () => closeMobile());
  window.addEventListener('popstate', () => closeMobile());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (active) {
        e.preventDefault();
        closeAllDropdowns(true);
      } else if (mobilePanel && !mobilePanel.hidden) {
        e.preventDefault();
        closeMobile(true);
      }
    }
  });

  document.addEventListener('pw:header-close', () => closeMobile());

  // Cross-application session awareness & preview/local wiring
  if (location.hostname === '127.0.0.1') {
    location.replace(location.href.replace('://127.0.0.1', '://localhost'));
    return;
  }
  const isLocal = location.hostname === 'localhost';
  const isAmplifyPreview = location.hostname.endsWith('.amplifyapp.com');
  const appOrigin = isLocal
    ? 'http://localhost:5173'
    : isAmplifyPreview
      ? 'https://pathwisse-app.gmdwahab.workers.dev'
      : 'https://app.pathwisse.com';
  const apiOrigin = appOrigin;

  const actions = header.querySelector('.actions');
  const defaultAuthEls = actions ? [...actions.querySelectorAll('.login,.header-start')] : [];
  header.querySelectorAll('a[href="/login"]').forEach((a) => {
    a.href = `${appOrigin}/auth/login`;
  });
  header.querySelectorAll('a[href="/signup"]').forEach((a) => {
    a.href = `${appOrigin}/auth/signup`;
  });
  header.querySelectorAll('[data-start]').forEach((startBtn) => {
    startBtn.addEventListener(
      'click',
      (e) => {
        e.stopImmediatePropagation();
        location.assign(`${appOrigin}/auth/signup`);
      },
      true
    );
  });

  function showLoggedOut() {
    if (!actions) return;
    actions.querySelector('[data-pw-dashboard]')?.remove();
    for (const el of defaultAuthEls) el.hidden = false;
    if (mobilePanel) {
      mobilePanel.querySelector('[data-pw-dashboard-mobile]')?.remove();
      const mLogin = mobilePanel.querySelector('a[href*="/login"],a[href*="/auth/login"]');
      if (mLogin) mLogin.hidden = false;
    }
  }

  async function syncSession() {
    try {
      const res = await fetch(`${apiOrigin}/api/v1/auth/session-status`, {
        method: 'GET',
        credentials: 'include',
      });
      if (!res.ok) {
        showLoggedOut();
        return;
      }
      const data = await res.json();
      if (!data || !data.authenticated || !actions) {
        showLoggedOut();
        return;
      }
      if (actions.querySelector('[data-pw-dashboard]')) return;
      const toggleBtn = actions.querySelector('.mobile-toggle');
      const pill = document.createElement('a');
      pill.href = `${appOrigin}/home`;
      pill.className = 'header-start';
      pill.setAttribute('data-pw-dashboard', '1');
      if (data.displayName) pill.title = data.displayName;
      pill.style.cssText = 'display:inline-flex;align-items:center;gap:8px;text-decoration:none;';
      const badge = document.createElement('span');
      badge.textContent = data.avatarInitials || 'PW';
      badge.style.cssText =
        'display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:rgba(255,255,255,0.2);font-size:11px;font-weight:700;';
      const label = document.createElement('span');
      label.textContent = 'Go to Dashboard';
      pill.append(badge, label);
      for (const el of defaultAuthEls) el.hidden = true;
      if (toggleBtn) actions.insertBefore(pill, toggleBtn);
      else actions.append(pill);
      if (mobilePanel) {
        const mLogin = mobilePanel.querySelector('a[href*="/login"],a[href*="/auth/login"]');
        if (mLogin) {
          mLogin.hidden = true;
          if (!mobilePanel.querySelector('[data-pw-dashboard-mobile]')) {
            const mDash = document.createElement('a');
            mDash.href = `${appOrigin}/home`;
            mDash.className = 'mobile-direct';
            mDash.setAttribute('data-pw-dashboard-mobile', '1');
            mDash.textContent = 'Go to Dashboard';
            mLogin.after(mDash);
          }
        }
      }
    } catch {
      showLoggedOut();
    }
  }
  syncSession();
  addEventListener('pageshow', syncSession);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncSession();
  });
})();
