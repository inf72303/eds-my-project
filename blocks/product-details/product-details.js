import { addToCart } from '../../scripts/cart.js';
import {
  fetchProducts,
  getProductCategory,
  getProductPath,
  getProductTitle,
} from '../../scripts/query-index.js';
import { isInWishlist, toggleWishlist } from '../../scripts/wishlist.js';

let quantityInputId = 0;

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

function readProductDetails(block) {
  const product = {};
  let image = '';

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 2) return;

    const name = cells[0].textContent.trim().toLowerCase();
    const valueCell = cells[1];
    const value = valueCell.textContent.trim();
    if (name) product[name] = value;

    const authoredImage = valueCell.querySelector('img');
    if (authoredImage && !image) image = authoredImage.src;
  });

  const standaloneImage = block.querySelector('img');
  if (!image && standaloneImage) image = standaloneImage.src;

  return { product, image };
}

function createButton(label, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  return button;
}

function createDescription(product) {
  const diameter = product['case diameter'];
  const category = (product.category || 'watch')
    .replace(/^men's?\s+/i, '')
    .replace(/watches$/i, 'watch')
    .toLowerCase();
  const material = product['case material'];
  const dial = product['dial color'];
  const strap = product['strap / bracelet'];
  const description = [
    diameter,
    material ? material.toLowerCase() : '',
    category,
    'with',
    dial ? `${dial.toLowerCase()} dial` : '',
    strap ? `and ${strap.toLowerCase()}` : '',
  ].filter(Boolean);

  return description.join(' ').replace(/\s+/g, ' ');
}

function createSpecifications(product) {
  const excludedFields = new Set([
    'product name',
    'price',
    'availability',
    'sku',
    'gender',
    'category',
    'image',
  ]);
  const specifications = Object.entries(product)
    .filter(([name, value]) => value && !excludedFields.has(name))
    .filter(([name]) => name !== 'product image');

  if (specifications.length === 0) return null;

  const list = document.createElement('dl');
  list.className = 'product-details-specifications';

  specifications.forEach(([name, value]) => {
    const term = document.createElement('dt');
    term.textContent = name.replace(/\b\w/g, (letter) => letter.toUpperCase());

    const description = document.createElement('dd');
    description.textContent = value;
    list.append(term, description);
  });

  return list;
}

function createProductImage(imageUrl, title) {
  const imageWrapper = document.createElement('div');
  imageWrapper.className = 'product-details-image';

  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = title ? `${title} watch` : 'Product image';
    image.addEventListener('error', () => {
      image.remove();
      imageWrapper.classList.add('product-details-image-empty');
      imageWrapper.setAttribute('role', 'img');
      imageWrapper.setAttribute('aria-label', 'Product image unavailable');
    }, { once: true });
    imageWrapper.append(image);
  } else {
    imageWrapper.classList.add('product-details-image-empty');
    imageWrapper.setAttribute('role', 'img');
    imageWrapper.setAttribute('aria-label', 'No product image provided');
  }

  return imageWrapper;
}

