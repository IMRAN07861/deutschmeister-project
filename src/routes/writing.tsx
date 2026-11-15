import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { CheckCircle2, Mail, MessageSquareText, PencilLine, RefreshCw, Save, Sparkles, BookOpenText } from "lucide-react";
import { Btn, Card, PageHeader, ProgressBar } from "@/components/learn";
import { evaluateGermanWriting } from "@/lib/ai-tutor.server";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Level = "A1" | "A2" | "B1" | "B2";
type Category = "free" | "email" | "everyday" | "topics";
type WritingAttempt = { text: string; feedback: string; score: string | null };
type Task = {
  id: string; title: string; instruction: string; minWords: number; maxWords: number;
  points: string[]; phrases: string[]; sample: string; emailType?: "formal" | "informal";
  incomingEmail?: string;
};

const TASKS: Record<Level, Record<Exclude<Category, "free">, Task[]>> = {
  A1: {
    email: [
      { id:"a1-email-informal-birthday", title:"Invite a friend to your birthday", emailType:"informal", instruction:"Write a short email to your friend Anna. Invite her to your birthday party. Tell her the date, time and place. Ask her to reply.", minWords:25,maxWords:50,points:["Greet your friend","Invite her","Give date and time","Say where the party is","Ask for an answer and say goodbye"],phrases:["Liebe Anna,","Ich habe am … Geburtstag.","Die Party beginnt um …","Kannst du kommen?","Liebe Grüße"],sample:"Liebe Anna,\nam Samstag habe ich Geburtstag. Meine Party beginnt um 18 Uhr bei mir zu Hause. Kannst du kommen? Bitte schreib mir.\nLiebe Grüße\nSara" },
      { id:"a1-email-formal-appointment", title:"Ask for an appointment", emailType:"formal", instruction:"Write a short email to a language school. Ask for information about a German course. Ask about the start date, lesson times and price.",minWords:25,maxWords:50,points:["Formal greeting","Ask when the course starts","Ask about lesson times","Ask about the price","Formal closing"],phrases:["Sehr geehrte Damen und Herren,","Ich interessiere mich für …","Wann beginnt …?","Wie viel kostet …?","Mit freundlichen Grüßen"],sample:"Sehr geehrte Damen und Herren,\nich interessiere mich für Ihren Deutschkurs. Wann beginnt der Kurs? Wie oft findet der Unterricht statt und wie viel kostet er? Vielen Dank.\nMit freundlichen Grüßen\nSara" },
      { id:"a1-email-reply", title:"Reply to a friend's invitation", emailType:"informal", instruction:"Your friend writes: 'Hallo! Möchtest du am Samstag mit mir ins Kino gehen? Der Film beginnt um 17 Uhr.' Reply. Say yes or no, give a reason and suggest another time if needed.",incomingEmail:"Hallo! Möchtest du am Samstag mit mir ins Kino gehen? Der Film beginnt um 17 Uhr. Liebe Grüße, Tom",minWords:25,maxWords:50,points:["Greet your friend","Answer the invitation","Give a reason","Confirm or suggest another time","Say goodbye"],phrases:["Lieber Tom,","Danke für deine Einladung.","Ja, gern! / Leider kann ich nicht.","Passt dir …?","Viele Grüße"],sample:"Lieber Tom,\ndanke für deine Einladung. Ja, gern! Ich habe am Samstag Zeit. Wir können uns um 16:30 Uhr vor dem Kino treffen. Ich freue mich!\nViele Grüße\nSara" },
    ],
    everyday:[
      {id:"a1-note-absence",title:"A note about being absent",instruction:"Write a short note to your teacher. Explain that you cannot come to class today and give a simple reason.",minWords:20,maxWords:40,points:["Greeting","Say you cannot attend","Give a reason","Apologise and close"],phrases:["Guten Morgen,","Ich kann heute nicht kommen.","Ich bin krank.","Es tut mir leid.","Viele Grüße"],sample:"Guten Morgen Frau Müller,\nich kann heute leider nicht zum Unterricht kommen, weil ich krank bin. Es tut mir leid.\nViele Grüße\nSara"},
      {id:"a1-form",title:"Complete a simple registration form",instruction:"Write your personal details as complete short answers: name, age, city, languages and hobbies.",minWords:20,maxWords:40,points:["Name","Age","City","Languages","Hobbies"],phrases:["Ich heiße …","Ich bin … Jahre alt.","Ich wohne in …","Ich spreche …","Meine Hobbys sind …"],sample:"Ich heiße Sara. Ich bin 22 Jahre alt. Ich wohne in Berlin. Ich spreche Deutsch und Englisch. Meine Hobbys sind Lesen und Musik hören."},
    ],
    topics:[
      {id:"a1-about-me",title:"Introduce yourself",instruction:"Write a short text about yourself. Include your name, country, city, languages and hobbies.",minWords:25,maxWords:50,points:["Name","Country","City","Languages","Hobbies"],phrases:["Ich heiße …","Ich komme aus …","Ich wohne in …","Ich spreche …","In meiner Freizeit …"],sample:"Ich heiße Sara und komme aus Spanien. Ich wohne in Madrid. Ich spreche Spanisch, Englisch und ein bisschen Deutsch. In meiner Freizeit lese ich gern und höre Musik."},
      {id:"a1-daily-routine",title:"My daily routine",instruction:"Describe your normal day. Write about the morning, afternoon and evening.",minWords:25,maxWords:50,points:["Morning activity","Breakfast or work/study","Afternoon activity","Evening activity","Bedtime"],phrases:["Am Morgen …","Um … Uhr …","Am Nachmittag …","Am Abend …","Dann gehe ich ins Bett."],sample:"Am Morgen stehe ich um sieben Uhr auf. Ich frühstücke und fahre zur Arbeit. Am Nachmittag lerne ich Deutsch. Am Abend esse ich mit meiner Familie. Um elf Uhr gehe ich ins Bett."},
    ],
  },
  A2: {
    email:[
      {id:"a2-informal-weekend",title:"Tell a friend about your weekend",emailType:"informal",instruction:"Write an email to a friend about your last weekend. Say what you did, who was with you and how you liked it. Ask about your friend's weekend.",minWords:50,maxWords:80,points:["Greeting and opening","Activities in the past","Who was with you","Your opinion or feeling","Ask a question and close"],phrases:["Liebe/r …,","Am Wochenende habe ich …","Danach sind wir …","Ich fand es …","Wie war dein Wochenende?"],sample:"Lieber Tom,\nam letzten Wochenende habe ich meine Freunde besucht. Am Samstag sind wir in die Stadt gegangen und haben zusammen gegessen. Das hat mir sehr gut gefallen. Am Sonntag bin ich zu Hause geblieben. Wie war dein Wochenende?\nViele Grüße\nSara"},
      {id:"a2-formal-course",title:"Write to a course teacher",emailType:"formal",instruction:"You cannot attend your German course tomorrow. Write to your teacher. Apologise, explain why and ask what homework you should do.",minWords:50,maxWords:80,points:["Formal greeting","Apology","Reason for absence","Ask about homework","Formal closing"],phrases:["Sehr geehrte Frau …,","Es tut mir leid, aber …","Leider kann ich …","Könnten Sie mir bitte sagen …?","Mit freundlichen Grüßen"],sample:"Sehr geehrte Frau Müller,\nes tut mir leid, aber ich kann morgen nicht zum Deutschkurs kommen, weil ich einen Arzttermin habe. Könnten Sie mir bitte sagen, welche Hausaufgaben wir machen sollen? Vielen Dank für Ihr Verständnis.\nMit freundlichen Grüßen\nSara"},
      {id:"a2-reply-flat",title:"Reply to an apartment advertisement",emailType:"formal",instruction:"You saw an advertisement for a room. Write an email to the landlord. Introduce yourself, ask about the rent and the location, and request a viewing appointment.",incomingEmail:"Zimmer in einer Wohngemeinschaft frei. 18 m², möbliert, ab 1. Dezember. Kontakt: Frau Becker.",minWords:50,maxWords:80,points:["Formal greeting and introduction","Say you are interested","Ask about rent and extra costs","Ask about location or transport","Request a viewing appointment"],phrases:["Sehr geehrte Frau Becker,","Ich habe Ihre Anzeige gelesen.","Wie hoch ist die Miete?","Könnte ich das Zimmer besichtigen?","Mit freundlichen Grüßen"],sample:"Sehr geehrte Frau Becker,\nich habe Ihre Anzeige gelesen und interessiere mich für das Zimmer. Wie hoch ist die monatliche Miete? Sind die Nebenkosten schon enthalten? Außerdem möchte ich gern wissen, ob es eine gute Busverbindung gibt. Wäre eine Besichtigung am Samstag möglich?\nMit freundlichen Grüßen\nSara"},
    ],
    everyday:[
      {id:"a2-complaint-shop",title:"Complain about a product",instruction:"You bought a phone, but it does not work properly. Write a short message to the shop. Explain the problem and say what solution you want.",minWords:50,maxWords:80,points:["Say when and where you bought it","Describe the problem","Explain what you tried","Request repair or replacement","Polite closing"],phrases:["Letzte Woche habe ich … gekauft.","Leider funktioniert … nicht.","Ich habe schon versucht …","Könnten Sie …?","Vielen Dank im Voraus."],sample:"Guten Tag,\nletzte Woche habe ich bei Ihnen ein Handy gekauft. Leider funktioniert der Akku nicht richtig und das Gerät schaltet sich oft aus. Ich habe es bereits vollständig aufgeladen, aber das Problem bleibt. Könnten Sie das Handy bitte reparieren oder umtauschen?\nMit freundlichen Grüßen\nSara"},
      {id:"a2-message-plan",title:"Make plans with a friend",instruction:"Write a message to a friend. Suggest an activity for the weekend, give a time and place, and ask whether your friend can come.",minWords:40,maxWords:70,points:["Greeting","Suggest an activity","Give time and place","Ask if the friend is available","Friendly closing"],phrases:["Hast du am Wochenende Zeit?","Wir könnten …","Wie wäre es um …?","Treffen wir uns …?","Schreib mir bitte."],sample:"Hallo Anna,\nhast du am Samstag Zeit? Wir könnten zusammen ins Schwimmbad gehen. Ich schlage vor, dass wir uns um 14 Uhr vor dem Eingang treffen. Passt dir das? Schreib mir bitte bald.\nLiebe Grüße\nSara"},
    ],
    topics:[
      {id:"a2-holiday",title:"Describe a holiday",instruction:"Write about a holiday or trip. Say where you went, how you travelled, what you did and what you liked most.",minWords:50,maxWords:80,points:["Destination","Travel and accommodation","Activities","What you liked","Overall opinion"],phrases:["Letztes Jahr bin ich … gefahren.","Die Reise war …","Dort habe ich …","Am besten hat mir … gefallen.","Ich würde gern wieder …"],sample:"Letzten Sommer bin ich mit meiner Familie nach Hyderabad gefahren. Wir sind mit dem Zug gereist und haben in einem Hotel gewohnt. Tagsüber haben wir Sehenswürdigkeiten besucht und lokale Spezialitäten probiert. Am besten hat mir das Essen gefallen. Die Reise war sehr interessant und ich möchte wieder dorthin fahren."},
      {id:"a2-my-town",title:"Describe your town",instruction:"Describe the place where you live. Write about transport, shops, places to visit and what you like or dislike.",minWords:50,maxWords:80,points:["Location","Transport","Important places","What you like","What could improve"],phrases:["Ich wohne in …","In meiner Stadt gibt es …","Man kann …","Mir gefällt besonders …","Es wäre besser, wenn …"],sample:"Ich wohne in einer kleinen Stadt. Es gibt hier viele Geschäfte, Schulen und einen schönen Park. Man kann mit dem Bus fahren, aber am Abend gibt es nur wenige Verbindungen. Mir gefällt besonders, dass die Menschen freundlich sind. Ich wünsche mir mehr Freizeitangebote für Jugendliche."},
    ],
  },
  B1: {
    email:[
      {id:"b1-informal-invitation",title:"Invite a friend and explain the plan",emailType:"informal",instruction:"Write an email to a friend who lives in another city. Invite them to visit you for a weekend. Describe what you could do together, suggest a date and ask for a reply.",minWords:80,maxWords:120,points:["Friendly opening","Invitation and suggested date","Activities and arrangements","Practical information","Ask for a reply and close"],phrases:["Ich wollte dich schon lange einladen.","Wie wäre es, wenn …?","Wir könnten …","Du kannst bei mir übernachten.","Ich freue mich auf deine Antwort."],sample:"Liebe Anna,\nich wollte dich schon lange einladen, mich in meiner Stadt zu besuchen. Wie wäre es mit dem ersten Wochenende im nächsten Monat? Wir könnten die Altstadt besichtigen, zusammen essen gehen und am Sonntag einen Ausflug machen. Du kannst gern bei mir übernachten. Sag mir bitte, ob der Termin für dich passt. Ich freue mich auf dich!\nLiebe Grüße\nSara"},
      {id:"b1-formal-complaint",title:"Make a formal complaint",emailType:"formal",instruction:"You attended a language course but the course did not meet the advertisement's promises. Write to the school. Explain what was disappointing, give examples and request a solution.",minWords:80,maxWords:120,points:["Formal greeting and reason for writing","Describe what was promised","Explain at least two problems","Say what you expect the school to do","Polite closing"],phrases:["Ich wende mich an Sie, weil …","In Ihrer Anzeige stand, dass …","Leider musste ich feststellen, dass …","Ich bitte Sie daher …","Ich freue mich auf Ihre Rückmeldung."],sample:"Sehr geehrte Damen und Herren,\nich wende mich an Sie, weil ich mit dem Deutschkurs, den ich im letzten Monat besucht habe, nicht zufrieden bin. In Ihrer Anzeige stand, dass der Kurs kleine Gruppen und intensive Sprechübungen bietet. Tatsächlich waren jedoch mehr als zwanzig Personen im Kurs, und wir hatten nur selten Gelegenheit zu sprechen. Außerdem fiel der Unterricht mehrmals ohne Ersatz aus. Ich bitte Sie deshalb um eine teilweise Rückerstattung oder um einen kostenlosen Ersatzkurs.\nMit freundlichen Grüßen\nSara"},
      {id:"b1-reply-workshop",title:"Reply to a workshop invitation",emailType:"informal",instruction:"A friend sent you an invitation to a weekend photography workshop. Reply to the email. Thank them, say whether you can attend, ask two questions and suggest meeting afterwards.",incomingEmail:"Hallo! Ich habe einen Fotografie-Workshop am Wochenende entdeckt. Er findet Samstag und Sonntag statt. Hast du Lust mitzukommen? Liebe Grüße, Mia",minWords:80,maxWords:120,points:["Thank your friend","Accept or decline with a reason","Ask two relevant questions","Suggest meeting or another plan","Friendly closing"],phrases:["Vielen Dank für deine Nachricht.","Das klingt wirklich interessant.","Ich würde gern wissen, ob …","Weißt du schon, …?","Danach könnten wir …"],sample:"Liebe Mia,\nvielen Dank für deine Nachricht und die Einladung. Der Workshop klingt wirklich interessant, und ich würde gern mitkommen. Weißt du schon, wie viel die Teilnahme kostet und ob man eine eigene Kamera mitbringen muss? Ich muss nur noch klären, ob ich am Samstagvormittag Zeit habe. Danach könnten wir zusammen etwas essen gehen. Ich freue mich auf deine Antwort!\nLiebe Grüße\nSara"},
    ],
    everyday:[
      {id:"b1-request-neighbour",title:"Write a polite request",instruction:"Your neighbour often plays loud music late at night. Write a polite message explaining the problem and asking them to reduce the noise. Suggest a reasonable solution.",minWords:80,maxWords:120,points:["Polite greeting","Describe the problem and its effect","Explain when it happens","Make a polite request","Suggest a solution and close"],phrases:["Ich möchte Sie freundlich darauf hinweisen, dass …","Leider kommt es häufig vor, dass …","Das ist für mich schwierig, weil …","Wären Sie so freundlich und …?","Vielen Dank für Ihr Verständnis."],sample:"Guten Tag,\nich möchte Sie freundlich darauf hinweisen, dass die Musik in Ihrer Wohnung in letzter Zeit häufig bis spät in die Nacht zu hören ist. Da ich früh aufstehen muss, fällt es mir dadurch schwer zu schlafen. Besonders unter der Woche wäre es hilfreich, wenn Sie die Musik ab 22 Uhr leiser stellen könnten. Ich hoffe, wir können eine gute Lösung finden. Vielen Dank für Ihr Verständnis.\nFreundliche Grüße"},
      {id:"b1-report-event",title:"Write a short event report",instruction:"Describe a local event you attended. Explain what happened, who took part, what went well and what could be improved.",minWords:80,maxWords:120,points:["Introduce the event","Describe activities","Mention participants","Evaluate what went well","Suggest an improvement"],phrases:["Am vergangenen Wochenende fand … statt.","Besonders interessant war …","Viele Besucher …","Gut gefallen hat mir …","Verbessert werden könnte …"],sample:"Am vergangenen Wochenende fand in unserem Stadtpark ein Kulturfest statt. Viele Familien und Jugendliche nahmen daran teil. Es gab Musik, traditionelle Tänze und verschiedene Essensstände. Besonders gut gefiel mir die Vielfalt der Aufführungen. Leider waren einige Bereiche schlecht ausgeschildert, sodass Besucher lange suchen mussten. Beim nächsten Mal sollte man mehr Hinweisschilder aufstellen. Insgesamt war es eine gelungene Veranstaltung."},
    ],
    topics:[
      {id:"b1-opinion-transport",title:"Should public transport be free?",instruction:"Write a forum post about whether public transport should be free. Introduce the topic, give your opinion, explain at least two reasons, include an example and finish with a conclusion.",minWords:80,maxWords:120,points:["Introduce the topic","State your opinion","Give two reasons","Give an example","Conclude"],phrases:["Heutzutage wird oft diskutiert, ob …","Meiner Meinung nach …","Ein weiterer Grund ist …","Zum Beispiel …","Zusammenfassend …"],sample:"Heutzutage wird oft diskutiert, ob öffentliche Verkehrsmittel kostenlos sein sollten. Meiner Meinung nach wäre das eine gute Idee, weil dadurch mehr Menschen Bus und Bahn nutzen würden. Das könnte den Verkehr und die Luftverschmutzung reduzieren. Außerdem würden Familien mit geringem Einkommen finanziell entlastet. Zum Beispiel könnten Schüler und Studierende einfacher zur Schule oder Universität fahren. Allerdings müsste der Staat die Kosten übernehmen. Zusammenfassend halte ich kostenlose oder günstigere Fahrkarten für sinnvoll."},
      {id:"b1-online-learning",title:"Online learning or classroom learning?",instruction:"Write a forum post comparing online learning with classroom learning. Discuss advantages and disadvantages and give your personal opinion with examples.",minWords:80,maxWords:120,points:["Introduce the topic","Advantage of online learning","Disadvantage of online learning","Compare with classroom learning","Personal conclusion"],phrases:["Ein Vorteil besteht darin, dass …","Andererseits …","Im Vergleich zum Präsenzunterricht …","Aus meiner Erfahrung …","Abschließend bin ich der Meinung, dass …"],sample:"Online-Lernen ist in den letzten Jahren immer beliebter geworden. Ein Vorteil besteht darin, dass man flexibel lernen und viel Zeit sparen kann. Andererseits fehlt häufig der persönliche Kontakt, und technische Probleme können den Unterricht stören. Im Klassenzimmer kann man direkt Fragen stellen und gemeinsam arbeiten. Aus meiner Erfahrung ist eine Kombination aus beiden Formen besonders sinnvoll. So kann man flexibel bleiben und trotzdem persönlichen Austausch haben."},
    ],
  },
  B2: {
    email:[
      {id:"b2-formal-complaint",title:"Formal complaint about a training programme",emailType:"formal",instruction:"You completed a professional training programme that did not meet the advertised standards. Write a formal letter to the organiser. Refer to the promises, explain the shortcomings, describe their consequences and request an appropriate response.",minWords:120,maxWords:180,points:["Formal opening and purpose","Refer precisely to advertised promises","Explain shortcomings with examples","Describe consequences","Request a reasonable solution and deadline","Formal closing"],phrases:["Hiermit möchte ich meine Unzufriedenheit zum Ausdruck bringen.","Entgegen den Angaben in Ihrer Ausschreibung …","Dies hatte zur Folge, dass …","Ich ersuche Sie daher um …","Für eine zeitnahe Rückmeldung wäre ich Ihnen dankbar."],sample:"Sehr geehrte Damen und Herren,\nhiermit möchte ich meine Unzufriedenheit mit dem Weiterbildungsseminar zum Ausdruck bringen, an dem ich in der vergangenen Woche teilgenommen habe. In Ihrer Ausschreibung wurden erfahrene Fachreferenten, praxisorientierte Übungen und ausführliche Unterlagen zugesichert. Leider wurden mehrere Einheiten kurzfristig abgesagt, während die angebotenen Übungen kaum Bezug zu den angekündigten Inhalten hatten. Dadurch konnte ich die erwarteten Kenntnisse nicht erwerben. Ich ersuche Sie daher um eine angemessene teilweise Rückerstattung oder die Möglichkeit, an einem gleichwertigen Ersatzseminar teilzunehmen. Für eine zeitnahe Rückmeldung wäre ich Ihnen dankbar.\nMit freundlichen Grüßen"},
      {id:"b2-informal-advice",title:"Give a friend advice about moving abroad",emailType:"informal",instruction:"A friend is considering moving abroad for work and asks for your advice. Write an email discussing opportunities and challenges, share relevant experience or examples, and offer practical suggestions.",minWords:120,maxWords:180,points:["Respond warmly to the message","Discuss potential benefits","Explain possible challenges","Give practical recommendations","Encourage and close"],phrases:["Ich kann gut nachvollziehen, dass …","Einerseits bietet sich die Möglichkeit …","Andererseits sollte man bedenken, dass …","Aus meiner Sicht wäre es sinnvoll …","Lass mich wissen, wie du dich entscheidest."],sample:"Liebe Alex,\nich kann gut nachvollziehen, dass du überlegst, für die Arbeit ins Ausland zu ziehen. Einerseits bietet sich dadurch die Chance, beruflich neue Erfahrungen zu sammeln und eine andere Kultur kennenzulernen. Andererseits sollte man bedenken, dass die Wohnungssuche, die Sprache und der Abstand zur Familie anfangs schwierig sein können. Aus meiner Sicht wäre es sinnvoll, zunächst die Lebenshaltungskosten und die beruflichen Perspektiven zu vergleichen. Außerdem könntest du vor dem Umzug einige Wochen vor Ort verbringen. Ich bin sicher, dass du eine gute Entscheidung treffen wirst. Lass mich wissen, wie es weitergeht!\nViele Grüße"},
    ],
    everyday:[
      {id:"b2-proposal",title:"Propose improvements at work",instruction:"Your workplace wants to improve communication between departments. Write a proposal to management. Describe current difficulties, suggest practical measures, explain their benefits and mention possible challenges.",minWords:120,maxWords:180,points:["State the purpose","Describe current problems","Suggest at least two measures","Explain expected benefits","Mention implementation challenges and conclude"],phrases:["Ziel dieses Vorschlags ist es, …","Derzeit besteht das Problem, dass …","Eine mögliche Maßnahme wäre …","Dadurch ließe sich erreichen, dass …","Bei der Umsetzung sollte jedoch berücksichtigt werden, dass …"],sample:"Ziel dieses Vorschlags ist es, die Zusammenarbeit zwischen den Abteilungen zu verbessern. Derzeit werden wichtige Informationen häufig verspätet weitergegeben, wodurch Aufgaben doppelt erledigt werden. Eine mögliche Maßnahme wäre die Einführung einer gemeinsamen digitalen Plattform. Zusätzlich könnten kurze monatliche Treffen stattfinden, bei denen laufende Projekte abgestimmt werden. Dadurch ließen sich Missverständnisse reduzieren und Arbeitsabläufe effizienter gestalten. Bei der Umsetzung sollte jedoch berücksichtigt werden, dass alle Mitarbeitenden eine kurze Einführung benötigen. Insgesamt könnten diese Maßnahmen die Kommunikation nachhaltig verbessern."},
      {id:"b2-summary",title:"Summarise and respond to a proposal",instruction:"A community group proposes replacing a public car park with a green space. Write a response summarising the proposal, discussing its advantages and disadvantages and recommending a balanced solution.",minWords:120,maxWords:180,points:["Introduce the proposal","Summarise its main idea","Discuss advantages","Discuss disadvantages","Give a balanced recommendation"],phrases:["Der Vorschlag sieht vor, dass …","Ein wesentlicher Vorteil wäre …","Kritisch anzumerken ist jedoch …","Um beide Interessen zu berücksichtigen …","Aus diesen Gründen empfehle ich …"],sample:"Der Vorschlag sieht vor, den bisherigen Parkplatz in eine öffentliche Grünfläche umzuwandeln. Ein wesentlicher Vorteil wäre die Verbesserung der Lebensqualität, da zusätzliche Bäume und Sitzmöglichkeiten entstehen könnten. Kritisch anzumerken ist jedoch, dass Anwohner und Geschäfte weiterhin ausreichend Parkmöglichkeiten benötigen. Um beide Interessen zu berücksichtigen, könnte ein Teil der Fläche begrünt werden, während einige Kurzzeitparkplätze erhalten bleiben. Ergänzend wäre eine bessere Anbindung an öffentliche Verkehrsmittel sinnvoll. Aus diesen Gründen empfehle ich eine schrittweise Umsetzung mit Beteiligung der Anwohner."},
    ],
    topics:[
      {id:"b2-remote-work",title:"The future of remote work",instruction:"Write a structured opinion text about the future of remote work. Discuss its impact on productivity, employees and employers, consider counterarguments and reach a reasoned conclusion.",minWords:120,maxWords:180,points:["Introduce the issue","Discuss benefits","Discuss drawbacks","Consider a counterargument","Give a reasoned conclusion"],phrases:["Die Frage, inwiefern …, gewinnt zunehmend an Bedeutung.","Befürworter führen an, dass …","Demgegenüber wird häufig eingewendet, …","Dabei darf nicht außer Acht gelassen werden, dass …","Insgesamt überwiegen für mich …"],sample:"Die Frage, inwiefern mobiles Arbeiten die Zukunft der Arbeitswelt prägen wird, gewinnt zunehmend an Bedeutung. Befürworter führen an, dass Beschäftigte dadurch Zeit sparen und Beruf und Privatleben besser vereinbaren können. Unternehmen profitieren möglicherweise von geringeren Büroflächenkosten. Demgegenüber wird häufig eingewendet, dass spontane Absprachen und der persönliche Austausch erschwert werden. Dabei darf nicht außer Acht gelassen werden, dass nicht jede Tätigkeit von zu Hause aus erledigt werden kann. Insgesamt überwiegen für mich die Vorteile, sofern klare Kommunikationsregeln bestehen und Mitarbeitende regelmäßig persönlichen Kontakt haben."},
      {id:"b2-city-tourism",title:"Tourism and quality of life in cities",instruction:"Write an argumentative text on whether cities should limit tourism to protect residents' quality of life. Present different perspectives, use examples and make a justified recommendation.",minWords:120,maxWords:180,points:["Frame the debate","Explain economic benefits","Explain pressure on residents and infrastructure","Weigh both sides","Make a justified recommendation"],phrases:["Einerseits ist zu berücksichtigen, dass …","Andererseits führt eine hohe Besucherzahl dazu, dass …","Ein Beispiel hierfür ist …","Entscheidend ist daher nicht, ob …, sondern wie …","Aus meiner Sicht sollte …"],sample:"Ob Städte den Tourismus stärker begrenzen sollten, wird zunehmend kontrovers diskutiert. Einerseits schafft der Tourismus Arbeitsplätze und stärkt lokale Unternehmen. Andererseits führt eine hohe Besucherzahl zu steigenden Mieten, überfüllten Verkehrsmitteln und Belastungen für öffentliche Räume. Ein Beispiel hierfür sind historische Stadtzentren, in denen Geschäfte für Einheimische zunehmend verschwinden. Entscheidend ist daher nicht, ob Tourismus grundsätzlich erwünscht ist, sondern wie er gestaltet wird. Aus meiner Sicht sollten Städte Besucherströme besser verteilen, Ferienwohnungen regulieren und Einnahmen gezielt in die Infrastruktur investieren."},
    ],
  },
};

