#!/usr/bin/env node
/*
 * Erstellt die passwortgeschützte Version von NachtPflege für GitHub Pages (Ordner docs/).
 *
 * Die komplette App (HTML, CSS, JS) wird zu einer Datei zusammengefasst und mit
 * AES-256-GCM verschlüsselt. Der Schlüssel wird per PBKDF2-SHA-256 (600 000 Runden)
 * aus dem Passwort abgeleitet. Auf GitHub Pages liegt nur der verschlüsselte Inhalt
 * und eine Passwortmaske, die ihn im Browser entschlüsselt.
 *
 * Aufruf:   NACHTPFLEGE_PASSWORD='geheim' node tools/build-pages.mjs
 * Das Passwort wird NICHT im Repository gespeichert.
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'docs');
const password = process.env.NACHTPFLEGE_PASSWORD;
if (!password || password.length < 8) {
  console.error('Bitte ein Passwort (mind. 8 Zeichen) in NACHTPFLEGE_PASSWORD angeben.');
  process.exit(1);
}
const ITERATIONS = 600000;

// 1. App zu einer einzigen HTML-Datei zusammenfassen
const read = (p) => readFileSync(join(root, p), 'utf8');
const css = read('css/styles.css');
const js = read('js/app.js');
const iconSvg = read('icons/icon.svg');
const iconData = 'data:image/svg+xml;base64,' + Buffer.from(iconSvg).toString('base64');
if (/<\/script/i.test(js)) throw new Error('app.js enthält "</script" – kann nicht eingebettet werden.');

let app = read('index.html')
  .replace('<link rel="stylesheet" href="css/styles.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script src="js/app.js"></script>', () => `<script>\n${js.replaceAll('icons/icon.svg', iconData)}\n</script>`)
  .replace('href="icons/icon.svg"', `href="${iconData}"`);
for (const needle of ['css/styles.css', 'js/app.js']) {
  if (app.includes(needle)) throw new Error(`Einbetten fehlgeschlagen: ${needle}`);
}

// 2. Verschlüsseln
const enc = new TextEncoder();
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
  baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt'],
);
const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(app)));
const b64 = (u8) => Buffer.from(u8).toString('base64');
const payload = JSON.stringify({ v: 1, it: ITERATIONS, s: b64(salt), i: b64(iv), c: b64(cipher) });

// 3. Passwortmaske schreiben
const gate = read('tools/gate.html')
  .replaceAll('__ICON__', iconData)
  .replace('__PAYLOAD__', () => payload.replace(/</g, '\\u003c'));
mkdirSync(join(out, 'icons'), { recursive: true });
writeFileSync(join(out, 'index.html'), gate);
copyFileSync(join(root, 'icons/icon.svg'), join(out, 'icons/icon.svg'));
copyFileSync(join(root, 'manifest.webmanifest'), join(out, 'manifest.webmanifest'));
writeFileSync(join(out, '.nojekyll'), '');
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(`docs/ erstellt (${(gate.length / 1024).toFixed(0)} KB, verschlüsselt mit AES-256-GCM, PBKDF2 ${ITERATIONS} Runden).`);
