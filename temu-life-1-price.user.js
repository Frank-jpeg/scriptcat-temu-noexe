// ==UserScript==
// @name         上新生命周期-1-提交核价 自改版可视化业务日志
// @namespace    https://www.goldabcd.com/
// @description  提交核价（自改版，无需下载器EXE，带可视化配置、接口日志和业务明细）
// @author       TonyTonyYang
// @match        https://agentseller.temu.com/newon/product-select*
// @version      2026.1219.7
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-1-price.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-life-1-price.user.js
// ==/UserScript==

const NOEXE_STORAGE_KEY = "goldabcd_noexe_config_v1";
const NOEXE_STORAGE_BACKUP_KEY = "goldabcd_noexe_config_v1_local_backup";
const NOEXE_UI_VERSION = "2026.1219.7";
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
const NOEXE_UI_HOST_ID = "goldabcd-noexe-config-host";
const NOEXE_UI_OPEN_EVENT = "goldabcd-noexe-open-config";
const NOEXE_LOG_OPEN_EVENT = "goldabcd-noexe-open-log";
const NOEXE_LOG_EVENT = "goldabcd-noexe-log-event";
const NOEXE_SCRIPT_NAME = "上新生命周期-1-提交核价 自改版可视化";
const NOEXE_LOG_SCRIPT_FILTERS = [
    { key: "all", label: "全部脚本", match: "" },
    { key: "price", label: "1 提交核价", match: "上新生命周期-1-提交核价" },
    { key: "jit", label: "2 开通JIT", match: "上新生命周期-2-开通JIT" },
    { key: "stock", label: "3 增加库存", match: "上新生命周期-3-增加库存" },
    { key: "confirm", label: "4 确认商品信息", match: "上新生命周期-4-确认商品信息" },
    { key: "compliance", label: "5 自动商品合规", match: "合规中心-商品合规" },
    { key: "realPhoto", label: "6 自动实拍图", match: "上新生命周期-6-自动实拍图" },
    { key: "reject", label: "7 拒绝核价", match: "上新生命周期-7-批量拒绝核价" },
    { key: "area", label: "8 到货区域", match: "上新生命周期-8-按类目自动设置到货区域" },
    { key: "qualification", label: "9 资质上传", match: "上新生命周期-9-按模板自动上传资质" }
];
const NOEXE_LOG_KEEP_PER_SCRIPT = 1000;
const NOEXE_LOG_RENDER_LIMIT = 120;
const NOEXE_LOG_MESSAGE_PREVIEW_LENGTH = 600;
const NOEXE_LOG_RENDER_DEBOUNCE_MS = 300;
let noExeUiContext = null;
const noExeOriginalConsoleLog = console.log.bind(console);
let noExeLogCounter = 0;
let noExeLogRenderTimer = null;
const NOEXE_LOG_VIEW_MODES = [
    { key: "readable", label: "简洁视图（推荐）" },
    { key: "errors", label: "只看异常" },
    { key: "notices", label: "业务提示" },
    { key: "all", label: "全部（含接口请求）" }
];
let noExeLogEntrySeq = 0;
let noExeLogState = {
    stats: { total: 0, success: 0, fail: 0, apiError: 0, inFlight: 0, detail: 0, detailWarn: 0, detailError: 0 },
    active: {},
    filter: "all",
    viewMode: "readable",
    searchText: "",
    entries: []
};
const NOEXE_DOCK_STATE_KEY = "goldabcd_noexe_dock_state_v1";
const NOEXE_DOCK_DEFAULT_STATE = {
    left: 252,
    top: 132,
    collapsed: false
};
const NOEXE_DOCK_BTN_HEIGHT = 32;
const NOEXE_DOCK_BTN_GAP = 5;
const NOEXE_DOCK_BODY_PAD = 8;
let noExeDockState = null;
let noExeDockSyncRaf = 0;
let noExeDockObserver = null;
let noExeDockListenersBound = false;
let noExeDockDragging = false;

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

async function saveNoExeConfig(config, shouldRender) {
    noExeUiContext.config = normalizeNoExeConfig(config);
    noExeUiContext.state.pendingConfirm = null;
    await setNoExeValue(NOEXE_STORAGE_KEY, JSON.stringify(noExeUiContext.config));
    noExeUiContext.state.status = "已保存 " + new Date().toLocaleTimeString();
    noExeUiContext.state.statusTone = "ok";
    if (shouldRender !== false) noExeRenderPanel();
    else noExeSetStatus(noExeUiContext.state.status, "ok");
}

function cloneNoExe(value) {
    return JSON.parse(JSON.stringify(value));
}

function registerNoExeConfigMenu() {
    if (typeof GM_registerMenuCommand !== "function") return;

    GM_registerMenuCommand("自改版：打开可视化配置", openNoExeConfigPanel);
    GM_registerMenuCommand("自改版：打开运行日志", noExeOpenLogPanel);
    GM_registerMenuCommand("自改版：导出配置JSON", async function() {
        const config = await loadNoExeConfig();
        await copyNoExeText(JSON.stringify(config, null, 2));
    });
    GM_registerMenuCommand("自改版：重置内置配置", async function() {
        if (!confirm("确定要重置为空白内置配置？当前修改会被清空。")) return;
        await setNoExeValue(NOEXE_STORAGE_KEY, JSON.stringify(cloneNoExe(NOEXE_DEFAULT_CONFIG)));
        alert("已重置为空白内置配置，刷新页面后生效");
    });
}

function ensureNoExeConfigButton() {
    const existingHost = document.getElementById(NOEXE_UI_HOST_ID);
    if (existingHost) {
        if (noExeUiContext && noExeUiContext.root && existingHost.shadowRoot === noExeUiContext.root) return;
        if (existingHost.dataset.noexeUiVersion === NOEXE_UI_VERSION) return;
        existingHost.remove();
    }

    const host = document.createElement("div");
    host.id = NOEXE_UI_HOST_ID;
    host.dataset.noexeUiVersion = NOEXE_UI_VERSION;
    (document.documentElement || document.body).appendChild(host);

    const root = host.attachShadow({ mode: "open" });
    noExeUiContext = {
        root,
        config: null,
        state: {
            tab: "prices",
            group: "normal",
            search: "",
            importText: "",
            copiedSpec: null,
            generator: { specName: "", specNames: "", maxPrice: "", minPrice: "", rounds: "", batchSpecNames: "" },
            generatorOpen: false,
            priceDrafts: {},
            pendingConfirm: null,
            status: "就绪",
            statusTone: "muted"
        }
    };

    root.innerHTML = `
        <style>
            :host { all: initial; }
            *, *::before, *::after { box-sizing: border-box; }
            [hidden] { display: none !important; }
            .noexe-dock {
                position: fixed;
                left: 252px;
                top: 132px;
                z-index: 2147483640;
                display: flex;
                flex-direction: column;
                min-width: 0;
                width: max-content;
                max-width: calc(100vw - 16px);
                background: transparent;
                border: 0;
                border-radius: 12px;
                box-shadow: none;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "Microsoft YaHei", sans-serif;
                color: #111827;
                user-select: none;
                pointer-events: none;
            }
            .noexe-dock[data-collapsed="true"] {
                border-radius: 10px;
            }
            .noexe-dock-header {
                display: flex;
                align-items: center;
                gap: 7px;
                padding: 8px 8px 2px;
                background: transparent;
                border-radius: 10px;
                cursor: grab;
                touch-action: none;
                white-space: nowrap;
                pointer-events: auto;
                transition: background-color .12s ease;
            }
            .noexe-dock[data-collapsed="true"] .noexe-dock-header {
                padding: 8px;
            }
            .noexe-dock.is-dragging .noexe-dock-header {
                cursor: grabbing;
                background: rgba(255, 255, 255, 0.38);
                backdrop-filter: blur(4px);
            }
            .noexe-dock-brand {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                margin-right: auto;
                padding: 4px 8px;
                border-radius: 7px;
                background: rgba(255, 255, 255, 0.72);
                backdrop-filter: blur(6px);
                border: 1px solid rgba(15, 23, 42, 0.1);
                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
                font-size: 13px;
                font-weight: 700;
                color: #1f2937;
                flex-shrink: 0;
            }
            .noexe-dock-grip {
                color: #6b7280;
                font-size: 13px;
                letter-spacing: -1px;
                line-height: 1;
            }
            .noexe-dock-count {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 18px;
                height: 18px;
                padding: 0 5px;
                border-radius: 999px;
                background: #fce7f3;
                color: #be185d;
                font-size: 11px;
                font-weight: 700;
                line-height: 1;
                font-variant-numeric: tabular-nums;
            }
            .noexe-dock-count[hidden] { display: none; }
            .noexe-fab,
            .noexe-log-fab,
            .noexe-dock-toggle {
                border: 0;
                border-radius: 7px;
                padding: 6px 9px;
                font: 600 12px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "Microsoft YaHei", sans-serif;
                cursor: pointer;
                white-space: nowrap;
                flex-shrink: 0;
                transition: filter .12s ease, background-color .12s ease;
            }
            .noexe-fab:hover,
            .noexe-log-fab:hover,
            .noexe-dock-toggle:hover {
                filter: brightness(0.95);
            }
            .noexe-fab {
                background: #ff6a00;
                color: #fff;
                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
            }
            .noexe-log-fab {
                position: relative;
                background: #111827;
                color: #fff;
                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
            }
            .noexe-log-fab.has-error {
                background: #b91c1c;
            }
            .noexe-log-badge {
                position: absolute;
                top: -7px;
                right: -6px;
                min-width: 16px;
                height: 16px;
                padding: 0 4px;
                box-sizing: border-box;
                border-radius: 999px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 10px;
                font-weight: 700;
                line-height: 1;
                font-variant-numeric: tabular-nums;
                pointer-events: none;
                border: 1.5px solid #fff;
                box-shadow: 0 1px 4px rgba(15, 23, 42, 0.25);
                z-index: 2;
            }
            .noexe-log-badge.is-running {
                background: #2563eb;
                color: #fff;
            }
            .noexe-log-badge.is-error {
                background: #dc2626;
                color: #fff;
            }
            .noexe-dock-toggle {
                background: rgba(255, 255, 255, 0.78);
                backdrop-filter: blur(6px);
                color: #374151;
                border: 1px solid rgba(15, 23, 42, 0.12);
                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
            }
            .noexe-dock-body {
                position: relative;
                padding: 8px;
                min-height: 36px;
                background: transparent;
                pointer-events: none;
            }
            .noexe-dock[data-collapsed="true"] .noexe-dock-body {
                display: none;
            }
            .noexe-dock-empty {
                font-size: 12px;
                color: #6b7280;
                text-align: center;
                line-height: 20px;
                padding: 6px 10px;
                border-radius: 7px;
                background: rgba(255, 255, 255, 0.76);
                backdrop-filter: blur(6px);
                border: 1px solid rgba(15, 23, 42, 0.08);
                pointer-events: auto;
            }
            .noexe-dock-empty[hidden] { display: none; }
            .noexe-mask {
                position: fixed;
                inset: 0;
                z-index: 2147483647;
                background: rgba(15, 23, 42, .32);
                backdrop-filter: blur(2px);
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "Microsoft YaHei", sans-serif;
                color: #1f2937;
            }
            .noexe-mask[hidden] { display: none; }
            .noexe-panel {
                position: absolute;
                top: 0;
                right: 0;
                width: min(980px, calc(100vw - 24px));
                height: 100vh;
                max-height: 100vh;
                background: #fff;
                box-shadow: -14px 0 38px rgba(15, 23, 42, .22);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            .noexe-panel-content, .noexe-log-content {
                display: flex;
                flex: 1;
                flex-direction: column;
                min-height: 0;
                height: 100%;
            }
            .noexe-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 15px 20px 13px;
                border-bottom: 1px solid #e5e7eb;
                background: #fff;
            }
            .noexe-head-meta { min-width: 0; }
            .noexe-title-row {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 8px;
            }
            .noexe-title { font-size: 17px; font-weight: 700; color: #111827; }
            .noexe-version-pill {
                display: inline-flex;
                align-items: center;
                padding: 2px 8px;
                border-radius: 999px;
                background: #f1f5f9;
                border: 1px solid #e2e8f0;
                color: #475569;
                font-size: 11px;
                font-weight: 600;
            }
            .noexe-subtitle { margin-top: 3px; font-size: 12px; color: #64748b; }
            .noexe-icon-btn {
                width: 34px;
                height: 34px;
                flex: 0 0 auto;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                background: #fff;
                color: #374151;
                cursor: pointer;
                font-size: 18px;
                line-height: 1;
                transition: background .14s ease, border-color .14s ease;
            }
            .noexe-icon-btn:hover { background: #f3f4f6; border-color: #9ca3af; }
            .noexe-tabs {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 20px;
                border-bottom: 1px solid #e5e7eb;
                background: #f8fafc;
            }
            .noexe-tabs-left {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
            }
            .noexe-tab, .noexe-segment, .noexe-btn, .noexe-danger-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                background: #fff;
                color: #374151;
                padding: 8px 12px;
                font: 600 13px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
                cursor: pointer;
                transition: background .14s ease, border-color .14s ease, color .14s ease;
            }
            .noexe-tab:hover, .noexe-segment:hover, .noexe-btn.secondary:hover {
                background: #f8fafc;
                border-color: #94a3b8;
            }
            .noexe-tab.is-active, .noexe-segment.is-active {
                background: #fff3eb;
                border-color: #ff6a00;
                color: #c2410c;
            }
            .noexe-count-pill {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 20px;
                height: 18px;
                padding: 0 6px;
                border-radius: 999px;
                background: #f1f5f9;
                color: #475569;
                font-size: 11px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
            }
            .noexe-tab.is-active .noexe-count-pill, .noexe-segment.is-active .noexe-count-pill {
                background: #ffedd5;
                color: #c2410c;
            }
            .noexe-btn {
                background: #111827;
                border-color: #111827;
                color: #fff;
            }
            .noexe-btn:hover:not(:disabled) {
                background: #1f2937;
                border-color: #1f2937;
            }
            .noexe-btn.accent {
                background: #ea580c;
                border-color: #ea580c;
                color: #fff;
            }
            .noexe-btn.accent:hover:not(:disabled) {
                background: #c2410c;
                border-color: #c2410c;
            }
            .noexe-btn.secondary {
                background: #fff;
                border-color: #d1d5db;
                color: #374151;
            }
            .noexe-danger-btn {
                border-color: #fecaca;
                background: #fff;
                color: #b91c1c;
            }
            .noexe-danger-btn:hover:not(:disabled) {
                background: #fef2f2;
                border-color: #f87171;
            }
            .noexe-btn:disabled, .noexe-danger-btn:disabled, .noexe-mini:disabled {
                opacity: .45;
                cursor: not-allowed;
            }
            .noexe-confirm-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                padding: 10px 20px;
                border-bottom: 1px solid #fed7aa;
                background: #fff7ed;
                color: #9a3412;
                font-size: 13px;
            }
            .noexe-confirm-bar.is-danger {
                border-bottom-color: #fecaca;
                background: #fef2f2;
                color: #991b1b;
            }
            .noexe-confirm-msg { font-weight: 600; line-height: 1.45; }
            .noexe-confirm-actions { display: flex; gap: 8px; flex: 0 0 auto; }
            .noexe-body {
                flex: 1;
                min-height: 0;
                overflow: auto;
                padding: 16px 20px 22px;
                background: #f8fafc;
            }
            .noexe-footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                padding: 11px 20px;
                border-top: 1px solid #e5e7eb;
                background: #fff;
            }
            .noexe-footer-actions {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
            }
            .noexe-status {
                font-size: 12px;
                font-weight: 600;
                color: #15803d;
            }
            .noexe-status.is-muted { color: #64748b; font-weight: 500; }
            .noexe-status.is-warn { color: #c2410c; }
            .noexe-status.is-error { color: #dc2626; }
            .noexe-dirty-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                margin-bottom: 12px;
                padding: 10px 14px;
                border: 1px solid #fdba74;
                border-radius: 10px;
                background: #fff7ed;
                color: #9a3412;
                font-size: 12.5px;
                font-weight: 600;
            }
            .noexe-dirty-banner[hidden] { display: none; }
            .noexe-dirty-banner-actions { display: flex; gap: 8px; flex-wrap: wrap; }
            .noexe-toolbar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
                margin-bottom: 12px;
            }
            .noexe-toolbar-card {
                display: flex;
                flex-direction: column;
                gap: 10px;
                margin-bottom: 12px;
                padding: 12px 14px;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                background: #fff;
            }
            .noexe-toolbar-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .noexe-group-bar, .noexe-toolbar-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
            }
            .noexe-field {
                display: flex;
                flex-direction: column;
                gap: 4px;
                min-width: 0;
            }
            .noexe-field-label {
                font-size: 12px;
                font-weight: 600;
                color: #475569;
            }
            .noexe-search-wrap {
                position: relative;
                display: flex;
                align-items: center;
                flex: 1;
                min-width: 220px;
            }
            .noexe-search-wrap .noexe-input {
                padding-right: 34px;
            }
            .noexe-search-clear {
                position: absolute;
                right: 6px;
                width: 24px;
                height: 24px;
                border: none;
                border-radius: 6px;
                background: transparent;
                color: #64748b;
                cursor: pointer;
                font-size: 15px;
                line-height: 1;
            }
            .noexe-search-clear:hover { background: #f1f5f9; color: #111827; }
            .noexe-search-clear[hidden] { display: none; }
            .noexe-search-meta {
                font-size: 12px;
                color: #64748b;
                white-space: nowrap;
            }
            .noexe-generator {
                margin-bottom: 12px;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                background: #fff;
                overflow: hidden;
            }
            .noexe-generator-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 14px;
                background: #f8fafc;
                cursor: pointer;
                user-select: none;
            }
            .noexe-generator-head:hover { background: #f1f5f9; }
            .noexe-generator-title {
                display: flex;
                align-items: center;
                gap: 8px;
                color: #1e293b;
                font-size: 13px;
                font-weight: 700;
            }
            .noexe-generator-body {
                padding: 12px 14px 14px;
                border-top: 1px solid #e2e8f0;
            }
            .noexe-generator-body[hidden] { display: none; }
            .noexe-generator-row {
                display: grid;
                grid-template-columns: repeat(3, minmax(110px, 1fr));
                gap: 10px;
                align-items: end;
            }
            .noexe-generator-row label { min-width: 0; }
            .noexe-generator-spec-list { grid-column: 1 / -1; }
            .noexe-generator-spec-list .noexe-textarea { min-height: 82px; }
            .noexe-generator-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 10px;
            }
            .noexe-generator-preview {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                min-height: 36px;
                margin-top: 10px;
                padding: 8px 10px;
                border: 1px dashed #cbd5e1;
                border-radius: 8px;
                background: #f8fafc;
                color: #64748b;
                font-size: 12px;
            }
            .noexe-generator-preview.is-error {
                border-color: #fecaca;
                background: #fff7f7;
                color: #b91c1c;
            }
            .noexe-price-chip {
                padding: 4px 8px;
                border: 1px solid #e2e8f0;
                border-radius: 999px;
                background: #fff;
                color: #111827;
                font-size: 12px;
                font-variant-numeric: tabular-nums;
            }
            .noexe-price-chip em {
                font-style: normal;
                color: #64748b;
                margin-left: 3px;
            }
            .noexe-note { color: #64748b; font-size: 12px; line-height: 1.5; }
            .noexe-table-wrap {
                background: #fff;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                overflow: hidden;
            }
            .noexe-table {
                width: 100%;
                border-collapse: collapse;
                background: #fff;
            }
            .noexe-table th, .noexe-table td {
                border-bottom: 1px solid #eef2f6;
                padding: 10px 11px;
                text-align: left;
                font-size: 13px;
                vertical-align: middle;
            }
            .noexe-table tbody tr:last-child td { border-bottom: none; }
            .noexe-table tbody tr.is-current-mall { background: #fffbf5; }
            .noexe-table th {
                color: #475569;
                background: #f8fafc;
                font-size: 12px;
                font-weight: 700;
            }
            .noexe-mall-tag {
                display: inline-block;
                margin-top: 4px;
                padding: 1px 6px;
                border-radius: 999px;
                background: #ffedd5;
                color: #c2410c;
                font-size: 11px;
                font-weight: 700;
            }
            .noexe-input, .noexe-select, .noexe-textarea {
                width: 100%;
                min-height: 34px;
                border: 1px solid #cbd5e1;
                border-radius: 7px;
                background: #fff;
                color: #111827;
                padding: 7px 10px;
                font: 13px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
                transition: border-color .14s ease, box-shadow .14s ease;
            }
            .noexe-input:focus, .noexe-select:focus, .noexe-textarea:focus {
                outline: none;
                border-color: #ff6a00;
                box-shadow: 0 0 0 3px rgba(255, 106, 0, .14);
            }
            .noexe-input.is-error { border-color: #dc2626; background: #fff7f7; }
            .noexe-switch { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; }
            .noexe-switch input { display: none; }
            .noexe-track {
                width: 38px;
                height: 22px;
                border-radius: 999px;
                background: #cbd5e1;
                position: relative;
                transition: background .16s ease;
            }
            .noexe-track::after {
                content: "";
                position: absolute;
                top: 3px;
                left: 3px;
                width: 16px;
                height: 16px;
                border-radius: 50%;
                background: #fff;
                transition: transform .16s ease;
                box-shadow: 0 1px 3px rgba(0, 0, 0, .18);
            }
            .noexe-switch input:checked + .noexe-track { background: #16a34a; }
            .noexe-switch input:checked + .noexe-track::after { transform: translateX(16px); }
            .noexe-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
                gap: 12px;
            }
            .noexe-card {
                background: #fff;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                padding: 13px;
                transition: border-color .15s ease, box-shadow .15s ease;
            }
            .noexe-card:hover { border-color: #cbd5e1; }
            .noexe-card.is-dirty {
                border-color: #fb923c;
                box-shadow: 0 0 0 2px rgba(251, 146, 60, .14);
            }
            .noexe-card-head {
                display: flex;
                flex-direction: column;
                gap: 8px;
                margin-bottom: 10px;
            }
            .noexe-card-name-row {
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .noexe-card-name-row .noexe-input {
                font-weight: 600;
            }
            .noexe-card-summary {
                flex: 0 0 auto;
                padding: 3px 8px;
                border-radius: 999px;
                background: #f1f5f9;
                color: #475569;
                font-size: 11.5px;
                font-weight: 600;
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
            }
            .noexe-card-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
            }
            .noexe-price-list {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(176px, 1fr));
                gap: 8px;
            }
            .noexe-price-item {
                display: grid;
                grid-template-columns: 20px minmax(72px, 1fr) auto 26px;
                align-items: center;
                gap: 5px;
                padding: 3px 5px;
                border: 1px solid #eef2f6;
                border-radius: 8px;
                background: #f8fafc;
            }
            .noexe-price-item .noexe-input {
                min-height: 30px;
                padding: 4px 7px;
                min-width: 68px;
                font-variant-numeric: tabular-nums;
            }
            .noexe-price-yuan {
                font-size: 11.5px;
                color: #64748b;
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
            }
            .noexe-price-yuan.is-error { color: #dc2626; }
            .noexe-round {
                color: #64748b;
                font-size: 11.5px;
                font-weight: 700;
                text-align: center;
            }
            .noexe-card-foot {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-top: 10px;
                padding-top: 9px;
                border-top: 1px dashed #e2e8f0;
            }
            .noexe-mini {
                height: 28px;
                min-width: 26px;
                border: 1px solid #d1d5db;
                border-radius: 6px;
                background: #fff;
                color: #374151;
                cursor: pointer;
                transition: background .14s ease, border-color .14s ease;
            }
            .noexe-mini:hover:not(:disabled) { background: #f3f4f6; border-color: #9ca3af; }
            .noexe-mini.text {
                min-width: 52px;
                padding: 0 9px;
                font: 600 12px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
            }
            .noexe-mini.primary {
                background: #fff3eb;
                border-color: #ff6a00;
                color: #c2410c;
            }
            .noexe-mini.primary:hover:not(:disabled) { background: #ffedd5; }
            .noexe-mini.danger {
                border-color: #fecaca;
                color: #b91c1c;
            }
            .noexe-mini.danger:hover:not(:disabled) { background: #fef2f2; border-color: #f87171; }
            .noexe-draft-badge {
                display: inline-flex;
                align-items: center;
                min-height: 22px;
                padding: 0 8px;
                border-radius: 999px;
                background: #ffedd5;
                color: #c2410c;
                font-size: 11.5px;
                font-weight: 700;
            }
            .noexe-empty {
                padding: 28px;
                text-align: center;
                color: #64748b;
                border: 1px dashed #cbd5e1;
                border-radius: 10px;
                background: #fff;
            }
            .noexe-textarea {
                min-height: 170px;
                resize: vertical;
                font-family: Consolas, "SFMono-Regular", monospace;
            }
            .noexe-section-card {
                margin-bottom: 12px;
                padding: 14px 16px;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                background: #fff;
            }
            .noexe-section-card.is-danger {
                border-color: #fecaca;
                background: #fffafa;
            }
            .noexe-section-title {
                margin: 0 0 8px;
                color: #1e293b;
                font-size: 13.5px;
                font-weight: 700;
            }

            @media (max-width: 420px) {
                .noexe-dock { min-width: 0; }
                .noexe-fab, .noexe-log-fab, .noexe-dock-toggle { padding: 5px 7px; font-size: 11px; }
            }
            .noexe-log-mask {
                position: fixed;
                inset: 0;
                z-index: 2147483647;
                background: rgba(15,23,42,.24);
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "Microsoft YaHei", sans-serif;
                color: #1f2937;
            }
            .noexe-log-mask[hidden] { display: none; }
            .noexe-stat-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(110px, 1fr));
                gap: 10px;
                margin-bottom: 12px;
            }
            .noexe-stat {
                background: #fff;
                border: 1px solid #e5e7eb;
                border-radius: 10px;
                padding: 10px 12px;
            }
            .noexe-stat.is-danger {
                border-color: #fecaca;
                background: #fef2f2;
            }
            .noexe-stat.is-success {
                border-color: #bbf7d0;
                background: #f0fdf4;
            }
            .noexe-stat.is-active {
                border-color: #fed7aa;
                background: #fff7ed;
            }
            .noexe-stat-label {
                color: #6b7280;
                font-size: 12px;
            }
            .noexe-stat-value {
                margin-top: 4px;
                color: #111827;
                font-size: 22px;
                font-weight: 800;
                font-variant-numeric: tabular-nums;
            }
            .noexe-stat.is-danger .noexe-stat-value { color: #b91c1c; }
            .noexe-stat.is-success .noexe-stat-value { color: #15803d; }
            .noexe-stat.is-active .noexe-stat-value { color: #c2410c; }
            .noexe-stat-sub {
                margin-top: 3px;
                color: #6b7280;
                font-size: 11px;
            }
            .noexe-overview-grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 8px;
                margin-bottom: 12px;
            }
            .noexe-overview-card {
                appearance: none;
                width: 100%;
                text-align: left;
                background: #fff;
                border: 1px solid #e5e7eb;
                border-radius: 10px;
                padding: 9px 10px;
                cursor: pointer;
                transition: border-color .15s, background-color .15s, box-shadow .15s;
            }
            .noexe-overview-card:hover {
                border-color: #fdba74;
                background: #fffaf5;
            }
            .noexe-overview-card.is-selected {
                border-color: #ff6a00;
                box-shadow: 0 0 0 2px rgba(255,106,0,.14);
                background: #fff7ed;
            }
            .noexe-overview-card.has-problem {
                border-color: #fca5a5;
            }
            .noexe-overview-card.has-notice {
                border-color: #fde047;
            }
            .noexe-overview-card.is-idle {
                opacity: .72;
            }
            .noexe-overview-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
            }
            .noexe-overview-name {
                font-size: 12.5px;
                font-weight: 700;
                color: #111827;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .noexe-overview-badge {
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                padding: 2px 7px;
                border-radius: 999px;
                font-size: 11px;
                font-weight: 700;
                background: #f3f4f6;
                color: #4b5563;
            }
            .noexe-overview-badge.running { background: #ffedd5; color: #c2410c; }
            .noexe-overview-badge.problem { background: #fee2e2; color: #b91c1c; }
            .noexe-overview-badge.notice { background: #fef9c3; color: #a16207; }
            .noexe-overview-badge.ok { background: #dcfce7; color: #15803d; }
            .noexe-overview-latest {
                margin-top: 5px;
                color: #4b5563;
                font-size: 11.5px;
                line-height: 1.4;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
                overflow: hidden;
                min-height: 16px;
            }
            .noexe-overview-foot {
                margin-top: 5px;
                display: flex;
                justify-content: space-between;
                gap: 6px;
                color: #9ca3af;
                font-size: 11px;
            }
            .noexe-log-controls {
                background: #fff;
                border: 1px solid #e5e7eb;
                border-radius: 10px;
                padding: 10px 12px;
                margin-bottom: 12px;
                display: grid;
                gap: 8px;
            }
            .noexe-log-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
            }
            .noexe-log-pills {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
            }
            .noexe-log-pill {
                border: 1px solid #d1d5db;
                border-radius: 999px;
                background: #fff;
                color: #374151;
                padding: 5px 10px;
                font: 600 12px/1.1 -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
                cursor: pointer;
            }
            .noexe-log-pill.is-active {
                background: #111827;
                border-color: #111827;
                color: #fff;
            }
            .noexe-log-pill.is-danger.is-active {
                background: #b91c1c;
                border-color: #b91c1c;
                color: #fff;
            }
            .noexe-log-pill.is-notice.is-active {
                background: #ca8a04;
                border-color: #ca8a04;
                color: #fff;
            }
            .noexe-log-list {
                display: grid;
                gap: 8px;
            }
            .noexe-log-item {
                background: #fff;
                border: 1px solid #e5e7eb;
                border-left: 4px solid #64748b;
                border-radius: 10px;
                padding: 10px 12px;
            }
            .noexe-log-item.success { border-left-color: #16a34a; }
            .noexe-log-item.fail { border-left-color: #ea580c; background: #fffaf5; }
            .noexe-log-item.error { border-left-color: #dc2626; background: #fef2f2; }
            .noexe-log-item.detail { border-left-color: #2563eb; }
            .noexe-log-item.detail-ok { border-left-color: #16a34a; }
            .noexe-log-item.detail-warn { border-left-color: #eab308; background: #fefce8; }
            .noexe-log-item.detail-error { border-left-color: #b91c1c; background: #fef2f2; }
            .noexe-log-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .noexe-log-badges {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                min-width: 0;
            }
            .noexe-tag {
                display: inline-flex;
                align-items: center;
                padding: 2px 7px;
                border-radius: 999px;
                font-size: 11px;
                font-weight: 700;
                line-height: 1.3;
            }
            .noexe-tag.ok { background: #dcfce7; color: #166534; }
            .noexe-tag.info { background: #dbeafe; color: #1d4ed8; }
            .noexe-tag.notice { background: #fef9c3; color: #a16207; }
            .noexe-tag.warn { background: #ffedd5; color: #c2410c; }
            .noexe-tag.error { background: #fee2e2; color: #b91c1c; }
            .noexe-tag.script { background: #f3f4f6; color: #374151; }
            .noexe-tag.repeat { background: #ede9fe; color: #6d28d9; }
            .noexe-log-action-title {
                color: #111827;
                font-size: 13px;
                font-weight: 700;
            }
            .noexe-log-time {
                flex-shrink: 0;
                color: #6b7280;
                font-size: 11.5px;
                font-variant-numeric: tabular-nums;
            }
            .noexe-log-summary {
                margin-top: 6px;
                color: #1f2937;
                font-size: 13px;
                line-height: 1.5;
                word-break: break-word;
                white-space: pre-wrap;
            }
            .noexe-log-details {
                margin-top: 7px;
                border-top: 1px dashed #e5e7eb;
                padding-top: 6px;
            }
            .noexe-log-details summary {
                cursor: pointer;
                color: #6b7280;
                font-size: 11.5px;
                user-select: none;
            }
            .noexe-log-meta {
                margin-top: 5px;
                color: #6b7280;
                font-size: 11.5px;
                line-height: 1.45;
                word-break: break-all;
            }
            .noexe-log-search {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                gap: 8px;
                width: 100%;
            }
            .noexe-log-message {
                margin-top: 5px;
                padding: 7px 8px;
                border-radius: 6px;
                background: #f8fafc;
                border: 1px solid #e5e7eb;
                color: #374151;
                font-size: 11.5px;
                line-height: 1.45;
                word-break: break-word;
                white-space: pre-wrap;
                font-family: Consolas, "SFMono-Regular", "Microsoft YaHei", monospace;
            }
            @media (max-width: 780px) {
                .noexe-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                .noexe-overview-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            }

            @media (max-width: 640px) {
                .noexe-panel { width: 100vw; }
                .noexe-head, .noexe-tabs, .noexe-footer, .noexe-confirm-bar { padding-left: 12px; padding-right: 12px; }
                .noexe-body { padding: 12px; }
                .noexe-grid { grid-template-columns: 1fr; }
                .noexe-generator-row { grid-template-columns: 1fr; }
                .noexe-price-list { grid-template-columns: 1fr; }
                .noexe-table { min-width: 680px; }
                .noexe-table-wrap { overflow-x: auto; }
            }
        </style>
        <div class="noexe-dock" data-collapsed="false">
            <div class="noexe-dock-header" title="按住空白处拖动工具箱">
                <span class="noexe-dock-brand">
                    <span class="noexe-dock-grip" aria-hidden="true">⋮⋮</span>
                    <span class="noexe-dock-title">工具箱</span>
                    <span class="noexe-dock-count" hidden>0</span>
                </span>
                <button class="noexe-fab" type="button">修改配置</button>
                <button class="noexe-log-fab" type="button" title="查看运行日志"><span class="noexe-log-fab-label">运行日志</span><span class="noexe-log-badge" hidden></span></button>
                <button class="noexe-dock-toggle" type="button" aria-expanded="true" title="收起/展开脚本按钮">收起 ▴</button>
            </div>
            <div class="noexe-dock-body">
                <div class="noexe-dock-empty" hidden>暂无已加载的脚本按钮</div>
            </div>
        </div>
        <div class="noexe-mask" hidden>
            <aside class="noexe-panel">
                <div class="noexe-panel-content"></div>
            </aside>
        </div>
        <div class="noexe-log-mask" hidden>
            <aside class="noexe-panel">
                <div class="noexe-log-content"></div>
            </aside>
        </div>
    `;

    root.querySelector(".noexe-fab").addEventListener("click", noExeOpenUi);
    root.querySelector(".noexe-log-fab").addEventListener("click", noExeOpenLogPanel);
    root.querySelector(".noexe-dock-toggle").addEventListener("click", noExeToggleDockCollapsed);
    noExeBindDockDrag(root.querySelector(".noexe-dock"), root.querySelector(".noexe-dock-header"));
    noExeBindSafeMaskClose(root.querySelector(".noexe-mask"), noExeRequestCloseUi);
    noExeBindSafeMaskClose(root.querySelector(".noexe-log-mask"), noExeCloseLogPanel);
    root.addEventListener("click", noExeHandleClick);
    root.addEventListener("click", noExeHandleLogClick);
    root.addEventListener("change", noExeHandleChange);
    root.addEventListener("input", noExeHandleInput);
    root.addEventListener("input", noExeHandleLogInput);
    if (!noExeDockListenersBound) {
        noExeDockListenersBound = true;
        window.addEventListener(NOEXE_UI_OPEN_EVENT, noExeOpenUi);
        window.addEventListener(NOEXE_LOG_OPEN_EVENT, noExeOpenLogPanel);
        window.addEventListener(NOEXE_LOG_EVENT, noExeReceiveLogEvent);
        window.addEventListener("resize", noExeScheduleDockSync);
    }
    noExeInitDockManager();
}

