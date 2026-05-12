/**
 * 零售数据分析引擎 - 五大场景分析模块
 */

function sum(arr, key) { return arr.reduce((s, r) => s + (Number(r[key]) || 0), 0); }
function avg(arr, key) { return arr.length ? sum(arr, key) / arr.length : 0; }
function round(n, d = 2) { return Math.round(n * Math.pow(10, d)) / Math.pow(10, d); }
function groupBy(arr, key) {
  return arr.reduce((g, r) => { const k = String(r[key] || '未知'); (g[k] = g[k] || []).push(r); return g; }, {});
}
function pct(part, total) { return total ? round(part / total * 100, 1) : 0; }

const DEFAULT_PARAMS = {
  sales: { goodMarginThreshold: 30, normalMarginThreshold: 20, goodAttachRate: 3, normalAttachRate: 1.5 },
  category: { aThreshold: 70, bThreshold: 90, goodStockEfficiency: 5, highReturnRate: 5 },
  inventory: { goodTurnoverRate: 6, normalTurnoverRate: 3, overStockDays: 90, lowStockThreshold: 1 },
  promotion: { goodROI: 100, normalROI: 0, deepDiscount: 30 },
  consumer: { goodRepurchaseRate: 40, normalRepurchaseRate: 20, clvThreshold: 3000 }
};

// ==================== 1. 销售业绩分析 ====================
function analyzeSales(data, params = {}) {
  const config = { ...DEFAULT_PARAMS.sales, ...params };
  const totalSales = round(sum(data, '销售额'));
  const totalCost = round(sum(data, '成本'));
  const totalQty = sum(data, '销量');
  const totalCustomers = sum(data, '客户数');
  const grossProfit = round(totalSales - totalCost);
  const grossMargin = pct(grossProfit, totalSales);

  const byDate = groupBy(data, '日期');
  const dates = Object.keys(byDate).sort();
  const dailySales = dates.map(d => ({ date: d, sales: round(sum(byDate[d], '销售额')), qty: sum(byDate[d], '销量') }));

  let yoyGrowth = null, momGrowth = null;
  if (dailySales.length >= 2) {
    const last = dailySales[dailySales.length - 1].sales;
    const prev = dailySales[dailySales.length - 2].sales;
    momGrowth = round((last - prev) / prev * 100, 1);
  }

  const byCategory = groupBy(data, '品类');
  const categoryData = Object.entries(byCategory).map(([cat, items]) => ({
    category: cat, sales: round(sum(items, '销售额')), qty: sum(items, '销量'),
    profit: round(sum(items, '销售额') - sum(items, '成本')), pct: pct(sum(items, '销售额'), totalSales)
  })).sort((a, b) => b.sales - a.sales);

  const byStore = groupBy(data, '门店');
  const storeData = Object.entries(byStore).map(([store, items]) => ({
    store, sales: round(sum(items, '销售额')), qty: sum(items, '销量'),
    customers: sum(items, '客户数'), avgOrderValue: round(sum(items, '销售额') / (sum(items, '客户数') || 1))
  })).sort((a, b) => b.sales - a.sales);

  const attachRate = totalCustomers ? round(totalQty / totalCustomers, 1) : 0;
  const avgOrderValue = totalCustomers ? round(totalSales / totalCustomers, 2) : 0;
  const unitPrice = totalQty ? round(totalSales / totalQty, 2) : 0;

  const byProduct = groupBy(data, '商品名称');
  const topProducts = Object.entries(byProduct)
    .map(([name, items]) => ({ name, sales: round(sum(items, '销售额')), qty: sum(items, '销量') }))
    .sort((a, b) => b.sales - a.sales).slice(0, 10);

  const insights = generateSalesInsights({ totalSales, grossMargin, attachRate, avgOrderValue, momGrowth, yoyGrowth, categoryData }, config);
  const recommendations = generateSalesRecommendations({ grossMargin, attachRate, avgOrderValue, momGrowth, categoryData }, config);

  return {
    summary: { totalSales, totalCost, grossProfit, grossMargin, totalQty, totalCustomers, attachRate, avgOrderValue, unitPrice, yoyGrowth, momGrowth },
    dailyTrend: dailySales, categoryBreakdown: categoryData, storeBreakdown: storeData, topProducts, insights, recommendations
  };
}

