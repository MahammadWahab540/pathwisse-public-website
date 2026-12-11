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
          { name: "Stripe", category: "Financial Infrastructure", logo: '/logos/stripe.svg', wordmark: true },
          { name: "Vercel", category: "Frontend Cloud", logo: '/logos/vercel.svg' },
          { name: "Cloudflare", category: "Edge & Security", logo: '/logos/cloudflare.svg' },
          { name: "Figma", category: "Collaborative Design", logo: '/logos/figma.svg' },
          { name: "Datadog", category: "Cloud Observability", logo: '/logos/datadog.svg' },
          { name: "Anthropic", category: "AI Safety & Research", logo: '/logos/anthropic.svg' }
        ]
      },
      {
        id: 'startups',
        mode: 'rtl',
        label: 'Startups, emerging technology companies and enterprises',
        items: [
          { name: "Linear", category: "Product Operations", logo: '/logos/linear.svg' },
          { name: "Supabase", category: "Postgres Platform", logo: '/logos/supabase.svg' },
          { name: "Raycast", category: "Developer Workflow", logo: '/logos/raycast.svg' },
          { name: "Notion", category: "Connected Workspace", logo: '/logos/notion.svg' },
          { name: "PlanetScale", category: "Distributed SQL", logo: '/logos/planetscale.svg' },
          { name: "Retool", category: "Internal Tooling", logo: '/logos/retool.svg' },
          { name: "PostHog", category: "Product Analytics", logo: '/logos/posthog.svg' },
          { name: "Resend", category: "Developer Email", logo: '/logos/resend.svg' }
        ]
      },
      {
        id: 'universities',
        mode: 'ltr',
        label: 'Universities and educational institutions',
        items: [
          { name: "MIT OpenCourseWare", category: "Engineering & CS" },
          { name: "Stanford Online", category: "Systems & AI" },
          { name: "Carnegie Mellon", category: "Computer Science" },
          { name: "UC Berkeley", category: "Data & Computing" },
          { name: "ETH Zürich", category: "Applied Science" },
          { name: "University of Oxford", category: "Research & Tech" },
          { name: "IIT Madras", category: "Engineering Cohort" }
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
        ${item.logo ? `<img class="glw-mark${item.wordmark ? ' glw-wordmark' : ''}" src="${this.esc(item.logo)}" alt="" width="${item.wordmark ? 64 : 28}" height="28" decoding="async">` : ''}
        ${item.wordmark ? '' : `<span class="glw-name">${this.esc(item.name)}</span>`}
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
