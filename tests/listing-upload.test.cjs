// 离线测试安装产物里的真实上传函数；fetch 仅使用本地模拟，不发送平台请求。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', '商品上架全托版自改版.user.js'), 'utf8');
const start = script.indexOf('async function storeImage(');
assert.ok(start >= 0);
const source = script.slice(start, script.indexOf('\n}', start) + 2);
const imageUrl = 'https://img.kwcdn.com/product/test-image.jpg';

function harness(data, status = 200, invalidJSON = false) {
    const calls = [];
    const context = vm.createContext({
        FormData, Blob, URL,
        fetch: async (url, options) => {
            calls.push({ url, options });
            return {
                ok: status >= 200 && status < 300, status,
                json: async () => {
                    if (invalidJSON) throw new SyntaxError('private response text');
                    return data;
                }
            };
        }
    });
    vm.runInContext(source, context);
    const upload = () => context.storeImage('test-mall', {
        blob: new Blob(['offline jpeg'], { type: 'image/jpeg' }),
        filename: 'test-01.jpg', signature: 'offline-signature'
    });
    return { upload, calls };
}

test('直接读取上传响应 JSON 顶层 url（SDK 的 response.body 就是解析后的 JSON）', async () => {
    const h = harness({ url: imageUrl, width: 1200, height: 1200 });
    assert.equal(await h.upload(), imageUrl);
    assert.equal(h.calls.length, 1);
    const { url, options } = h.calls[0];
    assert.match(url, /^https:\/\/agentseller\.temu\.com\/api\/galerie\/v3\/store_image\?/);
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.mallid, 'test-mall');
    assert.equal(options.headers['content-type'], undefined);
    const fd = options.body;
    assert.deepEqual([...fd.keys()], ['url_width_height', 'image', 'upload_sign']);
    assert.equal(fd.get('url_width_height'), 'true');
    assert.equal(fd.get('upload_sign'), 'offline-signature');
    assert.equal(fd.get('image').name, 'test-01.jpg');
    assert.equal(fd.get('image').type, 'image/jpeg');
});

test('错误消息和 HTTP 状态可见', async () => {
    await assert.rejects(harness({ error_msg: '图片格式不支持', error_code: 413 }, 400).upload(),
        /图片格式不支持.*HTTP 400.*413/);
});

test('错误响应即使有地址也不能判成功', async () => {
    await assert.rejects(harness({ url: imageUrl, errorMsg: '服务繁忙' }, 503).upload(), /HTTP 503/);
    await assert.rejects(harness({ success: false, url: imageUrl, errorMsg: '上传被拒绝', errorCode: 7 }).upload(), /上传被拒绝.*7/);
});

test('非 JSON 响应显示状态，不泄漏原始正文', async () => {
    await assert.rejects(harness(null, 502, true).upload(), error => {
        assert.match(error.message, /格式.*HTTP 502/);
        assert.doesNotMatch(error.message, /private response text/);
        return true;
    });
});

for (const data of [null, {}, { body: { url: imageUrl } }, { url: '' }, { url: '   ' },
    { url: {} }, { url: 'javascript:alert(1)' }, { url: '/relative.jpg' }]) {
    test('缺失或无效地址不能当作上传成功：' + JSON.stringify(data), async () => {
        await assert.rejects(harness(data).upload(), /图片上传失败/);
    });
}
