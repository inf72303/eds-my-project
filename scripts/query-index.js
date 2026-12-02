export const QUERY_INDEX_PATH = '/query-index.json';

let queryIndexPromise;

async function loadQueryIndex() {
  const response = await fetch(QUERY_INDEX_PATH);
  if (!response.ok) {
    throw new Error(`Query index request failed with status ${response.status}`);
  }

  const json = await response.json();
  if (!Array.isArray(json.data)) {
    throw new TypeError('Query index must contain a data array.');
  }

  return json.data;
}

export function fetchQueryIndex() {
  if (!queryIndexPromise) {
    queryIndexPromise = loadQueryIndex().catch((error) => {
      queryIndexPromise = null;
      throw error;
    });
  }
  return queryIndexPromise;
}

export async function fetchProducts() {
  const records = await fetchQueryIndex();
  return records.filter((product) => getProductPath(product));
}

function getCategoryIndexPath(record) {
  if (typeof record?.path !== 'string') return '';
  return record.path.match(/^\/category\/([a-z0-9-]+)\/?$/i)?.[1] || '';
}

export async function fetchCategories() {
  const records = await fetchQueryIndex();
  return records.filter((record) => getCategoryIndexPath(record));
}

export function getIndexedCategoryName(record) {
  const category = getCategoryIndexPath(record);
  return category
    ? `${category[0].toUpperCase()}${category.slice(1)}`
    : '';
}

export function getProductPath(product) {
  if (typeof product?.path !== 'string' || !product.path.startsWith('/products/')) {
    return '';
  }

  const url = new URL(product.path, 'https://query-index.invalid');
  return url.origin === 'https://query-index.invalid'
    && url.pathname.startsWith('/products/')
    ? url.pathname
    : '';
}

export function getProductTitle(product) {
  return typeof product?.title === 'string'
    ? product.title.split('|')[0].trim()
    : '';
}

export function getProductCategory(product) {
  const path = getProductPath(product);
  const category = path.split('/').filter(Boolean)[1] || '';
  return category
    ? `${category[0].toUpperCase()}${category.slice(1)}`
    : '';
}
