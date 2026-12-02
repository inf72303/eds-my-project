# Your Project's Title...
Your project's description...

## Environments
- Preview: https://main--eds-my-project--inf72303.aem.page/
- Live: https://main--eds-my-project--inf72303.aem.live/

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on https://www.aem.live/docs/ and more specifically:
1. [Developer Tutorial](https://www.aem.live/developer/tutorial)
2. [The Anatomy of a Project](https://www.aem.live/developer/anatomy-of-a-project)
3. [Web Performance](https://www.aem.live/developer/keeping-it-100)
4. [Markup, Sections, Blocks, and Auto Blocking](https://www.aem.live/developer/markup-sections-blocks)

## Installation

```sh
npm i
```

## Product details block

Product cards, categories, search results, and product routing use `/query-index.json`; product entries need `path`, `title`, `description`, and an `image` URL. Home category cards use the `/category/men` and `/category/women` index records and require publicly accessible image URLs. Product name, SKU, price, and specifications are not in the index, so author those as two-column rows in the product page's `product-details` block. Men and Women category cards and navigation links go to `/products/men.html` and `/products/women.html`, which filter their product lists using the category in the route and the query index.

## Linting

```sh
npm run lint
```

## Local development

1. Create a new repository based on the `aem-boilerplate` template
1. Add the [AEM Code Sync GitHub App](https://github.com/apps/aem-code-sync) to the repository
1. Install the [AEM CLI](https://github.com/adobe/helix-cli): `npm install -g @adobe/aem-cli`
1. Start AEM Proxy: `aem up` (opens your browser at `http://localhost:3000`)
1. Open the `eds-my-project` directory in your favorite IDE and start coding :)

Orders are saved in the browser's local storage under `wristmode-orders` and shown on the Account page's My Orders button.
