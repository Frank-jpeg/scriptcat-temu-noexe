// ==UserScript==
// @name         上新生命周期-3-增加库存 自改版可视化业务日志
// @namespace    https://www.goldabcd.com/
// @description  增加库存（自改版，无需下载器EXE，复用提交核价运行日志；支持手动维护跳过加库存的 SKU ID）
// @author       TonyTonyYang
// @match        https://agentseller.temu.com/newon/product-select*
// @version      2026.1217.1
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-3-stock.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-3-stock.user.js
// ==/UserScript==

const NOEXE_STORAGE_KEY = "goldabcd_noexe_config_v1";
const NOEXE_STORAGE_BACKUP_KEY = "goldabcd_noexe_config_v1_local_backup";
const NOEXE_DEFAULT_CONFIG = {
    "version": 1,
    "malls": [],
    "priceReviewConfig": {
        "normal": {},
        "disney": {},
        "sanrio": {},
        "priceMultiple": {}
    }
};const NOEXE_PRICE_GROUPS = [
    { key: "normal", label: "普货" },
    { key: "disney", label: "迪士尼" },
    { key: "sanrio", label: "三丽欧" }
];
const NOEXE_LOG_EVENT = "goldabcd-noexe-log-event";
const NOEXE_SCRIPT_NAME = "上新生命周期-3-增加库存 自改版可视化";
const NOEXE_SKIP_SKU_STORAGE_KEY = "goldabcd_noexe_skip_sku_ids_v1";
let noExeSkipSkuIds = [];
let noExeSkipSkuSet = new Set();
const noExeOriginalConsoleLog = console.log.bind(console);
let noExeLogCounter = 0;

async function getSkey(mallId) {
    const config = await loadNoExeConfig();
    const mall = (config.malls || []).find(function(item) {
        return String(item.mallId) === String(mallId);
    });

    if (!mall) {
        noExeBusinessLog("当前店铺未配置，默认按全托运行；半托店铺请先在修改配置里添加当前店铺并打开半托开关", mallId);
    }

    return {
        isSemiHosted: !!(mall && mall.isSemiHosted)
    };
}

async function getNoExeNamedConfig(theName) {
    const config = await loadNoExeConfig();
    if (theName === "阶梯核价设置") return cloneNoExe(config.priceReviewConfig);
    return null;
}

async function loadNoExeConfig() {
    let config = await getNoExeValue(NOEXE_STORAGE_KEY, null);
    if (typeof config === "string" && config) {
        try {
            config = JSON.parse(config);
        } catch (e) {
            noExeBusinessLog("自改版配置解析失败，使用内置配置", e);
            config = null;
        }
    }

    if (!config || typeof config !== "object" || Array.isArray(config)) {
        config = cloneNoExe(NOEXE_DEFAULT_CONFIG);
        await setNoExeValue(NOEXE_STORAGE_KEY, JSON.stringify(config));
    }

    return normalizeNoExeConfig(config);
}

function normalizeNoExeConfig(config) {
    config = config && typeof config === "object" && !Array.isArray(config) ? config : {};
    if (!Array.isArray(config.malls)) config.malls = [];
    if (!config.priceReviewConfig || typeof config.priceReviewConfig !== "object" || Array.isArray(config.priceReviewConfig)) config.priceReviewConfig = {};
    migrateNoExeLegacyPriceConfig(config);
    NOEXE_PRICE_GROUPS.forEach(function(group) {
        if (!config.priceReviewConfig[group.key] || typeof config.priceReviewConfig[group.key] !== "object" || Array.isArray(config.priceReviewConfig[group.key])) {
            config.priceReviewConfig[group.key] = {};
        }
        Object.keys(config.priceReviewConfig[group.key]).forEach(function(specName) {
            const prices = config.priceReviewConfig[group.key][specName];
            config.priceReviewConfig[group.key][specName] = Array.isArray(prices) ? prices.map(function(price) {
                return Number(price);
            }).filter(function(price) {
                return Number.isFinite(price);
            }) : [];
        });
    });
    if (!config.priceReviewConfig.priceMultiple || typeof config.priceReviewConfig.priceMultiple !== "object" || Array.isArray(config.priceReviewConfig.priceMultiple)) {
        config.priceReviewConfig.priceMultiple = {};
    }
    return config;
}

