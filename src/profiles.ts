export const activities = ['预备心', '读经', '默想', '祷告', '赞美', '感恩', '认罪', '自省', '祈求', '代祷', '安静默观'] as const;
export const focuses = ['预备内心', '经文默想', '经文祷告', '赞美感恩', '祈求代祷', '悔改', '生命省察', '亲近神', '每日灵修'] as const;

export type Step = {
  id: string;
  title: string;
  en?: string;
  prompt: string;
  optional?: string;
  choices?: { title: string; prompt: string }[];
};

export type FullExampleNote = { stepId: string; text: string };
export type FullExample = {
  id: string;
  title: string;
  scriptureRef: string;
  sourceTag: '作者示范' | '原文案例＋编辑填空' | '编辑应用示例';
  sourceNote: string;
  originalText?: string;
  notes: FullExampleNote[];
};

type Source = [chapter: number, anchor: string, label: string];
export type Preset = { id: string; title: string; steps: Step[] };
export type Profile = {
  id: string;
  version: number;
  title: string;
  description: string;
  background: string;
  activities: (typeof activities)[number][];
  focus: (typeof focuses)[number][];
  layout: 'ordered' | 'open' | 'free';
  outline?: 'cycle' | 'ordered';
  showAllPrompts?: boolean;
  guideLabel?: string;
  scripture: 'required' | 'optional';
  defaultScripture?: string;
  allowManualScripture?: boolean;
  psalmsOnly?: boolean;
  sources: Source[];
  usage?: string;
  examples?: string[];
  fullExamples?: FullExample[];
  steps: Step[];
  presets?: Preset[];
};

const dailyPreparation: Step = {
  id: 'preparation', title: '预备亲近神', prompt: '想起借着圣子、在圣灵帮助下亲近天父的恩典，并求神帮助。'
};
const dailyWordPrayer: Step = {
  id: 'word-prayer', title: '经文祷告', prompt: '把所默想的经文真理化为向神的祷告。'
};
const dailyPresets: Preset[] = [
  { id: 'starter', title: '入门 · 约15分钟', steps: [
    dailyPreparation,
    { id: 'meditation', title: '读经与默想', prompt: '选一项真理，用一句话记录。', choices: [
      { title: '赞美', prompt: '这项真理如何引导我赞美神？' },
      { title: '认罪', prompt: '这项真理如何引导我认罪？' },
      { title: '祈求', prompt: '这项真理如何引导我祈求？' }
    ] },
    dailyWordPrayer,
    { id: 'free-prayer', title: '自由祷告', prompt: '自由向神祈求和感恩。' },
    { id: 'closing-praise', title: '以赞美结束', prompt: '以赞美结束本次操练。' }
  ] },
  { id: 'morning', title: '晨祷 · 约25分钟', steps: [
    dailyPreparation,
    { id: 'meditation', title: '读经与默想', prompt: '反复阅读，留意关于神、自己、命令、榜样和应许的教导，选出最触动的一项真理。', choices: [
      { title: '赞美', prompt: '这项真理如何引导我赞美神？' },
      { title: '认罪', prompt: '这项真理如何引导我认罪？' },
      { title: '需要', prompt: '这项真理使我看见什么需要？' },
      { title: '基督的恩典', prompt: '在这项真理中怎样看见基督的恩典？' },
      { title: '生命改变', prompt: '这项真理如何改变我的生命？为什么此时值得思想？' }
    ] },
    dailyWordPrayer,
    { id: 'free-prayer', title: '自由祷告', prompt: '为迫切的需要祈求，也可献上赞美、感恩、认罪或代祷。' },
    { id: 'contemplation', title: '安静默观', prompt: '在所领受的真理中安静注目神、敬拜与安息。', optional: '若仍感到枯干，可为当天所得的真理感谢神，并求他按自己的时间亲近你。' }
  ] },
  { id: 'evening', title: '晚祷 · 约15分钟', steps: [
    { id: 'preparation', title: '预备', prompt: '求神帮助。' },
    { id: 'psalm-prayer', title: '读诗篇并祷告', prompt: '读一篇诗篇，将所读的诗句化为自己的祷告。' },
    { id: 'review', title: '回顾与认罪', prompt: '回顾今天的罪与不足，在神面前承认。' },
    { id: 'intercession', title: '为人代祷', prompt: '为今天所遇见或听闻有需要的人代祷。' },
    { id: 'pressing-needs', title: '迫切需要', prompt: '为迫切事项祈求。' }
  ] }
];

