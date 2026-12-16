import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const PUBLIC_DIR = path.resolve('public');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf-8'));
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function validateData(site, content) {
  const errors = [];
  if (!site.siteName) errors.push('Не указано siteName в config/site.json');
  if (!site.contacts?.phone) errors.push('Не указан телефон в config/site.json');
  if (!site.legal?.ownerName || !site.legal?.inn) {
    errors.push('Для соблюдения 152-ФЗ укажите ownerName и inn в config/site.json');
  }
  if (!content.hero?.headingMain) errors.push('Не указан заголовок hero.headingMain в content/index.json');
  if (!Array.isArray(content.catalog?.items) || content.catalog.items.length === 0) {
    errors.push('Список позиций content.catalog.items пуст');
  }

  if (errors.length > 0) {
    console.error('❌ Ошибки проверки перед сборкой:\n - ' + errors.join('\n - '));
    process.exit(1);
  }
}

function buildHtml(site, content) {
  const tickerHtml = [...content.ticker, ...content.ticker]
    .map((item) => `<span>• ${escapeHtml(item)}</span>`)
    .join('\n');

  const locations = site.contacts.locations || [];
  const cityButtonsHtml = locations
    .map(
      (loc, idx) =>
        `<button type="button" class="pill-switch ${idx === 0 ? 'is-active' : ''}" data-loc-index="${idx}">${escapeHtml(loc.name)}</button>`
    )
    .join('\n');

  const activeLoc = locations[0] || { address: '', hours: '' };

  const factsHtml = (content.hero.facts || [])
    .map(
      (f) => `
      <div class="fact-item">
        <div class="fact-val">${escapeHtml(f.value)}</div>
        <div class="fact-lbl">${escapeHtml(f.label)}</div>
      </div>`
    )
    .join('\n');

  const promosHtml = (content.promos.items || [])
    .map(
      (p) => `
      <article class="poster-card poster-${escapeHtml(p.tone || 'dark')}" data-promo="${escapeHtml(p.promoCode)} (${escapeHtml(p.title)})">
        <div class="poster-watermark" aria-hidden="true">${escapeHtml(site.monogram)}</div>
        <div class="poster-top">
          <span class="poster-brand">${escapeHtml(site.siteName)}</span>
          <span class="poster-badge">${escapeHtml(p.badge)}</span>
        </div>
        <div class="poster-body">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.details)}</p>
        </div>
        <div class="poster-footer">
          <span class="poster-code">Промокод: ${escapeHtml(p.promoCode)}</span>
          <span class="poster-arrow">Применить →</span>
        </div>
      </article>`
    )
    .join('\n');

  const categories = ['Все', ...new Set(content.catalog.items.map((i) => i.category).filter(Boolean))];
  const tabsHtml = categories
    .map(
      (cat, i) =>
        `<button type="button" class="tab-btn ${i === 0 ? 'is-active' : ''}" data-filter="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    )
    .join('\n');

  const catalogHtml = content.catalog.items
    .map(
      (item) => `
      <div class="catalog-row" data-category="${escapeHtml(item.category || 'Все')}">
        <div class="row-code">${escapeHtml(item.code || '')}</div>
        <div class="row-main">
          <div class="row-cat">${escapeHtml(item.category || '')}</div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.details)}</p>
        </div>
        <div class="row-side">
          <div class="price-col">
            <span class="row-price">${escapeHtml(item.price)}</span>
            ${item.priceNote ? `<span class="row-note">${escapeHtml(item.priceNote)}</span>` : ''}
          </div>
          <button type="button" class="btn-outline" data-pick="${escapeHtml(item.title)} (${escapeHtml(item.price)})">В заказ</button>
        </div>
      </div>`
    )
    .join('\n');

  const locationsDataJson = escapeHtml(JSON.stringify(locations));

  return `<!DOCTYPE html>
<html lang="${escapeHtml(site.lang || 'ru')}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(content.meta.title)}</title>
  <meta name="description" content="${escapeHtml(content.meta.description)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="./style.css" />
  <style>
    :root {
      --bg: ${escapeHtml(site.theme.bgColor)};
      --surface: ${escapeHtml(site.theme.surfaceColor)};
      --slate: ${escapeHtml(site.theme.slateColor)};
      --accent: ${escapeHtml(site.theme.accentColor)};
      --accent-hover: ${escapeHtml(site.theme.accentHover)};
      --dark: ${escapeHtml(site.theme.darkColor)};
      --text: ${escapeHtml(site.theme.textColor)};
      --muted: ${escapeHtml(site.theme.mutedColor)};
      --border: ${escapeHtml(site.theme.borderColor)};
    }
  </style>
