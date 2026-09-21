import fs from 'node:fs/promises';
import path from 'node:path';

const ORIGIN = 'https://kermi-moscow.ru';
const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const DATA_DIR = path.join(DIST, 'data');
const SITEMAPS = [
  'wp-sitemap-posts-post-1.xml',
  'wp-sitemap-posts-page-1.xml',
  'wp-sitemap-posts-product-1.xml',
  'wp-sitemap-taxonomies-category-1.xml',
  'wp-sitemap-taxonomies-post_tag-1.xml',
  'wp-sitemap-taxonomies-product_cat-1.xml',
  'wp-sitemap-taxonomies-product_tag-1.xml',
  'wp-sitemap-taxonomies-pa_dlina-1.xml',
  'wp-sitemap-taxonomies-pa_glubina-1.xml',
  'wp-sitemap-taxonomies-pa_visota-1.xml',
  'wp-sitemap-users-1.xml',
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchOk(url, tries = 3) {
  let lastError;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': 'Kermi Moscow redesign migration audit' },
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response;
    } catch (error) {
      lastError = error;
      await sleep(600 * (attempt + 1));
    }
  }
  throw lastError;
}

async function fetchText(url) {
  return (await fetchOk(url)).text();
}

async function fetchJson(url) {
  return (await fetchOk(url)).json();
}

