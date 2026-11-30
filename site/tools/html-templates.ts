import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { formatMessage } from '../src/i18n/format.ts';
import { locale as hi } from '../src/i18n/locales/hi.ts';
import { messages } from '../src/i18n/locales/en.ts';
import {
  categorySubmenu,
  categoryTabs,
  categoryTiles,
  contactDetails,
  contactFooter,
  contactForm,
  deliverySlotOptions,
  esc,
  orderWhatsappButton,
  productDetail,
  productsBest,
  productsMenu,
} from './shop-html.ts';
/**
 * Build-time HTML templating, so the pages stay short and the English copy lives in exactly
 * one place (src/i18n/locales/en.ts) while still being real HTML for visitors without JS.
 *
 *   <!--@include name-->        inlines src/partials/name.html
 *   <!--@token--> / <!--@token:arg-->   generated markup, see GENERATORS below and tools/shop-html.ts
 *   <a data-nav="menu">         gets aria-current="page" when <body data-page="menu">
 *   <h1 data-i18n="key"></h1>   empty elements are filled with the English message
 *   <meta data-i18n-attr="content:key">   attributes are filled the same way
 *   <a data-i18n="key" data-i18n-lang="hi">   fills from another language (used inside <noscript>
 *                               on the 404 page so Hindi links exist without JS)
 *
 * At run time src/i18n/index.ts re-applies the same attributes for other languages.
 */
const PARTIALS_DIR = resolve(import.meta.dirname, '../src/partials');

/** Build-time generators for `<!--@name-->` and `<!--@name:arg-->` tokens. */
const GENERATORS: Readonly<Record<string, (arg: string) => string>> = {
  'products-menu': productsMenu,
  'products-best': productsBest,
  'category-tiles': categoryTiles,
  'category-tabs': categoryTabs,
  'category-submenu': categorySubmenu,
  'contact-details': contactDetails,
  'contact-footer': contactFooter,
  'contact-form': contactForm,
  'order-whatsapp': orderWhatsappButton,
  'delivery-slots': deliverySlotOptions,
  'product-detail': productDetail,
};

const STATIC_MESSAGES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  en: messages,
  hi: hi.messages,
};

/** The message for `key` as escaped HTML, in English unless another static language is asked for. */
function staticText(key: string, lang = 'en'): string {
  const table = STATIC_MESSAGES[lang];
  if (!table) throw new Error(`html-templates: no static messages for language "${lang}"`);
  const template = table[key];
  if (template === undefined) throw new Error(`html-templates: unknown i18n key "${key}"`);
  return esc(formatMessage(template));
}

export function renderPage(source: string): string {
  let html = source;
  // Partials may include other partials (the header includes the pincode form); depth is capped.
  for (let depth = 0; depth < 4 && /<!--@include [\w-]+-->/.test(html); depth += 1) {
    html = html.replace(/<!--@include ([\w-]+)-->/g, (_m, name: string) =>
      readFileSync(resolve(PARTIALS_DIR, `${name}.html`), 'utf8'),
    );
  }

  html = html.replace(
    /<!--@([a-z-]+)(?::([\w-]+))?-->/g,
    (_m, name: string, arg: string | undefined) => {
      const generate = GENERATORS[name];
      if (!generate) throw new Error(`html-templates: unknown token "${name}"`);
      return generate(arg ?? '');
    },
  );

  const page = /<body[^>]*\sdata-page="(\w+)"/.exec(html)?.[1];
  html = html.replace(/<a(\s[^>]*?\bdata-nav="(\w+)"[^>]*)>/g, (tag, attrs: string, id: string) =>
    id === page ? `<a${attrs} aria-current="page">` : tag,
  );

  // Fill text: <tag ... data-i18n="key" ...></tag>
  html = html.replace(
    /<([a-z][a-z0-9]*)(\s[^>]*?\bdata-i18n="([^"]+)"[^>]*)>\s*<\/\1>/g,
    (_tag, name: string, attrs: string, key: string) => {
      const suffix = /\bdata-i18n-suffix="([^"]*)"/.exec(attrs)?.[1] ?? '';
      const lang = /\bdata-i18n-lang="(\w+)"/.exec(attrs)?.[1];
      return `<${name}${attrs}>${staticText(key, lang)}${suffix}</${name}>`;
    },
  );

  // Fill attributes: <tag ... data-i18n-attr="attr:key;attr2:key2" ...>
  html = html.replace(
    /<([a-z][a-z0-9]*)(\s[^>]*?\bdata-i18n-attr="([^"]+)"[^>]*)>/g,
    (_tag, name: string, attrs: string, spec: string) => {
      const filled = spec
        .split(';')
        .map((pair) => pair.split(':').map((part) => part.trim()))
        .map(([attr, key]) => `${attr ?? ''}="${staticText(key ?? '')}"`)
        .join(' ');
      return `<${name} ${filled}${attrs}>`;
    },
  );

  return html;
}

export function htmlTemplates(): Plugin {
  return {
    name: 'mochi-html-templates',
    transformIndexHtml: { order: 'pre', handler: renderPage },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(PARTIALS_DIR)) server.ws.send({ type: 'full-reload' });
    },
  };
}
