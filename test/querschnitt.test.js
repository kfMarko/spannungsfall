import { test } from 'node:test';
import assert from 'node:assert/strict';
import { querschnitt, tabellenwert, faktorHaeufung, schutzFuer } from '../src/querschnitt.js';

test('Tabellenwerte Kupfer PVC 30 °C', () => {
  assert.equal(tabellenwert('C', 2, 1.5), 19.5);
  assert.equal(tabellenwert('C', 3, 2.5), 24);
  assert.equal(tabellenwert('B2', 3, 6), 34);
  assert.equal(tabellenwert('A1', 2, 10), 46);
  assert.equal(tabellenwert('E', 3, 16), 80);
  assert.throws(() => tabellenwert('Z', 2, 1.5), /Verlegeart/);
  assert.throws(() => tabellenwert('C', 2, 3), /Querschnitt/);
});

test('B16 in Verlegeart C, ein Stromkreis: 1,5 mm²', () => {
  const r = querschnitt({ netz: '1', strom: 16, verlegeart: 'C' });
  assert.equal(r.schutz, 16);
  assert.equal(r.querschnitt, 1.5);
  assert.equal(r.grund, 'strom');
  assert.equal(r.iz, 19.5);
});

test('Häufung mit 3 Stromkreisen erzwingt 2,5 mm²', () => {
  const r = querschnitt({ netz: '1', strom: 16, verlegeart: 'C', stromkreise: 3 });
  assert.equal(r.faktor, 0.7);
  assert.equal(r.querschnitt, 2.5);
  assert.ok(Math.abs(r.iz - 18.9) < 1e-9);
});

test('Drehstrom 32 A: C reicht mit 4 mm², A1 braucht 10 mm²', () => {
  assert.equal(querschnitt({ netz: '3', strom: 32, verlegeart: 'C' }).querschnitt, 4);
  assert.equal(querschnitt({ netz: '3', strom: 32, verlegeart: 'A1' }).querschnitt, 10);
});

test('Umgebungstemperatur wirkt sich aus', () => {
  // 24 A · 1,06 = 25,44 A ≥ 25 A
  assert.equal(querschnitt({ netz: '3', strom: 25, verlegeart: 'C', umgebung: 25 }).querschnitt, 2.5);
  assert.equal(querschnitt({ netz: '3', strom: 25, verlegeart: 'C', umgebung: 30 }).querschnitt, 4);
  assert.equal(querschnitt({ netz: '3', strom: 25, verlegeart: 'C', umgebung: 40 }).querschnitt, 4);
});

test('lange Leitung: Spannungsfall bestimmt den Querschnitt', () => {
  const r = querschnitt({ netz: '1', strom: 16, verlegeart: 'C', laenge: 30, grenzProzent: 3 });
  assert.equal(r.nachStrom, 1.5);
  assert.equal(r.nachSpannung, 2.5);
  assert.equal(r.querschnitt, 2.5);
  assert.equal(r.grund, 'spannungsfall');
  assert.ok(r.spannungsfall.prozent <= 3);
});

test('größere Sicherung als Betriebsstrom', () => {
  const r = querschnitt({ netz: '1', strom: 10, schutz: 20, verlegeart: 'C' });
  assert.equal(r.querschnitt, 2.5); // 27 A ≥ 20 A, 1,5 mm² nur 19,5 A
  assert.throws(() => querschnitt({ netz: '1', strom: 20, schutz: 16, verlegeart: 'C' }), /kleiner als der Betriebsstrom/);
});

test('außerhalb der Tabelle gibt es kein Ergebnis', () => {
  assert.equal(querschnitt({ netz: '3', strom: 250, verlegeart: 'A2' }).querschnitt, null);
});

test('Hilfsfunktionen', () => {
  assert.equal(schutzFuer(14), 16);
  assert.equal(schutzFuer(16), 16);
  assert.equal(faktorHaeufung(10), 0.45);
});
