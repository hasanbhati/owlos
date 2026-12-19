---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface: home page (index.html)

Mode: Persuade. One-page demo site for the O włos salon pitch: the visitor sees the real colour work, picks a service and a free slot, and sends a booking. Demo data (prices, hours, slots, hair stylist names) is synthetic and labelled as such on the page.

Audience: women (and some men) in Jelenia Góra–Cieplice arriving on a phone from Instagram/Facebook; the salon owner evaluating the pitch.

Proof on hand: 12 scraped Instagram posts, Facebook cover, logo raster, captions (see `scraped/content.md`).

Memorable moment: the 3D magazine cover whose gold-foil masthead catches the light under the pointer, and which turns open like a real page.

Unresolved: real prices, hours, staff names; production booking provider (Booksy widget vs custom backend); vector logo.

## Direction contract

THESIS: O włos published as its own glossy hair issue ("Nr 01 · Zima 2026"): the cover is the opening, the real colour work is the editorial, and booking is the bound-in reply card. It refuses the dark-luxury salon template (hero photo, headline, book button, grid of service cards, gallery, modal).

OWN-WORLD: Two inks over photography: ink black and gold foil on bright gloss-white paper; every other colour comes from their photos (cool blonde, warm beige, copper). Gold is reserved for the masthead and the one active thing (chosen slot, send button, the cover's booking action). Didone masthead and headlines (Bodoni Moda), loud condensed coverline caps and body in Archivo. Magazine furniture does the UI: running header with live folio, contents page, label bands under every look (technique · tone · time in chair), classifieds, a perforated reply card with postage box.

STORY: The visitor recognises a glossy cover of their own town's salon, opens it, sees real Hairstick colour and permanent makeup with honest captions, scans the price list, and tears out the reply card to book a slot in under a minute.

FIRST VIEWPORT: Black table, the WebGL magazine centred at ~86% viewport height, slightly angled, tilting under the pointer. On the cover: their cool-blonde photo full-bleed, "O WŁOS" foil masthead across the top, issue line, three coverlines as links (Blond jak tafla, Na stałe, Cennik), and a tilted "Wolne terminy" tip-on card holding the next three real slot buttons plus the gold "Zarezerwuj wizytę" action (a card, not a round sticker, so three slots stay legible). A hint at the right edge invites dragging the page. On phones the cover fills 90% of the width, clear of the browser's edge-swipe gestures. The flat HTML cover paints first at the exact rest size and hands over to WebGL in place, so slow connections never see an empty table.

FORM: grounded direction 5 of 7 (glossy hair-issue magazine), seed:1681b036d2a9c7cc. Signature interaction: drag the cover's edge (or scroll) to turn it open with spring-loaded paper physics (constant-curvature page curl in the vertex shader), revealing the inside-front-cover ad (the real Beauty Blender lash poster) beside a colour-work photo page; scrolling on lands on the contents page. Motion grammar: one axis, scroll turns pages; everything else stays still except state feedback.

Raises: one motion axis (Grid Horizon Sunset) · two inks only (Risograph Zine) · printed proof before sending (Darkroom) · real paper physics (Fluid Ink Basin) · label bands (Brine Calendar) · gold reserved for the active thing (Luminescent Understory).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
