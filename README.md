# Yukti Ventures

A single-page static site for a robotics and AI venture studio. Vite bundles the HTML, CSS, JavaScript and self-hosted typefaces. The production site has no application server or external font requests.

## Develop

Use Node.js 22.12 or later and run the following from the project directory.

```sh
npm ci
npm run dev
```

Edit the page in `index.html`, layouts and motion in `src/site.css`, and interaction behavior and dialog prompts in `src/site.js`. The contact links open email drafts addressed to `capital@yukti.vc`. The website does not collect, store or send messages.

## Artwork

The pixel art in `public/art` is generated from the drawing instructions in `tools/illustrate.mjs`. Run `npm run art` after editing the drawings. The crane, skyline and moving gripper have the same overscan so they stay registered at every viewport size. The wordmark uses `public/yukti.svg`.

## Build and verify

```sh
npx playwright install chromium webkit
npm test
npm run test -- --browser=webkit
npm run preview
```

Each test run builds the site and checks the result on a temporary local server. Tests check layout at nine viewport widths, mobile keyboard navigation, contact links, copy behavior, FAQ controls and motion preferences. The clipboard is stubbed in tests.

For a production build, run `npm run build` and serve the contents of `dist/` at the root of a static host. Font license notices are included in the output.