const CATEGORY_INFO: {id: Category; title: string; description: string; icon: typeof PencilLine}[] = [
  {id:"free",title:"Free Writing",description:"Write about anything you like. The AI will review your own text.",icon:PencilLine},
  {id:"email",title:"Email Writing",description:"Practise formal, informal and reply emails.",icon:Mail},
  {id:"everyday",title:"Everyday Writing",description:"Notes, requests, complaints, forms and practical messages.",icon:MessageSquareText},
  {id:"topics",title:"Topics & Descriptions",description:"Describe experiences and express opinions at your level.",icon:BookOpenText},
];
const LANGUAGES = ["English", "German", "Telugu"] as const;
type ExplanationLanguage = typeof LANGUAGES[number];

export const Route = createFileRoute("/writing")({
  head: () => seo("Writing Academy", "German writing practice: free writing, emails, everyday messages and topic writing with AI feedback."),
  component: Page,
});

function countWords(value: string) { return value.trim() ? value.trim().split(/\s+/u).filter(Boolean).length : 0; }
function extractScore(value: string) {
  const match = value.match(/(?:score|rating|punkte|bewertung)[^\d]{0,24}(\d{1,2}(?:[.,]\d+)?)\s*(?:\/\s*10|out of 10)?/i);
  return match?.[1]?.replace(",", ".") ?? null;
}

