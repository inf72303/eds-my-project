import {
  clearCart,
  getCart,
  removeFromCart,
  updateCartQuantity,
} from '../../scripts/cart.js';
import { saveOrder } from '../../scripts/orders-api.js';
import { getProfile, saveProfile } from '../../scripts/profile.js';

const PRODUCT_LIST_PAGE = '/productlistpage';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

function createButton(label, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  return button;
}

function createStatus(message, isError = false) {
  const status = document.createElement('p');
  status.className = 'cart-details-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = message;
  if (isError) status.classList.add('cart-details-error');
  return status;
}

function createCartItem(product, quantity, onChange) {
  const item = document.createElement('li');
  item.className = 'cart-details-item';

  if (product.image) {
    const image = document.createElement('img');
    image.className = 'cart-details-image';
    image.src = product.image;
    image.alt = product.title || 'Product image';
    image.loading = 'lazy';
    item.append(image);
  }

  const details = document.createElement('div');
  details.className = 'cart-details-product';

  const title = document.createElement('h2');
  title.textContent = product.title || 'Product';

  const description = document.createElement('p');
  description.className = 'cart-details-description';
  description.textContent = product.description || '';

  const unitPrice = Number(product.price);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new TypeError(`Invalid price for product ${product.id}`);
  }

  const price = document.createElement('p');
  price.className = 'cart-details-unit-price';
  price.textContent = `Unit price: ${formatPrice(unitPrice)}`;

  const lineTotal = document.createElement('p');
  lineTotal.className = 'cart-details-line-total';
  lineTotal.textContent = `Subtotal: ${formatPrice(unitPrice * quantity)}`;

  details.append(title, description, price, lineTotal);

  const actions = document.createElement('div');
  actions.className = 'cart-details-actions';

  const quantityControls = document.createElement('div');
  quantityControls.className = 'cart-details-quantity-controls';

  const decreaseButton = createButton('-', 'cart-details-decrease');
  decreaseButton.setAttribute('aria-label', `Decrease ${product.title} quantity`);
  decreaseButton.disabled = quantity <= 1;
  decreaseButton.addEventListener('click', () => onChange(
    () => updateCartQuantity(product.id, quantity - 1),
  ));

  const quantityValue = document.createElement('span');
  quantityValue.className = 'cart-details-quantity';
  quantityValue.setAttribute('aria-label', `Quantity: ${quantity}`);
  quantityValue.textContent = quantity;

  const increaseButton = createButton('+', 'cart-details-increase');
  increaseButton.setAttribute('aria-label', `Increase ${product.title} quantity`);
  increaseButton.addEventListener('click', () => onChange(
    () => updateCartQuantity(product.id, quantity + 1),
  ));

  quantityControls.append(decreaseButton, quantityValue, increaseButton);

  const removeButton = createButton('Remove', 'cart-details-remove');
  removeButton.addEventListener('click', () => onChange(
    () => removeFromCart(product.id),
  ));

  actions.append(quantityControls, removeButton);
  item.append(details, actions);

  return item;
}