function generateSalesInsights(ctx, config) {
  const insights = [];
  if (ctx.grossMargin > config.goodMarginThreshold) insights.push(`毛利率${ctx.grossMargin}%，盈利能力优秀`);
  else if (ctx.grossMargin > config.normalMarginThreshold) insights.push(`毛利率${ctx.grossMargin}%，盈利水平良好`);
  else insights.push(`毛利率${ctx.grossMargin}%，建议优化成本结构提升毛利`);

  if (ctx.attachRate > config.goodAttachRate) insights.push(`连带率${ctx.attachRate}，交叉销售能力突出`);
  else if (ctx.attachRate > config.normalAttachRate) insights.push(`连带率${ctx.attachRate}，有提升空间，建议加强关联推荐`);

  if (ctx.avgOrderValue > 200) insights.push(`客单价¥${ctx.avgOrderValue}，客户消费意愿较强`);
  else insights.push(`客单价¥${ctx.avgOrderValue}，建议通过满减/组合营销提升客单价`);

  if (ctx.momGrowth !== null) {
    if (ctx.momGrowth > 10) insights.push(`环比增长${ctx.momGrowth}%，业绩呈上升趋势`);
    else if (ctx.momGrowth < 0) insights.push(`环比下降${Math.abs(ctx.momGrowth)}%，需关注业绩下滑原因`);
  }

  if (ctx.categoryData.length > 0) {
    const top = ctx.categoryData[0];
    insights.push(`核心品类「${top.category}」贡献${top.pct}%销售额，应重点维护`);
  }
  return insights;
}

function generateSalesRecommendations(ctx, config) {
  const recs = [];
  if (ctx.grossMargin < config.normalMarginThreshold) recs.push('【毛利优化】毛利率偏低，建议：1)与供应商谈判降低采购成本；2)优化商品结构，提高高毛利商品占比；3)减少过度促销');
  if (ctx.attachRate < config.normalAttachRate) recs.push('【连带提升】连带率较低，建议：1)培训店员关联推荐话术；2)设置满减/买赠活动；3)优化商品陈列');
  if (ctx.avgOrderValue < 200) recs.push('【客单提升】客单价有提升空间，建议：1)设置满额包邮门槛；2)推出高价值套餐组合；3)推荐升级款商品');
  if (ctx.momGrowth !== null && ctx.momGrowth < 0) recs.push('【业绩止跌】业绩下滑需紧急关注，建议：1)分析下滑品类和门店；2)推出限时促销活动；3)加强会员召回营销');
  recs.push('【持续监控】建议每周监控核心品类销售趋势、门店坪效排名、新品动销率、会员复购率');
  return recs;
}

// ==================== 2. 品类管理分析 ====================
function analyzeCategory(data, params = {}) {
  const config = { ...DEFAULT_PARAMS.category, ...params };
  const totalSales = round(sum(data, '销售额'));
  const totalStock = sum(data, '库存量');
  const totalReturn = sum(data, '退货数');

  const byCategory = groupBy(data, '品类');
  const categories = Object.entries(byCategory).map(([cat, items]) => {
    const sales = round(sum(items, '销售额'));
    const cost = round(sum(items, '成本'));
    const stock = sum(items, '库存量');
    const qty = sum(items, '销量');
    const returnCount = sum(items, '退货数');
    return { category: cat, sales, cost, profit: round(sales - cost), salesPct: pct(sales, totalSales), stockPct: pct(stock, totalStock), stockEfficiency: stock ? round(sales / stock, 2) : 0, returnRate: qty ? round(returnCount / qty * 100, 1) : 0, skuCount: items.length, qty };
  }).sort((a, b) => b.sales - a.sales);

  let cumSales = 0;
  const abcData = categories.map(c => {
    cumSales += c.sales;
    const cumPct = pct(cumSales, totalSales);
    let grade = 'C';
    if (cumPct <= config.aThreshold) grade = 'A';
    else if (cumPct <= config.bThreshold) grade = 'B';
    return { ...c, cumPct, grade };
  });

  const gradeSummary = { A: 0, B: 0, C: 0 };
  abcData.forEach(c => gradeSummary[c.grade]++);

  const insights = generateCategoryInsights(abcData, gradeSummary, config);
  const recommendations = generateCategoryRecommendations(abcData, categories, config);

  return {
    summary: { totalCategories: categories.length, totalSKU: data.length, totalSales, totalStock, avgReturnRate: data.length ? round(totalReturn / sum(data, '销量') * 100, 1) : 0 },
    abcClassification: abcData, gradeSummary, categoryComparison: categories, insights, recommendations
  };
}

