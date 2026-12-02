export const ORDERS_STORAGE_KEY = 'wristmode-orders';

function validateOrderItem(item) {
  if (!item || typeof item.productId !== 'string' || !item.productId.trim()) {
    throw new TypeError('Each order item must have a product ID.');
  }
  if (typeof item.title !== 'string' || !item.title.trim()) {
    throw new TypeError('Each order item must have a title.');
  }
  if (!Number.isInteger(item.quantity) || item.quantity < 1) {
    throw new TypeError('Each order item must have a positive integer quantity.');
  }
  if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
    throw new TypeError('Each order item must have a valid unit price.');
  }
}

function validateOrder(order) {
  if (
    !order
    || typeof order.orderId !== 'string'
    || !order.orderId
    || typeof order.createdAt !== 'string'
    || !Number.isFinite(order.total)
    || order.total < 0
    || !Array.isArray(order.items)
    || order.items.length === 0
  ) {
    throw new TypeError('Saved order data is invalid.');
  }
  order.items.forEach(validateOrderItem);
}

function readOrders() {
  const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
  if (savedOrders === null) return [];

  const orders = JSON.parse(savedOrders);
  if (!Array.isArray(orders)) {
    throw new TypeError('Saved orders must be an array.');
  }
  orders.forEach(validateOrder);
  return orders;
}

function createOrderId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `WM-${window.crypto.randomUUID()}`;
  }
  return `WM-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function saveOrder(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError('An order must contain at least one item.');
  }

  const orderItems = items.map((item) => {
    validateOrderItem(item);
    return {
      productId: item.productId.trim(),
      title: item.title.trim(),
      image: typeof item.image === 'string' ? item.image : '',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    };
  });
  const total = orderItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  if (!Number.isFinite(total)) {
    throw new TypeError('Order total is invalid.');
  }

  const order = {
    orderId: createOrderId(),
    createdAt: new Date().toISOString(),
    items: orderItems,
    total,
  };
  const orders = readOrders();
  orders.unshift(order);
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  return order;
}

export function fetchOrders() {
  return readOrders();
}
