import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spannungsfall, mindestQuerschnitt, maxLaenge, stromAusLeistung, kappa } from '../src/spannungsfall.js';

const nah = (ist, soll, tol = 0.005) => assert.ok(Math.abs(ist - soll) < tol, `${ist} statt ${soll}`);

test('Wechselstrom: 16 A, 20 m, 1,5 mm² Kupfer', () => {
  const r = spannungsfall({ netz: '1', strom: 16, laenge: 20, querschnitt: 1.5 });
  nah(r.volt, 7.619); // 2·20·16 / (56·1,5)
  nah(r.prozent, 3.313);
  nah(r.spannungAmEnde, 222.381);
});

test('Drehstrom: 32 A, 30 m, 6 mm² Kupfer', () => {
  const r = spannungsfall({ netz: '3', strom: 32, laenge: 30, querschnitt: 6 });
  nah(r.volt, 4.949); // √3·30·32 / (56·6)
  nah(r.prozent, 1.237);
});

test('cos φ verringert den Spannungsfall', () => {
  const r = spannungsfall({ netz: '3', strom: 20, laenge: 50, querschnitt: 4, cosphi: 0.8 });
  nah(r.volt, (Math.sqrt(3) * 50 * 20 * 0.8) / (56 * 4));
});

test('Gleichstrom ignoriert cos φ', () => {
  const r = spannungsfall({ netz: 'dc', spannung: 12, strom: 10, laenge: 5, querschnitt: 2.5, cosphi: 0.5 });
  nah(r.volt, 0.714); // 2·5·10 / (56·2,5)
  nah(r.prozent, 5.952);
});

test('Aluminium und Betriebstemperatur', () => {
  nah(kappa('cu', 20), 56);
  nah(kappa('cu', 70), 46.80, 0.01);
  nah(kappa('al', 20), 35);
  nah(kappa('al', 70), 29.13, 0.01);
  const cu = spannungsfall({ strom: 10, laenge: 10, querschnitt: 2.5 });
  const al = spannungsfall({ strom: 10, laenge: 10, querschnitt: 2.5, material: 'al' });
  nah(al.volt / cu.volt, 56 / 35);
});

test('Mindestquerschnitt rundet auf den nächsten genormten Wert', () => {
  const r = mindestQuerschnitt({ netz: '1', strom: 16, laenge: 20, grenzProzent: 3 });
  nah(r.rechnerisch, 1.656, 0.001);
  assert.equal(r.genormt, 2.5);
  // genau auf der Grenze bleibt es beim Wert
  const genau = mindestQuerschnitt({ netz: '1', strom: 16, laenge: 20, grenzProzent: 3.3126984 });
  assert.equal(genau.genormt, 1.5);
  // zu groß für jede Leitung
  assert.equal(mindestQuerschnitt({ strom: 400, laenge: 2000, grenzProzent: 1 }).genormt, null);
});

test('Maximale Länge passt zum Grenzwert', () => {
  const L = maxLaenge({ netz: '1', strom: 16, querschnitt: 1.5, grenzProzent: 3 });
  nah(L, 18.11, 0.01);
  nah(spannungsfall({ netz: '1', strom: 16, laenge: L, querschnitt: 1.5 }).prozent, 3);
});

test('Strom aus Leistung', () => {
  nah(stromAusLeistung({ netz: '1', leistung: 3680 }), 16);
  nah(stromAusLeistung({ netz: '3', leistung: 11000 }), 15.877); // 11-kW-Wallbox
  nah(stromAusLeistung({ netz: '3', leistung: 11000, cosphi: 0.9 }), 17.641);
});

test('verständliche Fehler bei falschen Eingaben', () => {
  assert.throws(() => spannungsfall({ strom: 10, laenge: 0, querschnitt: 1.5 }), /Länge/);
  assert.throws(() => spannungsfall({ strom: 10, laenge: 5, querschnitt: 1.5, cosphi: 1.2 }), /cos φ/);
  assert.throws(() => spannungsfall({ strom: NaN, laenge: 5, querschnitt: 1.5 }), /Strom/);
  assert.throws(() => spannungsfall({ netz: 'x', strom: 1, laenge: 5, querschnitt: 1.5 }), /Netzart/);
});
