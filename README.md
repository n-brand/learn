# Learn

**Live:** [https://n-brand.github.io/learn/](https://n-brand.github.io/learn/)

Übersicht mit Lern-Quizzes nach Modul. Läuft auf PC und Handy, lässt sich als App installieren und funktioniert nach dem ersten Besuch auch offline.

## Funktionen

- Übersicht mit Suche und Filter nach Modul
- Sofortige Auflösung mit Erklärung zu jeder Antwort
- Falsche Fragen gezielt wiederholen
- Fortschritt wird auf dem Gerät gespeichert, angefangene Quizzes gehen später weiter
- Hell und Dunkel

## Neues Quiz hinzufügen

1. Datei `quizzes/<name>.json` anlegen:

```json
{
  "id": "m346-beispiel",
  "title": "Titel auf der Karte",
  "module": "M346",
  "description": "Ein Satz zum Inhalt.",
  "art": "cloud",
  "color": "blue",
  "questions": [
    {
      "id": "q1",
      "topic": "Thema",
      "question": "Wie lautet die Frage?",
      "options": [
        { "text": "Richtige Antwort", "explanation": "Warum sie stimmt.", "correct": true },
        { "text": "Falsche Antwort", "explanation": "Warum sie nicht stimmt." }
      ]
    }
  ]
}
```

2. Dateinamen in `quizzes/index.json` eintragen.
3. Prüfen: `node --test tests/logic.test.mjs`

- `art`: `cloud`, `code` oder `book`
- `color`: `blue`, `green`, `yellow` oder `pink`
- Pro Frage 2 bis 8 Antworten, genau eine mit `"correct": true`. Die Reihenfolge wird gemischt.
- `id` einer Frage später nicht ändern, daran hängt der Fortschritt.
- Text in `` `Backticks` `` erscheint als Code.

## Lokal starten

```powershell
python -m http.server 4187 --directory C:\Source\Schule\learn
```

Danach `http://localhost:4187` öffnen.

## Lizenz der Schrift

Nunito steht unter der SIL Open Font License, siehe `fonts/LICENSE`.

Erstellt von [Nicolas Brand](https://n-brand.github.io/portfolio/)
