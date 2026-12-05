# Spannungsfall- und Querschnitts-Rechner

Zwei Rechner für Leitungen: Spannungsfall und Querschnitt. Beide laufen im Browser, funktionieren am Handy und brauchen keine Installation.

**Direkt benutzen:**
- Spannungsfall: https://kfmarko.github.io/spannungsfall/
- Querschnitt: https://kfmarko.github.io/spannungsfall/querschnitt.html

*English: A free voltage drop and cable size calculator for electricians (single-phase, three-phase, DC). Runs in the browser, works on phones, no dependencies, MIT-licensed.*

## Warum

Auf der Baustelle will man schnell wissen, ob eine Leitung reicht. Die Formel steht im Tabellenbuch, aber das liegt meistens im Auto. Viele Rechner-Apps sind voll Werbung oder kosten Geld. Dieser Rechner ist kostenlos und quelloffen, und jeder kann nachsehen, wie er rechnet.

## Spannungsfall-Rechner

- Wechselstrom (230 V), Drehstrom (400 V) und Gleichstrom, die Spannung lässt sich frei einstellen
- Eingabe als Strom in A oder als Leistung in kW, mit cos φ
- Kupfer und Aluminium, Leitertemperatur 20 °C oder 70 °C
- Ergebnis in Volt und Prozent, mit Ampel gegen deinen Grenzwert (Standard: 3 % nach DIN 18015-1)
- Größte Leitungslänge für den gewählten Querschnitt
- Kleinster genormter Querschnitt, der den Grenzwert einhält
- Link zur Rechnung teilen, zum Beispiel mit dem Kollegen oder fürs Protokoll

## Wie er rechnet

```
1~ und DC:  ΔU = 2  · L · I · cos φ / (κ · A)
3~:         ΔU = √3 · L · I · cos φ / (κ · A)
ΔU in %  =  ΔU / U · 100
```

L ist die einfache Leitungslänge in m, A der Querschnitt in mm², κ die Leitfähigkeit: Kupfer 56, Aluminium 35 m/(Ω·mm²) bei 20 °C. Bei 70 °C wird κ über den Temperaturbeiwert umgerechnet (Kupfer 46,8, Aluminium 29,1).

### Grenzen

- Diese Seite prüft **nur den Spannungsfall**. Die Strombelastbarkeit prüft der Querschnitts-Rechner, die Abschaltbedingungen musst du extra prüfen.
- Der Blindwiderstand der Leitung wird nicht berücksichtigt, wie im Tabellenbuch. Bei großen Querschnitten (etwa ab 50 mm²) und cos φ unter 1 liegt der echte Wert etwas höher.
- Das Ergebnis ersetzt keine Planung durch eine Elektrofachkraft.

## Querschnitts-Rechner

Bestimmt den kleinsten Querschnitt für Kupferleitungen mit PVC-Isolierung (z. B. NYM), der zwei Bedingungen erfüllt:

1. **Strombelastbarkeit:** I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub>. I<sub>z</sub> kommt aus den Tabellen der IEC 60364-5-52 (Verlegearten A1, A2, B1, B2, C, E; 2 oder 3 belastete Adern) und wird mit den Faktoren für Umgebungstemperatur und Häufung korrigiert. Bei LS-Schaltern und gG-Sicherungen ist damit auch I<sub>2</sub> ≤ 1,45 · I<sub>z</sub> erfüllt.
2. **Spannungsfall:** höchstens der eingestellte Grenzwert, gerechnet wie oben.

Der Rechner zeigt, welche Bedingung den Querschnitt bestimmt, und alle Zwischenwerte zum Nachprüfen.

Grenzen: Die Tabellenwerte gelten für 30 °C Umgebung. Die deutsche DIN VDE 0298-4 bezieht sich auf 25 °C, deshalb können einzelne Werte leicht abweichen. Häufung ist für gebündelte Leitungen gerechnet, das ist der strengste Fall. Abschaltbedingung, Kurzschlussfestigkeit und Oberschwingungen prüft der Rechner nicht. Querschnitte gehen bis 120 mm².

## Im eigenen Code nutzen

```js
import { spannungsfall, mindestQuerschnitt, maxLaenge, stromAusLeistung } from './src/spannungsfall.js';

spannungsfall({ netz: '3', strom: 32, laenge: 30, querschnitt: 6 });
// { volt: 4.95, prozent: 1.24, kappa: 56, spannungAmEnde: 395.05 }

mindestQuerschnitt({ netz: '1', strom: 16, laenge: 20, grenzProzent: 3 });
// { rechnerisch: 1.66, genormt: 2.5 }
```

| Funktion | Ergebnis |
|---|---|
| `spannungsfall(e)` | Spannungsfall in V und %, κ, Spannung am Verbraucher |
| `mindestQuerschnitt(e)` | kleinster Querschnitt für `grenzProzent`, rechnerisch und genormt |
| `maxLaenge(e)` | größte Länge in m für `grenzProzent` |
| `stromAusLeistung(e)` | Strom in A aus `leistung` in W |
| `kappa(material, temperatur)` | Leitfähigkeit in m/(Ω·mm²) |
| `querschnitt(e)` aus `src/querschnitt.js` | Querschnitt nach Belastbarkeit und Spannungsfall, mit Zwischenwerten |

Optionen in `e`: `netz` (`'1'`, `'3'`, `'dc'`), `spannung`, `strom`, `laenge`, `querschnitt`, `cosphi`, `material` (`'cu'`, `'al'`), `temperatur`.

Tests laufen mit Node.js 18 oder neuer, ohne zusätzliche Pakete:

```
npm test
```

## Mitmachen

Fehler gefunden oder eine Idee? Mach gern ein Issue auf. Besonders hilfreich sind Rechenbeispiele aus der Praxis, mit denen sich die Ergebnisse vergleichen lassen.

## Über das Projekt

Gebaut von einem Elektriker, für Handwerker. Mehr Werkzeuge für den Alltag auf der Baustelle sind geplant, zum Beispiel der [GAEB-Leser](https://github.com/kfMarko/gaeb-leser) für Leistungsverzeichnisse.

## Lizenz

MIT, siehe [LICENSE](LICENSE).
