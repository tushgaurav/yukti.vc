# Yukti Ventures

A static, multi-page site for a robotics and AI venture studio. Vite bundles the HTML, CSS, JavaScript and self-hosted typefaces. The production site has no application server and makes no external font requests.

| Page | Path | Files |
| --- | --- | --- |
| Home | `/` | `index.html`, `src/home.css` |
| About | `/about/` | `about/index.html`, `src/pages/about.css`, `src/pages/about.js` |
| What we offer | `/offer/` | `offer/index.html`, `src/pages/offer.css` |
| Partners and perks | `/partners/` | `partners/index.html`, `src/pages/partners.css`, `src/pages/partners.js` |

## Develop

You need Node.js 22.12 or later. Run these commands from the project directory:

```sh
npm ci
npm run dev
```

All pages share:

- `src/base.css`: tokens, type, header, footer, buttons, colour bands, the FAQ, the marquee and the contact dialog.
- `src/site.js`: the mobile menu, the header shadow, the marquee pause buttons and the contact dialog.
- `partials/`: the header, footer, SVG symbols and contact dialog.

Each page includes the partials with `<!-- @include header -->`. A small Vite plugin in `vite.config.js` inserts them at dev and build time. It also turns `{{current:/about/}}` into `aria-current="page"` on the matching page.

To add a page:

1. Create `<name>/index.html` with the includes.
2. Add the page to `pages` in `vite.config.js`.
3. Add a link in `partials/header.html` and `partials/footer.html`.

Every link to `capital@yukti.vc` opens the contact dialog, so visitors without a mail app can copy the address. The link's `data-contact` attribute picks the dialog's prompt: `founder`, `partner`, `careers`, `visit` or `general`. The site does not collect, store or send messages.

## Sample content

Team profiles, terms, timings, facilities, milestones and partners are placeholders. Every partner company name is invented. Each section with sample content carries a "Sample …" tag, and the footer repeats the notice. Replace the content and remove the tags before launch.

## Type and artwork

The site uses Geist, IBM Plex Mono and Anton from Fontsource. Anton's Latin Extended file is loaded only for the ₹ sign. The Devanagari word on the About page uses a 58 kB subset of Anek Devanagari. `tools/subset-devanagari.md` explains how to regenerate it if you add Devanagari text. `tools/artwork.md` records how the hand and workshop images were made.

## Build and verify

```sh
npx playwright install chromium webkit
npm test
npm test -- --browser=webkit
npm run preview
```

Each test run builds the site and serves `dist/` on a temporary local server. The tests check:

- On every page: no script errors, one h1, no horizontal overflow from 320 to 1920px, and a header that doesn't overlap at its breakpoints.
- That every internal link and anchor resolves, plus the mobile menu, the skip link and the current-page marker.
- Contact links and the dialog's copy behaviour. The clipboard is stubbed.
- The partner perk filter, and keyboard focus around its sticky bar.
- The IST clock on the About page, and the FAQ and term sheet on the Offer page.
- The marquee pause control and reduced-motion behaviour.

For production, run `npm run build` and serve `dist/` from the root of a static host. Font licence notices are included in the output.