function decodeEntities(value = '') {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function textOnly(value = '') {
  return decodeEntities(value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}

function rewriteSourceLinks(value = '') {
  return value
    .replaceAll(`href="${ORIGIN}`, 'href="')
    .replaceAll(`href='${ORIGIN}`, "href='")
    .replace(/href=["']https?:\/\/kermi-moscow\.ru(?=\/)/gi, 'href="')
    .replace(/href=(["'])\/wp-content\//gi, `href=$1${ORIGIN}/wp-content/`)
    .replace(/\son[a-z]+=["'][^"']*["']/gi, '');
}

function extractUrls(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decodeEntities(match[1]));
}

function extractTitle(html) {
  const h1 = html.match(/<h1[^>]*class=["'][^"']*entry-title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) return textOnly(h1[1]);
  const title = html.match(/<title>([\s\S]*?)<\/title>/i);
  return title ? textOnly(title[1].split('|')[0].split('–')[0]) : 'Страница';
}

function extractMain(html) {
  const markers = [
    /<main[^>]*id=["']main["'][^>]*>/i,
    /<article[^>]*id=["']post-[^"']+["'][^>]*>/i,
  ];
  let start = -1;
  let endTag = '</main>';
  for (const marker of markers) {
    const match = marker.exec(html);
    if (match) {
      start = match.index + match[0].length;
      endTag = marker.source.startsWith('<main') ? '</main>' : '</article>';
      break;
    }
  }
  if (start < 0) return '';
  const end = html.toLowerCase().indexOf(endTag, start);
  let fragment = html.slice(start, end > start ? end : start + 120000);
  fragment = fragment
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<form\b[^>]*class=["'][^"']*(?:cart|woocommerce)[^"']*["'][^>]*>[\s\S]*?<\/form>/gi, '')
    .replace(/\s(?:src|href)=["']\/\//gi, (match) => `${match.slice(0, -2)}https://`)
    .replaceAll(`href="${ORIGIN}`, 'href="')
    .replaceAll(`href='${ORIGIN}`, "href='")
    .replace(/href=["']https?:\/\/kermi-moscow\.ru(?=\/)/gi, 'href="')
    .replace(/href=(["'])\/wp-content\//gi, `href=$1${ORIGIN}/wp-content/`)
    .replace(/(?:src|data-src)=["']\/(?!\/)/gi, (match) => `${match}${ORIGIN}/`)
    .replace(/\son[a-z]+=["'][^"']*["']/gi, '');
  return fragment.trim();
}

function simplifyProduct(product) {
  return {
    id: product.id,
    name: textOnly(product.name),
    slug: new URL(product.permalink).pathname.split('/').filter(Boolean).at(-1),
    path: new URL(product.permalink).pathname,
    sku: product.sku || '',
    type: product.type,
    shortDescription: rewriteSourceLinks(product.short_description || ''),
    description: rewriteSourceLinks(product.description || ''),
    prices: product.prices,
    categories: (product.categories || []).map(({ id, name, slug }) => ({ id, name, slug })),
    tags: (product.tags || []).map(({ id, name, slug }) => ({ id, name, slug })),
    images: (product.images || []).map(({ id, src, thumbnail, srcset, sizes, name, alt }) => ({ id, src, thumbnail, srcset, sizes, name, alt })),
    attributes: (product.attributes || []).map(({ id, name, taxonomy, has_variations, terms }) => ({ id, name, taxonomy, hasVariations: has_variations, terms })),
    averageRating: product.average_rating,
    reviewCount: product.review_count,
    isPurchasable: product.is_purchasable,
    isInStock: product.is_in_stock,
    lowStockRemaining: product.low_stock_remaining,
    addToCart: product.add_to_cart,
  };
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await mapper(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function shell(title = 'Центр отопления Kermi') {
  const safeTitle = title.replace(/[&<>"']/g, '');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Интернет-магазин радиаторов и отопительного оборудования Kermi"><title>${safeTitle}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/styles.css"></head><body><div id="app"><div class="app-loading"><b>Kermi</b><span>Загружаем каталог…</span></div></div><script src="/app.js"></script></body></html>`;
}

async function writeRoute(route, title) {
  const clean = decodeURIComponent(route.split('?')[0]).replace(/^\/+|\/+$/g, '');
  if (!clean) return;
  const routeDir = path.join(DIST, clean);
  await fs.mkdir(routeDir, { recursive: true });
  await fs.writeFile(path.join(routeDir, 'index.html'), shell(title));
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  const sitemapEntries = {};
  for (const sitemap of SITEMAPS) {
    sitemapEntries[sitemap] = extractUrls(await fetchText(`${ORIGIN}/${sitemap}`));
  }

  const productPages = [];
  for (let page = 1; page <= 13; page += 1) {
    const batch = await fetchJson(`${ORIGIN}/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
    productPages.push(...batch.map(simplifyProduct));
    process.stdout.write(`products ${productPages.length}/1282\n`);
  }

  const categories = await fetchJson(`${ORIGIN}/wp-json/wc/store/v1/products/categories?per_page=100&page=1`);
  const simplifiedCategories = categories.map(({ id, name, slug, description, parent, count, image, permalink }) => ({
    id, name, slug, description, parent, count, image, path: new URL(permalink).pathname,
  }));

  const editorialUrls = [
    ...sitemapEntries['wp-sitemap-posts-post-1.xml'],
    ...sitemapEntries['wp-sitemap-posts-page-1.xml'],
  ].filter((url) => new URL(url).pathname !== '/');

  const contentPages = await mapLimit(editorialUrls, 4, async (url, index) => {
    try {
      const html = await fetchText(url);
      const item = {
        path: new URL(url).pathname,
        type: new URL(url).pathname.match(/^\/\d{4}\//) ? 'post' : 'page',
        title: extractTitle(html),
        html: extractMain(html),
      };
      process.stdout.write(`content ${index + 1}/${editorialUrls.length} ${item.path}\n`);
      return item;
    } catch (error) {
      return { path: new URL(url).pathname, type: 'page', title: new URL(url).pathname, html: '', error: String(error) };
    }
  });

  const routeInventory = [...new Set(Object.values(sitemapEntries).flat().map((url) => new URL(url).pathname))];
  const specialRoutes = ['/cart/', '/checkout/', '/my-account/', '/search/', '/wishlist/'];
  routeInventory.push(...specialRoutes, ...simplifiedCategories.map((item) => item.path));

  const productByPath = new Map(productPages.map((item) => [item.path, item.name]));
  const contentByPath = new Map(contentPages.map((item) => [item.path, item.title]));
  const categoryByPath = new Map(simplifiedCategories.map((item) => [item.path, item.name]));

  await mapLimit([...new Set(routeInventory)], 20, async (route) => {
    await writeRoute(route, productByPath.get(route) || contentByPath.get(route) || categoryByPath.get(route) || 'Центр отопления Kermi');
  });

  for (let page = 2; page <= Math.ceil(productPages.length / 12); page += 1) {
    await writeRoute(`/page/${page}/`, `Каталог — страница ${page}`);
  }
  for (const category of simplifiedCategories) {
    for (let page = 2; page <= Math.ceil(category.count / 12); page += 1) {
      await writeRoute(`${category.path}page/${page}/`, `${category.name} — страница ${page}`);
    }
  }
  const postCount = contentPages.filter((item) => item.type === 'post').length;
  for (let page = 2; page <= Math.ceil(postCount / 10); page += 1) {
    await writeRoute(`/stati/page/${page}/`, `Статьи — страница ${page}`);
  }
  await writeRoute('/2018/03/21/%D1%81chem-kermi-pokorili-evropu/', 'Чем Kermi покорили Европу');

  const catalog = {
    generatedAt: new Date().toISOString(),
    source: ORIGIN,
    products: productPages,
    categories: simplifiedCategories,
  };
  const content = {
    generatedAt: new Date().toISOString(),
    source: ORIGIN,
    pages: contentPages,
    routes: sitemapEntries,
  };

  await fs.writeFile(path.join(DATA_DIR, 'catalog.json'), JSON.stringify(catalog));
  await fs.writeFile(path.join(DATA_DIR, 'content.json'), JSON.stringify(content));
  await fs.writeFile(path.join(DATA_DIR, 'route-inventory.json'), JSON.stringify({
    generatedAt: new Date().toISOString(),
    totalRoutes: new Set(routeInventory).size,
    sitemapCounts: Object.fromEntries(Object.entries(sitemapEntries).map(([key, value]) => [key, value.length])),
    specialRoutes,
  }, null, 2));

  process.stdout.write(`done: ${productPages.length} products, ${simplifiedCategories.length} categories, ${contentPages.length} content pages, ${new Set(routeInventory).size} primary routes\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
