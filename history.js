const statusLine = document.getElementById('history-status');
const releaseList = document.getElementById('release-list');
const currentVersion = document.getElementById('current-version');

function showStatus(message) {
  statusLine.textContent = message;
  statusLine.hidden = false;
}

function packageURL(value) {
  const url = new URL(value, document.baseURI);
  if (url.protocol === 'https:' || url.origin === location.origin) return url;
  throw new Error('Invalid package URL');
}

function versionLabel({ version, build }) {
  return `${version}（Build ${build}）`;
}

function installURL(manifestURL) {
  const manifest = packageURL(manifestURL);
  if (manifest.protocol !== 'https:') throw new Error('Install manifest must use HTTPS');
  return `itms-services://?action=download-manifest&url=${encodeURIComponent(manifest.href)}`;
}

function releaseRow(release) {
  const { date, downloadURL, manifestURL } = release;
  const title = `iPhone 版 ${versionLabel(release)}`;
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
  download.textContent = '下载 IPA';
  download.setAttribute('aria-label', `${download.textContent} · ${title}`);
  actions.append(download);

  if (manifestURL) {
    const install = document.createElement('a');
    install.href = installURL(manifestURL);
    install.className = 'button primary';
    install.textContent = '安装 iOS 版';
    install.setAttribute('aria-label', `${install.textContent} · ${title}`);
    actions.prepend(install);
  }

  row.append(details, actions);
  return row;
}

async function loadReleases() {
  try {
    const response = await fetch('release-history.json');
    if (!response.ok) throw new Error('Unable to load version history');
    const releases = (await response.json()).filter(release => release.platform === 'ios' && release.downloadURL);
    releases.sort((first, second) =>
      second.date.localeCompare(first.date)
      || (second.publishedAt ?? '').localeCompare(first.publishedAt ?? '')
      || second.version.localeCompare(first.version, 'en', { numeric: true })
      || second.build - first.build
    );

    if (currentVersion) {
      const latest = releases[0];
      if (!latest) {
        currentVersion.textContent = '暂无可下载的 iOS 版本。';
        return;
      }
      if (latest.manifestURL) {
        document.getElementById('current-install').href = installURL(latest.manifestURL);
        document.querySelector('[data-open="ios-install"]').disabled = false;
      }
      currentVersion.textContent = `当前版本：${versionLabel(latest)}`;
    } else if (releases.length === 0) {
      showStatus('暂无可下载的 iOS 历史版本。');
    } else {
      releaseList.replaceChildren(...releases.map(releaseRow));
      releaseList.hidden = false;
    }
  } catch {
    if (currentVersion) {
      currentVersion.textContent = '暂时无法加载当前版本，请刷新重试。';
    } else {
      showStatus('暂时无法加载历史版本，请刷新页面重试。');
    }
  }
}

loadReleases();