function migrateNoExeLegacyPriceConfig(config) {
    NOEXE_PRICE_GROUPS.forEach(function(group) {
        const legacyGroup = config[group.key];
        if (legacyGroup && typeof legacyGroup === "object" && !Array.isArray(legacyGroup)) {
            config.priceReviewConfig[group.key] = Object.assign({}, legacyGroup, config.priceReviewConfig[group.key] || {});
            delete config[group.key];
        }
    });
    if (config.priceMultiple && typeof config.priceMultiple === "object" && !Array.isArray(config.priceMultiple)) {
        config.priceReviewConfig.priceMultiple = Object.assign({}, config.priceMultiple, config.priceReviewConfig.priceMultiple || {});
        delete config.priceMultiple;
    }
    if (config.maxTryCount !== undefined && config.priceReviewConfig.maxTryCount === undefined) {
        config.priceReviewConfig.maxTryCount = config.maxTryCount;
    }
    delete config.maxTryCount;
}

async function getNoExeValue(key, fallbackValue) {
    const candidates = [];
    try {
        if (typeof GM_getValue === "function") {
            const value = GM_getValue(key, fallbackValue);
            candidates.push(await buildNoExeStoredCandidate("gm", value && typeof value.then === "function" ? await value : value));
        }
        else if (typeof GM !== "undefined" && GM.getValue) {
            candidates.push(await buildNoExeStoredCandidate("gm", await GM.getValue(key, fallbackValue)));
        }
    } catch (e) {
        noExeBusinessLog("读取自改版配置失败，改用 localStorage", e);
    }

    candidates.push(await buildNoExeStoredCandidate("local", getNoExeLocalStorageValue(key)));
    candidates.push(await buildNoExeStoredCandidate("backup", getNoExeLocalStorageValue(NOEXE_STORAGE_BACKUP_KEY)));

    const usable = candidates.filter(function(candidate) {
        return candidate && candidate.usable;
    }).sort(function(a, b) {
        return b.score - a.score;
    });
    return usable.length ? usable[0].value : fallbackValue;
}

async function setNoExeValue(key, value) {
    setNoExeLocalStorageValue(key, value);
    setNoExeLocalStorageValue(NOEXE_STORAGE_BACKUP_KEY, value);
    try {
        if (typeof GM_setValue === "function") {
            const result = GM_setValue(key, value);
            if (result && typeof result.then === "function") await result;
            return;
        }
        if (typeof GM !== "undefined" && GM.setValue) {
            await GM.setValue(key, value);
            return;
        }
    } catch (e) {
        noExeBusinessLog("保存自改版配置失败，改用 localStorage", e);
    }
}

function isNoExeStoredValueUsable(value) {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") {
        const text = value.trim();
        return !!text && text !== "null" && text !== "undefined";
    }
    return typeof value === "object";
}

async function buildNoExeStoredCandidate(source, value) {
    return {
        source,
        value,
        usable: isNoExeStoredValueUsable(value),
        score: getNoExeStoredValueScore(value)
    };
}

function getNoExeStoredValueScore(value) {
    if (!isNoExeStoredValueUsable(value)) return -1;
    let config = value;
    if (typeof value === "string") {
        try {
            config = JSON.parse(value);
        } catch (e) {
            return -1;
        }
    }
    if (!config || typeof config !== "object" || Array.isArray(config)) return -1;
    const priceConfig = config.priceReviewConfig && typeof config.priceReviewConfig === "object" ? config.priceReviewConfig : config;
    let score = Array.isArray(config.malls) ? config.malls.length : 0;
    NOEXE_PRICE_GROUPS.forEach(function(group) {
        const specGroup = priceConfig[group.key];
        if (specGroup && typeof specGroup === "object" && !Array.isArray(specGroup)) {
            score += Object.keys(specGroup).length * 10;
        }
    });
    const multiple = priceConfig.priceMultiple;
    if (multiple && typeof multiple === "object" && !Array.isArray(multiple)) score += Object.keys(multiple).length;
    return score;
}

function getNoExeLocalStorageValue(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw === null ? null : raw;
    } catch (e) {
        noExeBusinessLog("读取 localStorage 配置失败", e);
        return null;
    }
}

function setNoExeLocalStorageValue(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        noExeBusinessLog("保存 localStorage 配置失败", e);
    }
}

function cloneNoExe(value) {
    return JSON.parse(JSON.stringify(value));
}

