---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/produk.astro","src/pages/mutu-proses.astro","src/pages/tentang-kami.astro","src/pages/hubungi-kami.astro","src/pages/berita/index.astro","src/pages/404.astro"]
---

# Surface brief: whole company-profile site (Beranda leads)

Scope: full redesign of every route (Beranda, Produk + detail, Mutu & Proses, Tentang Kami, Berita + detail, Hubungi Kami, 404) plus new English static pages (/en/, /en/quality-process, /en/about, /en/contact). Mode: Persuade (Beranda, Hubungi); Read for Berita detail and Mutu & Proses body, same world with more restraint.

Audience/job: Indonesian distributors and wholesalers checking whether KLG is a credible, consistent supplier before requesting a meeting on WhatsApp. Owner's complaint: current site looks generic and AI-made (em dashes, template hero), and does not convince buyers.

New content: map of Indonesia with Muara Baru (company address) and branches Padang, Kupang, Bitung, Manokwari, Jayapura. Roles of the branches are unconfirmed; label them "Cabang" only.

Owner revision (2026-10-24, after first review): home hero is text only, no product photo (a video is planned for later); product cards stay card-sized even when only one product is active; Padang added.

Owner revision (2026-12-02, after outside feedback): the hero gets a white-framed media panel beside the name with rotating product photos (Sanity "Hero Beranda", falling back to product photos; a video may replace them later); the product detail gallery becomes one fixed 4:3 stage with thumbnails and autoplaying muted product videos; Berita is switched off behind src/config/features.ts and /berita redirects home.

Owner revision (2026-12-04): the left draft-mark rail (section index with scroll waterline) is removed site-wide. The home hero is text only again; the video and the photo panel are both switched off (features.heroVideo and features.heroPhotos = false; "Hero Beranda" hidden in Studio). Their code stays for later.

Owner revision (2026-12-03): the home hero becomes a full-width video with its copy edited into the video (wide 16:9 and portrait 4:5 cuts, never cropped; the photo hero stays until the video exists). Oxide red is replaced by keel blue #0A3358 (footer, Muara Baru marker, hero video ground). A light-to-dark blue ladder across sections was tried and rejected; band order stays as before.

## Direction contract

THESIS: The site is the painted side of a steel fish carrier at Muara Baru, read from bridge to keel. It refuses the navy-gradient corporate hero with a floating photo and a row of equal cards.

OWN-WORLD: Hull blue #0B6AA8 fields with faint vertical plate seams, superstructure white #F3F6F8, logo blue #0582C6 for large marks, ink #1A2633, keel blue #0A3358 only at the keel (footer) and the Muara Baru mark; no red (oxide replaced 2026-12-03). Archivo on its width axis: wide 125 heavy caps as hull lettering, condensed 62 for draft-mark numerals, normal width for reading. Square welded plates, heavy rules, no radius, no shadows, no gradients.

STORY: The visitor sees a real supplier painted with its own name and home port, sees the products, checks the claim-to-evidence ledger and the specification sheet, sees six locations on a chart of Indonesia, and taps Jadwalkan Pertemuan.

FIRST VIEWPORT: White superstructure header (logo as-is, nav, ID/EN, ink CTA plate). Below, full-width hull-blue field with seams: h1 in wide heavy caps on the left seven twelfths beside a white-framed 4:3 photo panel with a waterline timer and count/pause/next plates on the right five, then a 3px white sheer line and a deck row with the stacked port line "MUARA BARU · JAKARTA / SEJAK 2020", the lede, and the white CTA plate plus outline plate.

FORM: Lambung Muara Baru (hull markings), candidate 7 of 7. seed:4ff332cc145f8919. Signature interaction: the draft-mark rail section index was removed by the owner (2026-12-04). Raises: every numeral is a real index or count; colour owns full horizontal fields; one strict seam grid; narrow screens repack whole bands.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Branch roles, branch photos, certifications, capacity: not available; do not invent.
- English covers every page (/en/...), including products and news; Sanity content uses an optional "English" group and falls back to Indonesian when empty.
