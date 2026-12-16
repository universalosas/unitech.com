# Universal Tech Studio

A complete redesign of the existing UniTech website, focused on software development, AI and automation, school websites, portals and mobile apps, and branding/graphic design.

## Preview

Requires Node.js 20 or newer. No package installation is needed.

```sh
npm run dev
```

Open `http://127.0.0.1:4173`. The preview server listens only on this computer. Generated HTML also works with an ordinary static web server.

## Edit

- `scripts/generate.mjs` contains shared page layouts, service descriptions, FAQs, project concept data and page metadata. Edit this source, then run `npm run generate`.
- `assets/site.css` contains the responsive design and animations.
- `assets/site.js` contains mobile navigation, motion preferences, portfolio filters, the school workflow examples and enquiry-form handling.
- `assets/hero.webp` is the optimised, generated hero artwork. See `ASSETS.md` for its prompt and source details.
- `scripts/redirects.mjs` maps former page addresses to the current pages, without retaining obsolete HTML files.
- The HTML files in the project root are generated output. Direct HTML edits will be replaced by the next generation/build.

Reload the browser after changes; this lightweight preview does not use hot reloading.

## Build and check

```sh
npm run build
npm run check
```

Upload only the contents of `dist` to a static host. The build includes only current public pages, assets and hosting configuration.

The site has 12 new pages: home, services, schools, work, studio, contact, privacy, four concept detail pages and a 404 page. Nine former page addresses redirect into the new site. The old storage pages now redirect to current services; discontinued services do not appear on the new pages.

`dist/_redirects` supplies permanent redirects for hosts that support that file. The local preview server also handles these redirects. Other hosts should configure equivalent HTTP 301 redirects using `scripts/redirects.mjs` as the mapping.

## Domain and search engines

No domain has been selected yet. Page titles, descriptions, heading structure, organisation JSON-LD, Open Graph text and a robots file are included now. No public domain is invented.

When a domain is available, set `SITE_URL` while building. In PowerShell:

```powershell
$env:SITE_URL = 'https://your-real-domain.example'
npm run build
Remove-Item Env:SITE_URL
```

Replace the example with the actual domain. That build adds canonical URLs, Open Graph URLs and `sitemap.xml`. Upload that build and submit its sitemap through the search engine tools you use. A later build without `SITE_URL` removes domain-specific metadata and the previous sitemap.

These are technical SEO foundations; rankings and indexing are not guaranteed. No analytics or advertising trackers are installed.

## Contact and content

- Email and phone are preserved from the existing project: `unitechsol21@gmail.com`, `+2348129029327`.
- The existing FormSubmit destination is preserved. The form validates required fields, preselects services from incoming links, prevents repeated submission while a request is pending, and preserves entered details if delivery cannot be confirmed.
- The live third-party delivery path has **not** been exercised. Before launch, submit one authorised enquiry from the real hosting domain, confirm provider activation and check inbox delivery. This review did not send an email or WhatsApp message.
- Portfolio entries are explicitly presented as studio concepts, not verified client work. Replace them with approved screenshots and project details when available. Edit `projects` in `scripts/generate.mjs`; add optimised images under `assets` and keep useful alternative text and explicit image dimensions.
- School service examples are local illustrations of website, portal and app experiences. They collect no learner information. The school enquiry links preselect the service, and the enquiry form includes a school-service selector.

## Accessibility and motion

Semantic HTML, native details accordions, labelled inputs, keyboard-visible focus, a skip link, a mobile menu with Escape/focus handling, and reduced-motion support are included. The footer lets visitors pause motion. That preference is the only local-storage value used by the site.

Body copy is 16–18px, with larger controls, captions and footer text across phone, tablet and desktop layouts. The navigation switches to a menu on tablets so links remain readable.

Scroll position drives reversible text/card movement, subtle artwork parallax and rounded panel transitions, following the supplied Circle website reference. IntersectionObserver limits animation work to nearby elements; one animation frame batches geometry reads before style updates. Native scrolling is retained, with no animation framework or autoplay video. Keyboard-focused content stays fully visible. Pause motion and the operating system’s reduced-motion preference disable the scroll effects; most content is usable without JavaScript.

## Review evidence

Browser checks covered 320, 390, 768 and 1440 pixel layouts, including the eight principal layout variants at phone, tablet and desktop sizes. The final checked pages had no horizontal overflow. Navigation, service accordion exclusivity, portfolio filtering, project links, school example switching, preselected enquiry services, native form validation and the motion toggle were exercised.

`npm run check` checks all generated HTML and local links/assets, one H1 per page, unique IDs, metadata, structured-data syntax and removal of discontinued service copy.

The project folder contains only the current website, its build/preview scripts, deployment output and maintenance documentation. Obsolete source files, unused assets, the original-site archive and temporary review tools have been removed.
