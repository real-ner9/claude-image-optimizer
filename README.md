# Image Optimizer — Claude Code skill

A Claude Code **skill** that trims transparent borders, resizes, and converts
images to **WebP** (alpha preserved) in one pass — typically **80–98% smaller**.
Just tell Claude *"optimize this image"* / *"shrink the assets in this folder"*.

Powered by [`sharp`](https://sharp.pixelplumbing.com/), which the skill
**self-installs on first run** — nothing to add to your project.

```
NFTS.png   3314x1920  2.5 MB   ->  gifts.webp  1280x346  53 KB   (-97.9%)
```

## Install

```bash
claude plugin marketplace add real-ner9/claude-image-optimizer   # or the full git URL
claude plugin install image-optimizer@ner9-skills
```

Then just ask Claude to optimize/compress/shrink an image or a folder of images.
You can also run it manually: `/image-optimizer:optimize-image`.

### Try it locally (without installing)

```bash
claude --plugin-dir ./image-optimizer
```

## What it does

- **Auto-trim** the transparent border (no manual crop — finds the content edge).
- **Resize** down to a target width (aspect kept, never upscales).
- **Convert** to WebP with transparency, or PNG/JPEG if you ask.
- **Batch** a whole folder; reports before/after size and % saved per file.
- Leaves the original source untouched.

### Presets

| preset | width | quality | use for |
|--------|-------|---------|---------|
| `miniapp` (default) | 1280 | 82 | mobile / Telegram mini-app assets |
| `thumbnail` | 256 | 80 | list thumbnails |
| `hero` | 1600 | 85 | full-bleed backgrounds |
| `icon` | 128 | 90 | icons / avatars |

### Manual script use

The helper is a plain Node script — usable outside Claude too:

```bash
node image-optimizer/skills/optimize-image/scripts/optimize.cjs <image-or-folder> \
  [--preset miniapp|thumbnail|hero|icon] [--width N] [--quality Q] \
  [--format webp|png|jpeg] [--no-trim] [--out path]
```

## Requirements

- Node.js (the skill installs `sharp` itself into a cache on first run).

## License

MIT
