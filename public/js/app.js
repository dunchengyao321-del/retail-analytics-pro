/**
 * 零售数据分析大师 - 前端交互
 */
const SCENARIOS = {
  sales: { title: '销售业绩分析', desc: '全面掌握销售趋势、品类贡献、门店表现，从渠道、商品、客群三大维度拆解业绩增长动力。', tags: ['营收趋势', '同比环比', '品类贡献', '坪效分析', '连带率'], template: 'sales-template.xlsx', params: [
    { key: 'goodMarginThreshold', label: '优秀毛利率阈值(%)', type: 'number', default: 30, min: 0, max: 100 },
    { key: 'normalMarginThreshold', label: '良好毛利率阈值(%)', type: 'number', default: 20, min: 0, max: 100 },
    { key: 'goodAttachRate', label: '优秀连带率阈值', type: 'number', default: 3, min: 0, step: 0.1 },
    { key: 'normalAttachRate', label: '良好连带率阈值', type: 'number', default: 1.5, min: 0, step: 0.1 }
  ]},
  category: { title: '品类管理分析', desc: '基于ABC分类法优化商品结构，识别核心品类与长尾SKU，提升品类贡献度和库存效率。', tags: ['ABC分类', '品类贡献度', '库存效率', '退货率', 'SKU优化'], template: 'category-template.xlsx', params: [
    { key: 'aThreshold', label: 'A类品类累计占比(%)', type: 'number', default: 70, min: 50, max: 90 },
    { key: 'bThreshold', label: 'B类品类累计占比(%)', type: 'number', default: 90, min: 70, max: 100 },
    { key: 'goodStockEfficiency', label: '优秀库存效率阈值', type: 'number', default: 5, min: 0, step: 0.1 },
    { key: 'highReturnRate', label: '高退货率阈值(%)', type: 'number', default: 5, min: 0, max: 100 }
  ]},
  inventory: { title: '库存周转分析', desc: '从周转率、周转天数、滞销品识别、安全库存预警等维度，优化库存管理效率与现金流。', tags: ['周转率', '周转天数', '滞销品识别', '安全库存', '库存预警'], template: 'inventory-template.xlsx', params: [
    { key: 'goodTurnoverRate', label: '优秀周转率阈值(次/年)', type: 'number', default: 6, min: 0, step: 0.1 },
    { key: 'normalTurnoverRate', label: '良好周转率阈值(次/年)', type: 'number', default: 3, min: 0, step: 0.1 },
    { key: 'overStockDays', label: '积压库存天数阈值(天)', type: 'number', default: 90, min: 30, max: 365 },
    { key: 'lowStockThreshold', label: '低库存倍数阈值', type: 'number', default: 1, min: 0.1, max: 2, step: 0.1 }
  ]},
  promotion: { title: '促销效果分析', desc: '评估促销活动的真实投入产出，计算ROI、增量增益，避免"看起来涨了但实际亏钱"的陷阱。', tags: ['促销ROI', '增量增益', '折扣深度', '费效比', '活动对比'], template: 'promotion-template.xlsx', params: [
    { key: 'goodROI', label: '优秀ROI阈值(%)', type: 'number', default: 100, min: 0 },
    { key: 'normalROI', label: '良好ROI阈值(%)', type: 'number', default: 0 },
    { key: 'deepDiscount', label: '深度折扣阈值(%)', type: 'number', default: 30, min: 0, max: 100 }
  ]},
  consumer: { title: '消费者行为分析', desc: '基于RFM模型进行客户分群，量化客户生命周期价值，洞察消费行为模式，精准运营。', tags: ['RFM模型', '客户分层', '复购率', '客单价分布', 'CLV估算'], template: 'consumer-template.xlsx', params: [
    { key: 'goodRepurchaseRate', label: '优秀复购率阈值(%)', type: 'number', default: 40, min: 0, max: 100 },
    { key: 'normalRepurchaseRate', label: '良好复购率阈值(%)', type: 'number', default: 20, min: 0, max: 100 },
    { key: 'clvThreshold', label: 'CLV价值阈值(元)', type: 'number', default: 3000, min: 0 }
  ]}
};

