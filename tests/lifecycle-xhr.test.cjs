// 离线执行正式脚本的请求函数，不启动定时器，不访问店铺。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scripts = {
    'temu-life-1-price': '/api/kiana/magnus/mms/price/bargain-no-bom/batch',
    'temu-life-2-jit': '/visage-agent-seller/product/skc/batchOpenJit',
    'temu-life-3-stock': '/darwin-mms/api/kiana/foredawn/sales/stock/updateMmsSkuSalesStock',
    'temu-life-4-confirm': '/bg-brando-mms/goods/batchSupplierConfirm',
};

for (const [name, writePath] of Object.entries(scripts)) {
    const source = fs.readFileSync(path.join(__dirname, '..', name + '.user.js'), 'utf8');
    const fn = source.match(/async function postTemu\(url, data\) \{[\s\S]*?\n\}/)[0];
    const host = 'https://agentseller.temu.com';
    const stock = name === 'temu-life-3-stock';
    const query = stock ? '/visage-agent-seller/product/skc/pageQuery' : '/api/kiana/mms/robin/searchForChainSupplier';
    const list = stock ? { total: 0, pageItems: [] } : { dataList: [] };
    const cases = [
        ['全托列表', query, 200, JSON.stringify({ success: true, result: list }), 'success'],
        ['提交成功', writePath, 200, '{"success":true}', 'success'],
        ['业务失败', writePath, 200, '{"success":false}', 'fail'],
        ['HTTP 异常', query, 403, '{"success":false}', 'error'],
        ['响应异常', writePath, 200, '<html>', 'error', /JSON/],
        ['断网', writePath, 0, '', 'error', /网络/, 'onerror'],
        ['中断', writePath, 0, '', 'error', /中断/, 'onabort'],
        ['超时', writePath, 0, '', 'error', /超时/, 'ontimeout'],
    ];
    if (stock) {
        const base = '/darwin-mms/api/kiana/ghost/btg/sales/stock/';
        cases.push(
            ['半托库存查询', base + 'queryBtgProductStockInfo', 200, '{"success":true,"result":{"productStockList":[]}}', 'success'],
            ['半托库存提交', base + 'updateMmsBtgProductSalesStock', 200, '{"success":true}', 'success'],
            ['半托提交断网', base + 'updateMmsBtgProductSalesStock', 0, '', 'error', /网络/, 'onerror'],
        );
    }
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

const complianceAndRealPhotoScripts = [
    {
        name: "temulife5-自动商品合规",
        fnName: "postTemu",
        fnPattern: /async function postTemu\(url, data\) \{[\s\S]*?\r?\n\}/,
        writePath: "/ms/bg-flux-ms/compliance_property/edit_compliance",
        makeContext: (Xhr, logs, label, url, status, onFetch) => ({
            window: { mallId: "test-01" },
            getCurrentMallId: () => "test-01",
            XMLHttpRequest: Xhr,
            fetch: onFetch,
            autoComplianceLogStart(value) { logs.push("start"); return value; },
            autoComplianceLogFinish(token, result) { assert.equal(token, url); logs.push(result); },
            autoComplianceEndpointTitle: () => label,
            autoComplianceLogMessageFor: (_, code) => { assert.equal(code, status); return label; },
        }),
        invoke: (post, url, data) => post(url, data),
    },
    {
        name: "temulife5b-自动商品合规-半托版",
        fnName: "postTemu",
        fnPattern: /async function postTemu\(url, data\) \{[\s\S]*?\r?\n\}/,
        writePath: "/ms/bg-flux-ms/compliance_property/edit_compliance",
        makeContext: (Xhr, logs, label, url, status, onFetch) => ({
            window: { mallId: "test-01" },
            getCurrentMallId: () => "test-01",
            XMLHttpRequest: Xhr,
            fetch: onFetch,
            autoComplianceLogStart(value) { logs.push("start"); return value; },
            autoComplianceLogFinish(token, result) { assert.equal(token, url); logs.push(result); },
            autoComplianceEndpointTitle: () => label,
            autoComplianceLogMessageFor: (_, code) => { assert.equal(code, status); return label; },
        }),
        invoke: (post, url, data) => post(url, data),
    },
    {
        name: "temulife6-自动实拍图",
        fnName: "postAutoRealPhotoTemu",
        fnPattern: /async function postAutoRealPhotoTemu\(url, data, requestMallId\) \{[\s\S]*?\r?\n\}/,
        writePath: "/api/flash/real_picture/upload_new",
        makeContext: (Xhr, logs, label, url, status, onFetch) => ({
            getCurrentAutoRealPhotoMallId: () => "fallback-mall",
            XMLHttpRequest: Xhr,
            fetch: onFetch,
            autoRealPhotoLogStart(value) { logs.push("start"); return value; },
            autoRealPhotoLogFinish(token, result) { assert.equal(token, url); logs.push(result); },
            autoRealPhotoEndpointTitle: () => label,
            autoRealPhotoLogMessageFor: (_, code) => { assert.equal(code, status); return label; },
        }),
        invoke: (post, url, data) => post(url, data, "test-01"),
    },
];

for (const spec of complianceAndRealPhotoScripts) {
    const source = fs.readFileSync(path.join(__dirname, "..", spec.name + ".user.js"), "utf8");
    const fn = source.match(spec.fnPattern)[0];
    const host = "https://agentseller.temu.com";
    const cases = [
        ["读取店铺列表", "/api/seller/auth/userInfo", 200, JSON.stringify({ success: true, result: { mallList: [] } }), "success"],
        ["提交成功", spec.writePath, 200, JSON.stringify({ success: true }), "success"],
        ["业务失败", spec.writePath, 200, JSON.stringify({ success: false }), "fail"],
        ["HTTP 异常", "/api/seller/auth/userInfo", 403, JSON.stringify({ success: false }), "error"],
        ["响应异常", spec.writePath, 200, "<html>", "error", /JSON/],
        ["断网", spec.writePath, 0, "", "error", /网络/, "onerror"],
        ["中断", spec.writePath, 0, "", "error", /中断/, "onabort"],
        ["超时", spec.writePath, 0, "", "error", /超时/, "ontimeout"],
    ];
    for (const [label, endpoint, status, text, type, rejection, event = "onload"] of cases) {
        test(spec.name + " " + label, async () => {
            let sends = 0, fetches = 0;
            const logs = [];
            const url = host + endpoint;
            const data = { pageNum: 1, items: ["中文", 0, false] };
            class Xhr {
                headers = {};
                open(...args) { assert.deepEqual(args, ["POST", url, true]); }
                setRequestHeader(key, value) { this.headers[key] = value; }
                send(body) {
                    sends++;
                    assert.equal(this.withCredentials, true);
                    assert.deepEqual(this.headers, { accept: "*/*", "content-type": "application/json", mallid: "test-01" });
                    assert.equal(body, JSON.stringify(data));
                    this.status = status;
                    this.responseText = text;
                    queueMicrotask(() => this[event]());
                }
            }
            const onFetch = () => { fetches++; throw new TypeError("Illegal invocation"); };
            const post = vm.runInNewContext(fn + "\n" + spec.fnName, spec.makeContext(Xhr, logs, label, url, status, onFetch));
            if (rejection) await assert.rejects(spec.invoke(post, url, data), rejection);
            else assert.equal(JSON.stringify(await spec.invoke(post, url, data)), text);
            assert.equal(fetches, 0);
            assert.equal(sends, 1);
            assert.deepEqual(logs, ["start", type]);
        });
    }
}
