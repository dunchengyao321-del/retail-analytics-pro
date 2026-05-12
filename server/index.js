const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const xlsx = require('xlsx');
const fs = require('fs');
const { analyzeSales, analyzeCategory, analyzeInventory, analyzePromotion, analyzeConsumer } = require('./analytics');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// 反馈数据存储（内存存储，重启后清空）
const feedbackStore = [];

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${file.fieldname}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Routes
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

// Upload and analyze data
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: '请上传文件' });
    const scenario = req.body.scenario;
    if (!scenario) return res.status(400).json({ error: '请指定分析场景' });

    // 解析参数配置
    let params = {};
    if (req.body.params) {
      try { params = JSON.parse(req.body.params); } catch (e) {}
    }

    const filePath = req.file.path;
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawData = xlsx.utils.sheet_to_json(sheet, { defval: '' });

    if (rawData.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: '文件中没有数据' });
    }

    let result;
    switch (scenario) {
      case 'sales': result = analyzeSales(rawData, params); break;
      case 'category': result = analyzeCategory(rawData, params); break;
      case 'inventory': result = analyzeInventory(rawData, params); break;
      case 'promotion': result = analyzePromotion(rawData, params); break;
      case 'consumer': result = analyzeConsumer(rawData, params); break;
      default:
        fs.unlinkSync(filePath);
        return res.status(400).json({ error: '未知分析场景' });
    }

    fs.unlinkSync(filePath);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error(err);
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: '数据分析失败: ' + err.message });
  }
});

// Download template
app.get('/api/template/:scenario', (req, res) => {
  const scenario = req.params.scenario;
  const templatePath = path.join(__dirname, '..', 'public', 'templates', `${scenario}-template.xlsx`);
  if (!fs.existsSync(templatePath)) {
    return res.status(404).json({ error: '模板不存在' });
  }
  res.download(templatePath, `${scenario}-template.xlsx`);
});

// 提交反馈
app.post('/api/feedback', (req, res) => {
  try {
    const { type, content, contact, scenario } = req.body;
    if (!type || !content) {
      return res.status(400).json({ error: '请填写反馈类型和内容' });
    }
    
    const feedback = {
      id: Date.now().toString(),
      type,
      content,
      contact: contact || '',
      scenario: scenario || '',
      timestamp: new Date().toISOString(),
      ip: req.ip
    };
    
    feedbackStore.push(feedback);
    console.log('📧 收到新反馈:', feedback);
    
    res.json({ success: true, message: '反馈提交成功，感谢您的建议！' });
  } catch (err) {
    res.status(500).json({ error: '提交失败: ' + err.message });
  }
});

// 获取反馈列表
app.get('/api/feedback', (req, res) => {
  res.json({ success: true, data: feedbackStore });
});

