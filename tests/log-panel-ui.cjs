// 离线加载生命周期 1 的真实共享 UI，所有网络请求均拦截，不启动业务定时器。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'temu-life-1-price.user.js'), 'utf8');
const uiEnd = source.indexOf('\nensureNoExeConfigButton();');
assert.ok(uiEnd > 0, '必须截断业务启动入口');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || (process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined)
  });
  try {
    for (const viewport of [{ width: 1280, height: 768 }, { width: 600, height: 710 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => route.request().isNavigationRequest()
        ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body>模拟页面</body></html>' })
        : route.abort());
      await page.goto('https://agentseller.temu.com/newon/product-select');
      await page.addScriptTag({ content: source.slice(0, uiEnd) + '\nensureNoExeConfigButton();' });
      await page.evaluate(() => {
        window.emitFixtureLog = (message, extra = {}) => window.dispatchEvent(new CustomEvent('goldabcd-noexe-log-event', {
          detail: { phase: 'finish', id: 'fixture-' + message, type: 'fail',
            scriptName: '上新生命周期-3-增加库存', endpoint: '/fixture/stock',
            endpointTitle: '更新全托库存', message, time: Date.now(), ...extra }
        }));
        for (let i = 0; i < 60; i++) emitFixtureLog('模拟失败 SKU-' + i);
        noExeOpenLogPanel();
      });
      const host = page.locator('#goldabcd-noexe-config-host');
      const content = host.locator('.noexe-log-content');
      const snapshot = () => content.evaluate(content => {
        const body = content.querySelector('.noexe-body');
        const top = body.getBoundingClientRect().top;
        const item = Array.from(content.querySelectorAll('.noexe-log-item'))
          .find(item => item.getBoundingClientRect().bottom > top);
        return { scrollTop: body.scrollTop, text: item.querySelector('.noexe-log-summary').textContent,
          offset: item.getBoundingClientRect().top - top };
      });
      const assertAnchor = async before => {
        const after = await snapshot();
        assert.ok(after.scrollTop > 0, '新日志不能把滚动位置清零');
        assert.equal(after.text, before.text, '新日志插入后继续阅读原来的记录');
        assert.ok(Math.abs(after.offset - before.offset) <= 1, '原记录在视口中的位置保持不变');
      };
      const update = async (message, extra) => {
        await page.evaluate(({ message, extra }) => emitFixtureLog(message, extra), { message, extra });
        await page.waitForFunction(() => noExeLogRenderTimer === null);
      };

      await content.locator('.noexe-body').evaluate(body => { body.scrollTop = 1400; });
      const before = await snapshot();
      await update('新来的失败记录');
      await assertAnchor(before);

      const item = content.locator('.noexe-log-item').filter({ hasText: before.text }).first();
      await item.locator('summary').click();
      const expanded = await snapshot();
      await update('第二条新记录');
      await assertAnchor(expanded);
      assert.equal(await item.locator('details').getAttribute('open'), '', '技术明细展开状态保留');

      // start 事件只更新统计；其他脚本日志、连续合并日志也不能移动阅读位置。
      await update('', { phase: 'start', id: 'pending' });
      await assertAnchor(expanded);
      await update('其他脚本记录', { scriptName: '上新生命周期-5-自动商品合规' });
      await assertAnchor(expanded);
      await update('连续提示', { phase: 'detail', type: 'detail-warn' });
      await update('连续提示', { phase: 'detail', type: 'detail-warn' });
      await assertAnchor(expanded);
      const repeated = content.locator('.noexe-log-item').filter({ hasText: '连续提示' }).first();
      await repeated.locator('summary').click();
      await content.locator('.noexe-body').evaluate(body => {
        const item = Array.from(body.querySelectorAll('.noexe-log-item'))
          .find(item => item.querySelector('.noexe-log-summary').textContent === '连续提示');
        body.scrollTop += item.getBoundingClientRect().top - body.getBoundingClientRect().top + 10;
      });
      const repeatedBefore = await snapshot();
      await update('连续提示', { phase: 'detail', type: 'detail-warn' });
      await assertAnchor(repeatedBefore);
      assert.match(await repeated.innerText(), /连续 3 次/, '连续重复日志仍然合并');
      assert.equal(await repeated.locator('details').getAttribute('open'), '', '合并日志更新后仍保持展开');

      await content.locator('[data-log-view=all]').click();
      await content.locator('.noexe-body').evaluate(body => { body.scrollTop = 1400; });
      const allBefore = await snapshot();
      await update('全部视图的新记录');
      await assertAnchor(allBefore);

      await content.locator('[data-log-view=errors]').click();
      assert.equal(await content.locator('.noexe-body').evaluate(body => body.scrollTop), 0, '手动切换视图从顶部展示');
      await content.locator('[data-log-filter=stock]').click();
      assert.equal(await content.locator('.noexe-body').evaluate(body => body.scrollTop), 0, '手动切换脚本从顶部展示');
      await update('顶部的新记录');
      assert.equal(await content.locator('.noexe-body').evaluate(body => body.scrollTop), 0, '在顶部时展示最新记录');

      const search = content.locator('[data-log-input=search]');
      await search.fill('SKU');
      await search.evaluate(input => input.setSelectionRange(1, 2));
      await update('搜索中的新记录');
      const inputState = await search.evaluate(input => ({ value: input.value, focused: input.getRootNode().activeElement === input,
        start: input.selectionStart, end: input.selectionEnd }));
      assert.deepEqual(inputState, { value: 'SKU', focused: true, start: 1, end: 2 }, '自动更新保留搜索焦点和光标');
      await content.locator('[data-log-action=clear-search]').click();
      assert.equal(await search.inputValue(), '');
      await content.locator('[data-log-action=clear]').click();
      assert.equal(await content.locator('.noexe-log-item').count(), 0, '清空日志仍生效');
      assert.deepEqual(errors, []);
      console.log(`${viewport.width}×${viewport.height} PASS: 滚动位置、阅读记录、展开明细、筛选、搜索及清空`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