let currentScenario = 'sales', chartInstances = [];

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initUpload();
  initTemplateDownload();
  initFeedback();
  initLogicModal();
  initParamsPanel();
});

function initNavigation() {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const scenario = tab.dataset.scenario;
      if (scenario === currentScenario) return;
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentScenario = scenario;
      updateScenarioHero();
      renderParamsPanel();
      hideResults();
    });
  });
}

function updateScenarioHero() {
  const config = SCENARIOS[currentScenario];
  document.getElementById('heroTitle').textContent = config.title;
  document.getElementById('heroDesc').textContent = config.desc;
  document.getElementById('heroTags').innerHTML = config.tags.map(t => `<span class="tag">${t}</span>`).join('');
}

function initParamsPanel() {
  renderParamsPanel();
  document.getElementById('toggleParams').addEventListener('click', () => {
    const body = document.getElementById('paramsBody');
    const btn = document.getElementById('toggleParams');
    body.classList.toggle('collapsed');
    btn.classList.toggle('collapsed');
    btn.textContent = body.classList.contains('collapsed') ? '▶' : '▼';
  });
  document.getElementById('resetParams').addEventListener('click', () => { renderParamsPanel(); alert('参数已恢复默认值'); });
}

function renderParamsPanel() {
  const config = SCENARIOS[currentScenario];
  const grid = document.getElementById('paramsGrid');
  grid.innerHTML = config.params.map(param => `
    <div class="param-item">
      <label for="param-${param.key}">${param.label}</label>
      <input type="${param.type}" id="param-${param.key}" value="${param.default}" ${param.min !== undefined ? `min="${param.min}"` : ''} ${param.max !== undefined ? `max="${param.max}"` : ''} ${param.step !== undefined ? `step="${param.step}"` : ''}>
    </div>
  `).join('');
}

function getCurrentParams() {
  const config = SCENARIOS[currentScenario];
  const params = {};
  config.params.forEach(param => {
    const input = document.getElementById(`param-${param.key}`);
    params[param.key] = parseFloat(input?.value) || param.default;
  });
  return params;
}

function initLogicModal() {
  document.getElementById('showLogicBtn').addEventListener('click', showLogicModal);
  document.getElementById('logicModalClose').addEventListener('click', hideLogicModal);
  document.getElementById('logicModal').addEventListener('click', (e) => { if (e.target.id === 'logicModal') hideLogicModal(); });
}

async function showLogicModal() {
  try {
    const res = await fetch(`/api/logic/${currentScenario}`);
    const result = await res.json();
    if (result.success) {
      const data = result.data;
      document.getElementById('logicModalTitle').textContent = data.title;
      document.getElementById('logicModalBody').innerHTML = `
        <div class="logic-section-content">
          <p style="color: var(--text-secondary); margin-bottom: 20px;">${data.description}</p>
          <h4>📊 核心指标与计算公式</h4>
          <div class="logic-metrics">${data.metrics.map(m => `<div class="logic-metric-item"><div class="metric-name">${m.name}</div><div class="metric-formula">${m.formula}</div><div class="metric-desc">${m.desc}</div></div>`).join('')}</div>
          <h4>🔄 分析流程</h4>
          <div class="logic-process"><ol>${data.process.map(p => `<li>${p}</li>`).join('')}</ol></div>
        </div>`;
      document.getElementById('logicModal').style.display = 'flex';
    }
  } catch (err) { alert('加载分析逻辑失败: ' + err.message); }
}

function hideLogicModal() { document.getElementById('logicModal').style.display = 'none'; }

function initFeedback() {
  const toggle = document.getElementById('feedbackToggle');
  const panel = document.getElementById('feedbackPanel');
  const close = document.getElementById('feedbackClose');
  toggle.addEventListener('click', () => { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; });
  close.addEventListener('click', () => { panel.style.display = 'none'; });
  document.getElementById('submitFeedback').addEventListener('click', submitFeedback);
}

