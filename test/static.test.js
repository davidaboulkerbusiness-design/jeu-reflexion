/* Cohérence des fichiers de l'application : hors ligne, installation, textes. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('le service worker met en cache tous les fichiers du jeu, et ils existent', () => {
  const list = JSON.parse(read('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  for (const f of list) if (f !== './') assert.ok(fs.existsSync(path.join(root, f)), f + ' manque');
  const html = read('index.html');
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 7);
  for (const r of refs) assert.ok(list.includes(r), r + ' est utilisé par la page mais absent du cache hors ligne');
});

test('manifeste valide pour une installation sur écran d’accueil', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.strictEqual(m.display, 'standalone');
  assert.strictEqual(m.start_url, './');
  assert.ok(m.name && m.short_name && m.icons.length >= 2);
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(root, i.src)), i.src);
  const png = fs.readFileSync(path.join(root, 'icons/apple-touch-icon.png'));
  assert.strictEqual(png.readUInt32BE(16), 180, 'icône iPhone en 180 px');
});

test('la page est prête pour l’iPhone', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="fr">/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.match(html, /apple-touch-icon/);
  assert.match(read('style.css'), /safe-area-inset-bottom/);
});

test('aucun point d’exclamation dans les textes', () => {
  for (const f of ['IDEE.md', 'README.md', 'AMBITION.md', 'manifest.webmanifest']) assert.ok(!read(f).includes('!'), f);
  const html = read('index.html').replace('<!doctype html>', '');
  assert.ok(!html.includes('!'), 'index.html');
  // Dans le code, on ne regarde que les chaînes de caractères.
  for (const f of ['app.js', 'levels.js']) {
    const strings = read(f).match(/'(?:[^'\\\n]|\\.)*'/g) || [];
    for (const s of strings) assert.ok(!/[A-Za-zÀ-ÿ.\s]!/.test(s) || /^'<|important/.test(s), f + ' : ' + s);
  }
});

test('aucune ressource externe : le jeu ne dépend d’aucun serveur tiers', () => {
  for (const f of ['index.html', 'style.css', 'app.js', 'engine.js', 'sw.js', 'fx.js', 'audio.js', 'haptics.js', 'daily.js', 'levels.js']) {
    assert.ok(!/https?:\/\//.test(read(f)), f + ' contient une adresse externe');
  }
});
