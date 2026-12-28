const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../TEMU单店巡查脚本.user.js'), 'utf8');
function section(start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert.ok(from >= 0 && to > from);
  return source.slice(from, to);
}
const accessCode = [
  section('  function loginControlContextText(', '  function findLoginAgreementCheckbox('),
  section('  function findAccessAgreementCheckbox(', '  function isSiteMainPageUrl('),
  section('  function isLoginSubmitAvailable(', '  function hasLoginMissingFieldError('),
  section('  async function ensureAccessReady(', '  function qcReadyState('),
].join('\n');

function setup(options = {}) {
  const calls = [];
  let time = 0;
  let closed = false;
  const agreement = '您授权您的账号ID和店铺名称在卖家中心各板块共享，并已阅读并同意 隐私政策';
  const makeCheckbox = (id, checked = false) => {
    const label = { innerText: agreement };
    return {
      checked,
      parentElement: label,
      matches: () => false,
      closest: () => label,
      click() {
        calls.push(id);
        if (!options.fail) this.checked = !this.checked;
      },
    };
  };
  const checkbox = makeCheckbox('勾选弹窗', options.checked);
  const background = makeCheckbox('勾选底层');
  const body = { innerText: '手机号登录' };
  const dialog = {
    innerText: '即将前往 Seller Central (全球) 的店铺 ' + agreement,
    parentElement: body,
    querySelectorAll: () => options.ambiguous ? [checkbox, makeCheckbox('多余复选框')] : [checkbox],
  };
  const confirm = {
    innerText: '确认授权并前往',
    parentElement: dialog,
    isConnected: true,
    disabled: !!options.enableAfter,
    matches: () => false,
    closest: () => null,
    click() {
      assert.equal(checkbox.checked, true);
      calls.push('确认授权');
      if (!options.noNavigation) closed = true;
    },
  };
  const document = {
    body,
    querySelectorAll: (selector) => {
      if (selector.startsWith('button')) return closed ? [] : [{ innerText: '授权登录' }, confirm];
      if (selector.startsWith('input')) return [background, checkbox];
      return [];
    },
  };
  const run = vm.runInNewContext(accessCode + '\nensureAccessReady', {
    document,
    location: { href: 'https://seller.kuajingmaihuo.com/settle/seller-login' },
    Date: { now: () => time },
    normalize: (value) => value.trim(),
    visible: () => true,
    isDisabled: (el) => !!el.disabled,
    updateJobMessage: () => {},
    appendJobLog: () => {},
    assertNotStopped: () => { if (options.stopAfter && time >= options.stopAfter) throw Error('用户已停止巡查'); },
    checkedSleep: (_, ms) => {
      time += ms;
      if (options.enableAfter && time >= options.enableAfter) confirm.disabled = false;
    },
    stopOnLoginFailure: (_, message) => { throw Error(message); },
    bypassSiteMainPage: () => assert.fail('授权弹窗应先于页面跳转'),
    tryLoginFromPage: () => assert.fail('授权弹窗应先于登录表单'),
  });
  return { run: () => run('test'), calls, background };
}

test('只勾选授权弹窗内的协议并确认一次，底层登录表单不参与', async () => {
  const { run, calls, background } = setup();
  assert.equal(await run(), false);
  assert.deepEqual(calls, ['勾选弹窗', '确认授权']);
  assert.equal(background.checked, false);
});

for (const [label, options, expected, error] of [
  ['已勾选时直接确认', { checked: true }, ['确认授权']],
  ['勾选无效时不连点，也不提交授权', { fail: true }, ['勾选弹窗'], /授权协议或确认按钮未就绪/],
  ['等待确认按钮可用后再提交', { enableAfter: 500 }, ['勾选弹窗', '确认授权']],
  ['弹窗内有多个匹配协议时不点击', { ambiguous: true }, [], /授权协议或确认按钮未就绪/],
  ['提交后弹窗未关闭时暂停，避免重复提交', { noNavigation: true }, ['勾选弹窗', '确认授权'], /页面没有继续跳转/],
  ['勾选后用户停止巡查时不提交', { stopAfter: 250 }, ['勾选弹窗'], /用户已停止巡查/],
]) {
  test(label, async () => {
    const { run, calls } = setup(options);
    if (error) await assert.rejects(run, error);
    else await run();
    assert.deepEqual(calls, expected);
  });
}