async function submitFeedback() {
  const type = document.getElementById('feedbackType').value;
  const content = document.getElementById('feedbackContent').value.trim();
  const contact = document.getElementById('feedbackContact').value.trim();
  if (!content) { alert('请填写反馈内容'); return; }
  try {
    const res = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, content, contact, scenario: currentScenario }) });
    const result = await res.json();
    if (result.success) { alert(result.message); document.getElementById('feedbackContent').value = ''; document.getElementById('feedbackPanel').style.display = 'none'; }
    else alert('提交失败: ' + result.error);
  } catch (err) { alert('提交失败: ' + err.message); }
}

function initUpload() {
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  uploadArea.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('drag-over'); });
  uploadArea.addEventListener('dragleave', () => { uploadArea.classList.remove('drag-over'); });
  uploadArea.addEventListener('drop', (e) => { e.preventDefault(); uploadArea.classList.remove('drag-over'); if (e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]); });
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) { uploadFile(e.target.files[0]); fileInput.value = ''; } });
}

function uploadFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['xlsx', 'xls', 'csv'].includes(ext)) { alert('请上传 Excel 或 CSV 文件'); return; }
  if (file.size > 10 * 1024 * 1024) { alert('文件大小不能超过10MB'); return; }
  const formData = new FormData();
  formData.append('file', file);
  formData.append('scenario', currentScenario);
  formData.append('params', JSON.stringify(getCurrentParams()));
  showLoading();
  fetch('/api/upload', { method: 'POST', body: formData })
    .then(res => res.json())
    .then(result => { hideLoading(); if (result.success) renderResults(result.data); else alert('分析失败: ' + (result.error || '未知错误')); })
    .catch(err => { hideLoading(); alert('请求失败: ' + err.message); });
}

function initTemplateDownload() { document.getElementById('downloadTemplate').addEventListener('click', () => { window.open(`/api/template/${currentScenario}`, '_blank'); }); }
function showLoading() { document.getElementById('loadingSection').style.display = 'block'; document.getElementById('resultsSection').style.display = 'none'; }
function hideLoading() { document.getElementById('loadingSection').style.display = 'none'; }
function hideResults() { document.getElementById('resultsSection').style.display = 'none'; destroyCharts(); }
function destroyCharts() { chartInstances.forEach(c => c.destroy()); chartInstances = []; }

function renderResults(data) {
  destroyCharts();
  const section = document.getElementById('resultsSection');
  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (data.recommendations) renderRecommendations(data.recommendations);
  switch (currentScenario) {
    case 'sales': renderSalesResults(data); break;
    case 'category': renderCategoryResults(data); break;
    case 'inventory': renderInventoryResults(data); break;
    case 'promotion': renderPromotionResults(data); break;
    case 'consumer': renderConsumerResults(data); break;
  }
}

function renderRecommendations(recommendations) { document.getElementById('recommendationsList').innerHTML = recommendations.map(r => `<li>${r}</li>`).join(''); }
function renderKPIs(kpis) {
  const grid = document.getElementById('kpiGrid');
  grid.innerHTML = kpis.map((kpi, i) => `
    <div class="kpi-card ${kpi.type || ''} fade-in-up" style="animation-delay:${i * 0.05}s">
      <div class="kpi-label">${kpi.label}</div>
      <div class="kpi-value">${kpi.value}</div>
      ${kpi.change ? `<div class="kpi-change ${kpi.changeType || 'neutral'}">${kpi.change}</div>` : ''}
    </div>
  `).join('');
}
function renderInsights(insights) { document.getElementById('insightsList').innerHTML = insights.map(i => `<li>${i}</li>`).join(''); }
function createChart(canvasId, config) { const canvas = document.getElementById(canvasId); if (!canvas) return null; const ctx = canvas.getContext('2d'); const chart = new Chart(ctx, config); chartInstances.push(chart); return chart; }
function formatNumber(n) { if (n === null || n === undefined) return '-'; if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1) + '万'; return n.toLocaleString('zh-CN'); }
function formatMoney(n) { if (n === null || n === undefined) return '-'; return '¥' + formatNumber(n); }

