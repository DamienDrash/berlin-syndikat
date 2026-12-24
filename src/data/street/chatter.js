// Kurze Sätze der Passanten. Jede Gruppe hat eine Bedingung; Sätze sind Paare [Deutsch, Englisch].
// if: wie in den Geschichten · d: Bezirk · deed: Tat der letzten 24 Stunden (im selben Bezirk) · rep: 'gut' oder 'schlecht'
const W = (...w) => ({ weather: w });
const H = (a, b) => ({ hours: [a, b] });

export const CHATTER = [
  { id: 'regen', if: W('regen'), lines: [
    ['Schirm liegt im Büro. Da liegt er gut.', 'My umbrella\'s at the office. Nice and dry there.'],
    ['Das ist kein Regen, das ist Meinung.', 'That\'s not rain, that\'s an opinion.'],
    ['Meine Schuhe quietschen schon wieder.', 'My shoes are squeaking again.'],
    ['Hab extra Wäsche rausgehängt.', 'I hung the washing out specially.'],
    ['Wenigstens wird das Auto sauber.', 'At least the car gets a wash.'],
    ['Pfütze. Klar. Genau da.', 'A puddle. Of course. Right there.'],
    ['Bei dem Wetter bleibt sogar der Dieb zu Hause.', 'Even the thieves stay in on a day like this.']] },
  { id: 'gewitter', if: W('gewitter'), lines: [
    ['Hast du gezählt? Das waren nur zwei Sekunden.', 'Did you count? That was only two seconds.'],
    ['Weg von den Bäumen, hat Oma gesagt.', 'Away from the trees, Gran always said.'],
    ['Mein Hund sitzt in der Badewanne und kommt nicht raus.', 'My dog\'s in the bathtub and won\'t come out.'],
    ['Bei dem Krach hört man ja sein eigenes Handy nicht.', 'I can\'t even hear my own phone in this racket.'],
    ['Jetzt aber rein!', 'Right, indoors, now!'],
    ['Da oben schiebt wieder einer Möbel.', 'Somebody\'s moving furniture up there again.']] },
  { id: 'nebel', if: W('nebel'), lines: [
    ['Ist das da vorn ein Bus oder ein Haus?', 'Is that a bus up ahead, or a house?'],
    ['Ich wohn hier. Glaub ich.', 'I live here. I think.'],
    ['Der Fernsehturm ist weg. Schöner als vorher.', 'The TV tower\'s gone. An improvement.'],
    ['Hallo? Ach, eine Laterne.', 'Hello? Oh. A lamp post.'],
    ['In der Suppe findet dich keiner.', 'Nobody will find you in this soup.'],
    ['Man hört mehr als man sieht.', 'You hear more than you see.']] },
  { id: 'schnee', if: W('schnee'), lines: [
    ['Erst mal schön, dann nur noch Matsch.', 'Pretty at first, then just slush.'],
    ['Streuen die hier auch mal?', 'Do they ever grit this street?'],
    ['Mein Fahrrad steht da irgendwo drunter.', 'My bike\'s under there somewhere.'],
    ['Ringbahn fährt nicht. Überraschung.', 'The Ringbahn isn\'t running. What a surprise.'],
    ['Pass auf, da ist es glatt!', 'Careful, it\'s slippery there!'],
    ['Handschuhe. Ich hatte mal zwei.', 'Gloves. I used to have two.']] },
  { id: 'klar', if: [W('klar'), H(8, 20)], lines: [
    ['Sonne! Schnell, bevor es jemand merkt.', 'Sun! Quick, before anyone notices.'],
    ['Heute grüßen sogar die Busfahrer.', 'Even the bus drivers are saying hello today.'],
    ['Eis? Es ist doch nie zu früh für Eis.', 'Ice cream? It\'s never too early for ice cream.'],
    ['So ein Himmel. Und ich hab Schicht.', 'A sky like that, and I\'m on shift.'],
    ['Alle Bänke besetzt. Typisch.', 'Every bench taken. Typical.']] },
  { id: 'bewoelkt', if: W('bewoelkt'), lines: [
    ['Grau. Aber ein freundliches Grau.', 'Grey. But a friendly grey.'],
    ['Regnet’s noch oder schon wieder?', 'Is it still going to rain, or again?'],
    ['Der Himmel hat dieselbe Farbe wie mein Kaffee mit Milch.', 'The sky\'s the colour of my coffee with milk.'],
    ['Jacke an, Jacke aus. Ich kann nicht mehr.', 'Jacket on, jacket off. I give up.']] },

  { id: 'frueh', if: H(5, 9), lines: [
    ['Sprich mich nicht an, ich hatte noch keinen Kaffee.', 'Don\'t talk to me, I haven\'t had coffee.'],
    ['Bahn verpasst. Wegen der Bahn.', 'Missed the train. Because of the train.'],
    ['Die Schrippen sind noch warm!', 'The rolls are still warm!'],
    ['Wer hat den Morgen so früh gelegt?', 'Who put the morning this early?'],
    ['Kind weg, Brotdose noch da. Mist.', 'Kid\'s gone, lunchbox is still here. Damn.'],
    ['Ich geh jetzt schlafen. Du stehst auf? Mutig.', 'I\'m off to bed. You\'re getting up? Brave.'],
    ['Heute schaff ich alles. Sag ich jeden Morgen.', 'Today I\'ll get everything done. I say that every morning.']] },
  { id: 'mittag', if: H(11, 14), lines: [
    ['Kantine oder Imbiss? Imbiss.', 'Canteen or snack bar? Snack bar.'],
    ['Nur kurz was essen. Eine Stunde.', 'Just a quick bite. An hour.'],
    ['Ohne Zwiebeln, hab ich gesagt.', 'No onions, I said.'],
    ['Um eins ist Termin. Um eins war Termin.', 'My appointment\'s at one. Was at one.'],
    ['Zwölf Uhr und schon Feierabend im Kopf.', 'Noon, and my head\'s clocked off already.']] },
  { id: 'feierabend', if: H(16, 20), lines: [
    ['Noch schnell in den Laden. Wie alle.', 'Just popping to the shop. Like everybody.'],
    ['Heute koch ich. Also bestell ich.', 'I\'m cooking tonight. I mean ordering.'],
    ['Die Bahn war voll bis unters Dach.', 'The train was packed to the ceiling.'],
    ['Chef weg, Laune da.', 'Boss gone, mood improved.'],
    ['Machst du den Müll? Ich hab ihn letztes Jahr gemacht.', 'Will you take the bins out? I did it last year.'],
    ['Feierabendverkehr. Da steht man wenigstens mal.', 'Rush hour. At least you get to stand still for once.']] },
  { id: 'abend', if: H(20, 24), lines: [
    ['Gehen wir noch was trinken? Nur eins.', 'Shall we get a drink? Just one.'],
    ['Mein Tisch ist um neun. Es ist halb zehn.', 'My table\'s at nine. It\'s half past.'],
    ['Letztes Konzert war auch schon laut.', 'The last gig was loud too.'],
    ['Ich bin gleich da. Ich zieh nur noch Schuhe an.', 'I\'m almost there. I\'m just putting my shoes on.'],
    ['Schöne Stadt, wenn’s dunkel ist.', 'Lovely city, when it\'s dark.']] },
  { id: 'nacht', if: H(0, 5), lines: [
    ['Kommt hier noch ein Bus? Kommt hier je ein Bus?', 'Is there another bus? Is there ever a bus?'],
    ['Psst, die Leute schlafen.', 'Shh, people are asleep.'],
    ['Döner um drei ist Frühstück.', 'A kebab at three is breakfast.'],
    ['Nicht umdrehen. Oder doch? Nein.', 'Don\'t turn around. Or should we? No.'],
    ['Wo hab ich denn mein Rad angeschlossen?', 'Where did I lock my bike?'],
    ['Um die Zeit gehört die Straße den Füchsen.', 'At this hour the street belongs to the foxes.'],
    ['Ich geh nur noch bis zur nächsten Laterne.', 'I\'m only walking as far as the next lamp.']] },

  { id: 'mitte', d: 'mitte', lines: [
    ['Entschuldigung, wo ist hier die Mauer? Ach, das war sie?', 'Excuse me, where\'s the Wall? Oh, that was it?'],
    ['Noch eine Baustelle, und wir wohnen im Bauzaun.', 'One more building site and we\'ll be living in the fence.'],
    ['Am Alex trifft man jeden. Leider.', 'You meet everyone at Alex. Sadly.'],
    ['Staatsbesuch. Heute geht gar nichts.', 'State visit. Nothing\'s moving today.'],
    ['Früher war hier ein Club. Und davor auch.', 'This used to be a club. And before that, too.'],
    ['Kaffee fünf Euro. Aber mit Blick auf die Baustelle.', 'Five euros for a coffee. With a view of the roadworks.']] },
  { id: 'xhain', d: 'friedrichshain_kreuzberg', lines: [
    ['Der Späti ist mein Wohnzimmer.', 'That corner shop is my living room.'],
    ['Am Kanal ist noch Platz. Auf dem Schoß von jemandem.', 'There\'s still room by the canal. On somebody\'s lap.'],
    ['Miete rauf, Putz runter.', 'Rent goes up, plaster comes down.'],
    ['Probe ist um acht. Also um zehn.', 'Rehearsal\'s at eight. So, ten.'],
    ['Wem gehört das Sofa da? Jetzt mir.', 'Whose sofa is that? Mine now.'],
    ['Am Kotti kennt dich nach zwei Tagen jeder.', 'At Kotti everybody knows you after two days.']] },
  { id: 'nkoelln', d: 'neukoelln', lines: [
    ['Auf der Sonnenallee kriegst du alles. Außer Ruhe.', 'You can get anything on Sonnenallee. Except quiet.'],
    ['Parkst du oder wohnst du da?', 'Are you parking or do you live there?'],
    ['Mein Block, mein Hof, meine Katze.', 'My block, my yard, my cat.'],
    ['Der Bäcker an der Ecke macht jetzt auch Schlüssel.', 'The baker on the corner cuts keys now, too.'],
    ['Auf dem Tempelhofer Feld ist Wind. Immer.', 'It\'s windy on Tempelhof field. Always.'],
    ['Hupen heißt hier Hallo.', 'Honking means hello around here.']] },
  { id: 'cwilm', d: 'charlottenburg_wilmersdorf', lines: [
    ['Am Ku’damm nur gucken. Gucken ist teuer genug.', 'On Ku\'damm I only look. Looking\'s dear enough.'],
    ['Der Hund trägt Mantel. Der Mantel hat ein Futter.', 'The dog wears a coat. The coat has a lining.'],
    ['Früher grüßte der Portier noch mit Namen.', 'The doorman used to greet you by name.'],
    ['Ein Tisch auf der Terrasse? Haben Sie Beziehungen?', 'A table on the terrace? Do you know somebody?'],
    ['Hier parkt man nicht, hier stellt man ab.', 'One doesn\'t park here. One leaves the car.']] },
  { id: 'tschoen', d: 'tempelhof_schoeneberg', lines: [
    ['Wochenmarkt am Winterfeldtplatz. Ich brauch nur Petersilie.', 'Market at Winterfeldtplatz. I only need parsley.'],
    ['Hier ist mal ein Flugzeug gelandet. Bei uns im Garten nicht.', 'A plane once landed here. Not in our garden, mind.'],
    ['Im Rathaus hat mal einer was Berühmtes gesagt.', 'Someone once said something famous at the town hall.'],
    ['Vierter Stock, Altbau, kein Aufzug. Fit bin ich.', 'Fourth floor, old building, no lift. I\'m fit, though.'],
    ['Um die Ecke ist es ruhig. Zu ruhig.', 'It\'s quiet round the corner. Too quiet.']] },
  { id: 'pankow', d: 'pankow', lines: [
    ['Kinderwagen von rechts!', 'Pram coming from the right!'],
    ['Im Mauerpark singt wieder einer. Es ist mutig.', 'Somebody\'s singing in the Mauerpark again. It\'s brave.'],
    ['Hafermilch ist aus. Ruhe bewahren.', 'They\'re out of oat milk. Stay calm.'],
    ['Früher hatten wir Kohleöfen. Jetzt haben wir Ofengemüse.', 'We used to have coal ovens. Now we have oven vegetables.'],
    ['Der Kita-Platz? Warteliste bis zum Abitur.', 'A nursery place? There\'s a waiting list until graduation.']] },
  { id: 'lichtenberg', d: 'lichtenberg', lines: [
    ['Tierpark? Da vorne. Immer dem Pfau nach.', 'The animal park? That way. Follow the peacock.'],
    ['Zehnter Stock. Bei gutem Wetter seh ich bis Polen.', 'Tenth floor. On a good day I can see Poland.'],
    ['In der Halle da gibt’s die beste Suppe der Stadt.', 'That hall over there has the best soup in town.'],
    ['Der Aufzug geht wieder. Ich nehm trotzdem die Treppe.', 'The lift\'s working again. I\'ll still take the stairs.'],
    ['Hier zieht keiner weg. Hier zieht’s nur.', 'Nobody moves out of here. It\'s just draughty.']] },
  { id: 'reinick', d: 'reinickendorf', lines: [
    ['Seit der Flughafen zu ist, hör ich meine Uhr ticken.', 'Since the airport shut I can hear my clock ticking.'],
    ['Am Tegeler See ist sonntags Stau. Von Enten.', 'There\'s a jam at Lake Tegel on Sundays. Of ducks.'],
    ['Märkisches Viertel, Haus vier, Klingel achtundneunzig.', 'Märkisches Viertel, house four, bell ninety-eight.'],
    ['In die Stadt? Da war ich schon mal.', 'Into town? I\'ve been there.'],
    ['Hecke schneiden darf man nur bis sieben. Ich schau auf die Uhr.', 'You can only trim hedges until seven. I\'m watching the clock.']] },
  { id: 'spandau', d: 'spandau', lines: [
    ['Wir sind Spandau. Berlin ist da drüben.', 'This is Spandau. Berlin\'s over there.'],
    ['Die Zitadelle steht noch. Die Buslinie nicht.', 'The citadel still stands. The bus route doesn\'t.'],
    ['Zwei Flüsse und kein Parkplatz.', 'Two rivers and no parking.'],
    ['Zum Einkaufen fahr ich nicht nach Berlin.', 'I don\'t go to Berlin for shopping.'],
    ['Altstadt, Kopfsteinpflaster, falsche Schuhe.', 'Old town, cobbles, wrong shoes.']] },
  { id: 'steglitz', d: 'steglitz_zehlendorf', lines: [
    ['Die Nachbarn haben jetzt auch einen Mähroboter. Er grüßt nicht.', 'The neighbours have a robot mower now. It doesn\'t say hello.'],
    ['Am Wannsee ist der Sand echt. Der Rest auch, fast.', 'The sand at Wannsee is real. So\'s the rest, nearly.'],
    ['Bei uns ist nichts los. So soll es bleiben.', 'Nothing happens here. Let\'s keep it so.'],
    ['Wildschweine im Vorgarten. Sie haben die Tulpen gelobt.', 'Boars in the front garden. They thought highly of the tulips.'],
    ['Fremdes Auto. Ich hab’s mir aufgeschrieben.', 'A strange car. I\'ve made a note of it.']] },
  { id: 'treptow', d: 'treptow_koepenick', lines: [
    ['Bis Köpenick ist es weit. Bis zurück noch weiter.', 'It\'s a long way to Köpenick. Even longer back.'],
    ['Im Plänterwald quietscht nachts was. Der Wind, sag ich mal.', 'Something squeaks in Plänterwald at night. Let\'s call it the wind.'],
    ['Boot müsste man haben. Oder jemanden mit Boot.', 'You need a boat around here. Or a friend with a boat.'],
    ['Heimspiel heute. Halt dich von der Straßenbahn fern.', 'Home match today. Stay away from the tram.'],
    ['Am Müggelsee ist das Wasser ehrlich kalt.', 'The water at Müggelsee is honestly cold.']] },
  { id: 'marzahn', d: 'marzahn_hellersdorf', lines: [
    ['Von unten sieht’s grau aus. Von oben ist alles Garten.', 'From below it\'s grey. From up here it\'s all gardens.'],
    ['Die Seilbahn fährt. Wohin, ist zweitrangig.', 'The cable car\'s running. Where to is secondary.'],
    ['Elf Stockwerke, elf Balkone, elf Grills.', 'Eleven floors, eleven balconies, eleven barbecues.'],
    ['Hier kennt jeder jeden Aufzug.', 'Everybody here knows every lift.'],
    ['In der Platte hörst du alles. Ich weiß, was du heute kochst.', 'In a tower block you hear everything. I know what you\'re having for dinner.']] },

  { id: 'fahndung', if: { wanted: true }, lines: [
    ['Ich hab nichts gesehen. Und zwar gründlich.', 'I saw nothing. Very thoroughly.'],
    ['Suchen die dich? Dann such du mal das Weite.', 'Are they after you? Then I\'d get going.'],
    ['Blaulicht. Schon wieder. Kind, komm rein.', 'Blue lights. Again. Come inside, love.'],
    ['Da vorn stehen sie. Ich sag ja nur.', 'They\'re up ahead. I\'m just saying.'],
    ['Nicht hier! Such dir einen anderen Hauseingang.', 'Not here! Find another doorway.'],
    ['Ist das nicht die Person aus dem Radio?', 'Isn\'t that the one from the radio?'],
    ['Kapuze hoch, Kopf runter. Alter Trick.', 'Hood up, head down. Old trick.'],
    ['Der Hof hat zwei Ausgänge. Falls es dich interessiert.', 'That yard\'s got two exits. In case you\'re interested.']] },
  { id: 'akte', if: { heat: 50 }, lines: [
    ['Der graue Wagen steht da seit gestern.', 'That grey car\'s been there since yesterday.'],
    ['Zwei Männer fragen in jedem Laden nach jemandem. Nach dir, glaub ich.', 'Two men are asking in every shop about someone. You, I think.'],
    ['Bei mir haben sie auch geklingelt. Ich war nicht da. Ich hab es ihnen gesagt.', 'They rang my bell too. I wasn\'t in. I told them so.'],
    ['Red leiser. Die Laterne hört mit.', 'Keep it down. The lamp post\'s listening.']] },

  { id: 't_raub', deed: 'raub', lines: [
    ['Hast du gehört? Überfall, gleich um die Ecke.', 'Did you hear? A robbery, just round the corner.'],
    ['Kasse leer, und keiner hat was gesehen. Kenn ich.', 'Till empty, and no one saw a thing. Sounds familiar.'],
    ['Die waren in zwei Minuten wieder draußen, sagt der Kioskmann.', 'In and out in two minutes, the kiosk man says.'],
    ['Meine Tasche halte ich heute mal vorne.', 'I\'m keeping my bag in front today.']] },
  { id: 't_gewalt', deed: 'gewalt', lines: [
    ['Gestern haben sie sich hier geprügelt. Der Blumenkübel ist hin.', 'There was a fight here. The planter\'s done for.'],
    ['Ich geh heute den anderen Weg.', 'I\'m going the other way today.'],
    ['Drei gegen einen, und der eine stand noch.', 'Three against one, and the one was still standing.'],
    ['Der Arzt hat heute gut zu tun.', 'The doctor\'s busy today.']] },
  { id: 't_deal', deed: 'deal', lines: [
    ['An der Ecke stehen jetzt andere. Höflicher, aber andere.', 'There are different people on that corner now. More polite, but different.'],
    ['Die treffen sich da jeden Abend. Schachclub ist das keiner.', 'They meet there every night. It\'s no chess club.'],
    ['Mein Neffe soll da nicht mehr langgehen.', 'I don\'t want my nephew walking past there any more.']] },
  { id: 't_klau', deed: 'klau', lines: [
    ['Da stand gestern noch ein Auto. Meins.', 'There was a car there yesterday. Mine.'],
    ['Sie haben dem Nachbarn den Wagen geklaut. Die Kindersitze standen auf dem Gehweg, ordentlich.', 'They stole the neighbour\'s car. The child seats were left on the pavement, neatly.'],
    ['Lenkradkralle. Ich sag’s seit Jahren.', 'Steering lock. I\'ve been saying it for years.']] },
  { id: 't_fahren', deed: 'fahren', lines: [
    ['Hier ist vorhin einer durch, das war kein Auto, das war Wetter.', 'Someone shot past earlier. That wasn\'t a car, that was weather.'],
    ['Dreißig ist hier. Dreißig!', 'It\'s a thirty zone. Thirty!'],
    ['Der Reifenabdruck geht bis zur Bushaltestelle.', 'The tyre marks go all the way to the bus stop.']] },
  { id: 't_kiez', deed: 'kiez', lines: [
    ['Hier hat jetzt jemand anderes das Sagen.', 'Somebody else is in charge around here now.'],
    ['Neue Leute, neue Regeln. Der Kaffee bleibt gleich schlecht.', 'New people, new rules. The coffee\'s as bad as ever.'],
    ['Man grüßt jetzt besser, hat der Friseur gesagt.', 'Best say hello from now on, the barber told me.']] },
  { id: 't_razzia', deed: 'razzia', lines: [
    ['Um fünf Uhr früh, mit Rammbock. Die Tür war offen.', 'Five in the morning, with a battering ram. The door was open.'],
    ['Kistenweise haben sie das rausgetragen.', 'They carried it out by the crate.'],
    ['Alle im Bademantel auf der Straße. Schöne Bademäntel, muss ich sagen.', 'Everyone in the street in dressing gowns. Lovely dressing gowns, I must say.']] },
  { id: 't_jagd', deed: 'jagd', lines: [
    ['Vier Streifenwagen! Und dann standen sie im Kreis.', 'Four patrol cars! And then they stood in a circle.'],
    ['Der Hubschrauber hat mir die Wäsche getrocknet.', 'The helicopter dried my washing.'],
    ['Wen haben die denn gejagt? Und warum sind wir nicht schneller?', 'Who were they chasing? And why aren\'t we that fast?']] },
  { id: 't_kamera', deed: 'kamera', lines: [
    ['Die Kamera da oben ist kaputt. Endlich kann ich popeln.', 'That camera\'s broken. I can pick my nose at last.'],
    ['Seit die blind ist, wink ich ihr zu. Aus Mitleid.', 'Now that it\'s blind I wave at it. Out of pity.'],
    ['Die reparieren das. Irgendwann. Also nie.', 'They\'ll fix it. Some day. So never.']] },
  { id: 't_ko', deed: 'ko', lines: [
    ['Da haben sie gestern einen abgeholt. Mit Blaulicht.', 'They took someone away from here. Blue lights and all.'],
    ['Du siehst aus, als hättest du schlecht geschlafen. Auf Asphalt.', 'You look like you slept badly. On tarmac.']] },
  { id: 't_begegnung', deed: 'begegnung', lines: [
    ['War das nicht der von vorhin? Der sich eingemischt hat?', 'Isn\'t that the one from earlier? Who got involved?'],
    ['Hier war vorhin was los. Besser als Fernsehen.', 'You should have seen it earlier. Better than television.'],
    ['Ich hab das gefilmt. Mit Deckel drauf.', 'I filmed it. With the lens cap on.']] },

  { id: 'ruf', if: { respect: 400 }, lines: [
    ['Schau nicht hin. Das ist die Person, von der ich erzählt hab.', 'Don\'t look. That\'s the one I told you about.'],
    ['Tach. Alles ruhig hier. Nur damit Sie es wissen.', 'Morning. All quiet here. Just so you know.'],
    ['Mein Cousin sagt, er kennt dich. Alle Cousins sagen das.', 'My cousin says he knows you. All cousins say that.'],
    ['Platz da, lass durch.', 'Make way, let them through.']] },
  { id: 'gut', rep: 'gut', lines: [
    ['Na, auch mal wieder hier? Schön.', 'Back again? Good to see you.'],
    ['Danke noch mal. Du weißt schon.', 'Thanks again. You know what for.'],
    ['Wenn du was brauchst: zweiter Hof, dritte Klingel.', 'If you need anything: second yard, third bell.'],
    ['Seit du hier bist, geht die Haustür wieder zu.', 'Since you turned up the front door shuts again.'],
    ['Mein Kleiner will werden wie du. Ich red noch mit ihm.', 'My little one wants to be like you. I\'ll have a word with him.']] },
  { id: 'schlecht', rep: 'schlecht', lines: [
    ['Andere Straßenseite. Los, komm.', 'Other side of the street. Come on.'],
    ['Von dir will ich nichts hören.', 'I don\'t want to hear a word from you.'],
    ['Früher war es hier ruhig.', 'It used to be quiet around here.'],
    ['Lass die Leute in Ruhe, ja?', 'Leave people alone, will you?'],
    ['Ich hab mir dein Gesicht gemerkt.', 'I\'ve memorised your face.']] },

  { id: 'fest', fest: true, lines: [
    ['Heute ist doch was. Überall hängen Lichter.', 'Something\'s on today. There are lights everywhere.'],
    ['Gehst du hin? Ich geh hin. Ich geh immer hin.', 'Are you going? I\'m going. I always go.'],
    ['Zuckerwatte. In meinem Alter. Ja und?', 'Candyfloss. At my age. So what?'],
    ['Die Musik hört man bis in die Küche.', 'You can hear the music all the way to the kitchen.']] },
  { id: 'markt', markt: true, lines: [
    ['Kurz vor Schluss wird’s billig. Ich warte.', 'It gets cheap just before closing. I\'ll wait.'],
    ['Drei Bund für zwei, hat er gesagt.', 'Three bunches for the price of two, he said.'],
    ['Der Käsestand hat wieder probiert, mich zu füttern.', 'The cheese stall tried to feed me again.'],
    ['Markttag. Mein Rücken weiß es schon.', 'Market day. My back knows already.']] },

  { id: 'immer', lines: [
    ['Nee, das ist nicht meine Schuld. Das ist meine Schwester.', 'No, that\'s not my fault. That\'s my sister.'],
    ['Ich such keine Wohnung, ich such ein Wunder.', 'I\'m not looking for a flat, I\'m looking for a miracle.'],
    ['Wenn der noch mal klingelt, bin ich ausgewandert.', 'If he rings again, I\'ve emigrated.'],
    ['Drei Prozent Akku und keine Ahnung, wo ich bin.', 'Three per cent battery and no idea where I am.'],
    ['Das ist kein Sperrmüll, das ist ein Angebot.', 'That\'s not rubbish, that\'s an offer.'],
    ['Er hat Schluss gemacht. Per Aushang.', 'He broke up with me. On a noticeboard.'],
    ['Hast du mal ’ne Minute? Nein? Ich auch nicht.', 'Got a minute? No? Me neither.'],
    ['Pfand ist auch Geld.', 'Deposit money\'s still money.'],
    ['Ich sag nichts. Aber ich denk mir das Lauteste.', 'I\'m saying nothing. But I\'m thinking it very loudly.'],
    ['Zweite Reihe ist auch eine Reihe.', 'A second row\'s still a row.'],
    ['Um die Ecke gab’s mal einen Fotoladen. Der hatte sogar Fotos.', 'There was a photo shop round the corner once. It even had photos.'],
    ['Die Taube guckt mich an. Schon seit Montag.', 'That pigeon\'s looking at me. It has been since Monday.'],
    ['Ich hab einen Zettel an den Zettel gehängt.', 'I put a note on the note.'],
    ['Der Hausmeister war da. Er war da und ging.', 'The caretaker came. He came and he went.'],
    ['Mein Paket ist beim Nachbarn. Welcher, stand nicht drauf.', 'My parcel\'s with a neighbour. It didn\'t say which.'],
    ['Weißte, was mir fehlt? Fünf Minuten und ein Garten.', 'Know what I\'m missing? Five minutes and a garden.'],
    ['Ein Jahr war ich weg, und der Bauzaun steht noch.', 'I was away a year and that fence is still there.'],
    ['Er kocht jetzt. Bete für uns.', 'He\'s cooking now. Pray for us.'],
    ['Nicht rennen! Jetzt rennt er.', 'No running! Now he\'s running.'],
    ['Rechts stehen, links gehen. Ist doch nicht schwer.', 'Stand on the right, walk on the left. It isn\'t hard.'],
    ['Ich bin von hier. Seit acht Monaten.', 'I\'m from here. Have been for eight months.'],
    ['Wer hat denn hier wieder gemalt? Schön eigentlich.', 'Who\'s been painting here again? It\'s nice, actually.'],
    ['Das macht dann zwölf fuffzig. Für einen Salat!', 'That\'ll be twelve fifty, he says. For a salad!'],
    ['Sie hat Ja gesagt! Also zum Vorstellungsgespräch.', 'She said yes! To the job interview, I mean.'],
    ['Entschuldigung. Nein, Sie waren zuerst. Nein, Sie.', 'Sorry. No, you were first. No, you.'],
    ['Früher hatten wir dafür ein Wort. Heute haben wir eine App.', 'We used to have a word for that. Now we have an app.'],
    ['Oma sagt, der Mond war früher größer.', 'Gran says the moon used to be bigger.'],
    ['Ich bleib nur bis zum Sommer. Hab ich vor zehn Jahren gesagt.', 'I\'m only staying till summer. I said that ten years ago.'],
    ['Lass uns mal wieder treffen. Ja, unbedingt. Nie.', 'We must meet up. Yes, definitely. Never.'],
    ['Der Fahrstuhl riecht nach Suppe. Immerhin nach guter.', 'The lift smells of soup. Good soup, at least.']] }
];
export const CHATTER_COUNT = CHATTER.reduce((n, g) => n + g.lines.length, 0);
