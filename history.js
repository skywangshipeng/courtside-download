const statusLine = document.getElementById('history-status');
const releaseList = document.getElementById('release-list');
const currentVersion = document.getElementById('current-version');

function showStatus(message) {
  statusLine.textContent = message;
  statusLine.hidden = false;
}

function versionLabel({ version, build }) {
  return `${version}（Build ${build}）`;
}

function installURL(manifestURL) {
  const base = location.protocol === 'https:' ? document.baseURI : 'https://skywangshipeng.github.io/courtside-download/';
  const manifest = new URL(manifestURL, base);
  if (manifest.protocol !== 'https:') throw new Error('Install manifest must use HTTPS');
  return `itms-services://?action=download-manifest&url=${encodeURIComponent(manifest.href)}`;
}

function releaseRow(release) {
  const { date, manifestURL, notes = [] } = release;
  const title = `iPhone 版 ${versionLabel(release)}`;
  const row = document.createElement('li');
  row.className = 'release-item';

  const header = document.createElement('div');
  header.className = 'release-heading';
  const details = document.createElement('div');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const dateLine = document.createElement('p');
  const time = document.createElement('time');
  time.dateTime = date;
  time.textContent = date;
  dateLine.append(time);
  details.append(heading, dateLine);
  header.append(details);

  const install = document.createElement('a');
  install.href = installURL(manifestURL);
  install.className = 'button outline';
  install.textContent = '安装此版本';
  install.setAttribute('aria-label', `${install.textContent} · ${title}`);
  header.append(install);
  row.append(header);

  if (notes.length) {
    const changes = document.createElement('ul');
    changes.className = 'release-notes';
    for (const note of notes) {
      const item = document.createElement('li');
      if (note.label) {
        const label = document.createElement('strong');
        label.textContent = note.label;
        item.append(label, '　');
      }
      item.append(note.text);
      changes.append(item);
    }
    row.append(changes);
  }
  return row;
}

async function loadReleases() {
  try {
    const response = await fetch('release-history.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Unable to load version history');
    const releases = (await response.json()).filter(release => release.platform === 'ios' && release.manifestURL);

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
      showStatus('暂无 iOS 历史版本。');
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
