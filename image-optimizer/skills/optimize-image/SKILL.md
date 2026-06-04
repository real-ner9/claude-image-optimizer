---
name: optimize-image
description: Optimize, compress, shrink, or resize images and asset files. Auto-trims transparent borders, downscales to a target width, and converts PNG/JPG/etc. to WebP with alpha preserved — typically 80-98% smaller. Use when the user wants to compress/optimize/shrink an image, reduce asset weight, convert to WebP, crop empty transparent space, or batch-process a folder of images.
allowed-tools: Bash(node *), Read, Glob
---

# Optimize images

Optimize image assets with a bundled Node script. It uses `sharp` and
self-installs it on first run (one-time), so it works on any machine without
adding a dependency to the user's project.

## Run it

Single image:

```
node "$CLAUDE_SKILL_DIR/scripts/optimize.cjs" <path-to-image> [flags]
```

Whole folder (batches every image in it):

```
node "$CLAUDE_SKILL_DIR/scripts/optimize.cjs" <path-to-folder> [flags]
```

If `$CLAUDE_SKILL_DIR` is not set in the shell, use the absolute path to this
skill's `scripts/optimize.cjs`.

## Flags

- `--preset <miniapp|thumbnail|hero|icon>` — width + quality defaults (default: `miniapp`)
- `--width <px>` — target width; aspect preserved, never upscales
- `--quality <1-100>` — output quality (default per preset)
- `--format <webp|png|jpeg>` — output format (default `webp`, keeps transparency)
- `--no-trim` — keep transparent borders (default: auto-trim them)
- `--out <path>` — explicit output file (single-image input only)

Presets: `miniapp` w1280 q82 · `thumbnail` w256 q80 · `hero` w1600 q85 · `icon` w128 q90.

## Behavior & reporting

- Output is written next to the input as `<name>.<format>` unless `--out` is given.
- The original source file is left untouched (PNG→WebP keeps the PNG). **Never
  delete the source** unless the user explicitly asks.
- The script prints before/after dimensions and size and the % reduction —
  relay that to the user and confirm the output path.

## When the user is vague

Pick the `miniapp` preset (good for Telegram mini-app / mobile web assets). For
icons/avatars use `thumbnail` or `icon`; for full-bleed backgrounds use `hero`.
Ask only if the intended display size is genuinely unclear.
