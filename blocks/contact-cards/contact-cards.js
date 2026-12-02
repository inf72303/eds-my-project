/**
 * Contact Cards block
 * Row structure: | icon | content |
 */

const PHONE_REGEX = /^\+?[\d\s()-]{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function linkify(el) {
  // Skip if it already contains a link
  if (el.querySelector('a')) return;

  const text = el.textContent.trim();
  let href = '';

  if (EMAIL_REGEX.test(text)) {
    href = `mailto:${text}`;
  } else if (PHONE_REGEX.test(text)) {
    href = `tel:${text.replace(/[^\d+]/g, '')}`;
  }

  if (href) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    el.textContent = '';
    el.append(a);
  }
}

export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'contact-card';

    const [iconCell, bodyCell] = [...row.children];

    // Icon
    if (iconCell) {
      iconCell.className = 'contact-card-icon';
      li.append(iconCell);
    }

    // Content
    if (bodyCell) {
      bodyCell.className = 'contact-card-body';

      // If the cell has a single line, wrap it in <p> for consistent styling
      if (!bodyCell.querySelector('p')) {
        const p = document.createElement('p');
        p.append(...bodyCell.childNodes);
        bodyCell.append(p);
      }

      const paragraphs = [...bodyCell.querySelectorAll('p')];

      // First paragraph = title
      if (paragraphs[0]) {
        paragraphs[0].classList.add('contact-card-title');
      }

      // Auto-link phone numbers and emails
      paragraphs.slice(1).forEach((p) => linkify(p));

      // Style a standalone link as a CTA (e.g., "Find a Store")
      paragraphs.forEach((p) => {
        const a = p.querySelector('a');
        if (a && p.textContent.trim() === a.textContent.trim()
          && !a.href.startsWith('tel:') && !a.href.startsWith('mailto:')) {
          p.classList.add('contact-card-cta');
        }
      });

      li.append(bodyCell);
    }

    ul.append(li);
  });

  block.replaceChildren(ul);
}