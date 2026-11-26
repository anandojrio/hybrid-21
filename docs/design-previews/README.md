# Design previews (2026-11-26)

Explorations for the Hybrid 21 redesign. **Chosen: blend A · Scoreboard.** Everything else stays here so a later handoff can switch direction without redoing the work.

## Brand

- Palette (owner image): amber `#FFB001`, red `#CB0101`, navy `#1A2D72`, black `#000000`.
- Fonts (free licences, files in `fonts/`): Clash Display (Fontshare FFL), League Gothic (OFL), Chunk Five (OFL).
- Contrast: black or navy on amber, white on red, white or amber on navy all pass AA. Red on navy (2.1:1) and white on amber (1.8:1) never carry text.

## Files

| File | What |
|---|---|
| `styles.html` | First round: Glassmorphism, Swiss, Retro 80s, Memphis, plus the first blend. |
| `styles-v2.html` | Second round: blends **A Scoreboard** (chosen), **B Frost**, **C Varsity**, **D Swiss + Memphis accents**; session-type families; logo directions. Source: `styles-v2.src.html` + `build-v2.ps1` (embeds fonts and the emblem). |
| `puck.html` | Chosen app icon at all sizes. |
| `logo-puck.svg`, `logo-puck-small.svg` | Puck badge (transparent); small variant (no word) for 48 px and below. Text is outlined, no font needed. |
| `app-icon-puck-navy.svg`, `app-icon-puck-amber.svg`, `app-icon-puck-navy-small.svg` | Square app-icon tiles. |
| `puck.py` | Generator for the puck SVGs (fontTools; needs the OTF files from the font zips). |

## Alternative blends (not chosen, kept for later)

- **B · Frost:** cool light ground `#EEF0F7` with blurred amber/red shapes; glass on the week strip and nav only; Clash only.
- **C · Varsity:** amber-light ground `#FFEFC2`, sportswear bands, Chunk Five titles with amber hard shadow, navy hard-shadow cards, League Gothic numbers in red.
- **D · Swiss + Memphis:** `#F3F4F9` ground, big Clash, black session block, today as an amber dot, red squiggle, offset amber shadows, black nav.

## Logo decisions

- App icon: puck badge on the **amber tile** (`app-icon-puck-amber.svg`), small variant `app-icon-puck-amber-small.svg` for favicon and sizes ≤ 48 px. Navy tile kept as an alternative.
- The chosen direction is implemented **1:1** from these files; anything they do not cover is asked, not invented.
- Emblem recoloured: amber body + navy facets on light surfaces; amber + red facets on navy.
- Scoreboard wordmark: emblem + "HYBRID 21" in League Gothic on the amber/red/navy stripe.
- Not chosen: Blocks icon, Stripe H.
