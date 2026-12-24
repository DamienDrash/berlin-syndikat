// Ereignisse der Straße mit Vor- und Nachgeschichte. Jeder Text ist ein Paar [Deutsch, Englisch].
// after: [Ereignis, erlaubte Antworten (Nummern), Tage danach]  –  kommt nur, wenn man damals so entschieden hat
// Antwort: { t, cost, if, fx, out }  –  fx wie in den Geschichten, dazu recruit und raub (siehe engine/street/book.js)
const c = (t, out, fx = null, extra = {}) => ({ t, out, fx, ...extra });

export const STREET_EVENTS = [
  // --- Stufe 1 und 2: kleine Dinge vor der eigenen Haustür ------------------------------------
  { id: 'geldboerse', max: 2, tag: ['KIEZ', 'TURF'], title: ['Eine Geldbörse auf der Bank', 'A wallet on the bench'],
    text: ['340 €, ein Ausweis, ein Kinderfoto. Niemand schaut hin. Du schon.', '€340, an ID card, a photo of a child. Nobody is looking. Except you.'],
    choices: [
      c(['Behalten', 'Keep it'], ['340 € mehr. Das Foto wirfst du weg, zweimal, weil es beim ersten Mal wieder herausgeweht ist.', '€340 richer. You throw the photo away twice, because the wind brought it back the first time.'], { dirty: 340 }),
      c(['Zurückbringen', 'Return it'], ['Die Frau an der Tür zählt nicht nach. Das merkst du dir.', 'The woman at the door doesn\'t count the money. You remember that.'], { respect: 8 }),
      c(['Den Ausweis zurückschicken, das Geld behalten', 'Post the ID back, keep the money'], ['Ein Brief ohne Absender. Halb anständig ist auch eine Haltung.', 'An envelope with no sender. Half decent is a position too.'], { dirty: 340, respect: 2 })
    ] },
  { id: 'geldboerse_dank', after: ['geldboerse', [1], 3], tag: ['KIEZ', 'TURF'], title: ['Die Frau mit der Geldbörse', 'The woman with the wallet'],
    text: ['Sie arbeitet im Bürgeramt und bringt Kuchen. „Bei uns lag eine Anfrage zu Ihnen. Die liegt jetzt ganz unten.“', 'She works at the citizens\' office and has brought cake. "There was a request about you on my desk. It is at the very bottom now."'],
    choices: [
      c(['Kuchen annehmen, nichts weiter fragen', 'Take the cake, ask nothing more'], ['Mohn. Die Akte ruht. Akte –8.', 'Poppy seed. The file rests. File –8.'], { heat: -8 }),
      c(['Fragen, was sonst noch auf ihrem Tisch liegt', 'Ask what else is on her desk'], ['Sie wird still und schiebt dir dann doch einen Zettel hin. Den Kuchen nimmt sie wieder mit.', 'She goes quiet, then slides you a note after all. She takes the cake back with her.'], { kompromat: 1 })
    ] },
  { id: 'geldboerse_aerger', after: ['geldboerse', [0], 3], tag: ['ÄRGER', 'TROUBLE'], title: ['Jemand fragt nach einer Geldbörse', 'Someone is asking about a wallet'],
    text: ['Ein Mann geht mit einem Foto von Laden zu Laden. Auf dem Foto: du, eine Bank, eine Geldbörse.', 'A man goes from shop to shop with a photo. In the photo: you, a bench, a wallet.'],
    choices: [
      c(['500 € zurückgeben, mit Entschuldigung', 'Hand back €500 and an apology'], ['Er nickt und zerreißt das Foto. Sauber, in vier Teile.', 'He nods and tears the photo up. Neatly, into four.'], { respect: 4 }, { cost: 500 }),
      c(['„Das bin ich nicht.“', '"That\'s not me."'], ['Doch, sagt der ganze Laden, ohne etwas zu sagen. Er geht zur Wache. Akte +5.', 'Yes it is, says the entire shop without saying a word. He goes to the police. File +5.'], { heat: 5, respect: -3 })
    ] },
  { id: 'waschmaschine', max: 2, tag: ['NACHBARN', 'NEIGHBOURS'], title: ['Vierter Stock, kein Aufzug', 'Fourth floor, no lift'],
    text: ['Frau Reimann steht neben einer Waschmaschine und schaut dich an, als hättest du sie bestellt.', 'Frau Reimann is standing next to a washing machine, looking at you as if you had ordered it.'],
    choices: [
      c(['Anfassen und tragen', 'Grab an end'], ['Vier Stockwerke, eine Pause, kein Wort. Oben gibt es Leitungswasser und ein Lob fürs Leben.', 'Four floors, one break, not a word. At the top: tap water and praise for life.'], { respect: 6, xp: { ausdauer: 25 } }),
      c(['Zwei Jungs schicken (50 €)', 'Send two lads (€50)'], ['Sie kratzen das Treppenhaus an und erzählen allen, dass du bezahlt hast.', 'They scratch the stairwell and tell everybody that you paid.'], { respect: 3 }, { cost: 50 }),
      c(['Leider einen Termin haben', 'Have an appointment, sadly'], ['Sie sagt nichts. Sie sagt es sehr deutlich.', 'She says nothing. She says it very clearly.'], { respect: -2 })
    ] },
  { id: 'waschmaschine_dank', after: ['waschmaschine', [0, 1], 4], tag: ['NACHBARN', 'NEIGHBOURS'], title: ['Frau Reimann am Fenster', 'Frau Reimann at the window'],
    text: ['„Der graue Kombi unten“, ruft sie, „der steht da seit gestern. Zwei Männer, vier Kaffee, null Einkäufe.“', '"That grey estate car," she calls down, "it\'s been there since yesterday. Two men, four coffees, no shopping."'],
    choices: [
      c(['Eine Weile woanders wohnen', 'Stay elsewhere for a while'], ['Nach zwei Tagen fährt der Kombi weg, beleidigt. Akte –10.', 'After two days the car leaves, offended. File –10.'], { heat: -10 }),
      c(['Den beiden Kaffee runterbringen', 'Take the two of them coffee'], ['Sie nehmen ihn. Einer verschluckt sich. Der Kiez lacht eine Woche lang. Akte +3.', 'They take it. One of them chokes on it. The neighbourhood laughs for a week. File +3.'], { respect: 18, heat: 3 })
    ] },
  { id: 'schuldschein', max: 2, tag: ['GELD', 'MONEY'], title: ['Ein Zettel mit deiner Unterschrift', 'A slip with your signature'],
    text: ['Ein dünner Mann namens Pohl hält dir einen Schuldschein hin. 400 €, vor drei Jahren. Die Unterschrift sieht aus wie deine, wenn du müde bist.', 'A thin man called Pohl holds out an IOU. €400, three years ago. The signature looks like yours when you\'re tired.'],
    choices: [
      c(['Zahlen', 'Pay up'], ['Pohl gibt dir den Zettel und vierzig Cent Wechselgeld. Ein genauer Mensch.', 'Pohl gives you the slip and forty cents change. A precise man.'], { respect: 3 }, { cost: 400 }),
      c(['Lachen und weitergehen', 'Laugh and walk on'], ['Er lacht nicht mit.', 'He doesn\'t laugh along.'])
    ] },
  { id: 'schuldschein_zurueck', after: ['schuldschein', [1], 4], tag: ['GELD', 'MONEY'], title: ['Pohl hat eine Schwester', 'Pohl has a sister'],
    text: ['Sie leitet die Leihhäuser zwischen hier und dem Ring und hat allen geraten, dir nichts mehr abzukaufen.', 'She runs the pawnshops between here and the ring line, and she has advised all of them to stop buying from you.'],
    choices: [
      c(['600 € und ein Blumenstrauß', '€600 and a bunch of flowers'], ['Die Blumen lobt sie, das Geld zählt sie. Danach läuft es wieder.', 'She praises the flowers and counts the money. After that, business resumes.'], { respect: 2, xp: { charisma: 20 } }, { cost: 600 }),
      c(['Dann eben woanders verkaufen', 'Sell elsewhere, then'], ['Woanders heißt: weiter weg und schlechter bezahlt. –300 €.', 'Elsewhere means further away and worse paid. –€300.'], { dirty: -300, respect: 4 })
    ] },
  { id: 'boxkeller', max: 3, tag: ['SPORT', 'SPORT'], title: ['Im Boxkeller friert es', 'The boxing cellar is freezing'],
    text: ['Die Heizung ist hin. Trainerin Wanda trainiert vierzig Kinder in Winterjacken. „Dreihundert, und keiner boxt mehr mit Handschuhen über Handschuhen.“', 'The heating is dead. Wanda the coach is training forty kids in winter coats. "Three hundred, and nobody has to box with gloves over gloves."'],
    choices: [
      c(['300 € geben', 'Give €300'], ['Wanda schreibt deinen Namen an die Wand. Klein, neben den Sicherungskasten.', 'Wanda writes your name on the wall. Small, next to the fuse box.'], { respect: 10 }, { cost: 300 }),
      c(['Einen Heizlüfter besorgen, der jemandem fehlen wird', 'Get a heater that someone will miss'], ['Er läuft. Auf der Rückseite steht „Eigentum der Bezirkskasse“. Akte +2.', 'It works. The back says "Property of the district cashier". File +2.'], { respect: 7, heat: 2, xp: { knacken: 20 } }),
      c(['Kälte härtet ab', 'Cold toughens you up'], ['„Dich auch“, sagt Wanda und macht die Tür zu.', '"You too," says Wanda, and shuts the door.'], { respect: -4 })
    ] },
  { id: 'boxkeller_dank', after: ['boxkeller', [0, 1], 5], tag: ['SPORT', 'SPORT'], title: ['Wanda schickt jemanden', 'Wanda sends someone'],
    text: ['Vor deiner Tür steht ein Kreuz mit Sporttasche. „Wanda sagt, ich soll aufpassen, dass dir nichts passiert. Oder anderen.“', 'A pair of shoulders with a gym bag is at your door. "Wanda says I should see that nothing happens to you. Or to others."'],
    choices: [
      c(['Aufnehmen', 'Take them on'], ['Ein neues Gesicht in der Crew, und es ist pünktlich.', 'A new face in the crew, and a punctual one.'], { recruit: 'schlaeger' }),
      c(['Zurück ins Training schicken', 'Send them back to training'], ['Im Frühjahr hängt im Boxkeller ein Pokal. Daneben ein Foto von dir, unscharf.', 'In spring there is a cup in the boxing cellar. Next to it a photo of you, out of focus.'], { respect: 20 })
    ] },
  { id: 'nachtbus', max: 3, if: { hours: [21, 5] }, tag: ['NACHT', 'NIGHT'], title: ['Der letzte Nachtbus', 'The last night bus'],
    text: ['Eine Krankenschwester hat den Bus verpasst, die Schicht beginnt in zwanzig Minuten. Du hast Zeit und irgendwo auch einen Wagen.', 'A nurse has missed her bus and her shift starts in twenty minutes. You have time, and a car somewhere.'],
    choices: [
      c(['Fahren', 'Drive her'], ['Sie schläft an der ersten Ampel ein. Du hältst extra lange an der letzten.', 'She falls asleep at the first light. You wait extra long at the last one.'], { respect: 6, xp: { fahren: 25 } }),
      c(['Ihr ein Taxi zahlen (30 €)', 'Pay for a taxi (€30)'], ['Sie schreibt sich deinen Namen auf die Hand.', 'She writes your name on her hand.'], { respect: 4 }, { cost: 30 }),
      c(['Den Fahrplan erklären', 'Explain the timetable'], ['Sie kennt ihn. Besser als du.', 'She knows it. Better than you do.'], { respect: -2 })
    ] },
  { id: 'nachtbus_dank', after: ['nachtbus', [0, 1], 4], tag: ['NACHT', 'NIGHT'], title: ['Station vier, Nachtschicht', 'Ward four, night shift'],
    text: ['„Bei uns liegt einer mit gebrochener Nase und erzählt im Schlaf, wo er morgen etwas abholt“, sagt eine müde Stimme am Telefon. „Ich hab nur zugehört.“', '"We\'ve got one with a broken nose who talks in his sleep about a pick-up tomorrow," says a tired voice on the phone. "I only listened."'],
    choices: [
      c(['Vor ihm dort sein', 'Get there before him'], ['Ein Umschlag, 700 €. Und eine zweite Nase, um die sich niemand sorgt. Akte +2.', 'An envelope, €700. And a second nose nobody worries about. File +2.'], { dirty: 700, heat: 2 }),
      c(['Ihr sagen, sie soll das nicht tun', 'Tell her not to do that'], ['„Gut“, sagt sie, hörbar erleichtert. „Dann schulde ich dir noch was.“', '"Good," she says, audibly relieved. "Then I still owe you one."'], { respect: 12 })
    ] },

  // --- Stufe 2 und 3: Leute verlassen sich auf dich ---------------------------------------------
  { id: 'spaeti_einbruch', if: { tier: 2, kieze: 1 }, max: 4, tag: ['SCHUTZ', 'PROTECTION'], title: ['Eingeschlagene Scheibe', 'A broken window'],
    text: ['Ein Späti in deinem Revier wurde ausgeräumt. Der Besitzer fegt Glas und fragt höflich, wofür er dich eigentlich bezahlt.', 'A corner shop on your turf has been cleaned out. The owner is sweeping glass and asks politely what exactly he pays you for.'],
    choices: [
      c(['Den Schaden ersetzen (1.200 €)', 'Cover the damage (€1,200)'], ['Er hängt ein Schild ins Fenster: „Heute geöffnet, wegen Nachbarn.“', 'He puts a sign in the window: "Open today, thanks to neighbours."'], { respect: 20 }, { cost: 1200 }),
      c(['Den Täter finden lassen', 'Have the culprit found'], ['Deine Leute hören sich um. Das dauert ein paar Tage.', 'Your people ask around. It will take a few days.'], { respect: 4 }),
      c(['„Pech gehabt.“', '"Tough luck."'], ['Er zahlt weiter. Aber er grüßt nicht mehr.', 'He keeps paying. He no longer says hello.'], { respect: -12 })
    ] },
  { id: 'spaeti_taeter', after: ['spaeti_einbruch', [1], 2], tag: ['SCHUTZ', 'PROTECTION'], title: ['Der Täter ist sechzehn', 'The culprit is sixteen'],
    text: ['Er heißt Nico und hat vor allem Schokolade mitgenommen. Und die Kasse. Er weint nicht, er ist kurz davor.', 'His name is Nico and he mostly took chocolate. And the till. He isn\'t crying, but it\'s close.'],
    choices: [
      c(['Er arbeitet es im Späti ab', 'He works it off at the shop'], ['Vier Wochen Regale. In der dritten sortiert er sie freiwillig nach Farbe.', 'Four weeks of shelves. In the third he starts sorting them by colour, unasked.'], { respect: 25 }),
      c(['Er arbeitet es bei dir ab', 'He works it off for you'], ['Schnelle Füße, schlechtes Gewissen. Beides nützlich.', 'Quick feet, bad conscience. Both useful.'], { recruit: 'laeufer', respect: -5 }),
      c(['Dem Besitzer überlassen', 'Leave it to the owner'], ['Der ruft die Polizei. Die Polizei fragt, wie er ihn gefunden hat. Akte +4.', 'He calls the police. The police ask how he found the boy. File +4.'], { heat: 4 })
    ] },
  { id: 'mietstreit', if: { tier: 2 }, max: 4, tag: ['HAUS', 'HOUSING'], title: ['Ein Haus soll leer werden', 'A house is to be emptied'],
    text: ['Der Verwalter Brehmer zahlt 4.000 €, wenn die Mieter in der Nummer 12 „von selbst auf die Idee kommen, umzuziehen“.', 'Brehmer, a property manager, will pay €4,000 if the tenants at number 12 "come up with the idea of moving by themselves".'],
    choices: [
      c(['Annehmen', 'Take the job'], ['Drei Nächte Lärm, zwei tote Glühbirnen, eine Familie weniger. Das Geld kommt pünktlich. Akte +4.', 'Three nights of noise, two dead light bulbs, one family fewer. The money is on time. File +4.'], { dirty: 4000, respect: -15, heat: 4 }),
      c(['Ablehnen', 'Decline'], ['Brehmer sucht jemand anderen. In dieser Stadt sucht man nicht lange.', 'Brehmer looks for someone else. In this city you never look for long.'], { respect: 5 }),
      c(['Dich vor das Haus stellen', 'Stand in front of the house'], ['Brehmer schaut dich an, dann dein Auto, dann seinen Terminkalender. Er kommt nicht wieder. Akte +2.', 'Brehmer looks at you, then at your car, then at his diary. He doesn\'t come back. File +2.'], { respect: 22, heat: 2 })
    ] },
  { id: 'mietstreit_fest', after: ['mietstreit', [2], 5], tag: ['HAUS', 'HOUSING'], title: ['Hoffest in der Nummer 12', 'Party in the yard of number 12'],
    text: ['Bierbänke, Lichterketten, eine Hüpfburg mit Loch. Du bist eingeladen, und zwar von allen vier Stockwerken einzeln.', 'Beer benches, fairy lights, a bouncy castle with a hole. You\'re invited, by all four floors separately.'],
    choices: [
      c(['Hingehen und Getränke mitbringen (400 €)', 'Go, and bring the drinks (€400)'], ['Um Mitternacht singt der dritte Stock. Morgen weiß der Bezirk, wessen Haus das ist.', 'At midnight the third floor sings. By tomorrow the district knows whose house this is.'], { respect: 35, crewLoyal: 4 }, { cost: 400 }),
      c(['Fernbleiben und grüßen lassen', 'Stay away and send regards'], ['Sie stellen dir einen Teller hin. Er bleibt bis zum Schluss stehen.', 'They set a plate for you. It stays there until the end.'], { respect: 12 })
    ] },
  { id: 'mietstreit_brief', after: ['mietstreit', [0], 5], tag: ['PRESSE', 'PRESS'], title: ['Ein Leserbrief mit deinem Spitznamen', 'A letter to the editor with your nickname'],
    text: ['Eine Mieterin aus der Nummer 12 hat Tagebuch geführt. Uhrzeiten, Autokennzeichen, Schuhgrößen. Die Zeitung will es drucken.', 'A tenant from number 12 kept a diary. Times, licence plates, shoe sizes. The newspaper wants to print it.'],
    choices: [
      c(['Ihr eine neue Wohnung besorgen (3.500 €)', 'Find her a new flat (€3,500)'], ['Zwei Zimmer, Balkon, ruhig. Das Tagebuch endet mitten im Satz.', 'Two rooms, balcony, quiet. The diary stops mid-sentence.'], { respect: 8 }, { cost: 3500 }),
      c(['Drucken lassen', 'Let them print it'], ['Seite sieben, aber mit Zeichnung. Die Zeichnung ist gut. Akte +9.', 'Page seven, but with a drawing. It\'s a good drawing. File +9.'], { heat: 9, respect: -6 })
    ] },
  { id: 'falschgeld', if: { tier: 2, crew: 1 }, max: 4, tag: ['GELD', 'MONEY'], title: ['Zu glatte Scheine', 'Notes a little too smooth'],
    text: ['In der Wochenkasse stecken 2.000 € in Scheinen, auf denen das Brückenbild einen Bogen zu viel hat.', 'The weekly take includes €2,000 in notes whose bridge has one arch too many.'],
    choices: [
      c(['Weitergeben, wie man es bekommen hat', 'Pass them on the way you got them'], ['Nach drei Tagen sind alle weg. Irgendwo ärgert sich jemand, der nicht du bist.', 'Three days later they are all gone. Somewhere, somebody who isn\'t you is annoyed.'], { dirty: 1800 }),
      c(['Verbrennen', 'Burn them'], ['Sie brennen grün. Schade, irgendwie auch schön.', 'They burn green. A pity, and rather pretty.'], { respect: 6 }),
      c(['Herausfinden, wer sie druckt', 'Find out who prints them'], ['Eine Druckerei in Marzahn, tagsüber Hochzeitskarten. Jetzt weißt du etwas.', 'A print shop in Marzahn, wedding cards by day. Now you know something.'], { kompromat: 1 })
    ] },
  { id: 'falschgeld_spur', after: ['falschgeld', [0], 4], tag: ['POLIZEI', 'POLICE'], title: ['Die Brücke mit dem Bogen zu viel', 'The bridge with one arch too many'],
    text: ['Ein Bäcker hat drei der Scheine bekommen und erinnert sich an deine Leute. Er hat noch niemanden angerufen, aber das Telefon liegt neben der Kasse.', 'A baker was paid with three of the notes and remembers your people. He hasn\'t called anyone yet, but the phone is next to the till.'],
    choices: [
      c(['Ihm echtes Geld bringen, das Doppelte (800 €)', 'Bring him real money, twice over (€800)'], ['Er legt eine Tüte Schrippen drauf. Damit ist es erledigt.', 'He throws in a bag of rolls. That settles it.'], { respect: 6 }, { cost: 800 }),
      c(['Abwarten', 'Wait and see'], ['Er ruft an. Akte +8.', 'He makes the call. File +8.'], { heat: 8 })
    ] },
  { id: 'hund', if: { tier: 2, crew: 1 }, max: 4, tag: ['CREW', 'CREW'], title: ['Jemand hat einen Hund mitgebracht', 'Somebody brought a dog'],
    text: ['Er saß nach dem letzten Auftrag einfach im Wagen. Dreibeinig, freundlich, hört auf keinen Namen. Die Crew hat trotzdem schon elf Vorschläge.', 'After the last job he was simply sitting in the car. Three legs, friendly, answers to no name. The crew has eleven suggestions anyway.'],
    choices: [
      c(['Er bleibt', 'He stays'], ['Er heißt jetzt Kasse, weil er immer auf ihr liegt.', 'He is called Till now, because he is always lying on it.'], { crewLoyal: 6 }),
      c(['Ins Tierheim', 'To the shelter'], ['Alle sagen, das sei vernünftig. Keiner sagt es laut.', 'Everyone says it is sensible. Nobody says it out loud.'], { crewLoyal: -3 })
    ] },
  { id: 'hund_alarm', after: ['hund', [0], 5], tag: ['CREW', 'CREW'], title: ['Kasse bellt', 'Till is barking'],
    text: ['Der Hund bellt sonst nie. Jetzt steht er vor der Lüftungsklappe und hört nicht auf. Dahinter: ein Mikrofon, daumennagelgroß.', 'The dog never barks. Now he is standing at the air vent and won\'t stop. Behind it: a microphone, the size of a thumbnail.'],
    choices: [
      c(['Ausbauen und in die U-Bahn legen', 'Remove it and leave it on the underground'], ['Das LKA hört drei Tage lang Durchsagen. Akte –12.', 'The investigators listen to station announcements for three days. File –12.'], { heat: -12 }),
      c(['Drinlassen und falsche Dinge erzählen', 'Leave it in and say the wrong things'], ['Am Donnerstag umstellen zwanzig Beamte eine Eisdiele. Akte –6.', 'On Thursday twenty officers surround an ice cream parlour. File –6.'], { heat: -6, respect: 20 })
    ] },
  { id: 'krankenhaus', if: { tier: 2, crew: 2 }, max: 5, tag: ['CREW', 'CREW'], title: ['Eine Operation und keine Zeit', 'An operation, and no time'],
    text: ['Die Mutter von einem deiner Leute muss unters Messer. Er fragt nicht nach Geld. Er fragt, ob er Donnerstag fehlen darf.', 'The mother of one of your people needs surgery. He isn\'t asking for money. He is asking whether he can miss Thursday.'],
    choices: [
      c(['Den Donnerstag und ein Einzelzimmer (2.500 €)', 'Thursday off, and a private room (€2,500)'], ['Sie schickt eine Karte. Die Crew liest sie sich gegenseitig vor.', 'She sends a card. The crew read it aloud to each other.'], { crewLoyal: 12 }, { cost: 2500 }),
      c(['Den Donnerstag', 'Thursday off'], ['„Danke“, sagt er. Mehr hatte er auch nicht gewollt.', '"Thanks," he says. It was all he had wanted.'], { crewLoyal: 5 }),
      c(['Donnerstag brauchen wir alle', 'We need everyone on Thursday'], ['Er kommt. Mit dem Kopf ist er woanders, und die anderen sind es jetzt auch.', 'He turns up. His mind is elsewhere, and now so are the others\'.'], { crewLoyal: -10 })
    ] },

  // --- Stufe 3 und 4: Papier wird wichtiger als Fäuste ------------------------------------------
  { id: 'buchhalter', if: { tier: 3 }, tag: ['BÜRO', 'OFFICE'], title: ['Herr Fiebig möchte reden', 'Herr Fiebig would like a word'],
    text: ['Dein Buchhalter legt den Stift hin, was er sonst nie tut. „Ich führe zwei Bücher und bekomme ein Gehalt. Das geht rechnerisch nicht auf.“', 'Your bookkeeper puts his pen down, which he never does. "I keep two sets of books and draw one salary. Arithmetically, that doesn\'t work out."'],
    choices: [
      c(['Eine einmalige Zulage (6.000 €)', 'A one-off bonus (€6,000)'], ['Er verbucht sie dreifach, damit sie nicht auffällt.', 'He books it in triplicate so that it won\'t stand out.'], { crewLoyal: 3 }, { cost: 6000 }),
      c(['„Rechnen Sie noch mal nach.“', '"Do the sum again."'], ['Er rechnet nach. Man sieht ihm an, dass etwas anderes herauskommt.', 'He does it again. You can tell he gets a different answer.'])
    ] },
  { id: 'buchhalter_weg', after: ['buchhalter', [1], 4], tag: ['BÜRO', 'OFFICE'], title: ['Der Stuhl ist noch warm', 'The chair is still warm'],
    text: ['Fiebig ist weg, das zweite Buch auch. Auf dem Tisch liegt eine Ansichtskarte von der Ostsee, noch nicht beschrieben.', 'Fiebig is gone, and so is the second book. On his desk is a postcard of the Baltic Sea, not yet written on.'],
    choices: [
      c(['Das Buch zurückkaufen (12.000 €)', 'Buy the book back (€12,000)'], ['Es kommt per Einschreiben, mit Rechnung über das Porto.', 'It arrives by registered post, with an invoice for the postage.'], { respect: 5 }, { cost: 12000 }),
      c(['Ihn suchen lassen', 'Have him found'], ['Sie finden ihn im Strandkorb. Das Buch hat er nie gelesen, nur geführt. Er kommt mit. Akte +5.', 'They find him in a beach chair. He never read the book, he only kept it. He comes along. File +5.'], { heat: 5, respect: 15 }),
      c(['Ziehen lassen', 'Let him go'], ['Im Herbst fragt jemand vom Finanzamt nach dem zweiten Buch. Akte +12.', 'In autumn someone from the tax office asks about the second book. File +12.'], { heat: 12 })
    ] },
  { id: 'jugendverein', if: { tier: 3 }, tag: ['SPORT', 'SPORT'], title: ['Trikots für die D-Jugend', 'Shirts for the under-thirteens'],
    text: ['Der SV Blaue Laterne sucht einen Sponsor. Bisher steht auf den Trikots „Hier könnte Ihr Name stehen“. Sie haben damit dreimal gewonnen.', 'SV Blaue Laterne are looking for a sponsor. So far their shirts say "Your name could be here". They have won three matches in them.'],
    choices: [
      c(['Eine deiner Firmen zahlt (5.000 €)', 'One of your firms pays (€5,000)'], ['Zweiundzwanzig Kinder tragen jetzt den Namen deiner Wäscherei.', 'Twenty-two children now wear the name of your laundry.'], { respect: 25 }, { cost: 5000 }),
      c(['Absagen', 'Decline'], ['Sie spielen weiter mit „Hier könnte Ihr Name stehen“ und nehmen es persönlich.', 'They go on playing in "Your name could be here" and take it personally.'], { respect: -5 })
    ] },
  { id: 'jugendverein_pokal', after: ['jugendverein', [0], 6], tag: ['SPORT', 'SPORT'], title: ['Bezirkspokal, Endspiel', 'District cup, the final'],
    text: ['Zwei zu eins in der Nachspielzeit. Die Zeitung will ein Bild vom Sponsor. Der Trainer hat gesagt, du kämst bestimmt.', 'Two one in stoppage time. The paper wants a picture of the sponsor. The coach has told them you would surely come.'],
    choices: [
      c(['Aufs Foto gehen', 'Be in the photo'], ['Du lachst, der Pokal ist aus Blech, die Kinder schreien. Auch das LKA schneidet das Bild aus. Akte +4.', 'You\'re laughing, the cup is tin, the kids are screaming. The investigators cut the picture out too. File +4.'], { respect: 50, heat: 4 }),
      c(['Am Zaun stehen bleiben', 'Stay by the fence'], ['Ein Kind bringt dir ein Stück Rasen. Du weißt nicht, wohin damit. Du behältst es.', 'A kid brings you a piece of turf. You don\'t know what to do with it. You keep it.'], { respect: 20, crewLoyal: 3 })
    ] },
  { id: 'container', if: { tier: 3 }, max: 5, tag: ['HAFEN', 'PORT'], title: ['Ein Container zu viel', 'One container too many'],
    text: ['Im Westhafen steht ein Container, der auf keiner Liste ist. Der Kranführer fragt, ob er deiner ist. Eine andere Antwort als Ja kostet nichts.', 'There is a container at Westhafen that isn\'t on any list. The crane driver asks whether it\'s yours. Any answer but yes is free.'],
    choices: [
      c(['„Ja.“', '"Yes."'], ['Vierhundert Bügeleisen und ein sehr wütender Unbekannter. 5.500 €, Akte +3.', 'Four hundred steam irons and one very angry stranger. €5,500, file +3.'], { dirty: 5500, heat: 3, rel: { all: -4 } }),
      c(['„Nein. Aber wem gehört er?“', '"No. But whose is it?"'], ['Er zeigt auf einen Namen, der dort nicht stehen dürfte.', 'He points to a name that shouldn\'t be there.'], { kompromat: 1 }),
      c(['„Welcher Container?“', '"What container?"'], ['„Genau“, sagt der Kranführer zufrieden. Akte –3.', '"Exactly," says the crane driver, satisfied. File –3.'], { heat: -3 })
    ] },

  // --- Stufe 5: Wer oben ist, bekommt Post -----------------------------------------------------
  { id: 'baustelle', if: { tier: 5 }, tag: ['BAU', 'CONSTRUCTION'], title: ['Wohnen am Wasser', 'Living by the water'],
    text: ['Ein Bauherr mit sehr weißem Helm bietet dir einen Anteil: 60.000 €, dafür gibt es in ein paar Tagen das Doppelte. Der Beton käme von seinem Schwager.', 'A developer in a very white hard hat offers you a share: €60,000, twice that back in a few days. The concrete would come from his brother-in-law.'],
    choices: [
      c(['Einsteigen (60.000 €)', 'Invest (€60,000)'], ['Ihr stoßt mit Sekt aus Plastikbechern an. Der Kran quietscht dazu.', 'You toast with sparkling wine in plastic cups. The crane squeaks along.'], null, { cost: 60000 }),
      c(['Fragen, woher der Beton kommt', 'Ask where the concrete comes from'], ['Er redet zehn Minuten über die Aussicht. Du hast deine Antwort.', 'He talks about the view for ten minutes. You have your answer.'], { respect: 15 })
    ] },
  { id: 'baustelle_riss', after: ['baustelle', [0], 4], tag: ['BAU', 'CONSTRUCTION'], title: ['Ein Riss im dritten Stock', 'A crack on the third floor'],
    text: ['Verkauft ist alles, ausgezahlt auch: 120.000 € liegen bereit. Der Statiker sagt, der Beton halte. Er sagt es zu leise.', 'Everything is sold and paid out: €120,000 is waiting. The structural engineer says the concrete will hold. He says it too quietly.'],
    choices: [
      c(['Nehmen und schweigen', 'Take it and keep quiet'], ['120.000 €. Bei starkem Regen fährst du jetzt einen Umweg. Akte +10.', '€120,000. In heavy rain you take a different route now. File +10.'], { dirty: 120000, heat: 10, respect: -40 }),
      c(['Die Hälfte in die Sanierung stecken', 'Put half of it into repairs'], ['60.000 € zurück, kein Gewinn. Vierzig Familien schlafen gut und wissen nicht, warum.', '€60,000 back, no profit. Forty families sleep well and don\'t know why.'], { dirty: 60000, respect: 90 })
    ] },
  { id: 'empfang', if: { tier: 5 }, tag: ['RATHAUS', 'CITY HALL'], title: ['Eine Einladung auf Büttenpapier', 'An invitation on laid paper'],
    text: ['Sommerempfang im Roten Rathaus. Dein Name ist richtig geschrieben. Das macht dir mehr Sorgen als jede Vorladung.', 'Summer reception at the Red Town Hall. Your name is spelled correctly. That worries you more than any summons.'],
    choices: [
      c(['Hingehen und Hände schütteln', 'Go and shake hands'], ['Du gehst mit elf Visitenkarten und einem Fleck Lachscreme. Einer der elf war Ermittler. Akte +6.', 'You leave with eleven business cards and a smear of salmon mousse. One of the eleven was an investigator. File +6.'], { respect: 80, kompromat: 1, heat: 6 }),
      c(['Absagen, mit einer Spende an die Stadtbibliothek (15.000 €)', 'Decline, with a donation to the city library (€15,000)'], ['Man redet über dich, wie man über Abwesende redet: gut. Akte –10.', 'They talk about you the way people talk about the absent: kindly. File –10.'], { heat: -10, respect: 30 }, { cost: 15000 })
    ] },
  { id: 'doku', if: { tier: 5 }, tag: ['FILM', 'FILM'], title: ['„Wir würden Sie gern begleiten“', '"We would love to follow you around"'],
    text: ['Ein Filmteam dreht über Familienunternehmen. Sie meinen das ernst. Sie haben Kekse dabei.', 'A film crew is making a documentary about family businesses. They mean it. They have brought biscuits.'],
    choices: [
      c(['Einen Tag lang Wäscherei zeigen', 'Show them the laundry for a day'], ['Acht Stunden Bettwäsche. Der Regisseur nennt es „ehrlich“.', 'Eight hours of bed linen. The director calls it "honest".'], { respect: 10 }),
      c(['Die Kekse nehmen, die Tür schließen', 'Take the biscuits, shut the door'], ['Hafer. Gute Kekse.', 'Oat. Good biscuits.'])
    ] },
  { id: 'doku_premiere', after: ['doku', [0], 6], tag: ['FILM', 'FILM'], title: ['Premiere im kleinen Kino', 'Premiere at the small cinema'],
    text: ['Der Film ist schön geworden. In Minute 41 trägt im Hintergrund jemand sehr viel Bargeld durchs Bild, langsam und gut ausgeleuchtet.', 'The film has turned out beautifully. In minute 41 somebody carries a great deal of cash through the background, slowly and well lit.'],
    choices: [
      c(['Den Film kaufen (25.000 €)', 'Buy the film (€25,000)'], ['Er läuft jetzt nur noch bei dir, freitags, mit Applaus der Crew.', 'It now only runs at your place, on Fridays, to applause from the crew.'], { crewLoyal: 8 }, { cost: 25000 }),
      c(['Sagen, das sei Kunst', 'Say it\'s art'], ['Die Kritik ist begeistert, das LKA auch. Akte +14.', 'The critics are delighted, and so are the investigators. File +14.'], { heat: 14, respect: 60 })
    ] },
  { id: 'nachfolge', if: { tier: 5, crew: 5 }, tag: ['CREW', 'CREW'], title: ['„Ich will ein eigenes Viertel“', '"I want a patch of my own"'],
    text: ['Eine deiner besten Kräfte steht vor dir, die Hände ausnahmsweise nicht in den Taschen. Die Frage ist geübt.', 'One of your best people is standing before you, hands for once not in their pockets. The question has been rehearsed.'],
    choices: [
      c(['Geben, was verdient ist', 'Give what has been earned'], ['Ihr gebt euch die Hand. Draußen wird laut gejubelt, drinnen warst du kurz stolz.', 'You shake on it. Outside there is loud cheering; inside you were proud for a moment.'], { crewLoyal: 12, respect: 20 }),
      c(['„Noch nicht.“', '"Not yet."'], ['Ein Nicken. Es ist nicht das Nicken von früher.', 'A nod. Not the nod it used to be.'], { crewLoyal: -8 })
    ] },
  { id: 'nachfolge_bilanz', after: ['nachfolge', [0], 6], tag: ['CREW', 'CREW'], title: ['Erste Abrechnung aus dem eigenen Viertel', 'First accounts from the new patch'],
    text: ['Der Umschlag ist dicker als vereinbart. Dabei liegt ein Zettel: „Stimmt so. Ich hab nachgezählt, du kannst dir das sparen.“', 'The envelope is thicker than agreed. There\'s a note with it: "Keep it. I counted, so you don\'t have to."'],
    choices: [
      c(['Nehmen und nicht nachzählen', 'Take it without counting'], ['35.000 €. Du zählst nachts heimlich doch. Es stimmt.', '€35,000. At night you secretly count it after all. It\'s right.'], { dirty: 35000, crewLoyal: 6 }),
      c(['Den Überschuss zurückgeben', 'Return the surplus'], ['20.000 € für dich, der Rest für alle dort. Das spricht sich herum.', '€20,000 for you, the rest for everyone there. Word gets around.'], { dirty: 20000, respect: 60, crewLoyal: 10 })
    ] },
  { id: 'grabstein', if: { tier: 5 }, tag: ['DROHUNG', 'THREAT'], title: ['Ein Grabstein mit deinem Namen', 'A gravestone with your name on it'],
    text: ['Er steht auf einem kleinen Friedhof im Wedding, ordentlich gesetzt, mit Blumen. Das Geburtsdatum stimmt. Das andere ist nächste Woche.', 'It stands in a small cemetery in Wedding, properly set, with flowers. The date of birth is right. The other date is next week.'],
    choices: [
      c(['Den Steinmetz fragen, wer bezahlt hat', 'Ask the stonemason who paid'], ['Bar, sagt er, und schiebt dir die Quittung hin. Mit Absender. Manche Leute sind zu ordentlich für diesen Beruf.', 'Cash, he says, and slides you the receipt. With a name on it. Some people are too tidy for this line of work.'], { kompromat: 1, strength: { all: -3 } }),
      c(['Frische Blumen hinstellen', 'Leave fresh flowers'], ['Nächste Woche stehst du wieder dort und winkst in die Büsche. Berlin lacht, die Büsche nicht.', 'A week later you are back, waving at the bushes. Berlin laughs, the bushes don\'t.'], { respect: 90, rel: { all: -6 } })
    ] },
  { id: 'stiftung', if: { tier: 5 }, tag: ['GESELLSCHAFT', 'SOCIETY'], title: ['Dein Name an einer Schule', 'Your name on a school'],
    text: ['Eine Grundschule braucht ein Dach. Die Rektorin weiß genau, wer du bist. „Regen fragt auch nicht, woher er kommt“, sagt sie.', 'A primary school needs a roof. The head teacher knows exactly who you are. "The rain doesn\'t ask where it comes from either," she says.'],
    choices: [
      c(['Das Dach zahlen, ohne Namen (40.000 €)', 'Pay for the roof, no name (€40,000)'], ['Es regnet, und drinnen bleibt es trocken. Drei Leute wissen, warum.', 'It rains, and inside it stays dry. Three people know why.'], { respect: 110, crewLoyal: 5 }, { cost: 40000 }),
      c(['Das Dach zahlen, mit großer Tafel (40.000 €)', 'Pay for the roof, with a large plaque (€40,000)'], ['Die Tafel ist größer als die Tür. Akte –12, die Eltern tuscheln.', 'The plaque is bigger than the door. File –12, the parents whisper.'], { heat: -12, respect: 30 }, { cost: 40000 }),
      c(['Absagen', 'Decline'], ['Sie bedankt sich trotzdem. Das ist fast das Schlimmste.', 'She thanks you anyway. That\'s almost the worst part.'], { respect: -20 })
    ] }
];
