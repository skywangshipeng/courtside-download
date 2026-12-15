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

function releaseRow(release) {
  const row = element('li', '', 'release');
  row.id = 'v' + release.version;
  const header = element('div', '', 'release-head');
  const details = element('div');
  const heading = element('h2', 'v' + release.version);
  if (release === latest) heading.append(element('span', '最新版'));
  const date = element('time', release.date);
  date.dateTime = release.date;
  const stamp = element('p', 'Build ' + release.build + '  ·  ');
  stamp.append(date);
  details.append(heading, stamp);
  const action = element('button', '安装此版本', release === latest ? 'primary' : 'secondary');
  action.setAttribute('aria-label', '安装此版本 · ' + versionLabel(release));
  action.setAttribute('aria-haspopup', 'dialog');
  action.onclick = () => openInstall(release);
  header.append(details, action);
  row.append(header);
  const notes = element('ul', '', 'notes');
  notes.id = 'notes-' + release.version;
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

async function loadReleases() {
  statusLine.hidden = false;
  statusLine.textContent = '正在读取版本…';
  try {
    const response = await fetch('release-history.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('Release history unavailable');
    const releases = (await response.json()).filter(r => r.platform === 'ios' && r.manifestURL);
    if (!releases.length) {
      statusLine.textContent = '暂无可安装的版本';
      return;
    }
    releases.forEach(installURL);
    latest = releases[0];
    if (currentVersion) {
      chooseRelease(latest);
      currentVersion.textContent = versionLabel(latest);
      document.getElementById('updates').hidden = false;
      document.querySelector('[data-open="ios-install"]').disabled = false;
    } else {
      releaseList.replaceChildren(...releases.map(releaseRow));
      releaseList.hidden = false;
      statusLine.hidden = true;
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  } catch {
    statusLine.textContent = '暂时无法读取版本。';
    const retry = element('button', '重新加载', 'retry');
    retry.onclick = loadReleases;
    statusLine.append(retry);
  }
}
loadReleases();
