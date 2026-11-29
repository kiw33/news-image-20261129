# news-image-20261129 — The World in One Day

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/kiw33/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/kiw33/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

Entry for the make.fun competition **"Sum up 29 November's world news in one
image"** ($100, entries close 2026-12-01T00:00:00Z).

## What it is

`main.ts` (Node 22, standard library only, no network) draws a newspaper
front page for **Sunday, 29 November 2026** and writes it as a single
1024×1024 PNG to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png`).
The image is drawn entirely in code: a hand-rolled PNG encoder (zlib +
CRC32) and a built-in 5×7 bitmap font — no external assets, no network, and
fully deterministic (two runs produce byte-identical output).

Run it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The stories it depicts

Researched from the day's reporting (Reuters, AFP, BBC, Al Jazeera, ANI)
on 29 November 2026. Events are those that happened — or were first
reported — on that day.

1. **Spain votes (lead story)** — Snap general election: 38.6 million
   Spaniards choose a new parliament. Polls put the conservative People's
   Party ahead, with Vox set to enter national government for the first
   time since Franco; PM Pedro Sánchez fights to keep his eight-year
   tenure. Sources: Reuters, "Spain heads to polls with far right in
   sight of power", 29 Nov 2026; ANI/Reuters wires.
2. **Myanmar airstrikes** — Military jets bomb a wedding in Moe Bye,
   Shan state: 21 killed, five of them children; around 60 die in three
   days of strikes. Sources: AFP via Arab News, BBC, Al Jazeera,
   28–29 Nov 2026.
3. **Afghanistan school blast** — Explosion near a school in Kunar
   province kills at least 10 and wounds 110, mostly children.
   Source: ANI, 29 Nov 2026.
4. **Taiwan local elections** — The ruling DPP gains six city/county
   leadership seats; the KMT retains Taipei. Source: ANI, 29 Nov 2026.
5. **Ukraine war** — Russian drone attacks kill at least 10 civilians
   (seven in Nizhyn); Ukraine launches a major drone attack on the
   Moscow area. Sources: Reuters wires, 29 Nov 2026.
6. **US Black Friday** — Online spending hits a record $13.1 billion,
   up 11% (Adobe Analytics). Source: Reuters, 28–29 Nov 2026.
7. **Also today (ticker)** — Iran says it downed a drone over the
   Strait of Hormuz (ANI/Reuters, 29 Nov 2026); a magnitude 5.0 quake
   shakes Los Angeles with no major damage (Reuters wires, 29 Nov 2026).

## Layout

- Masthead naming the day: "Sunday, 29 November 2026".
- Lead panel: Spain election, with ballot box, Spanish flag, "38.6M voters".
- Second row: Myanmar and Afghanistan, each with its own illustration
  and casualty figures.
- Third row: Taiwan, Ukraine, and US Black Friday ($13.1BN).
- Bottom ticker: Iran / Hormuz and the Los Angeles quake.
- Footer: the sources the stories were reported from.

## Verification

- Two consecutive runs produce byte-identical PNGs (same SHA-256).
- PNG is 1024×1024 and well under the 1 MiB cap.
- See `STATUS.md` for the exact sizes, hashes, and kit-check result.
