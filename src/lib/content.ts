import type { Level } from "./store";

export type Word = { de: string; en: string; article?: "der" | "die" | "das" | undefined; example: string; topic: string };
export type Quiz = { id: string; q: string; options: string[]; answer: number; explain?: string | undefined };
export type Grammar = { id: string; title: string; summary: string; table?: string[][]; quiz: Quiz[] };
export type Reading = { id: string; title: string; text: string; quiz: Quiz[] };

export const ALPHABET: { l: string; say: string; ex: string }[] = [
  ["A","ah","Apfel"],["B","beh","Buch"],["C","tseh","Computer"],["D","deh","Dach"],["E","eh","Esel"],["F","eff","Fisch"],["G","geh","Garten"],["H","hah","Haus"],["I","ih","Igel"],["J","jott","Jacke"],["K","kah","Katze"],["L","ell","Lampe"],["M","emm","Maus"],["N","enn","Nase"],["O","oh","Ohr"],["P","peh","Papier"],["Q","kuh","Qualle"],["R","err","Rose"],["S","ess","Sonne"],["T","teh","Tisch"],["U","uh","Uhr"],["V","fau","Vogel"],["W","weh","Wasser"],["X","iks","Xylofon"],["Y","üpsilon","Yoga"],["Z","tsett","Zug"],["Ä","äh","Äpfel"],["Ö","öh","Öl"],["Ü","üh","Übung"],["ß","eszett","Straße"],
].map(([l, say, ex]) => ({ l: l!, say: say!, ex: ex! }));

export const SOUNDS = [
  { s: "ch", ex: "ich, Buch", tip: "Soft after i/e, throaty after a/o/u" },
  { s: "sch", ex: "Schule", tip: "Like English 'sh'" },
  { s: "ei", ex: "mein, drei", tip: "Like English 'eye'" },
  { s: "ie", ex: "Liebe, vier", tip: "Long 'ee'" },
  { s: "eu / äu", ex: "heute, Häuser", tip: "Like 'oy' in boy" },
  { s: "w", ex: "Wasser", tip: "Like English 'v'" },
  { s: "z", ex: "Zeit", tip: "Like 'ts'" },
];

const W = (de: string, en: string, topic: string, example: string, article?: Word["article"]): Word => ({ de, en, topic, example, article });

export const VOCAB: Record<Level, Word[]> = {
  A1: [
    W("Haus","house","Wohnen","Das Haus ist groß.","das"), W("Familie","family","Familie","Meine Familie ist klein.","die"),
    W("Brot","bread","Essen","Ich kaufe Brot.","das"), W("Tisch","table","Wohnen","Der Tisch ist neu.","der"),
    W("Wasser","water","Essen","Ich trinke Wasser.","das"), W("Mutter","mother","Familie","Meine Mutter heißt Anna.","die"),
    W("Zug","train","Reisen","Der Zug kommt um acht.","der"), W("Schule","school","Alltag","Die Schule beginnt früh.","die"),
    W("lernen","to learn","Alltag","Ich lerne Deutsch."), W("heute","today","Zeit","Heute ist Montag."),
  ],
  A2: [
    W("Termin","appointment","Alltag","Ich habe einen Termin beim Arzt.","der"), W("Erfahrung","experience","Arbeit","Ich habe viel Erfahrung.","die"),
    W("Gesundheit","health","Gesundheit","Gesundheit ist wichtig.","die"), W("Urlaub","vacation","Reisen","Im Sommer mache ich Urlaub.","der"),
    W("Wohnung","apartment","Wohnen","Die Wohnung hat drei Zimmer.","die"), W("Gericht","dish","Essen","Das Gericht schmeckt lecker.","das"),
    W("sich bewerben","to apply","Arbeit","Ich bewerbe mich um die Stelle."), W("Verspätung","delay","Reisen","Der Zug hat Verspätung.","die"),
    W("Rezept","prescription / recipe","Gesundheit","Der Arzt schreibt ein Rezept.","das"), W("bequem","comfortable","Wohnen","Das Sofa ist bequem."),
  ],
  B1: [
    W("Umwelt","environment","Gesellschaft","Wir müssen die Umwelt schützen.","die"), W("Vorteil","advantage","Meinung","Das hat viele Vorteile.","der"),
    W("Entscheidung","decision","Meinung","Das war eine schwere Entscheidung.","die"), W("Gehalt","salary","Arbeit","Das Gehalt ist angemessen.","das"),
    W("Verantwortung","responsibility","Arbeit","Er übernimmt Verantwortung.","die"), W("Gewohnheit","habit","Alltag","Das ist eine schlechte Gewohnheit.","die"),
    W("überzeugen","to convince","Meinung","Sie hat mich überzeugt."), W("Bildung","education","Gesellschaft","Bildung öffnet Türen.","die"),
    W("Nachhaltigkeit","sustainability","Gesellschaft","Nachhaltigkeit wird immer wichtiger.","die"), W("Ausbildung","vocational training","Arbeit","Sie macht eine Ausbildung.","die"),
  ],
};