function generateCategoryInsights(abcData, gradeSummary, config) {
  const insights = [];
  insights.push(`A类品类${gradeSummary.A}个，贡献约${config.aThreshold}%销售额，为核心品类需重点保障`);
  insights.push(`B类品类${gradeSummary.B}个，贡献约${config.bThreshold - config.aThreshold}%销售额，有提升潜力`);
  insights.push(`C类品类${gradeSummary.C}个，贡献约${100 - config.bThreshold}%销售额，建议优化或淘汰低效SKU`);
  return insights;
}

function generateCategoryRecommendations(abcData, categories, config) {
  const recs = [];
  const aItems = abcData.filter(c => c.grade === 'A');
  const bItems = abcData.filter(c => c.grade === 'B');
  const cItems = abcData.filter(c => c.grade === 'C');
  
  if (bItems.length > 0) recs.push(`【B类培育】${bItems.length}个B类品类有提升潜力，建议增加营销推广投入并优化商品陈列`);
  cItems.forEach(item => {
    if (item.returnRate > config.highReturnRate) recs.push(`【${item.category}】C类品类退货率高(${item.returnRate}%)，建议检查商品质量或考虑淘汰`);
    if (item.stockEfficiency < 1) recs.push(`【${item.category}】C类品类库存效率极低，建议清仓处理并释放资金`);
  });
  recs.push('【持续优化】建议每月重新计算ABC分类、监控品类动销率、评估新品引入效果、清理滞销SKU');
  return recs;
}

