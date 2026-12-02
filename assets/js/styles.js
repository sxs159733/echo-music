/* 音乐风格馆：16 种风格、原创风格乐句试听、鼓组律动与工坊跳转 */
(function () {
  "use strict";

  const E = window.Echo;
  if (!E) return;
  const AE = window.AudioEngine;

  const FAMILIES = [
    ["all", "全部"],
    ["poprock", "流行与摇滚"],
    ["roots", "根源与即兴"],
    ["urban", "嘻哈与舞曲"],
    ["folk", "民谣与乡村"],
    ["world", "世界与国风"]
  ];
  const FAMILY_LABEL = Object.fromEntries(FAMILIES);

  const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
  const SIXTEENTHS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

  const DRUMS = {
    pop: { kick: [0, 8], snare: [4, 12], hat: EIGHTHS },
    rock: { kick: [0, 3, 8, 11], snare: [4, 12], hat: EIGHTHS },
    punk: { kick: [0, 8], snare: [4, 12], hat: EIGHTHS },
    metal: { kick: [0, 2, 4, 6, 8, 10, 12, 14], snare: [4, 12], hat: EIGHTHS },
    blues: { kick: [0, 8], snare: [4, 12], hat: [0, 3, 4, 7, 8, 11, 12, 15] },
    jazz: { kick: [0, 10], snare: [4, 12], hat: EIGHTHS },
    funk: { kick: [0, 3, 6, 8, 11], snare: [4, 12], hat: SIXTEENTHS },
    hiphop: { kick: [0, 3, 8, 11], snare: [4, 12], hat: EIGHTHS },
    electronic: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    disco: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    reggae: { kick: [8], snare: [8], hat: [2, 6, 10, 14] },
    country: { kick: [0, 8], snare: [2, 4, 6, 10, 12, 14], hat: EIGHTHS },
    soul: { kick: [0, 6, 8], snare: [4, 12], hat: EIGHTHS },
    latin: { kick: [0, 6], snare: [3, 8, 12], hat: [2, 6, 10, 14] }
  };

  const STYLES = [
    {
      id: "pop", name: "流行", en: "POP", family: "poprock",
      era: "1950s 至今", origin: "美国 · 全球", bpm: 104, meter: "4/4",
      tags: ["主歌-副歌", "抓耳旋律", "人声中心", "4/4"],
      summary: "三分钟完成一次完整的情绪旅程：主歌铺陈、副歌给出记忆点、桥段负责转弯。",
      detail: "流行不是一种固定的和声，而是一套「让最多人一次听懂」的写法。它把民谣的叙事、福音的和声与舞曲的节拍放进同一条时间线，再用录音制作把人声推到最前面。1950 年代的单曲唱片与电台排行榜塑造了它，今天流媒体的「前 30 秒」又继续改写它。",
      elements: [
        ["节奏", "中速 4/4，军鼓落在第 2、4 拍"],
        ["和声", "I–V–vi–IV 等四和弦循环最常见"],
        ["配器", "人声、键盘或吉他、鼓与贝斯"],
        ["旋律", "短句重复，副歌整体抬高音区"]
      ],
      works: ["Billie Jean — Michael Jackson", "Shape of You — Ed Sheeran", "月亮代表我的心 — 邓丽君"],
      listen: "先听副歌第一句，再回头数它在整首歌里重复了几次。",
      demo: {
        notes: "C4:0.5 E4:0.5 G4:0.5 A4:0.5 G4:1 E4:1 D4:0.5 E4:0.5 G4:1 E4:0.5 D4:0.5 C4:1",
        sound: "ep", soundName: "电钢琴"
      },
      drums: DRUMS.pop
    },
    {
      id: "rock", name: "摇滚", en: "ROCK", family: "poprock",
      era: "1950s 至今", origin: "美国 / 英国", bpm: 128, meter: "4/4",
      tags: ["电吉他", "riff", "强拍", "三大件"],
      summary: "失真吉他、贝斯与鼓组成的强拍音乐，常靠一条反复的 riff 建立身份。",
      detail: "摇滚从 1950 年代的节奏布鲁斯与乡村音乐杂交而来。失真音箱把吉他变成节奏与噪声的混合体，鼓组被推到前景；副歌往往不靠复杂和声，而靠音量和姿态完成「抬起来」。",
      elements: [
        ["节奏", "4/4，军鼓落在第 2、4 拍"],
        ["和声", "三和弦或强力和弦，小调 riff 很常见"],
        ["配器", "电吉他、贝斯、鼓、人声"],
        ["结构", "riff — 主歌 — 副歌 — 吉他 solo"]
      ],
      works: ["Smells Like Teen Spirit — Nirvana", "Bohemian Rhapsody — Queen", "海阔天空 — Beyond"],
      listen: "抓住吉他 riff 的第一个音，跟着它点头，再看主唱从哪里进来。",
      demo: {
        notes: "E3:0.5 E3:0.5 G3:0.5 A3:0.5 B3:1 A3:1 G3:0.5 E3:0.5 D3:0.5 E3:0.5 E3:1.5 R:0.5",
        sound: "electric", soundName: "电吉他"
      },
      drums: DRUMS.rock
    },
    {
      id: "punk", name: "朋克", en: "PUNK", family: "poprock",
      era: "1970s", origin: "美国纽约 / 英国伦敦", bpm: 176, meter: "4/4",
      tags: ["快速", "三和弦", "短歌", "现场感"],
      summary: "把摇滚削到最低限度：两三个和弦、快速鼓点、喊出来的副歌。「不会弹也能组乐队」是它的宣言。",
      detail: "1970 年代中期，朋克在纽约 CBGB 与伦敦同时爆发。它反对前卫摇滚的长篇独奏，恢复摇滚最初的直接：失真、速度、口号式副歌。雷蒙斯把速度变成美学，性手枪把姿态变成新闻。",
      elements: [
        ["节奏", "170–200 BPM，八分音符持续推进"],
        ["和声", "I–IV–V 三和弦，少装饰"],
        ["配器", "吉他、贝斯、鼓，极简编制"],
        ["人声", "齐唱、喊叫、少修饰"]
      ],
      works: ["Blitzkrieg Bop — Ramones", "Anarchy in the U.K. — Sex Pistols", "London Calling — The Clash"],
      listen: "别等 solo。朋克的乐趣在于主歌和副歌几乎一样直接。",
      demo: {
        notes: "A3:0.5 A3:0.5 C4:0.5 A3:0.5 D4:0.5 C4:0.5 A3:0.5 G3:0.5 A3:0.5 C4:0.5 E4:0.5 D4:0.5 C4:1 A3:1",
        sound: "electric", soundName: "电吉他"
      },
      drums: DRUMS.punk
    },
    {
      id: "metal", name: "金属", en: "METAL", family: "poprock",
      era: "1970s", origin: "英国伯明翰", bpm: 150, meter: "4/4",
      tags: ["高增益", "双踩", "降调", "技术"],
      summary: "在摇滚的基础上加重失真、降低音区、提高密度。吉他 riff 像齿轮，双踩鼓提供持续推力。",
      detail: "Black Sabbath 用降调、慢速与三全音奠定重型底色；NWOBHM 与鞭击金属把速度和技术推到极限；后来的死亡金属、黑金属又把它推向更极端的音色与主题。",
      elements: [
        ["节奏", "快速十六分或双踩底鼓"],
        ["和声", "强力和弦、降调、半音 riff"],
        ["配器", "高增益吉他、贝斯、双踩鼓"],
        ["人声", "高音、低吼或两者交替"]
      ],
      works: ["Paranoid — Black Sabbath", "Master of Puppets — Metallica", "Fear of the Dark — Iron Maiden"],
      listen: "先跟住底鼓的密集点，再听吉他如何在低音区反复敲同一个音。",
      demo: {
        notes: "E2:0.5 E2:0.5 G2:0.5 E2:0.5 A2:0.5 E2:0.5 B2:0.5 E2:0.5 C3:0.5 B2:0.5 A2:0.5 G2:0.5 E2:1 E2:1",
        sound: "electric", soundName: "电吉他"
      },
      drums: DRUMS.metal
    },
    {
      id: "blues", name: "蓝调", en: "BLUES", family: "roots",
      era: "19 世纪末", origin: "美国密西西比三角洲", bpm: 96, meter: "4/4",
      tags: ["12 小节", "蓝调音", "呼应", "即兴"],
      summary: "12 小节一圈、AAB 歌词、降三/降五/降七的「蓝调音」。它既是歌曲形式，也是即兴语言。",
      detail: "蓝调从劳动号子、田野呼喊与教会音乐里长出来。歌手用一句唱、一句答（call and response）；吉他手用推弦把音高「挤」到钢琴缝里。它后来直接长出爵士、摇滚、灵魂与放克。",
      elements: [
        ["节奏", "shuffle 三连音感，重音有摇摆"],
        ["和声", "12 小节 I–IV–V 循环"],
        ["音阶", "小调五声加蓝调音（b3、b5、b7）"],
        ["歌词", "AAB 三句，第二句重复第一句"]
      ],
      works: ["Cross Road Blues — Robert Johnson", "The Thrill Is Gone — B.B. King", "Mannish Boy — Muddy Waters"],
      listen: "数 12 小节：前四小节在 I，中间四小节去 IV，最后回到 I 再转向 V。",
      demo: {
        notes: "A3:0.5 C4:0.5 D4:0.5 D#4:0.5 E4:1 D4:0.5 C4:0.5 A3:0.5 G3:0.5 A3:1 E4:0.5 D4:0.5 C4:1",
        sound: "ep", soundName: "电钢琴"
      },
      drums: DRUMS.blues
    },
    {
      id: "jazz", name: "爵士", en: "JAZZ", family: "roots",
      era: "1900s", origin: "美国新奥尔良", bpm: 132, meter: "4/4 · swing",
      tags: ["swing", "七和弦", "即兴", "切分"],
      summary: "以 swing 的「长短八分」为脉搏，用扩展和声与即兴把同一段和声进行讲出无数版本。",
      detail: "爵士从拉格泰姆、蓝调与进行曲里诞生。大乐队时代把它变成舞曲，比波普把它变成高速即兴实验室，调式爵士又让它慢下来、悬停在空中。听爵士，常常是在听「一个人如何即时地做决定」。",
      elements: [
        ["节奏", "swing 八分、切分重音"],
        ["和声", "七/九/十三和弦，ii–V–I 进行"],
        ["配器", "萨克斯、小号、钢琴、贝斯、鼓"],
        ["核心", "即兴与乐手之间的即时互动"]
      ],
      works: ["Take Five — The Dave Brubeck Quartet", "So What — Miles Davis", "Waltz for Debby — Bill Evans Trio"],
      listen: "先听鼓的 ride 如何「一长一短」，再听贝斯怎样把和声根音走出来。",
      demo: {
        notes: "D4:0.67 F4:0.33 A4:0.67 C5:0.33 A4:1 F4:0.67 D4:0.33 G4:0.67 B4:0.33 D5:1 C5:0.67 A4:0.33 F4:1",
        sound: "ep", soundName: "电钢琴"
      },
      drums: DRUMS.jazz
    },
    {
      id: "funk", name: "放克", en: "FUNK", family: "roots",
      era: "1960s", origin: "美国", bpm: 108, meter: "4/4",
      tags: ["16 分切分", "贝斯", "鼓", "律动"],
      summary: "把节奏从伴奏变成主角：贝斯与鼓锁成一条 16 分律动，吉他和键盘只负责短促的切分「刮擦」。",
      detail: "James Brown 让乐队在 I 级和弦上停住，把注意力全部压到鼓与贝斯的缝隙里。放克的每个乐器都是打击乐；旋律可以很少，但「在不在拍上」决定一切。",
      elements: [
        ["节奏", "16 分切分，第 1 拍常留白"],
        ["和声", "常在单一和弦上循环"],
        ["配器", "贝斯、鼓、节奏吉他、铜管"],
        ["人声", "短句、口号、呼应"]
      ],
      works: ["Get Up (I Feel Like Being a) Sex Machine — James Brown", "Superstition — Stevie Wonder", "September — Earth, Wind & Fire"],
      listen: "只盯贝斯：它落在哪些 16 分位置上，鼓的底鼓就在哪些缝隙里回应。",
      demo: {
        notes: "E2:0.75 E2:0.25 G2:0.5 E2:0.5 A2:0.5 R:0.5 B2:1 A2:0.5 G2:0.5 E2:1 R:1",
        sound: "bass", soundName: "贝斯"
      },
      drums: DRUMS.funk
    },
    {
      id: "hiphop", name: "嘻哈", en: "HIP-HOP", family: "urban",
      era: "1970s", origin: "美国纽约布朗克斯", bpm: 88, meter: "4/4",
      tags: ["说唱", "采样", "boom-bap", "循环"],
      summary: "以语言为节奏核心：说唱在鼓点之上组织押韵与重音，制作人用采样与循环搭出空间。",
      detail: "1970 年代布朗克斯的街区派对里，DJ 用两台唱机循环鼓点间奏，MC 在间隙里说话。采样器把「借用」变成创作方法；boom-bap 的松垮鼓点与黑胶噪声，至今是嘻哈的经典底色。",
      elements: [
        ["节奏", "80–95 BPM 的 boom-bap，鼓点略微滞后"],
        ["制作", "采样、循环、鼓机"],
        ["人声", "说唱 flow、押韵与重音"],
        ["低音", "简洁而有弹性，留出人声空间"]
      ],
      works: ["The Message — Grandmaster Flash & The Furious Five", "N.Y. State of Mind — Nas", "Alright — Kendrick Lamar"],
      listen: "先找军鼓落点，再听人声的重音是踩在鼓上还是故意错开。",
      demo: {
        notes: "C3:1 R:0.5 D#3:0.5 G3:1 R:0.5 A#3:1 R:0.5 G#3:1 F3:1 G3:1",
        sound: "ep", soundName: "电钢琴"
      },
      drums: DRUMS.hiphop
    },
    {
      id: "electronic", name: "电子", en: "ELECTRONIC", family: "urban",
      era: "1970s", origin: "欧洲（德国 / 英国）", bpm: 124, meter: "4/4",
      tags: ["合成器", "鼓机", "循环", "音色设计"],
      summary: "用合成器、采样器与鼓机直接构造声音。结构靠音色与能量的增减推进，而不是传统主歌副歌。",
      detail: "从 Kraftwerk 的机器律动，到芝加哥 house、底特律 techno，再到卧室里的 DAW，电子音乐把「声音本身」当作素材。四拍底鼓、持续的低频与一段循环，可以在几分钟里慢慢变形。",
      elements: [
        ["节奏", "4/4 四拍底鼓，反拍踩镲"],
        ["音色", "合成器 pad / lead、鼓机"],
        ["结构", "loop、build-up、drop"],
        ["制作", "侧链、滤波、空间与动态"]
      ],
      works: ["Around the World — Daft Punk", "Strobe — deadmau5", "Windowlicker — Aphex Twin"],
      listen: "听四拍底鼓和反拍踩镲的关系，再看某个音色在几分钟里如何被慢慢打开。",
      demo: {
        notes: "A3:0.5 C4:0.5 E4:0.5 A4:0.5 E4:0.5 C4:0.5 G3:0.5 B3:0.5 F3:0.5 A3:0.5 C4:0.5 E4:0.5 D4:1 E4:1",
        sound: "synth", soundName: "合成器"
      },
      drums: DRUMS.electronic
    },
    {
      id: "disco", name: "迪斯科", en: "DISCO", family: "urban",
      era: "1970s", origin: "美国纽约", bpm: 118, meter: "4/4",
      tags: ["四拍", "弦乐", "反拍", "舞池"],
      summary: "为舞池设计的四拍音乐：稳定底鼓、反拍踩镲、弦乐滑音与和声，把夜晚拉长。",
      detail: "迪斯科在 1970 年代的地下舞厅里成形，把灵魂乐、放克与拉丁节奏统一到四拍底鼓上。它不仅是声音，也是 DJ、灯光与舞蹈共同构成的场景；后来的 house 与 nu-disco 都从它取火。",
      elements: [
        ["节奏", "四拍底鼓加反拍 open hat"],
        ["和声", "七和弦、上行滑音"],
        ["配器", "弦乐、贝斯、吉他、铜管"],
        ["结构", "长时间循环，逐层叠加"]
      ],
      works: ["I Feel Love — Donna Summer", "Stayin' Alive — Bee Gees", "Le Freak — Chic"],
      listen: "锁住每一拍的底鼓，再听弦乐滑音如何在反拍把能量往上推。",
      demo: {
        notes: "D4:0.5 F4:0.5 A4:0.5 D5:0.5 C5:0.5 A4:0.5 F4:0.5 A4:0.5 G4:1 F4:1 E4:1 D4:1",
        sound: "strings", soundName: "弦乐"
      },
      drums: DRUMS.disco
    },
    {
      id: "reggae", name: "雷鬼", en: "REGGAE", family: "world",
      era: "1960s", origin: "牙买加", bpm: 76, meter: "4/4",
      tags: ["反拍", "one-drop", "贝斯", "松弛"],
      summary: "慢速、反拍重音、深沉贝斯。鼓的「one-drop」把重音放在第 3 拍，吉他在反拍短促切分。",
      detail: "雷鬼从牙买加的 ska 与 rocksteady 慢下来，形成更松弛的空间。贝斯线往往比人声更抢眼；歌词可以关于爱、信仰，也可以关于政治。它后来影响了英国的朋克与全球的流行。",
      elements: [
        ["节奏", "one-drop：第 3 拍底鼓加军鼓"],
        ["吉他", "反拍 skank 短和弦"],
        ["贝斯", "旋律化、留白多"],
        ["速度", "70–90 BPM，空间感优先"]
      ],
      works: ["No Woman, No Cry — Bob Marley & The Wailers", "Three Little Birds — Bob Marley", "54-46 That's My Number — Toots & the Maytals"],
      listen: "先听第 3 拍那一下「落」，再听吉他如何在反拍补上短短的切分。",
      demo: {
        notes: [
          { midi: 55, start: 0.5, beats: 0.3 }, { midi: 59, start: 0.5, beats: 0.3 }, { midi: 62, start: 0.5, beats: 0.3 },
          { midi: 55, start: 1.5, beats: 0.3 }, { midi: 59, start: 1.5, beats: 0.3 }, { midi: 62, start: 1.5, beats: 0.3 },
          { midi: 55, start: 2.5, beats: 0.3 }, { midi: 59, start: 2.5, beats: 0.3 }, { midi: 62, start: 2.5, beats: 0.3 },
          { midi: 55, start: 3.5, beats: 0.3 }, { midi: 59, start: 3.5, beats: 0.3 }, { midi: 62, start: 3.5, beats: 0.3 },
          { midi: 60, start: 4.5, beats: 0.3 }, { midi: 64, start: 4.5, beats: 0.3 }, { midi: 67, start: 4.5, beats: 0.3 },
          { midi: 60, start: 5.5, beats: 0.3 }, { midi: 64, start: 5.5, beats: 0.3 }, { midi: 67, start: 5.5, beats: 0.3 },
          { midi: 60, start: 6.5, beats: 0.3 }, { midi: 64, start: 6.5, beats: 0.3 }, { midi: 67, start: 6.5, beats: 0.3 },
          { midi: 60, start: 7.5, beats: 0.3 }, { midi: 64, start: 7.5, beats: 0.3 }, { midi: 67, start: 7.5, beats: 0.3 }
        ],
        sound: "guitar", soundName: "吉他"
      },
      drums: DRUMS.reggae
    },
    {
      id: "country", name: "乡村", en: "COUNTRY", family: "folk",
      era: "1920s", origin: "美国南部阿巴拉契亚", bpm: 110, meter: "4/4",
      tags: ["叙事", "钢弦吉他", "滑音", "火车鼓"],
      summary: "用简单的和弦与清楚的叙事讲人、地方与失去。钢弦吉他、滑棒、提琴与「火车鼓」是常用语汇。",
      detail: "乡村音乐从阿巴拉契亚的民谣与弦乐队发展而来，1927 年 Bristol 的录音被视为产业起点。纳什维尔的「乡村流行」让它进入电台，另类乡村又把它拉回粗粝的根。",
      elements: [
        ["节奏", "2/4 或 4/4，火车鼓式的连续军鼓"],
        ["和声", "I–IV–V 为主，偶尔借用小调和弦"],
        ["配器", "钢弦吉他、pedal steel、提琴"],
        ["歌词", "第一人称叙事，具体的地名与细节"]
      ],
      works: ["Jolene — Dolly Parton", "Take Me Home, Country Roads — John Denver", "I'm So Lonesome I Could Cry — Hank Williams"],
      listen: "把歌词当短篇小说听，再注意钢弦吉他的低音如何像脚步一样走。",
      demo: {
        notes: "G3:0.5 B3:0.5 D4:0.5 G4:1 D4:0.5 B3:1 C4:0.5 E4:0.5 G4:0.5 E4:0.5 D4:1 G3:1",
        sound: "steel", soundName: "钢弦吉他"
      },
      drums: DRUMS.country
    },
    {
      id: "folk", name: "民谣", en: "FOLK", family: "folk",
      era: "传统 · 至今", origin: "各地民间", bpm: 92, meter: "4/4",
      tags: ["原声", "叙事", "简单和弦", "合唱"],
      summary: "以人声和原声乐器为中心，旋律容易跟唱，歌词承担叙事。它既是传统，也是每一次「回到简单」的选择。",
      detail: "民谣的边界很宽：英格兰叙事歌、美国工人歌曲、中国各地小调都在其中。1950–60 年代的民谣复兴让「吉他 + 人声」成为标准配置；今天它又和独立摇滚、电子重新混合。",
      elements: [
        ["节奏", "中慢速，较自由，跟着词句走"],
        ["和声", "三到四个开放和弦"],
        ["配器", "木吉他、口琴、手鼓"],
        ["歌词", "故事、人物、时代与地方"]
      ],
      works: ["Blowin' in the Wind — Bob Dylan", "The Sound of Silence — Simon & Garfunkel", "成都 — 赵雷"],
      listen: "先听词，再听吉他分解和弦的重复型，最后注意副歌有没有变成合唱。",
      demo: {
        notes: "C4:0.5 G4:0.5 E4:0.5 G4:0.5 C5:0.5 G4:0.5 E4:0.5 G4:0.5 A3:0.5 E4:0.5 C4:0.5 E4:0.5 G4:1 G3:1",
        sound: "guitar", soundName: "吉他"
      },
      drums: null
    },
    {
      id: "soul", name: "灵魂", en: "SOUL", family: "roots",
      era: "1950s", origin: "美国", bpm: 96, meter: "4/4",
      tags: ["福音", "情感", "铜管", "反拍"],
      summary: "把福音音乐的热度带进世俗歌曲：强烈的 vocal、呼应式和声、铜管与风琴。",
      detail: "灵魂乐在 1950–60 年代由 R&B 与福音交汇而成。歌手不只是「唱准」，而是把身体与信仰的强度放进一个音节里；鼓的 backbeat 与贝斯的前推让身体跟着动。",
      elements: [
        ["节奏", "backbeat 明显，贝斯略向前推"],
        ["和声", "I–vi–IV–V 等经典进行"],
        ["配器", "铜管、风琴、贝斯、鼓"],
        ["人声", "即兴加花、呼应式和声"]
      ],
      works: ["Respect — Aretha Franklin", "(Sittin' On) The Dock of the Bay — Otis Redding", "What's Going On — Marvin Gaye"],
      listen: "注意主唱在句尾的加花，以及背景和声怎样像教堂会众一样回应。",
      demo: {
        notes: "G3:0.5 A#3:0.5 D4:0.5 F4:0.5 D4:1 A#3:0.5 G3:0.5 C4:0.5 D#4:0.5 G4:0.5 D#4:0.5 C4:1 D4:1",
        sound: "ep", soundName: "电钢琴"
      },
      drums: DRUMS.soul
    },
    {
      id: "latin", name: "拉丁", en: "LATIN", family: "world",
      era: "1930s", origin: "古巴 / 加勒比", bpm: 100, meter: "4/4",
      tags: ["clave", "打击乐", "铜管", "舞蹈"],
      summary: "以 clave 节奏为骨架，鼓与打击乐层层叠加，铜管与钢琴在切分里对话。它天生和舞蹈绑在一起。",
      detail: "拉丁音乐覆盖古巴 son、mambo、salsa、巴西 bossa nova 等众多支流。clave（3-2 或 2-3）像一条看不见的规则，所有乐器都围绕它安排重音；钢琴的 montuno 与铜管的 riff 互相咬合。",
      elements: [
        ["节奏", "clave 3-2 与大量切分"],
        ["和声", "小调或大调循环，常用七和弦"],
        ["配器", "康加、邦戈、钢琴、铜管"],
        ["结构", "循环与呼应，适合长时间舞蹈"]
      ],
      works: ["Oye Como Va — Tito Puente", "La Vida Es un Carnaval — Celia Cruz", "Despacito — Luis Fonsi"],
      listen: "先拍出「1、2、3 — 1、2」的 clave，再听其他乐器如何绕着它转。",
      demo: {
        notes: "A3:0.5 C4:0.5 E4:0.5 A4:1 G4:0.5 E4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:0.5 B3:0.5 A3:1 E3:1",
        sound: "marimba", soundName: "马林巴"
      },
      drums: DRUMS.latin
    },
    {
      id: "guofeng", name: "国风", en: "GUOFENG", family: "world",
      era: "当代 · 根植传统", origin: "中国", bpm: 84, meter: "4/4",
      tags: ["五声音阶", "民族乐器", "留白", "意境"],
      summary: "用五声音阶、民族乐器与书面意象重新组织流行歌曲。重点常不在「古」，而在留白与气韵。",
      detail: "国风不是单一风格，而是当代流行与中国传统音色、调式、文学意象的交叉。古筝、笛、二胡提供音色记忆，五声音阶让旋律天然带有东方色彩；编曲上常用电子鼓与弦乐把传统声音托起来。",
      elements: [
        ["音阶", "宫商角徵羽，五声音阶"],
        ["配器", "古筝、笛、二胡、弦乐"],
        ["节奏", "中慢速，留白比填满更重要"],
        ["歌词", "古典意象与现代情感并置"]
      ],
      works: ["青花瓷 — 周杰伦", "沧海一声笑 — 黄霑", "梁祝 — 何占豪、陈钢"],
      listen: "先听旋律有没有跳过五声音阶之外的音，再注意编曲在哪里故意留白。",
      demo: {
        notes: "D4:0.5 E4:0.5 G4:0.5 A4:1 B4:0.5 A4:0.5 G4:0.5 E4:0.5 D4:1 A3:0.5 C4:0.5 D4:1.5",
        sound: "guzheng", soundName: "古筝"
      },
      drums: null
    }
  ];

  const state = { family: "all", query: "" };
  let playerState = null;

  /* 每种风格在「经典旋律点唱机」里默认搭配的公有领域旋律 */
  const CLASSIC = {
    pop: "ode", rock: "ode", punk: "ode", metal: "twinkle",
    blues: "greensleeves", jazz: "greensleeves", funk: "twinkle",
    hiphop: "twinkle", electronic: "elise", disco: "auld",
    reggae: "amazing", country: "scarborough", folk: "scarborough",
    soul: "amazing", latin: "turkish", guofeng: "jasmine"
  };
  const CLASSIC_TITLE = {
    ode: "欢乐颂", twinkle: "小星星", elise: "致爱丽丝", turkish: "土耳其进行曲",
    greensleeves: "绿袖子", jasmine: "茉莉花", auld: "友谊地久天长",
    scarborough: "斯卡布罗集市", amazing: "奇异恩典"
  };

  const grid = document.getElementById("styleGrid");
  const filtersEl = document.getElementById("styleFilters");
  const countEl = document.getElementById("styleCount");
  const searchEl = document.getElementById("styleSearch");
  const randomBtn = document.getElementById("randomStyle");
  if (!grid) return;

  function demoLabel(style) {
    return style.name + "风格乐句";
  }

  function rhythmDots(style) {
    const d = style.drums || {};
    let out = "";
    for (let i = 0; i < 16; i++) {
      let cls = "";
      if ((d.kick || []).indexOf(i) >= 0) cls += " on accent";
      else if ((d.snare || []).indexOf(i) >= 0) cls += " on";
      else if ((d.hat || []).indexOf(i) >= 0) cls += " hat";
      else if (i % 4 === 0) cls = " beat";
      out += "<i class=\"" + cls.trim() + "\"></i>";
    }
    return out;
  }

  function card(style, idx) {
    const demoSound = style.demo.sound;
    return "" +
      '<article class="card style-card" data-style="' + E.esc(style.id) + '" data-family="' + E.esc(style.family) + '">' +
      '<div class="style-top"><span class="idx">' + String(idx + 1).padStart(2, "0") + '</span><span class="style-family">' + E.esc(FAMILY_LABEL[style.family]) + "</span></div>" +
      '<h3 class="style-name">' + E.esc(style.name) + ' <span class="en">' + E.esc(style.en) + "</span></h3>" +
      '<div class="style-era">' + E.esc(style.era) + " · " + E.esc(style.origin) + "</div>" +
      '<p class="style-summary">' + E.esc(style.summary) + "</p>" +
      '<div class="melody-meta">' + style.tags.map((t) => '<span class="pill">' + E.esc(t) + "</span>").join("") + "</div>" +
      '<div class="style-rhythm" aria-hidden="true">' + rhythmDots(style) + "</div>" +
      '<div class="style-foot">' +
      '<button class="play-round style-play" type="button" data-play-style="' + E.esc(style.id) + '" data-demo-sound="' + E.esc(demoSound) + '" aria-label="试听' + E.esc(demoLabel(style)) + '">' + E.icon("play") + "</button>" +
      '<span class="style-tempo">' + style.bpm + " BPM · " + E.esc(style.meter) + "</span>" +
      '<button class="arrow-link" type="button" data-open-style="' + E.esc(style.id) + '" aria-label="查看' + E.esc(style.name) + '风格详情">' + E.icon("arrow") + "</button>" +
      "</div></article>";
  }

  function matches(style) {
    if (state.family !== "all" && style.family !== state.family) return false;
    const q = state.query.trim().toLowerCase();
    if (!q) return true;
    const hay = [style.name, style.en, style.era, style.origin, style.summary, style.detail]
      .concat(style.tags, style.works)
      .join(" ")
      .toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function renderFilters() {
    if (!filtersEl) return;
    filtersEl.innerHTML = FAMILIES.map(([id, label]) => {
      const n = id === "all" ? STYLES.length : STYLES.filter((s) => s.family === id).length;
      return '<button class="chip' + (state.family === id ? " active" : "") + '" type="button" role="tab" aria-selected="' + (state.family === id) + '" data-family="' + id + '">' + E.esc(label) + " " + n + "</button>";
    }).join("");
  }

  function render() {
    const list = STYLES.filter(matches);
    grid.innerHTML = list.length
      ? list.map((s) => card(s, STYLES.indexOf(s))).join("")
      : '<div class="empty-state"><b>没有找到这种风格</b><span>换一个关键词，或者点「全部」重新看看。</span></div>';
    if (countEl) countEl.textContent = "显示 " + list.length + " / " + STYLES.length + " 种风格";
    renderFilters();
  }

  /* ---------- 播放 ---------- */
  function resetButton(btn) {
    if (!btn) return;
    btn.classList.remove("playing");
    btn.innerHTML = E.icon("play");
    if (btn.dataset) btn.dataset.playingLabel = "";
  }

  function stopPlayback() {
    if (!playerState) return;
    playerState.voices.forEach((v) => { try { v.stop(); } catch (e) {} });
    clearTimeout(playerState.timer);
    resetButton(playerState.btn);
    playerState = null;
  }

  function scheduleDrums(drums, bpm, when) {
    if (!drums || !AE || !AE.drum) return;
    const step = 60 / bpm / 4;
    for (let bar = 0; bar < 2; bar++) {
      (drums.kick || []).forEach((s) => AE.drum("kick", when + (bar * 16 + s) * step, 0.72));
      (drums.snare || []).forEach((s) => AE.drum("snare", when + (bar * 16 + s) * step, 0.6));
      (drums.hat || []).forEach((s) => AE.drum("hat", when + (bar * 16 + s) * step, 0.34));
    }
  }

  function toggleStyle(id, btn) {
    const style = STYLES.find((s) => s.id === id);
    if (!style) return;
    if (playerState && playerState.id === id) { stopPlayback(); return; }
    stopPlayback();
    if (E.stopPlayer) E.stopPlayer();

    const bpm = style.bpm;
    const handle = E.scheduleComposition(
      { notes: style.demo.notes, bpm: bpm, sound: style.demo.sound },
      { bpm: bpm, sound: style.demo.sound, velocity: 0.85 }
    );
    if (!handle) { E.toast("浏览器暂时无法启动音频"); return; }

    const ctx = AE && AE.unlock ? AE.unlock() : null;
    if (ctx) scheduleDrums(style.drums, bpm, ctx.currentTime + 0.125);

    playerState = {
      id: id,
      voices: handle.voices.slice(),
      btn: btn || null,
      timer: setTimeout(() => {
        const b = playerState && playerState.btn;
        resetButton(b);
        playerState = null;
      }, handle.totalMs + 450)
    };
    if (btn) {
      btn.classList.add("playing");
      btn.innerHTML = E.icon("pause");
      btn.setAttribute("aria-label", "停止试听" + style.name);
    }
    E.toast("正在试听「" + style.name + "」风格乐句");
  }

  /* ---------- 详情弹窗 ---------- */
  function notePreview(style) {
    if (!AE) return "";
    let notes = [];
    try {
      notes = typeof style.demo.notes === "string" ? AE.parseNotes(style.demo.notes) : style.demo.notes;
    } catch (e) { return ""; }
    const seen = [];
    notes.forEach((n) => {
      if (n.midi == null) return;
      const name = AE.midiToName(n.midi);
      if (seen.indexOf(name) < 0) seen.push(name);
    });
    return seen.slice(0, 10).map((n) => '<span class="pill">' + E.esc(n) + "</span>").join("");
  }

  function openStyle(id) {
    const style = STYLES.find((s) => s.id === id);
    if (!style) return;
    if (playerState) stopPlayback();
    if (E.stopPlayer) E.stopPlayer();

    const idx = STYLES.indexOf(style);
    const html = "" +
      '<span class="pill gold">' + E.esc(FAMILY_LABEL[style.family]) + '</span>' +
      '<h2 style="margin-top:12px">' + E.esc(style.name) + ' <span style="font-family:var(--sans);font-size:13px;letter-spacing:.12em;color:var(--muted-2);font-weight:400">' + E.esc(style.en) + "</span></h2>" +
      '<div class="sub">' + E.esc(style.era) + " · " + E.esc(style.origin) + " · " + style.bpm + " BPM · " + E.esc(style.meter) + "</div>" +
      '<div class="modal-grid">' +
      "<div>" +
      "<p>" + E.esc(style.detail) + "</p>" +
      '<div class="player-panel">' +
      '<div class="player-top"><span class="title">风格乐句 · ' + E.esc(style.demo.soundName) + " · 2 小节</span>" +
      '<button class="play-round" type="button" data-play-style="' + E.esc(style.id) + '" aria-label="试听' + E.esc(demoLabel(style)) + '">' + E.icon("play") + "</button></div>" +
      '<div class="melody-meta" style="margin-top:12px">' + notePreview(style) + "</div>" +
      '<div class="style-rhythm" aria-hidden="true">' + rhythmDots(style) + "</div>" +
      '<div class="hero-actions" style="margin-top:16px">' +
      '<a class="btn btn-primary btn-small" href="studio.html?instrument=' + encodeURIComponent(style.demo.sound) + "&amp;name=" + encodeURIComponent(style.demo.soundName) + '">在工坊里用这个音色</a>' +
      '<a class="btn btn-ghost btn-small" href="classics.html?style=' + encodeURIComponent(style.id) + "&amp;melody=" + encodeURIComponent(CLASSIC[style.id]) + '">用这个风格听《' + E.esc(CLASSIC_TITLE[CLASSIC[style.id]]) + "》</a>" +
      '<a class="btn btn-ghost btn-small" href="melodies.html">听更多旋律</a>' +
      "</div></div>" +
      '<div class="tip-box"><b>听法：</b>' + E.esc(style.listen) + "</div>" +
      "</div>" +
      "<div>" +
      '<div class="side-panel"><h4>风格关键词</h4><dl class="fact-list">' +
      style.elements.map((it) => "<div><dt>" + E.esc(it[0]) + "</dt><dd>" + E.esc(it[1]) + "</dd></div>").join("") +
      "</dl></div>" +
      '<div class="side-panel" style="margin-top:16px"><h4>代表作品</h4><ul class="works-list">' +
      style.works.map((w) => "<li>" + E.esc(w) + "</li>").join("") +
      "</ul><div class=\"community-note\" style=\"margin-top:12px\">仅列曲名与作者，作为延伸聆听线索。</div></div>" +
      "</div>" +
      "</div>" +
      '<div class="hero-actions" style="margin-top:26px">' +
      (idx > 0 ? '<button class="btn btn-ghost btn-small" type="button" data-prev-style="' + E.esc(STYLES[idx - 1].id) + '">← ' + E.esc(STYLES[idx - 1].name) + "</button>" : "") +
      (idx < STYLES.length - 1 ? '<button class="btn btn-ghost btn-small" type="button" data-next-style="' + E.esc(STYLES[idx + 1].id) + '">' + E.esc(STYLES[idx + 1].name) + " →</button>" : "") +
      "</div>";

    const cardEl = E.openModal(html, { onClose: stopPlayback });
    cardEl.querySelectorAll("[data-prev-style],[data-next-style]").forEach((b) => {
      b.addEventListener("click", () => {
        stopPlayback();
        openStyle(b.getAttribute("data-prev-style") || b.getAttribute("data-next-style"));
      });
    });
  }

  /* ---------- 事件 ---------- */
  document.addEventListener("click", (e) => {
    const play = e.target.closest("[data-play-style]");
    if (play) {
      e.preventDefault();
      e.stopPropagation();
      toggleStyle(play.getAttribute("data-play-style"), play);
      return;
    }
    const open = e.target.closest("[data-open-style]");
    if (open) {
      e.preventDefault();
      e.stopPropagation();
      openStyle(open.getAttribute("data-open-style"));
    }
  });

  grid.addEventListener("click", (e) => {
    if (e.target.closest("button,a")) return;
    const el = e.target.closest("[data-style]");
    if (el) openStyle(el.getAttribute("data-style"));
  });

  grid.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const el = e.target.closest("[data-style]");
    if (!el) return;
    e.preventDefault();
    openStyle(el.getAttribute("data-style"));
  });

  if (filtersEl) {
    filtersEl.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-family]");
      if (!chip) return;
      state.family = chip.getAttribute("data-family");
      stopPlayback();
      render();
    });
  }

  if (searchEl) {
    searchEl.addEventListener("input", () => {
      state.query = searchEl.value;
      render();
    });
  }

  if (randomBtn) {
    randomBtn.addEventListener("click", () => {
      const style = STYLES[Math.floor(Math.random() * STYLES.length)];
      E.toast("随机到「" + style.name + "」");
      openStyle(style.id);
      const btn = document.querySelector('.modal [data-play-style="' + style.id + '"]');
      toggleStyle(style.id, btn);
    });
  }

  window.addEventListener("pagehide", () => {
    stopPlayback();
    if (E.stopPlayer) E.stopPlayer();
  });

  render();

  const hashId = (location.hash || "").replace("#", "");
  const focusId = new URLSearchParams(location.search).get("focus") || hashId;
  if (focusId && STYLES.some((s) => s.id === focusId)) {
    setTimeout(() => openStyle(focusId), 200);
  }
})();
