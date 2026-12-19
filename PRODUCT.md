# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + vanilla JavaScript + Three.js, built as a static site (user's choice). Real booking backend comes later; the demo uses hardcoded data and in-browser state.

## Users

- **Salon clients in and around Jelenia Góra–Cieplice**, mostly women booking colour, cuts and beauty treatments, plus men booking cuts. They arrive on a phone from Instagram, Facebook or Google and want to see the work, pick a service, and get a time without calling.
- **The salon owner** (the client evaluating this demo). They must recognise their salon, their work and their services, and believe online booking will save them phone time.

## Product Purpose

A marketing and booking website for O włos. Success: a visitor sees the salon's real colour work, picks a service and a free slot, and leaves with a confirmed appointment, without a phone call or DM. This build is a demo for the client pitch: real scraped content, hardcoded services, prices, staff and availability.

## Positioning

A young (opened ~2025) women's & men's hair salon in Cieplice whose signature is soft, natural colour (Hairstick technique: cool blondes, warm beiges, glass-like shine), with lash styling, permanent makeup, nails and massage from partner specialists under one roof at ul. Wolności 263, with free client parking.

## Operating Context

- Today bookings happen only by phone (789 327 410; lashes/PMU 782 302 367) or Instagram DM. Before Christmas they posted "no free slots before the holidays", so demand exceeds what phone booking handles well.
- Partner specialists work inside the salon: Beauty Blender, Justyna Bukowska (lashes, permanent makeup; entrance through the salon) and Sculpte Studio by K (massage).
- The salon is not on Booksy or Fresha. Production booking options: Booksy embed widget (Booksy's API is partner-gated), or a custom flow on a booking backend with an API.

## Capabilities and Constraints

- Demo booking flow: service → specialist → date and time slot → contact details → confirmation. Hardcoded availability, no backend, nothing is sent.
- Must run as a static build and work on phones first.
- Copy is Polish only.
- Undecided: final prices, staff names other than the PMU partner, opening hours, production booking provider. Demo values must be clearly marked as demo data in the handoff, not presented to the client as facts.

## Brand Commitments

- Name: **O włos** (wordplay: "by a hair"). Keep the Polish diacritic ł.
- Existing logo: gold script wordmark with an O/S-swirl monogram on near-black (only a 200 px raster on hand, `scraped/facebook/profile.jpg`).
- Existing visual habits on their posts: black and metallic gold, serif capitals with handwritten script. Salon interior: warm beige walls, black chairs on gold bases, arched gold LED mirrors.
- Voice in their captions: warm, personal, first person, addresses clients as "Kochani" / "Kochane", values honesty ("no retouching") and natural results.

## Evidence on Hand

- `scraped/content.md`: bio, services, address, phones, captions of the 12 newest posts.
- `scraped/instagram/*.jpg`: 12 post images (1080 px): colour work, PMU brows and lips, lash poster, jobs and room-rental posters, 1st-birthday cake.
- `scraped/facebook/cover.jpg` (highlights), `scraped/facebook/profile.jpg` (logo).
- Absent, and not to be fabricated as real: client reviews/testimonials (Facebook shows 1 review, unread), prices, opening hours, staff names and photos, awards.

## Product Principles

1. The work is the proof: real before/after colour photos lead, decoration follows.
2. Booking must take under a minute on a phone, with no account.
3. Natural, honest, warm: the site should feel like their captions sound.
4. One salon, several specialists: make partner services feel part of the house, credited to their artists.

## Accessibility & Inclusion

WCAG 2.2 AA. Every 3D or motion element must respect `prefers-reduced-motion` and degrade to a static image; booking must be fully keyboard-operable and work without WebGL.
