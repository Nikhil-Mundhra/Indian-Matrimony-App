const assert = require('node:assert/strict');
const { appPath, toFileUrl } = require('./helpers/testUtils.cjs');

async function load() {
  return import(toFileUrl(appPath('src/siteUrls.js')));
}

describe('indian-matrimony-app.vercel.app/src/siteUrls.js', function () {
  it('builds stable marketing and planner URLs', async function () {
    const mod = await load();

    assert.equal(mod.getMarketingUrl('/'), 'https://indian-matrimony-app.vercel.app/');
    assert.equal(mod.getMarketingUrl('/pricing'), 'https://indian-matrimony-app.vercel.app/pricing');
    assert.equal(mod.getPlannerUrl('/'), 'https://indian-matrimony-app.vercel.app/planner/');
    assert.equal(mod.getPlannerUrl('/vendor'), 'https://indian-matrimony-app.vercel.app/planner/vendor');
    assert.equal(
      mod.getMarketingUrl('/', { hostname: 'localhost', origin: 'http://localhost:5173' }),
      'http://localhost:5173/'
    );
    assert.equal(
      mod.getPlannerUrl('/', { hostname: 'localhost', origin: 'http://localhost:5173' }),
      'http://localhost:5173/planner'
    );
    assert.equal(
      mod.getPlannerUrl('/tasks', { hostname: 'localhost', origin: 'http://localhost:5173' }),
      'http://localhost:5173/planner/tasks'
    );
  });

  it('distinguishes planner, marketing, and local hosts', async function () {
    const mod = await load();

    assert.equal(mod.isPlannerHostname('indian-matrimony-app.vercel.app'), true);
    assert.equal(mod.isPlannerHostname('indian-matrimony-app.vercel.app'), false);
    assert.equal(mod.shouldRenderMarketingHomeAtRoot('indian-matrimony-app.vercel.app'), true);
    assert.equal(mod.shouldRenderMarketingHomeAtRoot('www.indian-matrimony-app.vercel.app'), true);
    assert.equal(mod.shouldRenderMarketingHomeAtRoot('indian-matrimony-app.vercel.app'), false);
    assert.equal(mod.shouldRenderMarketingHomeAtRoot('localhost:5173'), true);
  });
});
