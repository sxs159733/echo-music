/* 回声 Echo · 已发布作品
 *
 * 在创作工坊点「发布到作品墙」，会生成一段可直接粘贴的代码。
 * 把那段代码放进下面数组里，保存并推到 GitHub，作品就会出现在旋律收藏的「作品墙」。
 *
 * 每条作品的格式：
 * {
 *   id: "user-你的名字-时间",          // 必填，全局唯一，建议以 user- 开头
 *   title: "作品名",
 *   author: "署名",
 *   notes: "C4:1 E4:1 G4:2",           // 必填，音名:拍数，R 表示休止
 *   // 也可以写成数组，支持和弦：notes: [{ midi: 60, start: 0, beats: 1 }, ...]
 *   bpm: 92,
 *   sound: "piano",                    // 音色 id，见工坊音色列表
 *   instrumentName: "钢琴",
 *   desc: "一句话介绍",
 *   createdAt: "2026-12-02"
 * }
 *
 * 留空也可以：工坊里保存的本地作品只存在你自己的浏览器里，同样会出现在本页作品墙。
 */
window.USER_COMPOSITIONS = [
  // 把工坊生成的代码粘贴到这里，例如：
  // {
  //   id: "user-demo-001",
  //   title: "第一首小品",
  //   author: "回声访客",
  //   notes: "C4:1 E4:1 G4:1 C5:2 B4:1 G4:2",
  //   bpm: 88,
  //   sound: "piano",
  //   instrumentName: "钢琴",
  //   desc: "在工坊里写下的第一段旋律。",
  //   createdAt: "2026-12-02"
  // }
];