function Page() {
  const { state, complete, isDone } = useProgress();
  const [level, setLevel] = useState<Level>((state.level as Level) || "A1");
  const [category, setCategory] = useState<Category>("free");
  const [taskIndex, setTaskIndex] = useState(0);
  const [language, setLanguage] = useState<ExplanationLanguage>("English");
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [hasEvaluated, setHasEvaluated] = useState(false);
  const [attempts, setAttempts] = useState<WritingAttempt[]>([]);

  const taskList = category === "free" ? [] : TASKS[level][category];
  const task = taskList.length ? taskList[taskIndex % taskList.length]! : null;
  const taskId = task ? `${level}-${category}-${task.id}` : `free-${level}`;
  const storageKey = `dm:writing:${level}:${category}:${task?.id ?? "free"}`;
  useEffect(() => {
    setText(localStorage.getItem(storageKey) || "");
    setFeedback("");
    setHasEvaluated(false);
    setAttempts([]);
  }, [storageKey]);
  useEffect(() => { localStorage.setItem(storageKey, text); }, [storageKey, text]);

  const words = countWords(text);
  const minWords = task?.minWords ?? (level === "A1" ? 25 : level === "A2" ? 50 : level === "B1" ? 80 : 120);
  const maxWords = task?.maxWords ?? (level === "A1" ? 100 : level === "A2" ? 150 : level === "B1" ? 250 : 350);
  const prompt = task
    ? `${task.instruction}\n\nRequired points:\n${task.points.map((p) => `- ${p}`).join("\n")}${task.incomingEmail ? `\n\nEmail you received:\n${task.incomingEmail}` : ""}\n\nWriting type: ${task.emailType ? `${task.emailType} email` : category}. Write ${minWords}–${maxWords} words. This is a practice task.`
    : `Free writing at CEFR ${level}. Choose your own topic and write a German text. Target: ${minWords}–${maxWords} words. Assess clarity, grammar, vocabulary, spelling and organization at this level.`;

  async function evaluate() {
    if (!text.trim()) { toast.error("Write your German text before submitting."); return; }
    if (words < minWords) { toast.error(`Please write at least ${minWords} words first.`); return; }
    setEvaluating(true);
    setFeedback("");
    try {
      const result = await evaluateGermanWriting({
        data: { level, explanationLanguage: language, task: prompt, answer: text, minimumWords: minWords },
      });
      setFeedback(result.feedback);
      setAttempts((current) => [...current, { text, feedback: result.feedback, score: extractScore(result.feedback) }]);
      setHasEvaluated(true);
      toast.success("Your writing has been evaluated.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(message.includes("rate limit") || message.includes("Rate limit")
        ? "The free AI service is busy. Please wait about 20 seconds and try again. Your draft is saved."
        : `Could not evaluate your writing: ${message}`);
    } finally { setEvaluating(false); }
  }

  function nextTask() {
    if (!taskList.length) return;
    setTaskIndex((current) => (current + 1) % taskList.length);
  }

  function markComplete() {
    if (!hasEvaluated) { toast.error("Please submit your writing for AI evaluation first."); return; }
    if (isDone("writing", taskId)) { toast.info("You have already completed this exercise."); return; }
    complete("writing", taskId, 20);
    toast.success("Writing practice completed! +20 XP");
  }

  return (
    <>
      <PageHeader title="Writing Academy" de="Schreiben" desc="Build confidence in German writing — from your own ideas to realistic emails and exam-style texts." module="/writing" />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORY_INFO.map(({id,title,description,icon:Icon}) => (
          <button key={id} onClick={() => { setCategory(id); setTaskIndex(0); }} className={cn("rounded-2xl border p-4 text-left transition hover:border-primary/60",category===id?"border-primary bg-primary/5 ring-2 ring-primary/15":"bg-card")}>
            <Icon className="mb-3 h-5 w-5 text-primary" />
            <span className="block font-semibold">{title}</span>
            <span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="font-semibold">Practice settings</h2>
          <label className="mt-4 block text-sm font-medium">German level</label>
          <div className="mt-2 grid grid-cols-4 gap-1">{(["A1","A2","B1","B2"] as Level[]).map((item)=><button key={item} onClick={()=>{setLevel(item);setTaskIndex(0);}} className={cn("rounded-lg border px-2 py-2 text-sm font-semibold",level===item?"border-primary bg-primary text-primary-foreground":"hover:bg-muted")}>{item}</button>)}</div>
          <label className="mt-4 block text-sm font-medium">Feedback language</label>
          <select value={language} onChange={(e)=>setLanguage(e.target.value as ExplanationLanguage)} className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm">{LANGUAGES.map((item)=><option key={item}>{item}</option>)}</select>
          {task && <>
            <div className="mt-5 flex items-center justify-between"><h3 className="font-semibold">Choose an exercise</h3><span className="text-xs text-muted-foreground">{taskIndex+1}/{taskList.length}</span></div>
            <div className="mt-2 space-y-2">{taskList.map((item,index)=><button key={item.id} onClick={()=>setTaskIndex(index)} className={cn("w-full rounded-xl border p-3 text-left text-sm",taskIndex===index?"border-primary bg-primary/5":"hover:bg-muted")}><span className="font-medium">{item.title}</span><span className="mt-1 block text-xs text-muted-foreground">{item.minWords}–{item.maxWords} words{item.emailType?` · ${item.emailType} email`:""}</span></button>)}</div>
            <Btn variant="outline" className="mt-3 w-full" onClick={nextTask}><RefreshCw className="h-4 w-4"/> Try another task</Btn>
          </>}
          {!task && <p className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">Write about any topic you choose. Your draft is saved automatically.</p>}
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{level} · {CATEGORY_INFO.find((c)=>c.id===category)?.title}</p><h2 className="mt-1 text-xl font-bold">{task?.title ?? "Write freely in German"}</h2></div>
            {task?.emailType && <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold capitalize">{task.emailType} email</span>}
          </div>
          <p className="mt-3 text-sm leading-6">{task?.instruction ?? "Choose your own topic. You can write about your day, family, work, studies, travel, hobbies or any subject you want to practise."}</p>
          {task?.incomingEmail && <div className="mt-4 rounded-xl border bg-muted/40 p-4"><p className="text-xs font-semibold uppercase text-muted-foreground">Email you received · Ausgangs-E-Mail</p><p className="mt-2 whitespace-pre-line text-sm leading-6">{task.incomingEmail}</p></div>}
          {task && <div className="mt-4 rounded-xl bg-muted/60 p-3 text-sm"><p className="font-semibold">Your task checklist</p><p className="mt-1 text-xs text-muted-foreground">Write {minWords}–{maxWords} words and cover these points:</p><ul className="mt-2 grid gap-1 sm:grid-cols-2">{task.points.map((point)=><li key={point} className="text-xs">• {point}</li>)}</ul></div>}
          <textarea value={text} onChange={(e)=>{setText(e.target.value);setFeedback("");setHasEvaluated(false);}} rows={12} placeholder="Schreiben Sie hier auf Deutsch …" className="mt-4 w-full rounded-xl border bg-background p-3 leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs"><span className={cn(words<minWords?"text-destructive":"text-success","font-semibold")}>{words} / {minWords}–{maxWords} words</span><span className="inline-flex items-center gap-1 text-muted-foreground"><Save className="h-3.5 w-3.5"/> Draft auto-saved on this device</span></div>
          <ProgressBar value={Math.min(100,(words/minWords)*100)} className="mt-2" />
          <div className="mt-4 flex flex-wrap gap-2"><Btn onClick={evaluate} disabled={evaluating || !text.trim()}><Sparkles className="h-4 w-4"/>{evaluating?"Evaluating…":"Evaluate my writing"}</Btn><Btn variant="ghost" onClick={()=>{setText("");setFeedback("");setHasEvaluated(false);}}><RefreshCw className="h-4 w-4"/> Clear draft</Btn>{hasEvaluated && <Btn variant="outline" onClick={markComplete}><CheckCircle2 className="h-4 w-4"/> Complete · +20 XP</Btn>}</div>
          {evaluating && <p className="mt-3 text-sm text-muted-foreground">The AI is checking your task completion, grammar, vocabulary, spelling and sentence structure. Please keep this page open.</p>}
          {feedback && <section className="mt-6 rounded-xl border p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary"/><h3 className="font-semibold">Your AI writing evaluation</h3></div><div className="prose prose-sm max-w-none dark:prose-invert prose-table:block prose-table:overflow-x-auto"><ReactMarkdown remarkPlugins={[remarkGfm]}>{feedback}</ReactMarkdown></div>
            <div className="mt-5 rounded-xl bg-primary/5 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">Ready to improve?</p><p className="mt-1 text-sm text-muted-foreground">Use the feedback above, write a new version and compare your attempts.</p></div><Btn variant="outline" onClick={() => { setText(""); setFeedback(""); setHasEvaluated(false); toast.info("Your previous attempt is saved below. Write your improved version now."); }}><PencilLine className="h-4 w-4"/> Write again</Btn></div></div>
          </section>}
          {attempts.length > 0 && <Card className="mt-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">Your improvement history</h3><p className="text-xs text-muted-foreground">Your attempts for this exercise on this device</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold">{attempts.length} {attempts.length === 1 ? "attempt" : "attempts"}</span></div><div className="mt-3 grid gap-3 sm:grid-cols-2">{attempts.map((attempt,index)=><div key={`${index}-${attempt.text.length}`} className="rounded-xl border p-3"><div className="flex items-center justify-between gap-2"><p className="font-semibold">Attempt {index+1}</p>{attempt.score && <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold">{attempt.score}/10</span>}</div><p className="mt-2 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{attempt.text}</p><details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-primary">View feedback</summary><div className="prose prose-sm mt-2 max-w-none dark:prose-invert"><ReactMarkdown remarkPlugins={[remarkGfm]}>{attempt.feedback}</ReactMarkdown></div></details></div>)}</div></Card>}
        </Card>

        {task && <Card className="lg:col-span-3"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Useful phrases · Redemittel</h3><span className="text-xs text-muted-foreground">Tap a phrase to insert it</span></div><div className="mt-3 flex flex-wrap gap-2">{task.phrases.map((phrase)=><button key={phrase} onClick={()=>setText((current)=>`${current}${current&&!current.endsWith(" ")?" ":""}${phrase}`)} className="rounded-full bg-secondary px-3 py-2 text-sm hover:bg-accent">{phrase}</button>)}</div><details className="mt-4 rounded-xl border p-3"><summary className="cursor-pointer text-sm font-semibold">Show a sample answer · Musterlösung</summary><p className="mt-3 whitespace-pre-line text-sm leading-6">{task.sample}</p></details></Card>}
      </div>
    </>
  );
}
