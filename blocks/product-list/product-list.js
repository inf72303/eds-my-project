import {
  fetchProducts,
  getProductCategory,
  getProductPath,
  getProductTitle,
} from '../../scripts/query-index.js';
import { isInWishlist, toggleWishlist } from '../../scripts/wishlist.js';

const PAGE_SIZE = 8;

function createButton(label, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  return button;
}

function createProductItem(product) {
  const item = document.createElement('li');
  item.className = 'product-list-item';

  const wishlistButton = document.createElement('button');
  wishlistButton.type = 'button';
  wishlistButton.className = 'product-list-wishlist';
  const productId = getProductPath(product);
  let wished = isInWishlist(productId);
  wishlistButton.textContent = wished ? '♥' : '♡';
  wishlistButton.setAttribute('aria-label', wished ? 'Remove from wishlist' : 'Add to wishlist');
  wishlistButton.setAttribute('aria-pressed', String(wished));
  wishlistButton.addEventListener('click', () => {
    wished = toggleWishlist({
      id: productId,
      title: getProductTitle(product),
      description: product.description || '',
      image: product.image || '',
      path: productId,
      price: product.price,
    });
    wishlistButton.textContent = wished ? '♥' : '♡';
    wishlistButton.setAttribute('aria-label', wished ? 'Remove from wishlist' : 'Add to wishlist');
    wishlistButton.setAttribute('aria-pressed', String(wished));
  });
  item.append(wishlistButton);

  if (product.image) {
    const image = document.createElement('img');
    image.className = 'product-list-image';
    image.src = product.image;
    image.alt = getProductTitle(product) || 'Product image';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    item.append(image);
  }

  const content = document.createElement('div');
  content.className = 'product-list-content';

  const title = document.createElement('h3');
  title.textContent = getProductTitle(product) || 'Untitled product';

  const description = document.createElement('p');
  description.className = 'product-list-description';
  description.textContent = product.description || '';

  const category = document.createElement('p');
  category.className = 'product-list-category';
  const productCategory = getProductCategory(product);
  category.textContent = productCategory
    ? `Category: ${productCategory}`
    : '';

  content.append(title, description, category);
  item.append(content);

  const detailsLink = document.createElement('a');
  detailsLink.href = getProductPath(product);
  detailsLink.className = 'product-list-checkout';
  detailsLink.textContent = 'View Details';
  item.append(detailsLink);

  return item;
}

export default async function decorate(block) {
  const categoryPath = window.location.pathname.match(/^\/products\/(men|women)(?:\.html)?\/?$/i);
  const selectedCategory = categoryPath
    ? `${categoryPath[1][0].toUpperCase()}${categoryPath[1].slice(1)}`
    : new URLSearchParams(window.location.search).get('productdetails')?.trim() || '';

  block.textContent = '';

  if (selectedCategory) {
    const filterBar = document.createElement('div');
    filterBar.className = 'product-list-filter';
    const heading = document.createElement('h2');
    heading.textContent = selectedCategory;
    const showAll = document.createElement('a');
    showAll.href = categoryPath ? '/productlistpage' : window.location.pathname;
    showAll.textContent = 'Show all';
    filterBar.append(heading, showAll);
    block.append(filterBar);
  }

  const status = document.createElement('p');
  status.className = 'product-list-status';
  status.textContent = 'Loading products…';
  status.setAttribute('role', 'status');

  block.append(status);

  try {
    const products = await fetchProducts();
    const filteredProducts = selectedCategory
      ? products.filter((product) => getProductCategory(product).toLowerCase()
        === selectedCategory.toLowerCase())
      : products;

    status.remove();

    if (filteredProducts.length === 0) {
      status.textContent = selectedCategory
        ? `No products found in "${selectedCategory}".`
        : 'No products are available.';
      block.append(status);
      return;
    }

    const list = document.createElement('ul');
    list.className = 'product-list-items';

    const pagination = document.createElement('nav');
    pagination.className = 'product-list-pagination';
    pagination.setAttribute('aria-label', 'Product pagination');

    const previousButton = createButton(
      'Previous',
      'product-list-previous',
    );

    const pageInformation = document.createElement('span');
    pageInformation.className = 'product-list-page-info';
    pageInformation.setAttribute('aria-live', 'polite');

    const nextButton = createButton(
      'Next',
      'product-list-next',
    );

    pagination.append(
      previousButton,
      pageInformation,
      nextButton,
    );

    let currentPage = 1;
    const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);

    function renderPage() {
      const startIndex = (currentPage - 1) * PAGE_SIZE;
      const endIndex = startIndex + PAGE_SIZE;
      const currentProducts = filteredProducts.slice(startIndex, endIndex);

      list.textContent = '';

      currentProducts.forEach((product) => {
        list.append(createProductItem(product));
      });

      pageInformation.textContent = `Page ${currentPage} of ${totalPages}`;

      previousButton.disabled = currentPage === 1;
      nextButton.disabled = currentPage === totalPages;
    }

    previousButton.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage -= 1;
        renderPage();
        block.scrollIntoView({ behavior: 'smooth' });
      }
    });

    nextButton.addEventListener('click', () => {
      if (currentPage < totalPages) {
        currentPage += 1;
        renderPage();
        block.scrollIntoView({ behavior: 'smooth' });
      }
    });

    block.append(list, pagination);
    renderPage();
  } catch (error) {
    console.error('Unable to load product data:', error);

    status.textContent = 'Unable to load the products. Please try again later.';

    status.classList.add('product-list-error');
  }
}