// 销售业绩分析
function renderSalesResults(data) {
  const s = data.summary;
  renderKPIs([
    { label: '总销售额', value: formatMoney(s.totalSales) },
    { label: '毛利润', value: formatMoney(s.grossProfit), type: 'success' },
    { label: '毛利率', value: s.grossMargin + '%', type: s.grossMargin > 25 ? 'success' : 'warning' },
    { label: '总销量', value: formatNumber(s.totalQty) + '件', type: 'info' },
    { label: '客单价', value: formatMoney(s.avgOrderValue) },
    { label: '连带率', value: s.attachRate, type: s.attachRate > 2 ? 'success' : 'warning' }
  ]);
  renderInsights(data.insights);
  document.getElementById('chartsGrid').innerHTML = `
    <div class="chart-card"><h3>📈 每日销售趋势</h3><div class="chart-container"><canvas id="salesTrendChart"></canvas></div></div>
    <div class="chart-card"><h3>🥧 品类销售占比</h3><div class="chart-container"><canvas id="categoryPieChart"></canvas></div></div>
    <div class="chart-card"><h3>🏪 门店销售排名</h3><div class="chart-container"><canvas id="storeBarChart"></canvas></div></div>
    <div class="chart-card"><h3>🏆 TOP10商品</h3><div class="chart-container"><canvas id="topProductsChart"></canvas></div></div>`;
  const colors = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
  createChart('salesTrendChart', { type: 'line', data: { labels: data.dailyTrend.map(d => d.date), datasets: [{ label: '销售额', data: data.dailyTrend.map(d => d.sales), borderColor: '#4F46E5', backgroundColor: 'rgba(79,70,229,0.1)', fill: true, tension: 0.4, pointRadius: 3 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { callback: v => '¥' + formatNumber(v) } } } } });
  createChart('categoryPieChart', { type: 'doughnut', data: { labels: data.categoryBreakdown.map(c => c.category), datasets: [{ data: data.categoryBreakdown.map(c => c.sales), backgroundColor: colors.slice(0, data.categoryBreakdown.length), borderWidth: 2, borderColor: '#fff' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } } });
  createChart('storeBarChart', { type: 'bar', data: { labels: data.storeBreakdown.map(s => s.store), datasets: [{ label: '销售额', data: data.storeBreakdown.map(s => s.sales), backgroundColor: 'rgba(79,70,229,0.7)', borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { callback: v => '¥' + formatNumber(v) } } } } });
  createChart('topProductsChart', { type: 'bar', data: { labels: data.topProducts.map(p => p.name), datasets: [{ label: '销售额', data: data.topProducts.map(p => p.sales), backgroundColor: 'rgba(16,185,129,0.7)', borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { callback: v => '¥' + formatNumber(v) } } } } });
  document.getElementById('tableCard').style.display = 'none';
}

// 品类管理分析
function renderCategoryResults(data) {
  const s = data.summary;
  renderKPIs([
    { label: '品类总数', value: s.totalCategories, type: 'info' },
    { label: 'SKU总数', value: s.totalSKU },
    { label: '总销售额', value: formatMoney(s.totalSales), type: 'success' },
    { label: '总库存量', value: formatNumber(s.totalStock), type: 'warning' },
    { label: '平均退货率', value: s.avgReturnRate + '%', type: s.avgReturnRate > 5 ? 'danger' : 'success' },
    { label: 'A类品类', value: data.gradeSummary.A + '个', type: 'success' }
  ]);
  renderInsights(data.insights);
  document.getElementById('chartsGrid').innerHTML = `
    <div class="chart-card"><h3>📊 ABC分类分布</h3><div class="chart-container"><canvas id="abcChart"></canvas></div></div>
    <div class="chart-card"><h3>🥧 品类销售占比</h3><div class="chart-container"><canvas id="catSalesPie"></canvas></div></div>`;
  createChart('abcChart', { type: 'bar', data: { labels: data.abcClassification.map(c => c.category), datasets: [{ label: '销售额', data: data.abcClassification.map(c => c.sales), backgroundColor: data.abcClassification.map(c => c.grade === 'A' ? 'rgba(16,185,129,0.7)' : c.grade === 'B' ? 'rgba(245,158,11,0.7)' : 'rgba(239,68,68,0.7)'), borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: v => '¥' + formatNumber(v) } } } } });
  createChart('catSalesPie', { type: 'pie', data: { labels: data.categoryComparison.map(c => c.category), datasets: [{ data: data.categoryComparison.map(c => c.sales), backgroundColor: ['#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'] }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } } });
  renderTable('ABC分类详情', ['品类', '等级', '销售额', '利润', 'SKU数', '库存效率'], data.abcClassification.map(c => [c.category, `<span class="grade-${c.grade.toLowerCase()}">${c.grade}类</span>`, formatMoney(c.sales), formatMoney(c.profit), c.skuCount, c.stockEfficiency]));
}

