/**
 * Sidebar navigasi. Markup tunggal untuk seluruh halaman, dibangun dari
 * appConfig agar penambahan halaman cukup di satu tempat.
 */

import { appConfig, navGroups } from '../config/appConfig.js';
import { icon } from './icons.js';

const BASE = import.meta.env.BASE_URL || '/';
function withBase(path) {
  if (!path || path.startsWith('http')) return path;
  return BASE + String(path).replace(/^\/+/, '');
}

function renderNavItem(item, activeKey) {
  const isActive = item.key === activeKey;
  return `
    <li>
      <a class="nav__link${isActive ? ' is-active' : ''}" href="${withBase(item.href)}"
         ${isActive ? 'aria-current="page"' : ''}>
        ${icon(item.icon)}
        <span>${item.label}</span>
        ${item.code ? `<span class="nav__badge">${item.code}</span>` : ''}
      </a>
    </li>`;
}

function renderNavGroup(group, activeKey) {
  return `
    <div class="sidebar__group">
      <p class="sidebar__group-label">${group.label}</p>
      <ul class="nav__list">
        ${group.items.map((item) => renderNavItem(item, activeKey)).join('')}
      </ul>
    </div>`;
}

export function renderSidebar(container, activeKey = 'overview') {
  if (!container) return;

  container.innerHTML = `
    <a class="sidebar__brand" href="${withBase('/')}" aria-label="${appConfig.name} — Overview">
      <span class="sidebar__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 15c2 0 3-3 5-3s3 3 5 3 3-3 5-3 3 3 5 3" />
          <path d="M3 19c2 0 3-3 5-3s3 3 5 3 3-3 5-3 3 3 5 3" opacity=".55" />
          <path d="M12 3v6" />
          <circle cx="12" cy="3" r="1.2" />
        </svg>
      </span>
      <span class="sidebar__brand-text">
        <span class="sidebar__brand-name">${appConfig.shortName} Research</span>
        <span class="sidebar__brand-sub">${appConfig.tagline}</span>
      </span>
    </a>

    <nav class="sidebar__nav" aria-label="Navigasi utama">
      ${navGroups.map((group) => renderNavGroup(group, activeKey)).join('')}
    </nav>

    <div class="sidebar__foot">
      <span class="pill pill--mono pill--outline">${appConfig.phase}</span>
      <p class="sidebar__foot-note">
        Visualisasi sebaran FMD. Interpretasi mengikuti batasan metodologi penelitian.
      </p>
      <span class="sidebar__version">v${appConfig.version} · ${appConfig.study.platform}</span>
    </div>
  `;
}

export function setupDrawer() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const scrim = document.querySelector('[data-scrim]');
  const sidebar = document.querySelector('[data-sidebar]');
  if (!toggle || !sidebar) return;

  const close = () => {
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    const isOpen = document.body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  scrim?.addEventListener('click', close);

  sidebar.addEventListener('click', (event) => {
    if (event.target.closest('a')) close();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) close();
  });
}
