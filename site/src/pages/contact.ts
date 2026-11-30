import { EMAIL, SITE_NAME, WHATSAPP_NUMBER } from '../config.ts';
import { buildMailtoUrl, buildWhatsAppUrl } from '../lib/contact.ts';
import { onLocaleChange, t } from '../i18n/index.ts';

/**
 * Contact form with no backend: it builds a mailto: or WhatsApp link from what was typed.
 * The form (and its buttons) only exist in the HTML when that route is configured; see
 * tools/shop-html.ts. Nothing is sent by this site itself.
 */
const form = document.getElementById('contact-form');
const nameInput = document.getElementById('contact-name');
const messageInput = document.getElementById('contact-message');
const errorEl = document.getElementById('contact-error');
const statusEl = document.getElementById('contact-status');

if (
  form instanceof HTMLFormElement &&
  nameInput instanceof HTMLInputElement &&
  messageInput instanceof HTMLTextAreaElement &&
  errorEl &&
  statusEl
) {
  form.hidden = false;
  let sent = false;
  const refresh = (): void => {
    statusEl.textContent = sent ? t('contact.form.sent') : '';
  };

  form.addEventListener('click', (event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-contact-via]')
        : null;
    if (!button) return;
    const name = nameInput.value.trim();
    const message = messageInput.value.trim();
    errorEl.hidden = name !== '' && message !== '';
    errorEl.textContent = errorEl.hidden ? '' : t('contact.form.error');
    if (!errorEl.hidden) return;

    const body = `${message}\n\n${name}`;
    if (button.dataset['contactVia'] === 'email') {
      const url = buildMailtoUrl(EMAIL, `Message from ${name} (${SITE_NAME} website)`, body);
      if (url) window.location.href = url;
    } else {
      const url = buildWhatsAppUrl(WHATSAPP_NUMBER, body);
      if (url) window.open(url, '_blank', 'noopener');
    }
    sent = true;
    refresh();
    statusEl.focus();
  });
  onLocaleChange(() => {
    if (!errorEl.hidden) errorEl.textContent = t('contact.form.error');
    refresh();
  });
}
