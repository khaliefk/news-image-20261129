# World News in One Image: Sunday 29 November 2026

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/khaliefk/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/khaliefk/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

One image summing up the world news of Sunday 29 November 2026: six real stories, each with its source.

1. **Spain votes in snap poll** — snap general election, 38.7m voters, 350 seats, polls 09:00-20:00 CET. (Reuters)
2. **Taiwan: KMT wins, nuclear yes** — results out early today: KMT takes 11 of 22; nuclear restart passes 62%. (The Economist)
3. **Bangladesh lockdown begins** — Awami League 2-day shutdown starts today; 120 guard platoons deployed. (The Business Standard)
4. **Davis Cup final today** — Italy host Spain in Bologna, 15:00 CET; holders chase 4th straight title. (The Hindu)
5. **Qatar GP race today** — Russell on pole for 57 laps tonight; champion Antonelli second. (Reuters)
6. **Millions head home today** — Sunday set to be the busiest US travel day; TSA may screen 3m+ flyers. (TSA)

## How it works

`main.ts` (Node 22, standard library only) draws the front page — masthead, dateline, six illustrated panels — and writes it as a 1024x1024 PNG to the output directory. It uses a hand-built 5x7 bitmap font and a zlib PNG encoder, so the program is fully self-contained and deterministic: both runs write the same bytes.

Run locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This is an entry for the [make.fun bounty news-image-20261129](https://make.fun/bounty/news-image-20261129).
