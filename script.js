document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '×' : '☰';
  });
  document.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => {
    nav?.classList.remove('open'); toggle?.setAttribute('aria-expanded', 'false');
    if (toggle) toggle.textContent = '☰';
  }));
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const detail = document.getElementById('work-title');
  if (detail) {
    const works = {
      earth: ['Планета Земля', 'Учебная презентация: демонстрация спокойного научного оформления.', 'PLANET<br>EARTH', 'earth'],
      business: ['Бизнес и стратегия', 'Концепт деловой презентации с выразительной типографикой.', 'BRAND<br>STRATEGY', 'brand'],
      design: ['Современный дизайн', 'Творческий концепт с яркой графикой и контрастом.', 'DESIGN<br>MATTERS', 'design']
    };
    const item = works[new URLSearchParams(location.search).get('id')] || works.earth;
    detail.textContent = item[0];
    document.getElementById('work-desc').textContent = item[1];
    const art = document.getElementById('work-art');
    art.innerHTML = `<span>${item[2]}</span><b>✳</b>`;
    art.className = `detail-preview ${item[3]}`;
  }

  const form = document.getElementById('order-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.className = 'form-status';
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.website) return;
    delete data.consent;
    button.disabled = true;
    button.querySelector('span').textContent = 'Отправляем...';
    try {
      const response = await fetch('/api/order', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Не удалось отправить заявку.');
      status.textContent = 'Заявка отправлена! Скоро с тобой свяжутся.';
      status.classList.add('success');
      form.reset();
    } catch (error) {
      status.textContent = error.message.includes('Failed to fetch')
        ? 'Не удалось связаться с сервером. Открой сайт через запущенный сервер, а не как отдельный HTML-файл.'
        : error.message;
      status.classList.add('error');
    } finally {
      button.disabled = false;
      button.querySelector('span').textContent = 'Отправить заявку';
    }
  });
});