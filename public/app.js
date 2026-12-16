// Переключение локаций в шапке
const cityPills = document.querySelector('.city-pills');
const locationCaption = document.getElementById('active-location-bar');
const messageField = document.getElementById('form-message');

if (cityPills && locationCaption) {
  const locations = JSON.parse(cityPills.dataset.locations || '[]');
  cityPills.querySelectorAll('.pill-switch').forEach((btn) => {
    btn.addEventListener('click', () => {
      cityPills.querySelectorAll('.pill-switch').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const loc = locations[Number(btn.dataset.locIndex)];
      if (loc) {
        locationCaption.textContent = `${loc.address} · ${loc.hours}`;
      }
    });
  });
}

// Подстановка позиции или акции в форму
const selectedBar = document.getElementById('selected-bar');
const selectedName = document.getElementById('selected-name');
const clearBtn = document.getElementById('clear-selected');

function applyToOrder(label) {
  if (selectedBar && selectedName) {
    selectedName.textContent = label;
    selectedBar.hidden = false;
  }
  if (messageField && !messageField.value.includes(label)) {
    messageField.value = `${messageField.value}${label}. `.trim();
  }
  document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
}

document.querySelectorAll('[data-pick]').forEach((btn) => {
  btn.addEventListener('click', () => applyToOrder(`Позиция: ${btn.dataset.pick}`));
});

document.querySelectorAll('[data-promo]').forEach((card) => {
  card.addEventListener('click', () => applyToOrder(`Промокод ${card.dataset.promo}`));
});

if (clearBtn && selectedBar) {
  clearBtn.addEventListener('click', () => {
    selectedBar.hidden = true;
    if (messageField) messageField.value = '';
  });
}

// Фильтрация каталога
const tabs = document.querySelectorAll('.tab-btn');
const rows = document.querySelectorAll('.catalog-row');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const filter = tab.dataset.filter;
    tabs.forEach((t) => t.classList.remove('is-active'));
    tab.classList.add('is-active');

    rows.forEach((row) => {
      row.hidden = !(filter === 'Все' || row.dataset.category === filter);
    });
  });
});

// Cookie-плашка
const cookieNotice = document.getElementById('cookie-notice');
if (cookieNotice && !localStorage.getItem('cookieConsent')) {
  cookieNotice.hidden = false;
  document.getElementById('cookie-ok')?.addEventListener('click', () => {
    localStorage.setItem('cookieConsent', 'accepted');
    cookieNotice.hidden = true;
  });
  document.getElementById('cookie-no')?.addEventListener('click', () => {
    localStorage.setItem('cookieConsent', 'declined');
    cookieNotice.hidden = true;
  });
}

// Отправка формы
const form = document.getElementById('lead-form');
const statusEl = document.getElementById('form-status');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const accessKey = form.dataset.key;
    if (!accessKey || accessKey.startsWith('ВСТАВИТЬ')) {
      statusEl.textContent = 'Демо-режим: форма проверена, ключ отправки ещё не подключён.';
      return;
    }
    statusEl.textContent = 'Отправка...';
    const formData = new FormData(form);
    formData.append('access_key', accessKey);
    try {
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        statusEl.textContent = form.dataset.success;
        form.reset();
        if (selectedBar) selectedBar.hidden = true;
      } else {
        statusEl.textContent = 'Ошибка отправки. Позвоните нам по телефону.';
      }
    } catch {
      statusEl.textContent = 'Нет соединения. Напишите нам в Telegram.';
    }
  });
}
