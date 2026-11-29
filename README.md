# World News in One Image: Sunday 29 November 2026

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/khaliefk/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/khaliefk/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

One image summing up the world news of Sunday 29 November 2026: six real stories, each with its source.

1. **Spain votes in snap poll** — snap general election, 38.7m voters, 350 seats, polls 09:00-20:00 CET. (Reuters)
2. **Taiwan: KMT wins, nuclear yes** — KMT takes 11 of 22 local posts; nuclear restart referendum passes 62%. (The Economist)
3. **School blast kills 10 in Afghanistan** — depot blast beside a school in Kunar: 10 dead, 110 hurt, most children. (The Hindu)
4. **Spain into Davis Cup final** — Spain beats Britain 2-0 in Bologna; final vs Italy today, 15:00 CET. (The Hindu)
5. **M5.0 quake rattles Los Angeles** — magnitude 5.0 quake off California coast; tremors felt across LA. (USGS)
6. **Netanyahu offers rival top job** — unity talks: Eisenkot to serve first as PM in rotation deal. (BBC)

## How it works

`main.ts` (Node 22, standard library only) draws the front page — masthead, dateline, six illustrated panels — and writes it as a 1024x1024 PNG to the output directory. It uses a hand-built 5x7 bitmap font and a zlib PNG encoder, so the program is fully self-contained and deterministic: both runs write the same bytes.

Run locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This is an entry for the [make.fun bounty news-image-20261129](https://make.fun/bounty/news-image-20261129).