function noExeLogStart(url) {
    const id = Date.now() + "-" + (++noExeLogCounter) + "-" + Math.random().toString(16).slice(2);
    const now = Date.now();
    noExeEmitLog({
        phase: "start",
        id,
        url,
        endpoint: noExeEndpointName(url),
        endpointTitle: noExeEndpointTitle(url),
        time: now
    });
    return {
        id,
        url,
        startedAt: typeof performance !== "undefined" ? performance.now() : now
    };
}

function noExeLogFinish(token, type, message, data) {
    const now = Date.now();
    const endedAt = typeof performance !== "undefined" ? performance.now() : now;
    noExeEmitLog({
        phase: "finish",
        id: token.id,
        url: token.url,
        endpoint: noExeEndpointName(token.url),
        endpointTitle: noExeEndpointTitle(token.url),
        type,
        message: message || "",
        time: now,
        duration: Math.max(0, Math.round(endedAt - token.startedAt)),
        data
    });
}

function noExeEmitLog(detail) {
    try {
        window.dispatchEvent(new CustomEvent(NOEXE_LOG_EVENT, {
            detail: Object.assign({
                scriptName: NOEXE_SCRIPT_NAME
            }, detail)
        }));
    } catch (e) {
        noExeBusinessLog("运行日志写入失败", e);
    }
}

function noExeEndpointName(url) {
    try {
        const parsed = new URL(url, location.href);
        return parsed.pathname;
    } catch (e) {
        return String(url || "");
    }
}

function noExeEndpointTitle(url) {
    const path = noExeEndpointName(url);
    if (path.indexOf("/searchForChainSupplier") >= 0) return "查询全托商品/核价列表";
    if (path.indexOf("/searchForSemiSupplier") >= 0) return "查询半托核价列表";
    if (path.indexOf("/batch/info/query") >= 0) return "查询半托核价订单详情";
    if (path.indexOf("/bargain-no-bom/batch") >= 0) return "提交半托核价";
    if (path.indexOf("/re-price-review/click") >= 0) return "提交全托核价确认";
    if (path.indexOf("/batchOpenJit") >= 0) return "批量开通 JIT";
    if (path.indexOf("/product/skc/pageQuery") >= 0) return "查询库存商品列表";
    if (path.indexOf("/queryBtgProductStockInfo") >= 0) return "查询半托库存";
    if (path.indexOf("/updateMmsBtgProductSalesStock") >= 0) return "更新半托库存";
    if (path.indexOf("/updateMmsSkuSalesStock") >= 0) return "更新全托库存";
    return "TEMU 接口请求";
}

function noExeResultMessage(data) {
    if (!data || typeof data !== "object") return "";
    return data.errorMsg || data.msg || data.message || data.error || data.resultMsg || "";
}

function noExeRequestSummary(data) {
    if (!data || typeof data !== "object") return "";
    const parts = [];
    if (data.page !== undefined) parts.push("page=" + data.page);
    if (data.pageSize !== undefined) parts.push("pageSize=" + data.pageSize);
    if (Array.isArray(data.orderIds)) parts.push("orderIds=" + data.orderIds.length);
    if (Array.isArray(data.itemRequests)) parts.push("itemRequests=" + data.itemRequests.length);
    if (Array.isArray(data.productSkcSubSellModeReqList)) parts.push("SKC=" + data.productSkcSubSellModeReqList.length);
    if (Array.isArray(data.productSkuIdList)) parts.push("SKU=" + data.productSkuIdList.length);
    if (Array.isArray(data.skuStockChangeList)) parts.push("实物库存SKU=" + data.skuStockChangeList.length);
    if (Array.isArray(data.skuVirtualStockChangeList)) parts.push("虚拟库存SKU=" + data.skuVirtualStockChangeList.length);
    return parts.length ? "请求：" + parts.join("，") : "";
}

function noExeResponseSummary(result) {
    if (!result || typeof result !== "object") return "";
    const parts = [];
    if (result.success !== undefined) parts.push("success=" + result.success);
    const target = result.result && typeof result.result === "object" ? result.result : result;
    ["total", "totalCount", "count"].forEach(function(key) {
        if (target[key] !== undefined) parts.push(key + "=" + target[key]);
    });
    [
        ["dataList", "dataList"],
        ["pageItems", "pageItems"],
        ["priceReviewItemList", "核价订单"],
        ["productStockList", "库存SKU"]
    ].forEach(function(item) {
        const value = target[item[0]];
        if (Array.isArray(value)) parts.push(item[1] + "=" + value.length);
    });
    const msg = noExeResultMessage(result);
    if (msg) parts.push("消息=" + msg);
    return parts.length ? "返回：" + parts.join("，") : "";
}

