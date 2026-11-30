import { onLocaleChange, t } from '../i18n/index.ts';

/**
 * Small behaviours of the shared header and footer. Everything here is an enhancement: with no
 * JS the navigation is always visible, the marquee still runs (CSS only) and the chips are links.
 */

/** Adds a shadow to the sticky header once the page has scrolled. */
function initStickyHeader(): void {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;
  const update = (): void => {
    header.classList.toggle('is-scrolled', window.scrollY > 4);
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/** The phone drawer: a toggle button that shows and hides the navigation. */
function initNavDrawer(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const nav = document.querySelector<HTMLElement>('#site-nav');
  if (!toggle || !nav) return;
  const label = toggle.querySelector<HTMLElement>('[data-nav-toggle-label]');
  const render = (): void => {
    const open = nav.classList.contains('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = t(open ? 'nav.menuClose' : 'nav.menuOpen');
    const use = toggle.querySelector('use');
    use?.setAttribute('href', open ? '#i-close' : '#i-menu');
  };
  const setOpen = (open: boolean): void => {
    nav.classList.toggle('is-open', open);
    render();
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  document.addEventListener('mochi:close-nav', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  // Following a link inside the drawer (for example a menu category on this page) closes it.
  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
  });
  render();
  onLocaleChange(render);
}

/** Pause button for the announcement marquee (WCAG 2.2.2). CSS also pauses on hover and focus. */
function initAnnouncePause(): void {
  const bar = document.querySelector<HTMLElement>('.announce');
  const button = bar?.querySelector<HTMLButtonElement>('[data-announce-pause]');
  if (!bar || !button) return;
  const label = button.querySelector<HTMLElement>('[data-announce-pause-label]');
  const render = (): void => {
    const paused = bar.classList.contains('is-paused');
    button.setAttribute('aria-pressed', String(paused));
    button.querySelector('use')?.setAttribute('href', paused ? '#i-play' : '#i-pause');
    if (label) label.textContent = t(paused ? 'announce.play' : 'announce.pause');
  };
  button.hidden = false;
  button.addEventListener('click', () => {
    bar.classList.toggle('is-paused');
    render();
  });
  render();
  onLocaleChange(render);
}

/** The back-to-top button, shown after one screen of scrolling. */
function initBackToTop(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-to-top]');
  if (!button) return;
  const update = (): void => {
    button.hidden = window.scrollY < window.innerHeight * 0.8;
  };
  button.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
  update();
  window.addEventListener('scroll', update, { passive: true });
}

export function initChrome(): void {
  initStickyHeader();
  initNavDrawer();
  initAnnouncePause();
  initBackToTop();
}