function loadNoExeDockState() {
    if (noExeDockState) return noExeDockState;
    const state = {
        left: NOEXE_DOCK_DEFAULT_STATE.left,
        top: NOEXE_DOCK_DEFAULT_STATE.top,
        collapsed: NOEXE_DOCK_DEFAULT_STATE.collapsed
    };
    try {
        const raw = localStorage.getItem(NOEXE_DOCK_STATE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
                if (Number.isFinite(Number(parsed.left))) state.left = Number(parsed.left);
                if (Number.isFinite(Number(parsed.top))) state.top = Number(parsed.top);
                if (typeof parsed.collapsed === "boolean") state.collapsed = parsed.collapsed;
            }
        }
    } catch (e) {}
    noExeDockState = state;
    return noExeDockState;
}

function saveNoExeDockState(state) {
    try {
        localStorage.setItem(NOEXE_DOCK_STATE_KEY, JSON.stringify({
            left: Math.round(Number(state.left) || NOEXE_DOCK_DEFAULT_STATE.left),
            top: Math.round(Number(state.top) || NOEXE_DOCK_DEFAULT_STATE.top),
            collapsed: !!state.collapsed
        }));
    } catch (e) {}
}

function noExeToggleDockCollapsed() {
    const state = loadNoExeDockState();
    state.collapsed = !state.collapsed;
    saveNoExeDockState(state);
    noExeSyncDock();
}

function noExeBindDockDrag(dock, header) {
    if (!dock || !header) return;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;

    header.addEventListener("pointerdown", function(event) {
        if (event.button !== 0) return;
        if (event.target && typeof event.target.closest === "function" && event.target.closest("button")) return;
        const rect = dock.getBoundingClientRect();
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        originLeft = rect.left;
        originTop = rect.top;
        noExeDockDragging = true;
        dock.classList.add("is-dragging");
        try { header.setPointerCapture(pointerId); } catch (e) {}
        event.preventDefault();
    });

    header.addEventListener("pointermove", function(event) {
        if (!noExeDockDragging || event.pointerId !== pointerId) return;
        const state = loadNoExeDockState();
        state.left = originLeft + (event.clientX - startX);
        state.top = originTop + (event.clientY - startY);
        noExeSyncDock({ fromDrag: true });
    });

    function endDrag(event) {
        if (!noExeDockDragging || (pointerId !== null && event.pointerId !== pointerId)) return;
        noExeDockDragging = false;
        dock.classList.remove("is-dragging");
        try { header.releasePointerCapture(pointerId); } catch (e) {}
        pointerId = null;
        const rect = dock.getBoundingClientRect();
        const state = loadNoExeDockState();
        state.left = Math.round(rect.left);
        state.top = Math.round(rect.top);
        saveNoExeDockState(state);
        noExeSyncDock({ fromDrag: true });
    }

    header.addEventListener("pointerup", endDrag);
    header.addEventListener("pointercancel", endDrag);
}

function noExeCollectDockedItems() {
    const items = [];
    const seen = new Set();

    function addItem(item) {
        if (!item || !item.button || seen.has(item.button)) return;
        seen.add(item.button);
        items.push(item);
    }

    const knownLightMap = {
        "auto-compliance-noexe-button": { order: 5.0, panelId: "auto-compliance-noexe-setup" },
        "auto-compliance-semi-noexe-button": { order: 5.5, panelId: "auto-compliance-semi-noexe-setup" },
        "auto-real-photo-noexe-button": { order: 6.0, panelId: "auto-real-photo-noexe-setup" }
    };

    const bodyChildren = document.body ? Array.from(document.body.children) : [];
    for (let i = 0; i < bodyChildren.length; i++) {
        const el = bodyChildren[i];
        if (!el || el.tagName !== "BUTTON") continue;
        if (el.id && knownLightMap[el.id]) {
            const meta = knownLightMap[el.id];
            addItem({
                kind: "light",
                order: meta.order,
                button: el,
                panel: document.getElementById(meta.panelId)
            });
            continue;
        }
        const text = String(el.textContent || "").trim();
        const match = text.match(/^([1-9])、/);
        if (!match) continue;
        const isLifecycleBtn =
            el.dataset.noexeDockManaged === "1" ||
            /^[1-4]、(提交核价|开通JIT|加库存|确认商品信息)/.test(text) ||
            /pink/i.test(String(el.getAttribute("style") || ""));
        if (!isLifecycleBtn) continue;
        addItem({
            kind: "light",
            order: Number(match[1]) + (i * 0.0001),
            button: el,
            panel: null
        });
    }

    const knownShadowHosts = [
        { id: "goldabcd-reject-price-host", order: 7.0, managePanel: "full" },
        { id: "goldabcd-category-area-host", order: 8.0, managePanel: "full" },
        { id: "goldabcd-qualification-host", order: 9.0, managePanel: "drag-only" }
    ];
    for (let i = 0; i < knownShadowHosts.length; i++) {
        const spec = knownShadowHosts[i];
        const host = document.getElementById(spec.id);
        if (!host || !host.shadowRoot) continue;
        const btn = host.shadowRoot.querySelector("button.open");
        if (!btn) continue;
        const panel = host.shadowRoot.querySelector("section.panel");
        addItem({
            kind: "shadow",
            order: spec.order,
            host: host,
            shadowRoot: host.shadowRoot,
            button: btn,
            panel: panel,
            managePanel: spec.managePanel
        });
    }

    items.sort(function(a, b) {
        return a.order - b.order;
    });
    return items;
}

function noExeComputeSubPanelPos(dockLeft, dockWidth, anchorTop, panelWidth, panelHeight, vw, vh) {
    const margin = 8;
    const gap = 10;
    const safeW = Math.min(Math.max(260, panelWidth || 430), Math.max(240, vw - margin * 2));
    const safeH = Math.min(Math.max(120, panelHeight || 360), Math.max(120, vh - margin * 2));
    let left;
    let top = anchorTop;

    if (dockLeft + dockWidth + gap + safeW <= vw - margin) {
        left = dockLeft + dockWidth + gap;
    } else if (dockLeft - gap - safeW >= margin) {
        left = dockLeft - gap - safeW;
    } else {
        left = Math.max(margin, Math.min(dockLeft, vw - safeW - margin));
        if (anchorTop + NOEXE_DOCK_BTN_HEIGHT + 6 + safeH <= vh - margin) {
            top = anchorTop + NOEXE_DOCK_BTN_HEIGHT + 6;
        }
    }

    left = Math.round(Math.max(margin, Math.min(left, vw - safeW - margin)));
    top = Math.round(Math.max(margin, Math.min(top, vh - safeH - margin)));
    return { left: left, top: top };
}

