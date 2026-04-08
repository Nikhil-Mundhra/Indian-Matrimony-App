const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const { appPath, toFileUrl } = require('./helpers/testUtils.cjs');

async function loadSeoModule() {
  return import(`${toFileUrl(appPath('src/seo.js'))}?t=${Date.now()}`);
}

describe('indian-matrimony-app.vercel.app/src/seo.js', function () {
  it('resolves site URLs from env, browser origin, and fallback defaults', async function () {
    const mod = await loadSeoModule();

    assert.equal(
      mod.resolveSiteUrl({ VITE_SITE_URL: 'https://preview.indian-matrimony-app.vercel.app/' }, undefined),
      'https://preview.indian-matrimony-app.vercel.app'
    );

    assert.equal(
      mod.resolveSiteUrl({}, { location: { hostname: 'app.indian-matrimony-app.vercel.app', origin: 'https://app.indian-matrimony-app.vercel.app' } }),
      'https://app.indian-matrimony-app.vercel.app'
    );

    assert.equal(
      mod.resolveSiteUrl({}, { location: { hostname: 'localhost', origin: 'http://localhost:5173' } }),
      mod.DEFAULT_SITE_URL
    );
  });

  it('builds absolute URLs from relative and absolute values', async function () {
    const mod = await loadSeoModule();

    assert.equal(
      mod.buildAbsoluteUrl('/pricing', { siteUrl: 'https://indian-matrimony-app.vercel.app' }),
      'https://indian-matrimony-app.vercel.app/pricing'
    );
    assert.equal(
      mod.buildAbsoluteUrl('https://cdn.example.com/cover.png', { siteUrl: 'https://indian-matrimony-app.vercel.app' }),
      'https://cdn.example.com/cover.png'
    );
  });

  it('applies SEO tags, canonical links, and structured data', async function () {
    const mod = await loadSeoModule();
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://indian-matrimony-app.vercel.app/home',
    });

    mod.applySeoMetadata({
      title: 'indian-matrimony-app.vercel.app Pricing',
      description: 'Compare plans.',
      path: '/pricing',
      image: '/social-preview.jpg',
      structuredData: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Pricing' },
    }, {
      doc: dom.window.document,
      win: dom.window,
      env: {},
    });

    assert.equal(dom.window.document.title, 'indian-matrimony-app.vercel.app Pricing');
    assert.equal(
      dom.window.document.querySelector('meta[name="description"]').getAttribute('content'),
      'Compare plans.'
    );
    assert.equal(
      dom.window.document.querySelector('meta[property="og:url"]').getAttribute('content'),
      'https://indian-matrimony-app.vercel.app/pricing'
    );
    assert.equal(
      dom.window.document.querySelector('meta[property="og:locale"]').getAttribute('content'),
      'en_IN'
    );
    assert.equal(
      dom.window.document.querySelector('meta[name="twitter:image"]').getAttribute('content'),
      'https://indian-matrimony-app.vercel.app/social-preview.jpg'
    );
    assert.equal(
      dom.window.document.querySelector('link[rel="canonical"]').getAttribute('href'),
      'https://indian-matrimony-app.vercel.app/pricing'
    );
    assert.equal(
      dom.window.document.querySelectorAll('script[type="application/ld+json"]').length,
      1
    );
  });

  it('manages alternate feed links alongside canonical metadata', async function () {
    const mod = await loadSeoModule();
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://indian-matrimony-app.vercel.app/guides',
    });

    mod.applySeoMetadata({
      title: 'indian-matrimony-app.vercel.app Guides',
      description: 'Guide library.',
      path: '/guides',
      alternateLinks: [
        {
          rel: 'alternate',
          type: 'application/rss+xml',
          title: 'indian-matrimony-app.vercel.app Guides RSS Feed',
          href: 'https://indian-matrimony-app.vercel.app/guides/feed.xml',
        },
      ],
    }, {
      doc: dom.window.document,
      win: dom.window,
      env: {},
    });

    const alternateLink = dom.window.document.querySelector('link[rel="alternate"][type="application/rss+xml"]');
    assert.ok(alternateLink);
    assert.equal(alternateLink.getAttribute('href'), 'https://indian-matrimony-app.vercel.app/guides/feed.xml');

    mod.applySeoMetadata({
      title: 'indian-matrimony-app.vercel.app Pricing',
      description: 'Compare plans.',
      path: '/pricing',
    }, {
      doc: dom.window.document,
      win: dom.window,
      env: {},
    });

    assert.equal(
      dom.window.document.querySelectorAll('link[rel="alternate"][type="application/rss+xml"]').length,
      0
    );
  });

  it('switches robots directives and clears old structured data when needed', async function () {
    const mod = await loadSeoModule();
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://indian-matrimony-app.vercel.app/rsvp/test-token',
    });

    mod.applySeoMetadata({
      title: 'RSVP',
      description: 'Confirm your invitation.',
      path: '/rsvp/test-token',
      noindex: true,
      structuredData: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'RSVP' },
    }, {
      doc: dom.window.document,
      win: dom.window,
      env: {},
    });

    mod.applySeoMetadata({
      title: 'RSVP',
      description: 'Confirm your invitation.',
      path: '/rsvp/test-token',
      noindex: true,
    }, {
      doc: dom.window.document,
      win: dom.window,
      env: {},
    });

    assert.equal(
      dom.window.document.querySelector('meta[name="robots"]').getAttribute('content'),
      'noindex, nofollow'
    );
    assert.equal(
      dom.window.document.querySelectorAll('script[type="application/ld+json"]').length,
      0
    );
  });
});
