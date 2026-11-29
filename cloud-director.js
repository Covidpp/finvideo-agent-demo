(function () {
  'use strict';

  const API = 'https://newa-dgmehkviyy.cn-beijing.fcapp.run';
  const LABELS = {
    'qwen3.8-flash': 'Flash · 快速',
    'qwen3.8-max': 'Max · 高质量',
    'qwen3.7-plus': 'Plus · 备用',
    'qwen4-max': 'Qwen4 Max · 免费高质量',
    'kimi-k3.1-pro': 'Kimi K3.1 Pro · 免费深度',
    'deepseek-v4.1-flash': 'DeepSeek V4.1 · 免费',
    'qwen3.8-max-0902': 'Qwen3.8 Max 0902 · 付费',
    'deepseek-v4.1-flash-1017': 'DeepSeek V4.1 1017 · 付费',
    'qwen3.8-omni-flash': 'Qwen3.8 Omni · 付费',
  };
  const DEFAULT_MAX_TOKENS = { 'kimi-k3.1-pro': 8000 };
  let availableModels = ['qwen3.8-flash'];
  let selectedModel = 'qwen3.8-flash';
  try { selectedModel = localStorage.getItem('studio-bailian-model') || selectedModel; } catch (error) {}
  const ROUTES = [
    ['A', '主角任务：小林遇到一个必须回答的问题，查证后结尾能回答。'],
    ['C', '数字从哪来：重点教观众读懂新闻里的指标或事实，不只播报。'],
    ['D', '生活倒推：从普通人熟悉的问题倒推回新闻，关系段必须诚实。'],
  ];

  const CONTRACT = `你只输出一个合法 JSON 对象，不要 Markdown、解释或代码围栏。JSON 必须包含：
route,title,logline,sample:false,source_note,protagonist:{name,goal,obstacle},core_claim,
metaphor:{main,words,stands_for,sentence_ids,diagram_shots,mapping:[{from,to}],limit},
sentences:[{id,role,text,terms,translates,numbers,meaning_for}],shots:[{id,sentence,footage,offset_sec,band,diagram,diagram_data,diagram_spec,kicker,title,explains,screen_text}]。
硬性要求：正好10句，id为s1、s2……；role固定为s1–s2:hook、s3–s4:what、s5–s7:why、s8–s9:relate、s10:takeaway，不得调整顺序；每句去掉标点不超过18字；shots与句子数量相同并一一对应，shot.id为整数、shot.sentence为对应句子id字符串；主角由编剧根据选题设定，不必固定叫小林；同一片中姓名与人设必须一致，主角名在口播至少出现2次且有开头问题和结尾回应；只用一个生活比喻，metaphor.main用2–4字短词，它的完整词必须逐字出现在至少3句口播text中，不能只出现同族词；至少2个shots用concept或compare图解画出；mapping至少2组且limit写明比喻失效边界。比喻不得改变新闻对象是企业、政府或个人的身份，不得把B端企业服务讲成面向家庭的理财服务。
字段类型必须严格遵守：terms是字符串数组；translates是字符串，不是数组或解释句。terms最多登记3个真正影响理解的财经或政策专业术语，普通词组（如大湾区龙头）不要登记。某句首次出现术语时把术语原文放进terms；优先在本句或下一句的人话解释句里，把translates设为该术语原文，最迟不得超过后两句，例如terms:['企业财资中心']，下一句translates:'企业财资中心'。没有解释术语时translates为空字符串；每个terms登记项都必须有对应translates，输出前逐项核对。
数字只能来自原文、推算或常识，source只能写原文/推算/常识，严禁示意数字。口播禁止出现日期、年份、条款编号和“明年上半年”这类时间表达，直接删掉，不得登记成数字；numbers.value只能是阿拉伯数字字符串，不能是中文时间词。每个数字登记为{value:'1.9',unit:'%',source:'原文'}；非推算数字出现后两句内，必须有一句口播解释它对具体人的意义，且该句meaning_for数组包含完全相同的value字符串，例如meaning_for:['1.9']。meaning_for不是解释散文。推算必须给derivation，所在句带假如/约/不到等限定。没有历史区间不判高低，没有连跌不说又跌，不把恢复慢写成变少，不把相对指数写成价格。原文未提供的税种、比例、政策或跨境资金机制不得补写；why段只图解原文明确支持的因果链，信息不足就在limit中说明边界。
画面：只做2–4镜图解，其余镜头用真实素材，why段至少1镜用concept或compare画出因果机制。footage只能是office、port、diagram；真实素材offset_sec都为0且diagram为'none'、diagram_spec为空字符串；图解镜footage必须为'diagram'，diagram只能是concept或compare，band统一{tag:'office',offset_sec:0}。explains只能描述当前主角、办公室、港口和通用图解中实际能出现的内容，不得要求真实新闻人物的肖像、特写或全景，不得虚构素材。concept的diagram_data使用left,center,right,bottom及可选leftSub,centerSub,rightSub；compare使用left,right,relation,bottom。diagram_spec必须是逐秒动作描述的字符串，不能是对象或数组，并写出主比喻词。explains必须写画面如何讲这句话，不能只写装饰/氛围/背景；screen_text是字符串数组且不原样重复口播，kicker不超过14字，title不超过10字。
语言：像对大一学生说话，禁新闻腔、不是X而是Y、你以为X其实Y、不仅X更Y、真正的、让我们。`;

  function articleText(article) {
    return `新闻标题：${article.title}\n发布时间：${article.publishTime}\n来源：${article.source}\n原文：\n${article.text}`;
  }

  async function health() {
    const response = await fetch(API + '/api/health', { cache: 'no-store' });
    if (!response.ok) throw new Error('云端健康检查失败 HTTP ' + response.status);
    const data = await response.json();
    if (!data.configured) throw new Error('云端模型尚未配置');
    if (data.model_switch === true && Array.isArray(data.models) && data.models.length) availableModels = data.models;
    else availableModels = [data.model || 'qwen3.8-flash'];
    if (!availableModels.includes(selectedModel)) selectedModel = data.model || availableModels[0];
    return data;
  }

  async function callAI(messages, maxTokens) {
    const response = await fetch(API + '/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: selectedModel, messages, max_tokens: maxTokens || DEFAULT_MAX_TOKENS[selectedModel] || 4000, enable_thinking: false, temperature: 0.2 }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error('云 AI 调用失败 HTTP ' + response.status + '：' + detail.slice(0, 500));
    }
    if (!response.body) throw new Error('浏览器没有收到云端流式响应');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '', content = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const chunk = JSON.parse(data);
          const delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
          if (delta && delta.content) content += delta.content;
          if (chunk.error) throw new Error(chunk.error.message || '云端流式调用出错');
        } catch (error) {
          if (error instanceof SyntaxError) continue;
          throw error;
        }
      }
    }
    if (!content.trim()) throw new Error('云端没有返回正文');
    return content;
  }

  function parseJSON(raw) {
    let text = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
    const start = text.indexOf('{'), end = text.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('模型没有返回 JSON 对象');
    return JSON.parse(text.slice(start, end + 1));
  }

  async function speak(text, voice) {
    const response = await fetch(API + '/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: voice || 'Ethan' }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error('配音接口 HTTP ' + response.status + '：' + detail.slice(0, 350));
    }
    const audio = await response.blob();
    if (audio.size < 100) throw new Error('配音接口返回了空音频');
    return audio;
  }

  async function check(doc) {
    const response = await fetch(API + '/api/check-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ doc, strict: true }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || '编剧校验失败');
    return data.result;
  }

  function issues(report) {
    return report.rules.filter(rule => !rule.pass).map(rule => ({ rule: rule.name, errors: rule.errors }));
  }

  async function writeRoute(route, article, stage) {
    const prompt = `${CONTRACT}\n\n请按路线 ${route[0]} 独立创作，不参考其他路线。路线写法：${route[1]}\nroute字段写${route[0]}，source_note写明新闻来源。\n\n${articleText(article)}`;
    let raw = await callAI([
      { role: 'system', content: '你是严谨的财经科普短视频编剧，只依据提供的新闻事实创作。' },
      { role: 'user', content: prompt },
    ]);
    let doc, report, lastError = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        doc = parseJSON(raw);
        report = await check(doc);
        if (report.ok) return { doc, report };
        lastError = JSON.stringify(issues(report), null, 2);
      } catch (error) {
        lastError = error.message;
      }
      if (attempt === 2) break;
      stage('路线 ' + route[0] + ' · 按校验结果返修 ' + (attempt + 1) + '/2');
      raw = await callAI([
        { role: 'system', content: '你是编剧稿修复器，只输出修复后的完整 JSON。' },
        { role: 'user', content: `${CONTRACT}\n\n请修复以下稿件，保留原路线和新闻事实。\n问题：${lastError}\n原稿或原输出：\n${raw}\n\n${articleText(article)}` },
      ]);
    }
    throw new Error('路线 ' + route[0] + ' 两次返修后仍未通过：' + lastError.slice(0, 700));
  }

  async function generate(article, stage) {
    stage('并行创作 3 条叙事路线');
    const settled = await Promise.allSettled(ROUTES.map(route => writeRoute(route, article, stage)));
    const candidates = settled.filter(item => item.status === 'fulfilled').map(item => item.value);
    if (candidates.length < 2) {
      const reason = settled.filter(item => item.status === 'rejected').map(item => item.reason.message).join('；');
      throw new Error('合格路线不足两条，不能进入独立评审。' + reason.slice(0, 700));
    }
    stage(candidates.length + ' 条路线已通过 13 条硬规则，开始独立评审');
    const review = parseJSON(await callAI([
      { role: 'system', content: '你是独立内容评审，不知道主编偏好，只输出 JSON。' },
      { role: 'user', content: `按通俗性、讲解完整度、吸引力、准确诚实、语感、主角故事、画面讲解七项各1–5分评审。输出{scores:[{route,total,strengths,weaknesses}],common_issues:[]}，指出哪条定义最准、关系段最诚实、钩子最好。稿件：${JSON.stringify(candidates.map(c => c.doc))}` },
    ], 1800));
    stage('主编合成：取各路线优点，只留一个主比喻');
    let raw = await callAI([
      { role: 'system', content: '你是主编，只输出合成后的完整编剧 JSON。' },
      { role: 'user', content: `${CONTRACT}\n\n请合成定稿：钩子与人物闭环取最好的一条，是什么取定义最准的一条，关系段取最诚实的一条，只留一个比喻。route写E。独立评审：${JSON.stringify(review)}\n候选稿：${JSON.stringify(candidates.map(c => c.doc))}\n\n${articleText(article)}` },
    ]);
    let doc, report;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        doc = parseJSON(raw);
        report = await check(doc);
        if (report.ok) break;
      } catch (error) {
        report = null;
      }
      if (attempt === 2) throw new Error('主编合成稿两次返修后仍未通过硬规则');
      stage('合成稿按校验结果返修 ' + (attempt + 1) + '/2');
      const problem = report ? JSON.stringify(issues(report)) : '输出不是合法 JSON';
      raw = await callAI([
        { role: 'system', content: '你是主编稿修复器，只输出修复后的完整 JSON。' },
        { role: 'user', content: `${CONTRACT}\n\n修复合成稿，保留最好的句子和同一个主比喻。问题：${problem}\n原输出：${raw}\n\n${articleText(article)}` },
      ]);
    }
    let finalReview;
    for (let finalAttempt = 0; finalAttempt < 2; finalAttempt++) {
      stage(finalAttempt === 0 ? '定稿通过硬规则，进行最后独立复核' : '定向修订通过硬规则，再次独立复核');
      finalReview = parseJSON(await callAI([
        { role: 'system', content: '你是最后一位独立评审，只输出 JSON。' },
        { role: 'user', content: `复核这条稿是否能给项目组织方展示。输出{pass:true或false,total_score:0到35,issues:[],warnings:[],summary:'一句话'}。只有以下致命问题才pass=false：事实或数字虚构、要求不存在的真实人物素材、五段缺失、主体身份被实际讲错、核心结论会误导观众、why段一个因果机制图解都没有。why段至少一个图解并解释原文支持的因果即达标，不要求每镜都是图解。希望增加图解、视觉意象不完全统一、logline可更清楚、比喻映射可更精细等只放warnings，不能因此否决。不得要求原文未提供的税种、比例、跨境资金池或其他细节，信息不足应保留边界而非编造。核心事实准确、通俗且不误导时pass=true，即使仍有可选优化。稿件：${JSON.stringify(doc)}\n\n${articleText(article)}` },
      ], 1200));
      if (finalReview.pass === true) return { doc, report, review, finalReview };
      const reviewIssues = Array.isArray(finalReview.issues) ? finalReview.issues : [finalReview.summary || '评审结果不明确'];
      if (finalAttempt === 1) {
        throw new Error('最后独立复核未通过：' + reviewIssues.join('；').slice(0, 600));
      }
      stage('按独立复核意见定向修订画面与比喻');
      raw = await callAI([
        { role: 'system', content: '你是主编，按独立评审意见做一次定向修订，只输出完整编剧 JSON。' },
        { role: 'user', content: `${CONTRACT}\n\n保持原稿合格的事实与五段结构，只修复评审指出的问题，不得引入新事实。评审问题：${JSON.stringify(reviewIssues)}\n原稿：${JSON.stringify(doc)}\n\n${articleText(article)}` },
      ]);
      let valid = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          doc = parseJSON(raw);
          report = await check(doc);
          if (report.ok) { valid = true; break; }
        } catch (error) {
          report = null;
        }
        if (attempt === 2) break;
        stage('复核修订稿按硬规则返修 ' + (attempt + 1) + '/2');
        const problem = report ? JSON.stringify(issues(report)) : '输出不是合法 JSON';
        raw = await callAI([
          { role: 'system', content: '你是主编稿修复器，只输出修复后的完整 JSON。' },
          { role: 'user', content: `${CONTRACT}\n\n修复复核修订稿，保持已解决的评审问题。硬规则问题：${problem}\n原输出：${raw}\n\n${articleText(article)}` },
        ]);
      }
      if (!valid) throw new Error('复核修订稿两次返修后仍未通过硬规则');
    }
    throw new Error('最后独立复核没有给出明确结果');
  }

  function setModel(id) {
    if (!availableModels.includes(id)) throw new Error('这个模型尚未加入 FC 允许列表');
    selectedModel = id;
    try { localStorage.setItem('studio-bailian-model', id); } catch (error) {}
  }

  window.CloudDirector = {
    health, generate, check, speak, setModel,
    models: () => availableModels.slice(),
    getModel: () => selectedModel,
    label: id => LABELS[id] || id,
  };
})();
