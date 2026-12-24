# Gemeinsam spielen

Stand: lokaler Prototyp. Er verbindet mehrere Fenster **eines** Browsers und gibt Städte als Datei weiter. Über das
Internet geht es noch nicht: Dafür braucht es eine Vermittlungsstelle, und die ist nicht eingerichtet.

## Die Idee: eine Stadt, mehrere Leute

Bis zu vier Leute teilen sich ein Berlin.

| Gehört jeder Person selbst | Gehört allen |
| --- | --- |
| Figur, Geld, Crew, Tarnfirmen | Wem welcher Kiez gehört |
| Geschichten, Coups, Rivalenbeziehungen, Enden | Das große Ziel: Kieze zählen zusammen |
| Uhr, Wetter, Fahndung | Wer da ist, Geschenke, Stadtchronik |

Daraus folgt alles Weitere:

- **Gleichzeitig:** Man sieht sich auf der Straße, zu Fuß oder im Wagen, spricht sich mit E an, grüßt und gibt Geld. Wer beim
  Abschluss eines Auftrags bis 70 Meter entfernt steht, bekommt ein Viertel der Beute obendrauf. Niemandem wird dafür etwas abgezogen.
- **Zeitversetzt:** Jede Figur hat ihren eigenen Spielstand in der Stadt. Wer weg ist, bleibt als Verbündeter mit seinen Kiezen
  stehen und verliert nichts. Bei der Rückkehr steht unter „Während du weg warst“, was passiert ist.
- **Dazukommen:** Jederzeit, mit neuer Figur oder einer Kopie des eigenen Spielstands. Der Einzelspielstand bleibt unberührt.

## Warum so und nicht als eine einzige gemeinsame Welt

Verkehr, Passanten, Polizei und Kämpfe rechnet jedes Fenster selbst. Eine gemeinsame Welt müsste das alles auf einem Server rechnen und bei
jedem Bild abgleichen. Vor allem könnte dann niemand allein weiterspielen, ohne dass den anderen die Zeit davonläuft.
Der Preis: **Kämpfe, Verfolgungen und Passanten sieht jede Person nur bei sich.** Ein gemeinsamer Schusswechsel geht damit nicht.

## Technik

| Datei | Aufgabe |
| --- | --- |
| `src/engine/multi/lobby.js` | Das geteilte Dokument und seine Regeln, ohne Netz und DOM |
| `src/engine/multi/transport.js` | Leitung: `read`, `commit`, `open`, `send`, `close` |
| `src/engine/multi/session.js` | Gleicht den Spielstand mit dem Dokument ab |
| `src/engine/multi/presence.js` | Figuren und Namensschilder |
| `src/ui/multiUi.js` | Menüseite, Meldungen, Ansprechen |

- Zwei Fassungen des Dokuments lassen sich in jeder Reihenfolge und beliebig oft zusammenführen, das Ergebnis ist gleich
  (`mergeLobby`, geprüft in `tests/multi.test.js`). Zeitstempel sind logische Uhren, falsch gestellte Rechner stören nicht.
- Über einen Kiez entscheidet, wem er gehört. Greifen zwei zugleich nach einem freien, hat ihn danach genau eine Person.
- Rivalen bewegt immer nur ein Fenster, der „Taktgeber“ (kleinste Kennung unter den Anwesenden).
- Geschenke tragen eine Nummer und werden genau einmal gutgeschrieben.
- Dateien von anderen gehen durch `readLobby`: Unbekanntes fällt weg, Texte und Zahlen sind begrenzt.

## Der Weg ins Internet

Es fehlt nur eine zweite Leitung mit denselben fünf Methoden. Zur Wahl stehen:

| | Vermittlungsserver (WebSocket) | Direktverbindung (WebRTC) |
| --- | --- | --- |
| Gleichzeitig spielen | ja | ja, manche Netze brauchen zusätzlich einen Umleitungsserver |
| Weiterspielen, wenn die anderen weg sind | ja, der Server hält das Dokument | nur, solange jemand mit der neuesten Fassung da ist |
| IP-Adressen der anderen sichtbar | nein | ja |
| Betrieb | kleiner Dienst mit Speicher | Vermittlung zum Verbinden trotzdem nötig |

**Empfehlung: Vermittlungsserver.** Nur er erfüllt „später dazukommen, auch wenn niemand online ist“ zuverlässig. Er muss nur das Dokument
(einige zehn Kilobyte je Stadt) zusammenführen und kurze Ortsmeldungen weiterreichen (acht je Sekunde und Person).

Vorher nötig:

1. **Zugang:** Der sechsstellige Code reicht im Internet nicht. Je Stadt ein langer Einladungsschlüssel, je Figur ein eigener geheimer Schlüssel.
2. **Regeln auf dem Server:** Heute vertraut jedes Fenster den anderen. Der Server muss prüfen, dass nur die eigene Figur ändert, was ihr gehört, und Größe und Häufigkeit begrenzen.
3. **Datenschutz:** Namen und Spielstand-Auszüge verlassen dann den Rechner. Die Datenschutzerklärung muss das nennen, Städte brauchen Löschknopf und Ablaufdatum. Ohne freien Chat entfällt Moderation; die vier festen Grüße sind Absicht.
4. **Inhaltsregeln der Seite:** `connect-src` in der CSP für genau diesen einen Dienst öffnen.
5. **Ausfall:** Bricht die Leitung ab, spielt man weiter und gleicht später ab. Das Dokument kann das schon.

## Grenzen des Prototyps

- Nur ein Browser auf einem Gerät. Zwischen Geräten hilft „Export“ und „Stadt aus Datei“.
- Die Datei enthält die Stadt, nicht die Figuren. Eine Figur lebt in dem Browser, in dem sie angelegt wurde.
- Wer selbst an den Daten dreht, kann mogeln. Unter Freunden vertretbar, im offenen Internet nicht.
- Ein verdecktes Fenster hält der Browser an; die Person gilt dann nach zwölf Sekunden als nicht da.
