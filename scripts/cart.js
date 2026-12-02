export const CART_STORAGE_KEY = 'wristmode-cart';

function readCart() {
  const savedCart = localStorage.getItem(CART_STORAGE_KEY);
  if (!savedCart) return [];

  const cart = JSON.parse(savedCart);
  if (!Array.isArray(cart)) {
    throw new TypeError('Saved cart data must be an array.');
  }

  return cart;
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event('cart-updated'));
  return getCartCount();
}

export function getCart() {
  return readCart();
}

export function getCartCount() {
  return readCart().reduce((count, item) => {
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new TypeError('Saved cart item quantity must be a positive integer.');
    }
    return count + quantity;
  }, 0);
}

export function addToCart(product, quantity) {
  if (!product?.id) {
    throw new TypeError('A product ID is required to add an item to the cart.');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new TypeError('Cart quantity must be a positive integer.');
  }

  const cart = readCart();
  const productId = String(product.id);
  const existingItem = cart.find((item) => String(item.id) === productId);
  const price = Number(product.price);
  const productSnapshot = product.title && Number.isFinite(price)
    ? {
      title: product.title,
      description: product.description || '',
      image: product.image || '',
      price,
    }
    : {};

  if (existingItem) {
    const existingQuantity = Number(existingItem.quantity);
    if (!Number.isInteger(existingQuantity) || existingQuantity < 1) {
      throw new TypeError('Saved cart item quantity must be a positive integer.');
    }
    existingItem.quantity = existingQuantity + quantity;
    Object.assign(existingItem, productSnapshot);
  } else {
    cart.push({ id: productId, quantity, ...productSnapshot });
  }

  return saveCart(cart);
}

export function updateCartQuantity(productId, quantity) {
  if (!productId) {
    throw new TypeError('A product ID is required to update cart quantity.');
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new TypeError('Cart quantity must be a positive integer.');
  }

  const cart = readCart();
  const item = cart.find((entry) => String(entry.id) === String(productId));
  if (!item) {
    throw new Error(`Product ${productId} is not in the cart.`);
  }

  item.quantity = quantity;
  return saveCart(cart);
}

export function removeFromCart(productId) {
  if (!productId) {
    throw new TypeError('A product ID is required to remove an item from the cart.');
  }

  const cart = readCart();
  const updatedCart = cart.filter((item) => String(item.id) !== String(productId));
  if (updatedCart.length === cart.length) {
    throw new Error(`Product ${productId} is not in the cart.`);
  }

  return saveCart(updatedCart);
}

export function clearCart() {
  return saveCart([]);
}