</head>
<body>
  <div class="ticker-bar">
    <div class="ticker-track">${tickerHtml}</div>
  </div>

  <header class="brand-header">
    <div class="container header-grid">
      <nav class="nav-group nav-left">
        <a href="#promos">Акции</a>
        <a href="#catalog">Меню и сеты</a>
      </nav>

      <div class="brand-center">
        <a href="#" class="brand-mark">
          <span class="brand-sub">${escapeHtml(site.siteSubtitle)}</span>
          <span class="brand-title">${escapeHtml(site.siteName)}</span>
          <span class="monogram">${escapeHtml(site.monogram)}</span>
        </a>
        <a class="brand-phone" href="tel:${escapeHtml(site.contacts.phoneRaw)}">${escapeHtml(site.contacts.phone)}</a>
        <div class="city-pills" data-locations="${locationsDataJson}">${cityButtonsHtml}</div>
        <div id="active-location-bar" class="location-caption">${escapeHtml(activeLoc.address)} · ${escapeHtml(activeLoc.hours)}</div>
      </div>

      <nav class="nav-group nav-right">
        <a href="#about">О проекте</a>
        <a href="#contact">Доставка и бронь</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero-section">
      <div class="container">
        <div class="hero-card">
          <span class="kicker">${escapeHtml(content.hero.eyebrow)}</span>
          <h1>
            ${escapeHtml(content.hero.headingMain)}
            <span class="accent-text">${escapeHtml(content.hero.headingAccent)}</span>
          </h1>
          <p class="hero-sub">${escapeHtml(content.hero.subheading)}</p>
          <div class="hero-actions">
            <a href="${escapeHtml(content.hero.ctaLink)}" class="btn-primary">${escapeHtml(content.hero.ctaText)}</a>
            <a href="${escapeHtml(site.contacts.telegram)}" target="_blank" rel="noopener" class="btn-outline">${escapeHtml(content.hero.secondaryText)}</a>
          </div>

          <div class="facts-grid">${factsHtml}</div>
        </div>
      </div>
    </section>

    <section id="promos" class="promos-wrapper">
      <div class="promos-arch">
        <div class="arch-watermark" aria-hidden="true">${escapeHtml(content.promos.watermark)}</div>
        <div class="container arch-head">
          <span class="kicker kicker-light">${escapeHtml(content.promos.eyebrow)}</span>
          <h2>
            ${escapeHtml(content.promos.titleMain)}
            <span class="accent-text">${escapeHtml(content.promos.titleAccent)}</span>
          </h2>
        </div>
      </div>

      <div class="container posters-stage">
        <div class="posters-grid">${promosHtml}</div>
      </div>
    </section>

    <section id="catalog" class="section">
      <div class="container">
        <div class="sec-head">
          <div>
            <span class="kicker">КАТАЛОГ И ПРАЙС</span>
            <h2>${escapeHtml(content.catalog.title)}</h2>
            <p class="sec-sub">${escapeHtml(content.catalog.subtitle)}</p>
          </div>
          <div class="tabs-row">${tabsHtml}</div>
        </div>

        <div class="catalog-table">${catalogHtml}</div>
      </div>
    </section>

    <section id="about" class="section section-sand">
      <div class="container quote-block">
        <span class="kicker">${escapeHtml(content.founder.eyebrow)}</span>
        <blockquote>${escapeHtml(content.founder.quote)}</blockquote>
        <div class="quote-meta">
          <div>
            <strong>${escapeHtml(content.founder.author)}</strong>
            <span> · ${escapeHtml(content.founder.role)}</span>
          </div>
          <a href="${escapeHtml(site.contacts.reviewsUrl)}" target="_blank" rel="noopener" class="reviews-link">
            ★ ${escapeHtml(content.founder.reviewsText)} →
          </a>
        </div>
      </div>
    </section>

    <section id="contact" class="section">
      <div class="container contact-grid">
        <div class="contact-side">
          <span class="kicker">КОНТАКТЫ И ЗАЯВКА</span>
          <h2>${escapeHtml(content.contactSection.title)}</h2>
          <p class="sec-sub">${escapeHtml(content.contactSection.subtitle)}</p>

          <dl class="info-table">
            ${locations
              .map(
                (loc) => `
              <div>
                <dt>${escapeHtml(loc.name)}</dt>
                <dd>${escapeHtml(loc.address)}<br /><span class="muted-small">${escapeHtml(loc.hours)}</span></dd>
              </div>`
              )
              .join('')}
            <div>
              <dt>Телефон</dt>
              <dd><a href="tel:${escapeHtml(site.contacts.phoneRaw)}">${escapeHtml(site.contacts.phone)}</a></dd>
            </div>
            <div>
              <dt>Мессенджеры</dt>
              <dd>
                <a href="${escapeHtml(site.contacts.telegram)}" target="_blank" rel="noopener">Telegram</a> ·
                <a href="${escapeHtml(site.contacts.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>
              </dd>
            </div>
          </dl>
        </div>

        <form id="lead-form" class="order-form" data-key="${escapeHtml(site.form.accessKey)}" data-success="${escapeHtml(site.form.successMessage)}">
          <div id="selected-bar" class="selected-bar" hidden>
            <span>В заявке: <strong id="selected-name"></strong></span>
            <button type="button" id="clear-selected" aria-label="Убрать">×</button>
          </div>
          <label>
            Имя или компания
            <input type="text" name="name" required placeholder="Алексей / ООО «Вектор»" />
          </label>
          <label>
            Телефон или @telegram
            <input type="text" name="contact" required placeholder="+7 (999) 000-00-00" />
          </label>
          <label>
            Состав заказа, локация и время
            <textarea id="form-message" name="message" rows="3" placeholder="Например: Тверская, сет на 6 персон к 10:30"></textarea>
          </label>
          <label class="consent-row">
            <input type="checkbox" required checked />
            <span>Согласен на <a href="./privacy.html">обработку персональных данных</a> (152-ФЗ)</span>
          </label>
          <button type="submit" class="btn-primary btn-full">Отправить заявку</button>
          <p id="form-status" class="form-status"></p>
        </form>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <span>© ${new Date().getFullYear()} ${escapeHtml(site.siteName)} · ${escapeHtml(site.legal.ownerName)} (ИНН ${escapeHtml(site.legal.inn)})</span>
      <a href="./privacy.html">Политика конфиденциальности</a>
    </div>
  </footer>

  <div id="cookie-notice" class="cookie-notice" hidden>
    <p>Мы используем обязательные файлы куки для работы сайта. Подробнее — в <a href="./privacy.html">Политике конфиденциальности</a>.</p>
    <div class="cookie-btns">
      <button type="button" id="cookie-ok" class="btn-primary btn-xs">Принять</button>
      <button type="button" id="cookie-no" class="btn-outline btn-xs">Отклонить</button>
    </div>
  </div>

  <script src="./app.js"></script>
