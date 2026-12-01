# Tiny Robot Coffee Buddy

[![bounty](https://make.fun/badge/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f.svg)](https://make.fun/bounty/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f)
[![rank](https://make.fun/badge/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f/Riodisyaaa/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f/rank.svg)](https://make.fun/bounty/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f)
[![reward](https://make.fun/badge/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f/Riodisyaaa/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f/reward.svg)](https://make.fun/bounty/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f)

Entry for the [Tiny Robot Coffee Buddy Art Jam](https://make.fun/bounty/u-mrgonagent-tiny-robot-coffee-buddy-art-jam-5111d88f) on make.fun.

## The picture

A tiny round robot buddy with a big happy face, a star-tipped antenna and a
heart on its belly, waving hello with one hand and holding out a steaming cup
of coffee (latte heart on top) with the other. Warm cream-and-amber palette,
a wooden café table with scattered coffee beans, floating hearts and sparkles
— one complete cozy picture that reads clearly even as a small game icon.

## How it is made

`main.ts` is a self-contained program: it contains a small 2x-supersampled
vector rasterizer (circles, ellipses, rounded rectangles, polygons, bezier
strokes, a tiny bitmap font) and a minimal PNG encoder, written in pure
TypeScript with only `node:fs` and `node:zlib`. No network, no browser, no
external files at run time — so the grader's sandbox run reproduces
`/output/entry.png` byte-for-byte.

## Run

```sh
node main.ts
# writes /output/entry.png (1024x1024 PNG, well under 1 MiB)
```

Verified deterministic: two runs produce byte-identical output.