export const SENTENCES: Record<Level, { de: string; en: string }[]> = {
  A1: [{ de: "Ich heiße Max und komme aus Indien.", en: "My name is Max and I come from India." }, { de: "Wie spät ist es?", en: "What time is it?" }, { de: "Ich möchte einen Kaffee, bitte.", en: "I'd like a coffee, please." }],
  A2: [{ de: "Gestern bin ich ins Kino gegangen.", en: "Yesterday I went to the cinema." }, { de: "Könnten Sie das bitte wiederholen?", en: "Could you please repeat that?" }, { de: "Ich interessiere mich für Musik.", en: "I'm interested in music." }],
  B1: [{ de: "Obwohl es regnete, sind wir spazieren gegangen.", en: "Although it was raining, we went for a walk." }, { de: "Meiner Meinung nach sollte man mehr Rad fahren.", en: "In my opinion, people should cycle more." }, { de: "Wenn ich Zeit hätte, würde ich reisen.", en: "If I had time, I would travel." }],
};

const q = (id: string, qq: string, options: string[], answer: number, explain?: string): Quiz => ({ id, q: qq, options, answer, explain });

export const GRAMMAR: Record<Level, Grammar[]> = {
  A1: [
    { id: "sein", title: "Das Verb „sein“", summary: "The most important verb: to be.", table: [["ich","bin"],["du","bist"],["er/sie/es","ist"],["wir","sind"],["ihr","seid"],["sie/Sie","sind"]],
      quiz: [q("s1","Wir ___ Studenten.",["bin","sind","seid"],1), q("s2","Du ___ nett.",["bist","ist","bin"],0)] },
    { id: "artikel", title: "Bestimmte Artikel", summary: "der (masculine), die (feminine), das (neuter), die (plural).", table: [["der","Mann, Tisch"],["die","Frau, Lampe"],["das","Kind, Buch"]],
      quiz: [q("a1","___ Buch",["Der","Die","Das"],2), q("a2","___ Lampe",["Der","Die","Das"],1)] },
    { id: "wortstellung", title: "Verb an Position 2", summary: "In statements, the conjugated verb is always the second element.",
      quiz: [q("w1","Choose the correct sentence:",["Heute ich lerne Deutsch.","Heute lerne ich Deutsch.","Ich heute lerne Deutsch."],1)] },
  ],
  A2: [
    { id: "perfekt", title: "Perfekt", summary: "Past tense in speech: haben/sein + Partizip II.", table: [["machen","hat gemacht"],["gehen","ist gegangen"],["essen","hat gegessen"]],
      quiz: [q("p1","Ich ___ nach Berlin gefahren.",["habe","bin","war"],1), q("p2","Sie hat Pizza ___.",["gegessen","geesst","essen"],0)] },
    { id: "dativ", title: "Dativ", summary: "Indirect object: dem / der / dem / den.", table: [["der → dem"],["die → der"],["das → dem"],["die (pl.) → den + n"]],
      quiz: [q("d1","Ich helfe ___ Mann.",["der","dem","den"],1)] },
    { id: "weil", title: "Nebensatz mit „weil“", summary: "In weil-clauses, the verb goes to the end.",
      quiz: [q("we1","Ich bleibe zu Hause, weil ich krank ___.",["bin","sein","ist"],0)] },
  ],
  B1: [
    { id: "konjunktiv", title: "Konjunktiv II", summary: "Wishes and hypotheticals: würde + Infinitiv, hätte, wäre.", table: [["ich","würde gehen / hätte / wäre"],["du","würdest / hättest / wärst"]],
      quiz: [q("k1","Wenn ich reich ___, würde ich reisen.",["bin","wäre","war"],1)] },
    { id: "passiv", title: "Passiv", summary: "werden + Partizip II. Focus on the action.",
      quiz: [q("pa1","Das Haus ___ gebaut.",["wird","ist","hat"],0)] },
    { id: "relativ", title: "Relativsätze", summary: "der/die/das introduce relative clauses; verb at the end.",
      quiz: [q("r1","Der Mann, ___ dort steht, ist mein Lehrer.",["die","der","den"],1)] },
  ],
};