function noExeWatchShadowPanel(panel) {
    if (!panel || panel.dataset.noexePanelWatched === "1" || typeof MutationObserver !== "function") return;
    panel.dataset.noexePanelWatched = "1";
    const observer = new MutationObserver(function() {
        noExeScheduleDockSync();
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
}

function noExeApplyLightButtonStyle(button, collapsed, left, top, maxWidth) {
    const key = collapsed ? "hidden" : [left, top, maxWidth].join(",");
    if (button.dataset.noexeDockKey === key && button.dataset.noexeDockManaged === "1") return;
    button.dataset.noexeDockManaged = "1";
    button.dataset.noexeDockKey = key;
    if (collapsed) {
        button.style.setProperty("display", "none", "important");
        return;
    }
    const lineHeight = Math.max(18, NOEXE_DOCK_BTN_HEIGHT - 2);
    button.style.setProperty("display", "inline-block", "important");
    button.style.setProperty("position", "fixed", "important");
    button.style.setProperty("left", left + "px", "important");
    button.style.setProperty("top", top + "px", "important");
    button.style.setProperty("right", "auto", "important");
    button.style.setProperty("width", "auto", "important");
    button.style.setProperty("min-width", "0", "important");
    button.style.setProperty("max-width", maxWidth + "px", "important");
    button.style.setProperty("height", NOEXE_DOCK_BTN_HEIGHT + "px", "important");
    button.style.setProperty("margin", "0", "important");
    button.style.setProperty("padding", "0 10px", "important");
    button.style.setProperty("box-sizing", "border-box", "important");
    button.style.setProperty("background-color", "pink", "important");
    button.style.setProperty("color", "#111827", "important");
    button.style.setProperty("border", "1px solid #f4a4be", "important");
    button.style.setProperty("border-radius", "7px", "important");
    button.style.setProperty("font", '500 13px/' + lineHeight + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, "Microsoft YaHei", sans-serif', "important");
    button.style.setProperty("text-align", "left", "important");
    button.style.setProperty("white-space", "nowrap", "important");
    button.style.setProperty("overflow", "hidden", "important");
    button.style.setProperty("text-overflow", "ellipsis", "important");
    button.style.setProperty("cursor", "pointer", "important");
    button.style.setProperty("z-index", "2147483642", "important");
    button.style.setProperty("box-shadow", "0 2px 6px rgba(15, 23, 42, 0.10)", "important");
}

function noExeApplyLightPanelStyle(panel, pos) {
    if (!panel) return;
    const key = pos.left + "," + pos.top;
    if (panel.dataset.noexePanelPosKey === key) return;
    panel.dataset.noexePanelPosKey = key;
    panel.style.setProperty("position", "fixed", "important");
    panel.style.setProperty("left", pos.left + "px", "important");
    panel.style.setProperty("top", pos.top + "px", "important");
    panel.style.setProperty("z-index", "2147483645", "important");
    panel.style.setProperty("max-width", "calc(100vw - 16px)", "important");
    panel.style.setProperty("max-height", "calc(100vh - 16px)", "important");
    panel.style.setProperty("overflow", "auto", "important");
}

function noExeApplyShadowButtonStyle(item, collapsed, left, top, maxWidth) {
    let styleEl = item.shadowRoot.querySelector('style[data-noexe-dock="1"]');
    if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.setAttribute("data-noexe-dock", "1");
        item.shadowRoot.appendChild(styleEl);
    }

    const lineHeight = Math.max(18, NOEXE_DOCK_BTN_HEIGHT - 2);
    const openCss = collapsed
        ? ".open{display:none!important;}"
        : [
            ".open{",
            "display:inline-block!important;",
            "position:fixed!important;",
            "left:" + left + "px!important;",
            "top:" + top + "px!important;",
            "right:auto!important;",
            "width:auto!important;",
            "min-width:0!important;",
            "max-width:" + maxWidth + "px!important;",
            "height:" + NOEXE_DOCK_BTN_HEIGHT + "px!important;",
            "margin:0!important;",
            "padding:0 10px!important;",
            "box-sizing:border-box!important;",
            "background:pink!important;",
            "color:#111827!important;",
            "border:1px solid #f4a4be!important;",
            "border-radius:7px!important;",
            'font:500 13px/' + lineHeight + 'px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,"Microsoft YaHei",sans-serif!important;',
            "text-align:left!important;",
            "white-space:nowrap!important;",
            "overflow:hidden!important;",
            "text-overflow:ellipsis!important;",
            "cursor:pointer!important;",
            "z-index:2147483642!important;",
            "box-shadow:0 2px 6px rgba(15,23,42,.10)!important;",
            "}"
        ].join("");

    if (styleEl.textContent !== openCss) {
        styleEl.textContent = openCss;
    }
}

function noExeApplyShadowPanelStyle(item, panelPos, fromDrag) {
    let styleEl = item.shadowRoot.querySelector('style[data-noexe-dock-panel="1"]');
    if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.setAttribute("data-noexe-dock-panel", "1");
        item.shadowRoot.appendChild(styleEl);
    }

    let panelCss = ".panel{z-index:2147483645!important;}";
    if (item.managePanel === "full" && panelPos) {
        panelCss = [
            ".panel{",
            "position:fixed!important;",
            "left:" + panelPos.left + "px!important;",
            "top:" + panelPos.top + "px!important;",
            "max-width:calc(100vw - 16px)!important;",
            "max-height:calc(100vh - 16px)!important;",
            "z-index:2147483645!important;",
            "}"
        ].join("");
    }

    if (styleEl.textContent !== panelCss) {
        styleEl.textContent = panelCss;
    }

    if (item.panel) {
        if (item.managePanel === "full") {
            noExeWatchShadowPanel(item.panel);
        } else if (item.managePanel === "drag-only" && fromDrag && !item.panel.hidden && panelPos) {
            item.panel.style.left = panelPos.left + "px";
            item.panel.style.top = panelPos.top + "px";
        }
    }
}

function noExeSyncDock(options) {
    if (!noExeUiContext || !noExeUiContext.root) return;
    const dock = noExeUiContext.root.querySelector(".noexe-dock");
    const header = noExeUiContext.root.querySelector(".noexe-dock-header");
    const body = noExeUiContext.root.querySelector(".noexe-dock-body");
    const toggleBtn = noExeUiContext.root.querySelector(".noexe-dock-toggle");
    const countEl = noExeUiContext.root.querySelector(".noexe-dock-count");
    const emptyEl = noExeUiContext.root.querySelector(".noexe-dock-empty");
    if (!dock || !header || !body || !toggleBtn || !countEl || !emptyEl) return;

    const fromDrag = !!(options && options.fromDrag);
    const state = loadNoExeDockState();
    const collapsed = !!state.collapsed;
    const items = noExeCollectDockedItems();

    dock.dataset.collapsed = collapsed ? "true" : "false";
    toggleBtn.textContent = collapsed ? "展开 ▾" : "收起 ▴";
    toggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    countEl.textContent = String(items.length);
    countEl.hidden = items.length === 0;

    let bodyHeight = 0;
    if (!collapsed) {
        if (items.length > 0) {
            emptyEl.hidden = true;
            bodyHeight = NOEXE_DOCK_BODY_PAD * 2 + items.length * NOEXE_DOCK_BTN_HEIGHT + Math.max(0, items.length - 1) * NOEXE_DOCK_BTN_GAP;
            body.style.height = bodyHeight + "px";
        } else {
            emptyEl.hidden = false;
            body.style.height = "";
        }
    } else {
        body.style.height = "";
    }

    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 720;
    const dockRect = dock.getBoundingClientRect();
    const headerHeight = Math.ceil(header.getBoundingClientRect().height) || 40;
    const dockWidth = Math.min(Math.ceil(dockRect.width) || 356, Math.max(220, vw - 16));
    const totalHeight = collapsed
        ? (headerHeight + 2)
        : (headerHeight + (items.length ? bodyHeight : (Math.ceil(body.getBoundingClientRect().height) || 36)) + 2);

    const maxLeft = Math.max(8, vw - dockWidth - 8);
    const maxTop = Math.max(8, vh - totalHeight - 8);
    const clampedLeft = Math.round(Math.max(8, Math.min(state.left, maxLeft)));
    const clampedTop = Math.round(Math.max(8, Math.min(state.top, maxTop)));
    dock.style.left = clampedLeft + "px";
    dock.style.top = clampedTop + "px";

    const bodyRect = !collapsed ? body.getBoundingClientRect() : null;
    const btnLeft = bodyRect ? Math.round(bodyRect.left + NOEXE_DOCK_BODY_PAD) : clampedLeft + NOEXE_DOCK_BODY_PAD;
    const btnMaxWidth = Math.max(120, Math.min(340, Math.max(160, vw - btnLeft - 8)));
    let cursorTop = bodyRect
        ? Math.round(bodyRect.top + NOEXE_DOCK_BODY_PAD)
        : (clampedTop + headerHeight + NOEXE_DOCK_BODY_PAD);

    const itemTops = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const itemTop = cursorTop;
        itemTops.push(itemTop);
        if (item.kind === "light") {
            noExeApplyLightButtonStyle(item.button, collapsed, btnLeft, itemTop, btnMaxWidth);
        } else {
            noExeApplyShadowButtonStyle(item, collapsed, btnLeft, itemTop, btnMaxWidth);
        }
        cursorTop += NOEXE_DOCK_BTN_HEIGHT + NOEXE_DOCK_BTN_GAP;
    }

    let maxActualBtnWidth = 0;
    if (!collapsed) {
        for (let i = 0; i < items.length; i++) {
            const rect = items[i].button.getBoundingClientRect();
            if (rect && rect.width > maxActualBtnWidth) {
                maxActualBtnWidth = Math.ceil(rect.width);
            }
        }
    }
    const panelAnchorWidth = (!collapsed && maxActualBtnWidth > 0)
        ? Math.max(120, maxActualBtnWidth + NOEXE_DOCK_BODY_PAD * 2)
        : dockWidth;

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item.panel) continue;
        const itemTop = itemTops[i];
        const panelW = item.panel.offsetWidth || 430;
        const panelH = item.panel.offsetHeight || 360;
        const anchorTop = collapsed ? clampedTop : itemTop;
        const panelPos = noExeComputeSubPanelPos(clampedLeft, panelAnchorWidth, anchorTop, panelW, panelH, vw, vh);
        if (item.kind === "light") {
            noExeApplyLightPanelStyle(item.panel, panelPos);
        } else {
            noExeApplyShadowPanelStyle(item, panelPos, fromDrag);
        }
    }
}

function noExeScheduleDockSync() {
    if (noExeDockSyncRaf) return;
    const schedule = typeof requestAnimationFrame === "function"
        ? requestAnimationFrame
        : function(cb) { return setTimeout(cb, 16); };
    noExeDockSyncRaf = schedule(function() {
        noExeDockSyncRaf = 0;
        noExeSyncDock();
    });
}

function noExeStartBodyObserver() {
    if (noExeDockObserver || !document.body || typeof MutationObserver !== "function") return;
    noExeDockObserver = new MutationObserver(function() {
        noExeScheduleDockSync();
    });
    noExeDockObserver.observe(document.body, { childList: true });
}

function noExeInitDockManager() {
    if (document.body) {
        noExeStartBodyObserver();
    } else if (typeof document.addEventListener === "function") {
        document.addEventListener("DOMContentLoaded", function() {
            noExeStartBodyObserver();
            noExeScheduleDockSync();
        }, { once: true });
    }
    noExeScheduleDockSync();
    setTimeout(noExeScheduleDockSync, 250);
    setTimeout(noExeScheduleDockSync, 1000);
    setTimeout(noExeScheduleDockSync, 2500);
}

async function openNoExeConfigPanel() {
    ensureNoExeConfigButton();
    window.dispatchEvent(new CustomEvent(NOEXE_UI_OPEN_EVENT));
}

function noExeBindSafeMaskClose(maskEl, onClose) {
    if (!maskEl || typeof onClose !== "function") return;
    let pointerStartedOnMask = false;
    let pointerEndedOutsideMask = false;
    let startX = 0;
    let startY = 0;
    let moved = false;
    const onPointerStart = function(event) {
        if (typeof event.button === "number" && event.button !== 0) {
            pointerStartedOnMask = false;
            return;
        }
        pointerStartedOnMask = event.target === maskEl;
        pointerEndedOutsideMask = false;
        moved = false;
        startX = Number(event.clientX) || 0;
        startY = Number(event.clientY) || 0;
    };
    const onPointerEnd = function(event) {
        if (event.target !== maskEl) pointerEndedOutsideMask = true;
        if (Math.hypot((Number(event.clientX) || 0) - startX, (Number(event.clientY) || 0) - startY) > 6) {
            moved = true;
        }
    };
    maskEl.addEventListener("pointerdown", onPointerStart);
    maskEl.addEventListener("mousedown", onPointerStart);
    maskEl.addEventListener("pointerup", onPointerEnd);
    maskEl.addEventListener("mouseup", onPointerEnd);
    maskEl.addEventListener("click", function(event) {
        const shouldClose = pointerStartedOnMask && !pointerEndedOutsideMask && !moved && event.target === maskEl;
        pointerStartedOnMask = false;
        pointerEndedOutsideMask = false;
        moved = false;
        if (!shouldClose) return;
        const rootNode = typeof maskEl.getRootNode === "function" ? maskEl.getRootNode() : null;
        const rootSelection = rootNode && typeof rootNode.getSelection === "function" ? rootNode.getSelection() : null;
        if (rootSelection && String(rootSelection.toString() || "").trim()) return;
        const selection = typeof window.getSelection === "function" ? window.getSelection() : null;
        if (selection && String(selection.toString() || "").trim()) return;
        onClose();
    });
}

async function noExeOpenUi() {
    ensureNoExeConfigButton();
    if (!noExeUiContext) return;
    noExeUiContext.config = await loadNoExeConfig();
    noExeUiContext.state.pendingConfirm = null;
    noExeUiContext.root.querySelector(".noexe-mask").hidden = false;
    noExeRenderPanel();
}

function noExeCloseUi() {
    if (!noExeUiContext) return;
    noExeUiContext.state.pendingConfirm = null;
    noExeUiContext.root.querySelector(".noexe-mask").hidden = true;
}

function noExeRequestCloseUi() {
    if (!noExeUiContext) return;
    const dirtyCount = getNoExeDirtyDraftList().length;
    if (dirtyCount > 0) {
        noExeShowConfirm({
            message: "还有 " + dirtyCount + " 个规格的修改尚未保存，确定放弃并关闭配置窗口？",
            confirmText: "放弃并关闭",
            danger: true,
            onConfirm: function() {
                noExeUiContext.state.priceDrafts = {};
                noExeCloseUi();
            }
        });
        return;
    }
    noExeCloseUi();
}

function noExeShowConfirm(options) {
    if (!noExeUiContext) return;
    noExeUiContext.state.pendingConfirm = options || null;
    noExeRenderPanel({ preserveScroll: true });
}

function noExeClearConfirm() {
    if (!noExeUiContext || !noExeUiContext.state.pendingConfirm) return;
    noExeUiContext.state.pendingConfirm = null;
    noExeRenderPanel({ preserveScroll: true });
}

function formatNoExeYuan(fenValue) {
    const text = String(fenValue === undefined || fenValue === null ? "" : fenValue).trim();
    if (!text) return "";
    const num = Number(text);
    if (!Number.isFinite(num) || !Number.isInteger(num)) return "格式错误";
    return "¥" + (num / 100).toFixed(2);
}

function formatNoExeSpecSummary(prices) {
    const list = Array.isArray(prices) ? prices : [];
    const nums = list.map(function(item) { return Number(String(item).trim()); }).filter(function(num) {
        return Number.isFinite(num) && Number.isInteger(num);
    });
    if (!nums.length) return list.length + " 轮";
    const first = (nums[0] / 100).toFixed(2);
    const last = (nums[nums.length - 1] / 100).toFixed(2);
    return nums.length === 1
        ? "1 轮 · ¥" + first
        : nums.length + " 轮 · ¥" + first + "→" + last;
}

function getNoExeTotalSpecCount(config) {
    const priceConfig = (config && config.priceReviewConfig) || {};
    return NOEXE_PRICE_GROUPS.reduce(function(sum, info) {
        const group = priceConfig[info.key];
        return sum + (group && typeof group === "object" ? Object.keys(group).length : 0);
    }, 0);
}

function getNoExeDirtyDraftList() {
    if (!noExeUiContext || !noExeUiContext.config || !noExeUiContext.state.priceDrafts) return [];
    const config = noExeUiContext.config;
    const result = [];
    Object.keys(noExeUiContext.state.priceDrafts).forEach(function(groupKey) {
        const groupDrafts = noExeUiContext.state.priceDrafts[groupKey] || {};
        const group = (config.priceReviewConfig && config.priceReviewConfig[groupKey]) || {};
        Object.keys(groupDrafts).forEach(function(specKey) {
            if (!Object.prototype.hasOwnProperty.call(group, specKey)) return;
            const draft = groupDrafts[specKey];
            if (isNoExeSpecDraftDirty(draft, specKey, group[specKey])) {
                result.push({ groupKey, specKey, draft });
            }
        });
    });
    return result;
}

function noExeUpdateDirtyControls() {
    if (!noExeUiContext || !noExeUiContext.root) return;
    const dirtyCount = getNoExeDirtyDraftList().length;
    const banner = noExeUiContext.root.querySelector("[data-dirty-banner]");
    const bannerCount = noExeUiContext.root.querySelector("[data-dirty-count]");
    if (banner) banner.hidden = dirtyCount === 0;
    if (bannerCount) bannerCount.textContent = String(dirtyCount);
    const footerSaveBtn = noExeUiContext.root.querySelector('[data-action="save-all-drafts-footer"]');
    if (footerSaveBtn) {
        footerSaveBtn.hidden = dirtyCount === 0;
        footerSaveBtn.textContent = "保存全部修改 (" + dirtyCount + ")";
    }
}

function noExeRenderPanel(options) {
    const context = noExeUiContext;
    if (!context || !context.root) return;
    const opts = options || {};
    const prevBody = context.root.querySelector(".noexe-body");
    const prevScrollTop = opts.preserveScroll !== false && prevBody ? prevBody.scrollTop : 0;

    const config = normalizeNoExeConfig(context.config || cloneNoExe(NOEXE_DEFAULT_CONFIG));
    context.config = config;
    const totalSpecs = getNoExeTotalSpecCount(config);
    const mallCount = Array.isArray(config.malls) ? config.malls.length : 0;
    const dirtyCount = getNoExeDirtyDraftList().length;
    const pendingConfirm = context.state.pendingConfirm;
    const bodyHtml = context.state.tab === "malls"
        ? renderNoExeMalls(config)
        : context.state.tab === "prices"
            ? renderNoExePrices(config)
            : renderNoExeAdvanced(config);

    const statusTone = context.state.statusTone || "ok";
    const statusClass = statusTone === "error"
        ? "is-error"
        : statusTone === "warn"
            ? "is-warn"
            : statusTone === "muted"
                ? "is-muted"
                : "";

    context.root.querySelector(".noexe-panel-content").innerHTML = `
        <div class="noexe-head">
            <div class="noexe-head-meta">
                <div class="noexe-title-row">
                    <span class="noexe-title">自改版配置</span>
                    <span class="noexe-version-pill">v${escapeNoExe(NOEXE_UI_VERSION)}</span>
                </div>
                <div class="noexe-subtitle">配置自动双写脚本存储与本地备份，拖拽框选复制不会误关窗口</div>
            </div>
            <button class="noexe-icon-btn" type="button" data-action="close" title="关闭">×</button>
        </div>
        <div class="noexe-tabs">
            <div class="noexe-tabs-left">
                ${renderNoExeTab("prices", "阶梯核价", totalSpecs)}
                ${renderNoExeTab("malls", "店铺设置", mallCount)}
                ${renderNoExeTab("advanced", "导入导出")}
            </div>
        </div>
        ${pendingConfirm ? `
            <div class="noexe-confirm-bar ${pendingConfirm.danger ? "is-danger" : ""}" data-confirm-bar>
                <span class="noexe-confirm-msg">${escapeNoExe(pendingConfirm.message)}</span>
                <div class="noexe-confirm-actions">
                    <button class="noexe-btn ${pendingConfirm.danger ? "accent" : ""}" type="button" data-action="confirm-yes">${escapeNoExe(pendingConfirm.confirmText || "确认")}</button>
                    <button class="noexe-btn secondary" type="button" data-action="confirm-no">取消</button>
                </div>
            </div>
        ` : ""}
        <div class="noexe-body">${bodyHtml}</div>
        <div class="noexe-footer">
            <span class="noexe-status ${statusClass}">${escapeNoExe(context.state.status || "就绪")}</span>
            <div class="noexe-footer-actions">
                <button class="noexe-btn accent" type="button" data-action="save-all-drafts-footer" ${dirtyCount > 0 ? "" : "hidden"}>保存全部修改 (${dirtyCount})</button>
                <button class="noexe-btn secondary" type="button" data-action="close">关闭</button>
            </div>
        </div>
    `;

    const nextBody = context.root.querySelector(".noexe-body");
    if (nextBody && prevScrollTop > 0) nextBody.scrollTop = prevScrollTop;
}

function renderNoExeTab(tab, label, count) {
    const badge = typeof count === "number" ? `<span class="noexe-count-pill">${count}</span>` : "";
    return `<button class="noexe-tab ${noExeUiContext.state.tab === tab ? "is-active" : ""}" type="button" data-action="switch-tab" data-tab="${tab}"><span>${label}</span>${badge}</button>`;
}

function renderNoExeMalls(config) {
    const currentMallId = localStorage.getItem("agentseller-mall-info-id") || "";
    const hasCurrentMall = !!currentMallId && config.malls.some(function(mall) {
        return String(mall.mallId) === String(currentMallId);
    });
    const duplicates = getNoExeDuplicateMallIds(config.malls);
    const rows = config.malls.map(function(mall, index) {
        const mallId = mall.mallId === undefined || mall.mallId === null ? "" : String(mall.mallId);
        const isCurrent = !!currentMallId && mallId === String(currentMallId);
        const multiple = config.priceReviewConfig.priceMultiple && config.priceReviewConfig.priceMultiple[mallId] !== undefined
            ? config.priceReviewConfig.priceMultiple[mallId]
            : "";
        return `
            <tr class="${isCurrent ? "is-current-mall" : ""}">
                <td>
                    <input class="noexe-input ${duplicates.has(mallId) ? "is-error" : ""}" data-change="mall-id" data-index="${index}" value="${escapeNoExeAttr(mallId)}" placeholder="mallId">
                    ${isCurrent ? `<span class="noexe-mall-tag">当前页面店铺</span>` : ""}
                </td>
                <td><input class="noexe-input" data-change="mall-name" data-index="${index}" value="${escapeNoExeAttr(mall.mallName || "")}" placeholder="店铺名"></td>
                <td>
                    <label class="noexe-switch">
                        <input type="checkbox" data-change="mall-semi" data-index="${index}" ${mall.isSemiHosted ? "checked" : ""}>
                        <span class="noexe-track"></span>
                        <span>${mall.isSemiHosted ? "半托" : "全托"}</span>
                    </label>
                </td>
                <td><input class="noexe-input" data-change="mall-multiple" data-index="${index}" value="${escapeNoExeAttr(multiple)}" placeholder="默认 1.0"></td>
                <td><button class="noexe-danger-btn" type="button" data-action="delete-mall" data-index="${index}">删除</button></td>
            </tr>
        `;
    }).join("");

    return `
        <div class="noexe-toolbar-card">
            <div class="noexe-toolbar-row">
                <div class="noexe-toolbar-actions">
                    <button class="noexe-btn" type="button" data-action="add-current-mall" ${!currentMallId || hasCurrentMall ? "disabled" : ""}>${hasCurrentMall ? "当前店铺已添加" : "添加当前店铺"}</button>
                    <button class="noexe-btn secondary" type="button" data-action="add-mall">新增空店铺</button>
                </div>
                <span class="noexe-note">当前页面 mallId：<strong>${escapeNoExe(currentMallId || "未读取到")}</strong></span>
            </div>
        </div>
        <div class="noexe-table-wrap">
            <table class="noexe-table">
                <thead>
                    <tr>
                        <th style="width: 210px;">mallId</th>
                        <th>店铺名</th>
                        <th style="width: 140px;">托管类型</th>
                        <th style="width: 140px;">价格倍率</th>
                        <th style="width: 86px;">操作</th>
                    </tr>
                </thead>
                <tbody>${rows || `<tr><td colspan="5"><div class="noexe-empty">还没有店铺配置，点击上方“添加当前店铺”快速加入</div></td></tr>`}</tbody>
            </table>
        </div>
        <div class="noexe-note" style="margin-top:10px;">修改输入框后失焦或按回车自动保存；价格倍率留空默认为 1.0；重复的 mallId 会标红提示。</div>
    `;
}