function noExeLogMessageFor(url, status, requestData, result, fallbackMessage) {
    const parts = [noExeEndpointTitle(url), "HTTP " + status, noExeRequestSummary(requestData), noExeResponseSummary(result), fallbackMessage || ""];
    return parts.filter(Boolean).join("；");
}

function noExeBusinessLog() {
    noExeOriginalConsoleLog.apply(console, arguments);
    try {
        noExeCaptureBusinessLog(Array.prototype.slice.call(arguments));
    } catch (e) {
        noExeOriginalConsoleLog("业务明细日志捕获失败", e);
    }
}

function noExeCaptureBusinessLog(args) {
    const text = noExeFormatBusinessLogArgs(args);
    if (!text || !noExeShouldCaptureBusinessLog(text)) return;

    noExeEmitLog({
        phase: "detail",
        type: noExeBusinessLogType(text),
        endpointTitle: noExeBusinessLogTitle(text),
        endpoint: "业务明细",
        message: text,
        source: noExeGetBusinessLogSource(),
        time: Date.now(),
        duration: 0
    });
}

function noExeFormatBusinessLogArgs(args) {
    return args.map(function(item) {
        if (item === undefined) return "undefined";
        if (item === null) return "null";
        if (typeof item === "string") return item;
        if (typeof item === "number" || typeof item === "boolean") return String(item);
        if (item instanceof Error) return item.stack || item.message || String(item);
        try {
            return JSON.stringify(item, null, 2);
        } catch (e) {
            return String(item);
        }
    }).join(" ").trim();
}

function noExeGetBusinessLogSource() {
    try {
        const stack = new Error().stack || "";
        const lines = stack.split("\n").map(function(line) {
            return line.trim();
        }).filter(Boolean);
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].indexOf("noExeGetBusinessLogSource") >= 0) continue;
            if (lines[i].indexOf("noExeCaptureBusinessLog") >= 0) continue;
            if (lines[i].indexOf("noExeBusinessLog") >= 0) continue;
            if (lines[i].indexOf("Error") === 0) continue;
            return lines[i].replace(/^at\s+/, "");
        }
    } catch (e) {}
    return "";
}

function noExeShouldCaptureBusinessLog(text) {
    if (/^自改版配置解析失败|^读取自改版配置失败|^保存自改版配置失败|^复制配置失败|^运行日志写入失败|^业务明细日志捕获失败/.test(text)) return false;
    return true;
}
function noExeBusinessLogType(text) {
    if (/失败|错误|不可|不支持|缺少|太低|异常|error|success=false|作废/i.test(text)) return "detail-error";
    return "detail";
}

function noExeBusinessLogTitle(text) {
    if (text.indexOf("缺少价格设置") >= 0) return "缺少价格设置";
    if (text.indexOf("核价太低SKU") >= 0) return "核价太低";
    if (text.indexOf("核价排队中") >= 0) return "核价排队";
    if (text.indexOf("库存") >= 0) return "库存明细";
    if (text.indexOf("JIT") >= 0) return "JIT 明细";
    if (text.indexOf("半托管") >= 0) return "店铺类型提示";
    return "业务明细";
}

// ===== 跳过加库存 SKU 名单（菜单手动维护，运行时生效） =====
function noExeNormalizeSkipSkuIds(list) {
    if (!Array.isArray(list)) list = [list];
    const result = [];
    const seen = new Set();
    list.forEach(function(item) {
        String(item === undefined || item === null ? "" : item)
            .split(/[\s,，;；、]+/)
            .forEach(function(part) {
                const id = part.trim();
                if (/^\d+$/.test(id) && !seen.has(id)) {
                    seen.add(id);
                    result.push(id);
                }
            });
    });
    return result;
}

function noExeReadSkipSkuRaw() {
    try {
        if (typeof GM_getValue === "function") {
            const value = GM_getValue(NOEXE_SKIP_SKU_STORAGE_KEY, null);
            if (value !== null && value !== undefined && String(value).trim() && typeof value.then !== "function") {
                return String(value);
            }
        }
    } catch (e) {
        noExeBusinessLog("跳过 SKU 名单读取 GM 失败，改用 localStorage", e);
    }
    try {
        return localStorage.getItem(NOEXE_SKIP_SKU_STORAGE_KEY);
    } catch (e) {
        return null;
    }
}

