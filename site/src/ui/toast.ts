import { h } from './dom.ts';

let timer: number | undefined;

/** Shows a short confirmation in the footer's live region, with an optional link. */
export function showToast(message: string, link?: { href: string; label: string }): void {
  const toast = document.querySelector<HTMLElement>('[data-toast]');
  if (!toast) return;
  toast.replaceChildren(
    h('span', {}, message),
    ...(link ? [' ', h('a', { href: link.href }, link.label)] : []),
  );
  toast.classList.add('toast--show');
  window.clearTimeout(timer);
  timer = window.setTimeout(() => toast.classList.remove('toast--show'), 5000);
}
