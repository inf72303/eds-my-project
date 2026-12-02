import { getMetadata } from '../../scripts/aem.js';
import { CART_STORAGE_KEY, getCartCount } from '../../scripts/cart.js';
import {
  fetchProducts,
  getProductCategory,
  getProductPath,
  getProductTitle,
} from '../../scripts/query-index.js';
import { loadFragment } from '../fragment/fragment.js';

// media query match that indicates mobile/tablet width
const isDesktop = window.matchMedia('(min-width: 900px)');

function createSearchDialog(searchButton) {
  const dialog = document.createElement('dialog');
  dialog.className = 'nav-search-dialog';
  dialog.setAttribute('aria-labelledby', 'nav-search-title');

  const content = document.createElement('div');
  content.className = 'nav-search-content';

  const heading = document.createElement('div');
  heading.className = 'nav-search-heading';

  const title = document.createElement('h2');
  title.id = 'nav-search-title';
  title.textContent = 'Search watches';

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'nav-search-close';
  closeButton.setAttribute('aria-label', 'Close search');
  closeButton.textContent = '×';
  closeButton.addEventListener('click', () => dialog.close());

  heading.append(title, closeButton);

  const form = document.createElement('form');
  form.className = 'nav-search-form';
  form.setAttribute('role', 'search');
  form.addEventListener('submit', (event) => event.preventDefault());

  const input = document.createElement('input');
  input.type = 'search';
  input.className = 'nav-search-input';
  input.setAttribute('aria-label', 'Search watches');
  input.setAttribute('aria-controls', 'nav-search-results');
  input.placeholder = 'Search by watch name, description, or category';
  form.append(input);

  const status = document.createElement('p');
  status.className = 'nav-search-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Enter a watch name, description, or category.';

  const results = document.createElement('ul');
  results.id = 'nav-search-results';
  results.className = 'nav-search-results';

  content.append(heading, form, status, results);
  dialog.append(content);

  let products = null;
  let productsPromise = null;

  function renderResults() {
    results.replaceChildren();
    const query = input.value.trim().toLocaleLowerCase();
    if (!query) {
      status.textContent = 'Enter a watch name, description, or category.';
      return;
    }
    if (!products) return;

    const searchTerms = query.split(/\s+/);
    const matches = products.filter((product) => {
      if (!product) return false;
      const searchableWords = [
        getProductTitle(product),
        product.description,
        getProductCategory(product),
        product.keywords,
      ]
        .join(' ')
        .toLocaleLowerCase()
        .split(/\W+/);
      return searchTerms.every((term) => searchableWords
        .some((word) => word.startsWith(term)));
    });

    if (matches.length === 0) {
      status.textContent = 'No watches found. Try another search.';
      return;
    }

    status.textContent = `${matches.length} ${
      matches.length === 1 ? 'watch' : 'watches'
    } found.`;

    matches.forEach((product) => {
      const item = document.createElement('li');
      item.className = 'nav-search-result';

      const link = document.createElement('a');
      link.href = getProductPath(product);

      if (product.image) {
        const image = document.createElement('img');
        image.className = 'nav-search-result-image';
        image.src = product.image;
        image.alt = '';
        image.loading = 'lazy';
        image.addEventListener('error', () => image.remove(), { once: true });
        link.append(image);
      }

      const details = document.createElement('span');
      details.className = 'nav-search-result-details';

      const productTitle = document.createElement('span');
      productTitle.className = 'nav-search-result-title';
      productTitle.textContent = getProductTitle(product) || 'Untitled product';
      details.append(productTitle);

      const category = getProductCategory(product);
      if (category || product.description) {
        const description = document.createElement('span');
        description.className = 'nav-search-result-description';
        description.textContent = [
          category,
          product.description,
        ].filter(Boolean).join(' · ');
        details.append(description);
      }

      link.append(details);
      item.append(link);
      results.append(item);
    });
  }

  async function loadProducts() {
    if (!productsPromise) {
      productsPromise = fetchProducts()
        .then((indexedProducts) => {
          products = indexedProducts;
          return products;
        })
        .catch((error) => {
          productsPromise = null;
          throw error;
        });
    }
    return productsPromise;
  }

  async function openSearch() {
    if (!dialog.open) dialog.showModal();
    input.focus();

    if (products) {
      renderResults();
      return;
    }

    status.textContent = 'Loading watches…';
    try {
      await loadProducts();
      if (!input.value.trim()) {
        status.textContent = 'Enter a watch name, description, or category.';
      }
      renderResults();
    } catch (error) {
      console.error('Unable to load watch search data:', error);
      status.textContent = 'Unable to load watches. Please try again.';
    }
  }

  input.addEventListener('input', renderResults);
  dialog.addEventListener('close', () => {
    searchButton.setAttribute('aria-expanded', 'false');
    searchButton.focus();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  searchButton.addEventListener('click', openSearch);
  searchButton.setAttribute('aria-expanded', 'false');

  return dialog;
}

/**
 * Closes the open nav dropdown (desktop) or the nav menu (mobile) on Escape
 * @param {KeyboardEvent} e keydown event
 */
function closeOnEscape(e) {
  if (e.code === 'Escape') {
    const nav = document.getElementById('nav');
    const navSections = nav.querySelector('.nav-sections');
    if (!navSections) return;
    const navSectionExpanded = navSections.querySelector('[aria-expanded="true"]');
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(navSections);
      navSectionExpanded.focus();
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, navSections);
      nav.querySelector('button').focus();
    }
  }
}

