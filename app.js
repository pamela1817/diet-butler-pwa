/* 稳糖食谱管家 · 专属减脂库存轻应用核心逻辑 */
(() => {
  'use strict';

  const STORAGE_KEY = 'steady_diet_butler_state_v1';

  // ==================== 1. 专属用户档案与营养数据库 ====================
  const USER_PROFILE = {
    name: '律师小管家',
    gender: '女',
    age: 29,
    heightCm: 163,
    startWeight: 90.4,
    currentWeight: 83.0,
    stageTargetWeight: 80.0,
    dailyTargets: {
      kcal: 1600,
      protein: 108,
      carb: 165,
      fat: 54,
    },
    medicalNotes: [
      '空腹血糖 4.94 mmol/L、OGTT 2h 6.24 mmol/L（均在正常范围，非正式糖尿病前期诊断）',
      'HOMA-IR ≈ 3.4，提示胰岛素抵抗倾向，建议减重、适当减少精制主食',
      '既往有漏午餐后指尖血糖 3.4 mmol/L 低血糖史（头晕冷汗手抖），严禁断食、漏餐或极低碳水',
      '轻度胃炎史，宜清淡、避免长期空腹及过度辛辣油腻',
      '工作日带饭：不要汤类、干爽易复热；彩椒整颗洗净擦干不切开生吃',
    ],
  };

  // 每 100g / 100ml 或单件常见重量估算库（支持生重/熟重）
  const FOOD_DB = [
    { name: '鸡腿', aliases: ['琵琶腿', '蒸鸡腿', '去皮鸡腿', '鸡腿肉', '手枪腿'], cat: 'protein', unit: '个', gramsPerUnit: 130, kcal: 128, p: 19.8, c: 0.2, f: 5.0, note: '带皮蒸锁汁，吃前务必去皮去黄油（约130g去皮净肉/个）' },
    { name: '鸡蛋', aliases: ['水煮蛋', '荷包蛋', '卤蛋', '蛋'], cat: 'protein', unit: '个', gramsPerUnit: 55, kcal: 144, p: 13.0, c: 1.5, f: 9.5, note: '优质全蛋白，加餐防低血糖好帮手' },
    { name: '三全火锅丸子', aliases: ['火锅丸子', '丸子', '全家福丸子'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 175, p: 9.5, c: 16.0, f: 8.2, note: '冷冻保存，含一定淀粉和脂肪，单餐建议 100-120g' },
    { name: '猪梅花肉', aliases: ['梅花肉', '瘦猪肉', '猪肉'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 195, p: 19.0, c: 0.5, f: 13.0, note: '生重计，单餐推荐 90-120g 切片干炒' },
    { name: '瘦牛肉', aliases: ['牛肉', '牛里脊', '牛腱子'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 125, p: 21.5, c: 0.5, f: 4.0, note: '生重计，优质高蛋白低脂肉类' },
    { name: '虾仁', aliases: ['虾', '大虾', '虾滑'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 93, p: 18.5, c: 1.2, f: 1.2, note: '生重计，极低脂高蛋白' },
    { name: '千张', aliases: ['豆腐皮', '干豆腐', '豆制品'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 245, p: 24.5, c: 6.5, f: 13.5, note: '高蛋白植物豆制品，干炒耐复热' },
    { name: '纯牛奶', aliases: ['牛奶', '脱脂牛奶', '低脂牛奶', '拿铁'], cat: 'dairy', unit: 'ml', gramsPerUnit: 1, kcal: 62, p: 3.2, c: 4.8, f: 3.4, note: '工作日早餐/加餐常备，无额外加糖' },
    { name: '自制无糖酸奶', aliases: ['自制酸奶', '酸奶', '无糖酸奶'], cat: 'dairy', unit: 'g', gramsPerUnit: 1, kcal: 65, p: 3.5, c: 4.6, f: 3.5, note: '自制无糖，下午稳糖加餐佳品' },
    { name: '包菜', aliases: ['圆白菜', '卷心菜', '甘蓝', '手撕包菜', '莲花白'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 25, p: 1.5, c: 4.6, f: 0.2, note: '干爽耐复热，极适合做律师工作日便当！' },
    { name: '彩椒', aliases: ['甜椒', '灯笼椒', '生彩椒', '黄彩椒', '红彩椒'], cat: 'veg', unit: '个', gramsPerUnit: 150, kcal: 28, p: 1.0, c: 6.0, f: 0.2, note: '洗净擦干保持完整不切开、不去蒂装袋冷藏生吃' },
    { name: '西葫芦', aliases: ['角瓜', '茭瓜'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 19, p: 1.2, c: 3.2, f: 0.2, note: '鲜菜易失水，建议近2天优先炒食' },
    { name: '紫甘蓝', aliases: ['紫包菜'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 31, p: 1.4, c: 7.4, f: 0.2, note: '耐存放，清炒干爽脆甜' },
    { name: '白菜', aliases: ['大白菜', '娃娃菜'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 17, p: 1.4, c: 3.1, f: 0.2, note: '鲜菜优先消耗，炒便当时大火收干水汽' },
    { name: '冷冻豆角', aliases: ['豆角', '四季豆', '芸豆'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 34, p: 2.5, c: 6.7, f: 0.2, note: '冷冻耐放；务必沸水煮 5-6 分钟彻底熟透防中毒' },
    { name: '洋葱', aliases: ['圆葱'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 40, p: 1.1, c: 9.0, f: 0.2, note: '切丝爆香提味，减少油盐用量' },
    { name: '辣椒', aliases: ['青椒', '杭椒', '螺丝椒'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 26, p: 1.0, c: 5.4, f: 0.2, note: '轻度胃炎史，提香即可避免过度辛辣' },
    { name: '山东小米煎饼', aliases: ['小米煎饼', '煎饼'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 335, p: 9.2, c: 71.0, f: 1.6, note: '干爽耐携带，单餐参考 50-65g（约1张以内）' },
    { name: '自制南瓜馒头', aliases: ['南瓜馒头', '馒头'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 225, p: 6.8, c: 46.5, f: 1.2, note: '单餐参考 55-75g，避免空腹单吃' },
    { name: '熟米饭', aliases: ['米饭', '杂粮饭'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 116, p: 2.6, c: 25.6, f: 0.3, note: '熟重计，单餐参考 90-120g' },
    { name: '干面条', aliases: ['面条', '干面饼'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 350, p: 11.0, c: 73.0, f: 1.5, note: '生重计，单餐参考 40-55g，配足菜肉' },
    { name: '红薯', aliases: ['蜜薯', '榴莲蜜薯', '地瓜'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 99, p: 1.4, c: 23.1, f: 0.2, note: '属淀粉主食，单餐 100-140g 替代其他主食' },
    { name: '粉色芭乐', aliases: ['芭乐', '番石榴'], cat: 'fruit', unit: '个', gramsPerUnit: 200, kcal: 41, p: 1.1, c: 9.8, f: 0.4, note: '低 GI 优质完整水果，下午稳糖加餐推荐半个' },
    { name: '冰糖橘', aliases: ['橘子', '砂糖橘'], cat: 'fruit', unit: '个', gramsPerUnit: 65, kcal: 47, p: 0.8, c: 11.5, f: 0.2, note: '随餐或配蛋白食用，避免空腹多吃' },
    { name: '食用油', aliases: ['油', '花生油', '橄榄油', '玉米油'], cat: 'condiment', unit: 'g', gramsPerUnit: 1, kcal: 899, p: 0, c: 0, f: 99.9, note: '每餐炒菜控在 8g 左右，全天 20-24g' },
    { name: '生抽', aliases: ['酱油'], cat: 'condiment', unit: 'g', gramsPerUnit: 1, kcal: 55, p: 6.5, c: 7.0, f: 0, note: '常规 8-10g 调味即可' },
    { name: '坚果夹心面包', aliases: ['坚果面包', '开心果面包', '面包', '贝果', '吐司', '全麦面包'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 320, p: 9.0, c: 48.0, f: 10.0, note: '建议正餐菜肉后适量食用' },
    { name: '鸡胸肉', aliases: ['鸡胸', '鸡柳', '鸡肉'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 118, p: 23.0, c: 1.0, f: 2.0, note: '高蛋白低脂' },
    { name: '鱼肉', aliases: ['三文鱼', '鳕鱼', '鲈鱼', '巴沙鱼', '鱼'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 135, p: 20.0, c: 0, f: 5.5, note: '优质蛋白与不饱和脂肪' },
    { name: '豆腐', aliases: ['北豆腐', '南豆腐', '内酯豆腐', '豆干', '腐竹'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 98, p: 9.5, c: 3.5, f: 4.8, note: '温和护胃植物蛋白' },
    { name: '无糖豆浆', aliases: ['豆浆', '豆奶'], cat: 'dairy', unit: 'ml', gramsPerUnit: 1, kcal: 35, p: 3.2, c: 1.8, f: 1.6, note: '稳糖加餐好选择' },
    { name: '西兰花', aliases: ['花菜', '菜花'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 34, p: 2.8, c: 6.6, f: 0.4, note: '干爽耐复热便当蔬菜' },
    { name: '番茄', aliases: ['西红柿', '圣女果', '小番茄'], cat: 'veg', unit: '个', gramsPerUnit: 160, kcal: 19, p: 0.9, c: 3.9, f: 0.2, note: '低热清爽' },
    { name: '黄瓜', aliases: ['青瓜'], cat: 'veg', unit: '根', gramsPerUnit: 180, kcal: 16, p: 0.8, c: 3.0, f: 0.2, note: '脆爽加餐蔬菜' },
    { name: '绿叶菜', aliases: ['生菜', '菠菜', '油麦菜', '小白菜', '上海青', '青菜', '空心菜'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 20, p: 1.6, c: 3.2, f: 0.3, note: '高膳食纤维稳餐后血糖' },
    { name: '菌菇', aliases: ['香菇', '金针菇', '口蘑', '杏鲍菇', '木耳', '蘑菇'], cat: 'veg', unit: 'g', gramsPerUnit: 1, kcal: 28, p: 2.5, c: 5.0, f: 0.3, note: '鲜美高纤' },
    { name: '玉米', aliases: ['甜玉米', '糯玉米'], cat: 'carb', unit: '根', gramsPerUnit: 160, kcal: 112, p: 4.0, c: 22.8, f: 1.2, note: '优质粗粮主食' },
    { name: '燕麦片', aliases: ['燕麦', '麦片'], cat: 'carb', unit: 'g', gramsPerUnit: 1, kcal: 368, p: 13.0, c: 64.0, f: 6.5, note: '干重计，单餐 35-45g' },
    { name: '饺子', aliases: ['水饺', '蒸饺', '馄饨', '包子'], cat: 'carb', unit: '个', gramsPerUnit: 25, kcal: 210, p: 8.5, c: 26.0, f: 8.0, note: '注意搭配额外蔬菜稳血糖' },
    { name: '苹果', aliases: ['梨', '桃子', '橙子', '猕猴桃', '蓝莓', '草莓', '香蕉'], cat: 'fruit', unit: '个', gramsPerUnit: 160, kcal: 53, p: 0.4, c: 13.5, f: 0.2, note: '建议两餐之间或餐后适量吃' },
    { name: '原味坚果', aliases: ['坚果', '核桃', '巴旦木', '腰果', '开心果'], cat: 'protein', unit: 'g', gramsPerUnit: 1, kcal: 600, p: 18.0, c: 18.0, f: 52.0, note: '每次一小把约 10-15g 即可' },
  ];

  // 初始预置数据（已根据最新口述更新：清空牛肉、加入包菜、保留鸡腿与现有蔬菜）
  function createInitialState() {
    const today = getTodayStr();
    return {
      inventory: [
        { id: 'inv_chicken', name: '鸡腿', cat: 'protein', qty: 4, unit: '个', freshness: 'priority', note: '今早蒸鸡腿用，吃前去皮去黄油（约130g净肉/个）' },
        { id: 'inv_meatball', name: '三全火锅丸子', cat: 'protein', qty: 360, unit: 'g', freshness: 'frozen', note: '冷冻保存，单餐 100-120g 干炒' },
        { id: 'inv_milk', name: '纯牛奶', cat: 'dairy', qty: 1000, unit: 'ml', freshness: 'fresh', note: '早餐或下午加餐常备' },
        { id: 'inv_cabbage', name: '包菜', cat: 'veg', qty: 600, unit: 'g', freshness: 'fresh', note: '刚更新入库！干爽不出水，便当神菜' },
        { id: 'inv_pepper', name: '彩椒', cat: 'veg', qty: 4, unit: '个', freshness: 'fresh', note: '整颗洗净擦干不切开装袋冷藏生吃' },
        { id: 'inv_zucchini', name: '西葫芦', cat: 'veg', qty: 350, unit: 'g', freshness: 'priority', note: '鲜菜优先近2天消耗' },
        { id: 'inv_napa', name: '白菜', cat: 'veg', qty: 500, unit: 'g', freshness: 'priority', note: '鲜菜优先消耗，便当大火收汁' },
        { id: 'inv_purple', name: '紫甘蓝', cat: 'veg', qty: 400, unit: 'g', freshness: 'fresh', note: '耐放，清炒脆爽' },
        { id: 'inv_beans', name: '冷冻豆角', cat: 'veg', qty: 500, unit: 'g', freshness: 'frozen', note: '烹前务必沸水煮 5-6 分钟彻底熟透' },
        { id: 'inv_onion', name: '洋葱', cat: 'veg', qty: 300, unit: 'g', freshness: 'fresh', note: '切丝爆香提味' },
        { id: 'inv_chili', name: '辣椒', cat: 'veg', qty: 100, unit: 'g', freshness: 'fresh', note: '适量提香，护胃不重辣' },
        { id: 'inv_pancake', name: '山东小米煎饼', cat: 'carb', qty: 400, unit: 'g', freshness: 'fresh', note: '约7张，干爽好带，单餐 50-65g' },
        { id: 'inv_guava', name: '粉色芭乐', cat: 'fruit', qty: 1, unit: '个', freshness: 'priority', note: '下午稳糖加餐推荐吃半个' },
        { id: 'inv_beef', name: '瘦牛肉', cat: 'protein', qty: 0, unit: 'g', freshness: 'out', note: '已按你的同步清空，买菜可补货' },
      ],
      meals: [],
      weights: [
        { id: 'w1', date: '2025-12-01', kg: 90.4, standard: true, note: '历史起点记录' },
        { id: 'w2', date: '2026-11-02', kg: 84.0, standard: true, note: '早晨空腹标准称重' },
        { id: 'w3', date: '2026-11-17', kg: 82.7, standard: true, note: '此前晨重低点' },
        { id: 'w4', date: today, kg: 83.0, standard: true, note: '当前标准晨重（目标第一阶段 80.0kg）' },
      ],
      glucoses: [
        { id: 'g1', time: '2026-11-16 08:00', type: '空腹静脉', value: 4.94, symptom: '无（医院OGTT正常）' },
        { id: 'g2', time: '2026-11-16 10:00', type: 'OGTT 2h', value: 6.24, symptom: '无（医院OGTT正常）' },
        { id: 'g3', time: '既往记录', type: '漏午餐傍晚', value: 3.4, symptom: '头晕冷汗手抖，补糖后缓解' },
      ],
      messages: [
        {
          id: 'm_welcome',
          role: 'bot',
          time: getTimeStr(),
          text:
            '欢迎回到你的专属稳糖食谱管家！我已经把你的档案和最新库存都同步好了：\n\n' +
            '✅ 已清空【牛肉】，新增【包菜 600g】入库（包菜干爽不出水，超级适合做明天带去律所的便当！）\n' +
            '✅ 已屏蔽发芽土豆，默认开启「律师干爽便当模式（无汤、彩椒整颗生吃）」\n' +
            '🍗 今早你计划吃【蒸鸡腿】，记得去皮去黄油，并配约 50g 小米煎饼 + 牛奶或彩椒稳血糖。\n\n' +
            '你可以直接对我说人话，比如：\n' +
            '• “刚买了20个鸡蛋、400g猪梅花肉”\n' +
            '• “早上吃了1个去皮蒸鸡腿，50g小米煎饼，200ml牛奶”\n' +
            '• “今晚和明天便当吃什么？”\n' +
            '• “晨重 82.8 空腹已排便” 或 “餐前血糖 4.9”',
          tags: ['牛肉已清空', '包菜已入库', '目标 1600 kcal/天', '防低血糖护航'],
        },
      ],
      settings: {
        provider: 'local', // 'local' | 'deepseek' | 'gemini'
        deepseekKey: '',
        geminiKey: '',
        visionProvider: 'zhipu', // 'zhipu' | 'qwen' | 'gemini' | 'custom'
        visionKey: '',
        visionBaseUrl: '',
        visionModel: '',
        bentoDryMode: true,
        priorityFresh: true,
        includeWholePepper: true,
      },
      lastMealDate: today,
      updatedAt: 0,
    };
  }

  function getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getTimeStr() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  const CLOUD_CFG_KEY = 'steady_diet_butler_cloud_cfg_v1';
  const CLOUD_FILENAME = 'steady_diet_butler_sync.json';

  function loadCloudCfg() {
    try {
      const raw = localStorage.getItem(CLOUD_CFG_KEY);
      return raw ? Object.assign({ token: '', gistId: '', autoSync: true, lastSyncAt: '' }, JSON.parse(raw)) : { token: '', gistId: '', autoSync: true, lastSyncAt: '' };
    } catch {
      return { token: '', gistId: '', autoSync: true, lastSyncAt: '' };
    }
  }

  let cloudCfg = loadCloudCfg();
  let cloudSyncTimer = null;
  let isSyncingCloud = false;

  function saveCloudCfg() {
    try {
      localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cloudCfg));
    } catch {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const base = createInitialState();
      if (!raw) {
        ensureInventoryFreshnessFields(base.inventory);
        return base;
      }
      const parsed = JSON.parse(raw);
      const merged = Object.assign(base, parsed);
      merged.settings = Object.assign(base.settings, parsed.settings || {});
      ensureInventoryFreshnessFields(merged.inventory);
      return merged;
    } catch {
      const base = createInitialState();
      ensureInventoryFreshnessFields(base.inventory);
      return base;
    }
  }

  let state = loadState();

  function saveState(skipCloudPush = false) {
    if (!skipCloudPush) {
      state.updatedAt = Date.now();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('localStorage 保存失败:', e);
    }
    if (!skipCloudPush && cloudCfg.token && cloudCfg.autoSync) {
      scheduleCloudPush();
    }
  }

  function setSyncUI(status, text) {
    const dot = $('syncDot');
    const label = $('syncLabel');
    const detail = $('cloudSyncStatus');
    if (dot && label) {
      if (status === 'syncing') {
        dot.style.background = 'var(--amber)';
        label.textContent = '同步中...';
      } else if (status === 'ok') {
        dot.style.background = 'var(--brand)';
        label.textContent = cloudCfg.lastSyncAt ? `已同步 ${cloudCfg.lastSyncAt}` : '已云同步';
      } else if (status === 'error') {
        dot.style.background = 'var(--danger)';
        label.textContent = '同步异常';
      } else {
        dot.style.background = 'var(--ink-muted)';
        label.textContent = '未云同步';
      }
    }
    if (detail && text) {
      detail.style.color = status === 'error' ? 'var(--danger)' : status === 'ok' ? 'var(--brand)' : 'var(--ink-muted)';
      detail.textContent = text;
    }
  }

  function ghHeaders() {
    return {
      Authorization: `token ${cloudCfg.token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    };
  }

  async function findOrCreateCloudGist() {
    if (cloudCfg.gistId) {
      const check = await fetch(`https://api.github.com/gists/${cloudCfg.gistId}`, { headers: ghHeaders() });
      if (check.ok) return await check.json();
      cloudCfg.gistId = '';
    }

    // 自动查找已有私有云存档（换手机/电脑时只需填同一串 Token 自动配对）
    const listResp = await fetch('https://api.github.com/gists?per_page=30', { headers: ghHeaders() });
    if (!listResp.ok) {
      throw new Error(`GitHub 令牌无效或网络受限（状态码 ${listResp.status}）`);
    }
    const gists = await listResp.json();
    const existing = Array.isArray(gists) && gists.find((g) => g.files && g.files[CLOUD_FILENAME]);
    if (existing) {
      cloudCfg.gistId = existing.id;
      saveCloudCfg();
      const fullResp = await fetch(`https://api.github.com/gists/${existing.id}`, { headers: ghHeaders() });
      if (fullResp.ok) return await fullResp.json();
      return existing;
    }

    // 首次开启：自动创建一个私有 Gist（public: false）
    const createResp = await fetch('https://api.github.com/gists', {
      method: 'POST',
      headers: ghHeaders(),
      body: JSON.stringify({
        description: '稳糖食谱管家 · 个人私有云同步存档（请勿设为公开）',
        public: false,
        files: {
          [CLOUD_FILENAME]: { content: JSON.stringify(state, null, 2) },
        },
      }),
    });
    if (!createResp.ok) {
      throw new Error(`创建私有云空间失败（请确认令牌勾选了 gist 权限，状态码 ${createResp.status}）`);
    }
    const created = await createResp.json();
    cloudCfg.gistId = created.id;
    saveCloudCfg();
    return created;
  }

  async function pushStateToCloud(gistId) {
    const resp = await fetch(`https://api.github.com/gists/${gistId}`, {
      method: 'PATCH',
      headers: ghHeaders(),
      body: JSON.stringify({
        files: {
          [CLOUD_FILENAME]: { content: JSON.stringify(state, null, 2) },
        },
      }),
    });
    if (!resp.ok) throw new Error(`上传云端失败（状态码 ${resp.status}）`);
  }

  async function syncWithCloud(mode = 'smart', silent = false) {
    if (!cloudCfg.token || isSyncingCloud) return;
    isSyncingCloud = true;
    setSyncUI('syncing', '正在连接私有云空间同步数据...');

    try {
      const gist = await findOrCreateCloudGist();
      const fileObj = gist?.files?.[CLOUD_FILENAME];
      let remoteState = null;
      if (fileObj && fileObj.content) {
        try {
          remoteState = JSON.parse(fileObj.content);
        } catch {}
      }

      const localTs = Number(state.updatedAt) || 0;
      const remoteTs = Number(remoteState?.updatedAt) || 0;

      if (mode === 'push' || (mode === 'smart' && localTs > remoteTs)) {
        await pushStateToCloud(cloudCfg.gistId);
        cloudCfg.lastSyncAt = getTimeStr();
        saveCloudCfg();
        setSyncUI('ok', `✅ 已上传到私有云（${getTodayStr()} ${cloudCfg.lastSyncAt}），另一台设备打开即可自动同步！`);
        if (!silent) showToast('已同步到云端！');
      } else if (remoteState && remoteTs > localTs) {
        const base = createInitialState();
        state = Object.assign(base, remoteState);
        state.settings = Object.assign(base.settings, remoteState.settings || {});
        ensureInventoryFreshnessFields(state.inventory);
        saveState(true);
        cloudCfg.lastSyncAt = getTimeStr();
        saveCloudCfg();
        renderAll();
        setSyncUI('ok', `✅ 已从云端拉取最新记录（${getTodayStr()} ${cloudCfg.lastSyncAt}）！`);
        if (!silent) showToast('已从另一台设备同步最新数据！');
      } else {
        cloudCfg.lastSyncAt = getTimeStr();
        saveCloudCfg();
        setSyncUI('ok', `✅ 手机与电脑数据已是最新一致（${getTodayStr()} ${cloudCfg.lastSyncAt}）。`);
        if (!silent) showToast('云端数据已是最新！');
      }
    } catch (err) {
      setSyncUI('error', `❌ 云同步失败：${err.message}`);
      if (!silent) showToast(`云同步失败：${err.message}`);
    } finally {
      isSyncingCloud = false;
    }
  }

  function scheduleCloudPush() {
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      syncWithCloud('push', true);
    }, 1200);
  }

  // ==================== 2. 工具函数与营养计算 ====================
  const CN_NUM = { '半': 0.5, '一': 1, '两': 2, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };

  function parseChineseNumber(str) {
    if (!str) return null;
    const clean = str.trim();
    if (!isNaN(parseFloat(clean))) return parseFloat(clean);
    if (clean in CN_NUM) return CN_NUM[clean];
    if (clean === '一个半' || clean === '1个半') return 1.5;
    if (clean === '半张' || clean === '半个' || clean === '半颗') return 0.5;
    return null;
  }

  function findFoodMeta(text) {
    const lower = text.toLowerCase();
    // 优先匹配更长的别名防止误匹配
    const candidates = [];
    for (const item of FOOD_DB) {
      const names = [item.name, ...(item.aliases || [])];
      for (const alias of names) {
        if (lower.includes(alias.toLowerCase())) {
          candidates.push({ item, len: alias.length });
        }
      }
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.len - a.len);
    return candidates[0].item;
  }

  function findInventoryItem(name) {
    const meta = findFoodMeta(name);
    const targetName = meta ? meta.name : name;
    return state.inventory.find((i) => i.name === targetName || i.name.includes(name) || name.includes(i.name));
  }

  function calcNutrition(foodMeta, amount, unit) {
    let grams = amount;
    if (unit === '个' || unit === '颗' || unit === '根' || unit === '只') {
      grams = amount * (foodMeta.gramsPerUnit || 100);
    } else if (unit === '斤') {
      grams = amount * 500;
    } else if (unit === '两') {
      grams = amount * 50;
    } else if (unit === '张') {
      grams = amount * 55; // 山东煎饼单张约55g
    } else if (unit === '盒' || unit === '杯') {
      grams = amount * 250;
    } else if (unit === '勺') {
      grams = amount * 10;
    }
    const ratio = grams / 100;
    return {
      grams: Math.round(grams),
      kcal: Math.round(foodMeta.kcal * ratio),
      p: +(foodMeta.p * ratio).toFixed(1),
      c: +(foodMeta.c * ratio).toFixed(1),
      f: +(foodMeta.f * ratio).toFixed(1),
    };
  }

  function getTodayMeals() {
    const today = getTodayStr();
    return state.meals.filter((m) => m.date === today);
  }

  function getTodayTotals() {
    const meals = getTodayMeals();
    return meals.reduce(
      (acc, m) => {
        acc.kcal += m.kcal || 0;
        acc.p += m.p || 0;
        acc.c += m.c || 0;
        acc.f += m.f || 0;
        return acc;
      },
      { kcal: 0, p: 0, c: 0, f: 0 }
    );
  }

  // ==================== 2.5 冰箱新鲜度自动测算与提醒引擎 ====================
  function shiftDateStr(dateStr, deltaDays) {
    const parts = (dateStr || getTodayStr()).split('-').map(Number);
    const d = new Date(parts[0], (parts[1] || 1) - 1, (parts[2] || 1) + deltaDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function diffDaysFromStr(fromDateStr, toDateStr = getTodayStr()) {
    if (!fromDateStr) return 0;
    const [y1, m1, d1] = fromDateStr.split('-').map(Number);
    const [y2, m2, d2] = toDateStr.split('-').map(Number);
    const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
    const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
    return Math.round((t2 - t1) / 86400000);
  }

  function inferStorageMode(name, cat, note = '') {
    const text = `${name || ''} ${note || ''}`;
    if (/冷冻|急冻|速冻|丸子|冻品|冰冻/.test(text)) return 'frozen';
    if (/煎饼|干面|面条|食用油|生抽|酱油|红薯|蜜薯|洋葱|大蒜|生姜/.test(text) || cat === 'condiment') return 'room';
    return 'fridge';
  }

  function estimateShelfLifeDays(name = '', cat = 'veg', storage = 'fridge') {
    const n = String(name || '');
    if (storage === 'frozen') {
      if (/虾|鱼|海鲜|鸡|猪|牛|肉|排骨/.test(n)) return 45;
      return 60;
    }
    if (storage === 'room') {
      if (/食用油|生抽|酱油|盐|醋|蚝油/.test(n) || cat === 'condiment') return 180;
      if (/干面|面条|小米煎饼|煎饼|燕麦|杂粮|大米/.test(n)) return 21;
      if (/洋葱|红薯|蜜薯|地瓜|土豆|南瓜/.test(n)) return 14;
      if (/橘|苹果|梨/.test(n)) return 7;
      if (/面包|馒头|米饭/.test(n)) return 2;
      return 7;
    }
    // 冷藏保鲜层（fridge）智能天数
    if (/鸡蛋|鸭蛋|鹌鹑蛋/.test(n)) return 21;
    if (/鲜奶|巴氏/.test(n)) return 7;
    if (/牛奶|酸奶/.test(n) || cat === 'dairy') return 10;
    if (/虾|鱼|海鲜|蛤|贝|鱿鱼/.test(n)) return 2;
    if (/鸡腿|鸡胸|鸡肉|猪|牛|羊|瘦肉|肉末|排骨|卤|火腿/.test(n)) return 3;
    if (/豆腐|千张|豆干|豆皮|腐竹/.test(n)) return 3;
    if (/菠菜|油麦菜|生菜|小白菜|上海青|香菜|豆芽|蘑菇|金针菇|香菇|茼蒿|空心菜/.test(n)) return 3;
    if (/西葫芦|白菜|娃娃菜|西兰花|花菜|黄瓜|番茄|西红柿|辣椒|青椒|茄子|芹菜|韭菜/.test(n)) return 5;
    if (/包菜|圆白菜|卷心菜|紫甘蓝|彩椒|胡萝卜|白萝卜|冬瓜/.test(n)) return 8;
    if (/洋葱|红薯|蜜薯/.test(n)) return 14;
    if (/芭乐|草莓|蓝莓|香蕉|桃|葡萄|车厘子/.test(n)) return 4;
    if (/橘|橙|苹果|梨|柚/.test(n)) return 10;
    if (/米饭|馒头|面包|贝果/.test(n)) return 3;
    if (/煎饼|面条/.test(n)) return 14;
    const fallback = { protein: 3, veg: 5, fruit: 5, dairy: 7, carb: 5, condiment: 90 };
    return fallback[cat] || 5;
  }

  function ensureInventoryFreshnessFields(invList) {
    if (!Array.isArray(invList)) return;
    const today = getTodayStr();
    for (const item of invList) {
      if (!item.storage) {
        item.storage = item.freshness === 'frozen' ? 'frozen' : inferStorageMode(item.name, item.cat, item.note);
      }
      if (!item.shelfLifeDays || isNaN(Number(item.shelfLifeDays))) {
        item.shelfLifeDays = estimateShelfLifeDays(item.name, item.cat, item.storage);
      }
      if (!item.addedDate) {
        // 兼容旧数据：若原本标了 priority，默认按已放 2 天计算，确保仍会优先提醒
        const backDays = item.freshness === 'priority' ? Math.max(1, item.shelfLifeDays - 1) : 0;
        item.addedDate = shiftDateStr(today, -backDays);
      }
    }
  }

  function getFreshnessInfo(item) {
    const storageLabels = { fridge: '❄️ 冷藏', frozen: '🧊 冷冻', room: '🏠 常温' };
    const storage = item.storage || inferStorageMode(item.name, item.cat, item.note);
    const shelfLifeDays = Number(item.shelfLifeDays) || estimateShelfLifeDays(item.name, item.cat, storage);
    const addedDate = item.addedDate || getTodayStr();
    const daysStored = Math.max(0, diffDaysFromStr(addedDate, getTodayStr()));
    const daysLeft = shelfLifeDays - daysStored;

    if (item.qty <= 0) {
      return {
        level: 'out',
        label: '已空/待补货',
        badgeClass: 'red',
        daysStored,
        daysLeft,
        shelfLifeDays,
        addedDate,
        storage,
        storageLabel: storageLabels[storage] || '❄️ 冷藏',
        priorityOrder: 5,
        tip: '已清空',
      };
    }

    if (daysLeft < 0) {
      return {
        level: 'check',
        label: `⚠️ 已放${daysStored}天 · 请检查状态`,
        badgeClass: 'red',
        daysStored,
        daysLeft,
        shelfLifeDays,
        addedDate,
        storage,
        storageLabel: storageLabels[storage] || '❄️ 冷藏',
        priorityOrder: 0,
        tip: `超出预计保鲜期 ${Math.abs(daysLeft)} 天，吃前请闻味、看表面，确认无发黏变质再食用`,
      };
    }

    if (storage === 'frozen' && daysLeft > 7) {
      return {
        level: 'frozen',
        label: `🧊 冷冻 · 剩${daysLeft}天`,
        badgeClass: '',
        daysStored,
        daysLeft,
        shelfLifeDays,
        addedDate,
        storage,
        storageLabel: storageLabels[storage],
        priorityOrder: 4,
        tip: `已冷冻 ${daysStored} 天，状态稳定`,
      };
    }

    if (daysLeft <= 1) {
      return {
        level: 'urgent',
        label: daysLeft === 0 ? '🔥 今天到期 · 尽快食用' : '🔥 剩1天 · 尽快食用',
        badgeClass: 'orange',
        daysStored,
        daysLeft,
        shelfLifeDays,
        addedDate,
        storage,
        storageLabel: storageLabels[storage] || '❄️ 冷藏',
        priorityOrder: 1,
        tip: '建议今明两天优先安排进餐，吃不完可转冷冻延长保鲜',
      };
    }

    if (daysLeft <= 2 || daysStored / shelfLifeDays >= 0.65) {
      return {
        level: 'soon',
        label: `⏰ 剩${daysLeft}天 · 优先消耗`,
        badgeClass: 'orange',
        daysStored,
        daysLeft,
        shelfLifeDays,
        addedDate,
        storage,
        storageLabel: storageLabels[storage] || '❄️ 冷藏',
        priorityOrder: 2,
        tip: `已放 ${daysStored} 天，建议近 2 天优先消耗`,
      };
    }

    return {
      level: 'fresh',
      label: `新鲜 · 剩${daysLeft}天`,
      badgeClass: 'green',
      daysStored,
      daysLeft,
      shelfLifeDays,
      addedDate,
      storage,
      storageLabel: storageLabels[storage] || '❄️ 冷藏',
      priorityOrder: 3,
      tip: `已放 ${daysStored} 天，新鲜度良好`,
    };
  }

  function getFreshnessAlerts() {
    const checkItems = [];
    const urgentItems = [];
    const soonItems = [];
    for (const item of state.inventory) {
      if (item.qty <= 0) continue;
      const info = getFreshnessInfo(item);
      if (info.level === 'check') checkItems.push({ item, info });
      else if (info.level === 'urgent') urgentItems.push({ item, info });
      else if (info.level === 'soon') soonItems.push({ item, info });
    }
    return {
      checkItems,
      urgentItems,
      soonItems,
      allAlerts: [...checkItems, ...urgentItems, ...soonItems],
    };
  }

  function adjustInventory(name, delta, unitOverride, catOverride, noteOverride, opts = {}) {
    const meta = findFoodMeta(name);
    const canonicalName = meta ? meta.name : name;
    let item = state.inventory.find((i) => i.name === canonicalName);

    // 单位统一换算
    let finalDelta = delta;
    const targetUnit = item ? item.unit : (unitOverride || (meta ? meta.unit : 'g'));

    if (unitOverride === '斤' && targetUnit === 'g') finalDelta = delta * 500;
    else if (unitOverride === '两' && targetUnit === 'g') finalDelta = delta * 50;
    else if (unitOverride === '盒' && targetUnit === 'ml') finalDelta = delta * 250;
    else if (unitOverride === '颗' && targetUnit === 'g') finalDelta = delta * 550;
    else if (unitOverride === '张' && targetUnit === 'g') finalDelta = delta * 55;
    else if ((unitOverride === 'g' || unitOverride === '克') && targetUnit === '个' && meta) {
      finalDelta = +(delta / (meta.gramsPerUnit || 100)).toFixed(1);
    } else if ((unitOverride === '个' || unitOverride === '只') && targetUnit === 'g' && meta) {
      finalDelta = Math.round(delta * (meta.gramsPerUnit || 100));
    }

    const cat = catOverride || (item ? item.cat : (meta ? meta.cat : 'veg'));
    const storage = opts.storage || (item && !opts.forceStorage ? item.storage : null) || inferStorageMode(canonicalName, cat, noteOverride || (meta ? meta.note : ''));
    const shelfLifeDays = Number(opts.shelfLifeDays) || estimateShelfLifeDays(canonicalName, cat, storage);
    const addedDate = opts.addedDate || getTodayStr();

    if (!item) {
      if (finalDelta <= 0) return null;
      item = {
        id: 'inv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: canonicalName,
        cat,
        qty: Math.max(0, +finalDelta.toFixed(1)),
        unit: targetUnit,
        freshness: storage === 'frozen' ? 'frozen' : 'fresh',
        storage,
        addedDate,
        shelfLifeDays,
        note: noteOverride || (meta ? meta.note : '手动/语音入库'),
      };
      state.inventory.unshift(item);
      return { name: canonicalName, delta: finalDelta, now: item.qty, unit: item.unit, shelfLifeDays, storage, created: true };
    }

    const wasEmpty = item.qty <= 0;
    item.qty = Math.max(0, +(item.qty + finalDelta).toFixed(1));
    if (item.qty === 0) {
      item.freshness = 'out';
    } else {
      // 新补货入库时自动刷新入库日期与保鲜期
      if (finalDelta > 0) {
        if (opts.storage) item.storage = opts.storage;
        else if (!item.storage) item.storage = storage;
        if (opts.addedDate || wasEmpty || finalDelta > 0) {
          item.addedDate = addedDate;
        }
        if (opts.shelfLifeDays) item.shelfLifeDays = Number(opts.shelfLifeDays);
        else if (!item.shelfLifeDays || opts.storage) item.shelfLifeDays = estimateShelfLifeDays(item.name, item.cat, item.storage);
        if (noteOverride) item.note = noteOverride;
      }
      if (item.freshness === 'out') item.freshness = item.storage === 'frozen' ? 'frozen' : 'fresh';
    }
    return { name: canonicalName, delta: finalDelta, now: item.qty, unit: item.unit, shelfLifeDays: item.shelfLifeDays, storage: item.storage, created: false };
  }

  // ==================== 3. 核心看菜下碟动态食谱引擎 ====================
  function hasStock(name, minQty = 1) {
    const item = state.inventory.find((i) => i.name === name);
    return item && item.qty >= minQty;
  }

  function generateRecipes(mealType = 'lunch') {
    const dryMode = state.settings.bentoDryMode;
    const withWholePepper = state.settings.includeWholePepper && hasStock('彩椒', 1);
    const recipes = [];

    // -------- 早餐 --------
    if (mealType === 'breakfast') {
      if (hasStock('鸡腿', 1)) {
        const hasPancake = hasStock('山东小米煎饼', 40);
        const hasMilk = hasStock('纯牛奶', 150);
        const items = [
          { name: '鸡腿', qty: 1, unit: '个', display: '1个（去皮净肉约130g）', deduct: { name: '鸡腿', amount: 1, unit: '个' } },
          ...(hasPancake ? [{ name: '山东小米煎饼', qty: 50, unit: 'g', display: '50g（约1张，防上午低血糖）', deduct: { name: '山东小米煎饼', amount: 50, unit: 'g' } }] : []),
          ...(hasMilk ? [{ name: '纯牛奶', qty: 200, unit: 'ml', display: '200ml（温热护胃）', deduct: { name: '纯牛奶', amount: 200, unit: 'ml' } }] : []),
          ...(withWholePepper ? [{ name: '彩椒', qty: 1, unit: '个', display: '半个至1个（约120g 整颗洗净生吃）', deduct: { name: '彩椒', amount: 0.8, unit: '个' } }] : []),
          { name: '生抽', qty: 8, unit: 'g', display: '8g + 葱姜料酒' },
        ];
        recipes.push({
          id: 'rec_bf_chicken',
          title: '葱姜清蒸去皮鸡腿 + 小米煎饼稳糖早餐',
          badge: '今早专属推荐',
          kcal: 458,
          p: 36.2,
          c: 45.4,
          f: 13.8,
          items,
          prep: [
            '鸡腿表面划两刀，用葱段、姜片、料酒和 8g 生抽腌制 10 分钟。',
            '保留鸡皮一起上锅蒸锁住肉汁，水开后中大火蒸 20-25 分钟至筷子轻松扎透无血水。',
          ],
          steps: [
            '出锅后趁热把鸡皮和皮下明显黄油彻底撕除（可省下约 80-100 kcal 脂肪）。',
            '按「先吃生彩椒 → 再吃去皮鸡腿 → 最后配小米煎饼和温牛奶」的顺序进餐。',
          ],
          tip: '安全提醒：既往有低血糖史，吃蒸鸡腿务必搭配 50g 左右主食，不要只吃纯肉空扛到中午！',
        });
      }

      if (hasStock('鸡蛋', 1) || hasStock('纯牛奶', 200)) {
        const items = [
          ...(hasStock('鸡蛋', 2) ? [{ name: '鸡蛋', qty: 2, unit: '个', display: '2个（水煮或少油煎）', deduct: { name: '鸡蛋', amount: 2, unit: '个' } }] : []),
          ...(hasStock('纯牛奶', 250) ? [{ name: '纯牛奶', qty: 250, unit: 'ml', display: '250ml（温热无糖）', deduct: { name: '纯牛奶', amount: 250, unit: 'ml' } }] : []),
          ...(hasStock('山东小米煎饼', 50) ? [{ name: '山东小米煎饼', qty: 50, unit: 'g', display: '50g', deduct: { name: '山东小米煎饼', amount: 50, unit: 'g' } }] : []),
          ...(withWholePepper ? [{ name: '彩椒', qty: 1, unit: '个', display: '1个（约150g 完整生吃）', deduct: { name: '彩椒', amount: 1, unit: '个' } }] : []),
        ];
        recipes.push({
          id: 'rec_bf_fast',
          title: '快手律师通勤稳糖早餐（蛋奶+彩椒+煎饼）',
          badge: '5分钟搞定',
          kcal: 425,
          p: 27.5,
          c: 48.0,
          f: 14.5,
          items,
          prep: ['昨晚顺手煮好鸡蛋或早起直接煮蛋 8 分钟；彩椒整颗洗净擦干装袋。'],
          steps: ['温热牛奶，先啃彩椒和吃鸡蛋，最后吃小米煎饼，平稳撑到 11:30 午饭。'],
          tip: '如果早上开庭极赶，把煎饼和整颗彩椒直接放进通勤包里，绝不空腹只喝茶。',
        });
      }
      return recipes;
    }

    // -------- 下午防低血糖加餐 --------
    if (mealType === 'snack') {
      const hasGuava = hasStock('粉色芭乐', 0.5);
      const hasMilk = hasStock('纯牛奶', 150);
      const hasEgg = hasStock('鸡蛋', 1);
      recipes.push({
        id: 'rec_snack_steady',
        title: '15:30 稳糖锚点加餐（切断空腹防手抖）',
        badge: '防低血糖必备',
        kcal: 165,
        p: hasEgg ? 11.5 : 8.2,
        c: hasGuava ? 19.5 : 14.0,
        f: 6.2,
        items: [
          ...(hasGuava ? [{ name: '粉色芭乐', qty: 0.5, unit: '个', display: '半个（约100g，完整啃食不榨汁）', deduct: { name: '粉色芭乐', amount: 0.5, unit: '个' } }] : []),
          ...(hasMilk ? [{ name: '纯牛奶', qty: 200, unit: 'ml', display: '200ml（或自制无糖酸奶150g）', deduct: { name: '纯牛奶', amount: 200, unit: 'ml' } }] : []),
          ...(hasEgg ? [{ name: '鸡蛋', qty: 1, unit: '个', display: '1个水煮蛋（若晚上要运动强烈推荐加）', deduct: { name: '鸡蛋', amount: 1, unit: '个' } }] : []),
        ],
        prep: ['15:30-16:00 定时闹钟提醒，即使手头案子再忙也花 3 分钟吃完。'],
        steps: ['先喝牛奶/吃鸡蛋，再吃完整芭乐，保证蛋白与慢碳搭配，避免傍晚低血糖或暴食甜面包。'],
        tip: '如果今晚准备去游泳或踩椭圆机，务必在运动前 1-1.5 小时吃这份加餐，绝不空腹运动！',
      });
      return recipes;
    }

    // -------- 午餐便当 & 晚餐（基于当前库存动态组合，无牛肉、优先包菜/鸡腿/丸子/西葫芦/豆角） --------
    // 方案 1：手撕包菜洋葱干炒拆骨去皮鸡腿肉（纯库存、高蛋白低脂、极度适合带饭！）
    if (hasStock('鸡腿', 1) && hasStock('包菜', 150)) {
      const items = [
        { name: '鸡腿', qty: 1, unit: '个', display: '1个（约140g去皮去骨生重，切片/丁）', deduct: { name: '鸡腿', amount: 1, unit: '个' } },
        { name: '包菜', qty: 220, unit: 'g', display: '220g（手撕大片，去硬梗）', deduct: { name: '包菜', amount: 220, unit: 'g' } },
        ...(hasStock('洋葱', 50) ? [{ name: '洋葱', qty: 60, unit: 'g', display: '60g（切丝爆香）', deduct: { name: '洋葱', amount: 60, unit: 'g' } }] : []),
        ...(hasStock('西葫芦', 120) ? [{ name: '西葫芦', qty: 120, unit: 'g', display: '120g（临期鲜菜一起清炒）', deduct: { name: '西葫芦', amount: 120, unit: 'g' } }] : []),
        ...(hasStock('山东小米煎饼', 50) ? [{ name: '山东小米煎饼', qty: 55, unit: 'g', display: '55g（独立装袋防潮）', deduct: { name: '山东小米煎饼', amount: 55, unit: 'g' } }] : []),
        ...(withWholePepper ? [{ name: '彩椒', qty: 1, unit: '个', display: '1个（约150g 整颗洗净擦干不切开）', deduct: { name: '彩椒', amount: 1, unit: '个' } }] : []),
        { name: '食用油', qty: 8, unit: 'g', display: '8g（精准控油）' },
        { name: '生抽', qty: 10, unit: 'g', display: '10g + 蒜末2瓣' },
      ];
      recipes.push({
        id: 'rec_cabbage_chicken',
        title: '洋葱手撕包菜干炒去皮鸡腿肉 + 整颗生彩椒 + 小米煎饼',
        badge: '今日头号推荐 · 无牛肉高蛋白',
        kcal: 515,
        p: 35.8,
        c: 58.2,
        f: 15.6,
        items,
        prep: [
          '鸡腿剔骨去皮去黄油，切一口大小的肉片，用 5g 生抽 + 少许黑胡椒抓匀腌 10 分钟。',
          '包菜手撕成块沥干水分（绝不带水下锅，避免便当出水）；洋葱切丝、大蒜切末。',
          withWholePepper ? '生彩椒洗净、用厨房纸彻底擦干，保留完整不去蒂不切开，单独装干净保鲜袋冷藏。' : '准备干爽耐热玻璃饭盒。',
        ],
        steps: [
          '不粘锅放 8g 食用油，先下鸡腿肉中火煎炒至两面微焦断生（约 3 分钟），盛出备用。',
          '利用锅底余油爆香洋葱丝和蒜末，倒入包菜（可顺手加入切片西葫芦）大火快炒至断生微焦边。',
          '倒回鸡腿肉，沿锅边淋 5g 生抽大火翻炒收干锅底全部水汽即可装盒。',
        ],
        tip: dryMode
          ? '便当带饭贴士：这道菜全程无汤水，放凉后冷藏、明天用冰袋保温袋带去律所，中午微波炉高火 2 分钟依旧干爽脆甜！进食顺序：先啃整颗彩椒 → 再吃菜肉 → 最后吃煎饼。'
          : '护胃控糖贴士：无辛辣重油，去皮鸡腿蛋白密度堪比牛肉，完美顶替缺货的牛肉！',
      });
    }

    // 方案 2：洋葱豆角包菜/白菜干炒三全火锅丸子（经典清库存无土豆版）
    if (hasStock('三全火锅丸子', 100) && (hasStock('冷冻豆角', 120) || hasStock('包菜', 150) || hasStock('白菜', 100))) {
      const useBeans = hasStock('冷冻豆角', 150);
      const useCabbage = hasStock('包菜', 150);
      const useNapa = !useCabbage && hasStock('白菜', 120);
      const items = [
        { name: '三全火锅丸子', qty: 120, unit: 'g', display: '120g（对半切开更易熟且显量多）', deduct: { name: '三全火锅丸子', amount: 120, unit: 'g' } },
        ...(useBeans ? [{ name: '冷冻豆角', qty: 180, unit: 'g', display: '180g（务必先沸水煮熟）', deduct: { name: '冷冻豆角', amount: 180, unit: 'g' } }] : []),
        ...(useCabbage ? [{ name: '包菜', qty: 180, unit: 'g', display: '180g（手撕沥干）', deduct: { name: '包菜', amount: 180, unit: 'g' } }] : []),
        ...(useNapa ? [{ name: '白菜', qty: 150, unit: 'g', display: '150g（切片收干）', deduct: { name: '白菜', amount: 150, unit: 'g' } }] : []),
        ...(hasStock('洋葱', 60) ? [{ name: '洋葱', qty: 70, unit: 'g', display: '70g（切丝）', deduct: { name: '洋葱', amount: 70, unit: 'g' } }] : []),
        ...(hasStock('山东小米煎饼', 50) ? [{ name: '山东小米煎饼', qty: 50, unit: 'g', display: '50g（丸子含少量淀粉，主食微调至50g）', deduct: { name: '山东小米煎饼', amount: 50, unit: 'g' } }] : []),
        ...(withWholePepper ? [{ name: '彩椒', qty: 1, unit: '个', display: '1个（约150g 整颗生吃）', deduct: { name: '彩椒', amount: 1, unit: '个' } }] : []),
        { name: '食用油', qty: 8, unit: 'g', display: '8g' },
        { name: '生抽', qty: 8, unit: 'g', display: '8g + 蒜末2瓣' },
      ];
      recipes.push({
        id: 'rec_meatball_beans',
        title: `洋葱${useBeans ? '豆角' : ''}${useCabbage ? '包菜' : '白菜'}干炒火锅丸子 + 小米煎饼`,
        badge: '零土豆升级版 · 干爽便当',
        kcal: 545,
        p: 22.8,
        c: 66.5,
        f: 18.4,
        items,
        prep: [
          useBeans ? '关键一步：水烧开下冷冻豆角煮 5-6 分钟至彻底熟透无生豆味，捞出彻底沥干水分。' : '将蔬菜洗净切块彻底沥干。',
          '三全火锅丸子解冻后对半切开（炒制更入味且易热透）；洋葱切丝、蒜切末。',
          '发芽土豆已永久剔除，绝不挖芽使用。',
        ],
        steps: [
          '锅中放 8g 食用油，下洋葱丝和蒜末中小火炒出香味。',
          '倒入对半切开的火锅丸子中火翻炒 2 分钟至微弹热透。',
          `倒入${useCabbage ? '手撕包菜' : '白菜'}${useBeans ? '和煮熟沥干的豆角' : ''}，加 8g 生抽大火翻炒至锅底收干无多余汤汁即可出锅。`,
        ],
        tip: '营养微调：丸子本身含少量淀粉，所以这顿小米煎饼控制在 50g；另外这餐蛋白约 23g 偏中等，如果家里有鸡蛋或下午喝牛奶，可轻松把全天蛋白补齐到 105g+。',
      });
    }

    // 方案 3：优先清临期鲜菜（西葫芦 + 紫甘蓝 + 鸡蛋/猪梅花肉/鸡腿）
    const extraProt = hasStock('猪梅花肉', 90)
      ? { name: '猪梅花肉', qty: 100, unit: 'g', display: '100g 生重切片', kcal: 195, p: 19, c: 0.5, f: 13 }
      : hasStock('鸡蛋', 2)
      ? { name: '鸡蛋', qty: 2, unit: '个', display: '2个（炒散）', kcal: 158, p: 14.3, c: 1.6, f: 10.4 }
      : hasStock('鸡腿', 1)
      ? { name: '鸡腿', qty: 1, unit: '个', display: '1个（去皮切丁约130g）', kcal: 166, p: 25.7, c: 0.3, f: 6.5 }
      : null;

    if (extraProt && (hasStock('西葫芦', 150) || hasStock('紫甘蓝', 150) || hasStock('白菜', 150))) {
      const v1 = hasStock('西葫芦', 150)
        ? { name: '西葫芦', qty: 220, unit: 'g', display: '220g（优先清库存，厚切片防出水）' }
        : { name: '白菜', qty: 220, unit: 'g', display: '220g（优先清库存）' };
      const v2 = hasStock('紫甘蓝', 120)
        ? { name: '紫甘蓝', qty: 150, unit: 'g', display: '150g（切丝清炒）' }
        : hasStock('包菜', 120)
        ? { name: '包菜', qty: 150, unit: 'g', display: '150g（手撕清炒）' }
        : null;

      const items = [
        { name: extraProt.name, qty: extraProt.qty, unit: extraProt.unit, display: extraProt.display, deduct: { name: extraProt.name, amount: extraProt.qty, unit: extraProt.unit } },
        { name: v1.name, qty: v1.qty, unit: v1.unit, display: v1.display, deduct: { name: v1.name, amount: v1.qty, unit: v1.unit } },
        ...(v2 ? [{ name: v2.name, qty: v2.qty, unit: v2.unit, display: v2.display, deduct: { name: v2.name, amount: v2.qty, unit: v2.unit } }] : []),
        ...(hasStock('山东小米煎饼', 55) ? [{ name: '山东小米煎饼', qty: 55, unit: 'g', display: '55g', deduct: { name: '山东小米煎饼', amount: 55, unit: 'g' } }] : []),
        { name: '食用油', qty: 8, unit: 'g', display: '8g' },
        { name: '生抽', qty: 8, unit: 'g', display: '8g + 蒜片' },
      ];
      recipes.push({
        id: 'rec_clear_fresh',
        title: `${extraProt.name}干炒${v1.name}${v2 ? ' + 清炒' + v2.name : ''} + 小米煎饼`,
        badge: '优先清临期鲜菜',
        kcal: Math.round(extraProt.kcal + 72 + 184 + 85),
        p: +(extraProt.p + 10.5).toFixed(1),
        c: 54.0,
        f: +(extraProt.f + 9.0).toFixed(1),
        items,
        prep: [
          `${v1.name}切稍厚一点的片（薄片复热易烂出水），蒜切片。`,
          extraProt.name === '鸡腿' ? '鸡腿去皮剔骨切小丁，少许生抽抓匀。' : `${extraProt.name}提前备好。`,
        ],
        steps: [
          `放 8g 食用油炒熟${extraProt.name}，下蒜片和${v1.name}大火快炒断生，淋 8g 生抽收干水分。`,
          v2 ? `利用锅底余温快炒${v2.name}，装入分隔饭盒，保证每餐非淀粉蔬菜达到餐盘一半！` : '装盘后先菜后肉最后主食。',
        ],
        tip: '清鲜优先：西葫芦和白菜放久容易发蔫，今晚或明天优先吃掉最省钱也不浪费。',
      });
    }

    if (!recipes.length) {
      recipes.push({
        id: 'rec_empty_notice',
        title: '冰箱主力食材快见底啦，建议补货清单',
        badge: '补货建议',
        kcal: 0,
        p: 0,
        c: 0,
        f: 0,
        items: [
          { name: '蛋白质补货', qty: 0, unit: '', display: '瘦牛肉/猪梅花肉/鸡蛋/虾仁/千张' },
          { name: '干爽蔬菜补货', qty: 0, unit: '', display: '彩椒/包菜/西兰花/紫甘蓝' },
        ],
        prep: ['你可以在对话页直接对我说：“刚买了20个鸡蛋、500g牛肉、3个彩椒”'],
        steps: ['入库后立即就能自动为你算出精确克重的减脂便当食谱。'],
        tip: '补货时顺手备点独立包装卤蛋或无糖豆浆放办公室，防止开庭漏餐引发低血糖。',
      });
    }

    return recipes;
  }

  // ==================== 4. 本地中文自然语言解析引擎 ====================
  function inferMealTypeByClock(text) {
    if (/早[餐饭上]|晨/.test(text)) return '早餐';
    if (/午[餐饭]|中[午饭]|便当|带饭/.test(text)) return '午餐';
    if (/下午|加餐|点心/.test(text)) return '下午加餐';
    if (/晚[餐饭上]|夜/.test(text)) return '晚餐';
    const h = new Date().getHours();
    if (h < 10) return '早餐';
    if (h < 14) return '午餐';
    if (h < 17) return '下午加餐';
    return '晚餐';
  }

  function extractFoodMentions(text) {
    const found = [];
    // 将文本按常见分隔符拆成片段
    const segments = text
      .replace(/[，,、；;。\n+＋]/g, '|')
      .replace(/(?:和|还有|配了?|加了?|以及|跟)/g, '|')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const seg of segments) {
      const meta = findFoodMeta(seg);
      if (!meta) continue;

      // 先去掉食材名本身，避免“三全火锅丸子 / 四季豆”中的中文数字被误识别为数量
      let stripped = seg;
      const allNames = [meta.name, ...(meta.aliases || [])].sort((a, b) => b.length - a.length);
      for (const n of allNames) {
        stripped = stripped.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), ' ');
      }

      const unitGroup = '(个半|个|颗|根|只|张|盒|杯|袋|包|斤|两|kg|千克|克|g|ml|毫升|勺)';
      const arabicMatch = stripped.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unitGroup}?`, 'i'));
      const cnMatch = !arabicMatch ? stripped.match(new RegExp(`([半一两二三四五六七八九十])\\s*${unitGroup}?`, 'i')) : null;
      const match = arabicMatch || cnMatch;

      let amount = 1;
      let unit = meta.unit;

      if (match) {
        const parsed = parseChineseNumber(match[1]);
        if (parsed !== null) {
          amount = parsed;
          if (match[2]) {
            const u = match[2].toLowerCase();
            if (u === '克') unit = 'g';
            else if (u === '毫升') unit = 'ml';
            else if (u === '千克' || u === 'kg') {
              amount = amount * 1000;
              unit = 'g';
            } else if (u === '个半') {
              amount = amount + 0.5;
              unit = '个';
            } else {
              unit = u;
            }
          } else {
            if (meta.unit === 'g' && amount < 15) {
              unit = '个';
            } else {
              unit = meta.unit;
            }
          }
        }
      } else {
        if (meta.unit === 'g') amount = meta.cat === 'carb' ? 55 : meta.cat === 'protein' ? 120 : 150;
        else if (meta.unit === 'ml') amount = 250;
        else amount = 1;
      }

      const isWithSkin = meta.name === '鸡腿' && /带皮/.test(seg) && !/去皮/.test(seg);
      found.push({ meta, amount, unit, raw: seg, isWithSkin });
    }
    return found;
  }

  function processLocalCommand(rawText) {
    const text = rawText.trim();

    // A. 体重记录检测
    const weightMatch = text.match(/(?:晨重|体重|称了?|早上)\s*[:：]?\s*(\d{2,3}(?:\.\d)?)\s*(?:kg|公斤|千克)?/i);
    if (weightMatch && !/(血糖|mmol|吃了|买了)/.test(text)) {
      const kg = parseFloat(weightMatch[1]);
      if (kg >= 35 && kg <= 200) {
        const nonStd = /(未排便|没排便|进食后|喝水后|晚上|中午|非标准)/.test(text);
        const standard = !nonStd;
        state.weights.push({
          id: 'w_' + Date.now(),
          date: getTodayStr(),
          kg,
          standard,
          note: standard ? '标准晨重（空腹排便后）' : '非标准称重（不混入趋势）',
        });
        if (standard) USER_PROFILE.currentWeight = kg;
        saveState();
        const diff = +(kg - USER_PROFILE.stageTargetWeight).toFixed(1);
        return {
          text:
            `已记录今日${standard ? '【标准晨重】' : '【非标准称重】'}：${kg.toFixed(1)} kg。\n` +
            (standard
              ? `距离第一阶段目标 80.0 kg 还差 ${Math.max(0, diff).toFixed(1)} kg（比 2025年12月 90.4kg 已累计减重 ${(90.4 - kg).toFixed(1)} kg！）。`
              : '提示：因未排便或已进食饮水，已单独标记为非标准称重，不与标准晨重直接混比波动。'),
          tags: [`体重 ${kg}kg`, standard ? '标准晨重' : '非标准称重'],
        };
      }
    }

    // B. 血糖记录检测
    const glucoseMatch = text.match(/(?:血糖|指尖|测了?)\s*[:：]?\s*(\d{1,2}\.\d{1,2})\s*(?:mmol\/?l)?/i);
    if (glucoseMatch) {
      const val = parseFloat(glucoseMatch[1]);
      if (val >= 1.5 && val <= 30) {
        let type = '随机指尖';
        if (/空腹/.test(text)) type = '空腹指尖';
        else if (/餐前/.test(text)) type = '餐前指尖';
        else if (/餐后/.test(text)) type = '餐后2h指尖';
        else if (/(头晕|手抖|冷汗|发虚|低血糖)/.test(text)) type = '疑似低血糖';

        const symptom = /(头晕|手抖|冷汗|发虚)/.test(text) ? '伴有疑似低血糖症状' : '无明显不适';
        state.glucoses.unshift({
          id: 'g_' + Date.now(),
          time: `${getTodayStr()} ${getTimeStr()}`,
          type,
          value: val,
          symptom,
        });
        saveState();

        if (val < 3.9) {
          return {
            text:
              `⚠️ 紧急提醒：记录血糖 ${val} mmol/L（低于 3.9 mmol/L 低血糖线）！\n\n` +
              `请立即按「15-15 低血糖处理原则」执行：\n` +
              `1. 立刻补充约 15g 快速吸收的糖（如 3-4 片葡萄糖片 / 3-4 颗方糖或硬糖 / 半杯含糖饮料）。\n` +
              `2. 静坐休息，15 分钟后用鱼跃血糖仪复测。\n` +
              `3. 若仍 < 3.9 mmol/L 再补 15g；回升后若距下顿饭超 1 小时，补一点慢碳+蛋白（如半张煎饼+牛奶）。\n` +
              `4. 如出现意识模糊或无法安全吞咽，务必立即呼叫急救！`,
            tags: [`⚠️ 血糖 ${val} mmol/L`, '立即补15g快糖', '15分钟后复测'],
            isDanger: true,
          };
        }
        return {
          text:
            `已记录【${type}血糖】：${val} mmol/L（${symptom}）。\n` +
            (val <= 6.1 && type.includes('空腹')
              ? '空腹数值处于理想正常范围，继续保持规律进餐与稳糖顺序。'
              : val <= 7.8 && type.includes('餐后')
              ? '餐后数值平稳达标！当前主食与菜肉配比很适合你。'
              : '已归档到血糖台账，后续可结合上一餐的食物和间隔时间持续观察。'),
          tags: [`血糖 ${val} mmol/L`, type],
        };
      }
    }

    // C. 丢弃 / 没有了 / 用完了 / 发芽了（支持同句“没有A了，有B”）
    if (/(没了|没有.{0,6}了|用完了|吃完了|扔了|发芽|坏了|清空|丢了)/.test(text) && !/(吃了\d)/.test(text)) {
      const clauses = text.split(/[，,。；;\n]+/).map((c) => c.trim()).filter(Boolean);
      const cleared = [];
      const addedMsgs = [];
      for (const clause of clauses) {
        const isClearClause = /(没了|没有|用完|吃完|扔了|发芽|坏了|清空|丢了)/.test(clause);
        const ms = extractFoodMentions(clause);
        if (!ms.length) continue;
        if (isClearClause) {
          for (const m of ms) {
            const inv = state.inventory.find((i) => i.name === m.meta.name);
            if (inv) {
              inv.qty = 0;
              inv.freshness = 'out';
              inv.note = /发芽|坏/.test(clause) ? '已变质/发芽丢弃，严禁食用' : '已用完清零';
              cleared.push(inv.name);
            } else {
              cleared.push(m.meta.name);
            }
          }
        } else if (/(有|买了|刚买|还有|入了|补货)/.test(clause)) {
          for (const am of ms) {
            const res = adjustInventory(am.meta.name, am.amount, am.unit);
            if (res) addedMsgs.push(`${res.name} +${res.delta}${res.unit}`);
          }
        }
      }
      if (cleared.length || addedMsgs.length) {
        saveState();
        return {
          text:
            `好的，已为你更新冰箱库存：\n` +
            (cleared.length ? `• 已清空/剔除：${cleared.join('、')}\n` : '') +
            (addedMsgs.length ? `• 已新增入库：${addedMsgs.join('、')}\n` : '') +
            `\n后续生成的便当和食谱会自动按最新库存调整！`,
          tags: [...cleared.map((c) => `已清空 ${c}`), ...addedMsgs],
        };
      }
    }

    // D. 定制食谱 / 问吃什么
    if (/(吃什么|食谱|便当|配餐|怎么吃|推荐|安排|菜谱|做饭)/.test(text) && !/(吃了|刚吃|喝了)/.test(text)) {
      let mType = 'lunch';
      if (/早/.test(text)) mType = 'breakfast';
      else if (/下午|加餐/.test(text)) mType = 'snack';
      else if (/晚/.test(text)) mType = 'dinner';
      const recs = generateRecipes(mType);
      const top = recs[0];
      const lines = [
        `根据你冰箱当前库存（无牛肉、有包菜/鸡腿/火锅丸子/西葫芦/白菜/冷冻豆角/彩椒/小米煎饼），为你优先推荐：`,
        `\n🍽️ 【${top.title}】`,
        `约 ${top.kcal} kcal｜蛋白 ${top.p}g｜碳水 ${top.c}g｜脂肪 ${top.f}g`,
        `\n📦 精准克重：`,
        ...top.items.map((it) => `• ${it.name}：${it.display}`),
        `\n🍳 快手干爽步骤：`,
        ...top.steps.map((s, idx) => `${idx + 1}. ${s}`),
        `\n💡 ${top.tip}`,
      ];
      return {
        text: lines.join('\n'),
        tags: ['按现有库存定制', '无牛肉方案', '干爽便当'],
        recipeAction: { mealType: mType, recipeId: top.id, title: top.title },
      };
    }

    // E. 买菜入库检测
    const isBuy = /(买了|刚买|入库|进货|囤了|补货|家里有|新买|拿回来|收到)/.test(text);
    const isEat = /(吃了|刚吃|喝了|蒸了|炒了|煮了|今早|中午|晚上|早餐|午餐|晚餐|加餐)/.test(text);

    if (isBuy && !isEat) {
      const mentions = extractFoodMentions(text);
      if (mentions.length) {
        const changes = [];
        for (const m of mentions) {
          const res = adjustInventory(m.meta.name, m.amount, m.unit);
          if (res) changes.push(res);
        }
        saveState();
        return {
          text:
            `收到！已自动帮你入库到冰箱清单：\n` +
            changes.map((c) => `• ${c.name}：+${c.delta}${c.unit}（现有 ${c.now}${c.unit}）`).join('\n') +
            `\n\n现在切换到「看菜下碟」或直接问我“下顿吃什么”，就能立刻用上新买的食材！`,
          tags: changes.map((c) => `+${c.name} ${c.delta}${c.unit}`),
        };
      }
    }

    // F. 吃东西记录 + 自动扣库存 + 营养与稳糖分析
    if (isEat || extractFoodMentions(text).length > 0) {
      const mentions = extractFoodMentions(text);
      if (mentions.length) {
        const mealName = inferMealTypeByClock(text);
        let sumKcal = 0;
        let sumP = 0;
        let sumC = 0;
        let sumF = 0;
        const itemLabels = [];
        const stockLogs = [];
        const notes = [];

        for (const m of mentions) {
          const nut = calcNutrition(m.meta, m.amount, m.unit);
          // 带皮鸡腿额外加皮下脂肪热量
          if (m.isWithSkin) {
            nut.kcal += Math.round(nut.grams * 0.65);
            nut.f = +(nut.f + nut.grams * 0.07).toFixed(1);
            notes.push('检测到带皮鸡腿，热量已按带皮估算；建议吃前去皮可立省 ~85 kcal');
          } else if (m.meta.name === '鸡腿') {
            notes.push('鸡腿已按去皮净肉核算，非常优质的低脂高蛋白选择！');
          }

          sumKcal += nut.kcal;
          sumP += nut.p;
          sumC += nut.c;
          sumF += nut.f;
          itemLabels.push(`${m.meta.name} ${m.amount}${m.unit}（约${nut.kcal} kcal）`);

          // 自动扣库存
          const deducted = adjustInventory(m.meta.name, -m.amount, m.unit);
          if (deducted) {
            stockLogs.push(`${deducted.name} 剩余 ${deducted.now}${deducted.unit}`);
          }
        }

        // 若炒菜提到油但未写明，或菜品明显为炒菜时提醒
        const entry = {
          id: 'meal_' + Date.now(),
          date: getTodayStr(),
          time: getTimeStr(),
          mealType: mealName,
          summary: mentions.map((m) => `${m.meta.name}${m.amount}${m.unit}`).join(' + '),
          kcal: Math.round(sumKcal),
          p: +sumP.toFixed(1),
          c: +sumC.toFixed(1),
          f: +sumF.toFixed(1),
        };
        state.meals.unshift(entry);
        saveState();

        const totals = getTodayTotals();
        const remainKcal = USER_PROFILE.dailyTargets.kcal - totals.kcal;
        const remainP = +(USER_PROFILE.dailyTargets.protein - totals.p).toFixed(1);

        // 稳糖与防低血糖检查
        if (mealName !== '下午加餐' && sumC < 18) {
          notes.push('⚠️ 这顿碳水偏少（<18g），考虑到你有低血糖史，建议补半张小米煎饼(30-50g)或小份主食，防下餐前头晕手抖！');
        }
        if (mealName !== '下午加餐' && sumP < 15) {
          notes.push('💡 这顿蛋白质偏少，下顿或加餐可以补 1 个鸡蛋或 200ml 牛奶。');
        }

        return {
          text:
            `已记入今日【${mealName}】并自动扣减冰箱库存：\n` +
            itemLabels.map((l) => `• ${l}`).join('\n') +
            `\n\n📊 本餐合计：约 ${entry.kcal} kcal｜蛋白 ${entry.p}g｜碳水 ${entry.c}g｜脂肪 ${entry.f}g` +
            `\n🎯 今日剩余额度：约 ${remainKcal} kcal｜蛋白缺口 ${Math.max(0, remainP)}g` +
            (stockLogs.length ? `\n🧊 库存已同步：${stockLogs.join('，')}` : '') +
            (notes.length ? `\n\n${notes.join('\n')}` : ''),
          tags: [`${mealName} ${entry.kcal} kcal`, `蛋白 ${entry.p}g`, `碳水 ${entry.c}g`],
        };
      }
    }

    // G. 兜底温和提示
    return {
      text:
        '我听明白啦，不过这句话里我还没识别出具体的食材数量或指令～\n你可以这样直接告诉我：\n' +
        '• 买菜入库：“刚买了20个鸡蛋、300g包菜、2盒牛奶”\n' +
        '• 吃饭记账：“早上吃了1个去皮蒸鸡腿，50g小米煎饼，200ml牛奶”\n' +
        '• 清空食材：“西葫芦用完了”\n' +
        '• 定制食谱：“帮我配明天律师便当”\n' +
        '• 记体征：“晨重 82.8 空腹” 或 “餐前血糖 4.9”\n\n' +
        '（如果你去「设置」页填上 DeepSeek 或 Gemini 的 API Key，还能开启完全自由的 AI 深度对话哦！）',
      tags: ['本地智能引擎', '支持零配置使用'],
    };
  }

  // ==================== 5. 深度接入 DeepSeek / Gemini 大模型（支持自动读写库存与台账） ====================
  function buildSystemPrompt(mode = 'chat') {
    const stockSummary = state.inventory
      .filter((i) => i.qty > 0)
      .map((i) => {
        const fi = getFreshnessInfo(i);
        return `${i.name}:${i.qty}${i.unit}(${fi.label})`;
      })
      .join('、');
    const outSummary = state.inventory
      .filter((i) => i.qty <= 0)
      .map((i) => i.name)
      .join('、');
    const totals = getTodayTotals();
    const todayMeals = getTodayMeals()
      .map((m) => `${m.mealType}:${m.summary}(${m.kcal}kcal,蛋白${m.p}g,碳水${m.c}g)`)
      .join('；');
    const latestWeight = [...state.weights].reverse().find((w) => w.standard) || state.weights[state.weights.length - 1];

    const baseProfile = `你是用户的专属「稳糖食谱与冰箱库存管家」。
【用户核心档案】
- 29岁女性，律师，身高163cm，当前标准晨重 ${latestWeight ? latestWeight.kg : 83.0}kg（2025年12月起点90.4kg，第一阶段目标80.0kg）。
- 医学与安全边界（严格区分已确认事实与风险提示，绝不将推测当作正式确诊）：
  1) 空腹血糖4.94 mmol/L、OGTT 2h血糖6.24 mmol/L（均正常，未达糖尿病前期血糖切点）；
  2) HOMA-IR约3.4，提示胰岛素抵抗倾向，建议减重与控制精制碳水；
  3) 既往有漏午餐后指尖血糖3.4 mmol/L低血糖记录（头晕冷汗手抖），严禁断食、漏餐、极低碳水或空腹运动；若提及血糖<3.9必须提醒立即补15g快糖并15分钟复测；
  4) 轻度胃炎史，宜清淡护胃、忌长期空腹与过度辛辣油腻。
- 饮食与便当铁律：
  1) 工作日带饭：不要汤类，必须干爽、第二天微波复热口感好；
  2) 生彩椒喜欢洗净擦干、保持整颗不去蒂不切开冷藏生吃；
  3) 发芽土豆已废弃严禁推荐；冷冻豆角务必提醒先沸水煮5-6分钟彻底熟透；鸡腿务必提醒去皮去黄油；
  4) 食谱必须给精确食材克重（区分生重/熟重）、食用油克数（约8g）、备菜与烹饪步骤，并提醒进食顺序「先菜→后肉蛋→最后主食」。
【今日实时数据】
- 每日参考目标：1600 kcal｜蛋白质 108g｜碳水 165g｜脂肪 54g
- 今日已摄入：${totals.kcal} kcal｜蛋白质 ${totals.p.toFixed(1)}g｜碳水 ${totals.c.toFixed(1)}g｜脂肪 ${totals.f.toFixed(1)}g
- 今日已记录餐次：${todayMeals || '暂无'}
- 当前冰箱有货库存：${stockSummary || '暂无'}
- 当前明确无货/已清空：${outSummary || '无'}`;

    if (mode === 'recipe') {
      return `${baseProfile}

请严格只基于“当前冰箱有货库存”和“今日剩余热量/蛋白质/碳水额度”，为用户定制 2 套不同的专属食谱方案（绝对不要使用已清空无货的食材）。
每套方案必须清楚写出：
1. 菜名 + 估算热量与三大营养素（kcal / 蛋白g / 碳水g / 脂肪g）
2. 精确食材克重（标明生重/熟重及用油8g）
3. 简明备菜步骤与干爽烹饪步骤
4. 稳糖/便当/护胃贴士
用清晰易读的中文纯文本排版（不要输出 JSON）。`;
    }

    return `${baseProfile}

【重要：自动同步数据库协议（100% 必执行）】
只要用户在这条消息中提到以下任意一项（哪怕食材不在冰箱里，比如外食/外卖/零食，也必须记录！）：
1) 买了/新增/扔了/用完某些食材；
2) 吃了/喝了某顿饭、饮品或加餐（若一句话里提到了多餐，如早餐+午餐，请用 meal_logs 数组全部记录）；
3) 称了体重或测了血糖；
请你先用温暖、专业、简洁的中文回复用户（含营养估算、稳糖建议或食谱），然后在回复的**最末尾**必须附加一个 \`\`\`action 代码块（严格合法 JSON，所有数值用纯数字不要带单位，不要写注释），让我自动同步到她的「饮食与体征」和「冰箱库存」！只有纯闲聊或单纯问建议且未发生实际进食/买菜/体征记录时，才不输出 action 块。

action 代码块格式如下（仅包含本次发生变动的字段）：
\`\`\`action
{
  "inventory_changes": [
    {"name": "鸡蛋", "delta": 20, "unit": "个", "cat": "protein", "note": "新买入库"},
    {"name": "鸡腿", "delta": -1, "unit": "个"}
  ],
  "clear_items": ["瘦牛肉"],
  "meal_log": {
    "mealType": "早餐",
    "summary": "去皮蒸鸡腿1个 + 小米煎饼50g + 牛奶200ml",
    "kcal": 458,
    "p": 36.2,
    "c": 45.4,
    "f": 13.8
  },
  "meal_logs": [],
  "weight_log": {"kg": 82.8, "standard": true, "note": "空腹排便后"},
  "glucose_log": {"value": 4.9, "type": "餐前指尖", "symptom": "无不适"}
}
\`\`\`
注意：入库 delta 为正数，吃掉家里库存 delta 为负数；只要用户表示“吃了/喝了”，哪怕是外食或没写克重，也请合理估算热量与三大营养素并务必输出 meal_log（多餐可用 meal_logs 数组）！`;
  }

  function buildRecentHistoryForAI() {
    return state.messages
      .filter((m) => m.id !== 'm_welcome')
      .slice(-8)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));
  }

  async function callExternalAI(userText, mode = 'chat') {
    const provider = state.settings.provider;
    const sysPrompt = buildSystemPrompt(mode);
    const history = mode === 'chat' ? buildRecentHistoryForAI() : [];
    const outgoingUserText =
      mode === 'chat'
        ? `${userText}\n\n（系统静默提醒：若上述内容涉及已吃/已喝饮食、买菜/消耗库存、体重或血糖，请务必在回复末尾附上 \`\`\`action JSON 代码块同步至台账；纯数字勿带单位。）`
        : userText;

    if (provider === 'deepseek' && state.settings.deepseekKey) {
      const messages = [...history];
      if (messages.length && messages[messages.length - 1].role === 'user' && messages[messages.length - 1].content === userText) {
        messages[messages.length - 1] = { role: 'user', content: outgoingUserText };
      } else {
        messages.push({ role: 'user', content: outgoingUserText });
      }
      messages.unshift({ role: 'system', content: sysPrompt });
      const resp = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.settings.deepseekKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          temperature: mode === 'recipe' ? 0.6 : 0.25,
          messages,
        }),
      });
      if (!resp.ok) {
        let detail = `状态码 ${resp.status}`;
        try {
          const errJson = await resp.json();
          if (errJson?.error?.message) detail = errJson.error.message;
        } catch {}
        throw new Error(`DeepSeek 接口错误：${detail}`);
      }
      const data = await resp.json();
      return data.choices?.[0]?.message?.content || 'DeepSeek 未返回内容';
    }

    if (provider === 'gemini' && state.settings.geminiKey) {
      const key = state.settings.geminiKey.trim();
      const contents = history.map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content }],
      }));
      if (contents.length && contents[contents.length - 1].role === 'user' && contents[contents.length - 1].parts[0].text === userText) {
        contents[contents.length - 1] = { role: 'user', parts: [{ text: outgoingUserText }] };
      } else {
        contents.push({ role: 'user', parts: [{ text: outgoingUserText }] });
      }
      const res = await callGeminiGenerateContent(
        key,
        {
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents,
          generationConfig: { temperature: mode === 'recipe' ? 0.6 : 0.25 },
        },
        'Gemini 接口错误'
      );
      return res.text;
    }

    return null;
  }

  const GEMINI_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'];

  async function callGeminiGenerateContent(apiKey, bodyObj, errPrefix = 'Gemini 接口错误') {
    const cleanKey = String(apiKey || '').replace(/[\s'"]/g, '');
    let lastDetail = '';
    let hadBusy = false;
    for (let round = 0; round < 2; round++) {
      for (const model of GEMINI_FALLBACK_MODELS) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cleanKey,
          },
          body: JSON.stringify(bodyObj),
        });
        if (resp.ok) {
          const data = await resp.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const text = parts.map((p) => p.text || '').join('').trim() || 'Gemini 未返回内容';
          return { text, model };
        }
        let detail = `状态码 ${resp.status}`;
        try {
          const errJson = await resp.json();
          if (errJson?.error?.message) detail = errJson.error.message;
        } catch {}
        lastDetail = `[${model}] ${detail}`;

        const isBusyOrMissing =
          resp.status === 503 ||
          resp.status === 429 ||
          resp.status === 404 ||
          /high demand|overloaded|unavailable|not found|no longer available/i.test(detail);

        if (isBusyOrMissing) {
          hadBusy = true;
          continue;
        }
        // 若前面的模型是高峰拥挤(说明 Key 有效)而当前备用模型报权限/密钥错，继续试下一个模型
        if (hadBusy) continue;
        throw new Error(`${errPrefix}：${lastDetail}`);
      }
      if (round === 0) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
    throw new Error(`${errPrefix}：Google 服务器当前高峰拥挤（${lastDetail}），请稍等几秒再试`);
  }

  // ==================== 5.5 手机截图 & 食物照识图引擎 ====================
  let pendingChatImage = null; // { dataUrl, thumbUrl, name, sizeKB }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片格式无法解析'));
        img.onload = () => {
          const drawScaled = (maxEdge, quality) => {
            let { width, height } = img;
            if (width > maxEdge || height > maxEdge) {
              const ratio = Math.min(maxEdge / width, maxEdge / height);
              width = Math.max(1, Math.round(width * ratio));
              height = Math.max(1, Math.round(height * ratio));
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            return canvas.toDataURL('image/jpeg', quality);
          };

          const dataUrl = drawScaled(1280, 0.82);
          const thumbUrl = drawScaled(320, 0.65);
          const sizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
          resolve({
            dataUrl,
            thumbUrl,
            name: file.name || '手机截图.jpg',
            sizeKB,
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function updatePendingImageUI() {
    const bar = $('chatImgPreviewBar');
    const preview = $('chatImgPreview');
    const meta = $('chatImgPreviewMeta');
    if (!bar) return;
    if (pendingChatImage) {
      bar.style.display = 'flex';
      if (preview) preview.src = pendingChatImage.thumbUrl;
      if (meta) meta.textContent = `${pendingChatImage.name}（已压缩约 ${pendingChatImage.sizeKB} KB）· 可补充文字或直接发送`;
    } else {
      bar.style.display = 'none';
      if (preview) preview.removeAttribute('src');
    }
  }

  function clearPendingChatImage() {
    pendingChatImage = null;
    if ($('chatImageInput')) $('chatImageInput').value = '';
    updatePendingImageUI();
  }

  async function handleSelectChatImage(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择图片或截图文件');
      return;
    }
    try {
      pendingChatImage = await compressImageFile(file);
      updatePendingImageUI();
      showToast('图片已就绪，点发送即可识图！');
    } catch (err) {
      showToast(`图片处理失败：${err.message}`);
    }
  }

  function getEffectiveVisionConfig() {
    const s = state.settings;
    const vp = s.visionProvider || 'openrouter';
    if (vp === 'openrouter' && s.visionKey) {
      return {
        provider: 'openrouter',
        label: 'OpenRouter 免费识图',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        models: ['openrouter/free', 'nvidia/nemotron-3.5-super-vl:free', 'google/gemma-4-31b-it:free'],
        key: s.visionKey.trim(),
      };
    }
    if (vp === 'zhipu' && s.visionKey) {
      return {
        provider: 'zhipu',
        label: '智谱 GLM-4V 识图',
        url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        model: 'glm-4v-flash',
        key: s.visionKey.trim(),
      };
    }
    if (vp === 'qwen' && s.visionKey) {
      return {
        provider: 'qwen',
        label: '通义千问 VL 识图',
        url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        model: 'qwen-vl-plus',
        key: s.visionKey.trim(),
      };
    }
    if (vp === 'custom' && s.visionKey && s.visionBaseUrl && s.visionModel) {
      return {
        provider: 'custom',
        label: `${s.visionModel.trim()} 识图`,
        url: s.visionBaseUrl.trim(),
        model: s.visionModel.trim(),
        key: s.visionKey.trim(),
      };
    }
    if (vp === 'gemini' && (s.visionKey || s.geminiKey)) {
      const vk = (s.visionKey || '').trim();
      const gk = (s.geminiKey || '').trim();
      const isGeminiKey = (k) => k.startsWith('AQ.') || k.startsWith('AIza');
      const chosenKey = isGeminiKey(vk) ? vk : (isGeminiKey(gk) ? gk : (vk || gk));
      return {
        provider: 'gemini',
        label: 'Gemini 识图',
        key: chosenKey,
      };
    }
    // 若用户未单独配识图，但主引擎已配了 Gemini，自动复用 Gemini 识图
    if (s.geminiKey) {
      return {
        provider: 'gemini',
        label: 'Gemini 识图',
        key: s.geminiKey.trim(),
      };
    }
    return null;
  }

  async function callVisionAI(userText, imageDataUrl) {
    const cfg = getEffectiveVisionConfig();
    if (!cfg) return null;

    const visionAppendix = `

【重要：图片与手机截图识别规则】
用户上传了一张图片或手机截图，请你仔细识别图中内容，并严格按上方 action 协议输出数据变动：
1) 若是买菜订单截图（如盒马、叮咚买菜、美团买菜、京东到家、超市小票等）：逐项识别所有食材名称与重量/数量（如 500g、10个、1盒），在 \`inventory_changes\` 中用正数 delta 批量入库；非食品日用品忽略。
2) 若是食物照片、外食/便当照片或食品包装营养成分表：优先读取包装上的营养成分表，否则合理估算份量与热量/蛋白质/碳水/脂肪，给出稳糖点评，并在 \`meal_log\` 中记录（若明显消耗了冰箱现有食材可同时给负数 \`inventory_changes\`）。
3) 若是体脂秤/健康 App 体重截图：提取体重数值（kg）写入 \`weight_log\`。
4) 若是血糖仪/血糖 App 截图：提取血糖数值（mmol/L）写入 \`glucose_log\`（若 < 3.9 必须提醒 15g 快糖原则）。
请先用简洁温暖的中文列出你从图中识别到的要点，再在末尾附上严格合法的 \`\`\`action JSON 代码块。`;

    const sysPrompt = buildSystemPrompt('chat') + visionAppendix;
    const promptText = userText || '请识别这张图片：如果是买菜订单/小票请提取食材入库，如果是食物/营养成分表请估算热量记餐，如果是体重或血糖截图请帮我记录。';

    if (cfg.provider === 'gemini') {
      const key = cfg.key.trim();
      const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
      const mimeType = match ? match[1] : 'image/jpeg';
      const base64Data = match ? match[2] : imageDataUrl;
      const res = await callGeminiGenerateContent(
        key,
        {
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [
                { text: promptText },
                { inlineData: { mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: { temperature: 0.3 },
        },
        'Gemini 识图接口错误'
      );
      return { text: res.text, label: `${cfg.label} (${res.model})` };
    }

    // OpenAI 兼容视觉接口（OpenRouter / 智谱 GLM-4V / 通义千问 VL / 自定义）
    const cleanKey = String(cfg.key || '').replace(/[\s'"]/g, '');
    const modelList = Array.isArray(cfg.models) ? cfg.models : [cfg.model];
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey}`,
    };
    if (cfg.provider === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin || 'https://pamela1817.github.io';
      headers['X-Title'] = 'Diet Butler PWA';
    }

    let lastErr = '';
    for (const modelName of modelList) {
      const resp = await fetch(cfg.url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: modelName,
          temperature: 0.3,
          messages: [
            { role: 'system', content: sysPrompt },
            {
              role: 'user',
              content: [
                { type: 'image_url', image_url: { url: imageDataUrl } },
                { type: 'text', text: promptText },
              ],
            },
          ],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const replyText = data.choices?.[0]?.message?.content;
        const usedModel = data.model || modelName;
        return {
          text: typeof replyText === 'string' ? replyText : JSON.stringify(replyText || '未返回内容'),
          label: cfg.provider === 'openrouter' ? `OpenRouter 识图 (${usedModel})` : cfg.label,
        };
      }
      let detail = `状态码 ${resp.status}`;
      try {
        const errJson = await resp.json();
        if (errJson?.error?.message) detail = errJson.error.message;
        else if (errJson?.message) detail = errJson.message;
      } catch {}
      lastErr = `[${modelName}] ${detail}`;
      // 若密钥无效直接报错，若是限流/模型暂不可用则尝试下一个免费视觉模型
      if (resp.status === 401 || resp.status === 403) {
        throw new Error(`${cfg.label}错误：${lastErr}`);
      }
    }
    throw new Error(`${cfg.label}错误：${lastErr}`);
  }

  async function testVisionConnection() {
    const statusEl = $('visionTestStatus');
    const btn = $('testVisionBtn');
    // 先把界面当前值保存
    state.settings.visionProvider = $('settingVisionProvider').value;
    state.settings.visionKey = $('settingVisionKey').value.trim();
    state.settings.visionBaseUrl = $('settingVisionBaseUrl').value.trim();
    state.settings.visionModel = $('settingVisionModel').value.trim();
    saveState();

    const cfg = getEffectiveVisionConfig();
    if (!cfg) {
      if (statusEl) {
        statusEl.style.color = 'var(--danger)';
        statusEl.textContent = '❌ 请先填入识图模型 API Key（若选自定义，需同时填接口地址与模型名）。';
      }
      return;
    }

    if (btn) btn.disabled = true;
    if (statusEl) {
      statusEl.style.color = 'var(--ink-muted)';
      statusEl.textContent = `正在测试 ${cfg.label} 连通性...`;
    }

    try {
      // 生成一张极小的纯色测试图
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#2C6349';
      ctx.fillRect(0, 0, 32, 32);
      const tinyImg = canvas.toDataURL('image/jpeg', 0.8);

      const res = await callVisionAI('测试连通性：只回复“识图已连通”5个字即可，不要输出 action 代码块。', tinyImg);
      if (statusEl) {
        statusEl.style.color = 'var(--brand)';
        statusEl.textContent = `✅ ${cfg.label}连接成功！返回：${(res?.text || '').slice(0, 40)}`;
      }
      showToast('识图引擎连通成功！');
    } catch (err) {
      if (statusEl) {
        statusEl.style.color = 'var(--danger)';
        statusEl.textContent = `❌ 连接失败：${err.message}`;
      }
      showToast('识图连接失败，请检查 Key 或网络');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function toSafeNum(val) {
    if (typeof val === 'number' && !isNaN(val)) return val;
    if (typeof val === 'string') {
      const m = val.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
      return m ? parseFloat(m[0]) : NaN;
    }
    return NaN;
  }

  function extractMacrosFromAIReply(replyText) {
    if (!replyText) return null;
    const kcalMatch = replyText.match(/(?:合计|总计|本餐|共|约|估算|热量[^\d\n]{0,6})\s*(\d{2,4})\s*(?:kcal|大卡|千卡)/i) ||
      replyText.match(/(\d{2,4})\s*(?:kcal|大卡|千卡)/i);
    if (!kcalMatch) return null;
    const kcal = parseInt(kcalMatch[1], 10);
    if (isNaN(kcal) || kcal < 15 || kcal > 3500) return null;

    const pMatch = replyText.match(/蛋白(?:质)?\s*[约:：]?\s*(\d+(?:\.\d+)?)\s*g/i);
    const cMatch = replyText.match(/碳水(?:化合物)?\s*[约:：]?\s*(\d+(?:\.\d+)?)\s*g/i);
    const fMatch = replyText.match(/脂肪\s*[约:：]?\s*(\d+(?:\.\d+)?)\s*g/i);

    const p = pMatch ? parseFloat(pMatch[1]) : +(kcal * 0.22 / 4).toFixed(1);
    const c = cMatch ? parseFloat(cMatch[1]) : +(kcal * 0.45 / 4).toFixed(1);
    const f = fMatch ? parseFloat(fMatch[1]) : +(kcal * 0.30 / 9).toFixed(1);
    return { kcal, p, c, f };
  }

  function applyAIActionBlock(rawReply, userText = '') {
    let cleanText = String(rawReply || '');
    const tags = [];
    let isDanger = false;
    const applied = { hasMeal: false, hasInventory: false, hasWeight: false, hasGlucose: false };

    // 兼容 ```action ... ``` 以及 AI 偶尔写成的 ```json ... ``` 代码块
    const payloads = [];
    const blockRegex = /```(?:action|json)?\s*([\s\S]*?)```/gi;
    let match;
    while ((match = blockRegex.exec(rawReply)) !== null) {
      const candidate = match[1].trim();
      if (!candidate.startsWith('{')) continue;
      if (!/(inventory_changes|clear_items|meal_log|meal_logs|meals|weight_log|glucose_log)/.test(candidate)) continue;
      try {
        const sanitized = candidate
          .replace(/\/\/[^\n]*/g, '')
          .replace(/,\s*([}\]])/g, '$1');
        const parsedObj = JSON.parse(sanitized);
        payloads.push(parsedObj);
        cleanText = cleanText.replace(match[0], '');
      } catch (e) {
        console.warn('解析 AI JSON 块失败:', e);
      }
    }
    cleanText = cleanText.trim();

    for (const payload of payloads) {
      if (Array.isArray(payload.clear_items)) {
        for (const name of payload.clear_items) {
          if (!name) continue;
          const meta = findFoodMeta(name);
          const canonical = meta ? meta.name : name;
          const inv = state.inventory.find((i) => i.name === canonical);
          if (inv) {
            inv.qty = 0;
            inv.freshness = 'out';
            applied.hasInventory = true;
            tags.push(`已清空 ${canonical}`);
          }
        }
      }

      if (Array.isArray(payload.inventory_changes)) {
        for (const ch of payload.inventory_changes) {
          const delta = toSafeNum(ch?.delta);
          if (!ch?.name || isNaN(delta) || delta === 0) continue;
          const res = adjustInventory(ch.name, delta, ch.unit, ch.cat, ch.note);
          if (res) {
            applied.hasInventory = true;
            const sign = res.delta > 0 ? '+' : '';
            tags.push(`${res.name} ${sign}${res.delta}${res.unit}`);
          }
        }
      }

      const mealList = [];
      if (Array.isArray(payload.meal_logs)) mealList.push(...payload.meal_logs);
      if (Array.isArray(payload.meals)) mealList.push(...payload.meals);
      if (Array.isArray(payload.meal_log)) mealList.push(...payload.meal_log);
      else if (payload.meal_log && typeof payload.meal_log === 'object') mealList.push(payload.meal_log);

      for (const ml of mealList) {
        if (!ml || (!ml.summary && !ml.name && !ml.items)) continue;
        const summary = String(ml.summary || ml.name || ml.items).trim();
        if (!summary) continue;
        const kcalVal = Math.round(toSafeNum(ml.kcal) || 0);
        const pVal = +(toSafeNum(ml.p) || 0).toFixed(1);
        const cVal = +(toSafeNum(ml.c) || 0).toFixed(1);
        const fVal = +(toSafeNum(ml.f) || 0).toFixed(1);
        const mealType = ml.mealType || inferMealTypeByClock(userText || summary);
        const targetDate = ml.date && /^\d{4}-\d{2}-\d{2}$/.test(ml.date) ? ml.date : getTodayStr();
        state.meals.unshift({
          id: 'meal_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          date: targetDate,
          time: getTimeStr(),
          mealType,
          summary,
          kcal: kcalVal,
          p: pVal,
          c: cVal,
          f: fVal,
        });
        applied.hasMeal = true;
        tags.push(`✅ 已记${mealType} ${kcalVal} kcal`);
      }

      const weightList = Array.isArray(payload.weight_log)
        ? payload.weight_log
        : payload.weight_log
          ? [payload.weight_log]
          : [];
      for (const wl of weightList) {
        const kgVal = toSafeNum(wl?.kg ?? wl?.weight);
        if (isNaN(kgVal) || kgVal < 30 || kgVal > 220) continue;
        const std = wl.standard !== false;
        state.weights.push({
          id: 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          date: (wl.date && /^\d{4}-\d{2}-\d{2}$/.test(wl.date)) ? wl.date : getTodayStr(),
          kg: +kgVal.toFixed(1),
          standard: std,
          note: wl.note || (std ? '标准晨重' : '非标准称重'),
        });
        if (std) USER_PROFILE.currentWeight = +kgVal.toFixed(1);
        applied.hasWeight = true;
        tags.push(`✅ 体重 ${kgVal.toFixed(1)}kg`);
      }

      const glucoseList = Array.isArray(payload.glucose_log)
        ? payload.glucose_log
        : payload.glucose_log
          ? [payload.glucose_log]
          : [];
      for (const gl of glucoseList) {
        const gVal = toSafeNum(gl?.value ?? gl?.mmol);
        if (isNaN(gVal) || gVal < 1.2 || gVal > 35) continue;
        state.glucoses.unshift({
          id: 'g_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          time: `${getTodayStr()} ${getTimeStr()}`,
          type: gl.type || '指尖血糖',
          value: +gVal.toFixed(2),
          symptom: gl.symptom || '无明显不适',
        });
        applied.hasGlucose = true;
        tags.push(`✅ 血糖 ${gVal} mmol/L`);
        if (gVal < 3.9) isDanger = true;
      }
    }

    // ==================== 双重兜底：若用户明确说了吃什么/体重/血糖但 AI 漏写了字段，自动补齐同步 ====================
    const uText = String(userText || '').trim();
    if (uText) {
      const isAskingQuestion = /(吃什么|怎么吃|能吃吗|可以吃吗|食谱|菜谱|推荐|配餐|帮我配|怎么做|明日便当|明天便当)/.test(uText) && !/(吃了|刚吃|喝了|炫了|啃了)/.test(uText);
      const isReportingEat = !isAskingQuestion && /(吃了|刚吃|喝了|啃了|炫了|尝了|今早吃|早上吃|中午吃|晚上吃|早餐吃|午餐吃|晚餐吃|加餐吃|早餐[:：]|午餐[:：]|晚餐[:：]|加餐[:：])/.test(uText);

      if (isReportingEat && !applied.hasMeal) {
        const mentions = extractFoodMentions(uText);
        const aiMacros = extractMacrosFromAIReply(cleanText);
        let sumKcal = 0, sumP = 0, sumC = 0, sumF = 0;

        if (mentions.length > 0) {
          for (const m of mentions) {
            const nut = calcNutrition(m.meta, m.amount, m.unit);
            sumKcal += nut.kcal;
            sumP += nut.p;
            sumC += nut.c;
            sumF += nut.f;
            if (!applied.hasInventory) {
              const invItem = state.inventory.find((i) => i.name === m.meta.name && i.qty > 0);
              if (invItem) {
                const res = adjustInventory(m.meta.name, -m.amount, m.unit);
                if (res) tags.push(`${res.name} -${ Math.abs(res.delta) }${res.unit}`);
              }
            }
          }
        }

        const finalMacros = aiMacros || (sumKcal > 0 ? { kcal: Math.round(sumKcal), p: +sumP.toFixed(1), c: +sumC.toFixed(1), f: +sumF.toFixed(1) } : null);
        if (finalMacros) {
          const mealType = inferMealTypeByClock(uText);
          const summary = mentions.length > 0
            ? mentions.map((m) => `${m.meta.name}${m.amount}${m.unit}`).join(' + ')
            : uText.replace(/^(我|刚刚?|今天)?(早上|今早|中午|晚上|下午|早餐|午餐|晚餐|加餐)?(吃了|喝了)?[:：]?/, '').trim().slice(0, 42) || uText.slice(0, 42);

          state.meals.unshift({
            id: 'meal_' + Date.now(),
            date: getTodayStr(),
            time: getTimeStr(),
            mealType,
            summary,
            kcal: finalMacros.kcal,
            p: finalMacros.p,
            c: finalMacros.c,
            f: finalMacros.f,
          });
          applied.hasMeal = true;
          tags.push(`✅ 已同步${mealType} ${finalMacros.kcal} kcal`);
        }
      }

      if (!applied.hasWeight) {
        const wMatch = uText.match(/(?:晨重|体重|称了?|空腹重)\s*[:：是为]?\s*(\d{2,3}(?:\.\d)?)\s*(?:kg|公斤)?/i);
        if (wMatch && !/(血糖|mmol|买了)/.test(uText)) {
          const kg = parseFloat(wMatch[1]);
          if (kg >= 35 && kg <= 200) {
            const std = !/(未排便|没排便|进食后|喝水后|晚上|非标准)/.test(uText);
            state.weights.push({
              id: 'w_' + Date.now(),
              date: getTodayStr(),
              kg,
              standard: std,
              note: std ? '标准晨重（对话同步）' : '非标准称重（对话同步）',
            });
            if (std) USER_PROFILE.currentWeight = kg;
            applied.hasWeight = true;
            tags.push(`✅ 体重 ${kg}kg`);
          }
        }
      }

      if (!applied.hasGlucose) {
        const gMatch = uText.match(/(?:血糖|指尖|空腹血糖|餐前血糖|餐后血糖)\s*[:：是为]?\s*(\d{1,2}\.\d{1,2})/i);
        if (gMatch) {
          const gVal = parseFloat(gMatch[1]);
          if (gVal >= 1.5 && gVal <= 30) {
            const gType = /空腹/.test(uText) ? '空腹指尖' : /餐前/.test(uText) ? '餐前指尖' : /餐后/.test(uText) ? '餐后2h指尖' : '指尖血糖';
            state.glucoses.unshift({
              id: 'g_' + Date.now(),
              time: `${getTodayStr()} ${getTimeStr()}`,
              type: gType,
              value: gVal,
              symptom: /(头晕|手抖|冷汗)/.test(uText) ? '伴有不适症状' : '无明显不适',
            });
            applied.hasGlucose = true;
            tags.push(`✅ 血糖 ${gVal} mmol/L`);
            if (gVal < 3.9) isDanger = true;
          }
        }
      }
    }

    if (applied.hasMeal || applied.hasInventory || applied.hasWeight || applied.hasGlucose) {
      saveState();
    }

    return { cleanText, tags, isDanger };
  }

  async function testAIConnection() {
    const provider = $('settingProvider').value;
    const dsKey = $('settingDeepseekKey').value.trim();
    const gmKey = $('settingGeminiKey').value.trim();
    const statusEl = $('apiTestStatus');

    state.settings.provider = provider;
    state.settings.deepseekKey = dsKey;
    state.settings.geminiKey = gmKey;
    saveState();
    renderHeaderStatus();

    if (provider === 'local') {
      if (statusEl) statusEl.textContent = '当前选择的是「内置本地智能引擎」，无需网络连接，已直接就绪！';
      showToast('本地引擎已就绪');
      return;
    }
    if (provider === 'deepseek' && !dsKey) {
      if (statusEl) statusEl.textContent = '请先粘贴你的 DeepSeek API Key（以 sk- 开头）后再测试。';
      return;
    }
    if (provider === 'gemini' && !gmKey) {
      if (statusEl) statusEl.textContent = '请先粘贴你的 Gemini API Key（以 AIza 开头）后再测试。';
      return;
    }

    if (statusEl) statusEl.textContent = '正在连接测试，请稍等 2-3 秒...';
    const btn = $('testApiBtn');
    if (btn) btn.disabled = true;

    try {
      const reply = await callExternalAI('你好，这是一次连通性测试，请简短回复“稳糖管家已成功接通！”', 'recipe');
      if (statusEl) {
        statusEl.style.color = 'var(--brand)';
        statusEl.textContent = `✅ 连接成功！AI 回复：${reply.slice(0, 60)}`;
      }
      showToast('API Key 测试连接成功！');
    } catch (err) {
      if (statusEl) {
        statusEl.style.color = 'var(--danger)';
        statusEl.textContent =
          `❌ 连接失败：${err.message}` +
          (provider === 'gemini'
            ? '（提示：国内网络直连 Gemini 通常需要代理，建议改用 DeepSeek 国内直连最稳）'
            : '（请检查 Key 是否复制完整、DeepSeek 账户是否有余额）');
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ==================== 6. UI 渲染与交互绑定 ====================
  let currentTab = 'chat';
  let invFilter = 'all';
  let currentRecipeMeal = 'lunch';

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderHeaderStatus() {
    const badge = $('engineBadge');
    const dot = $('engineDot');
    const label = $('engineLabel');
    if (!badge) return;
    const p = state.settings.provider;
    if (p === 'deepseek' && state.settings.deepseekKey) {
      dot.className = 'status-dot ai';
      label.textContent = 'DeepSeek 已接入';
    } else if (p === 'gemini' && state.settings.geminiKey) {
      dot.className = 'status-dot ai';
      label.textContent = 'Gemini 已接入';
    } else {
      dot.className = 'status-dot';
      label.textContent = '本地智能引擎';
    }
  }

  function renderMacroStrip() {
    const totals = getTodayTotals();
    const t = USER_PROFILE.dailyTargets;

    const setBar = (valId, barId, val, target, cls) => {
      const el = $(valId);
      const bar = $(barId);
      if (!el || !bar) return;
      el.innerHTML = `${Math.round(val)} <span class="macro-target">/ ${target}</span>`;
      const pct = Math.min(100, Math.round((val / target) * 100));
      bar.style.width = `${pct}%`;
      bar.className = `progress-fill ${val > target * 1.1 ? 'over' : cls}`;
    };

    setBar('valKcal', 'barKcal', totals.kcal, t.kcal, '');
    setBar('valProtein', 'barProtein', totals.p, t.protein, 'protein');
    setBar('valCarb', 'barCarb', totals.c, t.carb, 'carb');

    // 更新防低血糖安全条 + 冰箱临期/需检查提醒
    const strip = $('safetyStrip');
    if (!strip) return;
    const meals = getTodayMeals();
    const lastGlucose = state.glucoses[0];
    const alerts = getFreshnessAlerts();
    let fridgeHintHtml = '';
    if (alerts.checkItems.length > 0 || alerts.urgentItems.length > 0) {
      const checkNames = alerts.checkItems.map((x) => `${x.item.name}(已放${x.info.daysStored}天请检查)`).join('、');
      const urgentNames = alerts.urgentItems.map((x) => `${x.item.name}(${x.info.daysLeft === 0 ? '今天到期' : '剩1天'})`).join('、');
      const parts = [];
      if (checkNames) parts.push(`⚠️ 需检查状态：${checkNames}`);
      if (urgentNames) parts.push(`🔥 尽快食用：${urgentNames}`);
      fridgeHintHtml = `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(0,0,0,0.1);font-size:12.5px">🧊 <strong>冰箱新鲜度提醒</strong>：${escapeHtml(parts.join(' ｜ '))} <button type="button" class="inv-mini-btn" id="jumpFridgeAlertBtn" style="margin-left:4px">去冰箱查看</button></div>`;
    }

    if (lastGlucose && lastGlucose.time.startsWith(getTodayStr()) && lastGlucose.value < 3.9) {
      strip.className = 'safety-strip danger';
      strip.innerHTML = `<div><strong>⚠️ 今日低血糖警戒（${lastGlucose.value} mmol/L）</strong>：请务必按 15g 快糖原则处理并 15 分钟复测，今天绝对不要跳过任何一顿正餐。${fridgeHintHtml}</div>`;
    } else if (meals.length === 0) {
      strip.className = 'safety-strip';
      strip.innerHTML = `<div><strong>稳糖防漏餐提示</strong>：今天尚未记录进食。今早吃<strong>去皮蒸鸡腿</strong>时记得配约 50g 小米煎饼，避免空腹或纯肉吃到中午血糖偏低。${fridgeHintHtml}</div>`;
    } else {
      const remainKcal = Math.max(0, t.kcal - totals.kcal);
      const last = meals[0];
      strip.className = 'safety-strip safe';
      strip.innerHTML = `<div><strong>今日稳糖护航中</strong>：最近一餐 ${last.time}（${last.mealType}），今日还可安心吃约 <strong>${remainKcal} kcal</strong>；15:30 记得吃稳糖加餐切断长空腹。${fridgeHintHtml}</div>`;
    }
    if ($('jumpFridgeAlertBtn')) {
      $('jumpFridgeAlertBtn').addEventListener('click', () => {
        invFilter = 'alert';
        document.querySelectorAll('[data-inv-filter]').forEach((p) => p.classList.toggle('active', p.dataset.invFilter === 'alert'));
        switchTab('inventory');
      });
    }
  }

  let showOlderChat = false;
  const RECENT_CHAT_VISIBLE = 6;

  function renderChat() {
    const feed = $('chatFeed');
    if (!feed) return;

    const totalCount = state.messages.length;
    const hiddenCount = Math.max(0, totalCount - RECENT_CHAT_VISIBLE);
    const visibleMessages = !showOlderChat && hiddenCount > 0 ? state.messages.slice(-RECENT_CHAT_VISIBLE) : state.messages;

    const foldBarHtml =
      hiddenCount > 0
        ? !showOlderChat
          ? `<div class="chat-fold-bar">
               <span>📂 已自动折叠更早的 <strong>${hiddenCount}</strong> 条对话（避免往下翻找）</span>
               <div class="chat-fold-actions">
                 <button type="button" class="inv-mini-btn" id="toggleOlderChatBtn">展开历史对话</button>
                 <button type="button" class="inv-mini-btn danger" id="clearOlderChatBtn" title="仅清理旧聊天文字，不影响饮食、库存与体重记录">清理旧记录</button>
               </div>
             </div>`
          : `<div class="chat-fold-bar">
               <span>🔼 当前已展开全部 <strong>${totalCount}</strong> 条对话</span>
               <div class="chat-fold-actions">
                 <button type="button" class="inv-mini-btn" id="toggleOlderChatBtn">收起早期对话</button>
                 <button type="button" class="inv-mini-btn danger" id="clearOlderChatBtn" title="仅清理旧聊天文字，不影响饮食、库存与体重记录">清理旧记录</button>
               </div>
             </div>`
        : '';

    const messagesHtml = visibleMessages
      .map((m) => {
        const imgHtml = m.imageThumb
          ? `<img class="msg-image" src="${m.imageThumb}" alt="上传的图片" />`
          : '';
        const tagsHtml = m.tags?.length
          ? `<div class="msg-tag-list">${m.tags
              .map((t) => `<span class="pill-tag ${m.isDanger ? 'red' : t.includes('清空') ? 'orange' : 'green'}">${escapeHtml(t)}</span>`)
              .join('')}</div>`
          : '';
        const actionHtml = m.recipeAction
          ? `<div class="msg-card-actions">
               <button class="btn btn-primary btn-sm" data-adopt-meal="${m.recipeAction.mealType}" data-adopt-id="${m.recipeAction.recipeId}">✅ 照这个做（记餐+扣库存）</button>
               <button class="btn btn-secondary btn-sm" data-goto-tab="recipes">查看全部备选方案</button>
             </div>`
          : m.gotoSettings
            ? `<div class="msg-card-actions">
                 <button class="btn btn-primary btn-sm" data-goto-tab="settings">📷 去配置免费识图引擎</button>
               </div>`
            : '';
        return `
          <div class="msg-row ${m.role}">
            <div class="msg-bubble">${imgHtml}${escapeHtml(m.text)}${tagsHtml}${actionHtml}</div>
            <div class="msg-meta">${m.role === 'user' ? '我' : '稳糖管家'} · ${m.time}</div>
          </div>`;
      })
      .join('');

    feed.innerHTML = foldBarHtml + messagesHtml;

    if ($('toggleOlderChatBtn')) {
      $('toggleOlderChatBtn').addEventListener('click', () => {
        showOlderChat = !showOlderChat;
        renderChat();
      });
    }
    if ($('clearOlderChatBtn')) {
      $('clearOlderChatBtn').addEventListener('click', () => {
        state.messages = state.messages.slice(-4);
        showOlderChat = false;
        saveState();
        renderChat();
        showToast('已清理旧聊天记录（饮食、库存与体征数据完好保留）');
      });
    }

    // 绑定聊天内快捷按钮
    feed.querySelectorAll('[data-goto-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.gotoTab));
    });
    feed.querySelectorAll('[data-adopt-id]').forEach((btn) => {
      btn.addEventListener('click', () => adoptRecipeById(btn.dataset.adoptMeal, btn.dataset.adoptId));
    });
  }

  function renderInventory() {
    const grid = $('inventoryGrid');
    if (!grid) return;
    ensureInventoryFreshnessFields(state.inventory);
    const catLabels = { protein: '蛋白质', veg: '蔬菜', carb: '主食', dairy: '奶制品', fruit: '水果', condiment: '调料' };
    const alerts = getFreshnessAlerts();

    // 更新顶部新鲜度提醒横幅
    const alertBox = $('invFreshnessAlert');
    if (alertBox) {
      if (alerts.allAlerts.length > 0) {
        alertBox.style.display = 'block';
        alertBox.className = `freshness-alert ${alerts.checkItems.length > 0 ? 'danger' : ''}`;
        const lines = [];
        if (alerts.checkItems.length > 0) {
          lines.push(`<div><strong>⚠️ 请检查状态（已超预计保鲜期）</strong>：${alerts.checkItems.map((x) => `${escapeHtml(x.item.name)}（已放${x.info.daysStored}天）`).join('、')} — 吃前请闻味、看表面，确认完好再吃或点下方清空。</div>`);
        }
        if (alerts.urgentItems.length > 0) {
          lines.push(`<div><strong>🔥 尽快食用（今明到期）</strong>：${alerts.urgentItems.map((x) => `${escapeHtml(x.item.name)}（${x.info.daysLeft === 0 ? '今天到期' : '剩1天'}）`).join('、')} — 建议优先安排进餐，吃不完可点「转冷冻」。</div>`);
        }
        if (alerts.soonItems.length > 0) {
          lines.push(`<div><strong>⏰ 建议优先消耗</strong>：${alerts.soonItems.map((x) => `${escapeHtml(x.item.name)}（剩${x.info.daysLeft}天）`).join('、')}</div>`);
        }
        alertBox.innerHTML = lines.join('');
      } else {
        alertBox.style.display = 'none';
      }
    }

    // 更新筛选标签上的提醒角标
    const alertPill = document.querySelector('[data-inv-filter="alert"]');
    if (alertPill) {
      alertPill.textContent = alerts.allAlerts.length > 0 ? `⏰ 临期/需检查 (${alerts.allAlerts.length})` : '⏰ 临期/需检查';
    }

    const withMeta = state.inventory.map((item) => ({ item, fi: getFreshnessInfo(item) }));
    const filtered = withMeta
      .filter(({ item, fi }) => {
        if (invFilter === 'all') return true;
        if (invFilter === 'alert') return item.qty > 0 && (fi.level === 'check' || fi.level === 'urgent' || fi.level === 'soon');
        return item.cat === invFilter;
      })
      .sort((a, b) => a.fi.priorityOrder - b.fi.priorityOrder || a.fi.daysLeft - b.fi.daysLeft);

    const inStockCount = state.inventory.filter((i) => i.qty > 0).length;
    const sub = $('invSummaryText');
    if (sub) {
      sub.textContent = `当前有库存 ${inStockCount} 项 · 临期/需检查 ${alerts.allAlerts.length} 项（系统按入库日期自动测算新鲜度）`;
    }

    if (!filtered.length) {
      grid.innerHTML =
        invFilter === 'alert'
          ? `<div class="card" style="text-align:center;color:var(--brand)">✅ 太棒了！冰箱里目前没有临期或需要检查状态的食材。</div>`
          : `<div class="card" style="text-align:center;color:var(--ink-muted)">该分类暂无食材，可在对话里说“刚买了...”或点右上角添加。</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(({ item, fi }) => {
        const step = item.unit === 'g' || item.unit === 'ml' ? 50 : 1;
        const cardCls = item.qty <= 0 ? 'out' : fi.level === 'check' ? 'check' : fi.level === 'urgent' ? 'urgent' : '';
        const freshMetaHtml =
          item.qty > 0
            ? `<div class="inv-fresh-meta">${fi.storageLabel} · ${fi.addedDate} 入库（已放 ${fi.daysStored} 天 / 预计保鲜 ${fi.shelfLifeDays} 天）</div>`
            : '';
        const quickActionsHtml =
          item.qty > 0
            ? `<div class="inv-actions-row">
                ${
                  fi.level === 'check'
                    ? `<button class="inv-mini-btn" type="button" data-inv-check-ok="${item.id}">✅ 检查完好（续2天）</button>
                       <button class="inv-mini-btn danger" type="button" data-inv-discard="${item.id}">🗑️ 已变质清空</button>`
                    : ''
                }
                ${
                  fi.storage === 'frozen'
                    ? `<button class="inv-mini-btn" type="button" data-inv-toggle-storage="${item.id}">❄️ 转冷藏解冻</button>`
                    : `<button class="inv-mini-btn" type="button" data-inv-toggle-storage="${item.id}">🧊 转冷冻保鲜</button>`
                }
              </div>`
            : '';
        return `
          <div class="inv-item ${cardCls}">
            <div class="inv-main">
              <div class="inv-name-row">
                <span class="inv-name">${escapeHtml(item.name)}</span>
                <span class="pill-tag">${catLabels[item.cat] || '食材'}</span>
                <span class="pill-tag ${fi.badgeClass}">${escapeHtml(fi.label)}</span>
              </div>
              ${freshMetaHtml}
              <div class="inv-note">${escapeHtml(item.note || '')}</div>
              ${quickActionsHtml}
            </div>
            <div class="qty-stepper">
              <button class="step-btn" data-inv-dec="${item.id}" data-step="${step}" aria-label="减少">−</button>
              <div class="qty-display">${item.qty}${item.unit}</div>
              <button class="step-btn" data-inv-inc="${item.id}" data-step="${step}" aria-label="增加">+</button>
            </div>
          </div>`;
      })
      .join('');

    grid.querySelectorAll('[data-inv-dec]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.inventory.find((x) => x.id === b.dataset.invDec);
        if (!it) return;
        const step = parseFloat(b.dataset.step);
        it.qty = Math.max(0, +(it.qty - step).toFixed(1));
        if (it.qty === 0) it.freshness = 'out';
        saveState();
        renderMacroStrip();
        renderInventory();
        renderRecipes();
      });
    });

    grid.querySelectorAll('[data-inv-inc]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.inventory.find((x) => x.id === b.dataset.invInc);
        if (!it) return;
        const step = parseFloat(b.dataset.step);
        const wasEmpty = it.qty <= 0;
        it.qty = +(it.qty + step).toFixed(1);
        if (wasEmpty || it.freshness === 'out') {
          it.freshness = it.storage === 'frozen' ? 'frozen' : 'fresh';
          it.addedDate = getTodayStr();
        }
        saveState();
        renderMacroStrip();
        renderInventory();
        renderRecipes();
      });
    });

    grid.querySelectorAll('[data-inv-check-ok]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.inventory.find((x) => x.id === b.dataset.invCheckOk);
        if (!it) return;
        const daysStored = Math.max(0, diffDaysFromStr(it.addedDate, getTodayStr()));
        it.shelfLifeDays = daysStored + 2;
        saveState();
        renderMacroStrip();
        renderInventory();
        showToast(`已标记「${it.name}」状态完好，延长提醒 2 天，请尽快食用！`);
      });
    });

    grid.querySelectorAll('[data-inv-discard]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.inventory.find((x) => x.id === b.dataset.invDiscard);
        if (!it) return;
        it.qty = 0;
        it.freshness = 'out';
        saveState();
        renderMacroStrip();
        renderInventory();
        renderRecipes();
        showToast(`已清空变质食材：${it.name}`);
      });
    });

    grid.querySelectorAll('[data-inv-toggle-storage]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = state.inventory.find((x) => x.id === b.dataset.invToggleStorage);
        if (!it) return;
        const toFrozen = it.storage !== 'frozen';
        it.storage = toFrozen ? 'frozen' : 'fridge';
        it.freshness = toFrozen ? 'frozen' : 'fresh';
        it.addedDate = getTodayStr();
        it.shelfLifeDays = estimateShelfLifeDays(it.name, it.cat, it.storage);
        saveState();
        renderMacroStrip();
        renderInventory();
        showToast(toFrozen ? `已将「${it.name}」转入冷冻（保鲜期更新为 ${it.shelfLifeDays} 天）` : `已将「${it.name}」转入冷藏解冻（请 ${it.shelfLifeDays} 天内食用）`);
      });
    });
  }

  function renderRecipes() {
    const container = $('recipeList');
    if (!container) return;

    $('optDryMode').checked = state.settings.bentoDryMode;
    $('optPriorityFresh').checked = state.settings.priorityFresh;
    $('optWholePepper').checked = state.settings.includeWholePepper;

    const recs = generateRecipes(currentRecipeMeal);
    container.innerHTML = recs
      .map(
        (r) => `
        <article class="recipe-card">
          <div class="recipe-header">
            <div>
              <span class="pill-tag green" style="margin-bottom:6px">${escapeHtml(r.badge)}</span>
              <h3 class="recipe-title">${escapeHtml(r.title)}</h3>
            </div>
            ${r.kcal > 0 ? `<div class="recipe-kcal">${r.kcal} kcal</div>` : ''}
          </div>
          ${
            r.kcal > 0
              ? `<div class="recipe-macros">
                   <span>蛋白质 <strong>${r.p}g</strong></span>
                   <span>碳水 <strong>${r.c}g</strong></span>
                   <span>脂肪 <strong>${r.f}g</strong></span>
                   <span>顺序：先菜 → 后肉蛋 → 主食</span>
                 </div>`
              : ''
          }
          <div class="recipe-section-label">精确食材克重（已对照你当前冰箱库存）</div>
          <ul class="ing-list">
            ${r.items.map((i) => `<li><strong>${escapeHtml(i.name)}</strong><span>${escapeHtml(i.display)}</span></li>`).join('')}
          </ul>
          <div class="recipe-section-label">备菜准备</div>
          <ol class="step-list">${r.prep.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol>
          <div class="recipe-section-label">干爽烹饪步骤</div>
          <ol class="step-list">${r.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
          <div class="recipe-tip">${escapeHtml(r.tip)}</div>
          ${
            r.kcal > 0
              ? currentRecipeMeal === 'lunch'
                ? `<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
                     <button class="btn btn-primary" data-adopt-recipe="${r.id}" data-day-offset="1">🍱 备明天便当（记入明日午餐并扣库存）</button>
                     <button class="btn btn-secondary btn-sm" data-adopt-recipe="${r.id}" data-day-offset="0">记入今日午餐</button>
                   </div>`
                : `<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
                     <button class="btn btn-primary" data-adopt-recipe="${r.id}" data-day-offset="0">✅ 照这个做（记入今日饮食并自动扣库存）</button>
                   </div>`
              : ''
          }
        </article>`
      )
      .join('');

    container.querySelectorAll('[data-adopt-recipe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const offset = parseInt(btn.dataset.dayOffset || (currentRecipeMeal === 'lunch' ? '1' : '0'), 10);
        adoptRecipeById(currentRecipeMeal, btn.dataset.adoptRecipe, offset);
      });
    });
  }

  function adoptRecipeById(mealTypeKey, recipeId, dayOffset = null) {
    const recs = generateRecipes(mealTypeKey);
    const rec = recs.find((r) => r.id === recipeId);
    if (!rec || rec.kcal <= 0) return;

    const effectiveOffset = dayOffset !== null ? dayOffset : (mealTypeKey === 'lunch' ? 1 : 0);
    const isTomorrow = effectiveOffset === 1;
    const targetDate = shiftDateStr(getTodayStr(), effectiveOffset);
    const mealLabelMap = {
      breakfast: '早餐',
      lunch: isTomorrow ? '明日律师便当' : '午餐',
      snack: '下午加餐',
      dinner: '晚餐',
    };
    const deductedNames = [];
    for (const item of rec.items) {
      if (item.deduct) {
        const res = adjustInventory(item.deduct.name, -item.deduct.amount, item.deduct.unit);
        if (res) deductedNames.push(`${res.name}余${res.now}${res.unit}`);
      }
    }

    state.meals.unshift({
      id: 'meal_' + Date.now(),
      date: targetDate,
      time: isTomorrow ? '明日午餐（提前备餐）' : getTimeStr(),
      mealType: mealLabelMap[mealTypeKey] || '正餐',
      summary: rec.title,
      kcal: rec.kcal,
      p: rec.p,
      c: rec.c,
      f: rec.f,
    });

    state.messages.push({
      id: 'm_adopt_' + Date.now(),
      role: 'bot',
      time: getTimeStr(),
      text: isTomorrow
        ? `🍱 已备好明日便当【${rec.title}】并预记入明日（${targetDate}）午餐（${rec.kcal} kcal｜蛋白 ${rec.p}g｜碳水 ${rec.c}g），不占用今日热量额度！\n🧊 冰箱库存已实时扣减：${deductedNames.join('，')}`
        : `✅ 已采纳【${rec.title}】并记入今日${mealLabelMap[mealTypeKey] || '正餐'}（${rec.kcal} kcal｜蛋白 ${rec.p}g｜碳水 ${rec.c}g）。\n🧊 冰箱库存已自动扣减：${deductedNames.join('，')}`,
      tags: isTomorrow ? ['已预记明日便当', '不占今日热量', '库存已扣减'] : ['已记入饮食', '库存已扣减'],
    });

    saveState();
    renderAll();
    showToast(isTomorrow ? '已预记为明日午餐并扣减冰箱库存（不占今日热量）！' : '已记入今日饮食并自动扣减库存！');
  }

  let weightChartMode = 'recent'; // 'recent' | 'all'

  function buildSvgLineChart(points, opts = {}) {
    if (!points || points.length === 0) {
      return `<div class="log-sub" style="padding:18px 0;text-align:center">暂无足够记录，记录后自动生成趋势曲线</div>`;
    }
    const W = 560;
    const H = 178;
    const padL = 42;
    const padR = 18;
    const padT = 24;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const vals = points.map((p) => Number(p.val));
    if (typeof opts.refLine === 'number') vals.push(opts.refLine);
    let minV = Math.min(...vals);
    let maxV = Math.max(...vals);
    const span = Math.max(0.8, maxV - minV);
    minV = +(minV - span * 0.18).toFixed(2);
    maxV = +(maxV + span * 0.18).toFixed(2);

    const getX = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
    const getY = (v) => padT + (1 - (v - minV) / (maxV - minV || 1)) * plotH;

    const coords = points.map((p, i) => ({ x: +getX(i).toFixed(1), y: +getY(p.val).toFixed(1), label: p.label, val: p.val }));
    const polyPoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
    const areaPath =
      coords.length > 1
        ? `M ${coords[0].x},${padT + plotH} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${coords[coords.length - 1].x},${padT + plotH} Z`
        : '';

    const lineColor = opts.lineColor || '#2c6349';
    const fillId = opts.fillId || 'trendFill';
    const stepShow = coords.length > 8 ? Math.ceil(coords.length / 6) : 1;

    let refLineHtml = '';
    if (typeof opts.refLine === 'number') {
      const ry = +getY(opts.refLine).toFixed(1);
      refLineHtml = `
        <line x1="${padL}" y1="${ry}" x2="${W - padR}" y2="${ry}" stroke="${opts.refColor || lineColor}" stroke-width="1.3" stroke-dasharray="5,4" opacity="0.7" />
        <text x="${W - padR}" y="${Math.max(12, ry - 4)}" text-anchor="end" font-size="10.5" fill="${opts.refColor || lineColor}" font-weight="600">${escapeHtml(opts.refLabel || '')}</text>
      `;
    }

    const midV = +((minV + maxV) / 2).toFixed(1);
    const gridHtml = [maxV, midV, minV]
      .map((gv) => {
        const gy = +getY(gv).toFixed(1);
        return `
          <line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e4ddd0" stroke-width="1" />
          <text x="${padL - 6}" y="${gy + 3.5}" text-anchor="end" font-size="10" fill="#7d8b83">${gv.toFixed(1)}</text>
        `;
      })
      .join('');

    const dotsHtml = coords
      .map((c, idx) => {
        const showLabel = idx === 0 || idx === coords.length - 1 || idx % stepShow === 0;
        return `
          <circle cx="${c.x}" cy="${c.y}" r="${idx === coords.length - 1 ? 4.5 : 3.4}" fill="#fffdf9" stroke="${lineColor}" stroke-width="2.2" />
          ${
            showLabel
              ? `<text x="${c.x}" y="${c.y - 8}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#1f2a24">${c.val}</text>
                 <text x="${c.x}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#7d8b83">${escapeHtml(c.label)}</text>`
              : ''
          }
        `;
      })
      .join('');

    return `
      <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="趋势折线图">
        <defs>
          <linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.22" />
            <stop offset="100%" stop-color="${lineColor}" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${refLineHtml}
        ${areaPath ? `<path d="${areaPath}" fill="url(#${fillId})" />` : ''}
        ${coords.length > 1 ? `<polyline fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints}" />` : ''}
        ${dotsHtml}
      </svg>
    `;
  }

  function renderLogs() {
    // 今日饮食列表
    const mealList = $('todayMealList');
    const meals = getTodayMeals();
    if (mealList) {
      if (!meals.length) {
        mealList.innerHTML = `<div class="log-sub" style="padding:8px 0">今天还没有饮食记录。去「一句话管家」点一下“记今早蒸鸡腿”试试看！</div>`;
      } else {
        mealList.innerHTML = meals
          .map(
            (m) => `
            <div class="log-row">
              <div>
                <div class="log-title"><span class="pill-tag green">${escapeHtml(m.mealType)}</span> ${escapeHtml(m.summary)}</div>
                <div class="log-sub">${m.time} · 蛋白 ${m.p}g · 碳水 ${m.c}g · 脂肪 ${m.f}g</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="log-num">${m.kcal} kcal</div>
                <button class="btn btn-danger-ghost btn-sm" data-del-meal="${m.id}">删</button>
              </div>
            </div>`
          )
          .join('');
        mealList.querySelectorAll('[data-del-meal]').forEach((b) => {
          b.addEventListener('click', () => {
            state.meals = state.meals.filter((x) => x.id !== b.dataset.delMeal);
            saveState();
            renderAll();
            showToast('已删除该条饮食记录');
          });
        });
      }
    }

    // 明日已备便当 / 提前预记列表
    const tomorrowCard = $('tomorrowMealCard');
    const tomorrowList = $('tomorrowMealList');
    const tomorrowDate = shiftDateStr(getTodayStr(), 1);
    const tomorrowMeals = state.meals.filter((m) => m.date === tomorrowDate);
    if (tomorrowCard && tomorrowList) {
      if (!tomorrowMeals.length) {
        tomorrowCard.style.display = 'none';
      } else {
        tomorrowCard.style.display = 'block';
        tomorrowList.innerHTML = tomorrowMeals
          .map(
            (m) => `
            <div class="log-row">
              <div>
                <div class="log-title"><span class="pill-tag orange">${escapeHtml(m.mealType)}</span> ${escapeHtml(m.summary)}</div>
                <div class="log-sub">${m.date} · ${escapeHtml(m.time)} · 蛋白 ${m.p}g · 碳水 ${m.c}g · 脂肪 ${m.f}g</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="log-num">${m.kcal} kcal</div>
                <button class="btn btn-danger-ghost btn-sm" data-del-meal="${m.id}">删</button>
              </div>
            </div>`
          )
          .join('');
        tomorrowList.querySelectorAll('[data-del-meal]').forEach((b) => {
          b.addEventListener('click', () => {
            state.meals = state.meals.filter((x) => x.id !== b.dataset.delMeal);
            saveState();
            renderAll();
            showToast('已删除该条明日预记');
          });
        });
      }
    }

    // ==================== 体重核心对比指标 + SVG 趋势图 ====================
    const wStatsEl = $('weightSummaryStats');
    const wChartEl = $('weightTrendChart');
    const wList = $('weightLogList');

    // 按日期去重并升序排列标准晨重（同一天多次取最新一条用于趋势）
    const byDateMap = new Map();
    for (const w of state.weights) {
      if (!w || isNaN(Number(w.kg))) continue;
      if (w.standard === false && state.weights.some((x) => x.standard !== false)) continue;
      byDateMap.set(w.date || getTodayStr(), { ...w, kg: +Number(w.kg).toFixed(1) });
    }
    const dailyWeights = Array.from(byDateMap.values()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const todayStr = getTodayStr();
    const yesterdayStr = shiftDateStr(todayStr, -1);

    if (wStatsEl) {
      const latest = dailyWeights[dailyWeights.length - 1];
      const prev = dailyWeights.length >= 2 ? dailyWeights[dailyWeights.length - 2] : null;
      const yesterdayEntry = byDateMap.get(yesterdayStr) || prev;

      const last7 = dailyWeights.filter((w) => {
        const d = diffDaysFromStr(w.date, todayStr);
        return d >= 0 && d <= 6;
      });
      const last30 = dailyWeights.filter((w) => {
        const d = diffDaysFromStr(w.date, todayStr);
        return d >= 0 && d <= 29;
      });
      const prevMonthPool = dailyWeights.filter((w) => {
        const d = diffDaysFromStr(w.date, todayStr);
        return d >= 25 && d <= 65;
      });

      const avg = (arr) => (arr.length ? +(arr.reduce((s, x) => s + x.kg, 0) / arr.length).toFixed(1) : null);
      const avg7 = avg(last7);
      const avg30 = avg(last30);
      const prevMonthRef = prevMonthPool.length ? avg(prevMonthPool) : (dailyWeights[0]?.kg ?? USER_PROFILE.startWeight);

      const curKg = latest ? latest.kg : USER_PROFILE.currentWeight;
      const toGoal = +(curKg - USER_PROFILE.stageTargetWeight).toFixed(1);

      let prevDeltaHtml = '暂无对比记录';
      let prevDeltaCls = '';
      if (latest && yesterdayEntry && yesterdayEntry.date !== latest.date) {
        const diff = +(latest.kg - yesterdayEntry.kg).toFixed(1);
        prevDeltaCls = diff < 0 ? 'down' : diff > 0 ? 'up' : '';
        const arrow = diff < 0 ? '↓ ' : diff > 0 ? '↑ +' : '持平 ';
        prevDeltaHtml = `较该次 ${arrow}${diff === 0 ? '0.0' : Math.abs(diff).toFixed(1)} kg`;
      }

      const monthDiff = avg30 !== null && prevMonthRef ? +(avg30 - prevMonthRef).toFixed(1) : +(curKg - USER_PROFILE.startWeight).toFixed(1);
      const monthDeltaCls = monthDiff < 0 ? 'down' : monthDiff > 0 ? 'up' : '';
      const totalLost = +(USER_PROFILE.startWeight - curKg).toFixed(1);

      wStatsEl.innerHTML = `
        <div class="vital-stat-card">
          <div class="vital-stat-label">最新标准晨重${latest ? ` (${latest.date.slice(5)})` : ''}</div>
          <div class="vital-stat-val">${curKg.toFixed(1)} <small>kg</small></div>
          <div class="vital-stat-delta ${toGoal <= 0 ? 'down' : ''}">${toGoal > 0 ? `距目标 80kg 差 ${toGoal}kg` : '🎉 已达成 80kg 阶段目标'}</div>
        </div>
        <div class="vital-stat-card">
          <div class="vital-stat-label">${byDateMap.has(yesterdayStr) ? '前一天晨重' : prev ? `上次晨重 (${prev.date.slice(5)})` : '前一天晨重'}</div>
          <div class="vital-stat-val">${yesterdayEntry ? yesterdayEntry.kg.toFixed(1) : '--'} <small>${yesterdayEntry ? 'kg' : ''}</small></div>
          <div class="vital-stat-delta ${prevDeltaCls}">${prevDeltaHtml}</div>
        </div>
        <div class="vital-stat-card">
          <div class="vital-stat-label">近一周平均</div>
          <div class="vital-stat-val">${avg7 !== null ? avg7.toFixed(1) : curKg.toFixed(1)} <small>kg</small></div>
          <div class="vital-stat-delta">近7天 ${last7.length || 1} 次均值 · 滤除水分波动</div>
        </div>
        <div class="vital-stat-card">
          <div class="vital-stat-label">近一月平均</div>
          <div class="vital-stat-val">${avg30 !== null ? avg30.toFixed(1) : curKg.toFixed(1)} <small>kg</small></div>
          <div class="vital-stat-delta ${totalLost > 0 ? 'down' : monthDeltaCls}">较起点累计已减 ${totalLost.toFixed(1)} kg</div>
        </div>
      `;
    }

    if (wChartEl) {
      const pointsSrc = weightChartMode === 'all' ? dailyWeights : dailyWeights.slice(-14);
      wChartEl.innerHTML = `
        <div class="trend-chart-head">
          <span>📈 标准晨重趋势线（虚线为第一阶段目标 80.0 kg）</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="inv-mini-btn ${weightChartMode === 'recent' ? 'active' : ''}" id="wChartRecentBtn" style="${weightChartMode === 'recent' ? 'border-color:var(--brand);color:var(--brand);font-weight:600' : ''}">近14次</button>
            <button type="button" class="inv-mini-btn ${weightChartMode === 'all' ? 'active' : ''}" id="wChartAllBtn" style="${weightChartMode === 'all' ? 'border-color:var(--brand);color:var(--brand);font-weight:600' : ''}">全部趋势</button>
          </div>
        </div>
        ${buildSvgLineChart(pointsSrc.map((w) => ({ label: (w.date || '').slice(5), val: w.kg })), {
          unit: 'kg',
          refLine: 80.0,
          refLabel: '目标 80.0kg',
          refColor: '#2c6349',
          lineColor: '#2c6349',
          fillId: 'weightGrad',
        })}
      `;
      if ($('wChartRecentBtn')) {
        $('wChartRecentBtn').addEventListener('click', () => {
          weightChartMode = 'recent';
          renderLogs();
        });
      }
      if ($('wChartAllBtn')) {
        $('wChartAllBtn').addEventListener('click', () => {
          weightChartMode = 'all';
          renderLogs();
        });
      }
    }

    if (wList) {
      const sorted = [...state.weights].reverse().slice(0, 15);
      wList.innerHTML = sorted
        .map(
          (w) => `
          <div class="log-row">
            <div>
              <div class="log-title">${w.date} ${w.standard ? '<span class="pill-tag green">标准晨重</span>' : '<span class="pill-tag orange">非标准</span>'}</div>
              <div class="log-sub">${escapeHtml(w.note || '')}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <div class="log-num">${Number(w.kg).toFixed(1)} kg</div>
              <button class="btn btn-danger-ghost btn-sm" data-del-weight="${w.id}">删</button>
            </div>
          </div>`
        )
        .join('');
      wList.querySelectorAll('[data-del-weight]').forEach((b) => {
        b.addEventListener('click', () => {
          if (state.weights.length <= 1) return showToast('至少保留 1 条基准体重记录');
          state.weights = state.weights.filter((x) => x.id !== b.dataset.delWeight);
          saveState();
          renderAll();
          showToast('已删除该条体重记录');
        });
      });
    }

    // ==================== 血糖核心指标 + SVG 趋势图 ====================
    const gStatsEl = $('glucoseSummaryStats');
    const gChartEl = $('glucoseTrendChart');
    const gList = $('glucoseLogList');
    const validGlucoses = state.glucoses.filter((g) => g && !isNaN(Number(g.value)));

    if (gStatsEl) {
      const latestG = validGlucoses[0];
      const fastingList = validGlucoses.filter((g) => /空腹|餐前/.test(g.type || ''));
      const postList = validGlucoses.filter((g) => /餐后|OGTT/i.test(g.type || ''));
      const lowCount = validGlucoses.filter((g) => Number(g.value) < 3.9).length;
      const avgG = (arr) => (arr.length ? +(arr.reduce((s, x) => s + Number(x.value), 0) / arr.length).toFixed(2) : null);
      const fAvg = avgG(fastingList);
      const pAvg = avgG(postList);

      gStatsEl.innerHTML = `
        <div class="vital-stat-card">
          <div class="vital-stat-label">最近一次测量</div>
          <div class="vital-stat-val" style="color:${latestG && latestG.value < 3.9 ? 'var(--danger)' : 'var(--ink-primary)'}">${latestG ? Number(latestG.value).toFixed(2) : '--'} <small>mmol/L</small></div>
          <div class="vital-stat-delta">${latestG ? `${escapeHtml(latestG.type)} · ${escapeHtml(latestG.time.slice(5, 16))}` : '暂无记录'}</div>
        </div>
        <div class="vital-stat-card">
          <div class="vital-stat-label">空腹/餐前均值</div>
          <div class="vital-stat-val">${fAvg !== null ? fAvg.toFixed(2) : '--'} <small>${fAvg !== null ? 'mmol/L' : ''}</small></div>
          <div class="vital-stat-delta down">参考理想区间 4.4 - 6.1</div>
        </div>
        <div class="vital-stat-card">
          <div class="vital-stat-label">餐后均值 / 低糖警戒</div>
          <div class="vital-stat-val">${pAvg !== null ? pAvg.toFixed(2) : '--'} <small>${pAvg !== null ? 'mmol/L' : ''}</small></div>
          <div class="vital-stat-delta ${lowCount > 0 ? 'up' : 'down'}">历史 &lt;3.9 低血糖记录 ${lowCount} 次</div>
        </div>
      `;
    }

    if (gChartEl) {
      const gChrono = [...validGlucoses].slice(0, 12).reverse();
      gChartEl.innerHTML = `
        <div class="trend-chart-head">
          <span>🩸 近期血糖波动趋势（红色虚线为 3.9 mmol/L 防低血糖安全线）</span>
        </div>
        ${buildSvgLineChart(
          gChrono.map((g) => ({
            label: /^\d{4}-\d{2}-\d{2}/.test(g.time || '') ? g.time.slice(5, 10) : String(g.time || '').slice(0, 4),
            val: +Number(g.value).toFixed(2),
          })),
          {
            unit: 'mmol/L',
            refLine: 3.9,
            refLabel: '低糖线 3.9',
            refColor: '#b83b33',
            lineColor: '#c86239',
            fillId: 'glucoseGrad',
          }
        )}
      `;
    }

    if (gList) {
      gList.innerHTML = validGlucoses
        .slice(0, 12)
        .map(
          (g) => `
          <div class="log-row">
            <div>
              <div class="log-title">${escapeHtml(g.type)} ${g.value < 3.9 ? '<span class="pill-tag red">偏低警戒</span>' : '<span class="pill-tag green">正常区间</span>'}</div>
              <div class="log-sub">${escapeHtml(g.time)} · ${escapeHtml(g.symptom || '')}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <div class="log-num" style="color:${g.value < 3.9 ? 'var(--danger)' : 'var(--brand)'}">${g.value} mmol/L</div>
              <button class="btn btn-danger-ghost btn-sm" data-del-glucose="${g.id}">删</button>
            </div>
          </div>`
        )
        .join('');
      gList.querySelectorAll('[data-del-glucose]').forEach((b) => {
        b.addEventListener('click', () => {
          state.glucoses = state.glucoses.filter((x) => x.id !== b.dataset.delGlucose);
          saveState();
          renderAll();
          showToast('已删除该条血糖记录');
        });
      });
    }
  }

  function syncVisionFieldsVisibility() {
    const vp = $('settingVisionProvider') ? $('settingVisionProvider').value : (state.settings.visionProvider || 'openrouter');
    if ($('visionCustomFields')) {
      $('visionCustomFields').style.display = vp === 'custom' ? 'block' : 'none';
    }
    if ($('settingVisionKey')) {
      $('settingVisionKey').placeholder =
        vp === 'openrouter'
          ? '粘贴 openrouter.ai 获取的 sk-or-v1-... 密钥（免费免绑卡）'
          : vp === 'zhipu'
            ? '粘贴智谱开放平台 open.bigmodel.cn 的 API Key'
            : vp === 'qwen'
              ? '粘贴阿里云百炼 DashScope 的 sk-... API Key'
              : vp === 'gemini'
                ? '粘贴 Google AI Studio 的 AQ. 密钥（需勾选 Generative Language API）'
                : '粘贴自定义视觉接口的 API Key';
    }
  }

  function renderSettings() {
    $('settingProvider').value = state.settings.provider;
    $('settingDeepseekKey').value = state.settings.deepseekKey || '';
    $('settingGeminiKey').value = state.settings.geminiKey || '';
    if ($('settingVisionProvider')) $('settingVisionProvider').value = state.settings.visionProvider || 'openrouter';
    if ($('settingVisionKey')) $('settingVisionKey').value = state.settings.visionKey || '';
    if ($('settingVisionBaseUrl')) $('settingVisionBaseUrl').value = state.settings.visionBaseUrl || '';
    if ($('settingVisionModel')) $('settingVisionModel').value = state.settings.visionModel || '';
    syncVisionFieldsVisibility();
    const vCfg = getEffectiveVisionConfig();
    if ($('visionTestStatus')) {
      if (vCfg) {
        $('visionTestStatus').style.color = 'var(--brand)';
        $('visionTestStatus').textContent = `✅ 已就绪：当前识图引擎为 ${vCfg.label}（发文字仍走主引擎，发截图/照片自动识图）`;
      } else {
        $('visionTestStatus').style.color = 'var(--ink-muted)';
        $('visionTestStatus').textContent = '未配置识图 Key。填好免费智谱 Key 后，点聊天框左侧 📷 即可发手机截图或拍照自动入库/记餐。';
      }
    }
    if ($('settingCloudToken')) $('settingCloudToken').value = cloudCfg.token || '';
    if ($('settingAutoSync')) $('settingAutoSync').checked = cloudCfg.autoSync !== false;
    if (cloudCfg.token) {
      setSyncUI('ok');
    } else {
      setSyncUI('off');
    }
  }

  function renderAll() {
    renderHeaderStatus();
    renderMacroStrip();
    renderChat();
    renderInventory();
    renderRecipes();
    renderLogs();
    renderSettings();
  }

  function switchTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tabName}`));
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    if (tabName === 'recipes') renderRecipes();
    if (tabName === 'inventory') renderInventory();
    if (tabName === 'logs') renderLogs();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== 7. 对话提交主流程 & AI 创意食谱 ====================
  async function generateAIRecipe() {
    const outBox = $('aiRecipeOutput');
    const btn = $('aiRecipeBtn');
    const hasConfiguredAI =
      (state.settings.provider === 'deepseek' && state.settings.deepseekKey) ||
      (state.settings.provider === 'gemini' && state.settings.geminiKey);

    if (!hasConfiguredAI) {
      showToast('请先在「AI与备份」页填入 DeepSeek 或 Gemini 的 API Key！');
      switchTab('settings');
      return;
    }

    const mealMap = { breakfast: '早餐', lunch: '明日律师工作日干爽便当（今晚提前备菜、明天带去律所微波复热吃的午餐）', snack: '下午15:30防低血糖稳糖加餐', dinner: '晚餐（可顺手多备一份明日便当）' };
    const prompt = `请根据我冰箱当前剩余库存，为我定制【${mealMap[currentRecipeMeal] || '正餐'}】食谱。` +
      `干爽无汤模式：${state.settings.bentoDryMode ? '必须干爽无汤、适合微波复热' : '常规即可'}；` +
      `优先消耗临期鲜菜：${state.settings.priorityFresh ? '是' : '否'}；` +
      `是否配整颗生彩椒：${state.settings.includeWholePepper ? '是，请注明洗净擦干整颗不切开' : '可选'}。`;

    if (btn) {
      btn.disabled = true;
      btn.textContent = '✨ AI 正在翻你的冰箱配菜中...';
    }
    if (outBox) {
      outBox.style.display = 'block';
      outBox.innerHTML = `<div class="recipe-card"><div class="section-sub">正在呼叫 ${state.settings.provider === 'deepseek' ? 'DeepSeek' : 'Gemini'} 按你当前冰箱库存与今日热量缺口定制食谱，请稍等几秒...</div></div>`;
    }

    try {
      const reply = await callExternalAI(prompt, 'recipe');
      if (outBox) {
        outBox.innerHTML = `
          <article class="recipe-card" style="border-color:var(--brand)">
            <div class="recipe-header">
              <div>
                <span class="pill-tag green" style="margin-bottom:6px">✨ ${state.settings.provider === 'deepseek' ? 'DeepSeek' : 'Gemini'} 实时定制</span>
                <h3 class="recipe-title">AI 为你量身定制的${mealMap[currentRecipeMeal] || '食谱'}</h3>
              </div>
            </div>
            <div style="white-space:pre-wrap;font-size:13.5px;line-height:1.68;color:var(--ink-primary)">${escapeHtml(reply)}</div>
          </article>`;
      }
      showToast('AI 食谱定制完成！');
    } catch (err) {
      if (outBox) {
        outBox.innerHTML = `<div class="safety-strip danger"><div><strong>AI 食谱调用失败</strong>：${escapeHtml(err.message)}（你仍可直接使用下方本地引擎食谱）</div></div>`;
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '✨ 让 DeepSeek / Gemini 按现有冰箱定制创意食谱';
      }
    }
  }

  function pruneStoredImageThumbs() {
    // 最多保留最近 6 条图片消息的缩略图，避免 localStorage 与云同步体积过大
    let count = 0;
    for (let i = state.messages.length - 1; i >= 0; i--) {
      if (state.messages[i].imageThumb) {
        count++;
        if (count > 6) {
          delete state.messages[i].imageThumb;
        }
      }
    }
  }

  async function handleSendMessage(customText) {
    const input = $('chatInput');
    const rawText = (customText !== undefined ? customText : input.value).trim();
    const imgObj = customText === undefined ? pendingChatImage : null;
    if (!rawText && !imgObj) return;

    const displayText = rawText || '📷 [发送了一张图片/截图，请帮我识别并同步记录]';

    if (customText === undefined) {
      input.value = '';
      input.style.height = 'auto';
      if (imgObj) clearPendingChatImage();
    }

    const userMsg = {
      id: 'u_' + Date.now(),
      role: 'user',
      time: getTimeStr(),
      text: displayText,
    };
    if (imgObj) {
      userMsg.imageThumb = imgObj.thumbUrl;
    }
    state.messages.push(userMsg);
    pruneStoredImageThumbs();
    renderChat();
    saveState();

    const sendBtn = $('sendBtn');
    sendBtn.disabled = true;
    const origBtnText = sendBtn.textContent;

    const hasConfiguredAI =
      (state.settings.provider === 'deepseek' && state.settings.deepseekKey) ||
      (state.settings.provider === 'gemini' && state.settings.geminiKey);

    let finalReply;

    if (imgObj) {
      // 图片/截图消息：走识图视觉引擎（不影响纯文字继续使用 DeepSeek）
      const visionCfg = getEffectiveVisionConfig();
      if (!visionCfg) {
        finalReply = {
          text:
            '收到你的图片啦！不过你目前使用的是 DeepSeek 纯文字接口（DeepSeek 官方 API 暂不支持直接传图）。\n\n' +
            '只需 1 分钟在「设置」里配一个**国内直连免费**的智谱 `glm-4v-flash` 识图 Key（或通义千问 VL / Gemini），以后就能：\n' +
            '• 发文字继续用你现在的 DeepSeek\n' +
            '• 发手机买菜截图、食物照、营养表、体重秤截图自动识图并入库/记餐！',
          tags: ['需配置识图引擎'],
          gotoSettings: true,
        };
      } else {
        sendBtn.textContent = '识图中...';
        try {
          const visionRes = await callVisionAI(rawText, imgObj.dataUrl);
          const parsed = applyAIActionBlock(visionRes?.text || '', rawText);
          finalReply = {
            text: parsed.cleanText || '已识别图片并同步处理。',
            tags: [...parsed.tags, visionRes?.label || visionCfg.label],
            isDanger: parsed.isDanger,
          };
        } catch (err) {
          finalReply = {
            text: `图片识别失败：${err.message}\n\n请检查「设置 → 识图引擎」里的 API Key 或网络连通性后重试。`,
            tags: ['识图失败'],
            isDanger: true,
            gotoSettings: true,
          };
        }
      }
    } else if (hasConfiguredAI) {
      // 优先使用真正的 DeepSeek / Gemini 大模型，并通过 action 协议自动读写冰箱库存、记餐、晨重与血糖！
      sendBtn.textContent = '思考中...';
      try {
        const rawAI = await callExternalAI(rawText, 'chat');
        const parsed = applyAIActionBlock(rawAI || '', rawText);
        const providerTag = state.settings.provider === 'deepseek' ? 'DeepSeek AI' : 'Gemini AI';
        finalReply = {
          text: parsed.cleanText || '收到，已同步处理。',
          tags: [...parsed.tags, providerTag],
          isDanger: parsed.isDanger,
        };
      } catch (err) {
        // 接口出错时无缝回退到本地引擎，不耽误记录
        const localRes = processLocalCommand(rawText);
        finalReply = {
          text: `${localRes.text}\n\n（注：外部 AI 调用失败：${err.message}，已自动回退至本地智能引擎完成记录）`,
          tags: [...(localRes.tags || []), '已回退本地引擎'],
          isDanger: localRes.isDanger,
          recipeAction: localRes.recipeAction,
        };
      }
    } else {
      // 未配置 API Key 时使用零配置本地中文智能引擎
      finalReply = processLocalCommand(rawText);
    }

    state.messages.push({
      id: 'b_' + Date.now(),
      role: 'bot',
      time: getTimeStr(),
      text: finalReply.text,
      tags: finalReply.tags,
      isDanger: finalReply.isDanger,
      recipeAction: finalReply.recipeAction,
      gotoSettings: finalReply.gotoSettings,
    });

    saveState();
    renderAll();
    sendBtn.disabled = false;
    sendBtn.textContent = origBtnText;
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  }

  // ==================== 8. 初始化事件监听器 ====================
  function initEvents() {
    // 导航切换
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('engineBadge').addEventListener('click', () => switchTab('settings'));

    // 发送对话 & 图片上传 / 截图粘贴
    $('sendBtn').addEventListener('click', () => handleSendMessage());
    $('chatInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    });
    $('chatInput').addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleSelectChatImage(file);
            break;
          }
        }
      }
    });
    if ($('chatImageBtn') && $('chatImageInput')) {
      $('chatImageBtn').addEventListener('click', () => $('chatImageInput').click());
      $('chatImageInput').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) handleSelectChatImage(file);
      });
    }
    if ($('clearChatImgBtn')) {
      $('clearChatImgBtn').addEventListener('click', clearPendingChatImage);
    }

    // 快捷场景 Chip
    document.querySelectorAll('[data-quick-msg]').forEach((chip) => {
      chip.addEventListener('click', () => handleSendMessage(chip.dataset.quickMsg));
    });

    // 库存分类筛选
    document.querySelectorAll('[data-inv-filter]').forEach((pill) => {
      pill.addEventListener('click', () => {
        invFilter = pill.dataset.invFilter;
        document.querySelectorAll('[data-inv-filter]').forEach((p) => p.classList.toggle('active', p === pill));
        renderInventory();
      });
    });

    // 手动添加食材弹窗（自动测算保鲜天数）
    const updateModalShelfEstimate = (autoStorage = false) => {
      const name = ($('invNameInput')?.value || '').trim();
      const cat = $('invCatInput')?.value || 'veg';
      if (autoStorage && name && $('invStorageInput')) {
        const meta = findFoodMeta(name);
        if (meta && $('invCatInput')) $('invCatInput').value = meta.cat;
        $('invStorageInput').value = inferStorageMode(name, meta ? meta.cat : cat);
      }
      const storage = $('invStorageInput')?.value || 'fridge';
      const finalCat = $('invCatInput')?.value || cat;
      const days = estimateShelfLifeDays(name, finalCat, storage);
      if ($('invShelfDaysInput')) $('invShelfDaysInput').value = days;
      if ($('invShelfHint')) {
        const storageTxt = storage === 'frozen' ? '冷冻' : storage === 'room' ? '常温' : '冷藏';
        $('invShelfHint').textContent = name
          ? `自动测算：「${name}」${storageTxt}预计可保鲜 ${days} 天，临期前自动提醒食用，超期提醒检查状态`
          : `当前默认（${storageTxt}）预计保鲜 ${days} 天，输入食材名后会自动精准测算`;
      }
    };

    $('openAddInvBtn').addEventListener('click', () => {
      if ($('invDateInput')) $('invDateInput').value = getTodayStr();
      updateModalShelfEstimate(false);
      $('addInvModal').classList.add('open');
    });
    if ($('invNameInput')) $('invNameInput').addEventListener('input', () => updateModalShelfEstimate(true));
    if ($('invCatInput')) $('invCatInput').addEventListener('change', () => updateModalShelfEstimate(false));
    if ($('invStorageInput')) $('invStorageInput').addEventListener('change', () => updateModalShelfEstimate(false));

    $('closeAddInvBtn').addEventListener('click', () => $('addInvModal').classList.remove('open'));
    $('addInvModal').addEventListener('click', (e) => {
      if (e.target === $('addInvModal')) $('addInvModal').classList.remove('open');
    });
    $('addInvForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('invNameInput').value.trim();
      const qty = parseFloat($('invQtyInput').value);
      const unit = $('invUnitInput').value;
      const cat = $('invCatInput').value;
      const storage = $('invStorageInput') ? $('invStorageInput').value : 'fridge';
      const addedDate = ($('invDateInput') && $('invDateInput').value) || getTodayStr();
      const shelfLifeDays = ($('invShelfDaysInput') && parseInt($('invShelfDaysInput').value, 10)) || estimateShelfLifeDays(name, cat, storage);
      const note = $('invNoteInput').value.trim();
      if (!name || isNaN(qty) || qty <= 0) return showToast('请填写正确的食材名称和数量');
      const res = adjustInventory(name, qty, unit, cat, note, { storage, addedDate, shelfLifeDays, forceStorage: true });
      saveState();
      renderAll();
      $('addInvForm').reset();
      $('addInvModal').classList.remove('open');
      const storageTxt = storage === 'frozen' ? '冷冻' : storage === 'room' ? '常温' : '冷藏';
      showToast(`已入库：${res ? res.name : name} +${qty}${unit}（${storageTxt}预计保鲜 ${shelfLifeDays} 天）`);
    });

    // 食谱餐次与选项切换
    document.querySelectorAll('[data-recipe-meal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentRecipeMeal = btn.dataset.recipeMeal;
        document.querySelectorAll('[data-recipe-meal]').forEach((b) => b.classList.toggle('active', b === btn));
        renderRecipes();
      });
    });

    ['optDryMode', 'optPriorityFresh', 'optWholePepper'].forEach((id) => {
      $(id).addEventListener('change', () => {
        state.settings.bentoDryMode = $('optDryMode').checked;
        state.settings.priorityFresh = $('optPriorityFresh').checked;
        state.settings.includeWholePepper = $('optWholePepper').checked;
        saveState();
        renderRecipes();
      });
    });

    if ($('aiRecipeBtn')) {
      $('aiRecipeBtn').addEventListener('click', generateAIRecipe);
    }

    // 记体重表单
    $('weightForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const kg = parseFloat($('weightValInput').value);
      const standard = $('weightStdInput').value === 'yes';
      const note = $('weightNoteInput').value.trim();
      if (isNaN(kg) || kg < 35 || kg > 200) return showToast('请输入有效体重数值');
      state.weights.push({
        id: 'w_' + Date.now(),
        date: getTodayStr(),
        kg,
        standard,
        note: note || (standard ? '标准晨重（空腹排便后）' : '非标准称重'),
      });
      saveState();
      $('weightForm').reset();
      renderLogs();
      showToast(`已记录体重 ${kg.toFixed(1)} kg`);
    });

    // 记血糖表单
    $('glucoseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = parseFloat($('glucoseValInput').value);
      const type = $('glucoseTypeInput').value;
      const symptom = $('glucoseSymptomInput').value.trim() || '无明显不适';
      if (isNaN(val) || val < 1.5 || val > 30) return showToast('请输入有效血糖数值');
      state.glucoses.unshift({
        id: 'g_' + Date.now(),
        time: `${getTodayStr()} ${getTimeStr()}`,
        type,
        value: val,
        symptom,
      });
      saveState();
      $('glucoseForm').reset();
      renderAll();
      if (val < 3.9) {
        showToast('⚠️ 血糖偏低(<3.9)！请立刻补15g快糖并15分钟后复测！');
      } else {
        showToast(`已记录血糖 ${val} mmol/L`);
      }
    });

    // 保存与测试 API 设置
    $('saveSettingsBtn').addEventListener('click', () => {
      state.settings.provider = $('settingProvider').value;
      state.settings.deepseekKey = $('settingDeepseekKey').value.trim();
      state.settings.geminiKey = $('settingGeminiKey').value.trim();
      saveState();
      renderHeaderStatus();
      showToast('配置已保存在本机浏览器！');
    });

    if ($('testApiBtn')) {
      $('testApiBtn').addEventListener('click', testAIConnection);
    }

    // 识图引擎设置
    if ($('settingVisionProvider')) {
      $('settingVisionProvider').addEventListener('change', syncVisionFieldsVisibility);
    }
    if ($('saveVisionBtn')) {
      $('saveVisionBtn').addEventListener('click', () => {
        state.settings.visionProvider = $('settingVisionProvider').value;
        state.settings.visionKey = $('settingVisionKey').value.trim();
        state.settings.visionBaseUrl = $('settingVisionBaseUrl').value.trim();
        state.settings.visionModel = $('settingVisionModel').value.trim();
        saveState();
        renderSettings();
        showToast('识图引擎配置已保存！');
      });
    }
    if ($('testVisionBtn')) {
      $('testVisionBtn').addEventListener('click', testVisionConnection);
    }

    // 手机 + 电脑自动云同步绑定
    if ($('syncBadge')) {
      $('syncBadge').addEventListener('click', () => {
        if (cloudCfg.token) {
          syncWithCloud('smart', false);
        } else {
          switchTab('settings');
          showToast('填好 GitHub 同步令牌即可开启手机+电脑自动同步');
        }
      });
    }

    if ($('saveCloudSyncBtn')) {
      $('saveCloudSyncBtn').addEventListener('click', () => {
        const token = $('settingCloudToken').value.trim();
        cloudCfg.token = token;
        cloudCfg.autoSync = $('settingAutoSync').checked;
        if (!token) {
          cloudCfg.gistId = '';
          cloudCfg.lastSyncAt = '';
          saveCloudCfg();
          setSyncUI('off', '已关闭云同步，数据仅保存在当前设备。');
          showToast('已关闭云同步');
          return;
        }
        saveCloudCfg();
        syncWithCloud('smart', false);
      });
    }

    if ($('syncNowBtn')) {
      $('syncNowBtn').addEventListener('click', () => {
        const token = $('settingCloudToken').value.trim();
        if (token) {
          cloudCfg.token = token;
          saveCloudCfg();
        }
        if (!cloudCfg.token) {
          showToast('请先填入 GitHub 同步令牌');
          return;
        }
        syncWithCloud('smart', false);
      });
    }

    if ($('settingAutoSync')) {
      $('settingAutoSync').addEventListener('change', () => {
        cloudCfg.autoSync = $('settingAutoSync').checked;
        saveCloudCfg();
      });
    }

    // 导出 / 导入 / 重置数据
    $('exportDataBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `稳糖食谱管家备份_${getTodayStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已导出备份文件');
    });

    $('importDataInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed.inventory) throw new Error('格式不匹配');
          state = Object.assign(createInitialState(), parsed);
          saveState();
          renderAll();
          showToast('备份已成功恢复！');
        } catch {
          showToast('导入失败：请选择本应用导出的 JSON 备份文件');
        }
      };
      reader.readAsText(file);
    });

    $('resetDataBtn').addEventListener('click', () => {
      if (!confirm('确定要恢复到初始档案与库存状态吗？（未导出的新记录将被清空）')) return;
      state = createInitialState();
      saveState();
      renderAll();
      showToast('已重置为初始状态');
    });
  }

  // 注册 PWA Service Worker
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initEvents();
    renderAll();
    // 启动时自动从私有云拉取另一台设备的最新记录
    if (cloudCfg.token && cloudCfg.autoSync) {
      syncWithCloud('smart', true);
    }
    // 切换回手机/电脑窗口时自动检查最新同步
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && cloudCfg.token && cloudCfg.autoSync) {
        syncWithCloud('smart', true);
      }
    });
  });
})();
