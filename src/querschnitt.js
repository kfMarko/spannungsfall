// Querschnitt nach Strombelastbarkeit und Spannungsfall bestimmen.
// Strombelastbarkeit für Kupferleiter mit PVC-Isolierung (70 °C) nach IEC 60364-5-52
// (Tabellen B.52.2, B.52.4, B.52.10), Bezugstemperatur 30 °C.
// Korrekturfaktoren: Umgebungstemperatur (B.52.14), Häufung gebündelt (B.52.17, Zeile 1).

import { QUERSCHNITTE, mindestQuerschnitt, spannungsfall } from './spannungsfall.js';

export const QS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];

/** Verlegearten mit Beschreibung. */
export const VERLEGEARTEN = {
  A1: 'Aderleitungen im Rohr in wärmegedämmter Wand',
  A2: 'Mehradrige Leitung im Rohr in wärmegedämmter Wand',
  B1: 'Aderleitungen im Rohr auf oder in der Wand',
  B2: 'Mehradrige Leitung im Rohr auf oder in der Wand',
  C: 'Leitung direkt auf oder in der Wand (z. B. NYM unter Putz)',
  E: 'Mehradrige Leitung frei in Luft, mit Abstand zur Wand',
};

// Strombelastbarkeit in A bei 30 °C, Reihenfolge wie QS.
const TABELLE = {
  2: {
    A1: [14.5, 19.5, 26, 34, 46, 61, 80, 99, 119, 151, 182, 210],
    A2: [14, 18.5, 25, 32, 43, 57, 75, 92, 110, 139, 167, 192],
    B1: [17.5, 24, 32, 41, 57, 76, 101, 125, 151, 192, 232, 269],
    B2: [16.5, 23, 30, 38, 52, 69, 90, 111, 133, 168, 201, 232],
    C: [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299],
    E: [22, 30, 40, 51, 70, 94, 119, 148, 180, 232, 282, 328],
  },
  3: {
    A1: [13.5, 18, 24, 31, 42, 56, 73, 89, 108, 136, 164, 188],
    A2: [13, 17.5, 23, 29, 39, 52, 68, 83, 99, 125, 150, 172],
    B1: [15.5, 21, 28, 36, 50, 68, 89, 110, 134, 171, 207, 239],
    B2: [15, 20, 27, 34, 46, 62, 80, 99, 118, 149, 179, 206],
    C: [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259],
    E: [18.5, 25, 34, 43, 60, 80, 101, 126, 153, 196, 238, 276],
  },
};

const TEMPERATUR = { 10: 1.22, 15: 1.17, 20: 1.12, 25: 1.06, 30: 1, 35: 0.94, 40: 0.87, 45: 0.79, 50: 0.71, 55: 0.61, 60: 0.5 };
const HAEUFUNG = { 1: 1, 2: 0.8, 3: 0.7, 4: 0.65, 5: 0.6, 6: 0.57, 7: 0.54, 8: 0.52, 9: 0.5, 12: 0.45, 16: 0.41, 20: 0.38 };

/** Genormte Bemessungsströme von Leitungsschutzschaltern und Sicherungen in A. */
export const SCHUTZ = [6, 10, 13, 16, 20, 25, 32, 35, 40, 50, 63, 80, 100, 125, 160, 200, 250];

export const TEMPERATUREN = Object.keys(TEMPERATUR).map(Number);
export const STROMKREISE = Object.keys(HAEUFUNG).map(Number);

/** Faktor für die Umgebungstemperatur (PVC). */
export function faktorTemperatur(t) {
  const f = TEMPERATUR[t];
  if (f === undefined) throw new RangeError(`Umgebungstemperatur ${t} °C nicht in der Tabelle.`);
  return f;
}

/** Faktor für Häufung (gebündelt). Zwischenwerte werden auf die nächste größere Anzahl gerundet. */
export function faktorHaeufung(n) {
  if (!(n >= 1)) throw new RangeError('Anzahl der Stromkreise muss mindestens 1 sein.');
  const k = STROMKREISE.find((x) => x >= n) ?? 20;
  return HAEUFUNG[k];
}

