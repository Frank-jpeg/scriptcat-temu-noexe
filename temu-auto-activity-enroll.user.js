// ==UserScript==
// @name         TEMU营销活动自动报名（SKU底价+实时进度）
// @namespace    https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @version      1.0.1
// @description  TEMU 卖家中心营销活动自动报名（全托管接口版）：按 SKU 规格配置底价防亏钱、默认跳过清仓活动（可选）、支持仅扫描预览/手动执行/定时巡航、可视化实时进度与明细面板，全程同源 XHR 兼容佳同插件
// @author       Frank-jpeg
// @match        https://agentseller.temu.com/activity/marketing-activity*
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// @noframes
// @homepageURL  https://github.com/Frank-jpeg/scriptcat-temu-noexe
// @supportURL   https://github.com/Frank-jpeg/scriptcat-temu-noexe/issues
// @updateURL    https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-auto-activity-enroll.user.js
// @downloadURL  https://raw.githubusercontent.com/Frank-jpeg/scriptcat-temu-noexe/main/temu-auto-activity-enroll.user.js
// ==/UserScript==

(function () {
  'use strict';

  const SCRIPT_VERSION = '1.0.1';
  const STORAGE_PREFIX = 'temu_auto_activity_enroll_v1:';
  const GLOBAL_STORAGE_KEY = 'temu_auto_activity_enroll_v1:global';

  const API = {
    ACTIVITY_LIST: '/api/kiana/gamblers/marketing/enroll/activity/list',
    THEMATIC_LIST: '/api/kiana/gamblers/marketing/enroll/activity/thematic/list',
    ACTIVITY_DETAIL: '/api/kiana/gamblers/marketing/enroll/activity/detail',
    SCROLL_MATCH: '/api/kiana/gamblers/marketing/enroll/scroll/match',
    SUBMIT: '/api/kiana/gamblers/marketing/enroll/submit',
  };

  const ACTIVITY_TYPE_META = [
    { type: 5, name: '官方大促', thematic: false, clearance: false, discountMode: false, needSession: true },
    { type: 13, name: '大促进阶', thematic: true, clearance: false, discountMode: false, needSession: false },
    { type: 1, name: '限时秒杀', thematic: false, clearance: false, discountMode: false, needSession: false },
    { type: 101, name: '秒杀进阶', thematic: true, clearance: false, discountMode: false, needSession: false },
    { type: 51, name: '跨店满减', thematic: true, clearance: false, discountMode: true, needSession: false },
    { type: 52, name: '个性化折扣', thematic: true, clearance: false, discountMode: true, needSession: false },
    { type: 53, name: '促销活动加补', thematic: true, clearance: false, discountMode: true, needSession: false },
    { type: 32, name: '超级万人团', thematic: false, clearance: false, discountMode: false, needSession: true },
    { type: 31, name: '团购活动', thematic: false, clearance: false, discountMode: false, needSession: false },
    { type: 27, name: '清仓甩卖', thematic: false, clearance: true, discountMode: false, needSession: false },
    { type: 127, name: '清仓进阶', thematic: true, clearance: true, discountMode: false, needSession: false },
  ];

  const ACTIVITY_META_MAP = new Map(ACTIVITY_TYPE_META.map((item) => [item.type, item]));
  const CLEARANCE_TYPES = new Set([27, 127]);
  const DISCOUNT_TYPES = new Set([51, 52, 53]);
  const SESSION_REQUIRED_TYPES = new Set([5, 32]);

  const DEFAULT_SKU_RULES = [
    { scope: '', sku: '16in/40cm', floorPrice: 16 },
    { scope: '', sku: '18in/45cm', floorPrice: 17 },
    { scope: '', sku: '20in/50cm', floorPrice: 19 },
    { scope: '', sku: '24in/60cm', floorPrice: 25 },
  ];

  const DEFAULT_CONFIG = {
    enabledTypes: [5, 13, 1, 101, 51, 52, 53, 32, 31],
    allowClearance: false,
    compareMode: 'gte', // 'gte' (>= 底价) | 'gt' (> 底价)
    minDiscountThreshold: 0, // 0 = 不限；如 60 代表 >= 6折
    minSiteCount: 1, // 最低站点数
    excludeKeywords: '', // 活动名或商品名排除关键词，逗号/换行分隔
    skipTieredActivity: false, // false 时按阶梯最低档折后价校验底价
    minActivityStock: 0, // 0 = 采用官方要求 targetActivityStock
    maxActivityStock: 0, // 0 = 不限制，>0 时要求库存超过该值则跳过
    requireCnyOnly: true, // 非 CNY 币种跳过防误判
    batchSize: 15, // 单次 submit 商品数
    requestDelayMs: 1800, // 请求间隔 ms
    maxPagesPerActivity: 40, // 单个活动最多扫描页数
    manualRounds: 1, // 手动执行轮次
    autoCruiseEnabled: false, // 定时巡航开关
    cruiseIntervalHours: 6, // 定时巡航间隔（小时）
    rules: DEFAULT_SKU_RULES.map((r) => ({ ...r })),
  };

  function normalizeText(value) {
    return String(value == null ? '' : value).trim();
  }

  function normalizeKey(value) {
    return normalizeText(value).toLowerCase();
  }

  function roundYuan(value) {
    return Math.round(Number(value) * 100) / 100;
  }

  function centsToYuan(cents) {
    const num = Number(cents);
    if (!Number.isFinite(num)) return null;
    return roundYuan(num / 100);
  }

  function formatYuan(yuan) {
    if (yuan == null || !Number.isFinite(Number(yuan))) return '-';
    return '¥' + Number(yuan).toFixed(2);
  }

  function parseKeywords(raw) {
    return String(raw || '')
      .split(/[\n,，;；]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }

  function sanitizeRule(rule) {
    if (!rule || typeof rule !== 'object') return null;
    const scope = normalizeText(rule.scope || '');
    const sku = normalizeText(rule.sku || '');
    const floorPrice = Number(rule.floorPrice);
    if (!sku || !Number.isFinite(floorPrice) || floorPrice <= 0) return null;
    return { scope, sku, floorPrice: roundYuan(floorPrice) };
  }

  function parseRulesText(text) {
    const lines = String(text || '').split(/\r?\n/);
    const rules = [];
    const errors = [];
    lines.forEach((rawLine, idx) => {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) return;
      const parts = line.split(/[|｜]/).map((p) => p.trim());
      if (parts.length === 2) {
        const parsed = sanitizeRule({ scope: '', sku: parts[0], floorPrice: parts[1] });
        if (parsed) rules.push(parsed);
        else errors.push(`第 ${idx + 1} 行格式无效：${line}`);
      } else if (parts.length === 3) {
        const parsed = sanitizeRule({ scope: parts[0], sku: parts[1], floorPrice: parts[2] });
        if (parsed) rules.push(parsed);
        else errors.push(`第 ${idx + 1} 行格式无效：${line}`);
      } else {
        errors.push(`第 ${idx + 1} 行段数无效（需 2 段“规格|底价”或 3 段“商品限定|规格|底价”）：${line}`);
      }
    });
    return { rules, errors };
  }

  function rulesToText(rules) {
    return (Array.isArray(rules) ? rules : [])
      .map(sanitizeRule)
      .filter(Boolean)
      .map((r) => (r.scope ? `${r.scope}|${r.sku}|${r.floorPrice}` : `${r.sku}|${r.floorPrice}`))
      .join('\n');
  }

  function extractSkuSpecCandidates(sku) {
    const props = (sku && sku.properties && typeof sku.properties === 'object') ? sku.properties : {};
    const values = Object.values(props).map((v) => normalizeText(v)).filter(Boolean);
    const joinedDash = values.join('-');
    const joinedSpace = values.join(' ');
    const display = joinedDash || normalizeText(sku && (sku.spec || sku.skuName || sku.extCode)) || String(sku && sku.skuId || '');
    const candidates = [];
    const seen = new Set();
    [joinedDash, joinedSpace, ...values].forEach((item) => {
      const k = normalizeKey(item);
      if (k && !seen.has(k)) {
        seen.add(k);
        candidates.push(item);
      }
    });
    return { display, values, candidates };
  }

  function productMatchesScope(product, sku, scope) {
    const key = normalizeKey(scope);
    if (!key) return true;
    const haystacks = [
      String(product && product.productId || ''),
      String(product && product.productName || ''),
      String(sku && sku.extCode || ''),
      String(sku && sku.skuId || ''),
    ].map(normalizeKey);
    return haystacks.some((h) => h && (h === key || h.includes(key)));
  }

  function matchSkuFloorRule(product, sku, rules) {
    const list = (Array.isArray(rules) ? rules : []).map(sanitizeRule).filter(Boolean);
    const specInfo = extractSkuSpecCandidates(sku);
    const lowerCandidates = specInfo.candidates.map(normalizeKey);

    let best = null;
    for (const rule of list) {
      const hasScope = Boolean(rule.scope);
      if (hasScope && !productMatchesScope(product, sku, rule.scope)) continue;

      const ruleSkuKey = normalizeKey(rule.sku);
      if (!ruleSkuKey) continue;

      let matchType = 0; // 2 = exact, 1 = substring
      for (const cand of lowerCandidates) {
        if (cand === ruleSkuKey) {
          matchType = 2;
          break;
        }
        if (cand.includes(ruleSkuKey)) {
          matchType = Math.max(matchType, 1);
        }
      }
      if (!matchType) continue;

      const score = (hasScope ? 100000 : 0) + (matchType === 2 ? 10000 : 0) + ruleSkuKey.length;
      if (!best || score > best.score) {
        best = {
          rule,
          score,
          matchType: matchType === 2 ? 'exact' : 'substring',
          specDisplay: specInfo.display,
        };
      }
    }
    return best;
  }

  function isClearanceActivity(activity) {
    const type = Number(activity && activity.activityType);
    if (CLEARANCE_TYPES.has(type)) return true;
    const name = `${activity && activity.activityName || ''} ${activity && activity.activityThematicName || ''}`;
    return name.includes('清仓');
  }

  function shouldScanActivity(activity, config) {
    const type = Number(activity && activity.activityType);
    const name = normalizeText(activity && (activity.activityThematicName || activity.activityName)) || `类型${type}`;
    const clearance = isClearanceActivity(activity);
    if (clearance && !config.allowClearance) {
      return { ok: false, reason: '清仓活动默认跳过' };
    }
    const enabledSet = new Set((config.enabledTypes || []).map(Number));
    if (!enabledSet.has(type)) {
      return { ok: false, reason: `未勾选活动类型(${type})` };
    }
    const minDiscount = Number(config.minDiscountThreshold || 0);
    const discountThreshold = Number(activity && activity.discountThreshold);
    if (minDiscount > 0 && Number.isFinite(discountThreshold) && discountThreshold > 0 && discountThreshold < minDiscount) {
      return { ok: false, reason: `活动折扣门槛(${discountThreshold})低于下限(${minDiscount})` };
    }
    const sites = Array.isArray(activity && activity.sites) ? activity.sites : null;
    const minSiteCount = Number(config.minSiteCount || 0);
    if (minSiteCount > 1 && sites && sites.length > 0 && sites.length < minSiteCount) {
      return { ok: false, reason: `覆盖站点数(${sites.length})少于要求(${minSiteCount})` };
    }
    const excludeKws = parseKeywords(config.excludeKeywords);
    const lowerName = name.toLowerCase();
    for (const kw of excludeKws) {
      if (lowerName.includes(kw)) {
        return { ok: false, reason: `命中排除关键词「${kw}」` };
      }
    }
    return { ok: true, reason: '' };
  }

  function computeTieredPricesCents(basePriceCents, tieredThreshold) {
    if (!tieredThreshold || !tieredThreshold.openTier) return null;
    const base = Number(basePriceCents);
    if (!Number.isFinite(base) || base <= 0) return null;
    const d2 = Number(tieredThreshold.secondTierDiscount);
    const d3 = Number(tieredThreshold.thirdTierDiscount);
    const secondTier = Number.isFinite(d2) && d2 > 0 ? Math.max(Math.floor((base * d2) / 100), 1) : undefined;
    const thirdTier = Number.isFinite(d3) && d3 > 0 ? Math.max(Math.floor((base * d3) / 100), 1) : undefined;
    if (secondTier == null && thirdTier == null) return null;
    return { secondTier, thirdTier };
  }

  function computePriceAndDiscount(item, activityType, tieredThreshold) {
    const dailyPrice = Number(item && item.dailyPrice);
    const suggestPrice = item && item.suggestActivityPrice != null ? Number(item.suggestActivityPrice) : null;
    const suggestDiscount = item && item.suggestActivityDiscount != null ? Number(item.suggestActivityDiscount) : null;
    const isDiscountType = DISCOUNT_TYPES.has(Number(activityType)) || (suggestPrice == null && suggestDiscount != null);

    if (isDiscountType) {
      if (!Number.isFinite(suggestDiscount) || suggestDiscount <= 0) {
        return { valid: false, reason: '缺少参考折扣 suggestActivityDiscount' };
      }
      if (!Number.isFinite(dailyPrice) || dailyPrice <= 0) {
        return { valid: false, reason: '缺少日常价 dailyPrice，无法核算折后价' };
      }
      const effectiveCents = Math.max(Math.floor((dailyPrice * suggestDiscount) / 100), 1);
      return {
        valid: true,
        mode: 'discount',
        dailyPriceCents: dailyPrice,
        submitPriceCents: undefined,
        submitDiscount: suggestDiscount,
        effectivePriceCents: effectiveCents,
        effectiveDiscount: suggestDiscount,
        tieredActivityPrice: undefined,
      };
    }

    if (!Number.isFinite(suggestPrice) || suggestPrice <= 0) {
      return { valid: false, reason: '缺少参考活动价 suggestActivityPrice' };
    }
    const tiered = computeTieredPricesCents(suggestPrice, tieredThreshold);
    const minCents = tiered
      ? Math.min(suggestPrice, tiered.secondTier || suggestPrice, tiered.thirdTier || suggestPrice)
      : suggestPrice;
    const effectiveDiscount = Number.isFinite(dailyPrice) && dailyPrice > 0
      ? Math.round((minCents / dailyPrice) * 1000) / 10
      : null;

    return {
      valid: true,
      mode: 'price',
      dailyPriceCents: Number.isFinite(dailyPrice) ? dailyPrice : null,
      submitPriceCents: suggestPrice,
      submitDiscount: undefined,
      effectivePriceCents: minCents,
      effectiveDiscount,
      tieredActivityPrice: tiered || undefined,
    };
  }

  function passesFloor(effectiveYuan, floorYuan, compareMode) {
    if (effectiveYuan == null || floorYuan == null) return false;
    const diff = roundYuan(effectiveYuan - floorYuan);
    return compareMode === 'gt' ? diff > 0 : diff >= 0;
  }

  function evaluateProductForActivity(product, activityCtx, config) {
    const activityType = Number(activityCtx && activityCtx.activityType);
    const tieredThreshold = activityCtx && activityCtx.tieredThreshold;
    const productId = product && product.productId;
    const productName = normalizeText(product && product.productName) || `SPU ${productId}`;

    if (config.skipTieredActivity && tieredThreshold && tieredThreshold.openTier) {
      return { eligible: false, productId, productName, reason: '活动含阶梯折上折，已配置跳过', skuDetails: [] };
    }

    const excludeKws = parseKeywords(config.excludeKeywords);
    const lowerTitle = productName.toLowerCase();
    for (const kw of excludeKws) {
      if (lowerTitle.includes(kw)) {
        return { eligible: false, productId, productName, reason: `商品标题命中排除关键词「${kw}」`, skuDetails: [] };
      }
    }

    const rawStock = Number(product && (product.targetActivityStock ?? product.suggestActivityStock ?? 0));
    const minStockCfg = Number(config.minActivityStock || 0);
    const maxStockCfg = Number(config.maxActivityStock || 0);
    const activityStock = Math.max(Number.isFinite(rawStock) && rawStock > 0 ? Math.ceil(rawStock) : 1, minStockCfg > 0 ? Math.ceil(minStockCfg) : 0);
    if (maxStockCfg > 0 && activityStock > maxStockCfg) {
      return {
        eligible: false,
        productId,
        productName,
        reason: `要求活动库存(${activityStock})超过上限(${maxStockCfg})`,
        skuDetails: [],
      };
    }

    const skcList = Array.isArray(product && product.skcList) ? product.skcList : [];
    if (!skcList.length) {
      return { eligible: false, productId, productName, reason: '商品缺少 skcList 数据', skuDetails: [] };
    }

    const isApparel = Boolean(product && product.isApparel);
    const compareMode = config.compareMode === 'gt' ? 'gt' : 'gte';
    const minDiscount = Number(config.minDiscountThreshold || 0);
    const skuDetails = [];
    const submitSkcList = [];
    const rejectReasons = [];

    for (const skc of skcList) {
      const skus = Array.isArray(skc && skc.skuList) ? skc.skuList : [];
      if (!skus.length) {
        rejectReasons.push(`SKC ${skc && skc.skcId} 无 SKU`);
        continue;
      }

      if (isApparel) {
        const skcCurrency = normalizeText(skc.currency || (skus[0] && skus[0].currency) || product.currency || 'CNY').toUpperCase();
        if (config.requireCnyOnly && skcCurrency && skcCurrency !== 'CNY') {
          rejectReasons.push(`SKC ${skc.skcId} 币种为 ${skcCurrency}（非 CNY 跳过）`);
          continue;
        }
        const calc = computePriceAndDiscount(skc, activityType, tieredThreshold);
        if (!calc.valid) {
          rejectReasons.push(`SKC ${skc.skcId} ${calc.reason}`);
          continue;
        }
        const effectiveYuan = centsToYuan(calc.effectivePriceCents);
        const dailyYuan = centsToYuan(calc.dailyPriceCents);

        let highestFloor = null;
        const specNames = [];
        for (const sku of skus) {
          const hit = matchSkuFloorRule(product, sku, config.rules);
          const specName = extractSkuSpecCandidates(sku).display;
          specNames.push(specName);
          if (!hit) {
            rejectReasons.push(`服饰规格「${specName}」未匹配到底价规则`);
          } else if (highestFloor == null || hit.rule.floorPrice > highestFloor) {
            highestFloor = hit.rule.floorPrice;
          }
        }
        if (highestFloor != null) {
          if (!passesFloor(effectiveYuan, highestFloor, compareMode)) {
            rejectReasons.push(`服饰SKC(${specNames.join('/')}) 活动价 ${formatYuan(effectiveYuan)} 低于底价 ${formatYuan(highestFloor)}`);
          } else if (minDiscount > 0 && calc.effectiveDiscount != null && calc.effectiveDiscount < minDiscount) {
            rejectReasons.push(`服饰SKC 实算折扣 ${calc.effectiveDiscount}% < 下限 ${minDiscount}%`);
          }
        }
        skuDetails.push({
          skuId: skc.skcId,
          spec: specNames.join('/'),
          dailyYuan,
          effectiveYuan,
          floorYuan: highestFloor,
          discount: calc.effectiveDiscount,
          passed: rejectReasons.length === 0,
        });

        const skcPayload = {
          skcId: skc.skcId,
          skuList: skus.map((sku) => ({ skuId: sku.skuId })),
        };
        if (calc.submitPriceCents !== undefined) skcPayload.activityPrice = calc.submitPriceCents;
        if (calc.submitDiscount !== undefined) skcPayload.activityDiscount = calc.submitDiscount;
        if (calc.tieredActivityPrice !== undefined) skcPayload.tieredActivityPrice = calc.tieredActivityPrice;
        submitSkcList.push(skcPayload);
        continue;
      }

      const submitSkuList = [];
      for (const sku of skus) {
        const specInfo = extractSkuSpecCandidates(sku);
        const skuCurrency = normalizeText(sku.currency || product.currency || 'CNY').toUpperCase();
        if (config.requireCnyOnly && skuCurrency && skuCurrency !== 'CNY') {
          rejectReasons.push(`规格「${specInfo.display}」币种 ${skuCurrency} 非 CNY`);
          skuDetails.push({ skuId: sku.skuId, spec: specInfo.display, dailyYuan: null, effectiveYuan: null, floorYuan: null, discount: null, passed: false });
          continue;
        }
        for (const kw of excludeKws) {
          if (normalizeKey(sku.extCode).includes(kw)) {
            rejectReasons.push(`货号「${sku.extCode}」命中排除关键词「${kw}」`);
          }
        }

        const calc = computePriceAndDiscount(sku, activityType, tieredThreshold);
        if (!calc.valid) {
          rejectReasons.push(`规格「${specInfo.display}」${calc.reason}`);
          skuDetails.push({ skuId: sku.skuId, spec: specInfo.display, dailyYuan: null, effectiveYuan: null, floorYuan: null, discount: null, passed: false });
          continue;
        }

        const dailyYuan = centsToYuan(calc.dailyPriceCents);
        const effectiveYuan = centsToYuan(calc.effectivePriceCents);
        const hit = matchSkuFloorRule(product, sku, config.rules);
        if (!hit) {
          rejectReasons.push(`规格「${specInfo.display}」未配置底价（防亏钱跳过）`);
          skuDetails.push({ skuId: sku.skuId, spec: specInfo.display, dailyYuan, effectiveYuan, floorYuan: null, discount: calc.effectiveDiscount, passed: false });
          continue;
        }

        const floorYuan = hit.rule.floorPrice;
        const priceOk = passesFloor(effectiveYuan, floorYuan, compareMode);
        const discountOk = !(minDiscount > 0 && calc.effectiveDiscount != null && calc.effectiveDiscount < minDiscount);
        if (!priceOk) {
          const op = compareMode === 'gt' ? '<=' : '<';
          rejectReasons.push(`规格「${specInfo.display}」活动价 ${formatYuan(effectiveYuan)} ${op} 底价 ${formatYuan(floorYuan)}`);
        } else if (!discountOk) {
          rejectReasons.push(`规格「${specInfo.display}」实算折扣 ${calc.effectiveDiscount}% < 下限 ${minDiscount}%`);
        }

        skuDetails.push({
          skuId: sku.skuId,
          spec: specInfo.display,
          dailyYuan,
          effectiveYuan,
          floorYuan,
          discount: calc.effectiveDiscount,
          passed: priceOk && discountOk,
        });

        const skuPayload = { skuId: sku.skuId };
        if (calc.submitPriceCents !== undefined) skuPayload.activityPrice = calc.submitPriceCents;
        if (calc.submitDiscount !== undefined) skuPayload.activityDiscount = calc.submitDiscount;
        if (calc.tieredActivityPrice !== undefined) skuPayload.tieredActivityPrice = calc.tieredActivityPrice;
        submitSkuList.push(skuPayload);
      }

      submitSkcList.push({ skcId: skc.skcId, skuList: submitSkuList });
    }

    if (rejectReasons.length > 0) {
      return {
        eligible: false,
        productId,
        productName,
        activityStock,
        reason: rejectReasons.slice(0, 2).join('；') + (rejectReasons.length > 2 ? ` 等${rejectReasons.length}项` : ''),
        skuDetails,
      };
    }

    const needSession = SESSION_REQUIRED_TYPES.has(activityType);
    const suggestSessions = Array.isArray(product && product.suggestEnrollSessionIdList)
      ? product.suggestEnrollSessionIdList.filter((id) => id != null)
      : [];
    if (needSession && suggestSessions.length === 0) {
      return {
        eligible: false,
        productId,
        productName,
        activityStock,
        reason: '该活动需要场次 sessionIds，但商品无推荐场次',
        skuDetails,
      };
    }

    const payload = {
      productId,
      activityStock,
      skcList: submitSkcList,
    };
    if (needSession || suggestSessions.length > 0) {
      payload.sessionIds = suggestSessions;
    }

    return {
      eligible: true,
      productId,
      productName,
      activityStock,
      reason: '全部 SKU 满足底价',
      skuDetails,
      payload,
    };
  }

  function buildSubmitRequestBody(activityCtx, productPayloads) {
    const body = {
      activityType: Number(activityCtx.activityType),
      productList: productPayloads,
    };
    if (activityCtx.activityThematicId) {
      body.activityThematicId = Number(activityCtx.activityThematicId);
    }
    return body;
  }

  function normalizeActivityQueue(actListRes, thematicListRes) {
    const items = [];
    const seen = new Set();

    const addItem = (item) => {
      const type = Number(item && item.activityType);
      if (!Number.isFinite(type)) return;
      const thematicId = item.activityThematicId ? Number(item.activityThematicId) : null;
      const key = `${type}:${thematicId || 0}`;
      if (seen.has(key)) return;
      seen.add(key);
      const meta = ACTIVITY_META_MAP.get(type);
      items.push({
        key,
        activityType: type,
        activityName: normalizeText(item.activityName || (meta && meta.name) || `类型${type}`),
        activityThematicId: thematicId,
        activityThematicName: normalizeText(item.activityThematicName || item.activityName || (meta && meta.name) || `类型${type}`),
        discountThreshold: item.discountThreshold != null ? Number(item.discountThreshold) : null,
        stockThreshold: item.stockThreshold != null ? Number(item.stockThreshold) : null,
        sites: Array.isArray(item.sites) ? item.sites : null,
        sessionAssignType: item.sessionAssignType != null ? Number(item.sessionAssignType) : null,
      });
    };

    const actList = (actListRes && actListRes.result && actListRes.result.activityList) || [];
    for (const act of actList) {
      const thematics = Array.isArray(act.thematicList) ? act.thematicList : [];
      if (thematics.length > 0) {
        for (const th of thematics) {
          addItem({
            ...th,
            activityType: th.activityType ?? act.activityType,
            activityName: act.activityName,
          });
        }
      } else {
        const meta = ACTIVITY_META_MAP.get(Number(act.activityType));
        if (!meta || !meta.thematic) {
          addItem(act);
        }
      }
    }

    const thematicList = (thematicListRes && thematicListRes.result && thematicListRes.result.activityThematicList) || [];
    for (const th of thematicList) {
      addItem(th);
    }

    return items;
  }

  function collectNewSkuSpecsFromProducts(products, existingRules) {
    const existingSet = new Set((existingRules || []).map((r) => normalizeKey(r && r.sku)).filter(Boolean));
    const found = [];
    const seen = new Set();
    for (const product of products || []) {
      for (const skc of product.skcList || []) {
        for (const sku of skc.skuList || []) {
          const spec = extractSkuSpecCandidates(sku).display;
          const key = normalizeKey(spec);
          if (!key || existingSet.has(key) || seen.has(key)) continue;
          seen.add(key);
          found.push({
            spec,
            sampleDailyYuan: centsToYuan(sku.dailyPrice),
          });
        }
      }
    }
    return found;
  }

  function isRateLimitError(res, httpStatus) {
    if (httpStatus === 429 || httpStatus === 408) return true;
    const code = Number(res && res.errorCode);
    const msg = String(res && res.errorMsg || '');
    return code === 2000000 || /太快|频繁|限流|稍后再试/i.test(msg);
  }

  function isAuthOrFatalError(res, httpStatus) {
    if (httpStatus === 401 || httpStatus === 403) return true;
    const msg = String(res && res.errorMsg || '');
    return /登录|未授权|无权限|认证|session/i.test(msg);
  }

  function sanitizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const validTypes = new Set(ACTIVITY_TYPE_META.map((m) => m.type));
    const enabledTypes = Array.isArray(src.enabledTypes)
      ? [...new Set(src.enabledTypes.map(Number).filter((t) => validTypes.has(t)))]
      : DEFAULT_CONFIG.enabledTypes.slice();
    const allowClearance = Boolean(src.allowClearance);
    const rules = Array.isArray(src.rules)
      ? src.rules.map(sanitizeRule).filter(Boolean)
      : DEFAULT_CONFIG.rules.map((r) => ({ ...r }));

    return {
      enabledTypes,
      allowClearance,
      compareMode: src.compareMode === 'gt' ? 'gt' : 'gte',
      minDiscountThreshold: Math.max(0, Math.min(99, Number(src.minDiscountThreshold) || 0)),
      minSiteCount: Math.max(1, Math.min(100, Number(src.minSiteCount) || 1)),
      excludeKeywords: String(src.excludeKeywords || ''),
      skipTieredActivity: Boolean(src.skipTieredActivity),
      minActivityStock: Math.max(0, Math.floor(Number(src.minActivityStock) || 0)),
      maxActivityStock: Math.max(0, Math.floor(Number(src.maxActivityStock) || 0)),
      requireCnyOnly: src.requireCnyOnly !== false,
      batchSize: Math.max(1, Math.min(50, Math.floor(Number(src.batchSize) || 15))),
      requestDelayMs: Math.max(600, Math.min(20000, Math.floor(Number(src.requestDelayMs) || 1800))),
      maxPagesPerActivity: Math.max(1, Math.min(200, Math.floor(Number(src.maxPagesPerActivity) || 40))),
      manualRounds: Math.max(1, Math.min(20, Math.floor(Number(src.manualRounds) || 1))),
      autoCruiseEnabled: Boolean(src.autoCruiseEnabled),
      cruiseIntervalHours: Math.max(1, Math.min(24, Number(src.cruiseIntervalHours) || 6)),
      rules,
    };
  }

  // ============ 导出纯函数给 Node 单元测试 ============
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      SCRIPT_VERSION,
      ACTIVITY_TYPE_META,
      DEFAULT_CONFIG,
      parseRulesText,
      rulesToText,
      extractSkuSpecCandidates,
      matchSkuFloorRule,
      isClearanceActivity,
      shouldScanActivity,
      computeTieredPricesCents,
      computePriceAndDiscount,
      passesFloor,
      evaluateProductForActivity,
      buildSubmitRequestBody,
      normalizeActivityQueue,
      collectNewSkuSpecsFromProducts,
      isRateLimitError,
      isAuthOrFatalError,
      sanitizeConfig,
    };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (window.__temuAutoActivityEnrollLoaded) {
    return;
  }
  window.__temuAutoActivityEnrollLoaded = true;

  // ============ 浏览器环境工具 & 存储 ============
  function getMallId() {
    try {
      const direct = localStorage.getItem('agentseller-mall-info-id');
      if (direct && /^\d+$/.test(direct.trim())) return direct.trim();
      const cookieMatch = document.cookie.match(/(?:^|;\s*)mall_?id=(\d+)/i);
      if (cookieMatch) return cookieMatch[1];
      for (const k of Object.keys(localStorage)) {
        if (/mall.*id/i.test(k)) {
          const val = String(localStorage.getItem(k) || '').trim();
          if (/^\d{5,20}$/.test(val)) return val;
        }
      }
    } catch (_) { /* ignore */ }
    return 'default';
  }

  const MALL_ID = getMallId();
  const STORE_KEY = STORAGE_PREFIX + MALL_ID;
  let isUnloading = false;
  window.addEventListener('beforeunload', () => {
    isUnloading = true;
  });

  function gmRead(key) {
    try {
      if (typeof GM_getValue === 'function') {
        const val = GM_getValue(key, '');
        if (val) return val;
      }
    } catch (_) { /* ignore */ }
    try {
      return localStorage.getItem(key) || '';
    } catch (_) {
      return '';
    }
  }

  function gmWrite(key, raw) {
    try {
      if (typeof GM_setValue === 'function') GM_setValue(key, raw);
    } catch (_) { /* ignore */ }
    try {
      localStorage.setItem(key, raw);
    } catch (_) { /* ignore */ }
  }

  function loadConfig() {
    const raw = gmRead(STORE_KEY) || gmRead(GLOBAL_STORAGE_KEY);
    if (!raw) return sanitizeConfig(DEFAULT_CONFIG);
    try {
      return sanitizeConfig(JSON.parse(raw));
    } catch (_) {
      return sanitizeConfig(DEFAULT_CONFIG);
    }
  }

  let cfg = loadConfig();

  function saveConfig(nextCfg) {
    cfg = sanitizeConfig(nextCfg || cfg);
    const raw = JSON.stringify(cfg);
    gmWrite(STORE_KEY, raw);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function nowTimeStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  // ============ 同源 XHR（禁止 fetch，规避佳同插件冲突） ============
  function postTemuXhr(url, body, timeoutMs = 25000) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.withCredentials = true;
      xhr.timeout = timeoutMs;
      xhr.setRequestHeader('content-type', 'application/json;charset=UTF-8');
      if (MALL_ID && MALL_ID !== 'default') {
        xhr.setRequestHeader('mallid', MALL_ID);
      }
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        const status = xhr.status;
        if (status === 0) {
          const err = new Error('网络中断或页面离开');
          err.isNetwork = true;
          err.httpStatus = 0;
          reject(err);
          return;
        }
        let data = null;
        try {
          data = JSON.parse(xhr.responseText || '{}');
        } catch (_) {
          const err = new Error(`响应非 JSON (HTTP ${status})`);
          err.httpStatus = status;
          err.isFormat = true;
          reject(err);
          return;
        }
        resolve({ status, data });
      };
      xhr.ontimeout = function () {
        const err = new Error(`请求超时 (${timeoutMs}ms)`);
        err.isNetwork = true;
        err.httpStatus = 408;
        reject(err);
      };
      xhr.onerror = function () {
        const err = new Error('网络请求失败');
        err.isNetwork = true;
        err.httpStatus = 0;
        reject(err);
      };
      xhr.send(JSON.stringify(body || {}));
    });
  }

  // ============ 运行状态与实时进度模型 ============
  const state = {
    phase: 'idle', // idle | preview | enrolling | waiting | paused | cruise_wait | done | error
    mode: 'preview', // preview | live | cruise
    stopRequested: false,
    pauseRequested: false,
    roundIndex: 0,
    totalRounds: 1,
    totalActivities: 0,
    doneActivities: 0,
    skippedActivities: 0,
    currentActivity: null, // { name, typeName, page, stillCount, scanned, eligible, success, fail, skipped }
    totals: {
      scannedProducts: 0,
      eligibleProducts: 0,
      successProducts: 0,
      failProducts: 0,
      skippedProducts: 0,
    },
    backoffText: '',
    nextCruiseAt: null,
    cruiseTimer: null,
    countdownTimer: null,
    logs: [],
    records: [], // 商品判定/提交明细，最多保留 800 条
    activeTab: 'progress',
    logFilter: 'all',
    recordFilter: 'all',
    panelOpen: true,
    uiRenderScheduled: false,
  };

  let renderUiFn = null;
  function scheduleRender() {
    if (!renderUiFn || state.uiRenderScheduled) return;
    state.uiRenderScheduled = true;
    requestAnimationFrame(() => {
      state.uiRenderScheduled = false;
      try { renderUiFn(); } catch (_) { /* ignore */ }
    });
  }

  function pushLog(level, message) {
    state.logs.unshift({
      time: nowTimeStr(),
      level, // info | success | skip | warn | error
      message: String(message || ''),
    });
    if (state.logs.length > 500) state.logs.length = 500;
    scheduleRender();
  }

  function pushRecord(rec) {
    state.records.unshift({
      time: nowTimeStr(),
      ...rec,
    });
    if (state.records.length > 800) state.records.length = 800;
    scheduleRender();
  }

  function resetRunMetrics(mode, totalRounds) {
    state.mode = mode;
    state.stopRequested = false;
    state.pauseRequested = false;
    state.roundIndex = 0;
    state.totalRounds = totalRounds;
    state.totalActivities = 0;
    state.doneActivities = 0;
    state.skippedActivities = 0;
    state.currentActivity = null;
    state.backoffText = '';
    state.totals = {
      scannedProducts: 0,
      eligibleProducts: 0,
      successProducts: 0,
      failProducts: 0,
      skippedProducts: 0,
    };
    state.records = [];
    scheduleRender();
  }

  async function waitWithControl(ms, label) {
    const start = Date.now();
    while (Date.now() - start < ms) {
      if (state.stopRequested || isUnloading) return false;
      if (state.pauseRequested) {
        state.phase = 'paused';
        state.backoffText = '已暂停，点击「继续」恢复';
        scheduleRender();
        while (state.pauseRequested && !state.stopRequested && !isUnloading) {
          await sleep(250);
        }
        if (state.stopRequested || isUnloading) return false;
        state.phase = state.mode === 'preview' ? 'preview' : 'enrolling';
        state.backoffText = '';
        scheduleRender();
      }
      if (label) {
        const leftSec = Math.max(1, Math.ceil((ms - (Date.now() - start)) / 1000));
        state.backoffText = `${label} (${leftSec}s)`;
        scheduleRender();
      }
      await sleep(Math.min(300, Math.max(50, ms - (Date.now() - start))));
    }
    if (label) {
      state.backoffText = '';
      scheduleRender();
    }
    return !state.stopRequested && !isUnloading;
  }

  async function callApiWithRetry(url, body, options = {}) {
    const maxRetries = options.isWrite ? 2 : 3;
    let attempt = 0;
    while (true) {
      attempt += 1;
      if (state.stopRequested || isUnloading) {
        const err = new Error('任务已停止');
        err.isStopped = true;
        throw err;
      }
      try {
        const { status, data } = await postTemuXhr(url, body);
        if (isAuthOrFatalError(data, status)) {
          const err = new Error((data && data.errorMsg) || `认证或权限异常 (HTTP ${status})`);
          err.isFatal = true;
          throw err;
        }
        if (status >= 500 || isRateLimitError(data, status)) {
          if (attempt <= maxRetries) {
            const waitMs = attempt * 5000;
            pushLog('warn', `触发接口限流/繁忙（${(data && data.errorMsg) || 'HTTP ' + status}），${waitMs / 1000}s 后第 ${attempt} 次重试`);
            const prevPhase = state.phase;
            state.phase = 'waiting';
            const ok = await waitWithControl(waitMs, '限流退避等待');
            state.phase = prevPhase;
            if (!ok) {
              const err = new Error('任务已停止');
              err.isStopped = true;
              throw err;
            }
            continue;
          }
          const err = new Error((data && data.errorMsg) || `服务端限流/异常 (HTTP ${status})`);
          err.isTransient = true;
          throw err;
        }
        return data;
      } catch (err) {
        if (err.isStopped || err.isFatal) throw err;
        if (err.isNetwork && !options.isWrite && attempt <= maxRetries) {
          const waitMs = attempt * 4000;
          pushLog('warn', `${err.message}，${waitMs / 1000}s 后重试`);
          const ok = await waitWithControl(waitMs, '网络波动退避');
          if (!ok) {
            const stopErr = new Error('任务已停止');
            stopErr.isStopped = true;
            throw stopErr;
          }
          continue;
        }
        throw err;
      }
    }
  }

  function summarizeSkuForRecord(skuDetails) {
    if (!skuDetails || !skuDetails.length) return { spec: '-', daily: '-', activity: '-', floor: '-' };
    const failed = skuDetails.find((s) => !s.passed);
    const target = failed || skuDetails[0];
    const suffix = skuDetails.length > 1 ? ` (+${skuDetails.length - 1})` : '';
    return {
      spec: `${target.spec}${suffix}`,
      daily: formatYuan(target.dailyYuan),
      activity: formatYuan(target.effectiveYuan),
      floor: target.floorYuan != null ? formatYuan(target.floorYuan) : '未配',
    };
  }

  async function runOneRound(mode) {
    const isLive = mode === 'live' || mode === 'cruise';
    state.phase = isLive ? 'enrolling' : 'preview';
    scheduleRender();

    if (!cfg.rules || cfg.rules.length === 0) {
      pushLog('error', '未配置任何 SKU 底价规则，已中止运行（防亏钱保护）');
      return { ok: false, fatal: true };
    }

    pushLog('info', `开始获取活动列表（${isLive ? '正式报名模式' : '仅扫描预览模式'}，规则 ${cfg.rules.length} 条，清仓=${cfg.allowClearance ? '允许' : '关闭'}）`);

    const [actListRes, thematicListRes] = await Promise.all([
      callApiWithRetry(API.ACTIVITY_LIST, {}),
      callApiWithRetry(API.THEMATIC_LIST, {}).catch(() => ({ success: false, result: {} })),
    ]);

    if (!actListRes || !actListRes.success) {
      const msg = (actListRes && actListRes.errorMsg) || '获取活动列表失败';
      pushLog('error', msg);
      return { ok: false, transient: true };
    }

    const allActivities = normalizeActivityQueue(actListRes, thematicListRes);
    const targetActivities = [];
    for (const act of allActivities) {
      const check = shouldScanActivity(act, cfg);
      if (check.ok) {
        targetActivities.push(act);
      } else {
        state.skippedActivities += 1;
      }
    }

    state.totalActivities = targetActivities.length;
    state.doneActivities = 0;
    pushLog('info', `共发现 ${allActivities.length} 个活动，过滤跳过 ${state.skippedActivities} 个，待扫描 ${targetActivities.length} 个`);
    scheduleRender();

    let consecutiveWriteFailures = 0;

    for (let idx = 0; idx < targetActivities.length; idx += 1) {
      if (state.stopRequested || isUnloading) break;
      const act = targetActivities[idx];
      const meta = ACTIVITY_META_MAP.get(act.activityType);
      const typeName = (meta && meta.name) || act.activityName || `类型${act.activityType}`;
      const actLabel = `[${typeName}] ${act.activityThematicName}`;

      state.currentActivity = {
        index: idx + 1,
        name: act.activityThematicName,
        typeName,
        activityType: act.activityType,
        page: 0,
        stillCount: null,
        scanned: 0,
        eligible: 0,
        success: 0,
        fail: 0,
        skipped: 0,
      };
      scheduleRender();

      // 1. 拉取活动详情（获取 canEnroll 与 tieredThreshold）
      const detailBody = { activityType: act.activityType };
      if (act.activityThematicId) detailBody.activityThematicId = act.activityThematicId;
      let detailData = null;
      try {
        detailData = await callApiWithRetry(API.ACTIVITY_DETAIL, detailBody);
      } catch (err) {
        if (err.isStopped || err.isFatal) throw err;
        pushLog('warn', `${actLabel} 获取详情失败，跳过：${err.message}`);
        state.doneActivities += 1;
        scheduleRender();
        continue;
      }

      const detailResult = detailData && detailData.result;
      if (!detailData || !detailData.success || !detailResult) {
        pushLog('skip', `${actLabel} 详情不可用：${(detailData && detailData.errorMsg) || '空返回'}`);
        state.doneActivities += 1;
        scheduleRender();
        continue;
      }
      if (detailResult.canEnroll === false) {
        pushLog('skip', `${actLabel} 当前不可报名 (canEnroll=false)`);
        state.doneActivities += 1;
        scheduleRender();
        continue;
      }

      const actCtx = {
        ...act,
        tieredThreshold: detailResult.tieredThreshold || null,
      };
      if (actCtx.tieredThreshold && actCtx.tieredThreshold.openTier) {
        pushLog('info', `${actLabel} 含阶梯折扣（二档 ${actCtx.tieredThreshold.secondTierDiscount}% / 三档 ${actCtx.tieredThreshold.thirdTierDiscount}%），按最低档价校验底价`);
      }

      // 2. 分页拉取可报名商品
      let scrollContext = undefined;
      let page = 0;
      const seenProductIds = new Set();

      while (page < cfg.maxPagesPerActivity) {
        if (state.stopRequested || isUnloading) break;
        const okWait = await waitWithControl(cfg.requestDelayMs);
        if (!okWait) break;

        page += 1;
        state.currentActivity.page = page;
        scheduleRender();

        const matchBody = {
          activityType: act.activityType,
          rowCount: 50,
        };
        if (act.activityThematicId) matchBody.activityThematicId = act.activityThematicId;
        if (scrollContext) matchBody.searchScrollContext = scrollContext;

        let matchRes = null;
        try {
          matchRes = await callApiWithRetry(API.SCROLL_MATCH, matchBody);
        } catch (err) {
          if (err.isStopped || err.isFatal) throw err;
          pushLog('warn', `${actLabel} 第 ${page} 页拉取失败：${err.message}`);
          break;
        }

        if (!matchRes || !matchRes.success || !matchRes.result) {
          pushLog('warn', `${actLabel} 第 ${page} 页返回异常：${(matchRes && matchRes.errorMsg) || '空返回'}`);
          break;
        }

        const matchList = Array.isArray(matchRes.result.matchList) ? matchRes.result.matchList : [];
        state.currentActivity.stillCount = matchRes.result.stillCount ?? null;
        scrollContext = matchRes.result.searchScrollContext || undefined;

        if (!matchList.length) {
          if (page === 1) pushLog('skip', `${actLabel} 无可报名商品`);
          break;
        }

        const eligibleItems = [];
        for (const product of matchList) {
          if (seenProductIds.has(product.productId)) continue;
          seenProductIds.add(product.productId);

          state.currentActivity.scanned += 1;
          state.totals.scannedProducts += 1;

          const evalRes = evaluateProductForActivity(product, actCtx, cfg);
          const summary = summarizeSkuForRecord(evalRes.skuDetails);

          if (evalRes.eligible) {
            state.currentActivity.eligible += 1;
            state.totals.eligibleProducts += 1;
            eligibleItems.push({ evalRes, summary });
            if (!isLive) {
              pushRecord({
                status: 'preview_ok',
                activityName: actLabel,
                productId: evalRes.productId,
                productName: evalRes.productName,
                spec: summary.spec,
                daily: summary.daily,
                activityPrice: summary.activity,
                floorPrice: summary.floor,
                reason: `预览达标（库存 ${evalRes.activityStock}）`,
              });
            }
          } else {
            state.currentActivity.skipped += 1;
            state.totals.skippedProducts += 1;
            pushRecord({
              status: 'skipped',
              activityName: actLabel,
              productId: evalRes.productId,
              productName: evalRes.productName,
              spec: summary.spec,
              daily: summary.daily,
              activityPrice: summary.activity,
              floorPrice: summary.floor,
              reason: evalRes.reason,
            });
          }
        }
        scheduleRender();

        // 3. 正式报名：按 batchSize 分批提交
        if (isLive && eligibleItems.length > 0) {
          for (let start = 0; start < eligibleItems.length; start += cfg.batchSize) {
            if (state.stopRequested || isUnloading) break;
            const chunk = eligibleItems.slice(start, start + cfg.batchSize);
            const reqBody = buildSubmitRequestBody(actCtx, chunk.map((c) => c.evalRes.payload));

            const okDelay = await waitWithControl(Math.max(1000, cfg.requestDelayMs));
            if (!okDelay) break;

            let submitRes = null;
            try {
              submitRes = await callApiWithRetry(API.SUBMIT, reqBody, { isWrite: true });
            } catch (err) {
              if (err.isStopped || err.isFatal) throw err;
              consecutiveWriteFailures += 1;
              pushLog('error', `${actLabel} 提交异常（${chunk.length}款）：${err.message}`);
              chunk.forEach(({ evalRes, summary }) => {
                state.currentActivity.fail += 1;
                state.totals.failProducts += 1;
                pushRecord({
                  status: 'fail',
                  activityName: actLabel,
                  productId: evalRes.productId,
                  productName: evalRes.productName,
                  spec: summary.spec,
                  daily: summary.daily,
                  activityPrice: summary.activity,
                  floorPrice: summary.floor,
                  reason: `提交异常：${err.message}`,
                });
              });
              if (consecutiveWriteFailures >= 3) {
                const abortErr = new Error('连续 3 次提交写入失败，触发熔断保护停止');
                abortErr.isFatal = true;
                throw abortErr;
              }
              continue;
            }

            if (submitRes && submitRes.success && submitRes.result) {
              consecutiveWriteFailures = 0;
              const failMap = new Map();
              for (const f of submitRes.result.failList || []) {
                failMap.set(String(f.productId), f.failMsg || f.failEnum || '报名失败');
              }
              const sCount = Number(submitRes.result.successCount || 0);
              const fCount = Number(submitRes.result.failCount || 0);
              pushLog(
                fCount > 0 ? 'warn' : 'success',
                `${actLabel} 第 ${page} 页批次提交：成功 ${sCount} 款，失败 ${fCount} 款`
              );

              chunk.forEach(({ evalRes, summary }) => {
                const failReason = failMap.get(String(evalRes.productId));
                if (failReason) {
                  state.currentActivity.fail += 1;
                  state.totals.failProducts += 1;
                  pushRecord({
                    status: 'fail',
                    activityName: actLabel,
                    productId: evalRes.productId,
                    productName: evalRes.productName,
                    spec: summary.spec,
                    daily: summary.daily,
                    activityPrice: summary.activity,
                    floorPrice: summary.floor,
                    reason: failReason,
                  });
                } else {
                  state.currentActivity.success += 1;
                  state.totals.successProducts += 1;
                  pushRecord({
                    status: 'success',
                    activityName: actLabel,
                    productId: evalRes.productId,
                    productName: evalRes.productName,
                    spec: summary.spec,
                    daily: summary.daily,
                    activityPrice: summary.activity,
                    floorPrice: summary.floor,
                    reason: `报名成功（库存 ${evalRes.activityStock}）`,
                  });
                }
              });
            } else {
              consecutiveWriteFailures += 1;
              const errMsg = (submitRes && submitRes.errorMsg) || '提交返回失败';
              pushLog('error', `${actLabel} 提交失败：${errMsg}`);
              chunk.forEach(({ evalRes, summary }) => {
                state.currentActivity.fail += 1;
                state.totals.failProducts += 1;
                pushRecord({
                  status: 'fail',
                  activityName: actLabel,
                  productId: evalRes.productId,
                  productName: evalRes.productName,
                  spec: summary.spec,
                  daily: summary.daily,
                  activityPrice: summary.activity,
                  floorPrice: summary.floor,
                  reason: errMsg,
                });
              });
              if (consecutiveWriteFailures >= 3) {
                const abortErr = new Error(`连续 3 次报名失败（${errMsg}），已熔断停止`);
                abortErr.isFatal = true;
                throw abortErr;
              }
            }
            scheduleRender();
          }
        }

        if (!matchRes.result.hasMore || !scrollContext) {
          break;
        }
      }

      if (state.currentActivity.scanned > 0) {
        pushLog(
          'info',
          `${actLabel} 完成：扫 ${state.currentActivity.scanned}，达标 ${state.currentActivity.eligible}，跳过 ${state.currentActivity.skipped}` +
          (isLive ? `，成功 ${state.currentActivity.success}，失败 ${state.currentActivity.fail}` : '')
        );
      }

      state.doneActivities += 1;
      scheduleRender();
    }

    return { ok: true };
  }

  async function startTask(mode) {
    if (state.phase === 'preview' || state.phase === 'enrolling' || state.phase === 'waiting' || state.phase === 'paused') {
      pushLog('warn', '已有任务在运行中，请先停止当前任务');
      return;
    }

    if (mode === 'live') {
      const clearanceTip = cfg.allowClearance ? '【注意：已允许清仓活动】' : '清仓活动已拦截（不报）';
      const opText = cfg.compareMode === 'gt' ? '严格大于(>)' : '不低于(>=)';
      const confirmed = window.confirm(
        `确认开始正式自动报名？\n\n` +
        `• SKU 底价规则：${cfg.rules.length} 条（活动价 ${opText} 底价才报，未匹配规则一律跳过）\n` +
        `• ${clearanceTip}\n` +
        `• 勾选活动类型：${cfg.enabledTypes.length} 类，执行轮次：${cfg.manualRounds} 轮\n` +
        `• 提示：建议先点「仅扫描预览」确认无误后再正式提交。`
      );
      if (!confirmed) return;
    }

    clearCruiseTimers();
    const totalRounds = mode === 'live' ? cfg.manualRounds : 1;
    resetRunMetrics(mode, totalRounds);
    state.activeTab = 'progress';
    scheduleRender();

    try {
      for (let r = 1; r <= totalRounds; r += 1) {
        if (state.stopRequested || isUnloading) break;
        state.roundIndex = r;
        if (totalRounds > 1) pushLog('info', `--- 开始第 ${r}/${totalRounds} 轮 ---`);
        const res = await runOneRound(mode);
        if (!res.ok && res.fatal) {
          throw Object.assign(new Error('配置或写入异常中止'), { isFatal: true });
        }
        if (r < totalRounds && !state.stopRequested) {
          const ok = await waitWithControl(3000, '等待下一轮');
          if (!ok) break;
        }
      }

      if (state.stopRequested) {
        state.phase = 'idle';
        pushLog('warn', '任务已手动停止');
      } else {
        state.phase = 'done';
        pushLog(
          'success',
          `${mode === 'preview' ? '扫描预览' : '自动报名'}完成：扫活动 ${state.doneActivities}/${state.totalActivities}，扫商品 ${state.totals.scannedProducts}，达标 ${state.totals.eligibleProducts}，成功 ${state.totals.successProducts}，失败 ${state.totals.failProducts}，跳过 ${state.totals.skippedProducts}`
        );
      }
    } catch (err) {
      if (isUnloading) return;
      if (err.isStopped) {
        state.phase = 'idle';
        pushLog('warn', '任务已停止');
      } else {
        state.phase = 'error';
        pushLog('error', `任务异常中止：${err.message}`);
        if (mode === 'cruise' && err.isFatal) {
          cfg.autoCruiseEnabled = false;
          saveConfig(cfg);
          pushLog('error', '定时巡航因致命/写入异常已自动关闭，请核查后重新开启');
        }
      }
    } finally {
      state.backoffText = '';
      if (!isUnloading && cfg.autoCruiseEnabled && !state.stopRequested) {
        scheduleNextCruise();
      }
      scheduleRender();
    }
  }

  function clearCruiseTimers() {
    if (state.cruiseTimer) {
      clearTimeout(state.cruiseTimer);
      state.cruiseTimer = null;
    }
    if (state.countdownTimer) {
      clearInterval(state.countdownTimer);
      state.countdownTimer = null;
    }
    state.nextCruiseAt = null;
  }

  function scheduleNextCruise(delayMs) {
    clearCruiseTimers();
    if (!cfg.autoCruiseEnabled) return;
    const waitMs = delayMs != null ? delayMs : cfg.cruiseIntervalHours * 60 * 60 * 1000;
    state.nextCruiseAt = Date.now() + waitMs;
    state.phase = 'cruise_wait';
    state.cruiseTimer = setTimeout(() => {
      if (!cfg.autoCruiseEnabled || isUnloading) return;
      startTask('cruise');
    }, waitMs);
    state.countdownTimer = setInterval(() => {
      scheduleRender();
    }, 1000);
    scheduleRender();
  }

  let isExtractingSkus = false;
  let lastRuleNotice = { tone: "", text: "" };

  function pickProbeActivities(queue, maxAttempts = 12) {
    const priority = [5, 13, 1, 51, 52, 53, 101, 32, 31, 27, 127];
    const byType = new Map();
    for (const act of queue || []) {
      const t = Number(act.activityType);
      if (!byType.has(t)) byType.set(t, []);
      byType.get(t).push(act);
    }
    const picked = [];
    const seen = new Set();
    for (const t of priority) {
      const arr = byType.get(t) || [];
      for (const act of arr.slice(0, 2)) {
        if (picked.length >= maxAttempts) break;
        if (!seen.has(act.key)) {
          seen.add(act.key);
          picked.push(act);
        }
      }
    }
    for (const act of queue || []) {
      if (picked.length >= maxAttempts) break;
      if (!seen.has(act.key)) {
        seen.add(act.key);
        picked.push(act);
      }
    }
    return picked;
  }

  async function extractStoreSkusToRules(onProgress) {
    if (isExtractingSkus) return { ok: false, tone: "warn", message: "正在提取中，请稍候..." };
    if (state.phase === "preview" || state.phase === "enrolling" || state.phase === "waiting") {
      const msg = "任务运行中，请先停止后再提取 SKU";
      pushLog("warn", msg);
      return { ok: false, tone: "warn", message: msg };
    }
    isExtractingSkus = true;
    const notify = (text) => {
      if (typeof onProgress === "function") onProgress(text);
    };
    pushLog("info", "开始只读提取店铺可报商品的 SKU 规格（不提交任何报名）...");
    notify("正在获取活动列表...");

    try {
      const actRes = await postTemuXhr(API.ACTIVITY_LIST, {});
      const thRes = await postTemuXhr(API.THEMATIC_LIST, {}).catch(() => ({ data: {} }));
      if (!actRes || !actRes.data || !actRes.data.success) {
        const errMsg = (actRes && actRes.data && actRes.data.errorMsg) || "获取活动列表失败（可能未登录或无权限）";
        pushLog("error", "提取 SKU 失败：" + errMsg);
        return { ok: false, tone: "error", message: "获取活动列表失败：" + errMsg };
      }

      const queue = normalizeActivityQueue(actRes.data, thRes.data);
      if (!queue.length) {
        const msg = "当前店铺未查询到可报名营销活动（暂无活动或非全托管活动页）";
        pushLog("warn", msg);
        return { ok: false, tone: "warn", message: msg };
      }

      const probeList = pickProbeActivities(queue, 12);
      const collectedProducts = [];
      let hitActivities = 0;
      let lastErrMsg = "";

      for (let i = 0; i < probeList.length; i += 1) {
        if (hitActivities >= 3 || collectedProducts.length >= 100) break;
        const act = probeList[i];
        notify(`正在抽样第 ${i + 1}/${probeList.length} 个活动（已采 ${collectedProducts.length} 款）...`);

        const body = { activityType: act.activityType, rowCount: 50 };
        if (act.activityThematicId) body.activityThematicId = act.activityThematicId;

        let data = null;
        for (let retry = 0; retry < 2; retry += 1) {
          try {
            const resp = await postTemuXhr(API.SCROLL_MATCH, body);
            data = resp && resp.data;
            if (isRateLimitError(data, resp && resp.status)) {
              lastErrMsg = (data && data.errorMsg) || "接口限流";
              notify(`触发限流，3秒后重试（${i + 1}/${probeList.length}）...`);
              await sleep(3000);
              continue;
            }
            break;
          } catch (e) {
            lastErrMsg = e.message;
            break;
          }
        }

        if (data && data.success && data.result) {
          const list = Array.isArray(data.result.matchList) ? data.result.matchList : [];
          if (list.length > 0) {
            collectedProducts.push(...list);
            hitActivities += 1;
          }
        } else if (data && data.errorMsg) {
          lastErrMsg = data.errorMsg;
        }
        await sleep(900);
      }

      if (!collectedProducts.length) {
        // 探测是否半托店铺给出精准提示
        let semiHint = "";
        try {
          const sampleAct = probeList[0];
          const semiBody = { activityType: sampleAct.activityType, rowCount: 10 };
          if (sampleAct.activityThematicId) semiBody.activityThematicId = sampleAct.activityThematicId;
          const semiResp = await postTemuXhr("/api/kiana/gamblers/marketing/enroll/semi/scroll/match", semiBody);
          const semiList = (semiResp && semiResp.data && semiResp.data.result && semiResp.data.result.matchList) || [];
          if (semiList.length > 0) {
            semiHint = "（检测到这是半托管店铺：当前脚本仅支持全托管活动接口，如需半托版请告知升级）";
          }
        } catch (_) { /* ignore */ }

        const msg = `抽样了 ${probeList.length} 个活动未查到可报商品${lastErrMsg ? "，接口提示：" + lastErrMsg : ""}${semiHint}`;
        pushLog("warn", msg);
        return { ok: false, tone: "warn", message: msg };
      }

      const newSpecs = collectNewSkuSpecsFromProducts(collectedProducts, cfg.rules);
      if (!newSpecs.length) {
        const msg = `已抽样 ${collectedProducts.length} 款商品，所有规格均已在下方规则表中（无新增规格）`;
        pushLog("info", msg);
        return { ok: true, tone: "info", message: msg };
      }

      const nextRules = cfg.rules.slice();
      for (const item of newSpecs) {
        const suggestFloor = item.sampleDailyYuan ? Math.ceil(item.sampleDailyYuan) : 20;
        nextRules.push({ scope: "", sku: item.spec, floorPrice: suggestFloor });
      }
      saveConfig({ ...cfg, rules: nextRules });
      const msg = `提取成功！从 ${collectedProducts.length} 款商品中新增 ${newSpecs.length} 个规格（底价已按日常价向上取整预填，请核对后修改！）`;
      pushLog("success", msg);
      return { ok: true, tone: "success", message: msg };
    } catch (err) {
      const msg = "提取店铺 SKU 失败：" + err.message;
      pushLog("error", msg);
      return { ok: false, tone: "error", message: msg };
    } finally {
      isExtractingSkus = false;
      scheduleRender();
    }
  }

  function exportRecordsCsv() {
    if (!state.records.length) {
      pushLog('warn', '当前没有可导出的商品明细');
      return;
    }
    const header = ['时间', '状态', '活动名称', 'SPU ID', '商品名称', 'SKU规格', '日常价', '活动价/折后价', '命中底价', '说明'];
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const rows = [header.map(esc).join(',')];
    for (const r of state.records) {
      rows.push([
        r.time, r.status, r.activityName, r.productId, r.productName,
        r.spec, r.daily, r.activityPrice, r.floorPrice, r.reason,
      ].map(esc).join(','));
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `temu-activity-enroll-${MALL_ID}-${Date.now()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  // ============ 可视化实时进度面板 UI ============
  const STYLE_ID = 'temu-aae-style';
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #temu-aae-fab {
        position: fixed; right: 20px; bottom: 24px; z-index: 99998;
        background: linear-gradient(135deg, #fb7701, #e85a00); color: #fff;
        border: none; border-radius: 999px; padding: 10px 16px;
        font-size: 13px; font-weight: 600; cursor: move; user-select: none;
        box-shadow: 0 6px 20px rgba(251, 119, 1, 0.35);
        display: flex; align-items: center; gap: 8px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #temu-aae-fab .dot {
        width: 8px; height: 8px; border-radius: 50%; background: #fff; opacity: 0.9;
      }
      #temu-aae-fab.running .dot { background: #4ade80; box-shadow: 0 0 8px #4ade80; }
      #temu-aae-panel {
        position: fixed; right: 20px; top: 56px; z-index: 99999;
        width: 720px; max-width: calc(100vw - 24px); max-height: calc(100vh - 84px);
        background: #0f172a; color: #e2e8f0; border: 1px solid #334155;
        border-radius: 12px; box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
        display: flex; flex-direction: column; overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
        font-size: 12px; line-height: 1.45;
      }
      #temu-aae-panel.hidden { display: none; }
      .aae-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 10px 14px; background: #1e293b; border-bottom: 1px solid #334155;
        cursor: move; user-select: none;
      }
      .aae-title { font-size: 13px; font-weight: 700; color: #f8fafc; display: flex; align-items: center; gap: 8px; }
      .aae-ver { background: #334155; color: #93c5fd; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 600; }
      .aae-mall { color: #94a3b8; font-size: 11px; font-weight: 400; }
      .aae-badge { padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; }
      .aae-badge-idle { background: #334155; color: #cbd5e1; }
      .aae-badge-preview { background: #1d4ed8; color: #dbeafe; }
      .aae-badge-enrolling { background: #15803d; color: #dcfce7; }
      .aae-badge-waiting { background: #b45309; color: #fef3c7; }
      .aae-badge-paused { background: #7c2d12; color: #ffedd5; }
      .aae-badge-cruise_wait { background: #0f766e; color: #ccfbf1; }
      .aae-badge-done { background: #166534; color: #bbf7d0; }
      .aae-badge-error { background: #991b1b; color: #fecaca; }
      .aae-actions {
        display: flex; flex-wrap: wrap; gap: 8px; padding: 10px 14px;
        background: #162032; border-bottom: 1px solid #263449; align-items: center;
      }
      .aae-btn {
        border: 1px solid #3b4c66; background: #1e293b; color: #e2e8f0;
        border-radius: 6px; padding: 6px 11px; font-size: 12px; font-weight: 600;
        cursor: pointer; transition: background 0.15s;
      }
      .aae-btn:hover { background: #2d3e56; }
      .aae-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .aae-btn-primary { background: #fb7701; border-color: #fb7701; color: #fff; }
      .aae-btn-primary:hover { background: #e06700; }
      .aae-btn-blue { background: #2563eb; border-color: #2563eb; color: #fff; }
      .aae-btn-blue:hover { background: #1d4ed8; }
      .aae-btn-danger { background: #dc2626; border-color: #dc2626; color: #fff; }
      .aae-btn-danger:hover { background: #b91c1c; }
      .aae-btn-sm { padding: 3px 8px; font-size: 11px; }
      .aae-progress-box {
        padding: 10px 14px; background: #0b1220; border-bottom: 1px solid #1e293b;
      }
      .aae-bar-row { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 12px; color: #cbd5e1; }
      .aae-bar-track {
        height: 8px; border-radius: 999px; background: #1e293b; overflow: hidden; margin-bottom: 8px;
      }
      .aae-bar-fill {
        height: 100%; width: 0%; background: linear-gradient(90deg, #3b82f6, #fb7701);
        transition: width 0.25s ease;
      }
      .aae-current-act {
        background: #131f33; border: 1px solid #24344d; border-radius: 6px;
        padding: 6px 10px; margin-bottom: 8px; font-size: 11px; color: #cbd5e1;
        display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .aae-kpi-grid {
        display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px;
      }
      .aae-kpi {
        background: #131f33; border: 1px solid #223047; border-radius: 6px;
        padding: 6px 8px; text-align: center;
      }
      .aae-kpi-val { font-size: 15px; font-weight: 700; color: #f8fafc; }
      .aae-kpi-lbl { font-size: 10px; color: #94a3b8; margin-top: 2px; }
      .aae-kpi-ok .aae-kpi-val { color: #4ade80; }
      .aae-kpi-fail .aae-kpi-val { color: #f87171; }
      .aae-kpi-skip .aae-kpi-val { color: #fbbf24; }
      .aae-kpi-elig .aae-kpi-val { color: #60a5fa; }
      .aae-tabs {
        display: flex; gap: 2px; padding: 0 14px; background: #162032; border-bottom: 1px solid #263449;
      }
      .aae-tab {
        padding: 8px 12px; cursor: pointer; color: #94a3b8; font-weight: 600;
        border-bottom: 2px solid transparent; user-select: none;
      }
      .aae-tab.active { color: #fb7701; border-bottom-color: #fb7701; }
      .aae-body {
        padding: 12px 14px; overflow-y: auto; flex: 1; min-height: 220px; max-height: 400px;
      }
      .aae-input, .aae-select, .aae-textarea {
        background: #0b1220; color: #f1f5f9; border: 1px solid #334155;
        border-radius: 5px; padding: 5px 8px; font-size: 12px; outline: none;
      }
      .aae-input:focus, .aae-select:focus, .aae-textarea:focus { border-color: #fb7701; }
      .aae-table { width: 100%; border-collapse: collapse; font-size: 11px; }
      .aae-table th {
        text-align: left; padding: 6px; background: #1e293b; color: #94a3b8;
        position: sticky; top: 0; border-bottom: 1px solid #334155;
      }
      .aae-table td {
        padding: 5px 6px; border-bottom: 1px solid #1e293b; vertical-align: middle;
      }
      .aae-tag { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10px; font-weight: 600; }
      .aae-tag-success { background: #14532d; color: #86efac; }
      .aae-tag-preview_ok { background: #1e3a8a; color: #93c5fd; }
      .aae-tag-fail { background: #7f1d1d; color: #fca5a5; }
      .aae-tag-skipped { background: #451a03; color: #fcd34d; }
      .aae-rule-row {
        display: grid; grid-template-columns: 150px 1fr 90px 44px; gap: 6px;
        margin-bottom: 6px; align-items: center;
      }
      .aae-setting-grid {
        display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      }
      .aae-card {
        background: #131f33; border: 1px solid #24344d; border-radius: 8px;
        padding: 10px; margin-bottom: 10px;
      }
      .aae-card-title { font-weight: 700; color: #f8fafc; margin-bottom: 8px; font-size: 12px; }
      .aae-type-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
      .aae-chk { display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 12px; }
      .aae-warn-pill {
        background: #7c2d12; color: #fed7aa; padding: 1px 5px; border-radius: 4px; font-size: 10px;
      }
      .aae-log-line { padding: 3px 0; border-bottom: 1px dashed #1e293b; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
      .aae-log-success { color: #86efac; }
      .aae-log-error { color: #fca5a5; }
      .aae-log-warn { color: #fde047; }
      .aae-log-skip { color: #94a3b8; }
      .aae-log-info { color: #cbd5e1; }
    `;
    document.head.appendChild(style);
  }

  function makeDraggable(el, handle) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let moved = false;

    handle.addEventListener('mousedown', (e) => {
      if (e.target && e.target.closest('button, input, select, textarea, a')) return;
      dragging = true;
      moved = false;
      const rect = el.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.left = `${origLeft}px`;
      el.style.top = `${origTop}px`;
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      const maxX = Math.max(0, window.innerWidth - el.offsetWidth);
      const maxY = Math.max(0, window.innerHeight - 40);
      el.style.left = `${Math.max(0, Math.min(maxX, origLeft + dx))}px`;
      el.style.top = `${Math.max(0, Math.min(maxY, origTop + dy))}px`;
    });

    window.addEventListener('mouseup', () => {
      dragging = false;
    });

    return () => moved;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatCountdown(targetMs) {
    if (!targetMs) return '';
    const diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function phaseLabel(phase) {
    const map = {
      idle: '空闲',
      preview: '扫描预览中',
      enrolling: '自动报名中',
      waiting: '限流退避中',
      paused: '已暂停',
      cruise_wait: '定时巡航待机',
      done: '本轮已完成',
      error: '异常中止',
    };
    return map[phase] || phase;
  }

  function mountUi() {
    injectStyles();

    const fab = document.createElement('button');
    fab.id = 'temu-aae-fab';
    fab.type = 'button';
    fab.innerHTML = `<span class="dot"></span><span id="aae-fab-txt">活动自动报名 v${SCRIPT_VERSION}</span>`;
    document.body.appendChild(fab);

    const panel = document.createElement('div');
    panel.id = 'temu-aae-panel';
    panel.innerHTML = `
      <div class="aae-header" id="aae-drag-handle">
        <div class="aae-title">
          <span>TEMU 营销活动自动报名</span>
          <span class="aae-ver">v${SCRIPT_VERSION}</span>
          <span class="aae-mall">店铺 ${escapeHtml(MALL_ID)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span id="aae-status-badge" class="aae-badge aae-badge-idle">空闲</span>
          <button class="aae-btn aae-btn-sm" id="aae-btn-hide" type="button">收起</button>
        </div>
      </div>

      <div class="aae-actions">
        <button class="aae-btn aae-btn-blue" id="aae-btn-preview" type="button">仅扫描预览（不提交）</button>
        <button class="aae-btn aae-btn-primary" id="aae-btn-live" type="button">开始自动报名</button>
        <button class="aae-btn" id="aae-btn-pause" type="button" disabled>暂停</button>
        <button class="aae-btn aae-btn-danger" id="aae-btn-stop" type="button" disabled>停止</button>
        <label class="aae-chk" style="margin-left:auto;">
          <input type="checkbox" id="aae-chk-cruise" />
          <span>定时巡航（每 <b id="aae-cruise-hrs">${cfg.cruiseIntervalHours}</b>h）</span>
        </label>
      </div>

      <div class="aae-progress-box">
        <div class="aae-bar-row">
          <span id="aae-bar-left">待开始（建议先点「仅扫描预览」核对底价）</span>
          <span id="aae-bar-right">0%</span>
        </div>
        <div class="aae-bar-track"><div class="aae-bar-fill" id="aae-bar-fill"></div></div>
        <div class="aae-current-act" id="aae-current-act">
          <span>当前活动：暂无</span>
          <span id="aae-backoff-txt"></span>
        </div>
        <div class="aae-kpi-grid">
          <div class="aae-kpi"><div class="aae-kpi-val" id="aae-kpi-acts">0/0</div><div class="aae-kpi-lbl">已扫活动</div></div>
          <div class="aae-kpi"><div class="aae-kpi-val" id="aae-kpi-scan">0</div><div class="aae-kpi-lbl">已扫商品</div></div>
          <div class="aae-kpi aae-kpi-elig"><div class="aae-kpi-val" id="aae-kpi-elig">0</div><div class="aae-kpi-lbl">达标可报</div></div>
          <div class="aae-kpi aae-kpi-ok"><div class="aae-kpi-val" id="aae-kpi-ok">0</div><div class="aae-kpi-lbl">本次成功</div></div>
          <div class="aae-kpi aae-kpi-fail"><div class="aae-kpi-val" id="aae-kpi-fail">0</div><div class="aae-kpi-lbl">本次失败</div></div>
          <div class="aae-kpi aae-kpi-skip"><div class="aae-kpi-val" id="aae-kpi-skip">0</div><div class="aae-kpi-lbl">已跳过</div></div>
        </div>
      </div>

      <div class="aae-tabs" id="aae-tabs">
        <div class="aae-tab active" data-tab="progress">实时明细</div>
        <div class="aae-tab" data-tab="rules">SKU底价规则</div>
        <div class="aae-tab" data-tab="settings">活动与风控</div>
        <div class="aae-tab" data-tab="logs">运行日志</div>
      </div>

      <div class="aae-body">
        <div id="aae-view-progress"></div>
        <div id="aae-view-rules" style="display:none;"></div>
        <div id="aae-view-settings" style="display:none;"></div>
        <div id="aae-view-logs" style="display:none;"></div>
      </div>
    `;
    document.body.appendChild(panel);

    const fabMoved = makeDraggable(fab, fab);
    makeDraggable(panel, panel.querySelector('#aae-drag-handle'));

    fab.addEventListener('click', () => {
      if (fabMoved()) return;
      state.panelOpen = !state.panelOpen;
      panel.classList.toggle('hidden', !state.panelOpen);
    });
    panel.querySelector('#aae-btn-hide').addEventListener('click', () => {
      state.panelOpen = false;
      panel.classList.add('hidden');
    });

    panel.querySelector('#aae-btn-preview').addEventListener('click', () => startTask('preview'));
    panel.querySelector('#aae-btn-live').addEventListener('click', () => startTask('live'));
    panel.querySelector('#aae-btn-pause').addEventListener('click', () => {
      state.pauseRequested = !state.pauseRequested;
      scheduleRender();
    });
    panel.querySelector('#aae-btn-stop').addEventListener('click', () => {
      state.stopRequested = true;
      state.pauseRequested = false;
      clearCruiseTimers();
      scheduleRender();
    });

    const chkCruise = panel.querySelector('#aae-chk-cruise');
    chkCruise.checked = Boolean(cfg.autoCruiseEnabled);
    chkCruise.addEventListener('change', () => {
      cfg.autoCruiseEnabled = chkCruise.checked;
      saveConfig(cfg);
      if (cfg.autoCruiseEnabled) {
        pushLog('info', `已开启定时巡航（每 ${cfg.cruiseIntervalHours} 小时自动跑一轮）`);
        if (state.phase === 'idle' || state.phase === 'done' || state.phase === 'error') {
          startTask('cruise');
        }
      } else {
        clearCruiseTimers();
        if (state.phase === 'cruise_wait') state.phase = 'idle';
        pushLog('info', '已关闭定时巡航');
      }
      scheduleRender();
    });

    panel.querySelectorAll('.aae-tab').forEach((tabEl) => {
      tabEl.addEventListener('click', () => {
        state.activeTab = tabEl.dataset.tab;
        if (state.activeTab === 'rules') renderRulesEditor();
        if (state.activeTab === 'settings') renderSettingsEditor();
        scheduleRender();
      });
    });

    function readRulesFromDom(box) {
      const list = [];
      box.querySelectorAll("#aae-rule-rows .aae-rule-row").forEach((row) => {
        const scope = row.querySelector(".aae-r-scope").value;
        const sku = row.querySelector(".aae-r-sku").value;
        const floorPrice = row.querySelector(".aae-r-floor").value;
        if (sku.trim() || floorPrice !== "") {
          list.push({ scope: scope.trim(), sku: sku.trim(), floorPrice: Number(floorPrice) || 0 });
        }
      });
      return list;
    }

    function renderRulesEditor() {
      const box = panel.querySelector("#aae-view-rules");
      const rowsHtml = cfg.rules.map((r, i) => `
        <div class="aae-rule-row" data-idx="${i}">
          <input class="aae-input aae-r-scope" placeholder="留空=全店，或填SPU/关键词" value="${escapeHtml(r.scope || "")}" />
          <input class="aae-input aae-r-sku" placeholder="如 16in/40cm" value="${escapeHtml(r.sku)}" />
          <input class="aae-input aae-r-floor" type="number" step="0.01" min="0.01" placeholder="底价¥" value="${escapeHtml(r.floorPrice)}" />
          <button class="aae-btn aae-btn-sm aae-r-del" type="button" style="color:#f87171;">删</button>
        </div>
      `).join("");

      const noticeColor = lastRuleNotice.tone === "success" ? "#86efac"
        : lastRuleNotice.tone === "error" ? "#fca5a5"
          : lastRuleNotice.tone === "warn" ? "#fde047" : "#93c5fd";
      const noticeHtml = lastRuleNotice.text
        ? `<div id="aae-rule-notice" style="margin-bottom:8px;padding:6px 9px;border-radius:6px;background:#0b1220;border:1px solid #334155;color:${noticeColor};font-size:11px;">${escapeHtml(lastRuleNotice.text)}</div>`
        : `<div id="aae-rule-notice" style="display:none;margin-bottom:8px;padding:6px 9px;border-radius:6px;background:#0b1220;border:1px solid #334155;color:#93c5fd;font-size:11px;"></div>`;

      box.innerHTML = `
        <div class="aae-card">
          <div class="aae-card-title">按 SKU 规格设置底价（严格防亏钱：商品内所有 SKU 都命中规则且达标才报）</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <button class="aae-btn aae-btn-sm" id="aae-rule-add" type="button">+ 添加一行</button>
            <button class="aae-btn aae-btn-sm aae-btn-blue" id="aae-rule-extract" type="button" ${isExtractingSkus ? "disabled" : ""}>${isExtractingSkus ? "提取中..." : "一键提取店铺SKU"}</button>
            <button class="aae-btn aae-btn-sm aae-btn-primary" id="aae-rule-save" type="button">保存规则</button>
            <button class="aae-btn aae-btn-sm" id="aae-rule-clear" type="button" style="color:#fca5a5;">清空规则</button>
            <span style="color:#94a3b8;font-size:11px;align-self:center;margin-left:auto;">判断：活动价 ${cfg.compareMode === "gt" ? ">" : ">="} 底价</span>
          </div>
          ${noticeHtml}
          <div class="aae-rule-row" style="color:#94a3b8;font-size:11px;margin-bottom:4px;">
            <span>商品限定（可选）</span><span>SKU 规格（精确/子串匹配）</span><span>底价 (¥)</span><span>操作</span>
          </div>
          <div id="aae-rule-rows">${rowsHtml || "<div style=\"color:#94a3b8;padding:8px 0;\">暂无规则，请点「+ 添加一行」或「一键提取店铺SKU」</div>"}</div>
        </div>
        <details class="aae-card">
          <summary style="cursor:pointer;font-weight:600;color:#cbd5e1;">批量文本编辑（兼容单店巡查格式：规格|底价 或 商品限定|规格|底价）</summary>
          <textarea id="aae-rule-bulk" class="aae-textarea" rows="6" style="width:100%;margin-top:8px;box-sizing:border-box;">${escapeHtml(rulesToText(cfg.rules))}</textarea>
          <div style="margin-top:6px;display:flex;gap:8px;align-items:center;">
            <button class="aae-btn aae-btn-sm aae-btn-primary" id="aae-rule-bulk-apply" type="button">应用文本规则</button>
            <span id="aae-rule-bulk-msg" style="color:#94a3b8;font-size:11px;"></span>
          </div>
        </details>
      `;

      const setNotice = (tone, text) => {
        lastRuleNotice = { tone, text };
        const el = box.querySelector("#aae-rule-notice");
        if (!el) return;
        el.style.display = text ? "" : "none";
        el.style.color = tone === "success" ? "#86efac" : tone === "error" ? "#fca5a5" : tone === "warn" ? "#fde047" : "#93c5fd";
        el.textContent = text;
      };

      box.querySelector("#aae-rule-add").addEventListener("click", () => {
        const draft = readRulesFromDom(box);
        draft.push({ scope: "", sku: "", floorPrice: 16 });
        cfg.rules = draft;
        renderRulesEditor();
      });

      const extractBtn = box.querySelector("#aae-rule-extract");
      extractBtn.addEventListener("click", async () => {
        // 先保留当前表格中有效的规则
        const validDraft = readRulesFromDom(box).map(sanitizeRule).filter(Boolean);
        if (validDraft.length) saveConfig({ ...cfg, rules: validDraft });
        extractBtn.disabled = true;
        extractBtn.textContent = "提取中...";
        setNotice("info", "正在连接活动接口抽样店铺 SKU，请稍候（约 3~12 秒）...");
        const res = await extractStoreSkusToRules((progressText) => {
          extractBtn.textContent = "提取中...";
          setNotice("info", progressText);
        });
        lastRuleNotice = { tone: res.tone || "info", text: res.message || "" };
        renderRulesEditor();
      });

      box.querySelector("#aae-rule-clear").addEventListener("click", () => {
        if (!cfg.rules.length) return;
        if (!window.confirm(`确认清空当前店铺（${MALL_ID}）全部 ${cfg.rules.length} 条 SKU 底价规则？`)) return;
        saveConfig({ ...cfg, rules: [] });
        lastRuleNotice = { tone: "warn", text: "已清空本店铺规则，现在可点「一键提取店铺SKU」或手动添加" };
        pushLog("warn", "已清空全部 SKU 底价规则");
        renderRulesEditor();
      });

      box.querySelectorAll(".aae-r-del").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.closest(".aae-rule-row").dataset.idx);
          cfg.rules.splice(idx, 1);
          saveConfig(cfg);
          lastRuleNotice = { tone: "info", text: `已删除 1 条规则，当前剩余 ${cfg.rules.length} 条` };
          renderRulesEditor();
          pushLog("info", `已删除 1 条规则，当前剩余 ${cfg.rules.length} 条`);
        });
      });

      box.querySelector("#aae-rule-save").addEventListener("click", () => {
        const nextRules = readRulesFromDom(box).map(sanitizeRule).filter(Boolean);
        saveConfig({ ...cfg, rules: nextRules });
        lastRuleNotice = { tone: "success", text: `已保存 ${cfg.rules.length} 条 SKU 底价规则（仅对当前店铺 ${MALL_ID} 生效）` };
        renderRulesEditor();
        pushLog("success", `已保存 ${cfg.rules.length} 条 SKU 底价规则`);
      });

      box.querySelector("#aae-rule-bulk-apply").addEventListener("click", () => {
        const txt = box.querySelector("#aae-rule-bulk").value;
        const { rules, errors } = parseRulesText(txt);
        const msgEl = box.querySelector("#aae-rule-bulk-msg");
        if (errors.length) {
          msgEl.style.color = "#f87171";
          msgEl.textContent = errors[0];
          return;
        }
        saveConfig({ ...cfg, rules });
        lastRuleNotice = { tone: "success", text: `批量导入成功，当前共 ${cfg.rules.length} 条规则` };
        renderRulesEditor();
        pushLog("success", `批量导入成功，当前共 ${cfg.rules.length} 条规则`);
      });
    }

    function renderSettingsEditor() {
      const box = panel.querySelector('#aae-view-settings');
      const enabledSet = new Set(cfg.enabledTypes.map(Number));
      const typesHtml = ACTIVITY_TYPE_META.map((m) => `
        <label class="aae-chk">
          <input type="checkbox" class="aae-type-chk" value="${m.type}" ${enabledSet.has(m.type) ? 'checked' : ''} />
          <span>${escapeHtml(m.name)} (${m.type})</span>
          ${m.clearance ? '<span class="aae-warn-pill">清仓</span>' : ''}
        </label>
      `).join('');

      box.innerHTML = `
        <div class="aae-card">
          <div class="aae-card-title">活动类型与清仓保护</div>
          <label class="aae-chk" style="margin-bottom:8px;padding:6px 8px;background:#1e293b;border-radius:6px;">
            <input type="checkbox" id="aae-s-clearance" ${cfg.allowClearance ? 'checked' : ''} />
            <span>允许报名清仓活动（默认关闭；开启后才会扫描 27 清仓甩卖 / 127 清仓进阶 及含「清仓」活动）</span>
          </label>
          <div class="aae-type-grid">${typesHtml}</div>
        </div>
        <div class="aae-card">
          <div class="aae-card-title">价格校验与佳同级风控参数</div>
          <div class="aae-setting-grid">
            <label>底价比较方式：
              <select id="aae-s-cmp" class="aae-select" style="width:100%;margin-top:4px;">
                <option value="gte" ${cfg.compareMode === 'gte' ? 'selected' : ''}>活动价 >= 底价（含等于）</option>
                <option value="gt" ${cfg.compareMode === 'gt' ? 'selected' : ''}>活动价 > 底价（严格大于）</option>
              </select>
            </label>
            <label>最低实算折扣下限（0=不限，60=6折）：
              <input id="aae-s-disc" class="aae-input" type="number" min="0" max="99" value="${cfg.minDiscountThreshold}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label>最低覆盖站点数（1=不限，可设10）：
              <input id="aae-s-sites" class="aae-input" type="number" min="1" max="100" value="${cfg.minSiteCount}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label>活动库存上限（0=不限，超过则跳过）：
              <input id="aae-s-maxstock" class="aae-input" type="number" min="0" value="${cfg.maxActivityStock}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label>单批提交商品数（建议 10~20）：
              <input id="aae-s-batch" class="aae-input" type="number" min="1" max="50" value="${cfg.batchSize}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label>请求间隔 ms（建议 1500~3000）：
              <input id="aae-s-delay" class="aae-input" type="number" min="600" max="20000" value="${cfg.requestDelayMs}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label>手动执行轮次（1~20）：
              <input id="aae-s-rounds" class="aae-input" type="number" min="1" max="20" value="${cfg.manualRounds}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label>定时巡航间隔（小时，1~24）：
              <input id="aae-s-cruiseh" class="aae-input" type="number" min="1" max="24" value="${cfg.cruiseIntervalHours}" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
          </div>
          <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;">
            <label>排除关键词（活动名/商品标题/货号，逗号或换行分隔）：
              <input id="aae-s-exclude" class="aae-input" value="${escapeHtml(cfg.excludeKeywords)}" placeholder="例如：破冰,测试款" style="width:100%;margin-top:4px;box-sizing:border-box;" />
            </label>
            <label class="aae-chk"><input type="checkbox" id="aae-s-skiptier" ${cfg.skipTieredActivity ? 'checked' : ''} /><span>直接跳过含阶梯折上折的活动（不勾选则自动按三档最低价校验底价）</span></label>
            <label class="aae-chk"><input type="checkbox" id="aae-s-cny" ${cfg.requireCnyOnly ? 'checked' : ''} /><span>仅校验 CNY 人民币商品（非 CNY 自动跳过防误判亏钱）</span></label>
          </div>
          <div style="margin-top:10px;">
            <button class="aae-btn aae-btn-primary" id="aae-s-save" type="button">保存设置</button>
          </div>
        </div>
      `;

      box.querySelector('#aae-s-save').addEventListener('click', () => {
        const allowClearance = box.querySelector('#aae-s-clearance').checked;
        const enabledTypes = Array.from(box.querySelectorAll('.aae-type-chk:checked')).map((el) => Number(el.value));
        saveConfig({
          ...cfg,
          allowClearance,
          enabledTypes,
          compareMode: box.querySelector('#aae-s-cmp').value,
          minDiscountThreshold: Number(box.querySelector('#aae-s-disc').value),
          minSiteCount: Number(box.querySelector('#aae-s-sites').value),
          maxActivityStock: Number(box.querySelector('#aae-s-maxstock').value),
          batchSize: Number(box.querySelector('#aae-s-batch').value),
          requestDelayMs: Number(box.querySelector('#aae-s-delay').value),
          manualRounds: Number(box.querySelector('#aae-s-rounds').value),
          cruiseIntervalHours: Number(box.querySelector('#aae-s-cruiseh').value),
          excludeKeywords: box.querySelector('#aae-s-exclude').value,
          skipTieredActivity: box.querySelector('#aae-s-skiptier').checked,
          requireCnyOnly: box.querySelector('#aae-s-cny').checked,
        });
        panel.querySelector('#aae-cruise-hrs').textContent = String(cfg.cruiseIntervalHours);
        pushLog('success', `配置已保存（清仓=${cfg.allowClearance ? '允许' : '跳过'}，类型 ${cfg.enabledTypes.length} 个）`);
        scheduleRender();
      });
    }

    function renderDynamicViews() {
      const running = ['preview', 'enrolling', 'waiting', 'paused'].includes(state.phase);
      fab.classList.toggle('running', running || state.phase === 'cruise_wait');

      const pct = state.totalActivities > 0
        ? Math.min(100, Math.round((state.doneActivities / state.totalActivities) * 100))
        : (state.phase === 'done' ? 100 : 0);

      const fabTxt = running
        ? `${phaseLabel(state.phase)} ${pct}% (${state.doneActivities}/${state.totalActivities})`
        : state.phase === 'cruise_wait'
          ? `巡航待机 ${formatCountdown(state.nextCruiseAt)}`
          : `活动自动报名 v${SCRIPT_VERSION}`;
      fab.querySelector('#aae-fab-txt').textContent = fabTxt;

      const badge = panel.querySelector('#aae-status-badge');
      badge.className = `aae-badge aae-badge-${state.phase}`;
      badge.textContent = state.phase === 'cruise_wait'
        ? `巡航倒计时 ${formatCountdown(state.nextCruiseAt)}`
        : phaseLabel(state.phase);

      panel.querySelector('#aae-btn-preview').disabled = running;
      panel.querySelector('#aae-btn-live').disabled = running;
      const pauseBtn = panel.querySelector('#aae-btn-pause');
      pauseBtn.disabled = !running;
      pauseBtn.textContent = state.pauseRequested ? '继续' : '暂停';
      panel.querySelector('#aae-btn-stop').disabled = !running && state.phase !== 'cruise_wait';
      chkCruise.checked = Boolean(cfg.autoCruiseEnabled);

      const roundInfo = state.totalRounds > 1 ? `第 ${state.roundIndex}/${state.totalRounds} 轮 · ` : '';
      const barLeft = state.totalActivities > 0
        ? `${roundInfo}活动进度 ${state.doneActivities} / ${state.totalActivities}（规则过滤 ${state.skippedActivities} 个）`
        : (state.phase === 'cruise_wait'
          ? `定时巡航已开启，下次自动报名倒计时：${formatCountdown(state.nextCruiseAt)}`
          : `就绪：已配置 ${cfg.rules.length} 条 SKU 底价规则，清仓=${cfg.allowClearance ? '允许' : '已拦截'}`);
      panel.querySelector('#aae-bar-left').textContent = barLeft;
      panel.querySelector('#aae-bar-right').textContent = `${pct}%`;
      panel.querySelector('#aae-bar-fill').style.width = `${pct}%`;

      const cur = state.currentActivity;
      const curActEl = panel.querySelector('#aae-current-act');
      if (cur) {
        const stillTxt = cur.stillCount != null ? ` · 约剩 ${cur.stillCount} 款` : '';
        curActEl.firstElementChild.textContent =
          `当前 [${cur.typeName}] ${cur.name}（第 ${cur.page} 页${stillTxt}｜本活动扫 ${cur.scanned} 达标 ${cur.eligible} 成功 ${cur.success} 跳过 ${cur.skipped}）`;
      } else {
        curActEl.firstElementChild.textContent = '当前活动：暂无';
      }
      panel.querySelector('#aae-backoff-txt').textContent = state.backoffText || '';

      panel.querySelector('#aae-kpi-acts').textContent = `${state.doneActivities}/${state.totalActivities}`;
      panel.querySelector('#aae-kpi-scan').textContent = String(state.totals.scannedProducts);
      panel.querySelector('#aae-kpi-elig').textContent = String(state.totals.eligibleProducts);
      panel.querySelector('#aae-kpi-ok').textContent = String(state.totals.successProducts);
      panel.querySelector('#aae-kpi-fail').textContent = String(state.totals.failProducts);
      panel.querySelector('#aae-kpi-skip').textContent = String(state.totals.skippedProducts);

      panel.querySelectorAll('.aae-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === state.activeTab));
      ['progress', 'rules', 'settings', 'logs'].forEach((name) => {
        panel.querySelector(`#aae-view-${name}`).style.display = state.activeTab === name ? '' : 'none';
      });

      if (state.activeTab === 'progress') {
        const view = panel.querySelector('#aae-view-progress');
        const filtered = state.records.filter((r) => state.recordFilter === 'all' || r.status === state.recordFilter);
        const rows = filtered.slice(0, 200).map((r) => {
          const tagLabel = r.status === 'success' ? '成功' : r.status === 'preview_ok' ? '预览可报' : r.status === 'fail' ? '失败' : '跳过';
          return `
            <tr>
              <td><span class="aae-tag aae-tag-${r.status}">${tagLabel}</span></td>
              <td title="${escapeHtml(r.activityName)}">${escapeHtml(r.activityName).slice(0, 20)}</td>
              <td title="${escapeHtml(r.productName)}">${escapeHtml(r.productId)}</td>
              <td>${escapeHtml(r.spec)}</td>
              <td>${escapeHtml(r.daily)}</td>
              <td style="color:#fbbf24;font-weight:600;">${escapeHtml(r.activityPrice)}</td>
              <td>${escapeHtml(r.floorPrice)}</td>
              <td title="${escapeHtml(r.reason)}">${escapeHtml(r.reason)}</td>
            </tr>
          `;
        }).join('');

        view.innerHTML = `
          <div style="display:flex;gap:6px;margin-bottom:8px;align-items:center;flex-wrap:wrap;">
            <button class="aae-btn aae-btn-sm ${state.recordFilter === 'all' ? 'aae-btn-blue' : ''}" data-rf="all" type="button">全部 (${state.records.length})</button>
            <button class="aae-btn aae-btn-sm ${state.recordFilter === 'preview_ok' ? 'aae-btn-blue' : ''}" data-rf="preview_ok" type="button">预览可报</button>
            <button class="aae-btn aae-btn-sm ${state.recordFilter === 'success' ? 'aae-btn-blue' : ''}" data-rf="success" type="button">报名成功</button>
            <button class="aae-btn aae-btn-sm ${state.recordFilter === 'fail' ? 'aae-btn-blue' : ''}" data-rf="fail" type="button">失败</button>
            <button class="aae-btn aae-btn-sm ${state.recordFilter === 'skipped' ? 'aae-btn-blue' : ''}" data-rf="skipped" type="button">已跳过</button>
            <button class="aae-btn aae-btn-sm" id="aae-export-csv" type="button" style="margin-left:auto;">导出 CSV</button>
          </div>
          <table class="aae-table">
            <thead>
              <tr><th>状态</th><th>活动</th><th>SPU</th><th>规格</th><th>日常价</th><th>活动价</th><th>底价</th><th>判定/结果</th></tr>
            </thead>
            <tbody>${rows || '<tr><td colspan="8" style="text-align:center;color:#94a3b8;padding:24px;">暂无记录，点击上方「仅扫描预览」或「开始自动报名」查看实时进度</td></tr>'}</tbody>
          </table>
        `;
        view.querySelectorAll('[data-rf]').forEach((b) => {
          b.addEventListener('click', () => {
            state.recordFilter = b.dataset.rf;
            scheduleRender();
          });
        });
        view.querySelector('#aae-export-csv').addEventListener('click', exportRecordsCsv);
      }

      if (state.activeTab === 'logs') {
        const view = panel.querySelector('#aae-view-logs');
        const filtered = state.logs.filter((l) => state.logFilter === 'all' || l.level === state.logFilter);
        const lines = filtered.slice(0, 250).map((l) =>
          `<div class="aae-log-line aae-log-${l.level}">[${l.time}] ${escapeHtml(l.message)}</div>`
        ).join('');
        view.innerHTML = `
          <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <button class="aae-btn aae-btn-sm ${state.logFilter === 'all' ? 'aae-btn-blue' : ''}" data-lf="all" type="button">全部</button>
            <button class="aae-btn aae-btn-sm ${state.logFilter === 'success' ? 'aae-btn-blue' : ''}" data-lf="success" type="button">成功</button>
            <button class="aae-btn aae-btn-sm ${state.logFilter === 'warn' ? 'aae-btn-blue' : ''}" data-lf="warn" type="button">告警</button>
            <button class="aae-btn aae-btn-sm ${state.logFilter === 'error' ? 'aae-btn-blue' : ''}" data-lf="error" type="button">错误</button>
            <button class="aae-btn aae-btn-sm" id="aae-log-clear" type="button" style="margin-left:auto;">清空日志</button>
          </div>
          <div>${lines || '<div style="color:#94a3b8;padding:16px;text-align:center;">暂无日志</div>'}</div>
        `;
        view.querySelectorAll('[data-lf]').forEach((b) => {
          b.addEventListener('click', () => {
            state.logFilter = b.dataset.lf;
            scheduleRender();
          });
        });
        view.querySelector('#aae-log-clear').addEventListener('click', () => {
          state.logs = [];
          scheduleRender();
        });
      }
    }

    renderUiFn = renderDynamicViews;
    renderRulesEditor();
    renderSettingsEditor();
    renderDynamicViews();
  }

  function init() {
    mountUi();
    pushLog('info', `脚本已加载 v${SCRIPT_VERSION}（店铺 ${MALL_ID}），默认拦截清仓活动，建议先点「仅扫描预览」验证底价`);
    if (cfg.autoCruiseEnabled) {
      pushLog('info', '检测到定时巡航已开启，5 秒后自动启动新一轮巡航');
      scheduleNextCruise(5000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