export default function decorate(block) {
  try {
    function renderCart() {
      const cart = getCart();
      const items = cart.map((cartItem) => {
        const price = Number(cartItem.price);
        const product = cartItem.title && Number.isFinite(price) && price >= 0
          ? {
            id: cartItem.id,
            title: cartItem.title,
            description: cartItem.description || '',
            image: cartItem.image || '',
            price,
          }
          : null;
        if (!product) {
          throw new Error(`Cart item ${cartItem.id} is missing its saved product details.`);
        }
        return { product, quantity: Number(cartItem.quantity) };
      });

      const totalQuantity = items.reduce((total, item) => {
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
          throw new TypeError('Cart item quantity must be a positive integer.');
        }
        return total + item.quantity;
      }, 0);

      const itemCount = document.createElement('p');
      itemCount.className = 'cart-details-item-count';
      itemCount.textContent = `${totalQuantity} ${
        totalQuantity === 1 ? 'item' : 'items'
      } · ${items.length} ${items.length === 1 ? 'product' : 'products'}`;

      const heading = document.createElement('h1');
      heading.className = 'cart-details-title';
      heading.textContent = 'Your Cart';

      if (items.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'cart-details-empty';
        const message = document.createElement('p');
        message.textContent = 'Your cart is empty.';
        const continueLink = document.createElement('a');
        continueLink.href = PRODUCT_LIST_PAGE;
        continueLink.className = 'cart-details-continue';
        continueLink.textContent = 'Continue shopping';
        emptyState.append(message, continueLink);
        block.replaceChildren(heading, itemCount, emptyState);
        return;
      }

      const list = document.createElement('ul');
      list.className = 'cart-details-list';

      let totalPrice = 0;
      const renderAfterChange = (change) => {
        try {
          change();
          renderCart();
        } catch (error) {
          console.error('Unable to update cart:', error);
          block.prepend(createStatus(
            'Unable to update your cart. Please try again.',
            true,
          ));
        }
      };

      items.forEach(({ product, quantity }) => {
        totalPrice += Number(product.price) * quantity;
        list.append(createCartItem(product, quantity, renderAfterChange));
      });

      const summary = document.createElement('aside');
      summary.className = 'cart-details-summary';

      const summaryHeading = document.createElement('h2');
      summaryHeading.textContent = 'Order Summary';

      const summaryCount = document.createElement('p');
      summaryCount.textContent = `Items (${totalQuantity})`;

      const total = document.createElement('p');
      total.className = 'cart-details-total';
      total.textContent = `Total: ${formatPrice(totalPrice)}`;

      const orderActions = document.createElement('div');
      orderActions.className = 'cart-details-order-actions';

      const proceedButton = createButton(
        'Proceed to Checkout',
        'cart-details-place-order',
      );

      const checkoutForm = document.createElement('form');
      checkoutForm.className = 'cart-details-checkout-form';
      checkoutForm.hidden = true;
      const profile = getProfile();

      [
        ['name', 'Name', 'text'],
        ['address', 'Address', 'text'],
        ['email', 'Email', 'email'],
        ['phone', 'Phone', 'tel'],
      ].forEach(([fieldName, labelText, type]) => {
        const label = document.createElement('label');
        label.textContent = labelText;
        const input = fieldName === 'address'
          ? document.createElement('textarea')
          : document.createElement('input');
        input.name = fieldName;
        if (input instanceof HTMLInputElement) input.type = type;
        input.required = true;
        input.value = profile[fieldName] || '';
        label.append(input);
        checkoutForm.append(label);
      });

      const placeOrderButton = createButton(
        'Place Order',
        'cart-details-place-order',
      );
      placeOrderButton.type = 'submit';
      checkoutForm.append(placeOrderButton);

      proceedButton.addEventListener('click', () => {
        checkoutForm.hidden = false;
        proceedButton.hidden = true;
        checkoutForm.querySelector('input, textarea')?.focus();
      });

      checkoutForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const formData = new FormData(checkoutForm);
        placeOrderButton.disabled = true;
        try {
          saveProfile({
            name: formData.get('name'),
            address: formData.get('address'),
            email: formData.get('email'),
            phone: formData.get('phone'),
          });
          await saveOrder(items.map(({ product, quantity }) => ({
            productId: String(product.id),
            title: product.title || 'Product',
            image: product.image || '',
            quantity,
            unitPrice: Number(product.price),
          })));
          clearCart();
          renderCart();
          const successMessage = createStatus('Order placed successfully.');
          successMessage.classList.add('cart-details-order-success');
          block.prepend(successMessage);
        } catch (error) {
          console.error('Unable to place order:', error);
          block.prepend(createStatus(
            'Unable to save your order locally. Check browser storage and try again.',
            true,
          ));
          if (placeOrderButton.isConnected) placeOrderButton.disabled = false;
        }
      });

      const cancelOrderButton = createButton(
        'Cancel Order',
        'cart-details-cancel-order',
      );
      cancelOrderButton.addEventListener('click', () => {
        window.location.assign('/');
      });

      orderActions.append(proceedButton, cancelOrderButton);

      const continueLink = document.createElement('a');
      continueLink.href = PRODUCT_LIST_PAGE;
      continueLink.className = 'cart-details-continue';
      continueLink.textContent = 'Continue shopping';

      summary.append(
        summaryHeading,
        summaryCount,
        total,
        orderActions,
        checkoutForm,
        continueLink,
      );

      const layout = document.createElement('div');
      layout.className = 'cart-details-layout';
      layout.append(list, summary);

      block.replaceChildren(heading, itemCount, layout);
    }

    renderCart();
  } catch (error) {
    console.error('Unable to load cart:', error);
    const status = createStatus(
      'Saved cart details are incomplete. Clear the cart and add products again.',
      true,
    );
    const clearButton = createButton('Clear Cart', 'cart-details-clear-cart');
    clearButton.addEventListener('click', () => {
      try {
        clearCart();
        decorate(block);
      } catch (clearError) {
        console.error('Unable to clear cart:', clearError);
        status.textContent = 'Unable to clear your cart. Please try again.';
      }
    });
    block.replaceChildren(status, clearButton);
  }
}
