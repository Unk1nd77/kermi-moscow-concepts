const tabs = [...document.querySelectorAll('.concept-tab')];
const concepts = [...document.querySelectorAll('.concept')];
const cartCounters = [...document.querySelectorAll('.cart-count')];
const toast = document.querySelector('.toast');
let cartCount = 0;
let toastTimer;

function showConcept(id, updateHash = true) {
  concepts.forEach((concept) => {
    const active = concept.id === id;
    concept.hidden = !active;
    concept.classList.toggle('is-active', active);
  });
  tabs.forEach((tab) => {
    const active = tab.dataset.target === id;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  if (updateHash) history.replaceState(null, '', `#${id}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function notify(title, detail) {
  toast.querySelector('b').textContent = title;
  toast.querySelector('span').textContent = detail;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

tabs.forEach((tab) => tab.addEventListener('click', () => showConcept(tab.dataset.target)));

document.querySelectorAll('.add-cart').forEach((button) => {
  button.addEventListener('click', () => {
    cartCount += 1;
    cartCounters.forEach((counter) => counter.textContent = cartCount);
    const isEstimate = button.textContent.includes('смет');
    button.textContent = isEstimate ? 'Добавлено' : 'В корзине';
    notify(isEstimate ? 'Добавлено в смету' : 'Товар добавлен', `В подборке: ${cartCount}`);
  });
});

document.querySelectorAll('.js-result').forEach((item) => {
  item.addEventListener('click', () => notify('Заявка подготовлена', 'В финальном сайте здесь будет форма или результат подбора'));
});

document.querySelectorAll('.chip, .type-grid button, .mini-tabs button').forEach((button) => {
  button.addEventListener('click', () => {
    const group = button.parentElement;
    group.querySelectorAll('button').forEach((sibling) => sibling.classList.remove('is-active'));
    button.classList.add('is-active');
  });
});

const search = document.querySelector('.product-search');
if (search) {
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    const rows = [...document.querySelectorAll('.product-row')];
    let visible = 0;
    rows.forEach((row) => {
      const matches = row.dataset.product.toLowerCase().includes(query);
      row.classList.toggle('is-hidden', !matches);
      if (matches) visible += 1;
    });
    document.querySelector('.no-results').hidden = visible !== 0;
  });
}

document.querySelector('.reset-filter')?.addEventListener('click', () => {
  document.querySelectorAll('.filter-rail input[type="checkbox"]').forEach((input, index) => input.checked = index === 0);
  document.querySelectorAll('.type-grid').forEach((group) => {
    group.querySelectorAll('button').forEach((button) => button.classList.remove('is-active'));
  });
  if (search) {
    search.value = '';
    search.dispatchEvent(new Event('input'));
  }
  notify('Фильтры сброшены', 'Показаны базовые параметры каталога');
});

const initialConcept = ['concept-1', 'concept-2', 'concept-3'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'concept-1';
showConcept(initialConcept, false);
