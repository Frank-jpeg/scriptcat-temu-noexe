const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../TEMU单店巡查脚本.user.js'), 'utf8');
const loginCode = source.slice(source.indexOf('  function isLoginSubmitAvailable('), source.indexOf('  async function syncAutofilledLoginInputs('))
  + source.slice(source.indexOf('  async function clickLoginWithRetry('), source.indexOf('  async function tryLoginFromPage('));

function simulate(afterFirstClick = () => {}) {
  const location = { href: 'https://seller.kuajingmaihuo.com/settle/seller-login' };
  const body = { innerText: '授权登录' };
  const agreementCheckbox = { checked: true };
  const calls = [];
  let stopped = false;
  let authorizationDialog = false;
  function makeButton(id) {
    return {
      isConnected: true,
      disabled: false,
      matches: () => false,
      closest: () => null,
      click: () => calls.push(id),
    };
  }
  let button = makeButton('第一次按钮');
  const clickLoginWithRetry = vm.runInNewContext(loginCode + '\nclickLoginWithRetry', {
    location,
    document: { body },
    findLoginButton: () => button,
    findAccessAuthorizationDialog: () => authorizationDialog,
    syncAutofilledLoginInputs: () => {},
    readLoginPageState: () => ({ agreementCheckbox, loginButton: button }),
    isDisabled: (el) => !!el.disabled,
    normalize: (value) => value.trim(),
    appendJobLog: () => {},
    stopOnLoginFailure: (_, message) => { throw new Error(message); },
    assertNotStopped: () => { if (stopped) throw new Error('巡查已停止'); },
    checkedSleep: (_, ms) => {
      calls.push(ms);
      afterFirstClick({ body, location, button, agreementCheckbox, replaceButton: () => { button = makeButton('第二次按钮'); }, stop: () => { stopped = true; }, showAuthorization: () => { authorizationDialog = true; } });
    },
  });
  return { run: () => clickLoginWithRetry('test'), calls };
}

test('第一次点击后提示未输入手机号，等待后重新定位按钮再点击一次', async () => {
  const { run, calls } = simulate(({ body, replaceButton }) => {
    body.innerText = '授权登录\n请输入手机号码\n隐私政策';
    replaceButton();
  });
  assert.equal(await run(), 2);
  assert.deepEqual(calls, ['第一次按钮', 1200, '第二次按钮']);
});

for (const [label, change] of [
  ['未提示缺少账号或密码', () => {}],
  ['已跳转', ({ location }) => { location.href = 'https://agentseller.temu.com/newon/product-select'; }],
  ['按钮提交中', ({ button }) => { button.className = 'BTN_loading'; }],
  ['按钮已禁用', ({ button }) => { button.disabled = true; }],
  ['协议未勾选', ({ agreementCheckbox }) => { agreementCheckbox.checked = false; }],
  ['已出现授权弹窗', ({ showAuthorization }) => { showAuthorization(); }],
]) {
  test(label + '时只点击一次', async () => {
    const { run, calls } = simulate((state) => {
      if (label !== '未提示缺少账号或密码') state.body.innerText = '请输入手机号码';
      change(state);
    });
    assert.equal(await run(), 1);
    assert.deepEqual(calls, ['第一次按钮', 1200]);
  });
}

test('等待时手动停止巡查，不进行第二次点击', async () => {
  const { run, calls } = simulate(({ body, stop }) => {
    body.innerText = '请输入手机号码';
    stop();
  });
  await assert.rejects(run, /巡查已停止/);
  assert.deepEqual(calls, ['第一次按钮', 1200]);
});
