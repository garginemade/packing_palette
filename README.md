# 🧳 Palette Pack

**A field guide for going well.**

Palette Pack is a little summer project I built for myself — a travel packing list app that actually feels like it cares about *where* you're going, not just *what* to shove in a bag. Tell it a city and your dates, and it pulls together live weather, a colour palette sampled straight from real photos of the destination, a smart packing list, and outfit inspiration — all wrapped in a calm, editorial, print-magazine kind of look.

I made this mostly to play around with real APIs, weather logic, colour extraction, and just to have a genuinely useful tool for my own trips. It's very much a work in progress — there's a long list of things I still want to add, break, and rebuild.

🔗 **Live:** [packing-palette-67zupgyz6-gargii.vercel.app](https://vercel.com/gargii/packing-palette/B2UG2jdjMPKzT935W8yb7MwTNp3H)

---

## ✨ What it does

- **Live weather, right down to the day** — filtered to your actual trip dates, not just "the next 7 days." Falls back gracefully to seasonal averages for dates too far out or too far in the past.
- **A colour palette pulled from the destination itself** — real photos of the city, run through k-means clustering to extract 4 distinct, named colours (via The Color API).
- **A packing list that adapts** — built from your trip length, activities, and the weather forecast, with smart "recommended" nudges (rain jacket if it's going to pour, sunscreen if it's going to bake).
- **Outfit inspiration, not just scenery** — a small fashion/street-style mood board tuned to the season and climate of your destination, filtered to actually show *people in outfits*, not just buildings.
- **A city-first search** — no vague "country only" input, full autocomplete via OpenStreetMap.

---

## 🛠 Built with

- **React 19 + Vite** — no TypeScript, no CSS framework, no routing. Just one clean, fast SPA.
- **Nominatim** for city search
- **Open-Meteo** for live + historical weather
- **Unsplash** for destination photography + outfit inspo
- **The Color API** for human-readable colour names

Typography: Playfair Display, DM Sans, DM Mono.
Palette: warm beige, olive, ink — restrained, editorial, no clutter.

---

## 🚧 Where it's headed

This is very much **v1**, and honestly the fun part is that there's still so much room to push it further. On the list:

- Splitting the single-file component into a proper structure
- TypeScript, for my own sanity
- Better handling for less-photographed destinations
- More refined smart-packing logic (layovers, multi-city trips)
- Deeper design exploration — this could still look a lot more interesting
- Possibly true offline support

If you're poking around the code and have thoughts, I'd love to hear them — this project is very much open to change.

---

*Made by Gargi Nemade, as a summer side project — built to actually use, and to keep tinkering with.*