// 获取分析逻辑说明
app.get('/api/logic/:scenario', (req, res) => {
  const scenario = req.params.scenario;
  const logicDocs = {
    sales: {
      title: '销售业绩分析逻辑',
      description: '从渠道、商品、客群三大维度拆解销售业绩',
      metrics: [
        { name: '销售额', formula: 'Σ(销量 × 单价)', desc: '最基础的业绩指标' },
        { name: '毛利率', formula: '(销售额 - 成本) / 销售额 × 100%', desc: '衡量盈利能力' },
        { name: '客单价', formula: '销售额 / 客户数', desc: '反映客户消费水平' },
        { name: '连带率', formula: '销量 / 客户数', desc: '衡量交叉销售能力' },
        { name: '环比增长', formula: '(本期 - 上期) / 上期 × 100%', desc: '短期趋势变化' }
      ],
      process: [
        '1. 读取日期、门店、品类、商品、销量、销售额、成本、客户数字段',
        '2. 按日期聚合计算每日销售趋势',
        '3. 按品类分组计算品类贡献度',
        '4. 按门店分组计算门店排名',
        '5. 计算同比环比（需至少14天数据）',
        '6. 识别TOP10商品'
      ]
    },
    category: {
      title: '品类管理分析逻辑',
      description: '基于ABC分类法优化商品结构',
      metrics: [
        { name: 'ABC分类', formula: '按销售额累计占比排序', desc: 'A类(70%)、B类(20%)、C类(10%)' },
        { name: '品类贡献度', formula: '品类销售额 / 总销售额 × 100%', desc: '各品类对总营收的贡献' },
        { name: '库存效率', formula: '品类销售额 / 品类库存', desc: '衡量库存投入产出比' },
        { name: '退货率', formula: '退货数 / 销量 × 100%', desc: '反映商品质量与匹配度' }
      ],
      process: [
        '1. 读取品类、商品名称、销售额、销量、成本、库存量、退货数字段',
        '2. 按品类分组汇总销售额、利润、库存',
        '3. 按销售额降序排序，计算累计占比',
        '4. 根据累计占比划分ABC等级',
        '5. 计算各品类的库存效率',
        '6. 生成品类-库存矩阵分析'
      ]
    },
    inventory: {
      title: '库存周转分析逻辑',
      description: '优化库存管理效率与现金流',
      metrics: [
        { name: '库存周转率', formula: '销售成本 / 平均库存', desc: '一定周期内库存周转次数' },
        { name: '周转天数', formula: '365 / 周转率', desc: '卖完一轮库存所需天数' },
        { name: '滞销品', formula: '销量=0 且 库存>0', desc: '识别不动销商品' },
        { name: '安全库存预警', formula: '当前库存 < 安全库存', desc: '缺货风险识别' }
      ],
      process: [
        '1. 读取商品名称、品类、期初库存、期末库存、销量、销售成本、日均销量、安全库存字段',
        '2. 计算平均库存 = (期初 + 期末) / 2',
        '3. 计算单品周转率 = 销售成本 / 平均库存',
        '4. 计算周转天数 = 365 / 周转率',
        '5. 识别滞销品（销量=0）和积压品（库存天数>90天）',
        '6. 识别低库存商品（当前库存 < 安全库存）'
      ]
    },
    promotion: {
      title: '促销效果分析逻辑',
      description: '评估促销活动的真实投入产出',
      metrics: [
        { name: '促销ROI', formula: '(增量营收 - 促销成本) / 促销成本 × 100%', desc: '促销活动的核心效果指标' },
        { name: '折扣深度', formula: '(原价 - 促销价) / 原价 × 100%', desc: '促销力度' },
        { name: '增量增益', formula: '(促销销量 - 日常销量) / 日常销量 × 100%', desc: '促销带来的净增量' },
        { name: '费效比', formula: '促销成本 / 促销营收 × 100%', desc: '营销费用效率' }
      ],
      process: [
        '1. 读取活动名称、商品名称、原价、促销价、促销销量、日常销量、促销成本、促销天数字段',
        '2. 计算折扣深度 = (原价 - 促销价) / 原价',
        '3. 计算增量增益 = (促销销量 - 日常销量) / 日常销量',
        '4. 计算增量营收 = 促销营收 - 正常营收',
        '5. 计算促销ROI = (增量营收 - 促销成本) / 促销成本',
        '6. 按活动分组对比各活动效果'
      ]
    },
    consumer: {
      title: '消费者行为分析逻辑',
      description: '基于RFM模型进行客户分群',
      metrics: [
        { name: 'R(最近消费)', formula: '距今天数', desc: '0-30天=5分, 31-60天=4分...' },
        { name: 'F(消费频率)', formula: '订单次数', desc: '≥10次=5分, ≥7次=4分...' },
        { name: 'M(消费金额)', formula: '累计消费', desc: '≥5000=5分, ≥3000=4分...' },
        { name: 'CLV', formula: '客单价 × 购买频率 × 客户生命周期', desc: '客户生命周期价值估算' }
      ],
      process: [
        '1. 读取客户ID、订单日期、订单金额、商品名称、品类字段',
        '2. 按客户ID聚合订单数据',
        '3. 计算R分：根据最近消费时间距今天数评分',
        '4. 计算F分：根据消费频率评分',
        '5. 计算M分：根据累计消费金额评分',
        '6. 根据R/F/M组合划分8类客户群体',
        '7. 计算复购率和客户CLV'
      ]
    }
  };
  
  const doc = logicDocs[scenario];
  if (!doc) return res.status(404).json({ error: '分析逻辑说明不存在' });
  res.json({ success: true, data: doc });
});

app.listen(PORT, () => {
  console.log(`🚀 零售数据分析大师已启动: http://localhost:${PORT}`);
});
