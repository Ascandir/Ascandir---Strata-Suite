---
name: skill-lotse
description: Wegweiser für alle installierten Skills. Zu Beginn jeder neuen Aufgabe kurz lesen (Programm bauen, Oberfläche gestalten, Fehler suchen, aufräumen, prüfen), um zu entscheiden, welcher andere Skill jetzt dran ist und in welcher Reihenfolge.
---

# Skill-Lotse

Du hast mehrere Skills. Dieser Lotse sagt dir, **welcher wann dran ist**. Lade einen Skill nur, wenn er zur aktuellen Aufgabe passt, und höchstens zwei bis drei pro Aufgabe. Jeder Skill kostet Platz im Gedächtnis.

## Ablauf pro Aufgabe

1. **Verstehen.** Was will Tim genau? Bei Unklarheit eine kurze Rückfrage, nicht raten.
2. **Planen**, wenn die Aufgabe groß ist (mehrere Dateien oder Schritte): `writing-plans` oder `brainstorming` (Superpowers), sonst der Agent `@planer`.
3. **Bauen.** Passende Skills aus der Tabelle unten laden.
4. **Prüfen, bevor du „fertig“ sagst.** Programm starten oder testen. Bei Oberflächen `ui-design-review`, sonst `verification-before-completion` (falls installiert).
5. **Kurz berichten** auf Deutsch: was gemacht wurde, was nicht geprüft ist, welches Risiko bleibt.

## Welcher Skill wofür

| Situation | Skill (nur falls installiert) |
| --- | --- |
| Code schreiben oder ändern | `ponytail` – kleinste vollständige Lösung, kein Überbau |
| Neue Oberfläche, Bildschirm, Webseite, Formular bauen | `ui-design-principles` **während** des Bauens |
| Mehrere Bildschirme / einheitlicher Look / Farben und Schriften festlegen | `ui-design-system` |
| Fertige Oberfläche prüfen („sieht das gut aus?“, „ist das fertig?“) | `ui-design-review`, bei Bedarf `distinctiveness-review` (wirkt es nach KI-Einheitslook?) |
| Oberfläche gezielt verbessern (schöner, ruhiger, klarer …) | `design-refine` – erst den Plan zeigen, dann umsetzen |
| Fehler, Absturz, falsches Verhalten | `systematic-debugging` oder der Agent `@fehlersucher` |
| Code-Review / Überbau finden | `ponytail-review`, `requesting-code-review` |
| Ganzes Projekt durchleuchten | `ponytail-audit` oder der Agent `@sicherheits-pruefer` |
| Tests schreiben | `test-driven-development` oder der Agent `@tester` |

## Regeln

- **Tims Regeln (AGENTS.md) gehen immer vor.** Danach kommen die Skills, danach deine Gewohnheiten.
- Widersprechen sich zwei Skills, gewinnt der, der näher an Tims Wunsch ist. Bei Oberflächen hat Design-Qualität Vorrang vor „möglichst wenig Code“.
- Englische Skills befolgen, mit Tim aber **immer auf Deutsch** reden.
- Kein Skill passt? Dann normal und sorgfältig arbeiten, keinen erzwingen.
- Fehlt ein Skill, den du bräuchtest, schlag ihn Tim vor (mit GitHub-Link). Installiere nichts ohne sein Ja.