function noExeWriteSkipSkuIds(ids) {
    const text = JSON.stringify(ids);
    try {
        localStorage.setItem(NOEXE_SKIP_SKU_STORAGE_KEY, text);
    } catch (e) {
        noExeBusinessLog("跳过 SKU 名单保存 localStorage 失败", e);
    }
    try {
        if (typeof GM_setValue === "function") {
            GM_setValue(NOEXE_SKIP_SKU_STORAGE_KEY, text);
        }
    } catch (e) {
        noExeBusinessLog("跳过 SKU 名单保存 GM 失败", e);
    }
}

function noExeLoadSkipSkuIds() {
    const raw = noExeReadSkipSkuRaw();
    if (!raw) {
        noExeSkipSkuIds = [];
    } else {
        try {
            noExeSkipSkuIds = noExeNormalizeSkipSkuIds(JSON.parse(raw));
        } catch (e) {
            noExeSkipSkuIds = noExeNormalizeSkipSkuIds(raw);
        }
    }
    noExeSkipSkuSet = new Set(noExeSkipSkuIds);
    return noExeSkipSkuIds;
}

function noExeSaveSkipSkuIds(ids) {
    noExeSkipSkuIds = noExeNormalizeSkipSkuIds(ids);
    noExeSkipSkuSet = new Set(noExeSkipSkuIds);
    noExeWriteSkipSkuIds(noExeSkipSkuIds);
    noExeBusinessLog("跳过加库存 SKU 名单已保存，共 " + noExeSkipSkuIds.length + " 个：" + (noExeSkipSkuIds.join(", ") || "无"));
    return noExeSkipSkuIds;
}

function noExeIsSkipSkuId(productSkuId) {
    return noExeSkipSkuSet.has(String(productSkuId === undefined || productSkuId === null ? "" : productSkuId).trim());
}

function noExeRegisterSkipSkuMenu() {
    // 菜单不可用时的兜底：控制台可直接调用
    window.noExeSkipSku = {
        add: function(ids) {
            return noExeSaveSkipSkuIds(noExeLoadSkipSkuIds().concat(noExeNormalizeSkipSkuIds(ids)));
        },
        list: function() {
            return noExeLoadSkipSkuIds().slice();
        },
        set: function(ids) {
            return noExeSaveSkipSkuIds(ids);
        },
        clear: function() {
            return noExeSaveSkipSkuIds([]);
        }
    };

    if (typeof GM_registerMenuCommand !== "function") return;

    GM_registerMenuCommand("添加跳过加库存的 SKU ID", function() {
        const input = window.prompt(
            "输入要跳过加库存的 SKU ID（多个用空格、逗号或换行分隔，只保留纯数字）\n" +
            "名单里的 SKU 不会被自动补库存，库存可以保持为 0\n\n当前共 " + noExeSkipSkuIds.length + " 个",
            ""
        );
        if (input === null) return;
        const added = noExeNormalizeSkipSkuIds(input);
        if (!added.length) {
            window.alert("没识别到有效 SKU ID（必须是纯数字）");
            return;
        }
        const merged = noExeSaveSkipSkuIds(noExeLoadSkipSkuIds().concat(added));
        window.alert("已添加 " + added.length + " 个，当前共 " + merged.length + " 个：\n" + (merged.join("\n") || "无"));
    });

    GM_registerMenuCommand("编辑/清空 跳过 SKU ID 名单", function() {
        const current = noExeLoadSkipSkuIds();
        const input = window.prompt(
            "每行一个 SKU ID，编辑后点确定保存；删掉某行就是移除，全部清空就是不再跳过任何 SKU",
            current.join("\n")
        );
        if (input === null) return;
        const next = noExeSaveSkipSkuIds(input);
        window.alert("已保存，共 " + next.length + " 个：\n" + (next.join("\n") || "无（不跳过任何 SKU）"));
    });
}
// ===== /跳过加库存 SKU 名单 =====

