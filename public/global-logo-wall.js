/* Centralised GlobalLogoWall Data & Reusable Component */
(() => {
  'use strict';

  const LOGO_WALL_DATA = {
    heading: 'SHARED AROUND THE WORLD',
    subtitle: 'A growing community of learners and professionals across technology & learning ecosystems.',
    disclaimer: 'Illustrative ecosystem examples — affiliations subject to verification.',
    rows: [
      {
        id: 'global',
        mode: 'static',
        label: 'Featured global technology companies',
        items: [
          { name: 'Stripe', category: 'Financial Infrastructure', color: '#635BFF', icon: '<path d="M13.5 9.2c0-1.1.9-1.5 2.3-1.5 2.1 0 4.7.6 6.8 1.8V4.2C20.3 3.3 18 2.9 15.8 2.9 10.7 2.9 7.3 5.5 7.3 9.9c0 6.8 9.4 5.7 9.4 8.7 0 1.3-1.1 1.7-2.6 1.7-2.3 0-5.2-.9-7.5-2.3v5.4c2.5 1.1 5.1 1.6 7.5 1.6 5.2 0 8.8-2.6 8.8-7.1-.1-7.4-9.4-6-9.4-8.7z"/>' },
          { name: 'Vercel', category: 'Frontend Cloud', color: '#132B4F', icon: '<path d="M12 4L22 21H2L12 4z"/>' },
          { name: 'Cloudflare', category: 'Edge & Security', color: '#F38020', icon: '<path d="M18.6 15.6H6.2a3.2 3.2 0 0 1-.4-6.4A4.8 4.8 0 0 1 15 8.1a3.6 3.6 0 0 1 3.6 3.4 2.1 2.1 0 0 1 0 4.1z"/>' },
          { name: 'Figma', category: 'Collaborative Design', color: '#0ACF83', icon: '<circle cx="15" cy="12" r="2.8" fill="#1ABCFE"/><path d="M9 6.4A2.8 2.8 0 0 1 11.8 3.6H15v5.6h-3.2A2.8 2.8 0 0 1 9 6.4z" fill="#F24E1E"/><path d="M15 3.6h3.2a2.8 2.8 0 0 1 0 5.6H15V3.6z" fill="#FF7262"/><path d="M9 12a2.8 2.8 0 0 1 2.8-2.8H15v5.6h-3.2A2.8 2.8 0 0 1 9 12z" fill="#A259FF"/><path d="M9 17.6a2.8 2.8 0 0 1 2.8-2.8H15v2.8a2.8 2.8 0 1 1-6 0z" fill="#0ACF83"/>' },
          { name: 'Datadog', category: 'Cloud Observability', color: '#632CA6', icon: '<path d="M12 3l7 4v10l-7 4-7-4V7l7-4zm0 4.5L8.5 9.5v5L12 16.5l3.5-2v-5L12 7.5z"/>' },
          { name: 'Anthropic', category: 'AI Safety & Research', color: '#D97757', icon: '<path d="M14.8 4h-2.6L7 20h2.7l1.1-3.4h5.4L17.3 20H20L14.8 4zm-3.1 10.2l1.8-5.6 1.8 5.6h-3.6z"/>' }
        ]
      },
      {
        id: 'startups',
        mode: 'rtl',
        label: 'Startups, emerging technology companies and enterprises',
        items: [
          { name: 'Linear', category: 'Product Operations', color: '#5E6AD2', icon: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.5 14.5l8-8M9 17.5l8.5-8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
          { name: 'Supabase', category: 'Postgres Platform', color: '#3ECF8E', icon: '<path d="M13.2 21.2c-.5.6-1.5.2-1.5-.6V13H5.4c-.9 0-1.4-1-.8-1.7L12.8 2.8c.5-.6 1.5-.2 1.5.6V11h6.3c.9 0 1.4 1 .8 1.7l-8.2 8.5z"/>' },
          { name: 'Raycast', category: 'Developer Workflow', color: '#FF6363', icon: '<path d="M6.2 14.5L4 12.3 12.3 4l2.2 2.2-8.3 8.3zm3.6 3.6l-2.2-2.2L15.9 7.6l2.2 2.2-8.3 8.3zm4.5 2.4L19.5 15l1.5 1.5-5.2 5.2-1.5-1.2z"/>' },
          { name: 'Notion', category: 'Connected Workspace', color: '#132B4F', icon: '<path d="M5 5.5l2.2-.5 9.8 11.2V6.2L19 5.8v12.8l-2.3.4L7 7.8v10.4L5 18.5V5.5z"/>' },
          { name: 'PlanetScale', category: 'Distributed SQL', color: '#132B4F', icon: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 18L18 6" stroke="currentColor" stroke-width="2"/>' },
          { name: 'Retool', category: 'Internal Tooling', color: '#3D3D3D', icon: '<rect x="4" y="4" width="7" height="5" rx="1.5"/><rect x="13" y="4" width="7" height="5" rx="1.5"/><rect x="4" y="11" width="16" height="4" rx="1.5"/><rect x="4" y="17" width="10" height="3" rx="1.5"/>' },
          { name: 'PostHog', category: 'Product Analytics', color: '#F54E00', icon: '<path d="M4 17V7l4 3 4-4 4 4 4-3v10H4z"/>' },
          { name: 'Resend', category: 'Developer Email', color: '#132B4F', icon: '<path d="M4 6h16v12H4V6zm2 2l6 4.5L18 8v-.5H6V8z"/>' }
        ]
      },
      {
        id: 'universities',
        mode: 'ltr',
        label: 'Universities and educational institutions',
        items: [
          { name: 'MIT OpenCourseWare', category: 'Engineering & CS', color: '#A31F34', icon: '<path d="M4 5h3v14H4V5zm5 0h3v9H9V5zm5 0h3v14h-3V5zm5 5h3v9h-3v-9z"/>' },
          { name: 'Stanford Online', category: 'Systems & AI', color: '#8C1515', icon: '<path d="M12 3l8 4v5c0 4.8-3.4 8.7-8 9.8-4.6-1.1-8-5-8-9.8V7l8-4z"/>' },
          { name: 'Carnegie Mellon', category: 'Computer Science', color: '#C41230', icon: '<path d="M4 6h16v3H4V6zm2 5h12v3H6v-3zm-2 5h16v3H4v-3z"/>' },
          { name: 'UC Berkeley', category: 'Data & Computing', color: '#003262', icon: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="2"/>' },
          { name: 'ETH Zürich', category: 'Applied Science', color: '#215CAF', icon: '<polygon points="12,3 21,8 21,16 12,21 3,16 3,8" fill="none" stroke="currentColor" stroke-width="2"/>' },
          { name: 'University of Oxford', category: 'Research & Tech', color: '#002147', icon: '<path d="M4 6l8-3 8 3v6c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z" fill="none" stroke="currentColor" stroke-width="2"/>' },
          { name: 'IIT Madras', category: 'Engineering Cohort', color: '#7B1E26', icon: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3"/>' }
        ]
      }
    ]
  };

  class GlobalLogoWall {
    constructor(root, config = LOGO_WALL_DATA) {
      this.root = root;
      this.config = config;
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.render();
      this.bind();
    }

    renderItem(item) {
      return `<button type="button" class="glw-item" data-org="${this.esc(item.name)}" data-cat="${this.esc(item.category)}" aria-label="${this.esc(item.name)} — ${this.esc(item.category)}">
        <svg class="glw-mark" viewBox="0 0 24 24" style="color:${this.esc(item.color)}" fill="currentColor" aria-hidden="true">${item.icon}</svg>
        <span class="glw-name">${this.esc(item.name)}</span>
        <span class="glw-tip" role="tooltip"><strong>${this.esc(item.name)}</strong><small>${this.esc(item.category)}</small></span>
      </button>`;
    }

    esc(s) {
      return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    render() {
      const { heading, subtitle, disclaimer, rows } = this.config;
      const rowsHtml = rows.map(row => {
        const itemsHtml = row.items.map(i => this.renderItem(i)).join('');
        if (row.mode === 'static' || this.reduced) {
          return `<div class="glw-row glw-static" role="region" aria-label="${this.esc(row.label)}">${itemsHtml}</div>`;
        }
        return `<div class="glw-row glw-marquee" data-dir="${row.mode}" role="region" aria-label="${this.esc(row.label)}">
          <div class="glw-track">${itemsHtml}<span class="glw-dup" aria-hidden="true">${itemsHtml}</span></div>
        </div>`;
      }).join('');

      this.root.innerHTML = `
        <div class="glw-head">
          <h2 id="netTitle" class="glw-heading">${this.esc(heading)}</h2>
          <p class="glw-sub">${this.esc(subtitle)}</p>
          <p class="glw-note">${this.esc(disclaimer)}</p>
        </div>
        <div class="glw-rows">${rowsHtml}</div>
      `;
    }

    bind() {
      // Calibrate marquee speed to ~30px/sec (within 25-35px/sec)
      this.root.querySelectorAll('.glw-marquee').forEach(row => {
        const track = row.querySelector('.glw-track');
        if (!track) return;
        const halfWidth = track.scrollWidth / 2 || 960;
        const duration = Math.max(20, Math.round(halfWidth / 30));
        track.style.setProperty('--glw-dur', `${duration}s`);

        // Touch / pointer horizontal drag support
        let dragging = false, startX = 0, offset = 0;
        row.addEventListener('pointerdown', e => {
          if (e.pointerType === 'mouse') return;
          dragging = true;
          startX = e.clientX;
          row.classList.add('is-dragging');
          row.setPointerCapture(e.pointerId);
        });
        row.addEventListener('pointermove', e => {
          if (!dragging) return;
          offset = Math.max(-180, Math.min(180, e.clientX - startX));
          track.style.setProperty('--glw-drag', `${offset}px`);
        });
        const endDrag = () => {
          if (!dragging) return;
          dragging = false;
          offset = 0;
          track.style.setProperty('--glw-drag', '0px');
          row.classList.remove('is-dragging');
        };
        row.addEventListener('pointerup', endDrag);
        row.addEventListener('pointercancel', endDrag);
      });

      // Contextual focus: dim neighbouring items when one item is hovered/focused
      this.root.querySelectorAll('.glw-row').forEach(row => {
        const items = [...row.querySelectorAll('.glw-item')];
        items.forEach(item => {
          const activate = () => row.classList.add('has-focus');
          const deactivate = () => row.classList.remove('has-focus');
          item.addEventListener('mouseenter', activate);
          item.addEventListener('mouseleave', deactivate);
          item.addEventListener('focus', activate);
          item.addEventListener('blur', deactivate);
        });
      });

      // Pause marquees when outside viewport
      if ('IntersectionObserver' in window) {
        const obs = new IntersectionObserver(entries => {
          entries.forEach(e => {
            this.root.classList.toggle('is-offscreen', !e.isIntersecting);
          });
        }, { threshold: 0.01 });
        obs.observe(this.root);
      }
    }
  }

  window.GlobalLogoWall = GlobalLogoWall;
  window.LOGO_WALL_DATA = LOGO_WALL_DATA;
})();
