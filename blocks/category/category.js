import {
  fetchCategories,
  fetchProducts,
  getIndexedCategoryName,
  getProductCategory,
} from '../../scripts/query-index.js';

const DEFAULT_LIST_PAGE = '/productlistpage';

function getUniqueCategories(products, categoryRecords) {
  const categoryImages = new Map(categoryRecords.map((record) => [
    getIndexedCategoryName(record).toLowerCase(),
    typeof record.image === 'string' ? record.image : '',
  ]));
  const categories = new Map();
  products.forEach((product) => {
    const name = getProductCategory(product);
    if (!name) return;
    if (!categories.has(name)) {
      categories.set(name, {
        name,
        image: categoryImages.get(name.toLowerCase()) || '',
        count: 0,
      });
    }
    const category = categories.get(name);
    category.count += 1;
  });
  return [...categories.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export default async function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const listPage = cells
    .map((cell) => cell.textContent.trim())
    .find((text) => text.startsWith('/') && !text.endsWith('.json')) || DEFAULT_LIST_PAGE;

  block.textContent = '';

  const header = document.createElement('div');
  header.className = 'category-header';
  header.innerHTML = `<h2>Browse by Categories</h2>
    <a href="${listPage}">View All <span aria-hidden="true">→</span></a>`;
  block.append(header);

  try {
    const [products, categoryRecords] = await Promise.all([
      fetchProducts(),
      fetchCategories(),
    ]);
    const categories = getUniqueCategories(products, categoryRecords);

    const list = document.createElement('ul');
    list.className = 'category-list';

    categories.forEach(({ name, image, count }) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `/products/${encodeURIComponent(name.toLowerCase())}.html`;

      const picture = document.createElement('div');
      picture.className = 'category-image';
      if (image) {
        const img = document.createElement('img');
        img.src = image;
        img.alt = '';
        img.loading = 'lazy';
        img.addEventListener('error', () => img.remove(), { once: true });
        picture.append(img);
      }

      const text = document.createElement('div');
      text.className = 'category-text';
      text.innerHTML = '<h3></h3><p></p>';
      text.querySelector('h3').textContent = name;
      text.querySelector('p').textContent = `${count} ${count === 1 ? 'product' : 'products'}`;

      const arrow = document.createElement('span');
      arrow.className = 'category-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';

      const footer = document.createElement('div');
      footer.className = 'category-footer';
      footer.append(text, arrow);

      a.append(picture, footer);
      li.append(a);
      list.append(li);
    });

    block.append(list);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Unable to load categories:', error);
    const status = document.createElement('p');
    status.className = 'category-error';
    status.setAttribute('role', 'status');
    status.textContent = 'Unable to load categories. Please try again later.';
    block.append(status);
  }
}
