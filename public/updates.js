// Подключается только на GitHub Pages. Восстановленная вкладка может
// показывать старый HTML даже после истечения срока кэша.
(() => {
  const current = document.currentScript.dataset.release;
  let checking = false;
  let editing = false;
  const form = document.querySelector('#form');
  form.addEventListener('input', () => { editing = true; });

  function canRefresh() {
    return !document.hidden && !editing && !document.querySelector('dialog[open]');
  }

  async function check() {
    if (checking || !canRefresh()) return;
    checking = true;
    try {
      const response = await fetch('./version.txt?t=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) return;
      const latest = (await response.text()).trim();
      if (!/^[a-f0-9]{16}$/.test(latest) || latest === current || !canRefresh()) return;
      const url = new URL(location.href);
      // Не зацикливаем переход, если сервер ещё раз прислал старую страницу.
      if (url.searchParams.get('rev') === latest) return;
      url.searchParams.set('rev', latest);
      location.replace(url.href);
    } catch {
      // При потере сети оставляем открытую страницу доступной.
    } finally {
      checking = false;
    }
  }

  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  setInterval(check, 120000);
})();
