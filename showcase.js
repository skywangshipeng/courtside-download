import { showExample } from "./intake-example.js?v=8";
import { setupFlight } from './flight.js?v=2';

const flight = setupFlight();
const previews = [
  {
    title: '回合剪辑',
    description: '点选回合后，进度条只显示这一段。拖动胶片两端微调起止点，收藏好球，再把集锦存入相册。',
    art: `
      <defs><clipPath id="frame"><rect width="334" height="86" x="53" y="68" rx="10"/></clipPath></defs>
      <g clip-path="url(#frame)">
        ${Array.from({length: 6}, (_, i) => `<svg x="${53+i*56}" y="68" width="55" height="86" viewBox="${i*35} ${290+i*17} 385 602"><image width="1122" height="1402" href="assets/court-editorial.jpg"/></svg>`).join('')}
        <path fill="#05182a99" d="M53 68h57v86H53zM331 68h56v86h-56z"/>
      </g>
      <rect x="110" y="66" width="221" height="90" stroke="#ffda49" stroke-width="3" rx="7" fill="none"/>
      <path d="M116 71v80M325 71v80" stroke="#ffda49" stroke-width="13" />
      <path d="M116 101v20M325 101v20" stroke="#102744" stroke-width="2"/>
      <path stroke="white" stroke-width="2" d="M206 61v100"/>
      <g fill="white" font-size="13"><text x="108" y="182">00:03</text><text x="298" y="182">00:11</text></g>`
  },
  {
    title: '落点分布',
    hasFlight: true,
    description: '在「统计」中点选落点，回看对应击球。回放时点「3D」，可从三个视角查看根据录像估算的飞行轨迹。',
    art: `
      <rect x="56" y="38" width="328" height="164" rx="3" fill="#19689b"/>
      <path d="M56 38h328v164H56zM56 59h328M56 181h328M132 59v122M308 59v122M132 120h176M220 34v172" fill="none" stroke="#fff" stroke-width="1.4"/>
      <path stroke="#ffda49" stroke-width="2" stroke-dasharray="5 5" fill="none" d="M84 77Q215 42 348 150"/>
      <circle cx="84" cy="77" r="5" fill="white"/>
      <circle cx="348" cy="150" r="13" fill="#daff8440" stroke="#daff84"/>
      ${[[348,150],[99,157],[166,146],[120,112],[319,95],[283,81],[358,94],[153,83],[98,171]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#daff84"/>`).join('')}`
  },
  {
    title: '球员统计',
    description: '无需关联球员就能看整场统计。想了解个人表现时，选中自己或队友的画面，关联后分别查看发球、相持和落点。',
    art: `
      <rect fill="#081c39" width="314" height="155" x="63" y="43" rx="20"/>
      <g font-size="14" fill="#b9cde6"><text x="87" y="79">回合数</text><text x="185" y="79">击球数</text><text x="282" y="79">相持均速</text></g>
      <g font-weight="bold" font-size="30" fill="#ffda49"><text x="87" y="119">18</text><text x="185" y="119">76</text><text x="282" y="119">89<tspan font-size="11"> km/h</tspan></text></g>
      ${[9,15,23,11,22,18,14,29,24,16,25,13,12,16,28,33,20,14].map((h,i) => `<rect x="${87+i*15}" y="${173-h}" width="9" height="${h}" fill="${i===15?'#ffda49':'#68b9ff'}" rx="3"/>`).join('')}`
  },
  {
    title: '球包管理',
    description: '为每把球拍记录型号、线径、磅数和穿线日期。换线后可以翻回上次的记录，比较自己的手感。',
    art: `
      <defs><pattern id="strings" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8V0h8" fill="none" stroke="#e6effc" stroke-width="1.3"/></pattern></defs>
      <g transform="translate(141 87) rotate(28)">
        <ellipse rx="38" ry="51" stroke="#ffda49" stroke-width="6" fill="url(#strings)"/>
        <path d="M-20 44 0 86 20 44M0 85v47" stroke="#ffda49" stroke-width="5" fill="none"/><path d="M0 88v45" stroke="#fff" stroke-width="13"/>
      </g>
      <g fill="white" font-size="17"><text x="217" y="87">竖线</text><text x="217" y="132">横线</text><text x="217" y="177">线径</text></g>
      <g fill="#ffda49" font-size="20" font-weight="bold" text-anchor="end"><text x="351" y="87">52 磅</text><text x="351" y="132">50 磅</text><text x="351" y="177">1.25 mm</text></g>`
  }
];

const preview = document.getElementById('preview');
const steps = preview.querySelectorAll('.pager button');
const demo = preview.querySelector('#demo');
const toggleFlight = preview.querySelector('#toggle-flight');
function showFlight(enabled) {
  demo.hidden = enabled;
  toggleFlight.textContent = enabled ? '返回落点图' : '播放 3D 轨迹';
  if (enabled) flight.start();
  else flight.stop();
}
toggleFlight.onclick = () => showFlight(!demo.hidden);

let index = 0;
const macDescriptions = [
  '从整场录像中选中一个回合，拖动胶片两端调整起止位置。在画面上添加字幕，导出单个回合或好球集锦。',
  '回看时对照击球点和落点，也可以切换视角查看根据录像估算的 3D 轨迹，观察球的飞行路线。',
  '把视频和统计放在一起，回看那些长回合。关联球员后，还可以分别查看每个人的击球数据。'
];
const macPreviews = [
  {
    title: 'AI 整理比赛',
    intake: true,
    description: '在 Codex 或 WorkBuddy 里发截图、聊比赛。Mac 版配套的 Skill 会把每场的比分、心得和录像配好。你确认后，Mac 会保存比赛档案，自动分析回合。'
  },
  ...macDescriptions.map((description, i) => ({...previews[i], description}))
];
const intake = preview.querySelector('#intake-demo');
const intakeGuide = preview.querySelector('#intake-guide');
let features = previews;

function showFeature(n) {
  index = (n + features.length) % features.length;
  const feature = features[index];
  showFlight(false);
  toggleFlight.hidden = !feature.hasFlight;
  intake.hidden = intakeGuide.hidden = !feature.intake;
  demo.hidden = !!feature.intake;
  if (feature.intake) showExample();
  else demo.innerHTML = `<svg class="illustration" viewBox="0 0 440 240">${feature.art}</svg>`;
  preview.querySelector('#preview-title').textContent = feature.title;
  preview.querySelector('#feature-description').textContent = feature.description;
  preview.querySelector('.pager span').textContent = `功能示意　${index + 1} / ${features.length}`;
  preview.scrollTop = 0;
}

document.querySelectorAll('[data-feature]').forEach(button => {
  button.setAttribute('aria-haspopup', 'dialog');
  button.onclick = event => {
    event.preventDefault();
    features = button.closest('#mac-panel') ? macPreviews : previews;
    showFeature(Number(button.dataset.feature));
    if (button.hasAttribute('data-flight')) showFlight(true);
    preview.showModal();
  };
});

// Older links to the long-form guide now open the same Mac feature dialog.
function openLinkedFeature() {
  if (location.hash === '#skill') document.getElementById('show-skill').click();
  else if (preview.open) preview.close();
}
window.addEventListener('hashchange', openLinkedFeature);
openLinkedFeature();
preview.onclose = () => {
  flight.stop();
  if (location.hash === '#skill') history.replaceState(null, '', '#mac');
};
steps[0].onclick = () => showFeature(index - 1);
steps[1].onclick = () => showFeature(index + 1);
preview.onkeydown = event => {
  if (event.key === 'ArrowRight') showFeature(index + 1);
  if (event.key === 'ArrowLeft') showFeature(index - 1);
};
