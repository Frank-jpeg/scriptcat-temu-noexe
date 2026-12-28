const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../TEMU单店巡查脚本.user.js'), 'utf8');
const syncCode = source.slice(source.indexOf('  async function syncAutofilledLoginInputs('), source.indexOf('  async function clickLoginWithRetry('));

function createPage({ type = 'email', emptyAccount = false, stop = false } = {}) {
  const form = { account: '', password: '' };
  const events = [];
  let password;
  class Input {
    constructor(id, inputType, initialValue) {
      this.id = id;
      this.type = inputType;
      this.domValue = initialValue;
      this.isConnected = true;
      this.cachedValue = initialValue;
      this._valueTracker = { setValue: (value) => { this.cachedValue = value; } };
    }
    get value() { return this.domValue; }
    set value(value) { this.domValue = value; }
    focus() {}
    blur() {}
    dispatchEvent(event) {
      events.push([this.id, event.type]);
      if (event.type !== 'input' || this.cachedValue === this.domValue) return;
      this.cachedValue = this.domValue;
      if (this.type === 'password') form.password = this.domValue;
      else {
        form.account = this.domValue;
        // 页面手机号或邮箱变更引起重绘，密码恢复成尚未同步的空状态。
        password.domValue = form.password;
        password.cachedValue = form.password;
      }
    }
  }
  const accountValue = emptyAccount ? '' : type === 'email' ? 'test@example.com' : '13800000000';
  const account = new Input(type === 'email' ? 'userEmailId' : 'usernameId', 'text', accountValue);
  password = new Input('passwordId', 'password', 'test-password');
  const unrelated = new Input('rule-editor', 'text', 'unrelated');
  const body = {};
  const root = {
    querySelector: () => password,
    querySelectorAll: () => [account, password, unrelated],
  };
  const document = { body };
  const run = vm.runInNewContext(syncCode + '\nsyncAutofilledLoginInputs', {
    document,
    location: { href: 'https://seller.kuajingmaihuo.com/settle/seller-login' },
    HTMLInputElement: Input,
    Event: class Event { constructor(type) { this.type = type; } },
    isLoginPageUrl: () => true,
    findAccessAuthorizationDialog: () => null,
    findLoginButton: () => ({ parentElement: root }),
    isLoginSubmitAvailable: () => true,
    visible: () => true,
    assertNotStopped: () => { if (stop) throw Error('巡查已停止'); },
    checkedSleep: () => {},
  });
  return { run: () => run('test'), form, events, accountValue, unrelated };
}

for (const type of ['email', 'phone']) {
  test(type + '自动填充已进入输入缓存时，仍更新表单，并保住重绘前的密码', async () => {
    const { run, form, events, accountValue, unrelated } = createPage({ type });
    assert.equal(await run(), 2);
    assert.deepEqual(form, { account: accountValue, password: 'test-password' });
    assert.equal(events.length, 4);
    assert.equal(events.some(([id]) => id === 'rule-editor'), false);
    assert.equal(unrelated.value, 'unrelated');
  });
}

test('账号确实为空时不编造账号，不发送账号输入事件', async () => {
  const { run, form, events } = createPage({ emptyAccount: true });
  assert.equal(await run(), 1);
  assert.deepEqual(form, { account: '', password: 'test-password' });
  assert.equal(events.some(([id]) => id === 'userEmailId'), false);
});

test('用户停止后不改输入框', async () => {
  const { run, form, events } = createPage({ stop: true });
  await assert.rejects(run, /巡查已停止/);
  assert.deepEqual(form, { account: '', password: '' });
  assert.deepEqual(events, []);
});

test('邮箱控件已经显示时保留当前登录方式，避免重复切换重置自动填充', () => {
  const code = source.slice(source.indexOf('  function isLoginMethodActive('), source.indexOf('  function isLoginPageUrl('));
  const active = vm.runInNewContext(code + '\nisLoginMethodActive', {
    document: { querySelectorAll: (selector) => selector === '#userEmailId' ? [{}] : [] },
    visible: () => true,
  });
  assert.equal(active('email'), true);
  assert.equal(active('phone'), false);
});
