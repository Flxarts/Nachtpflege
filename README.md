# NachtPflege – Sicher durch die Nacht

Web-App (Schulprototyp) für Pflegekräfte im Nachtdienst: Sie erinnert an die Kontrolle von Inkontinenzeinlagen, dokumentiert Kontrollen und Hautbefunde und erstellt die Dienstübergabe.

> **Hinweis:** Schulprototyp mit ausschließlich erfundenen Daten. Nicht für die echte Pflegedokumentation verwenden, solange Datenschutz, Datensicherheit und fachliche Anforderungen nicht geprüft sind.

## Starten

Keine Installation und kein Build nötig: reines HTML, CSS und JavaScript.

- **Direkt:** `index.html` im Browser öffnen, oder
- **Mit lokalem Server** (empfohlen, z. B. für Smartphone im WLAN):
  ```bash
  python3 -m http.server 8000
  ```
  dann `http://localhost:8000` aufrufen.

**Demo-Zugang:** beliebiger Name/Kürzel, PIN **1234** (in den Einstellungen änderbar).

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Start** | Begrüßung, Datum und Uhrzeit, offene, erledigte und überfällige Kontrollen, rote Warnung bei Überfälligkeit, großer Button „Kontrolle dokumentieren“, Hinweise zur Haut, alle Bewohner nach Dringlichkeit sortiert |
| **Bewohner** | Liste mit Suche; anlegen, bearbeiten, inaktiv setzen, löschen; Zimmer, Pflegehinweis; Kontrollzeiten als **Intervall** (1–6 Std.) oder als **feste Uhrzeiten**; Verlauf je Bewohner |
| **Erinnerungen** | Status *Geplant*, *Jetzt fällig* (mit einstellbarer Vorwarnzeit) und *Überfällig*; Warnmeldung, Signalton, Vibration, optional Systembenachrichtigung; Glocke mit Zähler im Kopfbereich |
| **Dokumentation** | Ein-Klick-Button „Trocken“; ausführliches Formular: trocken, nass oder verschmutzt, Wechsel ja/nein, Hautkontrolle (Rötung, Reizung, aufgeweichte Haut, offene Stelle, Blasenbildung, Sonstiges) mit Beschreibung, Notiz. Zeit wird automatisch gespeichert. Rückgängig-Funktion und Stornieren mit Protokoll |
| **Übergabe** | Kennzahlen, Zusammenfassung des Nachtdienstes, Status je Bewohner, Hautauffälligkeiten, Notizen, Übergabenotiz; kopieren, drucken, „Dienst beenden“ mit Archiv früherer Dienste |
| **Einstellungen** | Vorwarnzeit, Standardintervall, Ton, Vibration, Benachrichtigungen, Nachtmodus (dunkel), automatische Sperre, PIN ändern, JSON-Export, Beispieldaten wiederherstellen, alle Daten löschen |

## Datenschutz & Sicherheit (Prototyp)

- Nur erfundene Beispieldaten; keine echten Namen oder Gesundheitsdaten eingeben.
- Zugang per PIN (als Hash gespeichert), automatische Sperre bei Inaktivität, manuelle Sperre über das Schloss-Symbol.
- Daten liegen **nur lokal** im Browser (`localStorage`), unverschlüsselt, ohne Serverübertragung.
- Für einen echten Einsatz wären u. a. nötig: personenbezogene Benutzerkonten mit Rollen, verschlüsselte Speicherung, Server mit Zugriffsprotokoll und Datensicherung, DSGVO-Prüfung, Anbindung an die Pflegedokumentation der Einrichtung.

## Aufbau

```
index.html            App-Gerüst und Navigation
css/styles.css        Design (Dunkelblau #144995, Orange #FF7400), responsiv, Nachtmodus, Druck
js/app.js             Logik: Anmeldung, Fälligkeiten, Erinnerungen, Dokumentation, Übergabe, Speicherung
manifest.webmanifest  Installierbar als Web-App
icons/icon.svg        App-Symbol
```
