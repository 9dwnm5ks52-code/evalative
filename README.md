# Evalative

**Fly through a home and see what everything inside is worth.**

Evalative is a single web page. A drone camera flies through a photoreal 3D scan of a real home, pins a price tag on each piece of furniture and adds up a running total.

![Six Evalative home tours](docs/tours-6homes.png)

## What's here

| File | What it is |
|---|---|
| `evalative-tours.html` | The tours page. Pick one of 6 homes, press **Take off**, and watch the drone value the furniture. |
| `index.html` | The original single-home tour (Skyline Penthouse). |
| `evalative-engine.html` | Upload engine. Upload a video, photos or a 3D scan (.ply, .sog, .splat or .spz) of your own home. An AI model in your browser spots the furniture and gives it demo prices. |
| `skill/evalative-home-tours/` | A Claude skill. It has the method, the test tools and the configs used to build and check the tours. |

## Try it

Download a page and open it in a desktop browser (Chrome, Edge or Safari). It needs an internet connection, because it streams the 3D scans and libraries.

On a laptop, use **Fly it yourself** to steer with W A S D, or let the autopilot fly.

## The homes

| Home | Pieces priced | Demo total |
|---|---|---|
| Skyline Penthouse | 12 | $72,100 |
| NJ Ranch Home | 11 | $28,550 |
| Garden Villa, Vikarabad | 11 | $29,650 |
| Mediterranean Villa | 12 | $144,150 |
| The Grange Library | 12 | $90,500 |
| City Apartment | 8 | $7,260 |

Prices and listings are made-up demo figures, not real valuations.

## Credits

The 3D scenes are by their creators on [SuperSplat](https://superspl.at), used under CC BY 4.0. Each page also shows its credit on screen.

- *Residence* by Gezin Studio ([79758e9e](https://superspl.at/scene/79758e9e))
- *NJ Ranch Home* by luxury_scans ([3f89bbd3](https://superspl.at/scene/3f89bbd3))
- *Villa House – Vikarabad* by vikimedia ([d567cdd3](https://superspl.at/scene/d567cdd3))
- *Luxury Villa Interior* by havuzsalim ([e47d3c98](https://superspl.at/scene/e47d3c98))
- *The Grange Library* by artfletch ([ef1dc612](https://superspl.at/scene/ef1dc612))
- *Apartment* by arku ([14b75b49](https://superspl.at/scene/14b75b49))

Built with [PlayCanvas](https://playcanvas.com) and [TensorFlow.js](https://www.tensorflow.org/js) (COCO-SSD).
