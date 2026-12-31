// 仅处理中文字段，保留日语原文、注音、音频路径和题目的日语答案。
const POS = {
  名: "名词", 代: "代词", 副: "副词", 感: "感叹词", 接: "接续词", 造: "构词成分",
  接頭: "前缀", 接尾: "后缀", 連体: "连体词", 連語: "词组", 成句: "固定表达",
  助: "助词", 接助: "接续助词", 終助: "终助词", 副助: "副助词", 格助: "格助词",
  イ形: "一类形容词", ナ形: "二类形容词", 形動トタル: "特殊形容动词", 補形: "辅助形容词",
  補動: "辅助动词", 動: "动词", 自動: "自动词", 他動: "他动词", 自他動: "自他动词",
};

export function posLabel(raw) {
  return raw.split("・").map(part => {
    const verb = part.match(/^(自他動|自動|他動|動)([123])$/);
    return verb ? "一二三"[verb[2] - 1] + "类" + POS[verb[1]] : POS[part] ?? part;
  }).join("、");
}

// 按当前例句和听力选项用字整理，每两个字为一对（繁、简）。
const simplified = new Map([
  "並并亂乱亞亚佔占併并來来係系個个們们倫伦傘伞備备傳传傷伤僅仅價价億亿儘尽償偿儲储兒儿內内兩两冊册凍冻別别",
  "刪删則则剛刚剝剥劃划動动務务勝胜勢势匯汇匱匮厭厌員员唸念問问喬乔單单嗎吗嘗尝嚨咙嚴严國国圍围園园團团堅坚",
  "報报場场塊块塗涂壓压壞坏壯壮壽寿夠够夢梦奪夺奮奋妳你婦妇媽妈嬰婴孫孙學学寢寝實实寫写將将專专對对導导層层",
  "屬属島岛師师帶带幣币幫帮幹干幾几庫库廚厨廠厂廢废廣广廳厅張张強强彈弹從从愛爱態态應应懲惩懷怀懼惧戰战戲戏",
  "戶户掃扫換换摯挚撥拨擇择擔担據据攔拦敗败數数時时書书會会東东條条棄弃業业樂乐樓楼標标樣样橋桥機机欄栏權权",
  "歐欧歡欢歲岁歷历氣气決决沒没淚泪減减湯汤準准溫温滅灭滿满漢汉漸渐濟济濫滥為为烏乌無无煙烟煩烦熱热燈灯燒烧",
  "營营爛烂爭争爾尔牆墙狀状獨独獲获現现瑪玛產产畫画當当療疗癢痒發发盡尽盧卢確确碼码礙碍禮礼種种稱称積积窩窝",
  "窮穷競竞筆笔節节簡简紀纪約约紅红純纯紙纸級级細细紹绍終终結结絕绝絡络給给絲丝經经綠绿網网緊紧線线練练總总",
  "罰罚義义習习聖圣聞闻聯联聲声職职聽听腫肿腳脚臉脸臟脏臨临與与興兴舉举茲兹萬万葉叶蓋盖藍蓝藝艺藥药蘇苏蘭兰",
  "處处號号蝕蚀術术衛卫衝冲裏里補补裝装裡里襪袜見见規规視视親亲覺觉觀观訂订計计訓训記记設设許许訴诉評评詞词",
  "詢询試试話话該该誌志認认誕诞語语誤误說说誰谁課课誼谊調调請请論论諜谍諮咨諾诺謎谜謝谢證证識识議议護护讀读",
  "變变讓让貓猫貧贫責责買买費费貼贴賞赏賣卖質质賴赖購购賽赛贏赢趕赶趨趋踫碰車车軟软載载輕轻輛辆辦办辭辞這这",
  "連连週周進进遊游運运過过達达遙遥遠远適适遲迟選选遺遗邁迈還还邊边郵邮醞酝醫医釀酿釋释釣钓銀银銅铜鋼钢錢钱",
  "錯错鎖锁鏟铲鏡镜鐘钟鐵铁鑼锣長长門门閉闭開开間间關关陽阳隊队際际隨随險险隱隐隻只雖虽雙双雜杂離离難难雲云",
  "電电霧雾韓韩響响頂顶順顺須须預预領领頭头題题顏颜願愿類类顧顾飛飞飯饭養养館馆馬马駕驾騙骗驗验體体鬥斗鬱郁",
  "魚鱼鳥鸟鴿鸽麗丽麼么黃黄點点龍龙後后於于奬奖絶绝臺台麵面髮发麽么",
].flatMap(line => line.match(/../g).map(pair => /** @type {const} */ ([pair[0], pair[1]]))));