export const profiles: Profile[] = [
  {
    id: 'luther-fourfold', version: 5, title: '路德四重默想法',
    description: '借经文进入教导、感恩、认罪与祈求。',
    background: '路德应理发师Peter Beskendorf的请求，写下《一种简单的祷告方法》。他先借熟悉的经文收拢心思，在理解经文的基础上，从教导、感恩、认罪和祈求四面回应，称这四种回应为「四股花环」。经文的教导由此进入对神的感谢、认罪与祈求。',
    activities: ['读经', '默想', '感恩', '认罪', '祈求'], focus: ['经文默想', '经文祷告'],
    layout: 'ordered', showAllPrompts: true, guideLabel: '四重默想', scripture: 'required',
    sources: [[6, 'luther-prayer-source', '路德《一种简单的祷告方法》'], [10, 'luther-meditation-source', '使心归向真理与四重回应']],
    usage: '先弄清经文的意思。四个回应可任选；可在触动之处停留，或直接祷告。',
    examples: ['马太福音 6:9 · 路德用「我们在天上的父」示范从群体的认识进入感谢、认罪与祈求。', '出埃及记 20:1–17 · 路德以十诫为预备祷告的熟悉经文。'],
    fullExamples: [{
      id: 'first-commandment', title: '第一诫 · 出埃及记 20:2–3', scriptureRef: '出埃及记 20:2–3',
      sourceTag: '作者示范',
      sourceNote: '路德《一种简单的祷告方法》（1535）第一诫完整示范的译述。路德提醒：若默想中圣灵开始在心里讲道，就放下次序安静聆听，不要为完成次序而打断它。',
      notes: [
        { stepId: 'instruction', text: '神期望并教导我，要在凡事上真诚信靠他；他极其迫切地要作我的神。我必须这样想他，否则就有失去永生的危险。我的心不可建立在别的事物上，不可信靠财富、名望、智慧、能力、虔诚，或任何别的东西。' },
        { stepId: 'thanksgiving', text: '我为他无限的怜悯感谢他：他以父亲的方式来到我这里，未求、未请、未配得，就主动提出作我的神，照顾我，在一切需要时作我的安慰、守护者、帮助和力量。我们这些可怜的必死之人曾寻求许多神，若不是他亲自用我们自己的语言公开告诉我们他有意作我们的神，我们至今仍要继续寻求。我们在永恒里怎能感谢他够呢！' },
        { stepId: 'confession', text: '我承认并认罪：我一生如此可耻地轻视了这样崇高的教导和这样宝贵的礼物，因无数次拜偶像而可怕地惹动他的怒气。我为此悔改，求他的恩典。' },
        { stepId: 'prayer', text: '「我的神和主啊，求你藉你的恩典帮助我，每天更完全地学习和明白你的诫命，并以真诚的信靠遵行。保守我的心，使我不再忘恩负义，不再在地上或任何受造物中寻求别的神或别的安慰，而是真实、唯独地紧靠你，我独一的神。阿们。」' }
      ]
    }],
    steps: [
      { id: 'instruction', title: '教导', en: 'Instruction', prompt: '这段经文教导我什么？' },
      { id: 'thanksgiving', title: '感恩', en: 'Thanksgiving', prompt: '我可以因这段经文所显明的什么感谢神？' },
      { id: 'confession', title: '认罪', en: 'Confession', prompt: '这段经文是否揭示了我需要承认的偏离？' },
      { id: 'prayer', title: '祈求', en: 'Prayer', prompt: '我可以根据这段经文向神求什么？' }
    ]
  },
  {
    id: 'augustine-prayer', version: 5, title: '奥古斯丁的祷告原则',
    description: '在神面前辨认渴望、依靠与祈求。',
    background: '普罗巴担心自己不会恰当地祷告。奥古斯丁在《书信 130》中从祷告者的渴望谈起，说明怎样以神为真正的幸福、借主祷文分辨所求，并在苦难中坦诚祈求和交托。下面四个主题沿着书信的这些关切展开，可任选其一。',
    activities: ['自省', '祈求'], focus: ['生命省察', '祈求代祷'],
    layout: 'open', showAllPrompts: true, scripture: 'optional',
    sources: [[6, 'augustine-prayer-source', '奥古斯丁《书信 130》'], [9, 'prayer-touchstones', '祷告的试金石'], [12, 'ordered-loves-source', '重整爱的次序']],
    usage: '四个主题是根据《书信 130》整理的开放式引导。可从当前的渴望或苦难开始，任选主题省察和祷告。',
    examples: ['诗篇 27:4 · 思想以神为真正的喜乐。', '箴言 30:7–9 · 检视对日用供应的祈求。'],
    steps: [
      { id: 'dependence', title: '依靠', prompt: '今天什么让我意识到自己需要神？', optional: '罗马书 8:26 · 在无助中记念圣灵的帮助。' },
      { id: 'desires', title: '渴望与爱的次序', prompt: '我现在最渴望什么？它在我的生命中占据什么位置？' },
      { id: 'petitions', title: '祈求的方向', prompt: '我的请求如何与主祷文的方向相联系？' },
      { id: 'surrender', title: '信靠与交托', prompt: '有什么结果是我无法控制、愿意交托给神的？' }
    ]
  },
  {
    id: 'lords-prayer-expansion', version: 5, title: '主祷文展开式祷告',
    description: '以主祷文的称呼与各项祈求引导个人及群体的祷告。',
    background: '路德在《一种简单的祷告方法》中示范怎样围绕主祷文的每项祈求，用自己的话来祷告。凯勒在第八章并读奥古斯丁、路德与加尔文的解释，从称呼天父谈到神的名、国度与旨意，再到众人的需要、赦免和保守。主祷文中的「我们」也提醒祷告者把别人的需要带到神面前。',
    activities: ['赞美', '感恩', '认罪', '祈求', '代祷'], focus: ['经文祷告'],
    layout: 'ordered', showAllPrompts: true, guideLabel: '主祷文引导', scripture: 'required', defaultScripture: '马太福音 6:9–13',
    sources: [[6, 'lords-prayer-source', '路德《一种简单的祷告方法》与奥古斯丁《书信 130》'], [8, 'lords-prayer-chapter-source', '奥古斯丁、路德与加尔文论主祷文']],
    usage: '以自己的话展开，可停留或跳过任意一项。加尔文把试探与凶恶合为第六项祈求，奥古斯丁和路德则把脱离凶恶分为第七项。',
    examples: ['箴言 30:8 · 思想日用饮食与知足。', '马太福音 26:39 · 思想愿神旨意成就时，参考耶稣在客西马尼园的顺服。'],
    steps: [
      { id: 'father', title: '我们在天上的父', prompt: '安静来到天父面前，记念在基督里蒙接纳的儿女身份。' },
      { id: 'name', title: '尊你的名为圣', prompt: '为神的美善感恩，求自己的生活尊荣他的名，也求万民荣耀他。' },
      { id: 'kingdom', title: '愿你的国降临', prompt: '求神治理自己的思想、愿望与生活，并盼望他的国度完全临到。' },
      { id: 'will', title: '愿你的旨意成就', prompt: '求神帮助自己信靠、顺服，并把不能掌控的结果交托给他。' },
      { id: 'bread', title: '日用的饮食', prompt: '为个人的日常需要与众人的生计、公正的经济秩序祈求。' },
      { id: 'forgiveness', title: '赦免与饶恕', prompt: '承认自己的罪，求神赦免，并求他帮助自己饶恕他人。' },
      { id: 'temptation', title: '试探', prompt: '求神保守自己在顺境与逆境中都不屈从试探。' },
      { id: 'deliverance', title: '脱离凶恶', prompt: '求神保守自己与他人脱离外在邪恶及敌对力量的伤害。' },
      { id: 'doxology', title: '传统颂赞（可选）', prompt: '以神的国度、权柄和荣耀结束，在他的充足中安息。' }
    ]
  },
  {
    id: 'calvin-prayer-orientation', version: 2, title: '加尔文祷告预备',
    description: '借敬畏、诚实与信靠整理祷告前的心。',
    background: '凯勒借《基督教要义》介绍加尔文的祷告准则：喜乐的敬畏、承认属灵不足、安稳的信靠及坚定的盼望。加尔文把这些态度放在基督所赐的恩典中理解。这里的引导用于整理祷告前的心，也可以在祷告时回到任一主题。',
    activities: ['预备心', '自省'], focus: ['预备内心'],
    layout: 'open', scripture: 'optional',
    sources: [[7, 'calvin-prayer-source', '加尔文《基督教要义》III.20']],
    usage: '可单独用来预备内心，任选与当前处境相关的提示。',
    examples: ['诗篇 130:4 · 由赦免思想敬畏。', '罗马书 8:28 · 思想在结果未明时仍可信靠神的智慧。'],
    steps: [
      { id: 'reverence', title: '敬畏', prompt: '此刻想到神的何种属性，能帮助我带着专注与敬意来到祂面前？' },
      { id: 'need', title: '承认需要', prompt: '我现在真实需要什么帮助？有什么不必伪装或遮掩？' },
      { id: 'humility', title: '谦卑', prompt: '我愿意承认什么有限、亏欠或需要赦免之处？' },
      { id: 'trust', title: '顺服中的信靠', prompt: '我可以坦白求什么，同时把结果交给神的智慧？' },
      { id: 'hope', title: '带着盼望祈求', prompt: '我可以根据神的良善与邀请，带着什么具体盼望继续祈求？' }
    ]
  },
  {
    id: 'muller-morning-devotion', version: 1, title: '慕勒晨间默想与祷告',
    description: '晨间读经和默想，让经文自然引出祷告。',
    background: '凯勒在回顾每日祷告传统时，提到二十世纪的 Quiet Time 传统如何承接慕勒的晨间实践。慕勒从读经与默想开始，在思想经文时让所读的话自然引出祷告。六个问题提供不同的观察角度，帮助祷告者在阅读与回应之间往返。',
    activities: ['读经', '默想', '祷告'], focus: ['经文默想', '每日灵修'],
    layout: 'open', outline: 'cycle', scripture: 'required', sources: [[15, 'muller-source', '《Quiet Time》所转述的慕勒方法']],
    usage: '可在阅读、默想和回应之间往返，六问任选。',
    examples: ['从读到的榜样或命令进入默想，并就所领受的教导祷告。', '当经文让你更认识神或看到他的应许时，可停下来回应，再继续读经。'],
    fullExamples: [{
      id: 'matthew-5-3', title: '马太福音 5:3 · 虚心的人有福了', scriptureRef: '马太福音 5:3',
      sourceTag: '原文案例＋编辑填空',
      sourceNote: '慕勒 1841 年 5 月 7 日日记：清早默想新约、逐节寻求祝福，默想自然转为认罪、感恩、代求和祈求。六问出自《Quiet Time》小册子对慕勒方法的总结，经凯勒转述，不是慕勒原话清单。经文为编辑选配，用来示范流程。',
      notes: [
        { stepId: 'read', text: '先求主祝福他的话，然后慢慢读一节，搜索其中可得的祝福，为自己灵魂得食物，不是为讲道。' },
        { stepId: 'meditate', text: '应许：天国是他们的——天国是赐给虚心之人的，不是赚来的。\n罪：应弃绝的罪，是自满和自恃：我习惯先自己定方案，再请神签字。\n认识神：神赐福虚心的人，他的国度向承认自己贫乏的人敞开。' },
        { stepId: 'pray', text: '读到这里，我的默想自然转成了认罪和祈求——主啊，我承认我心里自满，求你让我虚心；谢谢你把天国赐给这样的人；也为一位同样骄傲自恃的朋友代求。然后再继续读下一节。' }
      ]
    }],
    steps: [
      { id: 'read', title: '读经', prompt: '从一段经文开始，留意其中使你停留的地方。' },
      { id: 'meditate', title: '默想（六问可选）', prompt: '反复思想所读的经文。', choices: [
        { title: '榜样', prompt: '有什么榜样可效法？' }, { title: '命令', prompt: '有什么命令应遵守？' },
        { title: '错误', prompt: '有什么错误应避免？' }, { title: '罪', prompt: '有什么罪应弃绝？' },
        { title: '应许', prompt: '有什么应许可领受？' }, { title: '认识神', prompt: '对神有什么新的认识？' }
      ] },
      { id: 'pray', title: '自然转为祷告', prompt: '用自己的话回应经文，可以随时回到阅读和默想。' }
    ]
  },
  {
    id: 'owen-scripture-meditation', version: 1, title: '欧文三阶段经文默想',
    description: '专注一项经文真理，使心归向它，并在神面前享受或呼求。',
    background: '在凯勒的介绍中，欧文把默想展开为三个动作：让心思专注于一项真理，继而使欲望与情感归向它，最后在神面前享受所领受的真理，或诚实呼求帮助。凯勒补充了观察、逐词思想、改述和背诵等方法，供第一阶段选用。',
    activities: ['读经', '默想', '祷告'], focus: ['经文默想'],
    layout: 'ordered', showAllPrompts: true, scripture: 'required', allowManualScripture: true,
    sources: [[10, 'owen-meditation-source', '欧文的三个阶段与凯勒的默想工具'], [11, 'owen-contemplation-source', '欧文关于注目基督荣美的教导']],
    usage: '按欧文的三个阶段展开；各阶段的可选工具来自凯勒的应用。可随时停留或直接祷告。',
    examples: ['约翰福音 2:13–22 · 思想基督是真正的圣殿，以及这怎样塑造亲近神的态度。', '马可福音 1:17 · 逐词思想跟随与应许，再向神回应。'],
    steps: [
      { id: 'mind', title: '专注思想', prompt: '这段经文真正教导什么？选一项真理。',
        optional: '任选四方面观察（神的性情、人及其行为、基督与救恩、神子民的生活）、应用观察（榜样、命令、应许、警告）、逐词思想、改述或背诵。可选注目基督的荣美为默想主题。' },
      { id: 'heart', title: '使心归向', prompt: '若真正相信这项真理，我的内心与生活会怎样改变？',
        optional: '留意错误观念、情绪、欲望、行为或今天的处境。第10章也把路德的四重回应列为让心归向真理的一种方式。' },
      { id: 'response', title: '享受或呼求', prompt: '任选一个方向，在神面前停留或诚实求帮助。', choices: [
        { title: '享受', prompt: '在领受的真理中安静停留，也可自由赞美。' },
        { title: '呼求', prompt: '若心里仍枯干或挣扎，可以诚实求神帮助。' }
      ] }
    ]
  },
  {
    id: 'keller-christ-love-meditation', version: 1, title: '基督之爱的四维默想',
    description: '默想基督之爱的阔、长、深、高，借经文认识他的爱。',
    background: '凯勒在第十一章以以弗所书 3:14–19 为线索，示范怎样思想基督之爱的阔、长、深、高。四个维度分别关乎恩典的接纳、爱的长久、十字架的代价与信徒最终所盼望的荣耀。祷告者可从其中一面开始，借经文安静回应。',
    activities: ['读经', '默想', '祷告'], focus: ['亲近神', '经文默想'],
    layout: 'open', showAllPrompts: true, scripture: 'required', defaultScripture: '以弗所书 3:14–19',
    sources: [[11, 'christ-love-source', '凯勒示范默想以弗所书 3:14–19']],
    usage: '从以弗所书第 3 章开始，任选一项或几项维度。可用赞美、感恩、安静或求帮助回应。',
    examples: ['应用示例 · 在罪疚中选阔与深。', '应用示例 · 在惧怕中选长与高。'],
    steps: [
      { id: 'prepare', title: '预备', prompt: '求圣灵使自己真实认识基督的爱。' },
      { id: 'width', title: '阔', prompt: '神的恩典如何足以接纳我？', optional: '以赛亚书 1:18' },
      { id: 'length', title: '长', prompt: '神的爱为何不会随我的表现而终止？', optional: '约翰福音 10:27–29；腓立比书 1:6' },
      { id: 'depth', title: '深', prompt: '基督为爱我付出了怎样的代价？', optional: '马太福音 27:46' },
      { id: 'height', title: '高', prompt: '基督的爱最终要将我带到哪里？', optional: '约翰福音 17:24；约翰一书 3:2' },
      { id: 'response', title: '自由回应', prompt: '可赞美、感恩、安静或向神求帮助。' }
    ]
  },
  {
    id: 'cranmer-collect', version: 2, title: '克兰麦五段式祷告',
    description: '以神的性情为祈求的根据，表达所求与盼望，并记念基督作中保。',
    background: '凯勒以《公祷书》的圣餐礼祷文说明克兰麦集祷文的结构。例中的祈求由神洞悉人心这一真理引出，求圣灵洁净思想，好使人更爱神、荣耀神。称呼、真理、请求、盼望与奉基督的名这五部分，帮助祷告者把具体所求与所信的真理相连。',
    activities: ['祈求'], focus: ['祈求代祷'],
    layout: 'ordered', showAllPrompts: true, guideLabel: '祷告引导', scripture: 'optional',
    sources: [[12, 'praise-habit-source', '托马斯·克兰麦《公祷书》的集祷文结构']],
    usage: '用这五部分整理一项具体祈求。可以写下关键词，也可以直接祷告。',
    examples: ['原文案例 · 圣餐礼的洁净内心祷告，以神洞悉人心为根据，求圣灵洁净思想，使人更爱神并荣耀他。', '应用示例 · 雅各书 1:5，可用于求智慧以忠心行事。'],
    fullExamples: [{
      id: 'collect-for-purity', title: '圣餐礼洁净内心祷告', scriptureRef: '',
      sourceTag: '作者示范',
      sourceNote: '《公祷书》圣餐礼洁净内心祷告，克兰麦 1549 年英译，公有领域；中文为译述。五段式是集祷文常见结构，不是每篇原文祷文都逐字符合模板。',
      originalText: 'Almighty God, unto whom all hearts be open, all desires known, and from whom no secrets are hid: cleanse the thoughts of our hearts by the inspiration of thy Holy Spirit, that we may perfectly love thee, and worthily magnify thy holy name; through Christ our Lord. Amen.',
      notes: [
        { stepId: 'address', text: '全能的神啊，' },
        { stepId: 'doctrine', text: '在你面前，众人的心都是敞开的，一切的愿望你都知道，没有什么秘密能向你隐藏；' },
        { stepId: 'petition', text: '求你藉圣灵的感动，洁净我们心中的意念；' },
        { stepId: 'aspiration', text: '使我们能完全地爱你，配得上地颂扬你的圣名；' },
        { stepId: 'mediator', text: '藉着我们的主基督。阿们。' }
      ]
    }],
    steps: [
      { id: 'address', title: '称呼', prompt: '向神说话。' },
      { id: 'doctrine', title: '真理', prompt: '思想与请求相关的神的性情。' },
      { id: 'petition', title: '请求', prompt: '具体求什么？' },
      { id: 'aspiration', title: '盼望', prompt: '若蒙应允，如何更爱神、荣耀神？' },
      { id: 'mediator', title: '奉基督的名', prompt: '记念中保的恩典。' }
    ]
  },
  {
    id: 'matthew-henry-scripture-prayer', version: 2, title: '主题式赞美与感恩',
    description: '使用亨利按主题祷告的方法与凯勒的提纲，按神的属性与恩惠献上赞美和感恩。',
    background: '马修·亨利在《祷告方法》中按主题整理圣经中的祷告。凯勒沿用主题组织的方式，为赞美和感恩列出提纲：赞美聚焦于神是谁、他做了什么，感恩则记念他的赐予和恩惠。凯勒也介绍了 Lewis 的做法，借一份日常享受思想赐予者的荣美。',
    activities: ['赞美', '感恩'], focus: ['赞美感恩'],
    layout: 'open', showAllPrompts: true, scripture: 'optional',
    sources: [[12, 'praise-habit-source', '马修·亨利《祷告方法》、凯勒的主题提纲与 Lewis 的赞美引导']],
    usage: '任选一个赞美或感恩主题；可选读相关经文，再用自己的话祷告。',
    examples: ['编辑选配 · 诗篇 145 篇，思想神的属性。', '编辑选配 · 诗篇 103 篇，为救恩与个人恩惠感谢。'],
    steps: [
      { id: 'praise', title: '赞美', prompt: '从以下主题任选一项，用自己的话向神赞美。', choices: [
        { title: '神的荣耀', prompt: '神无限、自有永有的荣耀。' },
        { title: '神的属性', prompt: '永恒、不变、全知、全能、圣洁、公义等属性。' },
        { title: '神的作为与关系', prompt: '创造、维系、掌权、守约、三一及与人的关系。' }
      ] },
      { id: 'thanksgiving', title: '感恩', prompt: '从以下主题任选一项，直接向神感谢。', choices: [
        { title: '生命', prompt: '身体生命的赐予与保守。' },
        { title: '救恩', prompt: '救恩、基督、圣灵、圣经、教会及复活盼望。' },
        { title: '个人恩惠', prompt: '亲历的忍耐、改变、保护、相交、回应或苦难中的陪伴。' },
        { title: 'Lewis · 从礼物追溯赐予者', prompt: '从日常的一份美善追溯赐予者，思想神的荣美，并将欣赏化为赞美。' }
      ] }
    ]
  },
  {
    id: 'owen-killing-sin', version: 1, title: '欧文：治死罪',
    description: '借福音真理面对反复出现的罪及其动机，并向神回应。',
    background: '凯勒在论赦免的恩典时引入欧文《治死罪》，说明人可以在福音的光中面对罪背后的欲望、惧怕和错误信念。这里把辨认、默想和回应整理为开放式引导，让福音真理触及具体的动机，再带进认罪、感谢与祈求。',
    activities: ['自省', '默想', '认罪', '感恩', '祈求'], focus: ['悔改'],
    layout: 'open', outline: 'ordered', scripture: 'optional', sources: [[13, 'owen-killing-sin-source', '约翰·欧文《治死罪》']],
    usage: '可为一个反复挣扎的处境使用这些开放式提示，并在需要的地方停留。',
    examples: ['应用示例 · 面对骄傲，可默想腓立比书 2:5–8。', '应用示例 · 面对不肯饶恕，可默想以弗所书 4:32。'],
    steps: [
      { id: 'identify', title: '辨认', prompt: '我反复陷入什么罪？背后有什么错误信念、欲望或惧怕？' },
      { id: 'meditate', title: '默想福音', prompt: '哪项福音真理特别针对这个动机？基督为我做了什么？' },
      { id: 'respond', title: '向心劝勉与祷告', prompt: '向自己的心重申真理，向神认罪、感恩，求他改变自己的爱与动机。' }
    ]
  },
  {
    id: 'keller-daily-examination', version: 1, title: '凯勒：每日四方面自省',
    description: '从谦卑、热心、爱与专一动机省察生命，并回到基督的恩典。',
    background: '凯勒根据怀特腓的四项祈求，整理出谦卑、正确的热心、爱与专一动机四个自省角度。每一面从日常的反应或行为入手，继而回到基督的恩典。可以选择当天最需要面对的一面，再以认罪或感恩回应。',
    activities: ['自省', '默想', '认罪', '感恩'], focus: ['生命省察', '悔改'],
    layout: 'open', scripture: 'optional', sources: [[13, 'examination-source', '凯勒依据怀特腓四项祈求所作的自省']],
    usage: '任选主题展开省察与福音回应；每项可自由记下认罪或感恩。',
    examples: ['应用示例 · 受批评后，从谦卑省察自己的反应。', '应用示例 · 对人缺乏耐心时，从爱省察自己的态度。'],
    steps: [
      { id: 'humility', title: '深切谦卑', prompt: '我怎样面对批评？在什么地方轻视了别人？', optional: '回到基督的恩典，带着蒙赦免的身份承认自义或轻视，并向神感恩。' },
      { id: 'zeal', title: '有正确方向的热心', prompt: '我在哪里逃避责任，或被焦虑与冲动推动？', optional: '思想基督的恩典如何使自己能面对责任，再自由认罪与感谢。' },
      { id: 'love', title: '炽热的爱', prompt: '我对谁冷漠、不耐烦或不体贴？', optional: '记念基督对自己的恩待，并将亏欠带到他面前，向他感恩。' },
      { id: 'motive', title: '专一的眼目', prompt: '我所做的事，是否以神的荣耀与他人的益处为动机？', optional: '思想基督的恩典怎样重新调整自己的动机，并自由认罪或感恩。' }
    ]
  },
  {
    id: 'packer-deep-petition', version: 1, title: '巴刻的深度祈求与代祷',
    description: '为自己或他人的具体需要祈求，在神面前辨认理由、交托与自己的责任。',
    background: '凯勒介绍巴刻的三项指导：陈明所求的理由，接受神可能有不同安排，并省察自己需要承担什么责任。这三项指导让人既能认真为一件事祈求，也能在祷告中让自己的愿望接受检视，继续交托与等候。',
    activities: ['祈求', '代祷'], focus: ['祈求代祷'],
    layout: 'open', scripture: 'optional', sources: [[14, 'packer-petition-source', '巴刻对祈求的三项指导']],
    usage: '任选提示，把一项具体需要带到神面前。',
    examples: ['以赛亚书 37:14 · 希西家面对威胁。', '马太福音 26:39 · 耶稣在客西马尼园祷告。'],
    steps: [
      { id: 'request', title: '陈明请求', prompt: '我希望神做什么？' },
      { id: 'reasons', title: '思想理由', prompt: '为什么认为这件事是好的？它如何与圣经所启示的神的心意相关？' },
      { id: 'trust', title: '信靠与交托', prompt: '如果神有不同安排，我能否信靠他？这项愿望是否显露我内心失序的爱？' },
      { id: 'responsibility', title: '自己的责任', prompt: '我自己需要做什么、改变什么？' },
      { id: 'pray', title: '自由祈求', prompt: '以自己的话向神祈求、交托；可以继续为同一事项祷告。', optional: '痛苦中可以诚实哀诉（诗篇 13、39、88 篇），也可以在等候中持久祷告（路加福音 18:1–8）。' }
    ]
  },
  {
    id: 'keller-daily-prayer', version: 1, title: '凯勒的每日灵修',
    description: '按入门、晨祷或晚祷方案，将读经和祷告纳入每日灵修。',
    background: '凯勒从教会历代每日祷告的实践中整理出预备亲近神、默想、经文祷告、自由祷告和安静默观的框架。第十五章给出入门、晨祷和晚祷三个方案。晚祷从诗篇开始，侧重回顾当天、为遇见的人代祷，并把迫切需要交托给神。',
    activities: ['预备心', '读经', '默想', '祷告', '赞美', '感恩', '认罪', '自省', '祈求', '代祷', '安静默观'],
    focus: ['每日灵修'],
    layout: 'ordered', showAllPrompts: true, guideLabel: '日课引导', scripture: 'required',
    sources: [[15, 'daily-prayer-source', '凯勒的每日祷告框架与三个方案'], [14, 'evening-trust-source', '晚间交托的相关教导']],
    usage: '任选一个原著方案。所标时间供参考；可以跳过提示或提前结束。',
    examples: ['诗篇 63:1–3 · 晨间亲近神。', '诗篇 4 篇 · 晚间交托。'],
    steps: [], presets: dailyPresets
  },
  {
    id: 'psalm-prayer', version: 1, title: '以诗篇祷告',
    description: '借诗篇的语言直接向神祷告、改述或回应。',
    background: '凯勒借亚他那修的观察说明，诗篇为人在不同处境中祷告提供语言。第十五章以诗篇 116 篇示范三种回应：直接诵出经文本身的祈求，用自己的话表达诗句，或让经文引发新的赞美、认罪与祈求。一首诗篇里可以自然采用几种回应。',
    activities: ['读经', '祷告'], focus: ['经文祷告'],
    layout: 'open', showAllPrompts: true, scripture: 'required', psalmsOnly: true,
    sources: [[15, 'psalm-prayer-source', '凯勒对诗篇祷告传统的介绍']],
    usage: '选一篇诗篇或其中数节，在三种方法之间自由切换。',
    examples: ['原文范例 · 诗篇 116:1–2 适合个人化改述，第 7 节适合回应式祷告，第 17–18 节适合直接诵祷并略作改述。', '练习经文 · 诗篇 90 篇可用来练习直接诵祷。'],
    steps: [
      { id: 'verbatim', title: '直接诵祷', prompt: '把本来就是祷告的诗句直接向神说出。' },
      { id: 'personalize', title: '改述与个人化', prompt: '用自己的语言表达诗句，并联系自己的处境。' },
      { id: 'respond', title: '回应式祷告', prompt: '让诗篇的教导引发赞美、认罪与祈求。', optional: '这段经文如何指向基督？' }
    ]
  },
  {
    id: 'free-devotion', version: 2, title: '自由灵修',
    description: '从经文、一个主题或安静片刻开始，自由祷告与记录。',
    background: '自由灵修为已有读经、默想或祷告习惯的人留出一页空白，也适合当下只想安静片刻的人。可以从所读的经文或自己的祷告主题开始，随时把想留下的内容记在本地。',
    activities: ['读经', '默想', '祷告'], focus: ['亲近神'],
    layout: 'free', scripture: 'optional', sources: [], steps: []
  }
];

type Activity = (typeof activities)[number];
type Focus = (typeof focuses)[number];
type TagRule = readonly [label: string, activityTags?: readonly Activity[], focusTags?: readonly Focus[]];

export const methodTagRules: readonly TagRule[] = [
  ['预备心', ['预备心']],
  ['读经', ['读经']],
  ['默想', ['默想'], ['经文默想']],
  ['祷告', ['祷告', '赞美', '感恩', '认罪', '祈求', '代祷']],
  ['经文祷告', [], ['经文祷告']],
  ['赞美感恩', ['赞美', '感恩'], ['赞美感恩']],
  ['认罪悔改', ['认罪'], ['悔改']],
  ['生命省察', ['自省'], ['生命省察']],
  ['祈求代祷', ['祈求', '代祷'], ['祈求代祷']],
  ['亲近神', [], ['亲近神']],
  ['每日灵修', [], ['每日灵修']]
];

export function methodTags(profile: Profile) {
  return methodTagRules.filter(([, activityTags = [], focusTags = []]) =>
    activityTags.some(tag => profile.activities.includes(tag)) ||
    focusTags.some(tag => profile.focus.includes(tag))
  ).map(([label]) => label);
}
