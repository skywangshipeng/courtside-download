const currentVersion = document.getElementById('current-version');
const releaseList = document.getElementById('release-list');
const statusLine = currentVersion || document.getElementById('history-status');
const publicSite = 'https://skywangshipeng.github.io/courtside-download/';
const iphone = /iPhone/i.test(navigator.userAgent);
const install = document.getElementById('ios-install');
const guide = document.getElementById('udid-guide');
let selected, latest;

function versionLabel({version, build}) {
  return `v${version} · Build ${build}`;
}

function installURL({version, build, manifestURL}) {
  if (manifestURL !== `releases/ios/${version}-build-${build}/manifest.plist`) {
    throw new Error('Unexpected install manifest');
  }
  return 'itms-services://?action=download-manifest&url=' + encodeURIComponent(new URL(manifestURL, publicSite).href);
}

function chooseRelease(release) {
  selected = release;
  document.getElementById('install-version').textContent = versionLabel(release);
  document.getElementById('current-install').href = installURL(release);
  install.querySelector('.on-phone').hidden = !iphone;
  install.querySelector('.on-computer').hidden = iphone;
  document.getElementById('scan-instruction').textContent = release === latest
    ? '用已登记的 iPhone 扫码，在 Safari 中打开官网安装。'
    : `用已登记的 iPhone 扫码，在官网「历史版本」中选择 v${release.version} 安装。`;
}

function openInstall(release) {
  chooseRelease(release);
  install.showModal();
}

document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => {
    if (button.dataset.open === 'ios-install') openInstall(latest);
    else document.getElementById(button.dataset.open).showModal();
  });
});

document.getElementById('guide-done').onclick = () => guide.close();
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
});

document.querySelectorAll('.copy-url').forEach(button => {
  button.onclick = async () => {
    const link = button.closest('dialog') === install && selected !== latest
      ? publicSite + 'history.html#v' + selected.version : publicSite + '#download';
    try {
      await navigator.clipboard.writeText(link);
      button.textContent = '链接已复制';
      setTimeout(() => { button.textContent = '复制官网链接'; }, 1800);
    } catch {
      window.prompt('复制这个链接，在 iPhone 的 Safari 中打开', link);
    }
  };
});

function element(tag, text, style) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (style) node.className = style;
  return node;
}

function sizeLabel(bytes) {
  return Math.round(bytes / 1048576) + ' MB';
}

function macLink(anchor, release) {
  const url = new URL(release.downloadURL, location.href);
  const root = 'https://github.com/skywangshipeng/courtside-download/releases/download/';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (release.preview
    ? !(local && url.origin === location.origin && release.downloadURL === 'CourtSide-Mac-Intake.zip')
    : url.href !== root + 'macos-' + release.version + '-build-' + release.build + '/CourtSide-Mac-Intake.zip') {
    throw new Error('Unexpected package URL');
  }
  anchor.href = url.href;
  anchor.download = 'CourtSide-Mac-Intake.zip';
  anchor.removeAttribute('aria-disabled');
  anchor.title = 'Mac 版和配套 Skill · ZIP · ' + sizeLabel(release.bytes);
}