function gloss(text) {
  // 词义中也会引用日语词形，只翻译方括号内的词性。
  return text.replace(/［([^］]+)］/g, (_, pos) => "［" + posLabel(pos) + "］").replaceAll("明瞭", "明了");
}

function translation(text) {
  return gloss(text).replaceAll("甚麼", "什么")
    .replace(/([坐醒穿跟听聽隨随試试睡下關关慕趁放泛])著/g, "$1着").replaceAll("著急", "着急")
    .replace(/[\u3400-\u9fff]/g, ch => simplified.get(ch) ?? ch);
}

function localizeQuestion(d) {
  if (d.zh) d.zh = translation(d.zh);
  if (d.type === "listen" || d.type === "quiz") {
    // 两边同时转换，选择题仍按文本比较答案。
    d.options = d.options.map(translation);
    d.answer = translation(d.answer);
  }
  if (d.type === "match") {
    for (const pair of d.pairs) pair[1] = gloss(pair[1]);
  }
}

// 只替换语法标题中的用法说明，保留日语原形及深链使用的语法 ID。
const grammarLabels = {
  subject: "主语", time: "时间", destination: "目的地", "place of existence": "存在地点",
  "indirect object": "间接宾语", frequency: "频率", "place of action": "动作发生地点",
  means: "手段", and: "并列", with: "共同动作的对象", or: "选择", possessive: "所属",
  from: "起点", until: "终点", question: "疑问", while: "一边……一边……", reason: "原因",
  but: "转折", decide: "决定", approximately: "大约", "na-adjective": "形容动词",
  named: "名为", appearance: "看起来", hearsay: "传闻", "hearsay/conjecture": "传闻或推测",
  potential: "可能", passive: "被动", prohibition: "禁止", conditional: "条件",
  although: "虽然……却……", purpose: "目的", "embedded question": "间接疑问",
  emphasis: "强调", nominalizer: "名词化", suggestion: "提议", make: "使……变得……",
  instruction: "指示", "typical of": "具有典型特征", like: "像……一样", extent: "程度", even: "甚至",
};

function grammarTitle(pattern) {
  return pattern.replace(/（([^）]+)）/g, (original, label) =>
    Object.hasOwn(grammarLabels, label) ? `（${grammarLabels[label]}）` : original);
}

const tags = {
  particle: "助词", topic: "话题", time: "时间", quantity: "数量", means: "手段", addition: "补充",
  example: "举例", range: "范围", question: "疑问", emphasis: "强调", comparison: "比较", copula: "判断",
  politeness: "礼貌表达", casual: "口语", negation: "否定", tense: "时态", conjugation: "活用",
  invitation: "邀请", suggestion: "提议", desire: "愿望", request: "请求", prohibition: "禁止",
  permission: "许可", obligation: "义务", necessity: "必要性", state: "状态", sequence: "先后顺序",
  experience: "经历", simultaneity: "同时进行", purpose: "目的", emotion: "情感", ability: "能力",
  reason: "原因", contrast: "对比", conjecture: "推测", change: "变化", decision: "决定",
  completion: "完成", degree: "程度", limitation: "限定", demonstrative: "指示词", quotation: "引用",
  "giving-receiving": "授受", honorific: "尊敬语", humble: "自谦语", regret: "遗憾", attempt: "尝试",
  result: "结果", appearance: "样态", hearsay: "传闻", manner: "方式", nominalization: "名词化",
  intention: "意图", possibility: "可能性", voice: "语态", command: "命令", condition: "条件",
  concession: "让步", criticism: "批评", tendency: "倾向", surprise: "惊讶", formal: "正式表达",
  advice: "建议", recollection: "回忆", written: "书面语", relation: "关系", standpoint: "立场",
  wish: "祈愿", exclusion: "排除", exclamation: "感叹",
};