// 库存周转分析
function renderInventoryResults(data) {
  const s = data.summary;
  renderKPIs([
    { label: 'SKU总数', value: s.totalSKU, type: 'info' },
    { label: '平均库存', value: formatNumber(s.totalAvgStock) },
    { label: '周转率', value: s.turnoverRate + '次/年', type: s.turnoverRate >= 4 ? 'success' : 'warning' },
    { label: '周转天数', value: s.turnoverDays + '天', type: s.turnoverDays <= 90 ? 'success' : 'danger' },
    { label: '滞销SKU', value: s.slowMovingCount + '个', type: s.slowMovingCount > 0 ? 'danger' : 'success' },
    { label: '缺货风险', value: s.lowStockCount + '个', type: s.lowStockCount > 0 ? 'warning' : 'success' }
  ]);
  renderInsights(data.insights);
  document.getElementById('chartsGrid').innerHTML = `
    <div class="chart-card"><h3>📊 库存健康度分布</h3><div class="chart-container"><canvas id="stockHealthChart"></canvas></div></div>
    <div class="chart-card"><h3>📈 品类周转率对比</h3><div class="chart-container"><canvas id="catTurnoverChart"></canvas></div></div>`;
  createChart('stockHealthChart', { type: 'doughnut', data: { labels: ['健康', '滞销', '积压', '低库存'], datasets: [{ data: [data.stockDistribution.healthy, data.stockDistribution.slowMoving, data.stockDistribution.overStock, data.stockDistribution.lowStock], backgroundColor: ['#10B981', '#EF4444', '#F59E0B', '#3B82F6'], borderWidth: 2, borderColor: '#fff' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } } });
  createChart('catTurnoverChart', { type: 'bar', data: { labels: data.categoryTurnover.map(c => c.category), datasets: [{ label: '周转率(次/年)', data: data.categoryTurnover.map(c => c.avgTurnoverRate), backgroundColor: data.categoryTurnover.map(c => c.avgTurnoverRate >= 4 ? 'rgba(16,185,129,0.7)' : 'rgba(245,158,11,0.7)'), borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } } });
  renderTable('库存周转明细', ['商品', '品类', '平均库存', '销量', '周转率', '周转天数', '状态'], data.itemDetails.slice(0, 30).map(i => [i.name, i.category, formatNumber(i.avgStock), formatNumber(i.qty), i.turnoverRate, i.turnoverDays, i.isSlowMoving ? '<span class="badge badge-danger">滞销</span>' : i.isOverStock ? '<span class="badge badge-warning">积压</span>' : i.isLowStock ? '<span class="badge badge-info">低库存</span>' : '<span class="badge badge-success">正常</span>']));
}

// 促销效果分析
function renderPromotionResults(data) {
  const s = data.summary;
  renderKPIs([
    { label: '活动总数', value: s.totalActivities, type: 'info' },
    { label: '促销总营收', value: formatMoney(s.totalPromoRevenue) },
    { label: '日常营收(对比)', value: formatMoney(s.totalNormalRevenue) },
    { label: '增量营收', value: formatMoney(s.totalIncrementalRevenue), type: s.totalIncrementalRevenue > 0 ? 'success' : 'danger' },
    { label: '整体ROI', value: s.overallROI + '%', type: s.overallROI > 50 ? 'success' : 'warning' },
    { label: '平均折扣深度', value: s.avgDiscount + '%', type: s.avgDiscount > 30 ? 'danger' : 'info' }
  ]);
  renderInsights(data.insights);
  document.getElementById('chartsGrid').innerHTML = `
    <div class="chart-card"><h3>📊 活动ROI对比</h3><div class="chart-container"><canvas id="activityRoiChart"></canvas></div></div>
    <div class="chart-card"><h3>💰 活动营收对比</h3><div class="chart-container"><canvas id="activityRevenueChart"></canvas></div></div>`;
  createChart('activityRoiChart', { type: 'bar', data: { labels: data.activityComparison.map(a => a.activity), datasets: [{ label: 'ROI(%)', data: data.activityComparison.map(a => a.roi), backgroundColor: data.activityComparison.map(a => a.roi > 50 ? 'rgba(16,185,129,0.7)' : a.roi > 0 ? 'rgba(245,158,11,0.7)' : 'rgba(239,68,68,0.7)'), borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } } } });
  createChart('activityRevenueChart', { type: 'bar', data: { labels: data.activityComparison.map(a => a.activity), datasets: [{ label: '促销营收', data: data.activityComparison.map(a => a.totalRevenue), backgroundColor: 'rgba(79,70,229,0.7)', borderRadius: 4 }, { label: '促销成本', data: data.activityComparison.map(a => a.totalCost), backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 4 }] }, options: { responsive: true, maintainAspectRatio: false } });
  renderTable('促销商品明细', ['活动', '商品', '原价', '促销价', '折扣', '促销销量', 'ROI'], data.productDetails.slice(0, 30).map(p => [p.activity, p.product, formatMoney(p.origPrice), formatMoney(p.promoPrice), p.discountDepth + '%', p.promoQty, p.roi + '%']));
}

// 消费者行为分析
function renderConsumerResults(data) {
  const s = data.summary;
  renderKPIs([
    { label: '客户总数', value: formatNumber(s.totalCustomers), type: 'info' },
    { label: '总订单数', value: formatNumber(s.totalOrders) },
    { label: '总营收', value: formatMoney(s.totalRevenue), type: 'success' },
    { label: '客单价', value: formatMoney(s.avgOrderValue) },
    { label: '复购率', value: s.repurchaseRate + '%', type: s.repurchaseRate > 40 ? 'success' : 'warning' },
    { label: '客户CLV', value: formatMoney(s.clv), type: 'info' }
  ]);
  renderInsights(data.insights);
  document.getElementById('chartsGrid').innerHTML = `
    <div class="chart-card"><h3>👥 RFM客户分层</h3><div class="chart-container"><canvas id="rfmChart"></canvas></div></div>
    <div class="chart-card"><h3>💰 客单价分布</h3><div class="chart-container"><canvas id="aovChart"></canvas></div></div>`;
  const colors = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];
  createChart('rfmChart', { type: 'doughnut', data: { labels: data.segmentDistribution.map(s => s.segment), datasets: [{ data: data.segmentDistribution.map(s => s.count), backgroundColor: colors.slice(0, data.segmentDistribution.length), borderWidth: 2, borderColor: '#fff' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } } });
  createChart('aovChart', { type: 'bar', data: { labels: data.aovDistribution.map(d => d.range), datasets: [{ label: '客户数', data: data.aovDistribution.map(d => d.count), backgroundColor: 'rgba(79,70,229,0.7)', borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } } });
  renderTable('客户RFM详情', ['客户ID', '订单数', '累计消费', '平均客单', 'R分', 'F分', 'M分', '客户分层'], data.topCustomers.slice(0, 30).map(c => [c.customerId, c.orderCount, formatMoney(c.totalAmount), formatMoney(c.avgAmount), c.rScore, c.fScore, c.mScore, `<span class="badge ${c.segment.includes('重要') ? 'badge-success' : 'badge-info'}">${c.segment}</span>`]));
}

function renderTable(title, headers, rows) {
  document.getElementById('tableTitle').textContent = '📋 ' + title;
  document.getElementById('tableHead').innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
  document.getElementById('tableBody').innerHTML = rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
  document.getElementById('tableCard').style.display = 'block';
}