</body>
</html>`;
}

function buildPrivacyHtml(site) {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Политика конфиденциальности — ${escapeHtml(site.siteName)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="./style.css" />
</head>
<body>
  <main class="container section" style="max-width: 720px;">
    <p><a href="./index.html" class="btn-outline">← На главную</a></p>
    <h1 style="font-size: 38px; margin: 24px 0 16px;">Политика обработки персональных данных</h1>
    <p>Настоящая политика составлена в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных» и определяет порядок обработки данных оператором: <strong>${escapeHtml(site.legal.ownerName)}</strong> (ИНН ${escapeHtml(site.legal.inn)}).</p>
    <p>Оператор обрабатывает имя, номер телефона и никнейм в мессенджерах исключительно для обратной связи по заявке пользователя. По вопросам удаления данных обращайтесь на <a href="mailto:${escapeHtml(site.legal.email)}">${escapeHtml(site.legal.email)}</a>.</p>
  </main>
</body>
</html>`;
}

function checkLinks(html) {
  const idMatches = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const hrefMatches = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  for (const anchor of hrefMatches) {
    if (!idMatches.includes(anchor)) {
      console.error(`❌ Битая якорная ссылка: #${anchor}`);
      process.exit(1);
    }
  }
}

const site = readJson('config/site.json');
const content = readJson('content/index.json');

validateData(site, content);

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(DIST_DIR, { recursive: true });

const indexHtml = buildHtml(site, content);
checkLinks(indexHtml);

fs.writeFileSync(path.join(DIST_DIR, 'index.html'), indexHtml, 'utf-8');
fs.writeFileSync(path.join(DIST_DIR, 'privacy.html'), buildPrivacyHtml(site), 'utf-8');

for (const file of fs.readdirSync(PUBLIC_DIR)) {
  fs.copyFileSync(path.join(PUBLIC_DIR, file), path.join(DIST_DIR, file));
}

console.log('✅ Сборка успешно завершена в папку dist/');