export const READING: Record<Level, Reading[]> = {
  A1: [{ id: "r-a1", title: "Annas Tag", text: "Anna steht um sieben Uhr auf. Sie trinkt Kaffee und isst ein Brötchen. Um acht Uhr fährt sie mit dem Bus zur Arbeit. Sie arbeitet in einem Büro. Am Abend kocht sie Nudeln.",
    quiz: [q("1","Wann steht Anna auf?",["Um sechs","Um sieben","Um acht"],1), q("2","Wie fährt sie zur Arbeit?",["Mit dem Bus","Mit dem Auto","Mit dem Rad"],0)] }],
  A2: [{ id: "r-a2", title: "Eine E-Mail an Tom", text: "Lieber Tom, letzte Woche war ich in Hamburg. Das Wetter war leider schlecht, aber die Stadt hat mir sehr gefallen. Ich habe den Hafen besucht und viel Fisch gegessen. Nächsten Monat möchte ich nach München fahren. Kommst du mit? Viele Grüße, Lisa",
    quiz: [q("1","Wie war das Wetter?",["Sonnig","Schlecht","Heiß"],1), q("2","Wohin möchte Lisa nächsten Monat?",["Berlin","Hamburg","München"],2)] }],
  B1: [{ id: "r-b1", title: "Homeoffice – Fluch oder Segen?", text: "Seit einigen Jahren arbeiten immer mehr Menschen von zu Hause aus. Viele schätzen die Flexibilität und sparen sich den langen Arbeitsweg. Andere vermissen jedoch den Kontakt zu Kollegen und haben Schwierigkeiten, Beruf und Privatleben zu trennen. Experten empfehlen deshalb feste Arbeitszeiten und einen eigenen Arbeitsplatz.",
    quiz: [q("1","Was ist ein Vorteil des Homeoffice?",["Mehr Kollegen","Kein Arbeitsweg","Längere Arbeitszeit"],1), q("2","Was empfehlen Experten?",["Feste Arbeitszeiten","Mehr Pausen","Weniger Arbeit"],0)] }],
};