/**
 * Closes the open nav dropdown (desktop) or the nav menu (mobile) when focus leaves the nav
 * @param {FocusEvent} e focusout event
 */
function closeOnFocusLost(e) {
  const nav = e.currentTarget;
  if (!nav.contains(e.relatedTarget)) {
    const navSections = nav.querySelector('.nav-sections');
    if (!navSections) return;
    const navSectionExpanded = navSections.querySelector('[aria-expanded="true"]');
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(navSections, false);
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, navSections, false);
    }
  }
}

/**
 * Toggles all nav sections
 * @param {Element} sections The container element
 * @param {Boolean|string} expanded Whether the element should be expanded or collapsed
 */
function toggleAllNavSections(sections, expanded = false) {
  if (!sections) return;
  sections.querySelectorAll('.nav-drop > button').forEach((button) => {
    button.setAttribute('aria-expanded', expanded);
  });
}

/**
 * Toggles the entire nav
 * @param {Element} nav The container element
 * @param {Element} navSections The nav sections within the container element
 * @param {*} forceExpanded Optional param to force nav expand behavior when not null
 */
function toggleMenu(nav, navSections, forceExpanded = null) {
  const expanded = forceExpanded !== null ? !forceExpanded : nav.getAttribute('aria-expanded') === 'true';
  const button = nav.querySelector('.nav-hamburger button');
  document.body.style.overflowY = (expanded || isDesktop.matches) ? '' : 'hidden';
  // the desktop nav is always expanded, so aria-expanded only applies to the mobile menu
  if (isDesktop.matches) nav.removeAttribute('aria-expanded');
  else nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  toggleAllNavSections(navSections, expanded || isDesktop.matches ? 'false' : 'true');
  button.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');

  // enable menu collapse on escape keypress
  if (!expanded || isDesktop.matches) {
    // collapse menu on escape press
    window.addEventListener('keydown', closeOnEscape);
    // collapse menu on focus lost
    nav.addEventListener('focusout', closeOnFocusLost);
  } else {
    window.removeEventListener('keydown', closeOnEscape);
    nav.removeEventListener('focusout', closeOnFocusLost);
  }
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  // load nav as fragment
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  // decorate nav DOM
  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  nav.querySelectorAll('a[href]').forEach((link) => {
    const categoryPath = new URL(link.href, window.location).pathname
      .match(/^\/products\/(men|women)\/?$/i);
    if (categoryPath) link.href = `${categoryPath[0].replace(/\/$/, '')}.html`;
  });

  const classes = ['brand', 'sections', 'tools'];
  classes.forEach((c, i) => {
    const section = nav.children[i];
    if (section) section.classList.add(`nav-${c}`);
  });

  const searchIcon = nav.querySelector('.nav-tools .icon-search');
  let searchButton;
  if (searchIcon) {
    const searchLink = searchIcon.closest('a');
    searchButton = document.createElement('button');
    searchButton.type = 'button';
    searchButton.className = 'nav-search-button';
    searchButton.setAttribute('aria-label', 'Search');

    if (searchLink) {
      Array.from(searchLink.childNodes).forEach((node) => searchButton.append(node));
      searchLink.replaceWith(searchButton);
    } else {
      searchIcon.replaceWith(searchButton);
      searchButton.append(searchIcon);
    }

    const accountLink = document.createElement('a');
    accountLink.href = '/account';
    accountLink.setAttribute('aria-label', 'Account');
    accountLink.title = 'Account';

    const accountIcon = document.createElement('span');
    accountIcon.className = 'icon icon-account';

    const accountImage = document.createElement('img');
    accountImage.src = '/icons/account.svg';
    accountImage.alt = '';
    accountImage.width = 24;
    accountImage.height = 24;

    accountIcon.append(accountImage);
    accountLink.append(accountIcon);
    searchButton.insertAdjacentElement('afterend', accountLink);
  }

  const cartIcon = nav.querySelector('.nav-tools .icon-cart');
  const cartLink = cartIcon?.closest('a');
  if (cartLink) {
    cartLink.href = '/cart';
    cartLink.classList.add('nav-cart-link');

    const cartBadge = document.createElement('span');
    cartBadge.className = 'nav-cart-count';
    cartBadge.setAttribute('aria-hidden', 'true');
    cartBadge.hidden = true;
    cartLink.append(cartBadge);

    const updateCartBadge = () => {
      try {
        const count = getCartCount();
        cartBadge.textContent = count > 99 ? '99+' : String(count);
        cartBadge.hidden = count === 0;
        cartLink.setAttribute(
          'aria-label',
          `Cart, ${count} ${count === 1 ? 'item' : 'items'}`,
        );
      } catch (error) {
        console.error('Unable to update cart count:', error);
        cartBadge.textContent = '!';
        cartBadge.hidden = false;
        cartLink.setAttribute('aria-label', 'Cart count unavailable');
      }
    };

    window.addEventListener('cart-updated', updateCartBadge);
    window.addEventListener('storage', (event) => {
      if (!event.key || event.key === CART_STORAGE_KEY) updateCartBadge();
    });
    updateCartBadge();
  }

  const navBrand = nav.querySelector('.nav-brand');
  const brandLink = navBrand.querySelector('.button');
  if (brandLink) {
    brandLink.className = '';
    brandLink.closest('.button-container').className = '';
  }

  const navSections = nav.querySelector('.nav-sections');
  if (navSections) {
    navSections.querySelectorAll(':scope .default-content-wrapper > ul > li').forEach((navSection) => {
      const subList = navSection.querySelector(':scope > ul');
      if (!subList) return;
      navSection.classList.add('nav-drop');
      // wrap the dropdown label in a button so it is announced as expandable
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-expanded', false);
      [...navSection.childNodes].forEach((node) => {
        if (node !== subList) button.append(node);
      });
      navSection.prepend(button);
      button.addEventListener('click', () => {
        const expanded = button.getAttribute('aria-expanded') === 'true';
        if (isDesktop.matches) {
          button.focus();
          toggleAllNavSections(navSections);
        }
        button.setAttribute('aria-expanded', !expanded);
      });
    });
  }

  // hamburger for mobile
  const hamburger = document.createElement('div');
  hamburger.classList.add('nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.addEventListener('click', () => toggleMenu(nav, navSections));
  nav.prepend(hamburger);
  nav.setAttribute('aria-expanded', 'false');
  // prevent mobile nav behavior on window resize
  toggleMenu(nav, navSections, isDesktop.matches);
  isDesktop.addEventListener('change', () => toggleMenu(nav, navSections, isDesktop.matches));

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
  if (searchButton) block.append(createSearchDialog(searchButton));
}
