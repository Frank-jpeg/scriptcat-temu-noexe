// 离线执行正式脚本的请求函数，不启动定时器，不访问店铺。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scripts = {
    'temu-life-1-price': '/api/kiana/magnus/mms/price/bargain-no-bom/batch',
    'temu-life-2-jit': '/visage-agent-seller/product/skc/batchOpenJit',
    'temu-life-4-confirm': '/bg-brando-mms/goods/batchSupplierConfirm',
};

for (const [name, writePath] of Object.entries(scripts)) {
    const source = fs.readFileSync(path.join(__dirname, '..', name + '.user.js'), 'utf8');
    const fn = source.match(/async function postTemu\(url, data\) \{[\s\S]*?\n\}/)[0];
    const host = 'https://agentseller.temu.com';
    const query = '/api/kiana/mms/robin/searchForChainSupplier';
    const cases = [
        ['全托列表', query, 200, '{"success":true,"result":{"dataList":[]}}', 'success'],
        ['提交成功', writePath, 200, '{"success":true}', 'success'],
        ['业务失败', writePath, 200, '{"success":false}', 'fail'],
        ['HTTP 异常', query, 403, '{"success":false}', 'error'],
        ['响应异常', writePath, 200, '<html>', 'error', /JSON/],
        ['断网', writePath, 0, '', 'error', /网络/, 'onerror'],
        ['中断', writePath, 0, '', 'error', /中断/, 'onabort'],
        ['超时', writePath, 0, '', 'error', /超时/, 'ontimeout'],
    ];
    for (const [label, endpoint, status, text, type, rejection, event = 'onload'] of cases) {
        test(name + ' ' + label, async () => {
            let sends = 0, fetches = 0;
            const logs = [];
            const url = host + endpoint;
            const data = { pageNum: 1, items: ['中文', 0, false] };
            class Xhr {
                headers = {};
                open(...args) { assert.deepEqual(args, ['POST', url, true]); }
                setRequestHeader(key, value) { this.headers[key] = value; }
                send(body) {
                    sends++;
                    assert.deepEqual(this.headers, { accept: '*/*', 'content-type': 'application/json', mallid: 'test-01' });
                    assert.equal(body, JSON.stringify(data));
                    this.status = status;
                    this.responseText = text;
                    queueMicrotask(() => this[event]());
                }
            }
            const post = vm.runInNewContext(fn + '\npostTemu', {
                mallId: 'test-01', XMLHttpRequest: Xhr,
                fetch() { fetches++; throw new TypeError('Illegal invocation'); },
                noExeLogStart(value) { logs.push('start'); return value; },
                noExeLogFinish(token, result) { assert.equal(token, url); logs.push(result); },
                noExeEndpointTitle: () => label,
                noExeLogMessageFor: (_, code) => { assert.equal(code, status); return label; },
            });
            if (rejection) await assert.rejects(post(url, data), rejection);
            else assert.equal(JSON.stringify(await post(url, data)), text);
            assert.equal(fetches, 0);
            assert.equal(sends, 1);
            assert.deepEqual(logs, ['start', type]);
        });
    }
}