export const LISTENING: Record<Level, { id: string; text: string; q: Quiz }[]> = {
  A1: [{ id: "l1", text: "Ich heiße Peter. Ich bin dreißig Jahre alt und wohne in Köln.", q: q("l1","Wo wohnt Peter?",["Berlin","Köln","Wien"],1) },
       { id: "l2", text: "Der Bus fährt um halb neun ab.", q: q("l2","Wann fährt der Bus?",["8:30","9:30","8:00"],0) }],
  A2: [{ id: "l1", text: "Achtung am Gleis drei: Der ICE nach Frankfurt hat heute etwa zwanzig Minuten Verspätung.", q: q("l1","Wie viel Verspätung hat der Zug?",["10 Minuten","20 Minuten","30 Minuten"],1) },
       { id: "l2", text: "Hallo Maria, ich kann leider morgen nicht kommen, weil ich arbeiten muss.", q: q("l2","Warum kommt die Person nicht?",["Sie ist krank","Sie muss arbeiten","Sie hat Urlaub"],1) }],
  B1: [{ id: "l1", text: "Laut einer neuen Studie verbringen Jugendliche durchschnittlich vier Stunden täglich am Smartphone. Eltern sollten klare Regeln aufstellen.", q: q("l1","Wie lange nutzen Jugendliche das Smartphone?",["Zwei Stunden","Vier Stunden","Sechs Stunden"],1) }],
};

export const WRITING: Record<Level, { id: string; task: string; hints: string[]; minWords: number }[]> = {
  A1: [{ id: "w1", task: "Stellen Sie sich vor: Name, Herkunft, Wohnort, Hobbys.", hints: ["Ich heiße …","Ich komme aus …","Ich wohne in …","Mein Hobby ist …"], minWords: 25 }],
  A2: [{ id: "w1", task: "Schreiben Sie eine E-Mail an einen Freund über Ihr letztes Wochenende.", hints: ["Lieber/Liebe …","Am Samstag habe ich …","Dann bin ich …","Viele Grüße"], minWords: 50 }],
  B1: [{ id: "w1", task: "Forumsbeitrag: Sollte man in der Stadt auf das Auto verzichten? Begründen Sie Ihre Meinung.", hints: ["Meiner Meinung nach …","Einerseits … andererseits …","Ein Vorteil ist, dass …","Zusammenfassend …"], minWords: 80 }],
};

export const SPEAKING: Record<Level, string[]> = {
  A1: ["Guten Morgen!", "Ich heiße Sara.", "Woher kommen Sie?", "Ich hätte gern ein Wasser."],
  A2: ["Ich habe gestern Fußball gespielt.", "Können Sie mir bitte helfen?", "Ich fahre nächste Woche in Urlaub."],
  B1: ["Ich bin der Meinung, dass Bildung kostenlos sein sollte.", "Wenn ich mehr Zeit hätte, würde ich ein Instrument lernen."],
};

export const EXAMS = {
  goethe: { name: "Goethe-Zertifikat", parts: ["Lesen", "Hören", "Schreiben", "Sprechen"], note: "Modular exam — you can take each part separately (B1). Pass mark: 60% per module." },
  osd: { name: "ÖSD Zertifikat", parts: ["Lesen", "Hören", "Schreiben", "Sprechen"], note: "Austrian exam, recognised internationally. Written and oral parts are assessed separately." },
};

export const EXAM_QUIZ: Record<Level, Quiz[]> = {
  A1: [q("e1","Was passt? „Wie geht es Ihnen?“",["Danke, gut.","Ich heiße Tom.","Aus Spanien."],0), q("e2","Ich ___ einen Bruder.",["habe","bin","hat"],0), q("e3","Das Geschäft ist ___ Montag geschlossen.",["im","am","um"],1)],
  A2: [q("e1","Ich freue mich ___ den Urlaub.",["auf","an","für"],0), q("e2","Er ist gestern früh ___.",["aufgestanden","aufgesteht","aufstehen"],0), q("e3","Ich gebe ___ Kind ein Buch.",["den","dem","das"],1)],
  B1: [q("e1","Ich lerne Deutsch, ___ ich in Deutschland arbeiten möchte.",["damit","weil","obwohl"],1), q("e2","Das Problem, ___ wir sprechen, ist wichtig.",["über das","worüber","über den"],0), q("e3","Hätte ich das gewusst, ___ ich gekommen.",["wäre","würde","hätte"],0)],
};
