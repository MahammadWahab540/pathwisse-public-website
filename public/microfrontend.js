/* Pathwisse Microfrontend (MFE) Adapter — Web Component & Host Mount API */
(() => {
  'use strict';

  class PathwisseLogoWallElement extends HTMLElement {
    connectedCallback() {
      if (this._mounted) return;
      this._mounted = true;
      const baseUrl = this.getAttribute('base-url') || '';
      const shadow = this.attachShadow({ mode: 'open' });

      const tokensLink = document.createElement('link');
      tokensLink.rel = 'stylesheet';
      tokensLink.href = `${baseUrl}/tokens.css`;

      const stylesLink = document.createElement('link');
      stylesLink.rel = 'stylesheet';
      stylesLink.href = `${baseUrl}/home.css`;

      const container = document.createElement('section');
      container.className = 'glw-section';
      container.setAttribute('aria-label', 'Shared Around the World');

      shadow.append(tokensLink, stylesLink, container);

      const mount = () => {
        if (window.GlobalLogoWall) new window.GlobalLogoWall(container);
      };

      if (window.GlobalLogoWall) {
        mount();
      } else {
        const script = document.createElement('script');
        script.src = `${baseUrl}/global-logo-wall.js`;
        script.onload = mount;
        shadow.appendChild(script);
      }
    }
  }

  if (!customElements.get('pathwisse-logo-wall')) {
    customElements.define('pathwisse-logo-wall', PathwisseLogoWallElement);
  }

  window.PathwisseMFE = {
    name: '@pathwisse/public-website',
    version: '0.1.0',
    mountLogoWall(target, options = {}) {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return null;
      const widget = document.createElement('pathwisse-logo-wall');
      if (options.baseUrl) widget.setAttribute('base-url', options.baseUrl);
      el.replaceChildren(widget);
      return () => widget.remove();
    }
  };
})();