// ==================== 3. 库存周转分析 ====================
function analyzeInventory(data, params = {}) {
  const config = { ...DEFAULT_PARAMS.inventory, ...params };
  const totalStartStock = sum(data, '期初库存');
  const totalEndStock = sum(data, '期末库存');
  const totalAvgStock = round((totalStartStock + totalEndStock) / 2);
  const totalSalesCost = round(sum(data, '销售成本'));
  const totalQty = sum(data, '销量');

  const turnoverRate = totalAvgStock ? round(totalSalesCost / totalAvgStock, 2) : 0;
  const turnoverDays = turnoverRate ? round(365 / turnoverRate, 1) : 0;

  const items = data.map(row => {
    const startStock = Number(row['期初库存']) || 0;
    const endStock = Number(row['期末库存']) || 0;
    const avgStock = round((startStock + endStock) / 2);
    const salesCost = Number(row['销售成本']) || 0;
    const qty = Number(row['销量']) || 0;
    const dailySales = Number(row['日均销量']) || 0;
    const safeStock = Number(row['安全库存']) || 0;

    const itemTurnoverRate = avgStock ? round(salesCost / avgStock, 2) : 0;
    const itemTurnoverDays = itemTurnoverRate ? round(365 / itemTurnoverRate, 1) : 0;
    const stockDays = dailySales ? round(endStock / dailySales, 1) : 999;

    return {
      name: row['商品名称'] || '未知', category: row['品类'] || '未知',
      startStock, endStock, avgStock, salesCost, qty, dailySales, safeStock,
      turnoverRate: itemTurnoverRate, turnoverDays: itemTurnoverDays, stockDays,
      isSlowMoving: qty === 0 && endStock > 0,
      isOverStock: stockDays > config.overStockDays,
      isLowStock: safeStock > 0 && endStock < safeStock * config.lowStockThreshold
    };
  });

  const slowMoving = items.filter(i => i.isSlowMoving);
  const overStock = items.filter(i => i.isOverStock);
  const lowStock = items.filter(i => i.isLowStock);

  const byCategory = groupBy(items, 'category');
  const categoryTurnover = Object.entries(byCategory).map(([cat, catItems]) => ({
    category: cat, avgTurnoverRate: round(catItems.reduce((s, i) => s + i.turnoverRate, 0) / catItems.length, 2),
    avgTurnoverDays: round(catItems.reduce((s, i) => s + i.turnoverDays, 0) / catItems.length, 1),
    totalStock: sum(catItems, 'endStock'), slowMovingCount: catItems.filter(i => i.isSlowMoving).length
  })).sort((a, b) => b.avgTurnoverRate - a.avgTurnoverRate);

  const stockDistribution = { healthy: items.filter(i => !i.isSlowMoving && !i.isOverStock && !i.isLowStock).length, slowMoving: slowMoving.length, overStock: overStock.length, lowStock: lowStock.length };

  const insights = generateInventoryInsights({ turnoverRate, turnoverDays, slowMoving, overStock, lowStock }, config);
  const recommendations = generateInventoryRecommendations({ turnoverRate, turnoverDays, slowMoving, overStock, lowStock, items }, config);

  return {
    summary: { totalSKU: items.length, totalAvgStock, totalSalesCost, turnoverRate, turnoverDays, slowMovingCount: slowMoving.length, overStockCount: overStock.length, lowStockCount: lowStock.length, slowMovingStockValue: round(sum(slowMoving, 'endStock')) },
    itemDetails: items.sort((a, b) => a.turnoverRate - b.turnoverRate), categoryTurnover, stockDistribution,
    slowMovingItems: slowMoving.map(i => ({ name: i.name, category: i.category, stock: i.endStock })),
    lowStockItems: lowStock.map(i => ({ name: i.name, category: i.category, current: i.endStock, safe: i.safeStock })),
    insights, recommendations
  };
}

function generateInventoryInsights(ctx, config) {
  const insights = [];
  if (ctx.turnoverRate >= config.goodTurnoverRate) insights.push(`整体周转率${ctx.turnoverRate}次/年，周转效率优秀`);
  else if (ctx.turnoverRate >= config.normalTurnoverRate) insights.push(`整体周转率${ctx.turnoverRate}次/年，周转效率良好`);
  else insights.push(`整体周转率仅${ctx.turnoverRate}次/年，存在库存积压风险，建议加速去化`);
  insights.push(`平均周转天数${ctx.turnoverDays}天，${ctx.turnoverDays > config.overStockDays ? '偏高，需优化' : '处于合理范围'}`);
  if (ctx.slowMoving.length > 0) insights.push(`发现${ctx.slowMoving.length}个滞销SKU，建议通过促销/打包清仓处理`);
  if (ctx.lowStock.length > 0) insights.push(`${ctx.lowStock.length}个商品低于安全库存，建议立即补货`);
  return insights;
}

function generateInventoryRecommendations(ctx, config) {
  const recs = [];
  if (ctx.turnoverRate < config.normalTurnoverRate) recs.push(`【周转优化】整体周转率偏低(${ctx.turnoverRate}次/年)，建议清理滞销库存、优化采购计划`);
  if (ctx.slowMoving.length > 0) recs.push(`【滞销清理】${ctx.slowMoving.length}个滞销SKU占用库存，建议打折清仓或退还供应商`);
  if (ctx.lowStock.length > 0) recs.push(`【补货计划】${ctx.lowStock.length}个商品低于安全库存，建议本周内完成补货`);
  recs.push('【库存管理】建议每周更新库存报表、检查滞销品清单、审核补货计划');
  return recs;
}