async function postTemu(url, data) {
    const logToken = noExeLogStart(url);
    let logFinished = false;
    function finishLog(type, message) {
        if (logFinished) return;
        logFinished = true;
        noExeLogFinish(logToken, type, message);
    }

    try {
        // 佳同等扩展可能改写页面 fetch。直接用同源 XHR，避免失败后换通道重发。
        const res = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", url, true);
            xhr.setRequestHeader("accept", "*/*");
            xhr.setRequestHeader("content-type", "application/json");
            xhr.setRequestHeader("mallid", mallId);
            xhr.onload = () => resolve(xhr);
            xhr.onerror = () => reject(new Error("网络请求失败"));
            xhr.onabort = () => reject(new Error("请求已中断"));
            xhr.ontimeout = () => reject(new Error("请求超时"));
            xhr.send(JSON.stringify(data));
        });

        let result;
        try {
            result = JSON.parse(res.responseText);
        } catch (e) {
            finishLog("error", noExeEndpointTitle(url) + "；HTTP " + res.status + "；响应 JSON 解析失败：" + e.message);
            throw e;
        }

        const message = noExeLogMessageFor(url, res.status, data, result, "");
        if (res.status < 200 || res.status >= 300) {
            finishLog("error", message);
        } else if (result && result.success === false) {
            finishLog("fail", message || "接口返回 success=false");
        } else {
            finishLog("success", message);
        }
        return result;
    } catch (e) {
        finishLog("error", noExeEndpointTitle(url) + "；" + (e && e.message ? e.message : String(e)));
        throw e;
    }
}




