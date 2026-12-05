// Spannungsfall auf Leitungen berechnen (Wechselstrom, Drehstrom, Gleichstrom).
// Vereinfachte Formel ohne Blindwiderstand der Leitung, wie im Tabellenbuch:
//   1~ und DC:  ΔU = 2 · L · I · cos φ / (κ · A)
//   3~:         ΔU = √3 · L · I · cos φ / (κ · A)
// L = einfache Leitungslänge in m, A = Querschnitt in mm², κ = Leitfähigkeit in m/(Ω·mm²).

/** Genormte Leiterquerschnitte in mm². */
export const QUERSCHNITTE = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];

/** Leitfähigkeit bei 20 °C und Temperaturbeiwert. */
export const MATERIAL = {
  cu: { name: 'Kupfer', kappa20: 56, alpha: 0.00393 },
  al: { name: 'Aluminium', kappa20: 35, alpha: 0.00403 },
};

/** Netzarten mit Faktor in der Formel und üblicher Nennspannung. */
export const NETZ = {
  '1': { name: 'Wechselstrom 1~', faktor: 2, spannung: 230 },
  '3': { name: 'Drehstrom 3~', faktor: Math.sqrt(3), spannung: 400 },
  dc: { name: 'Gleichstrom', faktor: 2, spannung: 24 },
};

const pruefe = (name, wert, { min = 0, gleich = false } = {}) => {
  if (typeof wert !== 'number' || !Number.isFinite(wert) || (gleich ? wert < min : wert <= min)) {
    throw new RangeError(`${name} muss eine Zahl größer als ${min} sein.`);
  }
};

/** Leitfähigkeit κ in m/(Ω·mm²) bei der angegebenen Leitertemperatur. */
export function kappa(material = 'cu', temperatur = 20) {
  const m = MATERIAL[material];
  if (!m) throw new RangeError(`Unbekanntes Material: ${material}`);
  return m.kappa20 / (1 + m.alpha * (temperatur - 20));
}

function grundwerte(e) {
  const netz = NETZ[e.netz ?? '1'];
  if (!netz) throw new RangeError(`Unbekannte Netzart: ${e.netz}`);
  const cosphi = e.netz === 'dc' ? 1 : e.cosphi ?? 1;
  pruefe('Spannung', e.spannung ?? netz.spannung);
  pruefe('Länge', e.laenge);
  pruefe('Strom', e.strom);
  if (!(cosphi > 0 && cosphi <= 1)) throw new RangeError('cos φ muss zwischen 0 und 1 liegen.');
  return {
    k: netz.faktor,
    U: e.spannung ?? netz.spannung,
    cosphi,
    kap: kappa(e.material, e.temperatur),
  };
}

/**
 * Strom aus Leistung.
 * @param {{netz?: '1'|'3'|'dc', leistung: number, spannung?: number, cosphi?: number}} e Leistung in W
 */
export function stromAusLeistung(e) {
  const netz = NETZ[e.netz ?? '1'];
  if (!netz) throw new RangeError(`Unbekannte Netzart: ${e.netz}`);
  const U = e.spannung ?? netz.spannung;
  const cosphi = e.netz === 'dc' ? 1 : e.cosphi ?? 1;
  pruefe('Leistung', e.leistung);
  pruefe('Spannung', U);
  return e.netz === '3' ? e.leistung / (Math.sqrt(3) * U * cosphi) : e.leistung / (U * cosphi);
}

/**
 * Spannungsfall berechnen.
 * @param {{netz?: '1'|'3'|'dc', spannung?: number, strom: number, laenge: number, querschnitt: number,
 *          cosphi?: number, material?: 'cu'|'al', temperatur?: number}} e
 * @returns {{volt: number, prozent: number, kappa: number, spannungAmEnde: number}}
 */
export function spannungsfall(e) {
  const { k, U, cosphi, kap } = grundwerte(e);
  pruefe('Querschnitt', e.querschnitt);
  const volt = (k * e.laenge * e.strom * cosphi) / (kap * e.querschnitt);
  return { volt, prozent: (volt / U) * 100, kappa: kap, spannungAmEnde: U - volt };
}

/**
 * Kleinster Querschnitt, bei dem der Spannungsfall den Grenzwert nicht überschreitet.
 * Prüft nur den Spannungsfall, nicht die Strombelastbarkeit.
 * @returns {{rechnerisch: number, genormt: number|null}} genormt ist null, wenn 300 mm² nicht reichen
 */
export function mindestQuerschnitt(e) {
  const { k, U, cosphi, kap } = grundwerte(e);
  pruefe('Grenzwert', e.grenzProzent);
  const rechnerisch = (k * e.laenge * e.strom * cosphi) / (kap * (e.grenzProzent / 100) * U);
  const genormt = QUERSCHNITTE.find((a) => a >= rechnerisch - 1e-9) ?? null;
  return { rechnerisch, genormt };
}

/** Größte Leitungslänge in m, bei der der Grenzwert gerade eingehalten wird. */
export function maxLaenge(e) {
  const { k, U, cosphi, kap } = grundwerte({ ...e, laenge: 1 });
  pruefe('Querschnitt', e.querschnitt);
  pruefe('Grenzwert', e.grenzProzent);
  return ((e.grenzProzent / 100) * U * kap * e.querschnitt) / (k * e.strom * cosphi);
}
