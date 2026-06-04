#!/usr/bin/env node
'use strict';
/*
 * image-optimizer — trim transparent borders, resize, and convert images to
 * WebP (alpha-preserving) in one pass. Self-installs `sharp` on first run so it
 * works in any environment (no project dependency required).
 *
 * Usage:
 *   node optimize.cjs <image-or-folder> [flags]
 *
 * Flags:
 *   --preset <miniapp|thumbnail|hero|icon>  width+quality defaults (default: miniapp)
 *   --width <px>      target width, aspect preserved, never upscales
 *   --quality <1-100> output quality (default per preset)
 *   --format <webp|png|jpeg>  output format (default webp; keeps transparency)
 *   --no-trim         keep transparent borders (default: auto-trim them)
 *   --out <path>      explicit output file (single-file input only)
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const PRESETS = {
  miniapp: { width: 1280, quality: 82, format: 'webp' },
  thumbnail: { width: 256, quality: 80, format: 'webp' },
  hero: { width: 1600, quality: 85, format: 'webp' },
  icon: { width: 128, quality: 90, format: 'webp' },
};
const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff', '.gif', '.avif']);

// Load sharp; install it into a persistent cache on first use.
function loadSharp() {
  try {
    return require('sharp');
  } catch {
    /* not present — install below */
  }
  const depsDir =
    process.env.CLAUDE_PLUGIN_DATA ||
    path.join(os.homedir(), '.cache', 'claude-image-optimizer');
  fs.mkdirSync(depsDir, { recursive: true });
  const local = path.join(depsDir, 'node_modules', 'sharp');
  if (!fs.existsSync(local)) {
    process.stderr.write('[image-optimizer] first run — installing sharp (one-time)…\n');
    const pkg = path.join(depsDir, 'package.json');
    if (!fs.existsSync(pkg)) {
      fs.writeFileSync(pkg, '{"name":"claude-image-optimizer-deps","private":true}\n');
    }
    execSync('npm install sharp --no-audit --no-fund --loglevel=error', {
      cwd: depsDir,
      stdio: 'inherit',
    });
  }
  return require(local);
}

function parseArgs(argv) {
  const args = { _: [], trim: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--no-trim') args.trim = false;
    else if (a === '--preset') args.preset = argv[++i];
    else if (a === '--width') args.width = parseInt(argv[++i], 10);
    else if (a === '--quality') args.quality = parseInt(argv[++i], 10);
    else if (a === '--format') args.format = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (!a.startsWith('--')) args._.push(a);
  }
  return args;
}

function human(bytes) {
  return bytes >= 1024 * 1024
    ? (bytes / 1048576).toFixed(2) + ' MB'
    : (bytes / 1024).toFixed(1) + ' KB';
}

async function optimizeOne(sharp, input, opts) {
  const before = fs.statSync(input).size;
  const meta0 = await sharp(input).metadata();
  let pipe = sharp(input, { failOn: 'none' });
  if (opts.trim) {
    try {
      pipe = pipe.trim({ threshold: 10 });
    } catch {
      /* nothing to trim */
    }
  }
  if (opts.width) pipe = pipe.resize({ width: opts.width, withoutEnlargement: true });
  if (opts.format === 'webp') pipe = pipe.webp({ quality: opts.quality, alphaQuality: 95, effort: 6 });
  else if (opts.format === 'png') pipe = pipe.png({ compressionLevel: 9 });
  else if (opts.format === 'jpeg') pipe = pipe.jpeg({ quality: opts.quality });

  const out =
    opts.out ||
    path.join(path.dirname(input), path.basename(input, path.extname(input)) + '.' + opts.format);
  // Write to a temp file then rename — safe even when overwriting the source.
  const tmp = out + '.tmp-' + process.pid;
  const info = await pipe.toFile(tmp);
  fs.renameSync(tmp, out);

  const after = fs.statSync(out).size;
  const pct = (100 * (1 - after / before)).toFixed(1);
  console.log(
    `${path.basename(input)}  ${meta0.width}x${meta0.height} ${human(before)}  ->  ` +
      `${path.basename(out)}  ${info.width}x${info.height} ${human(after)}  (-${pct}%)`,
  );
  return { before, after };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const target = args._[0];
  if (!target) {
    console.error(
      'usage: optimize.cjs <image-or-folder> [--preset miniapp|thumbnail|hero|icon] ' +
        '[--width N] [--quality Q] [--format webp|png|jpeg] [--no-trim] [--out path]',
    );
    process.exit(1);
  }
  if (!fs.existsSync(target)) {
    console.error('not found: ' + target);
    process.exit(1);
  }
  const preset = PRESETS[args.preset] || PRESETS.miniapp;
  const opts = {
    trim: args.trim,
    width: args.width != null ? args.width : preset.width,
    quality: args.quality != null ? args.quality : preset.quality,
    format: args.format || preset.format,
    out: args.out,
  };

  const sharp = loadSharp();
  const stat = fs.statSync(target);
  let inputs;
  if (stat.isDirectory()) {
    inputs = fs
      .readdirSync(target)
      .filter((f) => IMG_EXT.has(path.extname(f).toLowerCase()))
      .map((f) => path.join(target, f));
    if (opts.out) {
      console.error('--out ignored for folder input');
      opts.out = undefined;
    }
  } else {
    inputs = [target];
  }
  if (inputs.length === 0) {
    console.error('no images found in ' + target);
    process.exit(1);
  }

  let tb = 0;
  let ta = 0;
  for (const inp of inputs) {
    const r = await optimizeOne(sharp, inp, {
      ...opts,
      out: inputs.length === 1 ? opts.out : undefined,
    });
    tb += r.before;
    ta += r.after;
  }
  if (inputs.length > 1) {
    console.log(
      `\nTotal: ${human(tb)} -> ${human(ta)}  (-${(100 * (1 - ta / tb)).toFixed(1)}%, ${inputs.length} files)`,
    );
  }
}

main().catch((e) => {
  console.error(e && e.message ? e.message : e);
  process.exit(1);
});
