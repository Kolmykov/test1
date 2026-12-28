// На тестовой версии не загружаем аналитику даже при согласии.
(function () {
  const box = document.querySelector('.ed-cookie');
  if (!box) return;
  const key = 'sps.preview.cookie.v1';
  try { if (localStorage.getItem(key)) return; } catch (_) {}
  box.hidden = false;
  box.addEventListener('click', (ev) => {
    const btn=ev.target.closest('button');
    if(!btn) return;
    try { localStorage.setItem(key, btn.value); } catch (_) {}
    box.hidden=true;
  });
})();