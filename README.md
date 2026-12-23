# Agency Roofing Co. — Website

Single-page production site for **Agency Roofing Co. LLC** — Albuquerque, NM.
Built with agency. Driven by obligation.

## What's in this folder

```
index.html                              ← The site
styles.css                              ← All styling
script.js                               ← Mobile menu, form mailto, year stamp
assets/favicon.svg                      ← Browser tab icon
assets/logo-nav.svg                     ← Horizontal shield + AGENCY (nav)
assets/logo-full-lockup.svg             ← Full lockup for light grounds (future use)
assets/logo-full-lockup-dark.svg        ← Full lockup for ink grounds (footer)
```

Everything is static. No build step. No backend. No subscription.

---

## Deploy to GitHub Pages (recommended)

This site is configured to live at the root of a GitHub Pages repo — same setup as ARC CRM.

1. Create a new GitHub repo (e.g., `agencyroofing-site`).
2. Upload every file in this folder, preserving the `assets/` subfolder.
3. **Settings → Pages → Source: Deploy from a branch → main → /(root) → Save.**
4. Site goes live at `https://orlandobmontanez-cpu.github.io/agencyroofing-site/`
   (or whatever the repo is named).

When `agencyroofingco.com` is purchased, point it at the same repo via custom domain — no code changes needed.

---

## Updating license numbers (as GB-2 / GB-98 issue)

All in `index.html`, Credentials section and footer:

1. Credentials grid: change `Exam passed · Issuance pending` (GB-2 License) and `In progress` (GB-98 License) to `License #XXXXXX`.
2. Credentials body paragraph: replace "the license is pending issuance from the State" with the license number.
3. Credentials note: replace with `NM GB-2 License #XXXXXX · Insured.`
4. Footer fineprint: replace "Insured · NM GB-2 exam passed, license issuance pending." with `NM GB-2 License #XXXXXX · Insured.`

Only add "Bonded" once a contractor bond is actually in place.

---

## Brand standards baked into this site

- **Shield never appears alone.** Every shield placement is paired with the AGENCY wordmark.
- **Shield never touches AGENCY.** Nav: 25px horizontal clear space. Footer: 131px vertical (vs. 41px required).
- **Palette is locked**: Stone `#EAE4DA` · Ink `#1C1A18` · Copper `#974930` · Mid `#C97E78` · Highlight `#F0C8C2`
- **Type lockup**: Anton for AGENCY · Helvetica (Arial) letter-spaced copper for ROOFING CO. · Lora italic gray for tagline
- **Tagline**: "Built with agency. Driven by obligation." — appears in hero, contact section, and footer
- **Logo**: files are generated from AgencyRoofing_Logo_MASTER.svg (locked May 4 2026); its artwork carries the descriptor "flat roof specialists · albuquerque" under the wordmark. The tagline above stays.

---

## Motion

All motion lives in `styles.css` and `script.js` (no libraries) and switches off with Reduce Motion.

- Hero roof cutaway: layers drop in on load and close up as you scroll.
- Before/after slider: photos are in `assets/work/`. Swap `vent-before.jpg` and `vent-after.jpg` (same size as each other) to feature another job.
- After editing `styles.css` or `script.js`, raise the `?v=` number on every page so visitors get the new file.

---

## How the contact form works (no backend)

The form composes a prefilled email and hands it to the user's mail client via `mailto:`. No server, no Formspree subscription, no spam-bait endpoint. If the user's mail client fails, there's a visible fallback link below the submit button with the direct phone and email.

When you want a real form backend later, swap in Formspree or Netlify Forms — only `script.js` needs to change.

---

Built May 17, 2026.