function getNoExeFilteredSpecEntries(config) {
    const state = noExeUiContext.state;
    const groupKey = state.group || "normal";
    const group = (config.priceReviewConfig && config.priceReviewConfig[groupKey]) || {};
    const allEntries = Object.entries(group);
    const search = (state.search || "").trim().toLowerCase();
    const entries = !search ? allEntries : allEntries.filter(function(entry) {
        return entry[0].toLowerCase().indexOf(search) >= 0;
    });
    return { groupKey, group, allEntries, entries, search };
}

function renderNoExeSpecListHtml(config) {
    const info = getNoExeFilteredSpecEntries(config);
    if (!info.entries.length) {
        return info.search
            ? `<div class="noexe-empty">未找到包含“${escapeNoExe(noExeUiContext.state.search)}”的规格</div>`
            : `<div class="noexe-empty">当前分组还没有规格，可点上方“新增规格”或展开“自动生成阶梯价”批量创建</div>`;
    }
    return `<div class="noexe-grid">${info.entries.map(function(entry) {
        return renderNoExeSpecCard(entry[0], entry[1]);
    }).join("")}</div>`;
}

function noExeUpdatePriceListInPlace() {
    if (!noExeUiContext || !noExeUiContext.root || !noExeUiContext.config) return;
    const wrap = noExeUiContext.root.querySelector("[data-spec-list-wrap]");
    if (!wrap) return;
    const info = getNoExeFilteredSpecEntries(noExeUiContext.config);
    wrap.innerHTML = renderNoExeSpecListHtml(noExeUiContext.config);
    const meta = noExeUiContext.root.querySelector("[data-search-meta]");
    if (meta) {
        meta.textContent = info.search
            ? "匹配 " + info.entries.length + " / " + info.allEntries.length + " 个规格"
            : "共 " + info.allEntries.length + " 个规格";
    }
    const clearBtn = noExeUiContext.root.querySelector('[data-action="clear-price-search"]');
    if (clearBtn) clearBtn.hidden = !String(noExeUiContext.state.search || "");
}

function renderNoExePrices(config) {
    const state = noExeUiContext.state;
    const groupKey = state.group || "normal";
    const info = getNoExeFilteredSpecEntries(config);
    const generator = getNoExeGeneratorState();
    const generatorPreview = renderNoExeGeneratorPreview();
    const generatorSpecNamesText = getNoExeGeneratorSpecNamesText(generator);
    const generatorSpecNames = parseNoExeBatchSpecNames(generatorSpecNamesText);
    const isGeneratorBatchMode = generatorSpecNames.length > 1;
    const generatorOpen = !!state.generatorOpen;
    const dirtyCount = getNoExeDirtyDraftList().length;

    return `
        <div class="noexe-dirty-banner" data-dirty-banner ${dirtyCount > 0 ? "" : "hidden"}>
            <span>当前有 <strong data-dirty-count>${dirtyCount}</strong> 个规格有未保存修改</span>
            <div class="noexe-dirty-banner-actions">
                <button class="noexe-btn accent" type="button" data-action="save-all-drafts">保存全部修改</button>
                <button class="noexe-btn secondary" type="button" data-action="discard-all-drafts">全部撤销</button>
            </div>
        </div>
        <div class="noexe-toolbar-card">
            <div class="noexe-toolbar-row">
                <div class="noexe-group-bar">
                    ${NOEXE_PRICE_GROUPS.map(function(groupInfo) {
                        const cnt = Object.keys((config.priceReviewConfig && config.priceReviewConfig[groupInfo.key]) || {}).length;
                        return `<button class="noexe-segment ${groupKey === groupInfo.key ? "is-active" : ""}" type="button" data-action="switch-group" data-group="${groupInfo.key}"><span>${groupInfo.label}</span><span class="noexe-count-pill">${cnt}</span></button>`;
                    }).join("")}
                </div>
                <div class="noexe-toolbar-actions">
                    <button class="noexe-btn" type="button" data-action="add-spec">+ 新增规格</button>
                    <button class="noexe-btn secondary" type="button" data-action="paste-spec">粘贴规格</button>
                </div>
            </div>
            <div class="noexe-toolbar-row">
                <div class="noexe-field" style="width: 140px; flex: 0 0 auto;">
                    <span class="noexe-field-label">最大核价次数</span>
                    <input class="noexe-input" type="number" min="1" step="1" data-change="max-try" value="${escapeNoExeAttr(config.priceReviewConfig.maxTryCount || "")}" placeholder="默认 10">
                </div>
                <div class="noexe-field" style="flex: 1; min-width: 220px;">
                    <span class="noexe-field-label">搜索规格（实时筛选，不丢光标）</span>
                    <div class="noexe-search-wrap">
                        <input class="noexe-input" data-input="price-search" value="${escapeNoExeAttr(state.search || "")}" placeholder="输入颜色、尺码或关键词">
                        <button class="noexe-search-clear" type="button" data-action="clear-price-search" title="清空搜索" ${state.search ? "" : "hidden"}>×</button>
                    </div>
                </div>
                <span class="noexe-search-meta" data-search-meta>${info.search ? "匹配 " + info.entries.length + " / " + info.allEntries.length + " 个规格" : "共 " + info.allEntries.length + " 个规格"}</span>
            </div>
            <div class="noexe-note">报价存储单位为<strong>分</strong>，每轮右侧实时显示对应人民币（元），修改后点击“保存修改”或“保存全部修改”生效。</div>
        </div>
        <div class="noexe-generator">
            <div class="noexe-generator-head" data-action="toggle-generator">
                <div class="noexe-generator-title">
                    <span>自动生成阶梯价</span>
                    <span class="noexe-note">支持单规格或批量多行生成</span>
                </div>
                <span class="noexe-mini text">${generatorOpen ? "收起 ▴" : "展开 ▾"}</span>
            </div>
            <div class="noexe-generator-body" ${generatorOpen ? "" : "hidden"}>
                <div class="noexe-generator-row">
                    <label class="noexe-generator-spec-list">
                        <span class="noexe-note">规格名（一行一个；填一行就是单个规格）</span>
                        <textarea class="noexe-textarea" data-input="generator-spec-names" placeholder="如：&#10;黑色-S&#10;黑色-M&#10;黑色-L">${escapeNoExe(generatorSpecNamesText)}</textarea>
                    </label>
                    <label>
                        <span class="noexe-note">最大价（第 1 轮，元）</span>
                        <input class="noexe-input" data-input="generator-max" value="${escapeNoExeAttr(generator.maxPrice)}" placeholder="如 13.5">
                    </label>
                    <label>
                        <span class="noexe-note">最小价（最后一轮，元）</span>
                        <input class="noexe-input" data-input="generator-min" value="${escapeNoExeAttr(generator.minPrice)}" placeholder="如 8.5">
                    </label>
                    <label>
                        <span class="noexe-note">轮次</span>
                        <input class="noexe-input" type="number" min="1" step="1" data-input="generator-rounds" value="${escapeNoExeAttr(generator.rounds)}" placeholder="如 8">
                    </label>
                </div>
                <div class="noexe-generator-actions">
                    <button class="noexe-btn" type="button" data-action="save-generator-new">${isGeneratorBatchMode ? "批量保存同价规格" : "保存为新规格"}</button>
                    <button class="noexe-btn secondary" type="button" data-action="save-generator-overwrite" ${isGeneratorBatchMode ? "disabled" : ""}>覆盖已有规格</button>
                    <button class="noexe-btn secondary" type="button" data-action="save-generator-copy" ${isGeneratorBatchMode ? "disabled" : ""}>另存为副本</button>
                </div>
                <div class="noexe-generator-preview ${generatorPreview.isError ? "is-error" : ""}" data-generator-preview>${generatorPreview.html}</div>
            </div>
        </div>
        <div class="noexe-spec-list-wrap" data-spec-list-wrap>${renderNoExeSpecListHtml(config)}</div>
    `;
}

function renderNoExeSpecCard(specName, prices) {
    const groupKey = noExeUiContext.state.group || "normal";
    const draft = getNoExeSpecDraft(groupKey, specName, prices);
    const isDirty = isNoExeSpecDraftDirty(draft, specName, prices);
    const key = encodeURIComponent(specName);
    const priceInputs = (draft.prices || []).map(function(price, index) {
        const yuan = formatNoExeYuan(price);
        const isInvalid = yuan === "格式错误";
        return `
            <div class="noexe-price-item">
                <span class="noexe-round">${index + 1}</span>
                <input class="noexe-input ${isInvalid ? "is-error" : ""}" type="number" step="1" data-input="spec-draft-price" data-key="${key}" data-index="${index}" value="${escapeNoExeAttr(price)}">
                <span class="noexe-price-yuan ${isInvalid ? "is-error" : ""}" data-price-yuan>${escapeNoExe(yuan)}</span>
                <button class="noexe-mini" type="button" data-action="delete-price-draft" data-key="${key}" data-index="${index}" title="删除该轮">×</button>
            </div>
        `;
    }).join("");

    return `
        <article class="noexe-card ${isDirty ? "is-dirty" : ""}" data-spec-key="${key}">
            <div class="noexe-card-head">
                <div class="noexe-card-name-row">
                    <input class="noexe-input" data-input="spec-draft-name" data-key="${key}" value="${escapeNoExeAttr(draft.specName)}" placeholder="规格名">
                    <span class="noexe-card-summary" data-card-summary>${escapeNoExe(formatNoExeSpecSummary(draft.prices))}</span>
                </div>
                <div class="noexe-card-actions">
                    ${isDirty ? `<span class="noexe-draft-badge">未保存</span>` : ""}
                    <button class="noexe-mini text primary" type="button" data-action="save-spec-draft" data-key="${key}" ${isDirty ? "" : "disabled"}>保存修改</button>
                    <button class="noexe-mini text" type="button" data-action="reset-spec-draft" data-key="${key}" ${isDirty ? "" : "disabled"}>撤销</button>
                    <button class="noexe-mini text" type="button" data-action="copy-spec" data-key="${key}">复制</button>
                    <button class="noexe-mini text" type="button" data-action="duplicate-spec" data-key="${key}">复制新增</button>
                    <button class="noexe-mini text danger" type="button" data-action="delete-spec" data-key="${key}">删除</button>
                </div>
            </div>
            <div class="noexe-price-list">
                ${priceInputs}
            </div>
            <div class="noexe-card-foot">
                <button class="noexe-mini text primary" type="button" data-action="generate-spec" data-key="${key}">填入生成价</button>
                <button class="noexe-mini text" type="button" data-action="add-price-draft" data-key="${key}">+ 增加一轮</button>
            </div>
        </article>
    `;
}

function renderNoExeAdvanced(config) {
    const exportText = JSON.stringify(config, null, 2);
    return `
        <div class="noexe-section-card">
            <div class="noexe-section-title">导出配置（JSON）</div>
            <textarea class="noexe-textarea" data-export-json readonly>${escapeNoExe(exportText)}</textarea>
            <div class="noexe-toolbar" style="margin-top:10px; margin-bottom:0;">
                <button class="noexe-btn" type="button" data-action="copy-export">一键复制 JSON</button>
                <button class="noexe-btn secondary" type="button" data-action="select-export">全选文本</button>
            </div>
        </div>

        <div class="noexe-section-card">
            <div class="noexe-section-title">导入配置</div>
            <textarea class="noexe-textarea" data-input="import-json" placeholder="把导出的 JSON 粘贴到这里">${escapeNoExe(noExeUiContext.state.importText || "")}</textarea>
            <div class="noexe-toolbar" style="margin-top:10px; margin-bottom:0;">
                <button class="noexe-btn secondary" type="button" data-action="import-merge">合并导入（保留现有）</button>
                <button class="noexe-btn" type="button" data-action="import-overwrite">覆盖导入</button>
            </div>
        </div>

        <div class="noexe-section-card is-danger">
            <div class="noexe-section-title">危险操作</div>
            <div class="noexe-note" style="margin-bottom:10px;">重置会清空当前所有店铺和阶梯核价配置，建议先复制上方 JSON 备份。</div>
            <button class="noexe-danger-btn" type="button" data-action="reset-default">重置为脚本内置配置</button>
        </div>
    `;
}

async function noExeHandleClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button || !noExeUiContext) return;
    if (!button.closest(".noexe-panel-content")) return;
    const action = button.dataset.action;
    const config = noExeUiContext.config;

    if (action === "confirm-yes") {
        const pending = noExeUiContext.state.pendingConfirm;
        noExeUiContext.state.pendingConfirm = null;
        if (pending && typeof pending.onConfirm === "function") {
            await pending.onConfirm();
        } else {
            noExeRenderPanel({ preserveScroll: true });
        }
        return;
    }
    if (action === "confirm-no") {
        noExeClearConfirm();
        return;
    }
    if (action === "close") return noExeRequestCloseUi();
    if (action === "switch-tab") {
        noExeUiContext.state.tab = button.dataset.tab;
        noExeUiContext.state.pendingConfirm = null;
        noExeRenderPanel({ preserveScroll: false });
        return;
    }
    if (action === "switch-group") {
        noExeUiContext.state.group = button.dataset.group;
        noExeUiContext.state.search = "";
        noExeUiContext.state.pendingConfirm = null;
        noExeRenderPanel({ preserveScroll: false });
        return;
    }
    if (action === "clear-price-search") {
        noExeUiContext.state.search = "";
        const searchInput = noExeUiContext.root.querySelector('[data-input="price-search"]');
        if (searchInput) {
            searchInput.value = "";
            searchInput.focus();
        }
        noExeUpdatePriceListInPlace();
        return;
    }
    if (action === "toggle-generator") {
        noExeUiContext.state.generatorOpen = !noExeUiContext.state.generatorOpen;
        noExeRenderPanel({ preserveScroll: true });
        return;
    }
    if (action === "add-mall") {
        config.malls.push({ mallId: "", mallName: "", isSemiHosted: false });
        await saveNoExeConfig(config);
        return;
    }
    if (action === "add-current-mall") {
        const currentMallId = localStorage.getItem("agentseller-mall-info-id") || "";
        if (!currentMallId) {
            noExeSetStatus("当前页面没有读取到 mallId", "warn");
            return;
        }
        if (config.malls.some(function(mall) { return String(mall.mallId) === String(currentMallId); })) {
            noExeSetStatus("当前店铺已经在配置里", "warn");
            return;
        }
        config.malls.push({ mallId: /^\d+$/.test(currentMallId) ? Number(currentMallId) : currentMallId, mallName: "当前店铺", isSemiHosted: false });
        await saveNoExeConfig(config);
        return;
    }
    if (action === "delete-mall") {
        const index = Number(button.dataset.index);
        const mall = config.malls[index];
        if (!mall) return;
        const label = (mall.mallName || "未命名店铺") + (mall.mallId ? " (" + mall.mallId + ")" : "");
        noExeShowConfirm({
            message: "确定删除店铺配置：" + label + "？",
            confirmText: "确认删除",
            danger: true,
            onConfirm: async function() {
                if (config.priceReviewConfig.priceMultiple) delete config.priceReviewConfig.priceMultiple[String(mall.mallId)];
                config.malls.splice(index, 1);
                await saveNoExeConfig(config);
            }
        });
        return;
    }
    if (action === "add-spec") {
        const group = config.priceReviewConfig[noExeUiContext.state.group] || {};
        const name = getNoExeUniqueSpecName(group, "新规格");
        group[name] = [0];
        config.priceReviewConfig[noExeUiContext.state.group] = group;
        noExeUiContext.state.search = "";
        await saveNoExeConfig(config);
        return;
    }
    if (action === "save-generator-new" || action === "save-generator-overwrite" || action === "save-generator-copy") {
        await saveNoExeGeneratedSpec(action.replace("save-generator-", ""));
        return;
    }
    if (action === "copy-spec") {
        const group = config.priceReviewConfig[noExeUiContext.state.group] || {};
        const key = decodeURIComponent(button.dataset.key);
        if (!Array.isArray(group[key])) return;
        const payload = buildNoExeSpecPayload(key, group[key]);
        noExeUiContext.state.copiedSpec = payload;
        await copyNoExeText(JSON.stringify(payload, null, 2));
        noExeSetStatus("已复制规格：" + key, "ok");
        return;
    }
    if (action === "duplicate-spec") {
        const group = config.priceReviewConfig[noExeUiContext.state.group] || {};
        const key = decodeURIComponent(button.dataset.key);
        if (!Array.isArray(group[key])) return;
        const copied = buildNoExeSpecPayload(key, group[key]);
        const newName = getNoExeUniqueSpecName(group, key + "-复制");
        group[newName] = cloneNoExe(copied.prices);
        config.priceReviewConfig[noExeUiContext.state.group] = group;
        noExeUiContext.state.search = "";
        await saveNoExeConfig(config);
        return;
    }
    if (action === "paste-spec") {
        const payload = await readNoExeSpecPayloadFromClipboard();
        if (!payload) {
            noExeSetStatus("请先复制一个规格，再点粘贴规格", "warn");
            return;
        }
        const group = config.priceReviewConfig[noExeUiContext.state.group] || {};
        const newName = getNoExeUniqueSpecName(group, payload.specName || "粘贴规格");
        group[newName] = cloneNoExe(payload.prices);
        config.priceReviewConfig[noExeUiContext.state.group] = group;
        noExeUiContext.state.search = "";
        await saveNoExeConfig(config);
        return;
    }
    if (action === "delete-spec") {
        const groupKey = noExeUiContext.state.group;
        const key = decodeURIComponent(button.dataset.key);
        noExeShowConfirm({
            message: "确定删除规格“" + key + "”？",
            confirmText: "确认删除",
            danger: true,
            onConfirm: async function() {
                const group = config.priceReviewConfig[groupKey] || {};
                delete group[key];
                deleteNoExeSpecDraft(groupKey, key);
                await saveNoExeConfig(config);
            }
        });
        return;
    }
    if (action === "generate-spec") {
        const key = decodeURIComponent(button.dataset.key);
        const result = buildNoExeGeneratedPriceResult(getNoExeGeneratorState());
        if (result.error) {
            noExeUiContext.state.generatorOpen = true;
            noExeUiContext.state.status = "请先在“自动生成阶梯价”中填写参数：" + result.error;
            noExeUiContext.state.statusTone = "warn";
            noExeRenderPanel({ preserveScroll: false });
            return;
        }
        const draft = getNoExeSpecDraftByKey(noExeUiContext.state.group, key);
        if (!draft) return;
        draft.prices = result.prices.map(function(price) { return String(price); });
        noExeUiContext.state.status = "已填入生成价，点“保存修改”后生效";
        noExeUiContext.state.statusTone = "warn";
        noExeRenderPanel({ preserveScroll: true });
        return;
    }
    if (action === "save-spec-draft") {
        const key = decodeURIComponent(button.dataset.key);
        await saveNoExeSpecDraft(noExeUiContext.state.group, key);
        return;
    }
    if (action === "save-all-drafts" || action === "save-all-drafts-footer") {
        await saveAllNoExeSpecDrafts();
        return;
    }
    if (action === "discard-all-drafts") {
        noExeUiContext.state.priceDrafts = {};
        noExeUiContext.state.status = "已撤销全部未保存修改";
        noExeUiContext.state.statusTone = "muted";
        noExeRenderPanel({ preserveScroll: true });
        return;
    }
    if (action === "reset-spec-draft") {
        const key = decodeURIComponent(button.dataset.key);
        deleteNoExeSpecDraft(noExeUiContext.state.group, key);
        noExeUiContext.state.status = "已撤销规格“" + key + "”的修改";
        noExeUiContext.state.statusTone = "muted";
        noExeRenderPanel({ preserveScroll: true });
        return;
    }
    if (action === "add-price-draft") {
        const key = decodeURIComponent(button.dataset.key);
        const draft = getNoExeSpecDraftByKey(noExeUiContext.state.group, key);
        if (!draft) return;
        const prices = Array.isArray(draft.prices) ? draft.prices : [];
        prices.push(prices.length ? prices[prices.length - 1] : "0");
        draft.prices = prices;
        noExeUiContext.state.status = "已增加一轮报价，保存后生效";
        noExeUiContext.state.statusTone = "warn";
        noExeRenderPanel({ preserveScroll: true });
        return;
    }
    if (action === "delete-price-draft") {
        const key = decodeURIComponent(button.dataset.key);
        const index = Number(button.dataset.index);
        const draft = getNoExeSpecDraftByKey(noExeUiContext.state.group, key);
        if (!draft || !Array.isArray(draft.prices)) return;
        draft.prices.splice(index, 1);
        noExeUiContext.state.status = "已移除第 " + (index + 1) + " 轮报价，保存后生效";
        noExeUiContext.state.statusTone = "warn";
        noExeRenderPanel({ preserveScroll: true });
        return;
    }
    if (action === "copy-export") {
        await copyNoExeText(JSON.stringify(config, null, 2));
        noExeSetStatus("已复制完整配置 JSON", "ok");
        return;
    }
    if (action === "select-export") {
        const exportBox = noExeUiContext.root.querySelector("[data-export-json]");
        if (exportBox) {
            exportBox.focus();
            exportBox.select();
            noExeSetStatus("已全选导出 JSON，可直接 Ctrl+C 复制", "ok");
        }
        return;
    }
    if (action === "import-merge") {
        await importNoExeConfig(true);
        return;
    }
    if (action === "import-overwrite") {
        const text = (noExeUiContext.state.importText || "").trim();
        if (!text) {
            noExeSetStatus("请先粘贴配置 JSON", "warn");
            return;
        }
        noExeShowConfirm({
            message: "覆盖导入将替换当前全部店铺与阶梯核价配置，确定继续？",
            confirmText: "确认覆盖",
            danger: true,
            onConfirm: async function() {
                await importNoExeConfig(false);
            }
        });
        return;
    }
    if (action === "reset-default") {
        noExeShowConfirm({
            message: "确定重置为脚本内置空白配置？当前所有修改会被清空。",
            confirmText: "确认重置",
            danger: true,
            onConfirm: async function() {
                noExeUiContext.config = cloneNoExe(NOEXE_DEFAULT_CONFIG);
                noExeUiContext.state.importText = "";
                noExeUiContext.state.priceDrafts = {};
                await saveNoExeConfig(noExeUiContext.config);
            }
        });
    }
}