// ==================== 4. 促销效果分析 ====================
function analyzePromotion(data, params = {}) {
  const config = { ...DEFAULT_PARAMS.promotion, ...params };
  const totalPromoSales = round(sum(data, '促销销量'));
  const totalNormalSales = round(sum(data, '日常销量'));
  const totalPromoCost = round(sum(data, '促销成本'));

  const items = data.map(row => {
    const origPrice = Number(row['原价']) || 0;
    const promoPrice = Number(row['促销价']) || 0;
    const promoQty = Number(row['促销销量']) || 0;
    const normalQty = Number(row['日常销量']) || 0;
    const promoCost = Number(row['促销成本']) || 0;
    const days = Number(row['促销天数']) || 1;

    const discountDepth = origPrice ? round((origPrice - promoPrice) / origPrice * 100, 1) : 0;
    const uplift = normalQty ? round((promoQty - normalQty) / normalQty * 100, 1) : 0;
    const promoRevenue = round(promoQty * promoPrice);
    const normalRevenue = round(normalQty * origPrice);
    const incrementalRevenue = round(promoRevenue - normalRevenue);
    const roi = promoCost ? round((incrementalRevenue - promoCost) / promoCost * 100, 1) : 0;

    return {
      activity: row['活动名称'] || '未知', product: row['商品名称'] || '未知',
      origPrice, promoPrice, discountDepth, promoQty, normalQty, uplift,
      incrementalSales: Math.max(0, promoQty - normalQty), promoRevenue, normalRevenue, incrementalRevenue, promoCost, roi,
      costRatio: promoRevenue ? round(promoCost / promoRevenue * 100, 1) : 0, days, dailyAvgSales: round(promoQty / days, 0)
    };
  });

  const totalPromoRevenue = round(sum(items, 'promoRevenue'));
  const totalNormalRevenue = round(sum(items, 'normalRevenue'));
  const totalIncrementalRevenue = round(sum(items, 'incrementalRevenue'));
  const overallROI = totalPromoCost ? round((totalIncrementalRevenue - totalPromoCost) / totalPromoCost * 100, 1) : 0;
  const overallUplift = totalNormalSales ? round((totalPromoSales - totalNormalSales) / totalNormalSales * 100, 1) : 0;
  const avgDiscount = round(avg(items, 'discountDepth'), 1);

  const byActivity = groupBy(items, 'activity');
  const activityData = Object.entries(byActivity).map(([act, actItems]) => ({
    activity: act, totalRevenue: round(sum(actItems, 'promoRevenue')), totalCost: round(sum(actItems, 'promoCost')),
    roi: round(sum(actItems, 'incrementalRevenue') / (sum(actItems, 'promoCost') || 1) * 100, 1),
    uplift: round(sum(actItems, 'uplift') / actItems.length, 1), avgDiscount: round(avg(actItems, 'discountDepth'), 1)
  })).sort((a, b) => b.roi - a.roi);

  const insights = generatePromotionInsights({ overallROI, overallUplift, avgDiscount, activityData }, config);
  const recommendations = generatePromotionRecommendations({ overallROI, overallUplift, avgDiscount, activityData }, config);

  return {
    summary: { totalActivities: activityData.length, totalProducts: items.length, totalPromoRevenue, totalNormalRevenue, totalIncrementalRevenue, totalPromoCost, overallROI, overallUplift, avgDiscount },
    activityComparison: activityData, productDetails: items.sort((a, b) => b.roi - a.roi),
    discountSalesRelation: items.map(i => ({ x: i.discountDepth, y: i.uplift, product: i.product })),
    insights, recommendations
  };
}

function generatePromotionInsights(ctx, config) {
  const insights = [];
  if (ctx.overallROI > config.goodROI) insights.push(`整体促销ROI ${ctx.overallROI}%，促销效果显著`);
  else if (ctx.overallROI > config.normalROI) insights.push(`整体促销ROI ${ctx.overallROI}%，促销有正向收益`);
  else insights.push(`整体促销ROI为负，促销活动亏损，需重新评估策略`);
  if (ctx.overallUplift > 50) insights.push(`整体增量提升${ctx.overallUplift}%，促销拉动效果明显`);
  else if (ctx.overallUplift > 0) insights.push(`整体增量提升${ctx.overallUplift}%，促销有一定效果但不够显著`);
  insights.push(`平均折扣深度${ctx.avgDiscount}%，${ctx.avgDiscount > config.deepDiscount ? '折扣力度较大，注意利润保护' : '折扣力度适中'}`);
  if (ctx.activityData.length > 0) {
    const best = ctx.activityData[0];
    insights.push(`最佳活动「${best.activity}」ROI ${best.roi}%，值得复用`);
  }
  return insights;
}

