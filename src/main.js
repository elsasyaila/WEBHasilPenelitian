/**
 * Bootstrap aplikasi: memuat CSS global, merender kerangka (sidebar dan
 * topbar), dan menyiapkan perilaku umum. Setiap halaman hanya perlu
 * menyediakan konten utamanya sendiri.
 */

import './css/variables.css';
import './css/reset.css';
import './css/layout.css';
import './css/components.css';
import './css/responsive.css';

import { getPageMeta } from './js/config/appConfig.js';
import { renderSidebar, setupDrawer } from './js/components/sidebar.js';
import { renderTopbar } from './js/components/topbar.js';
import { setErrorNotifier } from './js/utils/errorHandler.js';
import { notify } from './js/components/notification.js';

function bootstrap() {
  const pageKey = document.body.dataset.page ?? 'overview';
  const meta = getPageMeta(pageKey);

  document.title = meta.docTitle;

  renderSidebar(document.querySelector('[data-sidebar]'), pageKey);
  renderTopbar(document.querySelector('[data-topbar]'), pageKey);
  setupDrawer();

  setErrorNotifier(notify);

  document.querySelectorAll('[data-year]').forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