function noExeHandleInput(event) {
    const input = event.target.closest("[data-input]");
    if (!input || !noExeUiContext) return;
    if (!input.closest(".noexe-panel-content")) return;
    if (input.dataset.input === "import-json") {
        noExeUiContext.state.importText = input.value;
        return;
    }
    if (input.dataset.input === "price-search") {
        noExeUiContext.state.search = input.value;
        clearTimeout(noExeUiContext.searchTimer);
        noExeUiContext.searchTimer = setTimeout(noExeUpdatePriceListInPlace, 80);
        return;
    }
    if (input.dataset.input === "generator-spec-names" || input.dataset.input === "generator-max" || input.dataset.input === "generator-min" || input.dataset.input === "generator-rounds") {
        const generator = getNoExeGeneratorState();
        if (input.dataset.input === "generator-spec-names") {
            generator.specNames = input.value;
            generator.specName = "";
            generator.batchSpecNames = "";
            updateNoExeGeneratorActionsUi();
        }
        if (input.dataset.input === "generator-max") generator.maxPrice = input.value;
        if (input.dataset.input === "generator-min") generator.minPrice = input.value;
        if (input.dataset.input === "generator-rounds") generator.rounds = input.value;
        updateNoExeGeneratorPreview();
        return;
    }
    if (input.dataset.input === "spec-draft-name") {
        const key = decodeURIComponent(input.dataset.key);
        const draft = getNoExeSpecDraftByKey(noExeUiContext.state.group, key);
        if (draft) draft.specName = input.value;
        syncNoExeSpecCardState(input, noExeUiContext.state.group, key);
        return;
    }
    if (input.dataset.input === "spec-draft-price") {
        const key = decodeURIComponent(input.dataset.key);
        const index = Number(input.dataset.index);
        const draft = getNoExeSpecDraftByKey(noExeUiContext.state.group, key);
        if (draft && Array.isArray(draft.prices)) draft.prices[index] = input.value;
        const item = input.closest(".noexe-price-item");
        if (item) {
            const yuanNode = item.querySelector("[data-price-yuan]");
            const yuan = formatNoExeYuan(input.value);
            const isInvalid = yuan === "格式错误";
            input.classList.toggle("is-error", isInvalid);
            if (yuanNode) {
                yuanNode.textContent = yuan;
                yuanNode.classList.toggle("is-error", isInvalid);
            }
        }
        syncNoExeSpecCardState(input, noExeUiContext.state.group, key);
        return;
    }
}

async function noExeHandleChange(event) {
    const input = event.target.closest("[data-change]");
    if (!input || !noExeUiContext) return;
    if (!input.closest(".noexe-panel-content")) return;
    const config = noExeUiContext.config;
    const change = input.dataset.change;

    if (change.indexOf("mall-") === 0) {
        const index = Number(input.dataset.index);
        const mall = config.malls[index];
        if (!mall) return;

        if (change === "mall-id") {
            const oldId = String(mall.mallId || "");
            const newId = input.value.trim();
            if (newId && config.malls.some(function(item, itemIndex) {
                return itemIndex !== index && String(item.mallId) === newId;
            })) {
                noExeUiContext.state.status = "mallId 不能重复";
                noExeUiContext.state.statusTone = "error";
                noExeRenderPanel({ preserveScroll: true });
                return;
            }
            mall.mallId = /^\d+$/.test(newId) ? Number(newId) : newId;
            if (oldId && oldId !== newId && config.priceReviewConfig.priceMultiple && config.priceReviewConfig.priceMultiple[oldId] !== undefined) {
                config.priceReviewConfig.priceMultiple[newId] = config.priceReviewConfig.priceMultiple[oldId];
                delete config.priceReviewConfig.priceMultiple[oldId];
            }
        }
        if (change === "mall-name") mall.mallName = input.value.trim();
        if (change === "mall-semi") mall.isSemiHosted = input.checked;
        if (change === "mall-multiple") {
            const mallId = String(mall.mallId || "");
            if (!mallId) {
                noExeSetStatus("请先填写 mallId，再设置价格倍率", "warn");
                return;
            }
            const value = input.value.trim();
            if (!value) delete config.priceReviewConfig.priceMultiple[mallId];
            else {
                const numberValue = Number(value);
                if (!Number.isFinite(numberValue) || numberValue <= 0) {
                    noExeUiContext.state.status = "价格倍率必须是大于 0 的数字";
                    noExeUiContext.state.statusTone = "error";
                    noExeRenderPanel({ preserveScroll: true });
                    return;
                }
                config.priceReviewConfig.priceMultiple[mallId] = numberValue;
            }
        }
        await saveNoExeConfig(config);
        return;
    }

    if (change === "max-try") {
        const value = Number(input.value);
        if (!input.value.trim()) delete config.priceReviewConfig.maxTryCount;
        else if (Number.isInteger(value) && value > 0) config.priceReviewConfig.maxTryCount = value;
        else {
            noExeUiContext.state.status = "最大核价次数必须是正整数";
            noExeUiContext.state.statusTone = "error";
            noExeRenderPanel({ preserveScroll: true });
            return;
        }
        await saveNoExeConfig(config);
        return;
    }
}

async function importNoExeConfig(shouldMerge) {
    const text = (noExeUiContext.state.importText || "").trim();
    if (!text) {
        noExeSetStatus("请先粘贴配置 JSON", "warn");
        return;
    }
    try {
        const imported = normalizeNoExeConfig(JSON.parse(text));
        noExeUiContext.config = shouldMerge ? mergeNoExeConfig(noExeUiContext.config, imported) : imported;
        noExeUiContext.state.importText = "";
        noExeUiContext.state.priceDrafts = {};
        await saveNoExeConfig(noExeUiContext.config, false);
        noExeUiContext.state.status = (shouldMerge ? "合并导入成功 " : "覆盖导入成功 ") + new Date().toLocaleTimeString();
        noExeUiContext.state.statusTone = "ok";
        noExeRenderPanel({ preserveScroll: true });
    } catch (e) {
        noExeSetStatus("导入失败：" + e.message, "error");
    }
}

function mergeNoExeConfig(base, imported) {
    const next = normalizeNoExeConfig(cloneNoExe(base || NOEXE_DEFAULT_CONFIG));
    imported.malls.forEach(function(importedMall) {
        const index = next.malls.findIndex(function(mall) {
            return String(mall.mallId) === String(importedMall.mallId);
        });
        if (index >= 0) next.malls[index] = importedMall;
        else next.malls.push(importedMall);
    });
    NOEXE_PRICE_GROUPS.forEach(function(group) {
        next.priceReviewConfig[group.key] = Object.assign({}, next.priceReviewConfig[group.key] || {}, imported.priceReviewConfig[group.key] || {});
    });
    next.priceReviewConfig.priceMultiple = Object.assign({}, next.priceReviewConfig.priceMultiple || {}, imported.priceReviewConfig.priceMultiple || {});
    if (imported.priceReviewConfig.maxTryCount) next.priceReviewConfig.maxTryCount = imported.priceReviewConfig.maxTryCount;
    return normalizeNoExeConfig(next);
}

function renameNoExeSpec(group, oldKey, newKey) {
    const next = {};
    Object.keys(group).forEach(function(key) {
        next[key === oldKey ? newKey : key] = group[key];
    });
    Object.keys(group).forEach(function(key) { delete group[key]; });
    Object.assign(group, next);
}

function getNoExeUniqueSpecName(group, baseName) {
    let name = baseName;
    let index = 2;
    while (Object.prototype.hasOwnProperty.call(group, name)) {
        name = baseName + index;
        index += 1;
    }
    return name;
}

function getNoExeGeneratorState() {
    if (!noExeUiContext) return { specName: "", specNames: "", maxPrice: "", minPrice: "", rounds: "", batchSpecNames: "" };
    if (!noExeUiContext.state.generator) {
        noExeUiContext.state.generator = { specName: "", specNames: "", maxPrice: "", minPrice: "", rounds: "", batchSpecNames: "" };
    }
    if (noExeUiContext.state.generator.specName === undefined) noExeUiContext.state.generator.specName = "";
    if (noExeUiContext.state.generator.specNames === undefined) noExeUiContext.state.generator.specNames = "";
    if (noExeUiContext.state.generator.maxPrice === undefined) noExeUiContext.state.generator.maxPrice = "";
    if (noExeUiContext.state.generator.minPrice === undefined) noExeUiContext.state.generator.minPrice = "";
    if (noExeUiContext.state.generator.rounds === undefined) noExeUiContext.state.generator.rounds = "";
    if (noExeUiContext.state.generator.batchSpecNames === undefined) noExeUiContext.state.generator.batchSpecNames = "";
    return noExeUiContext.state.generator;
}

function renderNoExeGeneratorPreview() {
    const generator = getNoExeGeneratorState();
    const hasInput = String(generator.maxPrice || "").trim() || String(generator.minPrice || "").trim() || String(generator.rounds || "").trim();
    if (!hasInput) {
        return { isError: false, html: `<span>填写最大价、最小价和轮次后预览生成结果</span>` };
    }
    const result = buildNoExeGeneratedPriceResult(generator);
    if (result.error) {
        return { isError: true, html: escapeNoExe(result.error) };
    }
    return {
        isError: false,
        html: result.prices.map(function(price, index) {
            return `<span class="noexe-price-chip">${index + 1}：${escapeNoExe(price)}分<em>(${escapeNoExe(formatNoExeYuan(price))})</em></span>`;
        }).join("")
    };
}

function updateNoExeGeneratorPreview() {
    if (!noExeUiContext || !noExeUiContext.root) return;
    const previewNode = noExeUiContext.root.querySelector("[data-generator-preview]");
    if (!previewNode) return;
    const preview = renderNoExeGeneratorPreview();
    previewNode.classList.toggle("is-error", !!preview.isError);
    previewNode.innerHTML = preview.html;
}

function getNoExeGeneratorSpecNamesText(generator) {
    const merged = [
        String((generator && generator.specNames) || "").trim(),
        String((generator && generator.specName) || "").trim(),
        String((generator && generator.batchSpecNames) || "").trim()
    ].filter(Boolean);
    return merged.join("\n");
}

function updateNoExeGeneratorActionsUi() {
    if (!noExeUiContext || !noExeUiContext.root) return;
    const generatorNode = noExeUiContext.root.querySelector(".noexe-generator");
    if (!generatorNode) return;
    const specNames = parseNoExeBatchSpecNames(getNoExeGeneratorSpecNamesText(getNoExeGeneratorState()));
    const isBatchMode = specNames.length > 1;
    const newButton = generatorNode.querySelector('[data-action="save-generator-new"]');
    const overwriteButton = generatorNode.querySelector('[data-action="save-generator-overwrite"]');
    const copyButton = generatorNode.querySelector('[data-action="save-generator-copy"]');
    if (newButton) newButton.textContent = isBatchMode ? "批量保存同价规格" : "保存为新规格";
    if (overwriteButton) overwriteButton.disabled = isBatchMode;
    if (copyButton) copyButton.disabled = isBatchMode;
}

function getNoExeGeneratorSpecName(shouldNotify) {
    const specNames = parseNoExeBatchSpecNames(getNoExeGeneratorSpecNamesText(getNoExeGeneratorState()));
    const specName = specNames[0] || "";
    if (!specName && shouldNotify !== false) {
        noExeSetStatus("请先填写规格名", "warn");
        return "";
    }
    return specName;
}

async function saveNoExeGeneratedSpec(mode) {
    if (mode === "batch") return saveNoExeGeneratedBatchSpecs();
    const generator = getNoExeGeneratorState();
    const specNames = parseNoExeBatchSpecNames(getNoExeGeneratorSpecNamesText(generator));
    if (specNames.length > 1) return saveNoExeGeneratedBatchSpecs();
    const specName = getNoExeGeneratorSpecName();
    if (!specName) return;
    const prices = buildNoExeGeneratedPricesFromUi();
    if (!prices) return;
    const groupKey = noExeUiContext.state.group || "normal";
    const config = noExeUiContext.config;
    const group = config.priceReviewConfig[groupKey] || {};
    const exists = Object.prototype.hasOwnProperty.call(group, specName);
    let targetName = specName;
    if (mode === "new" && exists) {
        noExeSetStatus("规格名“" + specName + "”已存在，可点“覆盖已有规格”或“另存为副本”", "warn");
        return;
    }
    if (mode === "copy") {
        targetName = getNoExeUniqueSpecName(group, specName + "-副本");
    }
    group[targetName] = prices;
    config.priceReviewConfig[groupKey] = group;
    generator.specNames = targetName;
    generator.specName = "";
    generator.batchSpecNames = "";
    deleteNoExeSpecDraft(groupKey, targetName);
    noExeUiContext.state.search = "";
    await saveNoExeConfig(config);
}

async function saveNoExeGeneratedBatchSpecs() {
    const generator = getNoExeGeneratorState();
    const specNames = parseNoExeBatchSpecNames(getNoExeGeneratorSpecNamesText(generator));
    if (!specNames.length) {
        noExeSetStatus("请先填写规格名，一行一个", "warn");
        return;
    }
    if (specNames.length === 1) return saveNoExeGeneratedSpec("new");
    const prices = buildNoExeGeneratedPricesFromUi();
    if (!prices) return;
    const groupKey = noExeUiContext.state.group || "normal";
    const config = noExeUiContext.config;
    const group = config.priceReviewConfig[groupKey] || {};
    let createdCount = 0;
    let overwrittenCount = 0;
    specNames.forEach(function(specName) {
        if (Object.prototype.hasOwnProperty.call(group, specName)) overwrittenCount += 1;
        else createdCount += 1;
        group[specName] = prices.slice();
        deleteNoExeSpecDraft(groupKey, specName);
    });
    config.priceReviewConfig[groupKey] = group;
    noExeUiContext.state.search = "";
    const status = "批量保存完成：新增 " + createdCount + " 个，覆盖 " + overwrittenCount + " 个";
    await saveNoExeConfig(config, false);
    noExeUiContext.state.status = status;
    noExeUiContext.state.statusTone = "ok";
    noExeRenderPanel({ preserveScroll: true });
}

function parseNoExeBatchSpecNames(text) {
    const seen = new Set();
    return String(text || "").split(/\r?\n/).map(function(line) {
        return line.trim();
    }).filter(function(line) {
        if (!line || seen.has(line)) return false;
        seen.add(line);
        return true;
    });
}

function buildNoExeSpecPayload(specName, prices) {
    return {
        type: "noexe-price-spec-v1",
        specName: String(specName || ""),
        prices: Array.isArray(prices) ? prices.map(function(price) {
            return Number(price);
        }).filter(function(price) {
            return Number.isFinite(price);
        }) : []
    };
}

function getNoExeDraftGroup(groupKey) {
    if (!noExeUiContext.state.priceDrafts) noExeUiContext.state.priceDrafts = {};
    if (!noExeUiContext.state.priceDrafts[groupKey]) noExeUiContext.state.priceDrafts[groupKey] = {};
    return noExeUiContext.state.priceDrafts[groupKey];
}

function buildNoExeSpecDraft(specName, prices) {
    return {
        specName: String(specName || ""),
        prices: Array.isArray(prices) ? prices.map(function(price) {
            return String(price);
        }) : []
    };
}

function getNoExeSpecDraft(groupKey, specName, prices) {
    const drafts = getNoExeDraftGroup(groupKey);
    if (!drafts[specName]) drafts[specName] = buildNoExeSpecDraft(specName, prices);
    return drafts[specName];
}

function getNoExeSpecDraftByKey(groupKey, specName) {
    const config = noExeUiContext.config || {};
    const priceConfig = config.priceReviewConfig || {};
    const group = priceConfig[groupKey] || {};
    if (!Object.prototype.hasOwnProperty.call(group, specName)) return null;
    return getNoExeSpecDraft(groupKey, specName, group[specName]);
}

function deleteNoExeSpecDraft(groupKey, specName) {
    if (!noExeUiContext || !noExeUiContext.state.priceDrafts || !noExeUiContext.state.priceDrafts[groupKey]) return;
    delete noExeUiContext.state.priceDrafts[groupKey][specName];
}

function syncNoExeSpecCardState(input, groupKey, specKey) {
    const card = input && input.closest ? input.closest(".noexe-card") : null;
    const config = (noExeUiContext && noExeUiContext.config) || {};
    const group = (config.priceReviewConfig && config.priceReviewConfig[groupKey]) || {};
    const draft = getNoExeSpecDraftByKey(groupKey, specKey);
    const isDirty = isNoExeSpecDraftDirty(draft, specKey, group[specKey]);
    if (card) {
        card.classList.toggle("is-dirty", isDirty);
        card.querySelectorAll('[data-action="save-spec-draft"], [data-action="reset-spec-draft"]').forEach(function(button) {
            button.disabled = !isDirty;
        });
        const actions = card.querySelector(".noexe-card-actions");
        if (actions) {
            const existingBadge = actions.querySelector(".noexe-draft-badge");
            if (isDirty && !existingBadge) {
                actions.insertAdjacentHTML("afterbegin", `<span class="noexe-draft-badge">未保存</span>`);
            } else if (!isDirty && existingBadge) {
                existingBadge.remove();
            }
        }
        const summary = card.querySelector("[data-card-summary]");
        if (summary && draft) {
            summary.textContent = formatNoExeSpecSummary(draft.prices);
        }
    }
    noExeUpdateDirtyControls();
    const dirtyCount = getNoExeDirtyDraftList().length;
    if (dirtyCount > 0) noExeSetStatus("有 " + dirtyCount + " 个规格未保存", "warn");
    else noExeSetStatus("所有修改已恢复一致", "muted");
}

function isNoExeSpecDraftDirty(draft, specName, prices) {
    if (!draft) return false;
    if (String(draft.specName || "") !== String(specName || "")) return true;
    const savedPrices = Array.isArray(prices) ? prices.map(function(price) { return String(price); }) : [];
    const draftPrices = Array.isArray(draft.prices) ? draft.prices.map(function(price) { return String(price).trim(); }) : [];
    if (savedPrices.length !== draftPrices.length) return true;
    return savedPrices.some(function(price, index) {
        return price !== draftPrices[index];
    });
}

function parseNoExeDraftPrices(draft) {
    const prices = Array.isArray(draft.prices) ? draft.prices : [];
    if (!prices.length) return { error: "至少保留一轮报价" };
    const parsed = [];
    for (let index = 0; index < prices.length; index += 1) {
        const text = String(prices[index]).trim();
        const value = Number(text);
        if (!text || !Number.isFinite(value) || !Number.isInteger(value)) {
            return { error: "第 " + (index + 1) + " 轮报价必须是整数，单位是分" };
        }
        parsed.push(value);
    }
    return { prices: parsed };
}

async function saveNoExeSpecDraft(groupKey, oldKey) {
    const config = noExeUiContext.config;
    const group = config.priceReviewConfig[groupKey] || {};
    const draft = getNoExeSpecDraftByKey(groupKey, oldKey);
    if (!draft) return;
    const newKey = String(draft.specName || "").trim();
    if (!newKey) {
        noExeSetStatus("规格名不能为空", "error");
        return;
    }
    if (newKey !== oldKey && Object.prototype.hasOwnProperty.call(group, newKey)) {
        noExeSetStatus("规格名“" + newKey + "”已经存在", "error");
        return;
    }
    const parsed = parseNoExeDraftPrices(draft);
    if (parsed.error) {
        noExeSetStatus(parsed.error, "error");
        return;
    }
    if (newKey !== oldKey) renameNoExeSpec(group, oldKey, newKey);
    group[newKey] = parsed.prices;
    config.priceReviewConfig[groupKey] = group;
    deleteNoExeSpecDraft(groupKey, oldKey);
    deleteNoExeSpecDraft(groupKey, newKey);
    await saveNoExeConfig(config);
}

async function saveAllNoExeSpecDrafts() {
    const config = noExeUiContext.config;
    const dirtyList = getNoExeDirtyDraftList();
    if (!dirtyList.length) {
        noExeSetStatus("没有待保存的修改", "muted");
        return;
    }
    const plannedByGroup = {};
    for (let i = 0; i < dirtyList.length; i += 1) {
        const item = dirtyList[i];
        const newKey = String(item.draft.specName || "").trim();
        if (!newKey) {
            noExeSetStatus("规格“" + item.specKey + "”的新名称不能为空", "error");
            return;
        }
        const parsed = parseNoExeDraftPrices(item.draft);
        if (parsed.error) {
            noExeSetStatus("规格“" + item.specKey + "”：" + parsed.error, "error");
            return;
        }
        if (!plannedByGroup[item.groupKey]) plannedByGroup[item.groupKey] = [];
        plannedByGroup[item.groupKey].push({ oldKey: item.specKey, newKey, prices: parsed.prices });
    }
    const groupKeys = Object.keys(plannedByGroup);
    for (let g = 0; g < groupKeys.length; g += 1) {
        const groupKey = groupKeys[g];
        const group = config.priceReviewConfig[groupKey] || {};
        const items = plannedByGroup[groupKey];
        const dirtyOldKeys = new Set(items.map(function(x) { return x.oldKey; }));
        const seenNewKeys = new Set();
        for (let i = 0; i < items.length; i += 1) {
            const target = items[i];
            if (seenNewKeys.has(target.newKey)) {
                noExeSetStatus("批量保存冲突：重复规格名“" + target.newKey + "”", "error");
                return;
            }
            if (!dirtyOldKeys.has(target.newKey) && Object.prototype.hasOwnProperty.call(group, target.newKey)) {
                noExeSetStatus("批量保存冲突：规格名“" + target.newKey + "”已经存在", "error");
                return;
            }
            seenNewKeys.add(target.newKey);
        }
    }
    groupKeys.forEach(function(groupKey) {
        const group = config.priceReviewConfig[groupKey] || {};
        const items = plannedByGroup[groupKey];
        const renameMap = {};
        items.forEach(function(item) { renameMap[item.oldKey] = item; });
        const nextGroup = {};
        Object.keys(group).forEach(function(key) {
            if (Object.prototype.hasOwnProperty.call(renameMap, key)) {
                const item = renameMap[key];
                nextGroup[item.newKey] = item.prices;
            } else {
                nextGroup[key] = group[key];
            }
        });
        config.priceReviewConfig[groupKey] = nextGroup;
        items.forEach(function(item) {
            deleteNoExeSpecDraft(groupKey, item.oldKey);
            deleteNoExeSpecDraft(groupKey, item.newKey);
        });
    });
    await saveNoExeConfig(config, false);
    noExeUiContext.state.status = "已批量保存 " + dirtyList.length + " 个规格 " + new Date().toLocaleTimeString();
    noExeUiContext.state.statusTone = "ok";
    noExeRenderPanel({ preserveScroll: true });
}

function buildNoExeGeneratedPricesFromUi() {
    const result = buildNoExeGeneratedPriceResult(getNoExeGeneratorState());
    if (result.error) {
        noExeSetStatus(result.error, "warn");
        return null;
    }
    return result.prices;
}

