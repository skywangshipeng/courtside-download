// Keep the selected product linkable without jumping when the user switches tabs.
(() => {
  const tabs = [...document.querySelectorAll('.platforms [role="tab"]')];
  const historyLink = document.getElementById('all-history');
  function select(id) {
    const mac = ['mac', 'skill', 'mac-panel'].includes(id);
    tabs.forEach(tab => {
      const active = tab.id === (mac ? 'mac' : 'iphone');
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
    historyLink.href = mac ? 'history.html#mac' : 'history.html#ios';
  }
  function fromHash() {
    const id = location.hash.slice(1);
    if (id === 'top') return;
    select(id);
    if (id === 'experience') {
      document.getElementById(id).scrollIntoView({behavior: 'instant'});
    }
  }
  const platforms = document.querySelector('.platforms');
  document.addEventListener('keydown', () => platforms.classList.add('keyboard'));
  document.addEventListener('pointerdown', () => platforms.classList.remove('keyboard'));
  tabs.forEach((tab, i) => {
    tab.onclick = () => {
      if (location.hash !== '#' + tab.id) history.pushState(null, '', '#' + tab.id);
      select(tab.id);
    };
    tab.onkeydown = event => {
      const offset = {ArrowRight: 1, ArrowLeft: -1}[event.key];
      const target = offset ? tabs[(i + offset + tabs.length) % tabs.length]
        : event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[tabs.length-1] : null;
      if (!target) return;
      event.preventDefault();
      target.focus();
      target.click();
    };
  });
  window.addEventListener('hashchange', fromHash);
  fromHash();

  // Fictional records mirror the intake examples. Never access a local library.
  const matches = [
    ['2026.06.21', '周末单打赛', '小组赛 · 第一场', '小林', '4 : 2', '开局落后两局。接发站位往前挪后，连追四局拿下比赛。'],
    ['2026.06.21', '周末单打赛', '小组赛 · 第二场', '阿杰', '2 : 4', '对手频繁上网，我急着打穿越。下次试试挑高球。'],
    ['2025.09.14', '秋季俱乐部赛', '半决赛 · 单打', '小陈', '6 : 4', '四平后坚持打深，等回球变浅再上网，拿下最后两局。']
  ];
  const list = document.getElementById('matches');
  const details = document.getElementById('match-details');
  matches.forEach(([date, event, round, player, score, note]) => {
    const button = document.createElement('button');
    button.setAttribute('aria-controls', 'match-details');
    button.innerHTML = '<small>' + date + '</small><strong>对阵 ' + player + '</strong><span>' + score + '</span>';
    button.onclick = () => {
      for (const item of list.children) item.setAttribute('aria-pressed', String(item === button));
      details.innerHTML = '<div>' + event + ' · ' + round + '</div><p><b>对阵' + player + '</b>　' + note + '</p>';
    };
    list.append(button);
  });
  list.firstElementChild.click();
})();