function generatePromotionRecommendations(ctx, config) {
  const recs = [];
  if (ctx.overallROI < config.normalROI) recs.push(`【ROI优化】整体促销ROI为负(${ctx.overallROI}%)，建议减少无效促销、提高促销门槛`);
  if (ctx.avgDiscount > config.deepDiscount) recs.push(`【折扣控制】平均折扣深度${ctx.avgDiscount}%过高，建议采用满减替代直降`);
  recs.push('【促销规划】建议建立促销活动档案、A/B测试不同折扣深度、分析促销后销售回落情况');
  return recs;
}

// ==================== 5. 消费者行为分析 ====================
function analyzeConsumer(data, params = {}) {
  const config = { ...DEFAULT_PARAMS.consumer, ...params };
  const totalOrders = data.length;
  const totalRevenue = round(sum(data, '订单金额'));
  const uniqueCustomers = new Set(data.map(r => r['客户ID'])).size;
  const avgOrderValue = totalOrders ? round(totalRevenue / totalOrders, 2) : 0;

  const byCustomer = groupBy(data, '客户ID');
  const customerData = Object.entries(byCustomer).map(([id, orders]) => {
    const amounts = orders.map(o => Number(o['订单金额']) || 0);
    const dates = orders.map(o => String(o['订单日期'] || '')).sort();
    return {
      customerId: id, orderCount: orders.length, totalAmount: round(amounts.reduce((s, a) => s + a, 0)),
      avgAmount: round(amounts.reduce((s, a) => s + a, 0) / orders.length, 2),
      lastOrderDate: dates[dates.length - 1], firstOrderDate: dates[0],
      categories: [...new Set(orders.map(o => o['品类'] || '未知'))]
    };
  });

  const now = new Date();
  const rfmScores = customerData.map(c => {
    const recencyDays = Math.max(1, Math.floor((now - new Date(c.lastOrderDate)) / (1000 * 60 * 60 * 24)));
    let rScore = recencyDays <= 30 ? 5 : recencyDays <= 60 ? 4 : recencyDays <= 90 ? 3 : recencyDays <= 180 ? 2 : 1;
    let fScore = c.orderCount >= 10 ? 5 : c.orderCount >= 7 ? 4 : c.orderCount >= 4 ? 3 : c.orderCount >= 2 ? 2 : 1;
    let mScore = c.totalAmount >= 5000 ? 5 : c.totalAmount >= 3000 ? 4 : c.totalAmount >= 1000 ? 3 : c.totalAmount >= 500 ? 2 : 1;

    let segment = '一般挽留客户';
    if (rScore >= 4 && fScore >= 4 && mScore >= 4) segment = '重要价值客户';
    else if (rScore < 3 && fScore >= 4 && mScore >= 4) segment = '重要保持客户';
    else if (rScore >= 4 && fScore < 3 && mScore >= 4) segment = '重要发展客户';
    else if (rScore < 3 && fScore < 3 && mScore >= 4) segment = '重要挽留客户';
    else if (rScore >= 4 && fScore >= 4 && mScore < 3) segment = '一般价值客户';
    else if (rScore >= 4 && fScore < 3 && mScore < 3) segment = '一般发展客户';

    return { ...c, rScore, fScore, mScore, rfmTotal: rScore + fScore + mScore, segment, recencyDays };
  });

  const segmentGroups = groupBy(rfmScores, 'segment');
  const segmentDistribution = Object.entries(segmentGroups).map(([seg, customers]) => ({
    segment: seg, count: customers.length, pct: pct(customers.length, rfmScores.length),
    totalRevenue: round(sum(customers, 'totalAmount')), avgRevenue: round(avg(customers, 'totalAmount'), 2)
  })).sort((a, b) => b.count - a.count);

  const repurchaseCustomers = rfmScores.filter(c => c.orderCount >= 2).length;
  const repurchaseRate = pct(repurchaseCustomers, rfmScores.length);

  const aovBuckets = [0, 100, 300, 500, 1000, 2000, 5000, Infinity];
  const aovDistribution = [];
  for (let i = 0; i < aovBuckets.length - 1; i++) {
    const label = i === 0 ? '0-100' : i === aovBuckets.length - 2 ? `${aovBuckets[i]}+` : `${aovBuckets[i]}-${aovBuckets[i + 1]}`;
    const count = rfmScores.filter(c => c.avgAmount >= aovBuckets[i] && c.avgAmount < aovBuckets[i + 1]).length;
    aovDistribution.push({ range: label, count });
  }

  const freqBuckets = [1, 2, 3, 5, 10, Infinity];
  const freqDistribution = [];
  for (let i = 0; i < freqBuckets.length - 1; i++) {
    const label = i === 0 ? '1次' : i === freqBuckets.length - 2 ? `${freqBuckets[i]}次+` : `${freqBuckets[i]}-${freqBuckets[i + 1] - 1}次`;
    const count = rfmScores.filter(c => c.orderCount >= freqBuckets[i] && c.orderCount < freqBuckets[i + 1]).length;
    freqDistribution.push({ range: label, count });
  }

  const avgFreq = round(totalOrders / uniqueCustomers, 2);
  const clv = round(avgOrderValue * avgFreq * 3, 2);

  const insights = generateConsumerInsights({ repurchaseRate, avgOrderValue, clv, segmentDistribution }, config);
  const recommendations = generateConsumerRecommendations({ repurchaseRate, avgOrderValue, clv, segmentDistribution, rfmScores }, config);

  return {
    summary: { totalCustomers: uniqueCustomers, totalOrders, totalRevenue, avgOrderValue, avgFreq, repurchaseRate, clv },
    segmentDistribution, topCustomers: rfmScores.sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 20),
    aovDistribution, freqDistribution, rfmScores, insights, recommendations
  };
}