function buildNoExeGeneratedPriceResult(generator) {
    const maxPrice = parseNoExeGeneratorPrice(generator.maxPrice);
    const minPrice = parseNoExeGeneratorPrice(generator.minPrice);
    const rounds = Number(generator.rounds);
    if (!Number.isInteger(maxPrice) || maxPrice <= 0) return { error: "请先填写大于 0 的最大价，单位是元" };
    if (!Number.isInteger(minPrice) || minPrice <= 0) return { error: "请先填写大于 0 的最小价，单位是元" };
    if (!Number.isInteger(rounds) || rounds <= 0) return { error: "请先填写正整数轮次" };
    if (maxPrice < minPrice) return { error: "最大价不能小于最小价" };
    const prices = [];
    if (rounds === 1) return { prices: [maxPrice] };
    for (let index = 0; index < rounds; index += 1) {
        if (index === 0) prices.push(maxPrice);
        else if (index === rounds - 1) prices.push(minPrice);
        else {
            const value = Math.round(maxPrice - ((maxPrice - minPrice) * index / (rounds - 1)));
            prices.push(value);
        }
    }
    return { prices };
}

function parseNoExeGeneratorPrice(value) {
    const text = String(value === undefined || value === null ? "" : value).trim();
    if (!text) return NaN;
    const normalized = text.replace(/￥/g, "").replace(/元/g, "").trim();
    if (!/^\d+(?:\.\d+)?$/.test(normalized)) return NaN;
    const numberValue = Number(normalized);
    if (!Number.isFinite(numberValue)) return NaN;
    return Math.round(numberValue * 100);
}

async function readNoExeSpecPayloadFromClipboard() {
    if (noExeUiContext && noExeUiContext.state.copiedSpec && Array.isArray(noExeUiContext.state.copiedSpec.prices)) {
        return cloneNoExe(noExeUiContext.state.copiedSpec);
    }
    try {
        if (navigator.clipboard && navigator.clipboard.readText) {
            const text = (await navigator.clipboard.readText()).trim();
            if (!text) return null;
            const parsed = JSON.parse(text);
            if (parsed && parsed.type === "noexe-price-spec-v1" && Array.isArray(parsed.prices)) return buildNoExeSpecPayload(parsed.specName, parsed.prices);
            if (parsed && typeof parsed === "object" && Array.isArray(parsed.prices)) return buildNoExeSpecPayload(parsed.specName || "粘贴规格", parsed.prices);
        }
    } catch (e) {
        noExeBusinessLog("读取剪贴板规格失败", e);
    }
    return null;
}

function getNoExeDuplicateMallIds(malls) {
    const seen = new Set();
    const duplicates = new Set();
    malls.forEach(function(mall) {
        const mallId = String(mall.mallId || "");
        if (!mallId) return;
        if (seen.has(mallId)) duplicates.add(mallId);
        seen.add(mallId);
    });
    return duplicates;
}

function noExeSetStatus(text, tone) {
    if (!noExeUiContext) return;
    const resolvedTone = tone || "ok";
    noExeUiContext.state.status = text;
    noExeUiContext.state.statusTone = resolvedTone;
    const status = noExeUiContext.root.querySelector(".noexe-status");
    if (status) {
        status.textContent = text;
        status.classList.remove("is-muted", "is-warn", "is-error");
        if (resolvedTone === "muted") status.classList.add("is-muted");
        else if (resolvedTone === "warn") status.classList.add("is-warn");
        else if (resolvedTone === "error") status.classList.add("is-error");
    }
}

