const app = document.querySelector('#app');
const state = { catalog: null, content: null, cart: loadCart() };

function loadCart() {
  try { return JSON.parse(localStorage.getItem('kermi-cart') || '{}'); }
  catch { return {}; }
}

function saveCart() {
  localStorage.setItem('kermi-cart', JSON.stringify(state.cart));
  updateCartBadges();
}

function cartCount() {
  return Object.values(state.cart).reduce((total, qty) => total + Number(qty || 0), 0);
}

function updateCartBadges() {
  document.querySelectorAll('.cart-count').forEach((badge) => { badge.textContent = cartCount(); });
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
}

function stripHtml(value = '') {
  const node = document.createElement('div');
  node.innerHTML = value;
  return (node.textContent || '').replace(/\s+/g, ' ').trim();
}

function fmtPrice(prices) {
  const raw = Number(prices?.price || 0);
  const unit = Number(prices?.currency_minor_unit ?? 2);
  if (!raw) return 'По запросу';
  return `${new Intl.NumberFormat('ru-RU').format(raw / (10 ** unit))} ₽`;
}

function productImage(product) {
  return product?.images?.[0]?.src || 'https://kermi-moscow.ru/wp-content/uploads/2017/07/52d8f54b2fa8c-300x237.png';
}

function attribute(product, needle) {
  const found = product?.attributes?.find((item) => item.name.toLowerCase().includes(needle.toLowerCase()) || item.taxonomy?.includes(needle.toLowerCase()));
  return found?.terms?.map((term) => term.name).join(', ') || '—';
}

function normalizePath(value = location.pathname) {
  const clean = value.replace(/\/{2,}/g, '/');
  return clean.endsWith('/') ? clean : `${clean}/`;
}

function pageNumber(pathname = normalizePath()) {
  return Number(pathname.match(/\/page\/(\d+)\/$/)?.[1] || 1);
}

function pathWithoutPage(pathname = normalizePath()) {
  return pathname.replace(/page\/\d+\/$/, '');
}