function releaseRow(release, newest) {
  const mac = release.platform === 'macos';
  const row = element('li', '', 'release');
  row.id = (mac ? 'mac-v' : 'v') + release.version;
  const header = element('div', '', 'release-head');
  const details = element('div');
  const heading = element('h2', 'v' + release.version);
  if (release.preview) heading.append(element('span', '本地预览'));
  else if (release === newest) heading.append(element('span', '最新版'));
  const date = element('time', release.date.replace(/-/g, '.'));
  date.dateTime = release.date;
  const stamp = element('p', 'Build ' + release.build + '  ·  ');
  stamp.append(date);
  if (mac) stamp.append('  ·  ZIP ' + sizeLabel(release.bytes));
  if (mac && release.unnotarized) stamp.append('  ·  未公证');
  details.append(heading, stamp);
  const action = element(mac ? 'a' : 'button', mac ? '下载 Mac 版 + Skill' : '安装此版本',
    release === newest ? 'primary' : 'secondary');
  action.setAttribute('aria-label', action.textContent + ' · ' + versionLabel(release));
  if (mac) macLink(action,release);
  else {
    action.setAttribute('aria-haspopup','dialog');
    action.onclick = () => openInstall(release);
  }
  header.append(details, action);
  row.append(header);
  const notes = element('ul', '', 'notes');
  notes.id = 'notes-' + row.id;
  for (const note of release.notes || []) {
    const item = element('li');
    if (note.label) item.append(element('strong', note.label));
    item.append(note.text);
    notes.append(item);
  }
  if (notes.children.length) row.append(notes);
  if (notes.children.length > 3) {
    const toggle = element('button', '', 'expand');
    toggle.setAttribute('aria-controls', notes.id);
    function display(full) {
      Array.from(notes.children).forEach((entry, i) => { entry.hidden = !full && i >= 3; });
      toggle.textContent = full ? '收起更新内容 ↑' : `查看全部 ${notes.children.length} 项更新 ↓`;
      toggle.setAttribute('aria-expanded', String(full));
    }
    display(false);
    toggle.onclick = () => display(toggle.getAttribute('aria-expanded') !== 'true');
    row.append(toggle);
  }
  return row;
}

let iosVersions = [], macVersions = [];
function renderHistory() {
  const mac = /^#mac(?:-v[\d.]+)?$/.test(location.hash);
  document.getElementById('return-download').href = mac ? './#mac' : './#iphone';
  const visible = mac ? macVersions : iosVersions;
  document.querySelectorAll('[data-platform]').forEach(link => {
    if (link.dataset.platform === (mac ? 'mac' : 'ios')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.getElementById('history-guide').dataset.open = mac ? 'mac-guide' : 'udid-guide';
  document.getElementById('platform-tip').textContent = mac
    ? '每个版本都附带 Skill，装到 Codex 或 WorkBuddy 后，AI 就能帮你整理比赛。'
    : '每个版本保留最后一次构建。请用已登记的 iPhone 在 Safari 中安装。';
  releaseList.replaceChildren(...visible.map(release => releaseRow(release, visible[0])));
  releaseList.hidden = !visible.length;
  statusLine.hidden = !!visible.length;
  if (!visible.length) statusLine.textContent = '暂无可下载版本。';
  const target = document.getElementById(location.hash.slice(1));
  if (target?.classList.contains('release')) target.scrollIntoView();
}

function unavailable(line, message) {
  line.hidden = false;
  line.textContent = message;
  const retry = element('button', '重试', 'retry');
  retry.onclick = loadReleases;
  line.append(retry);
}

async function loadReleases() {
  statusLine.hidden = false;
  statusLine.textContent = '正在读取版本…';
  const macVersion = document.getElementById('mac-version');
  try {
    const response = await fetch('release-history.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('Release history unavailable');
    const releases = await response.json();
    iosVersions = releases.filter(r => r.platform === 'ios' && r.manifestURL);
    macVersions = releases.filter(r => r.platform === 'macos' && r.downloadURL);
    iosVersions.forEach(installURL);
    latest = iosVersions[0];
    const mac = macVersions[0];
    if (mac) {
      document.querySelectorAll('[data-mac-download]').forEach(link => macLink(link, mac));
      document.querySelectorAll('[data-signing-notice]').forEach(item => item.hidden = !(mac.preview || mac.unnotarized));
      document.querySelector('#mac-guide .primary').textContent = '下载 Mac 版 + Skill · ' + sizeLabel(mac.bytes);
    } else document.querySelector('#mac-guide .primary').textContent = '暂无可下载版本';
    if (currentVersion) {
      currentVersion.textContent = latest ? 'v' + latest.version : '暂无可安装的版本';
      document.querySelector('[data-open="ios-install"]').disabled = !latest;
      macVersion.textContent = mac ? 'v' + mac.version + (mac.preview ? ' 预览版' : mac.unnotarized ? ' · 未公证' : '') : '暂无可下载版本';
    } else {
      renderHistory();
      window.onhashchange = renderHistory;
    }
  } catch (error) {
    unavailable(statusLine, '暂时无法读取版本。');
    if (macVersion) unavailable(macVersion, '暂时无法读取版本。');
    console.error(error);
  }
}

loadReleases();