function generateConsumerInsights(ctx, config) {
  const insights = [];
  if (ctx.repurchaseRate > config.goodRepurchaseRate) insights.push(`复购率${ctx.repurchaseRate}%，客户忠诚度较高`);
  else if (ctx.repurchaseRate > config.normalRepurchaseRate) insights.push(`复购率${ctx.repurchaseRate}%，有提升空间，建议加强会员运营`);
  else insights.push(`复购率仅${ctx.repurchaseRate}%，客户留存堪忧，需重点改善`);
  insights.push(`客户生命周期价值(CLV)估算¥${ctx.clv}，${ctx.clv > config.clvThreshold ? '客户价值较高' : '建议通过交叉销售提升CLV'}`);
  const vipCount = ctx.segmentDistribution.find(s => s.segment === '重要价值客户');
  if (vipCount) insights.push(`重要价值客户${vipCount.count}人(${vipCount.pct}%)，贡献¥${vipCount.totalRevenue}，需重点维护`);
  return insights;
}

function generateConsumerRecommendations(ctx, config) {
  const recs = [];
  if (ctx.repurchaseRate < config.normalRepurchaseRate) recs.push(`【留存急救】复购率仅${ctx.repurchaseRate}%，建议建立会员积分体系、设置首单后复购券`);
  if (ctx.clv < config.clvThreshold) recs.push(`【价值提升】客户CLV偏低(¥${ctx.clv})，建议推出高价值套餐、开展交叉销售`);
  const vip = ctx.segmentDistribution.find(s => s.segment === '重要价值客户');
  if (vip && vip.count > 0) recs.push(`【VIP维护】${vip.count}位重要价值客户，建议配备专属客服、新品优先体验`);
  recs.push('【会员运营】建议每月更新RFM分层、制定分层运营策略、监控各层转化率');
  return recs;
}

module.exports = { analyzeSales, analyzeCategory, analyzeInventory, analyzePromotion, analyzeConsumer };
