---
name: PT Katalis Lintas Global
description: An underwater opening for KLG's real products, with clear catalog and quality evidence pages.
colors:
  keel: "#071b2f"
  hull: "#125e96"
  hull-deep: "#0b3f68"
  logo-blue: "#0875bb"
  paint: "#f5f9fd"
  paint-shade: "#eaf2f9"
  surface: "#ffffff"
  line: "#cbdae8"
  ink: "#0b253d"
  ink-soft: "#435c71"
  on-hull: "#ffffff"
  on-hull-soft: "#e1eef8"
typography:
  display:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 4.5vw, 4.65rem)"
    fontWeight: 780
    lineHeight: 1.01
    letterSpacing: "-0.04em"
  body:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  card: "1rem"
  control: "0.65rem"
spacing:
  rule: "1px"
  gutter: "clamp(1rem, 4vw, 3.5rem)"
  section: "clamp(4.5rem, 9vw, 8.5rem)"
  container: "84rem"
components:
  button-primary:
    backgroundColor: "{colors.hull}"
    textColor: "{colors.on-hull}"
    rounded: "{rounded.control}"
    padding: "0.85rem 1.4rem"
  product-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
---

## Overview

Lead with a real, recognizable product against an underwater backdrop. Give buyers a direct path to the catalog and a second path to a WhatsApp meeting. Product detail pages use the same type and color system on quiet reading surfaces.

## Colors

Deep water blue frames the homepage opening and major navigation. On the homepage the light falls away from the product orbit into deeper blue around the branch map and meeting invitation. The separate catalog uses pale blue, white cards, and navy text. Keep product tones and wrapping from their original photographs. The logo remains the KLG artwork.

## Typography

Use Archivo Variable at its natural width. Set the homepage slogan in two lines where space allows. Use mixed case for reading, navigation, and buttons. Large Archivo section titles rise into view once per line. Reduced motion shows the complete title immediately.

## Layout

The homepage introduces the supplier and orbit together on desktop. On phones, show the introductory text, product image and name, then both actions. Follow the opening with the branch map, one meeting invitation and the footer. Keep product details and specifications beside the gallery on desktop and below it on mobile.

## Elevation & Depth

In the homepage hero, shafts of light sweep behind the product on a nine-second loop. Four distant silhouettes cross above the map once when the locations title enters the viewport. The crossing is shorter on phones. Both effects become still with reduced motion. The decorative ocean artwork and product cutout move at different rates on scroll. Small changes in depth and tilt bring a catalog product into focus every four seconds. Pause automatically offscreen, on pointer hover, and while a product link has focus. Respect reduced motion and keep product links usable in the still view.

## Components

Use clearly labelled product links, a primary catalog action, a quieter meeting action, and a primary price and shipping inquiry in the product detail. Put published process footage behind a native play control. Empty media groups collapse so quality information remains readable.