async function copyNoExeText(text) {
    try {
        if (typeof GM_setClipboard === "function") {
            GM_setClipboard(text, "text");
            return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
    } catch (e) {
        noExeBusinessLog("复制配置失败，使用弹窗兜底", e);
    }
    prompt("复制配置 JSON", text);
}

function escapeNoExe(value) {
    return String(value === undefined || value === null ? "" : value).replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

function escapeNoExeAttr(value) {
    return escapeNoExe(value).replace(/`/g, "&#96;");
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

function noExeTrimLogEntries() {
    const keepCountByScript = {};
    noExeLogState.entries = noExeLogState.entries.filter(function(entry) {
        const scriptName = entry.scriptName || "未知脚本";
        keepCountByScript[scriptName] = keepCountByScript[scriptName] || 0;
        if (keepCountByScript[scriptName] >= NOEXE_LOG_KEEP_PER_SCRIPT) return false;
        keepCountByScript[scriptName] += 1;
        return true;
    });
}

function noExeScheduleLogRender() {
    if (!noExeIsLogPanelOpen()) return;
    if (noExeLogRenderTimer) return;
    noExeLogRenderTimer = setTimeout(function() {
        noExeLogRenderTimer = null;
        if (noExeIsLogPanelOpen()) noExeRenderLogPanel();
    }, NOEXE_LOG_RENDER_DEBOUNCE_MS);
}

function noExeShortLogMessage(message) {
    const text = String(message || "");
    if (text.length <= NOEXE_LOG_MESSAGE_PREVIEW_LENGTH) return text;
    return text.slice(0, NOEXE_LOG_MESSAGE_PREVIEW_LENGTH) + "\n...已截断显示，复制日志可查看完整内容";
}

function noExeReceiveLogEvent(event) {
    if (!noExeLogState || !event || !event.detail) return;
    const detail = event.detail;
    if (detail.phase === "detail") {
        const entryType = noExeNormalizeDetailType(detail.type, detail.endpointTitle, detail.message);
        noExeLogState.stats.detail += 1;
        if (entryType === "detail-error") noExeLogState.stats.detailError += 1;
        else if (entryType === "detail-warn") noExeLogState.stats.detailWarn += 1;
        noExeLogState.entries.unshift({
            seq: ++noExeLogEntrySeq,
            time: detail.time || Date.now(),
            type: entryType,
            scriptName: detail.scriptName || "",
            endpoint: detail.endpoint || "业务明细",
            endpointTitle: detail.endpointTitle || "业务明细",
            message: detail.message || "",
            duration: detail.duration || 0,
            source: detail.source || ""
        });
        noExeTrimLogEntries();
        noExeUpdateLogBadge();
        noExeScheduleLogRender();
        return;
    }

    if (detail.phase === "start") {
        noExeLogState.stats.total += 1;
        noExeLogState.stats.inFlight += 1;
        noExeLogState.active[detail.id] = detail;
        noExeUpdateLogBadge();
        noExeScheduleLogRender();
        return;
    }

    if (detail.phase !== "finish") return;
    if (noExeLogState.stats.inFlight > 0) noExeLogState.stats.inFlight -= 1;
    delete noExeLogState.active[detail.id];

    if (detail.type === "success") noExeLogState.stats.success += 1;
    else if (detail.type === "fail") noExeLogState.stats.fail += 1;
    else noExeLogState.stats.apiError += 1;

    noExeLogState.entries.unshift({
        seq: ++noExeLogEntrySeq,
        time: detail.time || Date.now(),
        type: detail.type || "error",
        scriptName: detail.scriptName || "",
        endpoint: detail.endpoint || noExeEndpointName(detail.url || ""),
        endpointTitle: detail.endpointTitle || noExeEndpointTitle(detail.url || ""),
        message: detail.message || "",
        duration: detail.duration || 0,
        source: detail.source || ""
    });
    noExeTrimLogEntries();
    noExeUpdateLogBadge();
    noExeScheduleLogRender();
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

function noExeIsLogPanelOpen() {
    return !!(noExeUiContext && noExeUiContext.root && noExeUiContext.root.querySelector(".noexe-log-mask") && !noExeUiContext.root.querySelector(".noexe-log-mask").hidden);
}

function noExeOpenLogPanel() {
    ensureNoExeConfigButton();
    if (!noExeUiContext) {
        window.dispatchEvent(new CustomEvent(NOEXE_LOG_OPEN_EVENT));
        return;
    }
    noExeUiContext.root.querySelector(".noexe-log-mask").hidden = false;
    noExeRenderLogPanel({ preserveScroll: false });
}

function noExeCloseLogPanel() {
    if (!noExeUiContext) return;
    const mask = noExeUiContext.root.querySelector(".noexe-log-mask");
    if (mask) mask.hidden = true;
}

function noExeGetLogFilter(filterKey) {
    return NOEXE_LOG_SCRIPT_FILTERS.find(function(item) {
        return item.key === filterKey;
    }) || NOEXE_LOG_SCRIPT_FILTERS[0];
}

function noExeEntryMatchesLogFilter(entry, filterKey) {
    const filter = noExeGetLogFilter(filterKey || noExeLogState.filter || "all");
    if (!filter.match) return true;
    return String(entry && entry.scriptName || "").indexOf(filter.match) >= 0;
}

function noExeEntryMatchesLogSearch(entry, searchText) {
    const keyword = String(searchText || "").trim().toLowerCase();
    if (!keyword) return true;
    const haystack = [
        entry && entry.message,
        entry && entry.endpoint,
        entry && entry.endpointTitle,
        entry && entry.scriptName,
        entry && entry.source
    ].map(function(item) {
        return String(item || "").toLowerCase();
    }).join("\n");
    return haystack.indexOf(keyword) >= 0;
}

function noExeGetScriptShortLabel(scriptName) {
    const name = String(scriptName || "");
    const matched = NOEXE_LOG_SCRIPT_FILTERS.find(function(item) {
        return item.match && name.indexOf(item.match) >= 0;
    });
    if (matched) return matched.label;
    return name || "未标记脚本";
}

function noExeNormalizeDetailType(rawType, endpointTitle, message) {
    if (rawType === "detail-warn") return "detail-warn";
    const text = String(message || "");
    if (endpointTitle === "核价太低" || /核价太低/.test(text)) return "detail-warn";
    if (rawType === "detail-error" && /跳过/.test(text) && !/失败|异常|已暂停|错误/.test(text)) return "detail-warn";
    return rawType || "detail";
}

function noExeIsNoticeLog(entry) {
    return Boolean(entry && entry.type === "detail-warn");
}

function noExeIsProblemLog(entry) {
    if (!entry) return false;
    return entry.type === "fail" || entry.type === "error" || entry.type === "detail-error";
}

function noExeIsWriteActionLog(entry) {
    if (!entry || entry.type !== "success") return false;
    const title = String(entry.endpointTitle || "");
    const endpoint = String(entry.endpoint || "");
    if (/提交|开通|加库存|修改|确认|拒绝|上传|设置|保存|绑定|更新|合规|实拍/.test(title)) return true;
    if (/bargain|confirm|update|submit|reject|upload|save|modify|addStock|jit|compliance/i.test(endpoint)) return true;
    return false;
}

function noExeEntryMatchesViewMode(entry, viewMode) {
    const mode = viewMode || noExeLogState.viewMode || "readable";
    if (mode === "all") return true;
    if (mode === "errors") return noExeIsProblemLog(entry);
    if (mode === "notices") return noExeIsNoticeLog(entry);
    if (entry.type === "detail" || entry.type === "detail-warn" || entry.type === "detail-error" || entry.type === "fail" || entry.type === "error") return true;
    return noExeIsWriteActionLog(entry);
}

function noExeCleanLogMessage(text) {
    let cleaned = String(text || "").trim();
    cleaned = cleaned.replace(/^(?:自动商品合规-自改版-|自动实拍图-自改版-|提交核价|开通JIT|增加库存|确认商品信息)\s*[:：-]?\s*/, "");
    return cleaned.trim();
}

function noExeFormatHumanSummary(entry) {
    const raw = String(entry && entry.message || "").trim();
    const title = String(entry && (entry.endpointTitle || entry.endpoint) || "运行记录").trim();
    if (!entry) return "";

    if (entry.type === "detail" || entry.type === "detail-warn" || entry.type === "detail-error") {
        const cleaned = noExeCleanLogMessage(raw);
        return noExeShortLogMessage(cleaned || title);
    }

    const parts = raw ? raw.split("；").map(function(item) { return item.trim(); }).filter(Boolean) : [];
    const reqPart = parts.find(function(item) { return item.indexOf("请求：") === 0; }) || "";
    const resPart = parts.find(function(item) { return item.indexOf("返回：") === 0; }) || "";
    const httpPart = parts.find(function(item) { return /^HTTP\s+/.test(item); }) || "";
    const extraParts = parts.filter(function(item) {
        return item !== title && item !== reqPart && item !== resPart && item !== httpPart;
    });

    const msgMatch = resPart.match(/消息=([^，]+)/);
    const totalMatch = resPart.match(/(?:total|totalCount|count)=(\d+)/);
    const listMatch = resPart.match(/(?:dataList|pageItems|核价订单|库存SKU)=(\d+)/);
    const reqCountMatch = reqPart.match(/(?:orderIds|itemRequests|SKC|SKU|实物库存SKU|虚拟库存SKU)=(\d+)/);

    if (entry.type === "fail") {
        const reason = (msgMatch && msgMatch[1]) || extraParts.join("；") || resPart || raw || "接口返回业务失败";
        return `${title}失败：${reason}`;
    }
    if (entry.type === "error") {
        const reason = extraParts.join("；") || httpPart || raw || "网络或接口返回异常";
        return `${title}异常：${reason}`;
    }

    const readableBits = [];
    if (reqCountMatch) readableBits.push(`提交 ${reqCountMatch[1]} 条`);
    if (listMatch) readableBits.push(`返回 ${listMatch[1]} 条`);
    if (totalMatch) readableBits.push(`共 ${totalMatch[1]} 条`);
    if (msgMatch && msgMatch[1]) readableBits.push(msgMatch[1]);
    if (readableBits.length) return `${title}完成（${readableBits.join("，")}）`;
    if (extraParts.length) return `${title}：${extraParts.join("；")}`;
    return `${title}完成`;
}

function noExeLogTagMeta(entry) {
    if (entry.type === "detail-error") return { label: "业务异常", cls: "error", cardCls: "detail-error" };
    if (entry.type === "detail-warn") return { label: "业务提示", cls: "notice", cardCls: "detail-warn" };
    if (entry.type === "error") return { label: "接口异常", cls: "error", cardCls: "error" };
    if (entry.type === "fail") return { label: "业务失败", cls: "warn", cardCls: "fail" };
    if (entry.type === "success") return { label: noExeIsWriteActionLog(entry) ? "执行成功" : "接口正常", cls: "ok", cardCls: "success" };
    const text = String(entry.message || "");
    if (/成功|完成|已保存|已更新|已开启|已提交|已确认/.test(text)) return { label: "业务完成", cls: "ok", cardCls: "detail-ok" };
    return { label: "进度动态", cls: "info", cardCls: "detail" };
}

function noExeGroupReadableEntries(entries) {
    const groups = [];
    entries.forEach(function(entry) {
        const summary = noExeFormatHumanSummary(entry);
        const key = [entry.type, entry.scriptName, entry.endpointTitle, summary].join("|");
        const prev = groups[groups.length - 1];
        if (prev && prev.groupKey === key && Math.abs(prev.entry.time - entry.time) <= 120000) {
            prev.count += 1;
            prev.oldestTime = entry.time;
            prev.oldestSeq = entry.seq;
            return;
        }
        groups.push({
            groupKey: key,
            entry: entry,
            summary: summary,
            count: 1,
            oldestTime: entry.time,
            oldestSeq: entry.seq
        });
    });
    return groups;
}

function noExeGetFilteredLogEntries(options) {
    const opts = options || {};
    const filterKey = opts.filterKey !== undefined ? opts.filterKey : (noExeLogState.filter || "all");
    const searchText = opts.searchText !== undefined ? opts.searchText : (noExeLogState.searchText || "");
    const applyViewMode = opts.applyViewMode !== false;
    const viewMode = opts.viewMode || noExeLogState.viewMode || "readable";
    return noExeLogState.entries.filter(function(entry) {
        if (!noExeEntryMatchesLogFilter(entry, filterKey)) return false;
        if (!noExeEntryMatchesLogSearch(entry, searchText)) return false;
        if (applyViewMode && !noExeEntryMatchesViewMode(entry, viewMode)) return false;
        return true;
    });
}

function noExeGetFilteredActiveLogs() {
    const filterKey = noExeLogState.filter || "all";
    const searchText = noExeLogState.searchText || "";
    return Object.values(noExeLogState.active).filter(function(entry) {
        return noExeEntryMatchesLogFilter(entry, filterKey) && noExeEntryMatchesLogSearch(entry, searchText);
    });
}

function noExeGetLogStatsForFilter(entries, activeList) {
    const stats = {
        total: activeList.length,
        success: 0,
        fail: 0,
        apiError: 0,
        inFlight: activeList.length,
        detail: 0,
        detailWarn: 0,
        detailError: 0,
        problemCount: 0,
        actionOk: 0
    };
    entries.forEach(function(entry) {
        if (entry.type === "success") {
            stats.success += 1;
            stats.total += 1;
            if (noExeIsWriteActionLog(entry)) stats.actionOk += 1;
        } else if (entry.type === "fail") {
            stats.fail += 1;
            stats.total += 1;
            stats.problemCount += 1;
        } else if (entry.type === "detail") {
            stats.detail += 1;
            if (/成功|完成|已提交|已确认|已更新/.test(String(entry.message || ""))) stats.actionOk += 1;
        } else if (entry.type === "detail-warn") {
            stats.detail += 1;
            stats.detailWarn += 1;
        } else if (entry.type === "detail-error") {
            stats.detail += 1;
            stats.detailError += 1;
            stats.problemCount += 1;
        } else {
            stats.apiError += 1;
            stats.total += 1;
            stats.problemCount += 1;
        }
    });
    return stats;
}

function noExeRenderScriptOverview() {
    const current = noExeLogState.filter || "all";
    const activeAll = Object.values(noExeLogState.active);
    const cards = NOEXE_LOG_SCRIPT_FILTERS.filter(function(item) {
        return item.key !== "all";
    }).map(function(item) {
        const matchedEntries = noExeLogState.entries.filter(function(entry) {
            return noExeEntryMatchesLogFilter(entry, item.key);
        });
        const runningCount = activeAll.filter(function(entry) {
            return noExeEntryMatchesLogFilter(entry, item.key);
        }).length;
        const problemCount = matchedEntries.filter(noExeIsProblemLog).length;
        const noticeCount = matchedEntries.filter(noExeIsNoticeLog).length;
        const latestReadable = matchedEntries.find(function(entry) {
            return noExeEntryMatchesViewMode(entry, "readable");
        }) || matchedEntries[0] || null;

        let badgeText = "暂无日志";
        let badgeCls = "";
        if (problemCount > 0) {
            badgeText = `异常 ${problemCount}`;
            badgeCls = "problem";
        } else if (runningCount > 0) {
            badgeText = `进行中 ${runningCount}`;
            badgeCls = "running";
        } else if (noticeCount > 0) {
            badgeText = `提示 ${noticeCount}`;
            badgeCls = "notice";
        } else if (matchedEntries.length > 0) {
            badgeText = "正常";
            badgeCls = "ok";
        }

        const latestText = latestReadable ? noExeFormatHumanSummary(latestReadable) : "当前页面暂无运行记录";
        const latestTime = latestReadable ? new Date(latestReadable.time).toLocaleTimeString() : "--:--:--";
        const selectedCls = current === item.key ? "is-selected" : "";
        const statusCardCls = problemCount > 0 ? "has-problem" : noticeCount > 0 ? "has-notice" : "";
        const idleCls = !matchedEntries.length && !runningCount ? "is-idle" : "";

        return `
            <button class="noexe-overview-card ${selectedCls} ${statusCardCls} ${idleCls}" type="button" data-log-filter="${escapeNoExeAttr(item.key)}">
                <div class="noexe-overview-top">
                    <span class="noexe-overview-name">${escapeNoExe(item.label)}</span>
                    <span class="noexe-overview-badge ${badgeCls}">${escapeNoExe(badgeText)}</span>
                </div>
                <div class="noexe-overview-latest" title="${escapeNoExeAttr(latestText)}">${escapeNoExe(latestText)}</div>
                <div class="noexe-overview-foot">
                    <span>记录 ${escapeNoExe(matchedEntries.length)} 条</span>
                    <span>${escapeNoExe(latestTime)}</span>
                </div>
            </button>
        `;
    }).join("");
    return `<div class="noexe-overview-grid">${cards}</div>`;
}

function noExeRenderViewModePills(allBaseEntries) {
    const currentMode = noExeLogState.viewMode || "readable";
    const readableCount = allBaseEntries.filter(function(entry) { return noExeEntryMatchesViewMode(entry, "readable"); }).length;
    const errorCount = allBaseEntries.filter(noExeIsProblemLog).length;
    const noticeCount = allBaseEntries.filter(noExeIsNoticeLog).length;
    const counts = {
        readable: readableCount,
        errors: errorCount,
        notices: noticeCount,
        all: allBaseEntries.length
    };
    return NOEXE_LOG_VIEW_MODES.map(function(item) {
        const isActive = item.key === currentMode;
        const toneCls = item.key === "errors" ? "is-danger" : item.key === "notices" ? "is-notice" : "";
        return `<button class="noexe-log-pill ${toneCls} ${isActive ? "is-active" : ""}" type="button" data-log-view="${escapeNoExeAttr(item.key)}">${escapeNoExe(item.label)} (${escapeNoExe(counts[item.key] || 0)})</button>`;
    }).join("");
}

function noExeRenderLogFilters() {
    const current = noExeLogState.filter || "all";
    return NOEXE_LOG_SCRIPT_FILTERS.map(function(item) {
        const count = item.key === "all" ? noExeLogState.entries.length : noExeLogState.entries.filter(function(entry) {
            return noExeEntryMatchesLogFilter(entry, item.key);
        }).length;
        return `<button class="noexe-segment ${item.key === current ? "is-active" : ""}" type="button" data-log-filter="${escapeNoExeAttr(item.key)}">${escapeNoExe(item.label)}${count ? " " + escapeNoExe(count) : ""}</button>`;
    }).join("");
}

function noExeRenderLogSearchBar() {
    const searchText = String(noExeLogState.searchText || "");
    return `
        <div class="noexe-log-search">
            <input class="noexe-input" type="text" data-log-input="search" value="${escapeNoExeAttr(searchText)}" placeholder="搜索 SPU / SKU / 规格 / 报错关键词">
            <button class="noexe-btn secondary" type="button" data-log-action="clear-search"${searchText ? "" : " disabled"}>清空搜索</button>
        </div>
    `;
}

function noExeCaptureLogView(content, preserveScroll) {
    const body = content.querySelector(".noexe-body");
    const input = content.querySelector("[data-log-input='search']");
    const view = {
        scrollTop: preserveScroll && body ? body.scrollTop : 0,
        openKeys: preserveScroll ? Array.from(content.querySelectorAll(".noexe-log-item")).filter(function(item) {
            return item.querySelector("details[open]");
        }).map(function(item) { return item.dataset.logKey; }) : [],
        searchFocused: Boolean(input && content.getRootNode().activeElement === input),
        selectionStart: input && input.selectionStart,
        selectionEnd: input && input.selectionEnd,
        selectionDirection: input && input.selectionDirection
    };
    if (view.scrollTop > 0 && body) {
        const top = body.getBoundingClientRect().top;
        const anchor = Array.from(body.querySelectorAll(".noexe-log-item")).find(function(item) {
            const rect = item.getBoundingClientRect();
            return rect.bottom > top && rect.top < top + body.clientHeight;
        });
        if (anchor) {
            view.anchorKey = anchor.dataset.logKey;
            view.anchorOffset = anchor.getBoundingClientRect().top - top;
        }
    }
    return view;
}

function noExeRestoreLogView(content, view) {
    const items = Array.from(content.querySelectorAll(".noexe-log-item"));
    items.forEach(function(item) {
        const details = item.querySelector("details");
        if (details && view.openKeys.indexOf(item.dataset.logKey) >= 0) details.open = true;
    });
    if (view.searchFocused) {
        const input = content.querySelector("[data-log-input='search']");
        if (input) {
            input.focus({ preventScroll: true });
            if (typeof view.selectionStart === "number") {
                input.setSelectionRange(view.selectionStart, view.selectionEnd, view.selectionDirection);
            }
        }
    }
    const body = content.querySelector(".noexe-body");
    if (!body) return;
    body.scrollTop = view.scrollTop;
    const anchor = view.anchorKey && items.find(function(item) { return item.dataset.logKey === view.anchorKey; });
    if (anchor) {
        // 新日志插到前面或合并次数变化时，保留原记录在视口中的位置。
        body.scrollTop += anchor.getBoundingClientRect().top - body.getBoundingClientRect().top - view.anchorOffset;
    }
}

function noExeRenderLogPanel(options) {
    if (!noExeUiContext) return;
    const baseEntries = noExeGetFilteredLogEntries({ applyViewMode: false });
    const visibleEntries = noExeGetFilteredLogEntries({ applyViewMode: true });
    const groupedEntries = (noExeLogState.viewMode || "readable") === "all"
        ? visibleEntries.map(function(entry) { return { entry: entry, summary: noExeFormatHumanSummary(entry), count: 1, oldestTime: entry.time }; })
        : noExeGroupReadableEntries(visibleEntries);
    const renderedGroups = groupedEntries.slice(0, NOEXE_LOG_RENDER_LIMIT);
    const activeList = noExeGetFilteredActiveLogs();
    const stats = noExeGetLogStatsForFilter(baseEntries, activeList);
    const selectedFilter = noExeGetLogFilter(noExeLogState.filter || "all");
    const viewModeObj = NOEXE_LOG_VIEW_MODES.find(function(item) { return item.key === (noExeLogState.viewMode || "readable"); }) || NOEXE_LOG_VIEW_MODES[0];
    const searchText = String(noExeLogState.searchText || "").trim();
    const searchNote = searchText ? ` · 搜索：${searchText}` : "";
    const hiddenRoutineCount = Math.max(0, baseEntries.length - visibleEntries.length);
    const limitNote = groupedEntries.length > renderedGroups.length
        ? `仅展示最近 ${renderedGroups.length}/${groupedEntries.length} 组（共 ${visibleEntries.length} 条），复制可导出全部`
        : `当前展示 ${renderedGroups.length} 组（${visibleEntries.length} 条）${hiddenRoutineCount ? `，已折叠 ${hiddenRoutineCount} 条常规查询请求` : ""}`;
    const content = noExeUiContext.root.querySelector(".noexe-log-content");
    if (!content) return;
    const view = noExeCaptureLogView(content, !options || options.preserveScroll !== false);

    content.innerHTML = `
        <div class="noexe-head">
            <div>
                <div class="noexe-title">运行日志总览</div>
                <div class="noexe-subtitle">${escapeNoExe(selectedFilter.label)} · ${escapeNoExe(viewModeObj.label)}${escapeNoExe(searchNote)}（点击下方脚本卡片可直接切换筛选）</div>
            </div>
            <button class="noexe-icon-btn" type="button" data-log-action="close">×</button>
        </div>
        <div class="noexe-body">
            <div class="noexe-stat-grid">
                ${noExeRenderStat("需关注问题", stats.problemCount, stats.problemCount > 0 ? "is-danger" : "", `业务异常 ${stats.detailError} · 失败 ${stats.fail} · 接口异常 ${stats.apiError}`)}
                ${noExeRenderStat("进行中任务", stats.inFlight, stats.inFlight > 0 ? "is-active" : "", stats.inFlight > 0 ? "正在请求 TEMU 接口" : "当前空闲")}
                ${noExeRenderStat("完成 / 业务动态", stats.detail + stats.actionOk, "is-success", `业务明细 ${stats.detail}${stats.detailWarn ? `（提示 ${stats.detailWarn}）` : ""} · 写入成功 ${stats.actionOk}`)}
                ${noExeRenderStat("底层接口请求", stats.total, "", `接口返回正常 ${stats.success} 次`)}
            </div>
            ${noExeRenderScriptOverview()}
            <div class="noexe-log-controls">
                <div class="noexe-log-row">
                    <div class="noexe-log-pills">
                        ${noExeRenderViewModePills(baseEntries)}
                    </div>
                    <div class="noexe-log-pills">
                        ${(noExeLogState.filter || "all") !== "all" ? `<button class="noexe-btn secondary" type="button" data-log-filter="all">查看全部脚本</button>` : ""}
                        <button class="noexe-btn" type="button" data-log-action="copy">复制当前日志</button>
                        <button class="noexe-btn secondary" type="button" data-log-action="clear">清空日志</button>
                    </div>
                </div>
                ${noExeRenderLogSearchBar()}
                <div class="noexe-note">${escapeNoExe(limitNote)}</div>
            </div>
            ${renderedGroups.length ? `<div class="noexe-log-list">${renderedGroups.map(noExeRenderLogGroup).join("")}</div>` : `<div class="noexe-empty">${baseEntries.length ? "当前视图下没有匹配日志，可切换到「全部（含接口请求）」查看底层查询记录。" : "还没有运行日志。脚本执行后会自动显示在这里。"}</div>`}
        </div>
        <div class="noexe-footer">
            <span class="noexe-status">最后更新：${escapeNoExe(new Date().toLocaleTimeString())} · UI ${escapeNoExe(NOEXE_UI_VERSION)}</span>
            <button class="noexe-btn secondary" type="button" data-log-action="close">关闭</button>
        </div>
    `;
    noExeRestoreLogView(content, view);
}

function noExeRenderStat(label, value, extraClass, subText) {
    return `
        <div class="noexe-stat ${extraClass || ""}">
            <div class="noexe-stat-label">${escapeNoExe(label)}</div>
            <div class="noexe-stat-value">${escapeNoExe(value)}</div>
            ${subText ? `<div class="noexe-stat-sub">${escapeNoExe(subText)}</div>` : ""}
        </div>
    `;
}

function noExeRenderLogGroup(group) {
    const entry = group.entry;
    const tag = noExeLogTagMeta(entry);
    const scriptLabel = noExeGetScriptShortLabel(entry.scriptName);
    const timeText = new Date(entry.time).toLocaleTimeString();
    const durationText = entry.duration ? ` · ${entry.duration}ms` : "";
    const rawMessage = noExeShortLogMessage(entry.message);
    const showDetails = Boolean((entry.endpoint && entry.endpoint !== "业务明细") || entry.source || (rawMessage && rawMessage !== group.summary));
    const actionTitle = entry.endpointTitle && entry.endpointTitle !== "业务明细" ? entry.endpointTitle : "";
    const repeatBadge = group.count > 1 ? `<span class="noexe-tag repeat">连续 ${escapeNoExe(group.count)} 次</span>` : "";

    return `
        <div class="noexe-log-item ${escapeNoExeAttr(tag.cardCls)}" data-log-key="${escapeNoExeAttr(group.oldestSeq || entry.seq)}">
            <div class="noexe-log-head">
                <div class="noexe-log-badges">
                    <span class="noexe-tag ${escapeNoExeAttr(tag.cls)}">${escapeNoExe(tag.label)}</span>
                    <span class="noexe-tag script">${escapeNoExe(scriptLabel)}</span>
                    ${repeatBadge}
                    ${actionTitle ? `<span class="noexe-log-action-title">${escapeNoExe(actionTitle)}</span>` : ""}
                </div>
                <span class="noexe-log-time">${escapeNoExe(timeText)}${escapeNoExe(durationText)}</span>
            </div>
            <div class="noexe-log-summary">${escapeNoExe(group.summary)}</div>
            ${showDetails ? `
                <details class="noexe-log-details">
                    <summary>查看技术明细（接口路径 / 原始消息）</summary>
                    <div class="noexe-log-meta">脚本：${escapeNoExe(entry.scriptName || "未知")} · 接口：${escapeNoExe(entry.endpoint || "无")}${entry.source ? ` · 来源：${escapeNoExe(entry.source)}` : ""}</div>
                    ${rawMessage ? `<div class="noexe-log-message">${escapeNoExe(rawMessage)}</div>` : ""}
                </details>
            ` : ""}
        </div>
    `;
}

function noExeHandleLogClick(event) {
    const viewButton = event.target.closest("[data-log-view]");
    if (viewButton) {
        noExeLogState.viewMode = viewButton.dataset.logView || "readable";
        noExeRenderLogPanel({ preserveScroll: false });
        return;
    }

    const filterButton = event.target.closest("[data-log-filter]");
    if (filterButton) {
        const nextFilter = filterButton.dataset.logFilter || "all";
        noExeLogState.filter = (nextFilter !== "all" && noExeLogState.filter === nextFilter) ? "all" : nextFilter;
        noExeRenderLogPanel({ preserveScroll: false });
        return;
    }

    const button = event.target.closest("[data-log-action]");
    if (!button) return;
    const action = button.dataset.logAction;
    if (action === "close") return noExeCloseLogPanel();
    if (action === "clear-search") {
        noExeLogState.searchText = "";
        noExeRenderLogPanel({ preserveScroll: false });
        return;
    }
    if (action === "copy") {
        copyNoExeText(noExeBuildLogText());
        return;
    }
    if (action === "clear") {
        noExeLogState.stats = { total: 0, success: 0, fail: 0, apiError: 0, inFlight: 0, detail: 0, detailWarn: 0, detailError: 0 };
        noExeLogState.active = {};
        noExeLogState.entries = [];
        noExeUpdateLogBadge();
        noExeRenderLogPanel({ preserveScroll: false });
    }
}

function noExeHandleLogInput(event) {
    const input = event.target.closest("[data-log-input='search']");
    if (!input) return;
    noExeLogState.searchText = input.value || "";
    noExeRenderLogPanel({ preserveScroll: false });
}

function noExeBuildLogText() {
    const entries = noExeGetFilteredLogEntries({ applyViewMode: true });
    const baseEntries = noExeGetFilteredLogEntries({ applyViewMode: false });
    const activeList = noExeGetFilteredActiveLogs();
    const stats = noExeGetLogStatsForFilter(baseEntries, activeList);
    const selectedFilter = noExeGetLogFilter(noExeLogState.filter || "all");
    const viewModeObj = NOEXE_LOG_VIEW_MODES.find(function(item) { return item.key === (noExeLogState.viewMode || "readable"); }) || NOEXE_LOG_VIEW_MODES[0];
    const searchText = String(noExeLogState.searchText || "").trim();
    const header = `筛选:${selectedFilter.label} 视图:${viewModeObj.label}${searchText ? ` 搜索:${searchText}` : ""} 问题:${stats.problemCount} 提示:${stats.detailWarn} 进行中:${stats.inFlight} 业务明细:${stats.detail} 接口请求:${stats.total} 成功:${stats.success} 失败:${stats.fail} 异常:${stats.apiError}`;
    const lines = entries.map(function(entry) {
        const tag = noExeLogTagMeta(entry);
        const summary = noExeFormatHumanSummary(entry);
        return `[${new Date(entry.time).toLocaleString()}] [${tag.label}] [${noExeGetScriptShortLabel(entry.scriptName)}] ${summary} | 原始:${entry.endpoint} ${entry.duration}ms ${entry.message || ""}`;
    });
    return [header].concat(lines).join("\n");
}
function noExeUpdateLogBadge() {
    if (!noExeUiContext || !noExeUiContext.root) return;
    const button = noExeUiContext.root.querySelector(".noexe-log-fab");
    if (!button) return;
    const badge = button.querySelector(".noexe-log-badge");
    const badCount = (noExeLogState.stats.fail || 0) + (noExeLogState.stats.apiError || 0) + (noExeLogState.stats.detailError || 0);
    const inFlight = noExeLogState.stats.inFlight || 0;
    button.classList.toggle("has-error", badCount > 0);
    if (badCount > 0) {
        button.title = inFlight ? `运行日志 · 异常 ${badCount} · 运行中 ${inFlight}` : `运行日志 · 异常 ${badCount}`;
    } else if (inFlight > 0) {
        button.title = `运行日志 · 运行中 ${inFlight}`;
    } else {
        button.title = "查看运行日志";
    }
    if (badge) {
        const count = badCount > 0 ? badCount : inFlight;
        badge.textContent = count > 99 ? "99+" : (count > 0 ? String(count) : "");
        badge.hidden = count <= 0;
        badge.classList.toggle("is-error", badCount > 0);
        badge.classList.toggle("is-running", badCount <= 0 && inFlight > 0);
    }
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
    if (/核价太低/.test(text)) return "detail-warn";
    if (/失败|错误|不可|不支持|缺少|异常|error|success=false|作废/i.test(text)) return "detail-error";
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

registerNoExeConfigMenu();
ensureNoExeConfigButton();



let maxTryCount = 10;
(async function () {
    'use strict';
    const mallId = localStorage.getItem('agentseller-mall-info-id');
    window.mallId = mallId;

    const skeyInfo = await getSkey(mallId);
    if (!skeyInfo) return;

    const isSemiHosted = skeyInfo.isSemiHosted;

    let getConfigData = await getNoExeNamedConfig("阶梯核价设置");
    if (!getConfigData) {
        noExeBusinessLog("没有找到自改版阶梯核价设置，请在脚本菜单导入或重置配置");
        return;
    }

    let PriceMultiple = 1.0;

    try {
        if (typeof getConfigData === "string") getConfigData = JSON.parse(getConfigData);
        if (getConfigData.maxTryCount) maxTryCount = getConfigData.maxTryCount;
        if (getConfigData.priceMultiple && getConfigData.priceMultiple[mallId]) PriceMultiple = getConfigData.priceMultiple[mallId];

        if (getConfigData.normal) getConfigData.normal = new Map(Object.entries(getConfigData.normal));//普货价格设置
        if (getConfigData.disney) getConfigData.disney = new Map(Object.entries(getConfigData.disney));//迪士尼价格设置
        if (getConfigData.sanrio) getConfigData.sanrio = new Map(Object.entries(getConfigData.sanrio));//三丽欧价格设置
    } catch (e) {
        noExeBusinessLog(e)
    }
	if(!getConfigData.normal){
		noExeBusinessLog("没有适合本店铺的价格设置数据，请检查")
		return;
	}

    //noExeBusinessLog(getConfigData.normal,getConfigData.disney,getConfigData.sanrio)

    // 创建按钮元素
    let button = document.createElement('button');
    button.dataset.noexeDockManaged = "1";
    button.textContent = '1、提交核价';
    button.style = "z-index:9999;position: absolute;top: 180px;left: 260px;background-color: pink;border: 0px;cursor: pointer;padding:10px;";

    // 将按钮添加到容器中
    document.body.appendChild(button);
    noExeScheduleDockSync();

    const TOPCOUNT = 5000;
    const BATCH_COUNT = 50;

    let pageSize = 100;
    let page = 1;
    let total = 100;
    
    let isSearchingReturn = true;
    let isCommitingReturn = true;
    let isBatchInfoQueryReturn = true;
    let bargainBody = [];
    let totalCommitCount = 0;
    let currentCommitIndex = 0;

    let batchInfoQueryBodyQList = [];
    let noExePageSkuSpecCache = null;

    setTimeout(function () {
        //noExeBusinessLog("启动定时器");
        button.click();
    }, 5000);

    let intervalId;//定时器句柄
    button.addEventListener('click', function () {
        if (!isSearchingReturn) return;

        page = 1;
        total = 100;
        bargainBody = [];

        button.textContent = '1、提交核价(0)';

        if (!intervalId) {
            if (isSemiHosted) {
                intervalId = setInterval(timerFunForSemi, 1000);
            } else {
                intervalId = setInterval(timerFun, 1000);
            }
        }
    });

    setInterval(async function(){
        if(batchInfoQueryBodyQList.length>0 && isBatchInfoQueryReturn)
        {
            isBatchInfoQueryReturn = false;
            //let commitCount = batchInfoQueryBodyQList.length;
        //for (let x = 0; x < commitCount; x++) {
            let batchInfoQueryBodyQ = batchInfoQueryBodyQList.shift();
            //noExeBusinessLog(batchInfoQueryBodyQ)
            let batchInfoQueryBody = batchInfoQueryBodyQ.batchInfoQueryBody;
            let targetPriceMap = batchInfoQueryBodyQ.targetPriceMap;
            
            let batchInfoQueryData = await postTemu("https://agentseller.temu.com/api/kiana/magnus/mms/price/bargain-no-bom/batch/info/query", batchInfoQueryBody);
            if (batchInfoQueryData.success) {
                if (batchInfoQueryData.result.priceReviewItemList && batchInfoQueryData.result.priceReviewItemList.length > 0) {
                    let itemRequests = [];
                    batchInfoQueryData.result.priceReviewItemList.forEach((priceReviewItem) => {
                        //priceReviewItem.productId
                        //priceReviewItem.skcId
                        //priceReviewItem.reviewTimes
                        //priceReviewItem.priceOrderSn//HJD2512270315606276
                        //priceReviewItem.semiHostedBindSiteNameList//关联站点
                        let bargainBodySKC = {
                            productSkcId: batchInfoQueryBodyQ.productSkcId,
                            priceOrderId: priceReviewItem.priceOrderSn.substring(3),
                            supplierResult: 2,
                            items: []
                        }
                        priceReviewItem.skuInfoList.forEach((skuInfo) => {
                            //skuInfo.productSkuId
                            //skuInfo.suggestSupplyPrice//8000,单位分
                            //parseInt(skuInfo.priceBeforeExchange)//9800.0,单位分
                            //skuInfo.spec//黑色-M
                            let targetPrice = null;
                            let resolvedPrice = resolveTargetPriceSet(targetPriceMap, skuInfo.productSkuId, skuInfo.spec, skuInfo.productPropertyList || skuInfo.skuPropertyList || []);
                            let targetPriceSet = resolvedPrice.prices;
                            if (!targetPriceSet || priceReviewItem.reviewTimes > targetPriceSet.length) {
                                logNoExeMissingPriceConfig(resolvedPrice, priceReviewItem.reviewTimes);
                            } else {
                                logNoExeResolvedPriceConfig(resolvedPrice);
                                for (let index = priceReviewItem.reviewTimes - 1; index < targetPriceSet.length; index++) {
                                    let referencePrice = Math.floor(targetPriceSet[index] * PriceMultiple);

                                    //if(index>=targetPriceSet.length-2){
                                    //    referencePrice = targetPriceSet[supplierPriceReview.times-1];
                                    //}
                                    //noExeBusinessLog("提交核价SKU：",sku.skuId,"第"+supplierPriceReview.times+"次核价",supplierPriceReview.suggestSupplyPrice,supplierPriceReview.supplyPrice,targetPriceSet[index],referencePrice,targetPrice);
                                    //noExeBusinessLog(specification, redata4.result.supplyPrice , targetPriceSet[index] , redata4.result.suggestSupplyPrice)
                                    if (parseInt(skuInfo.priceBeforeExchange) > referencePrice) {
                                        if (referencePrice >= skuInfo.suggestSupplyPrice) {
                                            targetPrice = referencePrice;
                                        } else {
                                            targetPrice = skuInfo.suggestSupplyPrice;
                                        }
                                        break;
                                    }
                                }
                                bargainBodySKC.items.push({
                                    productSkuId: skuInfo.productSkuId,
                                    price: targetPrice
                                });
                            }
                        })
                        //noExeBusinessLog(bargainBodySKC)
                        if (bargainBodySKC.items.length > 0) itemRequests.push(bargainBodySKC);
                    })

                    if (itemRequests.length > 0) {
                        bargainBody.push({ itemRequests });
                        //await postTemu("https://agentseller.temu.com/api/kiana/magnus/mms/price/bargain-no-bom/batch", {itemRequests});
                        //return;
                    }
                }
            }
        //}
            isBatchInfoQueryReturn = true;
        }
    }, 1000*2);

    setInterval(async function(){
        if(bargainBody.length>0 && isCommitingReturn){
            isCommitingReturn = false;
            totalCommitCount = bargainBody.length;
            currentCommitIndex = 0;
            //noExeBusinessLog(bargainBody[x])
            if (isSemiHosted) {
                for (let x = 0; x < totalCommitCount; x++) {
                    setTimeout(async function () {
                        //currentCommitIndex++;
                        button.textContent = '1、提交核价(' + (currentCommitIndex) + '/' + bargainBody.length + '/' + total + ')';

                        currentCommitIndex++;
                        //noExeBusinessLog(bargainBody.shift())
                        await postTemu("https://agentseller.temu.com/api/kiana/magnus/mms/price/bargain-no-bom/batch", bargainBody.shift());
                        //noExeBusinessLog("提交核价：", x, totalCommitCount)
                        if (x == totalCommitCount - 1) {
                            isCommitingReturn = true;
                        }
                    }, 1000 * 1 * x);
                }
            } else {
                for (let x = 0; x < totalCommitCount; x += BATCH_COUNT) {
                    setTimeout(async function () {
                        //currentCommitIndex++;
                        //await postTemu("https://agentseller.temu.com/api/kiana/mms/magneto/price/bargain-no-bom", bargainBody.shift());

                        let clickBody = {
                            rejectOrderIdList: [],
                            items: []
                        }
                        let y = 0;
                        for (; y < BATCH_COUNT && (x + y) < totalCommitCount; y++) {
                            currentCommitIndex++;
                            clickBody.items.push(bargainBody.shift())
                        }
                        await postTemu("https://agentseller.temu.com/api/kiana/mms/gmp/bg/magneto/api/price/re-price-review/click", clickBody);

                        button.textContent = '1、提交核价(' + (currentCommitIndex) + '/' + bargainBody.length + '/' + total + ')';
                        //noExeBusinessLog(x,y,totalCommitCount,x+y,totalCommitCount-1)
                        if (currentCommitIndex == totalCommitCount) {
                            isCommitingReturn = true;
                        }
                    }, 1000 * 7 * (x / BATCH_COUNT));
                }
            }
        } else {
            if (total <= pageSize * (page - 1) || pageSize * (page - 1) >= TOPCOUNT) {
                setTimeout(function () {
                    page = 1;
                    total = 100;
                }, 1000 * 60 * 1);//本轮查询已结束，多等待10分钟后重新开始
            }
        }
    }, 1000*5);

    async function timerFun() {
        if(bargainBody.length>=1000) return;
        
        //noExeBusinessLog("isSearchingReturn=",isSearchingReturn,",total=",total,",pageSize=",pageSize,",page=",page,",total>pageSize*(page-1)-->",(total>pageSize*(page-1)))
        if (isSearchingReturn && total > pageSize * (page - 1) && pageSize * (page - 1) < TOPCOUNT) {
            isSearchingReturn = false;

            let body = {
				removeStatus: 0,
                priceReviewStatusList: [1],//1待卖家确认、2已生效、3已作废
                secondarySelectStatusList: [7],
                supplierTodoTypeList: [],
                pageNum: page,
                pageSize: pageSize
            }
            //noExeBusinessLog(body);
            let serverData = await postTemu("https://agentseller.temu.com/api/kiana/mms/robin/searchForChainSupplier", body);
            if (!serverData.success) {
                noExeBusinessLog(serverData.errorMsg)
                isSearchingReturn = true;
                return;
            }
            //noExeBusinessLog(serverData)
            // 处理获取到的数据
            total = serverData.result.total;
            page++;

            for (let i = 0; i < serverData.result.dataList.length; i++) {
                let data = serverData.result.dataList[i];

                let brandName = getBrandName(data.productPropertyList);

                let targetPriceMap;
                if ("disney" == brandName.toLowerCase()) targetPriceMap = getConfigData.disney;
                else if ("sanrio" == brandName.toLowerCase()) targetPriceMap = getConfigData.sanrio;
                else targetPriceMap = getConfigData.normal;

                for (let j = 0; j < data.skcList.length; j++) {
                    let skc = data.skcList[j];
                    let productSkcId = skc.skcId;
                    const exists = bargainBody.some(bargain => bargain.productSkcId === productSkcId);
                    if(exists) {
                        noExeBusinessLog(`SKC(${productSkcId})核价排队中`)
                        continue;
                    }

                    for (let k = 0; k < skc.supplierPriceReviewInfoList.length; k++) {
                        let supplierPriceReview = skc.supplierPriceReviewInfoList[k];
                        //supplierPriceReview.suggestSupplyPrice//参考申报价
                        //supplierPriceReview.supplyPrice//原申报价
                        //supplierPriceReview.priceOrderId//核价订单号
                        //supplierPriceReview.times//核价次数
                        //supplierPriceReview.status:0价格申报中,1待卖家确认,2已生效,3已作废
                        if (supplierPriceReview.status != 1) {
                            continue;
                        }
                        if (supplierPriceReview.times > maxTryCount) {
                            continue;
                        }
                        if (supplierPriceReview.productSkuList.length == 0) {
                            continue;
                        }

                        let bargainBodySKC = {
                            productSkcId: productSkcId,
                            supplierResult: 2,
                            priceOrderId: supplierPriceReview.priceOrderId,
                            items: []
                        }

                        //noExeBusinessLog(skc.skcId, supplierPriceReview.status)

                        for (let t = 0; t < supplierPriceReview.productSkuList.length; t++) {
                            let sku = supplierPriceReview.productSkuList[t];
                            //sku.supplierPriceValue//上次提交的核价

                            let targetPrice = null;
                            let specification = getPropertyFromList(sku.productPropertyList);
                            let resolvedPrice = resolveTargetPriceSet(targetPriceMap, sku.skuId, specification, sku.productPropertyList);
                            let targetPriceSet = resolvedPrice.prices;
                            if (!targetPriceSet || supplierPriceReview.times > targetPriceSet.length) {
                                logNoExeMissingPriceConfig(resolvedPrice, supplierPriceReview.times);
                                continue;
                            }
                            logNoExeResolvedPriceConfig(resolvedPrice);
                            for (let index = supplierPriceReview.times - 1; index < targetPriceSet.length; index++) {
                                let referencePrice = Math.floor(targetPriceSet[index] * PriceMultiple);

                                //if(index>=targetPriceSet.length-2){
                                //    referencePrice = targetPriceSet[supplierPriceReview.times-1];
                                //}
                                //noExeBusinessLog("提交核价SKU：",sku.skuId,"第"+supplierPriceReview.times+"次核价",supplierPriceReview.suggestSupplyPrice,supplierPriceReview.supplyPrice,targetPriceSet[index],referencePrice,targetPrice);
                                //noExeBusinessLog(specification, redata4.result.supplyPrice , targetPriceSet[index] , redata4.result.suggestSupplyPrice)
                                if (supplierPriceReview.supplyPrice > referencePrice) {
                                    if (referencePrice >= supplierPriceReview.suggestSupplyPrice) {
                                        targetPrice = referencePrice;
                                    } else {
                                        targetPrice = supplierPriceReview.suggestSupplyPrice;
                                    }
                                    break;
                                }
                            }

                            if (!targetPrice) {
                                noExeBusinessLog("核价太低SKU：", sku.skuId, resolvedPrice.matchedSpec || specification,
                                    "第" + supplierPriceReview.times + "次核价",
                                    "最后报价" + (supplierPriceReview.supplyPrice / 100) + "元",
                                    "参考报价" + (supplierPriceReview.suggestSupplyPrice / 100) + "元"
                                );
                                continue;
                            }
                            //noExeBusinessLog("提交核价SKU：", sku.skuId, specification, "第" + supplierPriceReview.times + "次核价", (targetPrice / 100) + "元");

                            //卡价提交
                            bargainBodySKC.items.push({
                                productSkuId: sku.skuId,
                                price: targetPrice
                            });
                        }
                        if (bargainBodySKC.items.length > 0) bargainBody.push(bargainBodySKC);
                    }
                }

                button.textContent = '1、提交核价(' +(currentCommitIndex)+"/"+ bargainBody.length + '/' + total + ')';
            }

            button.textContent = '1、提交核价(' + (currentCommitIndex) + '/' + bargainBody.length + '/' + total + ')';

            isSearchingReturn = true;
        }
    }
    
    async function timerFunForSemi() {
        if(bargainBody.length>=1000) return;

        //noExeBusinessLog("isSearchingReturn=",isSearchingReturn,",total=",total,",pageSize=",pageSize,",page=",page,",total>pageSize*(page-1)-->",(total>pageSize*(page-1)))
        if (isSearchingReturn && total > pageSize * (page - 1) && pageSize * (page - 1) < TOPCOUNT) {
            isSearchingReturn = false;

            let body = {
                priceReviewStatusList: [1],//1待卖家确认、2已生效、3已作废
                secondarySelectStatusList: [7],
                supplierTodoTypeList: [],
                pageNum: page,
                pageSize: pageSize
            }
            //noExeBusinessLog(body);
            let serverData = await postTemu("https://agentseller.temu.com/api/kiana/mms/robin/searchForSemiSupplier", body);
            if (!serverData.success) {
                noExeBusinessLog(serverData.errorMsg)
                isSearchingReturn = true;
                return;
            }
            //noExeBusinessLog(serverData)
            // 处理获取到的数据
            total = serverData.result.total;
            page++;

            for (let i = 0; i < serverData.result.dataList.length; i++) {
                let data = serverData.result.dataList[i];

                let brandName = getBrandName(data.productPropertyList);

                let targetPriceMap;
                if ("disney" == brandName.toLowerCase()) targetPriceMap = getConfigData.disney;
                else if ("sanrio" == brandName.toLowerCase()) targetPriceMap = getConfigData.sanrio;
                else targetPriceMap = getConfigData.normal;

                for (let j = 0; j < data.skcList.length; j++) {
                    let skc = data.skcList[j];
                    let productSkcId = skc.skcId;
                    let exists = bargainBody.some(function(item){
                        return item.itemRequests.some(bargainBodySKC=>{
                            bargainBodySKC.productSkcId === productSkcId
                        })
                    });
                    if(exists) {
                        noExeBusinessLog(`SKC(${productSkcId})核价排队中`)
                        continue;
                    }
                    exists = batchInfoQueryBodyQList.some(function(item){
                        return item.productSkcId == productSkcId;
                    });
                    if(exists) {
                        noExeBusinessLog(`SKC(${productSkcId})核价排队中`)
                        continue;
                    }

                    let batchInfoQueryBody = { orderIds: [] };
                    for (let k = 0; k < skc.supplierPriceReviewInfoList.length; k++) {
                        let supplierPriceReview = skc.supplierPriceReviewInfoList[k];
                        //supplierPriceReview.suggestSupplyPrice//参考申报价
                        //supplierPriceReview.supplyPrice//原申报价
                        //supplierPriceReview.priceOrderId//核价订单号
                        //supplierPriceReview.times//核价次数
                        //supplierPriceReview.status:0价格申报中,1待卖家确认,2已生效,3已作废
                        if (supplierPriceReview.status != 1) {
                            continue;
                        }
                        if (supplierPriceReview.times > maxTryCount) {
                            continue;
                        }
                        if (supplierPriceReview.productSkuList.length == 0) {
                            continue;
                        }

                        batchInfoQueryBody.orderIds.push(supplierPriceReview.priceOrderId);
                    }//for sku
                    if (batchInfoQueryBody.orderIds.length < 1) continue;

                    batchInfoQueryBodyQList.push({targetPriceMap,productSkcId,batchInfoQueryBody});

                    // let batchInfoQueryData = await postTemu("https://agentseller.temu.com/api/kiana/magnus/mms/price/bargain-no-bom/batch/info/query", batchInfoQueryBody);
                    // if (batchInfoQueryData.error_code==40002){
                    //     noExeBusinessLog(batchInfoQueryData.error_msg);
                    //     j=data.skcList.length;
                    //     i=serverData.result.dataList.length;
                    //     break;
                    // } else if (batchInfoQueryData.success) {
                    //     if (batchInfoQueryData.result.priceReviewItemList && batchInfoQueryData.result.priceReviewItemList.length > 0) {
                    //         let itemRequests = [];
                    //         batchInfoQueryData.result.priceReviewItemList.forEach((priceReviewItem) => {
                    //             //priceReviewItem.productId
                    //             //priceReviewItem.skcId
                    //             //priceReviewItem.reviewTimes
                    //             //priceReviewItem.priceOrderSn//HJD2512270315606276
                    //             //priceReviewItem.semiHostedBindSiteNameList//关联站点
                    //             let bargainBodySKC = {
                    //                 productSkcId:productSkcId,
                    //                 priceOrderId:priceReviewItem.priceOrderSn.substring(3),
                    //                 supplierResult:2,
                    //                 items:[]
                    //             }
                    //             priceReviewItem.skuInfoList.forEach((skuInfo) => {
                    //                 //skuInfo.productSkuId
                    //                 //skuInfo.suggestSupplyPrice//8000,单位分
                    //                 //parseInt(skuInfo.priceBeforeExchange)//9800.0,单位分
                    //                 //skuInfo.spec//黑色-M
                    //                 let targetPrice = null;
                    //                 let targetPriceSet = targetPriceMap.get(skuInfo.spec);
                    //                 if (!targetPriceSet || priceReviewItem.reviewTimes > targetPriceSet.length) {
                    //                     noExeBusinessLog("缺少价格设置：", skuInfo.productSkuId, skuInfo.spec, "第" + priceReviewItem.reviewTimes + "次核价");
                    //                 } else {
                    //                     for (let index = priceReviewItem.reviewTimes - 1; index < targetPriceSet.length; index++) {
                    //                         let referencePrice = Math.floor(targetPriceSet[index] * PriceMultiple);

                    //                         //if(index>=targetPriceSet.length-2){
                    //                         //    referencePrice = targetPriceSet[supplierPriceReview.times-1];
                    //                         //}
                    //                         //noExeBusinessLog("提交核价SKU：",sku.skuId,"第"+supplierPriceReview.times+"次核价",supplierPriceReview.suggestSupplyPrice,supplierPriceReview.supplyPrice,targetPriceSet[index],referencePrice,targetPrice);
                    //                         //noExeBusinessLog(specification, redata4.result.supplyPrice , targetPriceSet[index] , redata4.result.suggestSupplyPrice)
                    //                         if (parseInt(skuInfo.priceBeforeExchange) > referencePrice) {
                    //                             if (referencePrice >= skuInfo.suggestSupplyPrice) {
                    //                                 targetPrice = referencePrice;
                    //                             } else {
                    //                                 targetPrice = skuInfo.suggestSupplyPrice;
                    //                             }
                    //                             break;
                    //                         }
                    //                     }
                    //                     bargainBodySKC.items.push({
                    //                         productSkuId: skuInfo.productSkuId,
                    //                         price: targetPrice
                    //                     });
                    //                 }
                    //             })
                    //             //noExeBusinessLog(bargainBodySKC)
                    //             if (bargainBodySKC.items.length > 0) itemRequests.push(bargainBodySKC);
                    //         })

                    //         if (itemRequests.length > 0) {
                    //             bargainBody.push({ itemRequests });
                    //             //await postTemu("https://agentseller.temu.com/api/kiana/magnus/mms/price/bargain-no-bom/batch", {itemRequests});
                    //             //return;
                    //         }
                    //     }
                    // }
                }//for skc

                button.textContent = '1、提交核价(' + (currentCommitIndex) + '/' + bargainBody.length + '/' + total + ')';
            }//for spu

            button.textContent = '1、提交核价(' + (currentCommitIndex) + '/' + bargainBody.length + '/' + total + ')';

            isSearchingReturn = true;
        }
    }

    function resolveTargetPriceSet(targetPriceMap, skuId, rawSpec, propertyList) {
        const availableSpecs = Array.from(targetPriceMap.keys());
        const pageSpec = getNoExePageSpecBySkuId(skuId);
        const propertySpec = getPropertyFromList(propertyList);
        const candidates = [
            { spec: rawSpec, method: "接口规格" },
            { spec: pageSpec, method: "页面SKU属性集" },
            { spec: propertySpec, method: "接口属性扩展" }
        ];

        for (let i = 0; i < candidates.length; i++) {
            const match = findNoExeConfigSpec(targetPriceMap, candidates[i].spec, false);
            if (match) {
                return buildNoExePriceResolveResult(targetPriceMap, skuId, rawSpec, pageSpec, propertySpec, availableSpecs, candidates[i].method, match.key, match.ambiguous);
            }
        }

        for (let i = 0; i < candidates.length; i++) {
            const match = findNoExeConfigSpec(targetPriceMap, candidates[i].spec, true);
            if (match && (!match.ambiguous || !match.ambiguous.length)) {
                return buildNoExePriceResolveResult(targetPriceMap, skuId, rawSpec, pageSpec, propertySpec, availableSpecs, candidates[i].method + "标准化", match.key, match.ambiguous);
            }
            if (match && match.ambiguous && match.ambiguous.length) {
                return buildNoExePriceResolveResult(targetPriceMap, skuId, rawSpec, pageSpec, propertySpec, availableSpecs, candidates[i].method + "不唯一", "", match.ambiguous);
            }
        }

        return buildNoExePriceResolveResult(targetPriceMap, skuId, rawSpec, pageSpec, propertySpec, availableSpecs, "未匹配", "", []);
    }

    function buildNoExePriceResolveResult(targetPriceMap, skuId, rawSpec, pageSpec, propertySpec, availableSpecs, method, matchedSpec, ambiguous) {
        return {
            skuId: skuId,
            rawSpec: normalizeNoExeLogValue(rawSpec),
            pageSpec: normalizeNoExeLogValue(pageSpec),
            propertySpec: normalizeNoExeLogValue(propertySpec),
            method: method,
            matchedSpec: matchedSpec || "",
            prices: matchedSpec ? targetPriceMap.get(matchedSpec) : null,
            availableSpecs: availableSpecs,
            ambiguousSpecs: ambiguous || []
        };
    }

    function findNoExeConfigSpec(targetPriceMap, spec, allowUniquePrefix) {
        const text = normalizeNoExeLogValue(spec);
        if (!text) return null;
        if (targetPriceMap.has(text)) return { key: text, ambiguous: [] };

        const normalized = normalizeNoExeSpecKey(text);
        if (!normalized) return null;

        const exactMatches = Array.from(targetPriceMap.keys()).filter(function(key) {
            return normalizeNoExeSpecKey(key) === normalized;
        });
        if (exactMatches.length === 1) return { key: exactMatches[0], ambiguous: [] };
        if (exactMatches.length > 1) return { key: "", ambiguous: exactMatches };

        const unorderedKey = normalizeNoExeSpecUnorderedKey(text);
        if (unorderedKey) {
            const unorderedMatches = Array.from(targetPriceMap.keys()).filter(function(key) {
                return normalizeNoExeSpecUnorderedKey(key) === unorderedKey;
            });
            if (unorderedMatches.length === 1) return { key: unorderedMatches[0], ambiguous: [] };
            if (unorderedMatches.length > 1) return { key: "", ambiguous: unorderedMatches };
        }

        if (!allowUniquePrefix) return null;

        const prefixMatches = Array.from(targetPriceMap.keys()).filter(function(key) {
            const keyParts = normalizeNoExeSpecKey(key).split("-");
            return keyParts.length > 1 && keyParts[0] === normalized;
        });
        if (prefixMatches.length === 1) return { key: prefixMatches[0], ambiguous: [] };
        if (prefixMatches.length > 1) return { key: "", ambiguous: prefixMatches };
        return null;
    }

    function logNoExeResolvedPriceConfig(resolveInfo) {
        if (!resolveInfo || !resolveInfo.prices || resolveInfo.method === "接口规格") return;
        noExeBusinessLog("规格补全匹配：", resolveInfo.skuId, "接口规格=" + (resolveInfo.rawSpec || "空"), "页面规格=" + (resolveInfo.pageSpec || "空"), "匹配配置=" + resolveInfo.matchedSpec, "方式=" + resolveInfo.method);
    }

    function logNoExeMissingPriceConfig(resolveInfo, reviewTimes) {
        const available = (resolveInfo.availableSpecs || []).slice(0, 30).join(" / ");
        const ambiguous = (resolveInfo.ambiguousSpecs || []).join(" / ");
        noExeBusinessLog(
            "缺少价格设置：",
            resolveInfo.skuId,
            "接口规格=" + (resolveInfo.rawSpec || "空"),
            "页面规格=" + (resolveInfo.pageSpec || "空"),
            "属性规格=" + (resolveInfo.propertySpec || "空"),
            "第" + reviewTimes + "次核价",
            ambiguous ? "不唯一=" + ambiguous : "",
            available ? "可用规格=" + available : "可用规格=空"
        );
    }

    function getNoExePageSpecBySkuId(skuId) {
        const id = normalizeNoExeLogValue(skuId);
        if (!id) return "";
        if (!noExePageSkuSpecCache) noExePageSkuSpecCache = buildNoExePageSkuSpecCache();
        if (!noExePageSkuSpecCache.has(id)) noExePageSkuSpecCache = buildNoExePageSkuSpecCache();
        return noExePageSkuSpecCache.get(id) || "";
    }

    function buildNoExePageSkuSpecCache() {
        const cache = new Map();
        const text = document.body && document.body.innerText ? document.body.innerText : "";
        const lines = text.split(/\r?\n/).map(function(line) {
            return line.trim();
        }).filter(Boolean);

        for (let i = 0; i < lines.length; i++) {
            const ids = lines[i].match(/\b\d{8,}\b/g);
            if (!ids || /^货号[:：]/.test(lines[i])) continue;
            for (let idIndex = 0; idIndex < ids.length; idIndex++) {
                const spec = findNoExeNextPageSpecLine(lines, i + 1);
                if (spec && !cache.has(ids[idIndex])) cache.set(ids[idIndex], spec);
            }
        }
        return cache;
    }

    function findNoExeNextPageSpecLine(lines, startIndex) {
        for (let i = startIndex; i < Math.min(lines.length, startIndex + 5); i++) {
            const line = lines[i];
            if (!line) continue;
            if (/^\d{8,}$/.test(line)) continue;
            if (/^货号[:：]/.test(line)) continue;
            if (/SKU属性集|商品信息|审版|价格|收起|展开|复制/.test(line)) continue;
            if (line.length > 80) continue;
            if (!isNoExePageSpecLine(line)) continue;
            return line;
        }
        return "";
    }

    function isNoExePageSpecLine(line) {
        return /[-－—–]/.test(line) || /\d+(?:\.\d+)?\s*(ml|毫升|l|升|g|克|kg|千克|cm|厘米|mm|毫米|oz|pcs?|件|个|只|套)/i.test(line);
    }

    function getPropertyFromList(productPropertyList) {
        productPropertyList = Array.isArray(productPropertyList) ? productPropertyList : [];
        const orderedNames = ["颜色", "Color", "Colour", "容量", "净含量", "含量", "规格", "型号", "尺寸", "尺码", "Size", "风格", "款式", "Style"];
        const parts = [];

        orderedNames.forEach(function(name) {
            for (let i = 0; i < productPropertyList.length; i++) {
                const item = productPropertyList[i] || {};
                if (String(item.name || "").toLowerCase() === String(name).toLowerCase()) {
                    pushNoExeSpecPart(parts, item.value);
                }
            }
        });

        return parts.join("-");
    }

    function pushNoExeSpecPart(parts, value) {
        const text = normalizeNoExeLogValue(value);
        if (text && parts.indexOf(text) < 0) parts.push(text);
    }

    function normalizeNoExeSpecKey(value) {
        return normalizeNoExeLogValue(value)
            .replace(/[－—–]/g, "-")
            .replace(/\s*-\s*/g, "-")
            .replace(/\s+/g, "")
            .toLowerCase();
    }

    function normalizeNoExeSpecUnorderedKey(value) {
        const parts = normalizeNoExeSpecKey(value).split("-").filter(Boolean);
        if (parts.length < 2) return "";
        return parts.sort().join("-");
    }

    function normalizeNoExeLogValue(value) {
        return String(value === undefined || value === null ? "" : value).trim();
    }

    function getBrandName(productPropertyList) {
        for (let i = 0; i < productPropertyList.length; i++) {
            if (productPropertyList[i].name == "品牌名") {
                return productPropertyList[i].value;
            }
        }
        return "";
    }
})();