(async function () {
    'use strict';
    const mallId = localStorage.getItem('agentseller-mall-info-id');
    window.mallId = mallId;

    noExeLoadSkipSkuIds();
    noExeRegisterSkipSkuMenu();
    noExeBusinessLog("跳过加库存 SKU 名单加载完成，共 " + noExeSkipSkuIds.length + " 个" + (noExeSkipSkuIds.length ? "：" + noExeSkipSkuIds.join(", ") : ""));

    const skeyInfo = await getSkey(mallId);
    if(!skeyInfo) return;

    const isSemiHosted = skeyInfo.isSemiHosted;

    // 创建按钮元素
    let button = document.createElement('button');
    button.textContent = '3、加库存';
    button.style = "z-index:9999;position: absolute;top: 260px;left: 260px;background-color: pink;border: 0px;cursor: pointer;padding:10px;";

    // 将按钮添加到容器中
    document.body.appendChild(button);

    const TOPCOUNT = 5000;
    const pageSize = 100;
    let page = 1;
    let total = 100;
    let isReturn = true;
    let updateBody = [];

    let intervalId;//定时器句柄

    button.addEventListener('click', async function () {
        page = 1;
        total = 100;
        updateBody = [];

        button.textContent = '3、加库存(0/0/0)';

        if (!intervalId) {
            intervalId = setInterval(timerFun, 1000*5);
            await timerFun();//立马执行一次
        }
    });
    setTimeout(function() {
        //noExeBusinessLog("启动定时器");
        button.click();
    }, 5000);

    async function timerFun() {
        //noExeBusinessLog(isReturn, total, pageSize, page)
        if (isReturn && total>pageSize*(page-1) && pageSize*(page-1)<TOPCOUNT) {
            isReturn = false;

            let pageQueryBody = {
				removeStatus: 0,
                jitStockQuantitySection: {
                    leftValue: 0,
                    rightValue: 0
                },
                page: page,
                pageSize: pageSize,
                //skcJitStatus:2//已开通JIT
            }
            //noExeBusinessLog(body);
            let serverData = await postTemu("https://agentseller.temu.com/visage-agent-seller/product/skc/pageQuery", pageQueryBody);

            // 处理获取到的数据
            total = serverData.result.total;
            page++;
            //noExeBusinessLog("库存：",serverData.result.pageItems.length)

            for (let i = 0; i < serverData.result.pageItems.length; i++) {
                let data = serverData.result.pageItems[i];
                //noExeBusinessLog("data.removeStatus=",data.removeStatus)
                if(data.removeStatus==1){
                    total--;
                    continue;
                }
                /*
                    SPU ID：125658390 --->productId
                    data.result.pageItems[***].productId

                    SKC ID：6393111396 --->productSkcId
                    data.result.pageItems[***].productSkcId

                    SKU ID：7952237029 --->productSkuId
                    data.result.pageItems[***].productSkuSummaries[***].productSkuId
                    */
                let productId = data.productId;
                let productSkcId = data.productSkcId;
                //noExeBusinessLog(skc)
                let updateBodyC;
                if(isSemiHosted){//半托
                    updateBodyC = {
                        productId: productId,
                        skuStockChangeList: [],
                        skuTypeChangeList: [],
                        isCheckVersion: true,
                        source: 0
                    }
                } else {//全托
                    updateBodyC = {
                        productId: productId,
                        productSkcId: productSkcId,
                        skuVirtualStockChangeList: []
                    }
                }
                let productSkuIdList = [];
                for (let k = 0; k < data.productSkuSummaries.length; k++) {
                    let productSkuSummary = data.productSkuSummaries[k];
                    let productSkuId = productSkuSummary.productSkuId;
                    if (noExeIsSkipSkuId(productSkuId)) {
                        continue;
                    }
                    productSkuIdList.push(productSkuId);
                    if(isSemiHosted){//半托
                        if (productSkuSummary.virtualStock >= 100) {
                            continue;
                        }
                        updateBodyC.skuStockChangeList.push({
                            productSkuId: productSkuId,
                            stockDiff: 100,
                            currentStockAvailable: 0,
                            currentShippingMode: 1,
                            warehouseId: ""
                        })
                    } else {//全托
                        if (productSkuSummary.virtualStock >= 4000) {
                            continue;
                        }
                        updateBodyC.skuVirtualStockChangeList.push({
                            productSkuId: productSkuId,
                            virtualStockDiff: 5000
                        })
                    }

                    //k=data.productSkuSummaries.length;
                    //i=serverData.result.pageItems.length;
                }
                if(isSemiHosted){//半托
                    if(updateBodyC.skuStockChangeList.length>0) {
                        updateBodyC.skuStockChangeList = [];
                        let queryBtgProductStockInfoServerData = await postTemu("https://agentseller.temu.com/darwin-mms/api/kiana/ghost/btg/sales/stock/queryBtgProductStockInfo", {
                            productId,productSkuIdList
                        });
                        if(queryBtgProductStockInfoServerData.success){
                            if(queryBtgProductStockInfoServerData.result.productStockList && queryBtgProductStockInfoServerData.result.productStockList.length){
                                for(let si=0;si<queryBtgProductStockInfoServerData.result.productStockList.length;si++){
                                    let skuStock = queryBtgProductStockInfoServerData.result.productStockList[si];
                                    if(skuStock.warehouseStockList[0].stockAvailable<100){//TODO应该汇总所有可用仓库，算可用库存总量
                                        updateBodyC.skuStockChangeList.push({
                                            productSkuId: skuStock.productSkuId,
                                            stockDiff: 100,
                                            currentStockAvailable: 0,
                                            currentShippingMode: 1,
                                            warehouseId: skuStock.warehouseStockList[0].warehouseInfo.warehouseId
                                        })
                                    }
                                }
                            }
                        }
                        if(updateBodyC.skuStockChangeList.length>0) {
                            updateBody.push(updateBodyC);
                        }
                    }
                } else {//全托
                    if(updateBodyC.skuVirtualStockChangeList.length>0) updateBody.push(updateBodyC);
                }

                button.textContent = '3、加库存(' + updateBody.length + '/' + total + ')';
            }

            if (updateBody.length > 0 && (total<=pageSize*(page-1) || pageSize*(page-1)>=TOPCOUNT)) {
                for (let x = 0; x < updateBody.length; x++) {
                    button.textContent = '3、加库存(' + (x + 1) + '/' + updateBody.length + '/' + total + ')';
                    let updateMmsSkuSalesStockData;
                    if(isSemiHosted){//半托
                        updateMmsSkuSalesStockData = await postTemu("https://agentseller.temu.com/darwin-mms/api/kiana/ghost/btg/sales/stock/updateMmsBtgProductSalesStock", updateBody[x]);
                    } else {//全托
                        updateMmsSkuSalesStockData = await postTemu("https://agentseller.temu.com/darwin-mms/api/kiana/foredawn/sales/stock/updateMmsSkuSalesStock", updateBody[x]);
                    }
                    if(!updateMmsSkuSalesStockData.success) {
                        noExeBusinessLog(updateBody[x].productSkcId, updateMmsSkuSalesStockData.errorMsg);
                    }
                }
            } else {
				button.textContent = '3、加库存(0/'+updateBody.length+'/'+total+')';
			}

            if (total<=pageSize*(page-1) || pageSize*(page-1)>=TOPCOUNT) {
                //本轮查询已结束，多等待20秒后重新开始
                setTimeout(function () {
                    page = 1;
                    total = 100;
                    updateBody = [];
                }, 1000 * 60 * 5);
            }

            isReturn = true;
        }
    }
})();
