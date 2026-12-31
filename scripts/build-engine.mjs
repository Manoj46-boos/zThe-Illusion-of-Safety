#!/usr/bin/env node
/**
 * Compile the engine (src/lib/engine → .render-check-build, CommonJS) for the
 * offline harnesses (frame dumps, preview clips, the headless render).
 * Rebuilds when any source is newer than the build.
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');
const FILES = [
  'theme', 'easing', 'effects', 'presenter', 'textfx', 'charts',
  'scene-context', 'scenes-open', 'scenes-market', 'scenes-cases', 'scenes-close',
  'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
  'score', 'audio', 'beds', 'pipeline-helpers',
];
const srcs = FILES.map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter((f) => fs.existsSync(f));

export function ensureBuild(force = false) {
  const stamp = path.join(BUILD, 'director.js');
  const stale = force || !fs.existsSync(stamp) || srcs.some((f) => {
    try { return fs.statSync(f).mtimeMs > fs.statSync(stamp).mtimeMs; } catch { return true; }
  });
  if (stale) {
    fs.mkdirSync(BUILD, { recursive: true });
    execSync(
      [path.join(REPO, 'node_modules', '.bin', 'tsc'), ...srcs,
        '--outDir', BUILD, '--module', 'commonjs', '--moduleResolution', 'node',
        '--target', 'es2022', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule'].join(' '),
      { stdio: 'inherit', cwd: REPO }
    );
  }
  return BUILD;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  ensureBuild(process.argv.includes('--force'));
  console.log('[build] engine compiled →', path.relative(REPO, BUILD));
}
