// Illustrative conversation only. No chat text, files or personal data leave this page.
const examples = [
  {
    heading: '比赛截图',
    user: '今天打了周末单打赛。这是小程序截图，先帮我建个档。',
    attachments: ['报名页', '签表', '比分'],
    reply: '两场小组赛都记下了，左边是你的比分。',
    card: ['周末单打赛', '小组赛 · 第一场', '对阵 小林', '4 : 2', '小组赛 · 第二场', '对阵 阿杰', '2 : 4']
  },
  {
    heading: '赛后心得',
    user: '第一场开局 0 比 2，接发往前站才慢慢追回来。第二场他老上网，我一着急就打飞。',
    reply: '我把两场的转折分别记下了。',
    card: ['逐场复盘', '对小林　4 : 2', '从 0 : 2 追到 4 : 2。接发站位前移后，我逐渐稳住了。', '', '对阿杰　2 : 4', '对手频繁上网，我急着打穿越，失误偏多。', '']
  },
  {
    heading: '匹配录像',
    user: '录像已放进「_待入库」。第一段是和小林的，第二段是和阿杰的。',
    reply: '两段录像都配好了。你确认后，Mac 会按场次保存并分析回合。',
    card: ['待确认的入库清单', 'IMG_0186.MOV', '小林', '4 : 2', 'IMG_0189.MOV', '阿杰', '2 : 4']
  }
];
const flow = document.getElementById('workflow');
const panel = document.getElementById('conversation');
export function showExample(index = 0) {
  const { user, attachments, reply, card } = examples[index];
  const line = n => `<div class="pair"><strong>${card[n]}</strong><span>${card[n+1]}</span><b>${card[n+2]}</b></div>`;
  panel.innerHTML = `
    <div class="message">${attachments ? '<div class="files">'+attachments.map(item => '<span><i></i>'+item+'</span>').join('')+'</div>' : ''}${user}</div>
    <div class="response">
      <div class="avatar" aria-hidden="true">✦</div>
      <div class="answer"><strong>AI 比赛助手</strong><p>${reply}</p></div>
    </div>
    <div class="score-sheet ${card[3] ? '' : 'prose'}"><div class="sheet-heading">${card[0]}</div>${line(1)}${line(4)}</div>`;
  Array.from(flow.children).forEach((item, n) => item.setAttribute('aria-pressed', String(n === index)));
}
examples.forEach((example, n) => {
  const button = document.createElement('button');
  button.setAttribute('aria-controls', 'conversation');
  button.textContent = example.heading;
  button.onclick = () => showExample(n);
  flow.append(button);
});
