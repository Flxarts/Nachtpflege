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

## Veröffentlichung auf GitHub Pages (passwortgeschützt)

Der Ordner `docs/` enthält die **verschlüsselte** Version der App für GitHub Pages:

- Die ganze App ist mit **AES-256-GCM** verschlüsselt. Der Schlüssel wird mit PBKDF2-SHA-256 (600 000 Runden) aus dem Zugangspasswort abgeleitet.
- Beim Öffnen erscheint eine **Passwortmaske** (mit Anzeigen/Verbergen-Knopf). Erst mit dem richtigen Passwort wird die App im Browser entschlüsselt.
- Innerhalb derselben Browser-Sitzung wird nicht erneut gefragt. Danach folgt wie gewohnt die PIN-Anmeldung der App.
- Das Passwort steht **nicht** im Repository.

**Pages einschalten (einmalig):** Repository → *Settings* → *Pages* → *Source: Deploy from a branch* → Branch `claude/laughing-archimedes-n86un9`, Ordner `/docs` → *Save*.

**Nach Änderungen an der App oder für ein neues Passwort** neu bauen und `docs/` committen:

```bash
NACHTPFLEGE_PASSWORD='Neues-Passwort' node tools/build-pages.mjs
```

> Grenzen: GitHub Pages ist statisches Hosting ohne serverseitigen Login. Der Schutz beruht auf der Verschlüsselung. Bei einem **öffentlichen** Repository ist der unverschlüsselte Quellcode (nur erfundene Beispieldaten) auf GitHub einsehbar. In der App eingegebene Daten bleiben immer lokal im Browser und gelangen nie zu GitHub.
