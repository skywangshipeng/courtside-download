const statusLine = document.getElementById('history-status');
const releaseList = document.getElementById('release-list');
const platforms = new Map([['ios', 'iPhone 版'], ['mac', 'Mac 版']]);

function showStatus(message) {
  statusLine.textContent = message;
  statusLine.hidden = false;
}

function packageURL(value) {
  const url = new URL(value, document.baseURI);
  if (url.protocol === 'https:' || url.origin === location.origin) return url;
  throw new Error('Invalid package URL');
}

function releaseRow({ platform, version, build, date, downloadURL, manifestURL }) {
  const title = `${platforms.get(platform)} ${version}（Build ${build}）`;
  const row = document.createElement('li');
  row.className = 'release-item';

  const details = document.createElement('div');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const dateLine = document.createElement('p');
  const time = document.createElement('time');
  time.dateTime = date;
  time.textContent = date;
  dateLine.append(time);
  details.append(heading, dateLine);

  const actions = document.createElement('div');
  actions.className = 'actions';
  const download = document.createElement('a');
  download.href = packageURL(downloadURL).href;
  download.download = '';
  download.className = 'button outline';
  download.textContent = platform === 'ios' ? '下载 IPA' : '下载 DMG';
  download.setAttribute('aria-label', `${download.textContent} · ${title}`);
  actions.append(download);

  if (platform === 'ios' && manifestURL) {
    const manifest = packageURL(manifestURL);
    if (manifest.protocol !== 'https:') throw new Error('Install manifest must use HTTPS');
    const install = document.createElement('a');
    install.href = `itms-services://?action=download-manifest&url=${encodeURIComponent(manifest.href)}`;
    install.className = 'button primary';
    install.textContent = '安装 iOS 版';
    install.setAttribute('aria-label', `${install.textContent} · ${title}`);
    actions.prepend(install);
  }

  row.append(details, actions);
  return row;
}

async function loadHistory(platform) {
  if (!platforms.has(platform)) return;

  const title = platform === 'ios' ? 'iOS 历史版本' : 'Mac 历史版本';
  document.title = `${title} · CourtSide`;
  document.getElementById('history-title').textContent = title;
  document.getElementById('history-options').hidden = true;

  try {
    const response = await fetch('release-history.json');
    if (!response.ok) throw new Error('Unable to load version history');
    const releases = (await response.json()).filter(release => release.platform === platform && release.downloadURL);
    if (releases.length === 0) {
      showStatus(`暂无可下载的 ${title}。`);
      return;
    }
    releases.sort((first, second) => second.date.localeCompare(first.date));
    releaseList.replaceChildren(...releases.map(releaseRow));
    releaseList.hidden = false;
  } catch {
    showStatus('暂时无法加载历史版本，请刷新页面重试。');
  }
}

loadHistory(new URLSearchParams(location.search).get('platform'));