function toast(title, text) {
  let node = document.querySelector('.toast');
  if (!node) {
    node = document.createElement('div');
    node.className = 'toast';
    node.innerHTML = '<b></b><span></span>';
    document.body.append(node);
  }
  node.querySelector('b').textContent = title;
  node.querySelector('span').textContent = text;
  node.classList.add('is-visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove('is-visible'), 2800);
}

function categoryTree() {
  const roots = state.catalog.categories.filter((item) => !item.parent);
  const byParent = new Map();
  state.catalog.categories.forEach((item) => {
    if (!byParent.has(item.parent)) byParent.set(item.parent, []);
    byParent.get(item.parent).push(item);
  });
  return roots.map((root) => ({ ...root, children: byParent.get(root.id) || [] }));
}

function header() {
  const groups = categoryTree();
  const mega = groups.slice(0, 12).map((group) => `
    <div class="mega-group">
      <b><a href="${group.path}">${escapeHtml(group.name)}</a></b>
      ${group.children.slice(0, 8).map((child) => `<a href="${child.path}">${escapeHtml(child.name)} <small>${child.count}</small></a>`).join('')}
    </div>`).join('');
  return `
    <div class="topbar"><div class="shell"><p>Радиаторы Kermi в Москве и Московской области</p><div class="topbar-links"><a href="/dostavka/">Доставка</a><a href="/montaj/">Монтаж</a><a href="/montazhnikam/">Монтажникам</a><a href="/my-account/">Личный кабинет</a></div></div></div>
    <header class="site-header">
      <div class="header-main shell">
        <a class="brand" href="/"><b>Kermi</b><span>центр отопления</span></a>
        <form class="header-search" action="/search/" method="get"><input type="search" name="s" value="${escapeHtml(new URLSearchParams(location.search).get('s') || '')}" placeholder="Поиск по 1 282 товарам" aria-label="Поиск товаров"><button aria-label="Найти">⌕</button></form>
        <div class="header-contact"><a href="tel:+79854215445">+7 985 421-54-45</a><small>Пн–Пт, 09:00–19:00</small></div>
        <a class="cart-link" href="/cart/"><span>Корзина</span><b class="cart-count">${cartCount()}</b></a>
        <button class="mobile-toggle" aria-label="Открыть меню">☰</button>
      </div>
      <nav class="main-nav" aria-label="Основная навигация"><div class="nav-row shell">
        <div class="nav-catalog"><button type="button">Каталог</button><div class="mega-menu">${mega}</div></div>
        <a href="/product-category/kotly/">Котлы</a>
        <a href="/product-category/bokovoe/">Радиаторы Kermi</a>
        <a href="/2023/06/20/alyuminievye-dizaynerskie-radiatory-silver/">Дизайн-радиаторы</a>
        <a href="/dostavka/">Доставка</a><a href="/montaj/">Монтаж</a><a href="/stati/">Статьи</a><a href="/contacts/">Контакты</a><a href="/teh-info/">Тех. инфо</a>
      </div></nav>
    </header>`;
}

function footer() {
  return `<footer class="site-footer"><div class="footer-main shell">
    <div class="footer-brand"><a class="brand" href="/"><b>Kermi</b><span>центр отопления</span></a><p>Интернет-магазин стальных радиаторов отопления Kermi, котлов и комплектующих.</p></div>
    <div><h3>Каталог</h3><a href="/product-category/bokovoe/">Радиаторы Kermi FKO</a><a href="/product-category/nijnee/">Радиаторы Kermi FTV</a><a href="/product-category/konvektori-kermi/">Конвекторы</a><a href="/product-category/komplekti-kermi/">Комплектующие</a><a href="/product-category/kotly/">Котлы</a></div>
    <div><h3>Покупателям</h3><a href="/dostavka/">Доставка и возврат</a><a href="/montaj/">Монтаж</a><a href="/teh-info/">Техническая информация</a><a href="/stati/">Статьи</a><a href="/policy/">Политика конфиденциальности</a></div>
    <div><h3>Контакты</h3><a href="tel:+79854215445">+7 985 421-54-45</a><a href="tel:+79037708588">+7 903 770-85-88</a><a href="mailto:zakaz@kermi.center">zakaz@kermi.center</a><span>Пн–Пт, 09:00–19:00</span><span>Москва и Московская область</span></div>
  </div><div class="footer-bottom shell"><span>© Центр отопления Kermi</span><span>Ссылки с исходного сайта: <a href="https://vk.com" rel="noopener">VK</a> · <a href="https://www.facebook.com/groups/129901021111317/" rel="noopener">Facebook</a> · <a href="https://twitter.com" rel="noopener">Twitter</a> · <a href="https://instagram.com" rel="noopener">Instagram</a> · <a href="https://plus.google.com" rel="noopener">Google+</a></span></div></footer>`;
}

function breadcrumbs(items = []) {
  return `<nav class="breadcrumbs shell" aria-label="Хлебные крошки"><a href="/">Главная</a>${items.map((item) => `<span>${item.href ? `<a href="${item.href}">${escapeHtml(item.label)}</a>` : escapeHtml(item.label)}</span>`).join('')}</nav>`;
}

function productCard(product) {
  return `<article class="product-card" data-name="${escapeHtml(product.name.toLowerCase())}">
    <span class="product-badge">${product.isInStock ? 'В наличии' : 'Под заказ'}</span>
    <a href="${product.path}"><img loading="lazy" src="${productImage(product)}" alt="${escapeHtml(product.images?.[0]?.alt || product.name)}"></a>
    <small>${escapeHtml(product.categories?.[0]?.name || 'Отопительное оборудование')}</small>
    <h3><a href="${product.path}">${escapeHtml(product.name)}</a></h3>
    <div class="product-specs"><span>Высота<b>${escapeHtml(attribute(product, 'высота'))}</b></span><span>Длина<b>${escapeHtml(attribute(product, 'длина'))}</b></span></div>
    <div class="product-buy"><div><b>${fmtPrice(product.prices)}</b><small>цена с исходного сайта</small></div><button class="add-cart" data-add="${product.id}">В корзину</button></div>
  </article>`;
}

function homePage() {
  const featured = state.catalog.products.slice(0, 8);
  const roots = categoryTree().filter((item) => item.count > 0).slice(0, 8);
  return `
    <main>
      <section class="home-hero"><div class="hero-copy"><span class="eyebrow">Официальный дилер · Москва и МО</span><h1>Радиатор, который точно подойдёт</h1><p>Подберите Kermi по подключению, размеру и теплоотдаче — быстро и без лишних вопросов.</p><div class="hero-actions"><a class="primary" href="#selector">Подобрать радиатор</a><a class="secondary" href="tel:+79854215445">Позвонить специалисту</a></div><ul class="trust-line"><li>Опыт с 1997 года</li><li>Доставка по Москве и МО</li><li>Монтаж под ключ</li></ul></div><div class="hero-product"><img src="https://kermi-moscow.ru/wp-content/uploads/2017/07/52d8f54b2fa8c.png" alt="Стальные панельные радиаторы Kermi"><div class="float-card one"><small>Технология</small><b>therm-x2</b></div><div class="float-card two"><small>Каталог</small><b>1 282 товара</b></div></div></section>
      <section class="selector shell" id="selector"><div class="selector-head"><span class="eyebrow">Подбор за минуту</span><h2>Что вам нужно?</h2></div><form class="selector-grid" id="quick-picker"><fieldset><legend>1. Подключение</legend><div class="option-row"><label><input type="radio" name="connect" value="bokovoe" checked><span>Боковое <small>FKO</small></span></label><label><input type="radio" name="connect" value="nijnee"><span>Нижнее <small>FTV</small></span></label></div></fieldset><fieldset><legend>2. Высота</legend><div class="chip-row"><button type="button" data-picker-height="300">300</button><button type="button" class="is-active" data-picker-height="500">500</button><button type="button" data-picker-height="600">600</button><button type="button" data-picker-height="900">900</button></div><input type="hidden" name="height" value="500"></fieldset><fieldset><legend>3. Площадь помещения</legend><label class="selector-input"><input type="number" name="area" value="18" min="1"><span>м²</span></label></fieldset><button class="primary">Показать модели →</button></form></section>
      <section class="home-categories shell"><div class="section-head"><div><span class="eyebrow">Весь ассортимент сохранён</span><h2>Категории товаров</h2></div><a href="/product-category/bokovoe/">Открыть каталог →</a></div><div class="category-cards">${roots.map((item, index) => `<a class="category-card" href="${item.path}"><i>0${index + 1}</i><h3>${escapeHtml(item.name)}</h3><p>${item.count} товаров и все вложенные разделы</p><span>Перейти →</span></a>`).join('')}</div></section>
      <section class="home-products shell"><div class="section-head"><div><span class="eyebrow">Каталог</span><h2>Популярные позиции</h2></div><a href="/page/2/">Все 1 282 товара →</a></div><div class="product-grid">${featured.map(productCard).join('')}</div></section>
      <section class="service-strip shell"><article><i>01</i><div><h3>Доставка</h3><p>По Москве — 500 ₽, по МО — 40 ₽/км от МКАД. Доставка оптовых заказов — бесплатно.</p></div><a href="/dostavka/">Все условия</a></article><article><i>02</i><div><h3>Монтаж</h3><p>Установка радиатора с прокладкой и подключением труб — от 3 000 ₽.</p></div><a href="/montaj/">Все работы</a></article></section>
      <aside class="legacy-offer shell"><div><small>Предложение с исходного сайта — требует проверки</small><h3>Труба Kermi PE-RT 16×2 для тёплого пола</h3><p>На старом сайте указана сезонная цена 37 ₽. Мы сохранили блок, но перед запуском нужно подтвердить актуальность.</p></div><a class="button ghost" href="/product-category/truba-kermi/">Открыть предложение</a></aside>
      <details class="seo-archive shell"><summary>Материалы с исходной главной страницы</summary><div class="legacy-content"><h2>Радиаторы Kermi</h2><p>Интернет-магазин предлагает стальные радиаторы Kermi therm-x2 Profil и комплектующие к ним. В каталоге представлены модели с боковым и нижним подключением, конвекторы, трубы, фитинги и оборудование для котельных.</p><h2>Стальные отопительные радиаторы Kermi</h2><p>Панельные радиаторы применяются для отопления квартир, частных домов, дач, офисов, гаражей и складских помещений. Технология therm-x2 используется в радиаторах Kermi с 2009 года.</p><h2>Боковое и нижнее подключение</h2><p>Модели FKO подключаются сбоку. Радиаторы FTV с нижним подключением оснащаются термостатическим вентилем, на который устанавливается термоголовка.</p><h2>Цветные радиаторы</h2><p>На исходном сайте описан заказ радиаторов по палитре RAL и самостоятельная перекраска. Информация сохранена полностью на странице «Цветные Kermi».</p><p class="source-note">Этот блок сохранён, чтобы не потерять SEO-материалы исходного сайта. Тексты будут отредактированы только после вашего согласования.</p></div></details>
      <section class="home-about shell"><div><span class="eyebrow">Центр отопления Kermi</span><h2>Комплектуем системы отопления целиком</h2></div><div><p>Профессиональный подбор радиаторов, котлов, труб, фитингов и автоматики. Для застройщиков и монтажников доступен расчёт полной спецификации и выезд инженера на объект.</p><a class="primary" href="/contacts/">Обсудить задачу</a></div></section>
    </main>`;
}

function findCategory(pathname) {
  const clean = pathWithoutPage(pathname);
  return [...state.catalog.categories].sort((a, b) => b.path.length - a.path.length).find((item) => clean === item.path || clean.startsWith(item.path));
}

function categoryBranchIds(category) {
  const ids = new Set([category.id]);
  let foundChild = true;
  while (foundChild) {
    foundChild = false;
    state.catalog.categories.forEach((item) => {
      if (ids.has(item.parent) && !ids.has(item.id)) {
        ids.add(item.id);
        foundChild = true;
      }
    });
  }
  return ids;
}

function productsForArchive(pathname, params) {
  let items = [...state.catalog.products];
  const category = findCategory(pathname);
  if (category) {
    const categoryIds = categoryBranchIds(category);
    items = items.filter((product) => product.categories.some((item) => categoryIds.has(item.id)));
  }
  const tag = pathname.match(/^\/product-tag\/([^/]+)\//)?.[1];
  if (tag) items = items.filter((product) => product.tags.some((item) => item.slug === tag));
  const attributeMatch = pathname.match(/^\/(visota|dlina|glubina)\/([^/]+)\//);
  if (attributeMatch) items = items.filter((product) => product.attributes.some((attr) => attr.taxonomy?.includes(attributeMatch[1]) && attr.terms.some((term) => term.slug === attributeMatch[2])));
  const q = (params.get('q') || params.get('s') || '').trim().toLowerCase();
  if (q) items = items.filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(q));
  const height = params.get('height');
  if (height) items = items.filter((product) => attribute(product, 'высота').includes(height));
  const sort = params.get('sort');
  if (sort === 'price') items.sort((a, b) => Number(a.prices?.price || Infinity) - Number(b.prices?.price || Infinity));
  if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return { items, category, q, height, sort };
}

function pagination(base, current, total) {
  if (total <= 1) return '';
  const pages = [...new Set([1, 2, current - 1, current, current + 1, total - 1, total].filter((n) => n >= 1 && n <= total))];
  let previous = 0;
  return `<nav class="pagination" aria-label="Страницы">${pages.map((number) => {
    const gap = previous && number - previous > 1 ? '<span>…</span>' : '';
    previous = number;
    const href = number === 1 ? base : `${base}page/${number}/`;
    return `${gap}${number === current ? `<span class="current">${number}</span>` : `<a href="${href}${location.search}">${number}</a>`}`;
  }).join('')}</nav>`;
}

function archivePage(pathname) {
  const params = new URLSearchParams(location.search);
  const { items, category, q, height, sort } = productsForArchive(pathname, params);
  const current = pageNumber(pathname);
  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const pageItems = items.slice((current - 1) * perPage, current * perPage);
  const title = category?.name || (q ? `Результаты поиска: ${q}` : 'Каталог товаров');
  const description = category?.description ? stripHtml(category.description).slice(0, 360) : 'Радиаторы, котлы, конвекторы, трубы, фитинги и комплектующие из полного каталога исходного сайта.';
  const base = category?.path || '/';
  const roots = categoryTree();
  return `${breadcrumbs(category ? [{ label: 'Каталог', href: '/page/2/' }, { label: title }] : [{ label: title }])}<main class="shell"><header class="archive-hero"><h1 class="page-title">${escapeHtml(title)}</h1><p class="page-lead">${escapeHtml(description)}</p></header><div class="archive-layout"><aside class="filter-panel is-open"><div class="filter-head"><b>Фильтры</b><button type="button" data-filter-toggle>Свернуть</button></div><div class="filter-body"><form class="filter-search" action="${base}" method="get"><input name="q" value="${escapeHtml(q)}" placeholder="Модель или артикул"><button aria-label="Найти">⌕</button></form><div class="filter-section"><b>Категории</b>${roots.map((item) => `<a class="${category?.id === item.id ? 'is-active' : ''}" href="${item.path}"><span>${escapeHtml(item.name)}</span><em>${item.count}</em></a>`).join('')}</div><div class="filter-section"><b>Высота, мм</b><div class="filter-chips">${['200','300','400','500','600','900'].map((value) => `<button class="${height === value ? 'is-active' : ''}" type="button" data-filter-height="${value}">${value}</button>`).join('')}</div></div><div class="filter-section"><b>Подключение</b><a href="/product-category/bokovoe/">Боковое FKO</a><a href="/product-category/nijnee/">Нижнее FTV</a></div></div></aside><section class="archive-products"><div class="archive-toolbar"><span>Найдено: ${items.length} · страница ${Math.min(current,totalPages)} из ${totalPages}</span><label>Сортировка <select data-sort><option value="" ${!sort?'selected':''}>По умолчанию</option><option value="price" ${sort==='price'?'selected':''}>Сначала дешевле</option><option value="name" ${sort==='name'?'selected':''}>По названию</option></select></label></div>${pageItems.length ? `<div class="product-grid">${pageItems.map(productCard).join('')}</div>${pagination(base, current, totalPages)}` : `<div class="empty-state"><h2>Ничего не найдено</h2><p>Измените параметры или сбросьте фильтр.</p><a class="primary" href="${base}">Сбросить</a></div>`}</section></div>${category?.description ? `<details class="seo-archive"><summary>Описание раздела с исходного сайта</summary><div class="legacy-content">${category.description}</div></details>` : ''}</main>`;
}

function productPage(product) {
  const specs = product.attributes.flatMap((item) => item.terms.map((term) => [item.name, term.name]));
  const category = product.categories[0];
  const related = state.catalog.products.filter((item) => item.id !== product.id && item.categories.some((cat) => cat.id === category?.id)).slice(0, 4);
  return `${breadcrumbs([{ label: category?.name || 'Каталог', href: category ? state.catalog.categories.find((item) => item.slug === category.slug)?.path : '/' }, { label: product.name }])}<main class="product-page shell"><section class="product-main"><div class="product-gallery"><img src="${productImage(product)}" alt="${escapeHtml(product.images?.[0]?.alt || product.name)}"></div><div class="product-summary"><span class="stock">${product.isInStock ? 'В наличии' : 'Под заказ'}</span><h1>${escapeHtml(product.name)}</h1><div class="sku">Артикул: ${escapeHtml(product.sku || 'не указан')}</div><div class="product-price"><b>${fmtPrice(product.prices)}</b><small>Цена перенесена с исходного сайта и требует актуализации</small></div><div class="product-actions"><input class="qty-input" type="number" min="1" value="1" aria-label="Количество"><button class="primary" data-add="${product.id}">В корзину</button></div><div class="summary-features"><div><small>Высота</small><b>${escapeHtml(attribute(product,'высота'))}</b></div><div><small>Длина</small><b>${escapeHtml(attribute(product,'длина'))}</b></div><div><small>Глубина</small><b>${escapeHtml(attribute(product,'глубина'))}</b></div><div><small>Подключение</small><b>${product.name.includes('FTV') ? 'Нижнее' : product.name.includes('FKO') ? 'Боковое' : 'См. описание'}</b></div></div><div class="product-meta">Категории: ${product.categories.map((item) => `<a href="${state.catalog.categories.find((cat) => cat.slug === item.slug)?.path || '#'}">${escapeHtml(item.name)}</a>`).join(', ')}</div></div></section><section class="product-detail"><article class="product-tabs"><h2>Описание</h2>${product.description || product.shortDescription || '<p>Описание будет уточнено.</p>'}${specs.length ? `<h2>Характеристики</h2><table class="spec-table"><tbody>${specs.map(([name,value]) => `<tr><th>${escapeHtml(name)}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</tbody></table>` : ''}<p class="source-note">Содержание карточки перенесено с исходного сайта без сокращений. Перед публикацией цены, наличие и гарантийные формулировки нужно проверить.</p></article><aside class="product-aside"><span class="eyebrow">Помощь инженера</span><h3>Проверим подбор перед заказом</h3><p>Уточним подключение, размеры и необходимую теплоотдачу.</p><a class="primary" href="tel:+79854215445">+7 985 421-54-45</a></aside></section>${related.length ? `<section class="home-products"><div class="section-head"><div><span class="eyebrow">Вам также пригодится</span><h2>Похожие товары</h2></div></div><div class="product-grid">${related.map(productCard).join('')}</div></section>` : ''}</main>`;
}

function articlesPage() {
  const posts = state.content.pages.filter((item) => item.type === 'post').sort((a,b) => b.path.localeCompare(a.path));
  const current = pageNumber();
  const perPage = 10;
  const totalPages = Math.ceil(posts.length / perPage);
  const visible = posts.slice((current - 1) * perPage, current * perPage);
  return `${breadcrumbs([{label:'Статьи'}])}<main class="shell"><header class="page-hero"><h1 class="page-title">Статьи</h1><p class="page-lead">Все ${posts.length} материалов с исходного сайта сохранены. Страница ${current} из ${totalPages}.</p></header><section class="articles-grid">${visible.map((post) => `<a class="article-card" href="${post.path}"><small>${post.path.split('/').filter(Boolean).slice(0,3).reverse().join('.')}</small><h2>${escapeHtml(post.title)}</h2><p>${escapeHtml(stripHtml(post.html).slice(0,145))}…</p><span>Читать →</span></a>`).join('')}</section>${pagination('/stati/', current, totalPages)}</main>`;
}

function editorialPage(page) {
  return `${breadcrumbs([{label:page.title}])}<main class="page-wrap shell"><header class="page-hero"><h1 class="page-title">${escapeHtml(page.title)}</h1></header><div class="content-layout"><article class="legacy-content">${page.html || '<p>Содержимое страницы будет восстановлено из резервной копии исходного сайта.</p>'}<p class="source-note">Страница перенесена с исходного сайта. Содержание не сокращалось.</p></article><aside class="page-aside"><h3>Полезные ссылки</h3><a href="/product-category/bokovoe/">Радиаторы FKO</a><a href="/product-category/nijnee/">Радиаторы FTV</a><a href="/dostavka/">Доставка</a><a href="/montaj/">Монтаж</a><a href="/contacts/">Контакты</a><a href="/stati/">Все статьи</a></aside></div></main>`;
}

function cartPage() {
  const items = Object.entries(state.cart).map(([id, qty]) => ({ product: state.catalog.products.find((item) => item.id === Number(id)), qty: Number(qty) })).filter((item) => item.product);
  const total = items.reduce((sum, item) => sum + (Number(item.product.prices?.price || 0) / (10 ** Number(item.product.prices?.currency_minor_unit ?? 2))) * item.qty, 0);
  if (!items.length) return `${breadcrumbs([{label:'Корзина'}])}<main class="shell page-wrap"><header class="page-hero"><h1 class="page-title">Корзина</h1></header><div class="empty-state"><h2>Корзина пока пуста</h2><p>Весь каталог исходного сайта уже доступен в новом интерфейсе.</p><a class="primary" href="/product-category/bokovoe/">Перейти в каталог</a></div></main>`;
  return `${breadcrumbs([{label:'Корзина'}])}<main class="shell page-wrap"><header class="page-hero"><h1 class="page-title">Корзина</h1></header><div class="cart-layout"><section class="cart-list">${items.map(({product,qty}) => `<article class="cart-row"><img src="${productImage(product)}" alt=""><div><h3><a href="${product.path}">${escapeHtml(product.name)}</a></h3><small>${fmtPrice(product.prices)} за шт.</small></div><input type="number" min="1" value="${qty}" data-cart-qty="${product.id}" aria-label="Количество"><button class="remove-cart" data-remove="${product.id}" aria-label="Удалить">×</button></article>`).join('')}</section><aside class="cart-summary"><h2>Итого</h2><p>${items.length} позиций, ${cartCount()} товаров</p><div class="total-row"><span>Сумма</span><b>${new Intl.NumberFormat('ru-RU').format(total)} ₽</b></div><a class="primary" href="/checkout/">Оформить заказ</a><p class="source-note">Перед оплатой менеджер проверит цены и наличие.</p></aside></div></main>`;
}

function checkoutPage() {
  return `${breadcrumbs([{label:'Корзина',href:'/cart/'},{label:'Оформление заказа'}])}<main class="shell page-wrap"><header class="page-hero"><h1 class="page-title">Оформление заказа</h1><p class="page-lead">Контактные данные и способ получения. Отправка формы в прототипе отключена.</p></header><form class="form-card" data-demo-form><div class="form-grid"><label>Имя<input name="name" required></label><label>Телефон<input name="phone" type="tel" required></label><label class="wide">Электронная почта<input name="email" type="email"></label><label class="wide">Получение<select><option>Доставка по Москве</option><option>Доставка по Московской области</option><option>Доставка транспортной компанией</option><option>Самовывоз — уточнить у менеджера</option></select></label><label class="wide">Адрес или комментарий<textarea name="comment"></textarea></label></div><button class="primary">Подготовить заказ</button></form></main>`;
}

function accountPage() {
  return `${breadcrumbs([{label:'Личный кабинет'}])}<main class="shell page-wrap"><header class="page-hero"><h1 class="page-title">Личный кабинет</h1><p class="page-lead">Функция сохранена из исходного магазина. Реальную авторизацию подключим при переносе WordPress/WooCommerce.</p></header><div class="account-card"><div><h2>Войти</h2><form class="form-card" data-demo-form><label>Email<input type="email" required></label><label>Пароль<input type="password" required></label><button class="primary">Войти</button></form></div><div><h2>Новый покупатель</h2><p>Регистрация позволит видеть историю заказов и быстрее оформлять повторные покупки.</p><div class="notice">В прототипе аккаунты не создаются и данные никуда не отправляются.</div><button class="button dark" data-demo-action>Зарегистрироваться</button></div></div></main>`;
}

function notFoundPage() {
  return `<main class="status-page shell"><div><h1>404</h1><h2>Страница не найдена</h2><p>Возможно, адрес был изменён на исходном сайте.</p><a class="primary" href="/">На главную</a></div></main>`;
}

function renderRoute() {
  const requestedPath = normalizePath();
  const aliases = { '/2018/03/21/%d1%81chem-kermi-pokorili-evropu/': '/2018/03/21/schem-kermi-pokorili-evropu/' };
  const pathname = aliases[requestedPath.toLowerCase()] || requestedPath;
  let content;
  if (pathname === '/') content = homePage();
  else if (pathname === '/cart/') content = cartPage();
  else if (pathname === '/checkout/') content = checkoutPage();
  else if (pathname === '/my-account/') content = accountPage();
  else if (pathname === '/stati/' || pathname.startsWith('/stati/page/') || pathname.startsWith('/author/')) content = articlesPage();
  else if (pathname.startsWith('/product/')) {
    const product = state.catalog.products.find((item) => item.path === pathname);
    content = product ? productPage(product) : notFoundPage();
  } else {
    const page = state.content.pages.find((item) => item.path === pathname);
    const isArchive = pathname.startsWith('/product-category/') || pathname.startsWith('/product-tag/') || pathname.startsWith('/visota/') || pathname.startsWith('/dlina/') || pathname.startsWith('/glubina/') || pathname.startsWith('/page/') || pathname === '/search/';
    content = page ? editorialPage(page) : isArchive ? archivePage(pathname) : notFoundPage();
  }
  app.innerHTML = `${header()}${content}${footer()}<button class="back-top" aria-label="Наверх">↑</button>`;
  bindInteractions();
  updateCartBadges();
}

function bindInteractions() {
  document.querySelector('.mobile-toggle')?.addEventListener('click', () => document.querySelector('.main-nav')?.classList.toggle('is-open'));
  document.querySelector('.nav-catalog>button')?.addEventListener('click', () => document.querySelector('.nav-catalog')?.classList.toggle('is-open'));
  document.querySelectorAll('[data-picker-height]').forEach((button) => button.addEventListener('click', () => {
    document.querySelectorAll('[data-picker-height]').forEach((item) => item.classList.remove('is-active'));
    button.classList.add('is-active');
    document.querySelector('#quick-picker [name="height"]').value = button.dataset.pickerHeight;
  }));
  document.querySelector('#quick-picker')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    location.href = `/product-category/${data.get('connect')}/?height=${data.get('height')}&area=${data.get('area')}`;
  });
  document.querySelectorAll('[data-add]').forEach((button) => button.addEventListener('click', () => {
    const id = button.dataset.add;
    const qty = Number(button.closest('.product-summary')?.querySelector('.qty-input')?.value || 1);
    state.cart[id] = Number(state.cart[id] || 0) + qty;
    saveCart();
    button.textContent = 'Добавлено';
    toast('Товар добавлен', `В корзине: ${cartCount()}`);
  }));
  document.querySelectorAll('[data-remove]').forEach((button) => button.addEventListener('click', () => {
    delete state.cart[button.dataset.remove];
    saveCart();
    renderRoute();
  }));
  document.querySelectorAll('[data-cart-qty]').forEach((input) => input.addEventListener('change', () => {
    state.cart[input.dataset.cartQty] = Math.max(1, Number(input.value || 1));
    saveCart();
    renderRoute();
  }));
  document.querySelector('[data-filter-toggle]')?.addEventListener('click', (event) => {
    const panel = document.querySelector('.filter-panel');
    panel.classList.toggle('is-open');
    event.currentTarget.textContent = panel.classList.contains('is-open') ? 'Свернуть' : 'Развернуть';
  });
  document.querySelectorAll('[data-filter-height]').forEach((button) => button.addEventListener('click', () => {
    const params = new URLSearchParams(location.search);
    if (params.get('height') === button.dataset.filterHeight) params.delete('height'); else params.set('height', button.dataset.filterHeight);
    location.href = `${pathWithoutPage()}?${params}`;
  }));
  document.querySelector('[data-sort]')?.addEventListener('change', (event) => {
    const params = new URLSearchParams(location.search);
    if (event.target.value) params.set('sort', event.target.value); else params.delete('sort');
    location.href = `${pathWithoutPage()}?${params}`;
  });
  document.querySelectorAll('[data-demo-form]').forEach((form) => form.addEventListener('submit', (event) => {
    event.preventDefault();
    toast('Форма работает в режиме прототипа', 'Данные не отправлены. Подключим обработку при переносе магазина.');
  }));
  document.querySelectorAll('[data-demo-action]').forEach((button) => button.addEventListener('click', () => toast('Функция сохранена', 'Подключение к WordPress и базе пользователей — следующий этап.')));
  const backTop = document.querySelector('.back-top');
  window.addEventListener('scroll', () => backTop?.classList.toggle('is-visible', scrollY > 500), { passive: true });
  backTop?.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}

async function init() {
  try {
    const [catalogResponse, contentResponse] = await Promise.all([fetch('/data/catalog.json'), fetch('/data/content.json')]);
    if (!catalogResponse.ok || !contentResponse.ok) throw new Error('Не удалось загрузить данные');
    [state.catalog, state.content] = await Promise.all([catalogResponse.json(), contentResponse.json()]);
    renderRoute();
  } catch (error) {
    app.innerHTML = `<main class="status-page shell"><div><h1>!</h1><h2>Не удалось загрузить каталог</h2><p>${escapeHtml(error.message)}</p><button class="primary" onclick="location.reload()">Попробовать ещё раз</button></div></main>`;
  }
}

init();
