import {
  fetchProducts,
  getProductCategory,
  getProductPath,
  getProductTitle,
} from '../../scripts/query-index.js';

function createStatus(message, isError = false) {
  const status = document.createElement('p');
  status.className = 'product-description-status';
  status.setAttribute('role', isError ? 'alert' : 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = message;
  if (isError) status.classList.add('product-description-error');
  return status;
}

function getRequestedProduct(products, requestedId) {
  return products.find((product) => {
    const path = getProductPath(product);
    return path === requestedId || path.split('/').pop() === requestedId;
  });
}

function renderProduct(product) {
  const layout = document.createElement('div');
  layout.className = 'product-description-layout';

  const imageWrapper = document.createElement('div');
  imageWrapper.className = 'product-description-image';

  if (product.image) {
    const image = document.createElement('img');
    image.src = product.image;
    image.alt = `${getProductTitle(product)} watch`;
    image.addEventListener('error', () => image.remove(), { once: true });
    imageWrapper.append(image);
  }

  const details = document.createElement('div');
  details.className = 'product-description-details';

  const category = document.createElement('p');
  category.className = 'product-description-category';
  category.textContent = getProductCategory(product);

  const title = document.createElement('h1');
  title.className = 'product-description-title';
  title.textContent = getProductTitle(product) || 'Product details';

  const description = document.createElement('p');
  description.className = 'product-description-copy';
  description.textContent = product.description || '';

  const viewProductLink = document.createElement('a');
  viewProductLink.className = 'product-description-view-product';
  viewProductLink.href = getProductPath(product);
  viewProductLink.textContent = 'View product page';

  details.append(category, title, description, viewProductLink);
  layout.append(imageWrapper, details);
  return layout;
}

export default async function decorate(block) {
  const requestedId = new URLSearchParams(window.location.search).get('productid');
  block.replaceChildren(createStatus('Loading product details…'));

  if (!requestedId) {
    block.replaceChildren(createStatus('Select a product to view its details.', true));
    return;
  }

  try {
    const products = await fetchProducts();
    const product = getRequestedProduct(products, requestedId);
    if (!product) {
      block.replaceChildren(createStatus('This product could not be found.', true));
      return;
    }

    block.replaceChildren(renderProduct(product));
  } catch (error) {
    console.error('Unable to load product details:', error);
    block.replaceChildren(createStatus(
      'Unable to load product details. Please try again later.',
      true,
    ));
  }
}
