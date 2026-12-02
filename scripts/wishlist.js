export const WISHLIST_STORAGE_KEY = 'wristmode-wishlist';

function readWishlist() {
  const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
  if (!saved) return [];
  const wishlist = JSON.parse(saved);
  if (!Array.isArray(wishlist)) {
    throw new TypeError('Saved wishlist data must be an array.');
  }
  return wishlist;
}

function saveWishlist(wishlist) {
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  window.dispatchEvent(new Event('wishlist-updated'));
}

export function getWishlist() {
  return readWishlist();
}

export function isInWishlist(productId) {
  return readWishlist().some((item) => String(item.id) === String(productId));
}

export function toggleWishlist(product) {
  if (!product?.id) throw new TypeError('A product ID is required.');
  const wishlist = readWishlist();
  const id = String(product.id);
  const existingIndex = wishlist.findIndex((item) => String(item.id) === id);

  if (existingIndex >= 0) {
    wishlist.splice(existingIndex, 1);
  } else {
    wishlist.push({
      id,
      title: product.title || 'Product',
      description: product.description || '',
      image: product.image || '',
      path: product.path || '',
      price: Number.isFinite(Number(product.price)) ? Number(product.price) : 0,
    });
  }

  saveWishlist(wishlist);
  return existingIndex < 0;
}
