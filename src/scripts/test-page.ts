/**
 * Test support: renders a real .astro page, then runs a page script against it in a fresh simulated DOM.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { Window } from 'happy-dom';
import { vi } from 'vitest';

export const ORIGIN = 'https://example.org';

type Page = Parameters<AstroContainer['renderToString']>[0];

/** Renders a page as the build would at `now` and returns what is inside <body>. */
export async function renderBody(page: Page, path: string, now: string): Promise<string> {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  try {
    const container = await AstroContainer.create();
    const html = await container.renderToString(page, { request: new Request(ORIGIN + path), partial: false });
    const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(html);
    if (!body) throw new Error(`No <body> in ${path}`);
    return body[1].replace(/<script\b[\s\S]*?<\/script>/g, '');
  } finally {
    vi.useRealTimers();
  }
}

export interface OpenOptions {
  body: string;
  /** Path, query and fragment, e.g. "/?luong=1#x". */
  url: string;
  /** The visitor's clock. */
  now: string;
  /** Imports the script under test, which runs on import. */
  script: () => Promise<unknown>;
}

let current: Window | undefined;
/** The DOM library catches what event listeners throw, so it is collected here to fail the test. */
let scriptErrors: unknown[] = [];

/** A new window, URL, clipboard and script instance. Call closePage() after each test. */
export async function openPage({ body, url, now, script }: OpenOptions) {
  await closePage();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(now));

  const window = (current = new Window({ url: ORIGIN + url }));
  window.document.body.innerHTML = body;
  window.addEventListener('error', (e) => scriptErrors.push((e as unknown as ErrorEvent).error));
  // happy-dom has no Option constructor.
  function Option(text: string, value: string) {
    const option = window.document.createElement('option');
    option.textContent = text;
    option.value = value;
    return option;
  }
  const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
  // Reduced motion, so figures appear at once instead of counting up over animation frames.
  const matchMedia = () => ({ matches: true, addEventListener() {} });
  class IntersectionObserver {
    observe() {}
  }
  // The scripts call both window.setTimeout and the bare one: both must be the fake clock.
  Object.assign(window, { setTimeout, clearTimeout, IntersectionObserver });
  for (const [name, value] of Object.entries({
    window,
    document: window.document,
    location: window.location,
    history: window.history,
    navigator: { clipboard: { writeText } },
    Option,
    matchMedia,
    IntersectionObserver,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  }))
    vi.stubGlobal(name, value);

  vi.resetModules();
  await script();

  // The DOM library's own element types clash with TypeScript's, so tests see the standard ones.
  const document = window.document as unknown as Document;
  const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`No element #${id}`);
    return el as T;
  };
  const fire = (el: HTMLElement, type: string) =>
    el.dispatchEvent(new window.Event(type, { bubbles: true }) as unknown as Event);

  return {
    $,
    writeText,
    /** Text content, with the no-break space of formatted money made a plain one. */
    text: (id: string) => $(id).textContent?.replace(/\u00a0/g, ' ').trim() ?? '',
    /** What a user does to a field or select: change its value, which fires input then change. */
    type(id: string, value: string) {
      const el = $(id);
      el.value = value;
      fire(el, 'input');
      fire(el, 'change');
    },
    click: (el: string | HTMLElement) => (typeof el === 'string' ? $(el) : el).click(),
    /** The visitor follows or pastes another link to the page that is already open. */
    goTo(hash: string) {
      window.location.hash = hash;
    },
    href: () => window.location.href,
  };
}

export async function closePage() {
  if (!current) return;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  await current.happyDOM.close();
  current = undefined;
  const errors = scriptErrors;
  scriptErrors = [];
  if (errors.length) throw new AggregateError(errors, `The page script threw: ${errors.join('; ')}`);
}
