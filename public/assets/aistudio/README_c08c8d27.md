# Rare Build — website starter

A custom Next.js homepage starter for the Rare Build creative technology studio. It uses a black/white editorial direction, a procedural Three.js hero object, GSAP scroll choreography and responsive layouts.

## Run locally

1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

## Important before launch

- Replace placeholder portfolio projects and abstract art panels with approved Rare Build work.
- Confirm the public contact email and social links.
- Add real case studies, client permissions, verified metrics and testimonials. No placeholder claims should be published as facts.
- Connect the contact form to a CRM or email service; the current CTA uses a mailto link.
- Add a CMS (e.g. Sanity) for editable projects and case studies.
- Add analytics, SEO metadata per page, sitemap, robots.txt, privacy/cookie notices as applicable.
- Test WebGL fallback, reduced-motion behavior, mobile performance and keyboard accessibility.

## Structure

- `app/page.tsx` — homepage route
- `app/components/HomeExperience.tsx` — interactive homepage and 3D hero
- `app/globals.css` — visual system and responsive styling
- `app/layout.tsx` — metadata and root layout

This is a starter implementation, not a deployed website. The 3D hero is procedural, so no stock asset is required.