const forms = {
  Noun: "名词", Sentence: "句子", "na-Adj": "形容动词词干", "i-Adj": "い形容词",
  "i-Adj-ku": "い形容词的く形", "i-Adj stem": "い形容词词干", "Question word": "疑问词",
  "Verb-stem": "动词ます形去掉「ます」", "Verb-nai stem": "动词ない形去掉「ない」",
  "Verb-ta": "动词た形", "Verb-te": "动词て形", "Verb-nai": "动词ない形",
  "Verb-dict": "动词原形", "Verb-plain": "动词简体形", "Verb-volitional": "动词意志形",
  "Verb-ba": "动词ば形", receiver: "接受者", giver: "给予者", "Group 1": "五段动词",
  "Group 2": "一段动词", "final u": "词尾う段", e: "え段", o: "お段", "short form": "缩略形",
  plain: "简体形", quantity: "数量", number: "数词", counter: "量词", "potential form": "可能形",
  "ichidan verbs": "一段动词", particle: "助词", "potential of the same verb": "同一动词的可能形",
  "same verb": "同一动词",
};

function grammarNote(text) {
  return text.replace("读作 wa，不读 ha", "读作「わ」，不读「は」")
    .replace("读作 e，不读 he", "读作「え」，不读「へ」")
    .replace("承担 than 的作用", "相当于中文的「比」").replace(" impersonal，", "语气客观，")
    .replace(" vs ", "与").replace("比較", "比较").replace(/N([1-5])/g, "能力考$1级")
    .replaceAll("A", "甲").replaceAll("B", "乙").replaceAll("X", "某事物");
}

function localizeGrammar(g) {
  g.pattern = grammarTitle(g.pattern);
  g.tags = (g.tags ?? []).map(tag => tags[tag] ?? tag);
  g.formation = g.formation?.replace(/[a-zA-Z-]+(?: [a-zA-Z-]+| [12])*/g, key => forms[key] ?? key)
    .replaceAll("(", "（").replaceAll(")", "）").replaceAll(":", "：").replaceAll(";", "，");
  if (g.zh) {
    g.zh.note = grammarNote(g.zh.note);
    g.zh.counter = (g.zh.counter ?? []).map(grammarNote);
  }
}

// 在 JSON 首次加载后、写入共享缓存前处理，不改动磁盘上的原始课程。
export function localizeData(url, data) {
  if (url.endsWith("/grammar.json")) {
    data.forEach(localizeGrammar);
  } else if (url.endsWith("/index.json") || url.endsWith("/catalog.json")) {
    for (const u of data) {
      if (u.g) u.g = u.g.map(grammarTitle);
      if (u.reviewPattern) u.reviewPattern = grammarTitle(u.reviewPattern);
    }
  } else if (url.endsWith("/words-lite.json")) {
    for (const w of data) if (w.z) w.z = gloss(w.z);
  } else if (url.endsWith("/listening.json")) {
    data.forEach(localizeQuestion);
  } else if (url.endsWith("/challenges.json")) {
    for (const c of data) {
      c.drills.forEach(localizeQuestion);
      c.alternate?.drills.forEach(localizeQuestion);
    }
  } else if (/\/units\/u\d+\.json$/.test(url)) {
    if (data.focus) data.focus.pattern = grammarTitle(data.focus.pattern);
    for (const g of data.grammar ?? []) localizeGrammar(g);
    for (const w of data.words ?? []) {
      if (w.zh) w.zh = gloss(w.zh);
      for (const s of w.ex ?? []) if (s.zh) s.zh = gloss(s.zh);
    }
    for (const s of data.sentences ?? []) if (s.zh) s.zh = translation(s.zh);
    data.drills.forEach(localizeQuestion);
  }
  return data;
}