/** Strombelastbarkeit Iz in A aus der Tabelle (ohne Korrektur). */
export function tabellenwert(verlegeart, adern, querschnitt) {
  const reihe = TABELLE[adern]?.[verlegeart];
  if (!reihe) throw new RangeError(`Unbekannte Verlegeart ${verlegeart} oder Aderzahl ${adern}.`);
  const i = QS.indexOf(querschnitt);
  if (i === -1) throw new RangeError(`Querschnitt ${querschnitt} mm² nicht in der Tabelle.`);
  return reihe[i];
}

/** Kleinster genormter Schutzorgan-Nennstrom, der mindestens Ib ist. */
export function schutzFuer(ib) {
  return SCHUTZ.find((s) => s >= ib - 1e-9) ?? null;
}

/**
 * Querschnitt bestimmen.
 * Bedingungen: Ib ≤ In ≤ Iz (für LS-Schalter und gG-Sicherungen ist I2 ≤ 1,45 · Iz damit erfüllt)
 * und Spannungsfall ≤ Grenzwert.
 * @param {{netz?: '1'|'3', strom: number, schutz?: number, verlegeart: string, umgebung?: number,
 *          stromkreise?: number, laenge?: number, grenzProzent?: number, cosphi?: number, spannung?: number}} e
 */
export function querschnitt(e) {
  const netz = e.netz ?? '1';
  const adern = netz === '3' ? 3 : 2;
  if (!(e.strom > 0)) throw new RangeError('Strom muss größer als 0 sein.');
  const In = e.schutz ?? schutzFuer(e.strom);
  if (!In) throw new RangeError('Für diesen Strom gibt es kein Schutzorgan in der Liste.');
  if (In < e.strom) throw new RangeError(`Die Sicherung (${In} A) ist kleiner als der Betriebsstrom (${e.strom} A).`);
  const fT = faktorTemperatur(e.umgebung ?? 30);
  const fH = faktorHaeufung(e.stromkreise ?? 1);
  const f = fT * fH;

  const nachStrom = QS.find((a) => tabellenwert(e.verlegeart, adern, a) * f >= In - 1e-9) ?? null;

  let nachSpannung = null;
  if (e.laenge > 0) {
    const m = mindestQuerschnitt({
      netz, strom: e.strom, laenge: e.laenge, grenzProzent: e.grenzProzent ?? 3,
      cosphi: e.cosphi, spannung: e.spannung,
    });
    nachSpannung = m.genormt;
    if (nachSpannung === null) nachSpannung = Infinity;
  }

  let ergebnis = null;
  if (nachStrom !== null && nachSpannung !== Infinity) {
    const noetig = Math.max(nachStrom, nachSpannung ?? 0);
    ergebnis = QUERSCHNITTE.find((a) => a >= noetig) ?? null;
    if (ergebnis !== null && ergebnis > QS[QS.length - 1]) ergebnis = null;
  }

  const izTabelle = ergebnis ? tabellenwert(e.verlegeart, adern, ergebnis) : null;
  return {
    adern,
    schutz: In,
    faktor: f,
    faktorTemperatur: fT,
    faktorHaeufung: fH,
    nachStrom,
    nachSpannung: nachSpannung === Infinity ? null : nachSpannung,
    querschnitt: ergebnis,
    grund: ergebnis === null ? null : nachSpannung && nachSpannung > (nachStrom ?? 0) ? 'spannungsfall' : 'strom',
    izTabelle,
    iz: izTabelle === null ? null : izTabelle * f,
    spannungsfall: ergebnis && e.laenge > 0
      ? spannungsfall({ netz, strom: e.strom, laenge: e.laenge, querschnitt: ergebnis, cosphi: e.cosphi, spannung: e.spannung })
      : null,
  };
}
