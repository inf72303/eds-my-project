import { fetchOrders } from '../../scripts/orders-api.js';
import { getProfile } from '../../scripts/profile.js';
import { getWishlist, toggleWishlist } from '../../scripts/wishlist.js';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

function createStatus(message, isError = false) {
  const status = document.createElement('p');
  status.className = 'account-details-status';
  status.setAttribute('role', 'status');
  status.textContent = message;
  if (isError) status.classList.add('account-details-error');
  return status;
}

function renderOrders(container, orders) {
  container.replaceChildren();
  if (orders.length === 0) {
    container.append(createStatus('You have no orders yet.'));
    return;
  }

  const list = document.createElement('ul');
  list.className = 'account-orders-list';
  orders.forEach((order) => {
    const item = document.createElement('li');
    item.className = 'account-order';

    const title = document.createElement('h2');
    title.textContent = `Order ${order.orderId}`;
    const date = document.createElement('p');
    date.className = 'account-order-date';
    const placedAt = new Date(order.createdAt);
    date.textContent = Number.isNaN(placedAt.getTime())
      ? 'Date unavailable'
      : `Placed ${placedAt.toLocaleString('en-IN')}`;

    const products = document.createElement('ul');
    products.className = 'account-order-items';
    order.items.forEach((product) => {
      const productItem = document.createElement('li');
      productItem.textContent = `${product.title} × ${product.quantity} — ${formatPrice(product.unitPrice * product.quantity)}`;
      products.append(productItem);
    });

    const total = document.createElement('p');
    total.className = 'account-order-total';
    total.textContent = `Order total: ${formatPrice(order.total)}`;
    item.append(title, date, products, total);
    list.append(item);
  });
  container.append(list);
}

function renderWishlist(container) {
  container.replaceChildren();
  const wishlist = getWishlist();
  if (wishlist.length === 0) {
    container.append(createStatus('Your wishlist is empty.'));
    return;
  }

  const list = document.createElement('ul');
  list.className = 'account-wishlist-list';
  wishlist.forEach((product) => {
    const item = document.createElement('li');
    item.className = 'account-wishlist-item';
    if (product.image) {
      const image = document.createElement('img');
      image.src = product.image;
      image.alt = product.title || 'Product';
      item.append(image);
    }

    const content = document.createElement('div');
    const title = document.createElement('h2');
    title.textContent = product.title;
    content.append(title);
    if (product.price) {
      const price = document.createElement('p');
      price.textContent = formatPrice(product.price);
      content.append(price);
    }

    const actions = document.createElement('div');
    actions.className = 'account-wishlist-actions';
    const viewLink = document.createElement('a');
    viewLink.href = product.path || product.id;
    viewLink.textContent = 'View Product';
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.textContent = 'Remove';
    removeButton.addEventListener('click', () => {
      toggleWishlist(product);
      renderWishlist(container);
    });
    actions.append(viewLink, removeButton);
    item.append(content, actions);
    list.append(item);
  });
  container.append(list);
}

function renderProfile(container) {
  const profile = getProfile();
  const hasProfile = Object.values(profile).some((value) => value);
  container.replaceChildren();
  if (!hasProfile) {
    container.append(createStatus('No profile details saved yet. Add your details during checkout.'));
    return;
  }

  const list = document.createElement('dl');
  list.className = 'account-profile';
  [
    ['Name', profile.name],
    ['Address', profile.address],
    ['Email', profile.email],
    ['Phone', profile.phone],
  ].forEach(([labelText, value]) => {
    const term = document.createElement('dt');
    term.textContent = labelText;
    const description = document.createElement('dd');
    description.textContent = value || 'Not provided';
    list.append(term, description);
  });
  container.append(list);
}

export default function decorate(block) {
  const heading = document.createElement('h1');
  heading.className = 'account-details-title';
  heading.textContent = 'My Account';

  const tabs = document.createElement('div');
  tabs.className = 'account-details-tabs';
  tabs.setAttribute('role', 'tablist');

  const panels = {};
  const tabNames = [
    ['orders', 'My Orders'],
    ['wishlist', 'Wishlist'],
    ['profile', 'My Profile'],
  ];

  tabNames.forEach(([name, label]) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'account-details-tab';
    tab.id = `account-tab-${name}`;
    tab.textContent = label;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `account-panel-${name}`);
    tab.setAttribute('aria-selected', 'false');
    tabs.append(tab);

    const panel = document.createElement('section');
    panel.className = 'account-details-panel';
    panel.id = `account-panel-${name}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.hidden = true;
    panels[name] = panel;

    tab.addEventListener('click', async () => {
      tabNames.forEach(([tabName]) => {
        const tabButton = tabs.querySelector(`#account-tab-${tabName}`);
        const selected = tabName === name;
        tabButton.setAttribute('aria-selected', String(selected));
        panels[tabName].hidden = !selected;
      });

      if (name === 'orders') {
        panel.replaceChildren(createStatus('Loading your orders…'));
        try {
          renderOrders(panel, await fetchOrders());
        } catch (error) {
          console.error('Unable to load orders:', error);
          panel.replaceChildren(createStatus('Unable to load saved orders.', true));
        }
      } else if (name === 'wishlist') {
        renderWishlist(panel);
      } else {
        renderProfile(panel);
      }
    });

  });

  block.replaceChildren(heading, tabs, ...Object.values(panels));
  tabs.firstElementChild?.click();
}