function renderProduct(block, product, authoredImage, indexedProduct) {
  const titleText = product['product name'] || getProductTitle(indexedProduct);
  const sku = product.sku || '';
  const price = Number((product.price || '').replace(/[^\d.]/g, ''));

  if (!titleText || !sku || !Number.isFinite(price) || price < 0) {
    console.error('Product details require a product name, SKU, and valid price.');
    const error = document.createElement('p');
    error.className = 'product-details-status product-details-error';
    error.setAttribute('role', 'alert');
    error.textContent = 'Product details are incomplete. Add a product name, SKU, and valid price.';
    block.replaceChildren(error);
    return;
  }

  const layout = document.createElement('div');
  layout.className = 'product-details-layout';
  const imageWrapper = createProductImage(authoredImage || indexedProduct.image || '', titleText);
  const wishlistButton = document.createElement('button');
  wishlistButton.type = 'button';
  wishlistButton.className = 'product-details-wishlist';
  const productId = getProductPath(indexedProduct);
  let wished = isInWishlist(productId);
  wishlistButton.textContent = wished ? '♥' : '♡';
  wishlistButton.setAttribute('aria-label', wished ? 'Remove from wishlist' : 'Add to wishlist');
  wishlistButton.setAttribute('aria-pressed', String(wished));
  wishlistButton.addEventListener('click', () => {
    wished = toggleWishlist({
      id: productId,
      title: titleText,
      description: createDescription(product) || indexedProduct.description || '',
      image: authoredImage || indexedProduct.image || '',
      path: productId,
      price,
    });
    wishlistButton.textContent = wished ? '♥' : '♡';
    wishlistButton.setAttribute('aria-label', wished ? 'Remove from wishlist' : 'Add to wishlist');
    wishlistButton.setAttribute('aria-pressed', String(wished));
  });
  imageWrapper.append(wishlistButton);
  layout.append(imageWrapper);

  const panel = document.createElement('div');
  panel.className = 'product-details-panel';

  const category = document.createElement('p');
  category.className = 'product-details-category';
  category.textContent = product.gender
    || product.category
    || getProductCategory(indexedProduct);

  const title = document.createElement('h1');
  title.className = 'product-details-title';
  title.textContent = titleText;

  const copy = document.createElement('p');
  copy.className = 'product-details-copy';
  const authoredDescription = createDescription(product);
  copy.textContent = product['case diameter'] || product['case material']
    || product['dial color'] || product['strap / bracelet']
    ? authoredDescription
    : indexedProduct.description || authoredDescription;

  const priceText = document.createElement('p');
  priceText.className = 'product-details-price';
  priceText.textContent = `Unit price: ${formatPrice(price)}`;

  const quantityGroup = document.createElement('div');
  quantityGroup.className = 'product-details-quantity';

  const quantityLabel = document.createElement('label');
  quantityInputId += 1;
  quantityLabel.htmlFor = `product-details-quantity-${quantityInputId}`;
  quantityLabel.textContent = 'Quantity';

  const quantityControls = document.createElement('div');
  quantityControls.className = 'product-details-quantity-controls';

  const decreaseButton = createButton('-', 'product-details-decrease');
  decreaseButton.setAttribute('aria-label', 'Decrease quantity');

  const quantityInput = document.createElement('input');
  quantityInput.id = quantityLabel.htmlFor;
  quantityInput.type = 'number';
  quantityInput.min = '1';
  quantityInput.step = '1';
  quantityInput.value = '1';
  quantityInput.inputMode = 'numeric';

  const increaseButton = createButton('+', 'product-details-increase');
  increaseButton.setAttribute('aria-label', 'Increase quantity');

  quantityControls.append(decreaseButton, quantityInput, increaseButton);
  quantityGroup.append(quantityLabel, quantityControls);

  const total = document.createElement('p');
  total.className = 'product-details-total';

  const addButton = createButton('Add to Cart', 'product-details-add');
  const availability = (product.availability || '').toLowerCase();
  if (availability && !availability.includes('in stock')) {
    addButton.disabled = true;
  }

  const status = document.createElement('p');
  status.className = 'product-details-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  function updateTotal() {
    const quantity = Number(quantityInput.value);
    const isValidQuantity = Number.isInteger(quantity) && quantity > 0;
    addButton.disabled = !isValidQuantity
      || (availability !== '' && !availability.includes('in stock'));

    if (isValidQuantity) total.textContent = `Total: ${formatPrice(price * quantity)}`;
  }

  function setQuantity(quantity) {
    quantityInput.value = String(Math.max(1, quantity));
    updateTotal();
  }

  decreaseButton.addEventListener('click', () => {
    setQuantity(Number(quantityInput.value || 1) - 1);
  });
  increaseButton.addEventListener('click', () => {
    setQuantity(Number(quantityInput.value || 1) + 1);
  });
  quantityInput.addEventListener('input', updateTotal);
  quantityInput.addEventListener('change', () => {
    const quantity = Number(quantityInput.value);
    setQuantity(Number.isInteger(quantity) && quantity > 0 ? quantity : 1);
  });
  addButton.addEventListener('click', () => {
    try {
      const quantity = Number(quantityInput.value);
      addToCart({
        id: sku,
        title: titleText,
        description: copy.textContent,
        image: authoredImage || indexedProduct.image || '',
        price,
      }, quantity);
      window.location.assign('/cart');
    } catch (error) {
      console.error('Unable to add product to cart:', error);
      status.textContent = 'Unable to add this product to your cart.';
      status.classList.add('product-details-error');
    }
  });

  const specifications = createSpecifications(product);
  panel.append(category, title, copy, priceText, quantityGroup, total, addButton, status);
  if (specifications) panel.append(specifications);

  layout.append(panel);
  block.replaceChildren(layout);
  updateTotal();
}

export default async function decorate(block) {
  const authored = readProductDetails(block);
  const status = document.createElement('p');
  status.className = 'product-details-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Loading product details…';
  block.replaceChildren(status);

  try {
    const products = await fetchProducts();
    const indexedProduct = products.find(
      (product) => getProductPath(product) === window.location.pathname,
    );
    if (!indexedProduct) {
      throw new Error(`No query-index entry found for ${window.location.pathname}`);
    }

    renderProduct(block, authored.product, authored.image, indexedProduct);
  } catch (error) {
    console.error('Unable to load product details:', error);
    status.textContent = 'Unable to load product details. Please try again later.';
    status.classList.add('product-details-error');
    block.replaceChildren(status);
  }
}
