// The quote email the shop sends after a request (outils/devis.html), in the customer's language. It holds what
// the law asks for before a distance sale (docs/quote-request-brief.md, checklist A): who sells, each item with its
// known defects to accept, the two totals (delivered, or collected at the shop), delivery, how to accept (each total with
// its own sentence, which says it commits to pay: CDE art. VI.46 §2), payment, withdrawal with the model form, the
// legal guarantee, complaints. Being an email, it is the "durable medium" the law asks for. The sale is concluded by the
// shop's confirmation, not by the acceptance, so nobody pays for a piece sold in the meantime: no bank details here.
// Pure function, tested by quote/compose.test.mjs. Client-facing texts: no em-dash (HTDev rule).

const SITE = "https://ateliersauvageheusy.be";
const FONT = "font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#292524";
const SMALL = "font-size:13px;line-height:1.5;color:#57534e";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const eur = (n, lang) => `${new Intl.NumberFormat(lang === "en" ? "en-IE" : `${lang}-BE`, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)} €`;
const page = (origin, lang, path) => `${origin}${lang === "fr" ? "" : `/${lang}`}${path}`;

export const TEXTS = {
  fr: {
    colon: " : ",
    quote: ["« ", " »"],
    subject: (nums) => `Votre devis Atelier Sauvage : n° ${nums}`,
    hello: (n) => (n ? `Bonjour ${n},` : "Bonjour,"),
    intro: (place) => `Merci pour votre demande. Voici notre devis${place ? `, avec la livraison à cette adresse : ${place}` : ""}.`,
    no: "n°",
    dims: "Dimensions",
    condition: "État",
    defects: "Défauts connus",
    items: "Objets",
    delivery: "Livraison",
    totalDelivery: "Total avec la livraison",
    totalPickup: "Total avec retrait au magasin",
    vat: "TVA comprise",
    deliveryBy: { us: "Nous livrons nous-mêmes", carrier: "Livraison par un transporteur" },
    deliveryWhen: (d) => `, au plus tard ${d} jours après la réception de votre paiement.`,
    pickup: (n) => `Vous pouvez aussi venir chercher ${n ? "les objets" : "l'objet"} au magasin, sans frais de livraison : Chaussée de Theux 59, 4802 Verviers, pendant nos heures d'ouverture.`,
    risk: (n) => `Jusqu'à ce que vous ${n ? "les ayez reçus, les objets voyagent" : "l'ayez reçu, l'objet voyage"} à nos risques, sauf si vous faites appel vous-même à un transporteur.`,
    available: (n) => n
      ? "Les objets restent en vente jusqu'à ce que nous vous confirmions la vente : si l'un d'eux est vendu entre-temps, nous vous prévenons et pouvons vous envoyer un nouveau devis pour les autres."
      : "L'objet reste en vente jusqu'à ce que nous vous confirmions la vente : s'il est vendu entre-temps, nous vous prévenons.",
    acceptTitle: "Pour accepter",
    accept: "Répondez à cet e-mail en écrivant :",
    acceptDelivery: (sum) => `J'accepte ce devis avec la livraison et je m'engage à payer ${sum}.`,
    acceptPickup: (sum, n) => `J'accepte ce devis, je viens chercher ${n ? "les objets" : "l'objet"} au magasin et je m'engage à payer ${sum}.`,
    orPickup: "ou, si vous venez au magasin :",
    acceptDefects: "J'accepte les défauts connus décrits ci-dessus.",
    acceptDefectsLead: "Ajoutez, sur une ligne à part :",
    after: (n) => `Nous vérifions alors que ${n ? "les objets sont toujours disponibles" : "l'objet est toujours disponible"} et vous confirmons la vente par e-mail, avec la facture. La vente est conclue à ce moment-là : jusque-là, ni vous ni nous ne sommes engagés.`,
    payTitle: "Paiement",
    pay: "Par virement bancaire, une fois la vente confirmée : nos coordonnées bancaires accompagnent la confirmation. Attendez-la avant de payer.",
    withdrawTitle: "Droit de rétractation",
    consumer: "Si vous achetez comme consommateur (pour un usage privé), vous avez les droits suivants.",
    // Belgian CDE Book VI, Annex 1 (standard information on withdrawal), filled in: instructions (1)(b) or (1)(c),
    // (2), (3) (online function, law of 19 July 2026), (4), (5)(a) send back, (5)(b) return cost, (5)(c).
    // Keep in step with _includes/conditions/fr.html.
    model: ({ several, online, returnCost }) => [
      "Vous avez le droit de vous rétracter du présent contrat sans donner de motif dans un délai de quatorze jours.",
      `Le délai de rétractation expire 14 jours après le jour où vous-même, ou un tiers autre que le transporteur et désigné par vous, prend physiquement possession ${several ? "du dernier bien" : "du bien"}.`,
      `Pour exercer le droit de rétractation, vous devez nous notifier (HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, +32 495 29 22 25, ateliersauvageheusy@gmail.com) votre décision de rétractation du présent contrat au moyen d'une déclaration dénuée d'ambiguïté (par exemple, lettre envoyée par la poste ou courrier électronique). Vous pouvez utiliser le modèle de formulaire de rétractation mais ce n'est pas obligatoire. Vous pouvez également exercer votre droit de rétractation en ligne sur ${online}. Si vous utilisez cette fonctionnalité en ligne, nous vous enverrons, immédiatement, un accusé de réception de la rétractation sur un support durable (par exemple, par courriel), y compris son contenu ainsi que la date et l'heure de sa soumission.`,
      "Pour que le délai de rétractation soit respecté, il suffit que vous transmettiez votre communication relative à l'exercice du droit de rétractation avant l'expiration du délai de rétractation.",
      "## Effets de la rétractation",
      "En cas de rétractation de votre part du présent contrat, nous vous rembourserons tous les paiements reçus de vous, y compris les frais de livraison (à l'exception des frais supplémentaires découlant du fait que vous avez choisi, le cas échéant, un mode de livraison autre que le mode moins coûteux de livraison standard proposé par nous) sans retard excessif et, en tout état de cause, au plus tard quatorze jours à compter du jour où nous sommes informés de votre décision de rétractation du présent contrat. Nous procéderons au remboursement en utilisant le même moyen de paiement que celui que vous aurez utilisé pour la transaction initiale, sauf si vous convenez expressément d'un moyen différent; en tout état de cause, ce remboursement n'occasionnera pas de frais pour vous. Nous pouvons différer le remboursement jusqu'à ce que nous ayons reçu le bien ou jusqu'à ce que vous ayez fourni une preuve d'expédition du bien, la date retenue étant celle du premier de ces faits.",
      "Vous devrez renvoyer ou rendre le bien, à nous-mêmes, sans retard excessif et, en tout état de cause, au plus tard 14 jours après que vous nous aurez communiqué votre décision de rétractation du présent contrat. Ce délai est réputé respecté si vous renvoyez le bien avant l'expiration du délai de quatorze jours.",
      returnCost === 0
        ? "Nous prendrons en charge les frais de renvoi du bien."
        : `Vous devrez prendre en charge les frais directs de renvoi du bien.${returnCost != null ? ` Ces frais sont estimés à un maximum d'environ ${returnCost} EUR.` : ""}`,
      "Votre responsabilité n'est engagée qu'à l'égard de la dépréciation du bien résultant de manipulations autres que celles nécessaires pour établir la nature, les caractéristiques et le bon fonctionnement de ce bien.",
    ],
    withdrawMore: (link) => `Tous les détails : ${link}`,
    formTitle: "Formulaire de rétractation",
    form: [
      "(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat)",
      "À l'attention de HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, ateliersauvageheusy@gmail.com :",
      "Je/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*)/pour la prestation de service (*) ci-dessous",
      "Commandé le (*)/reçu le (*)",
      "Nom du (des) consommateur(s)",
      "Adresse du (des) consommateur(s)",
      "Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier)",
      "Date",
      "(*) Biffez la mention inutile.",
    ],
    guaranteeTitle: "Garantie légale",
    guarantee: (n, defects, link, notice) => `Si vous achetez comme consommateur, ${n ? "ces objets bénéficient" : "cet objet bénéficie"} de la garantie légale de conformité de 2 ans : si un défaut était déjà là quand vous avez reçu l'objet, même sans se voir, et qu'il apparaît dans les 2 ans, nous en sommes responsables. Un défaut qui apparaît dans ce délai est présumé avoir été là dès la livraison, sauf preuve contraire, ou si ce n'est pas compatible avec la nature de l'objet ou du défaut, compte tenu notamment de son caractère d'occasion.${defects ? " Les défauts connus décrits ci-dessus, si vous les acceptez, ne sont pas couverts." : ""} La notice officielle de l'Union européenne sur cette garantie : ${notice}. Plus d'informations : ${link}`,
    noticeLabel: "à lire ici (PDF)",
    law: "Cette vente est soumise au droit belge. Si vous habitez dans un autre pays, vous gardez aussi la protection des règles impératives de ce pays.",
    complaintTitle: "Une question, un problème",
    complaint: "Répondez simplement à cet e-mail ou appelez-nous au +32 495 29 22 25. Si nous ne trouvons pas de solution ensemble, vous pouvez vous adresser gratuitement au Service de médiation pour le consommateur, boulevard du Roi Albert II 8 boîte 1, 1000 Bruxelles (mediationconsommateur.be).",
    bye: "À bientôt,",
    seller: "Vendeur",
    shop: "Magasin",
    ref: "Référence de la demande",
    linkLabel: "ateliersauvageheusy.be/livraison-retours",
    onlineLabel: "ateliersauvageheusy.be/retractation",
  },
  en: {
    colon: ": ",
    quote: ["“", "”"],
    subject: (nums) => `Your Atelier Sauvage quote: no. ${nums}`,
    hello: (n) => (n ? `Hello ${n},` : "Hello,"),
    intro: (place) => `Thank you for your request. Here is our quote${place ? `, with delivery to this address: ${place}` : ""}.`,
    no: "no.",
    dims: "Dimensions",
    condition: "Condition",
    defects: "Known defects",
    items: "Items",
    delivery: "Delivery",
    totalDelivery: "Total with delivery",
    totalPickup: "Total if collected from the shop",
    vat: "VAT included",
    deliveryBy: { us: "We deliver ourselves", carrier: "Delivery by a carrier" },
    deliveryWhen: (d) => `, no later than ${d} days after we receive your payment.`,
    pickup: (n) => `You can also collect the ${n ? "items" : "item"} from the shop, with no delivery charge: Chaussée de Theux 59, 4802 Verviers, during our opening hours.`,
    risk: (n) => `Until you have received ${n ? "them, the items travel" : "it, the item travels"} at our risk, unless you hire a carrier yourself.`,
    available: (n) => n
      ? "The items stay on sale until we confirm the sale to you: if one of them is sold in the meantime, we will let you know and can send you a new quote for the others."
      : "The item stays on sale until we confirm the sale to you: if it is sold in the meantime, we will let you know.",
    acceptTitle: "To accept",
    accept: "Reply to this email with:",
    acceptDelivery: (sum) => `I accept this quote with delivery and agree to pay ${sum}.`,
    acceptPickup: (sum, n) => `I accept this quote, I will collect the ${n ? "items" : "item"} from the shop and agree to pay ${sum}.`,
    orPickup: "or, if you are coming to the shop:",
    acceptDefects: "I accept the known defects described above.",
    acceptDefectsLead: "Add, on a separate line:",
    after: (n) => `We will then check that the ${n ? "items are" : "item is"} still available and confirm the sale by email, with the invoice. The sale is concluded at that moment: until then, neither you nor we are bound.`,
    payTitle: "Payment",
    pay: "By bank transfer, once the sale is confirmed: our bank details come with the confirmation. Please wait for it before paying.",
    withdrawTitle: "Right of withdrawal",
    consumer: "If you buy as a consumer (for private use), you have the following rights.",
    // Directive 2011/83/EU, Annex I(A) (model instructions on withdrawal), filled in as in French.
    // Keep in step with _includes/conditions/en.html.
    model: ({ several, online, returnCost }) => [
      "You have the right to withdraw from this contract within 14 days without giving any reason.",
      `The withdrawal period will expire after 14 days from the day on which you acquire, or a third party other than the carrier and indicated by you acquires, physical possession of ${several ? "the last good" : "the goods"}.`,
      `To exercise the right of withdrawal, you must inform us (HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, Belgium, +32 495 29 22 25, ateliersauvageheusy@gmail.com) of your decision to withdraw from this contract by an unequivocal statement (e.g. a letter sent by post or email). You may use the attached model withdrawal form, but it is not obligatory. You can also exercise your right of withdrawal online at ${online}. If you use this online feature, we will send you an acknowledgement of receipt of the withdrawal on a durable medium (e.g. by email), including its content and the date and time of its submission, without undue delay.`,
      "To meet the withdrawal deadline, it is sufficient for you to send your communication concerning your exercise of the right of withdrawal before the withdrawal period has expired.",
      "## Effects of withdrawal",
      "If you withdraw from this contract, we shall reimburse to you all payments received from you, including the costs of delivery (with the exception of the supplementary costs resulting from your choice of a type of delivery other than the least expensive type of standard delivery offered by us), without undue delay and in any event not later than 14 days from the day on which we are informed about your decision to withdraw from this contract. We will carry out such reimbursement using the same means of payment as you used for the initial transaction, unless you have expressly agreed otherwise; in any event, you will not incur any fees as a result of such reimbursement. We may withhold reimbursement until we have received the goods back or you have supplied evidence of having sent back the goods, whichever is the earliest.",
      "You shall send back the goods or hand them over to us, without undue delay and in any event not later than 14 days from the day on which you communicate your withdrawal from this contract to us. The deadline is met if you send back the goods before the period of 14 days has expired.",
      returnCost === 0
        ? "We will bear the cost of returning the goods."
        : `You will have to bear the direct cost of returning the goods.${returnCost != null ? ` The cost is estimated at a maximum of approximately ${returnCost} EUR.` : ""}`,
      "You are only liable for any diminished value of the goods resulting from the handling other than what is necessary to establish the nature, characteristics and functioning of the goods.",
    ],
    withdrawMore: (link) => `All the details: ${link}`,
    formTitle: "Withdrawal form",
    form: [
      "(complete and return this form only if you wish to withdraw from the contract)",
      "To HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, Belgium, ateliersauvageheusy@gmail.com:",
      "I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*)/for the provision of the following service (*),",
      "Ordered on (*)/received on (*),",
      "Name of consumer(s),",
      "Address of consumer(s),",
      "Signature of consumer(s) (only if this form is notified on paper),",
      "Date",
      "(*) Delete as appropriate.",
    ],
    guaranteeTitle: "Legal guarantee",
    guarantee: (n, defects, link, notice) => `If you buy as a consumer, ${n ? "these items come" : "this item comes"} with the 2-year legal guarantee of conformity: if a defect was already there when you received the item, even if it could not be seen, and it appears within 2 years, we are liable for it. A defect that appears within that time is presumed to have been there from delivery, unless proven otherwise, or unless that is incompatible with the nature of the item or of the defect, taking into account in particular that the item is second-hand.${defects ? " The known defects described above, if you accept them, are not covered." : ""} The official European Union notice on this guarantee: ${notice}. More information: ${link}`,
    noticeLabel: "read it here (PDF)",
    law: "Belgian law applies to this sale. If you live in another country, you also keep the protection of that country's mandatory rules.",
    complaintTitle: "A question, a problem",
    complaint: "Simply reply to this email or call us on +32 495 29 22 25. If we cannot find a solution together, you can turn to the Belgian Consumer Mediation Service, free of charge, Boulevard du Roi Albert II 8 box 1, 1000 Brussels (consumerombudsman.be).",
    bye: "Best wishes,",
    seller: "Seller",
    shop: "Shop",
    ref: "Request reference",
    linkLabel: "ateliersauvageheusy.be/en/livraison-retours",
    onlineLabel: "ateliersauvageheusy.be/en/retractation",
  },
  nl: {
    colon: ": ",
    quote: ["“", "”"],
    subject: (nums) => `Je offerte van Atelier Sauvage: nr. ${nums}`,
    hello: (n) => (n ? `Hallo ${n},` : "Hallo,"),
    intro: (place) => `Bedankt voor je aanvraag. Hier is onze offerte${place ? `, met levering op dit adres: ${place}` : ""}.`,
    no: "nr.",
    dims: "Afmetingen",
    condition: "Staat",
    defects: "Bekende gebreken",
    items: "Objecten",
    delivery: "Levering",
    totalDelivery: "Totaal met levering",
    totalPickup: "Totaal bij afhaling in de winkel",
    vat: "btw inbegrepen",
    deliveryBy: { us: "We leveren zelf", carrier: "Levering door een vervoerder" },
    deliveryWhen: (d) => `, uiterlijk ${d} dagen nadat we je betaling ontvangen.`,
    pickup: (n) => `Je kunt ${n ? "de objecten" : "het object"} ook in de winkel komen ophalen, zonder leveringskosten: Chaussée de Theux 59, 4802 Verviers, tijdens onze openingsuren.`,
    risk: (n) => `Tot je ${n ? "ze hebt ontvangen, reizen de objecten" : "het hebt ontvangen, reist het object"} op ons risico, behalve als je zelf een vervoerder inschakelt.`,
    available: (n) => n
      ? "De objecten blijven te koop tot we je de verkoop bevestigen: wordt er intussen een verkocht, dan laten we het je weten en kunnen we je een nieuwe offerte voor de andere sturen."
      : "Het object blijft te koop tot we je de verkoop bevestigen: wordt het intussen verkocht, dan laten we het je weten.",
    acceptTitle: "Akkoord gaan",
    accept: "Antwoord op deze e-mail met:",
    acceptDelivery: (sum) => `Ik ga akkoord met deze offerte met levering en verbind me ertoe ${sum} te betalen.`,
    acceptPickup: (sum, n) => `Ik ga akkoord met deze offerte, kom ${n ? "de objecten" : "het object"} in de winkel ophalen en verbind me ertoe ${sum} te betalen.`,
    orPickup: "of, als je naar de winkel komt:",
    acceptDefects: "Ik aanvaard de hierboven beschreven bekende gebreken.",
    acceptDefectsLead: "Voeg op een aparte regel toe:",
    after: (n) => `We kijken dan na of ${n ? "de objecten nog beschikbaar zijn" : "het object nog beschikbaar is"} en bevestigen je de verkoop per e-mail, met de factuur. Op dat moment is de verkoop gesloten: tot dan zijn jij noch wij gebonden.`,
    payTitle: "Betaling",
    pay: "Per overschrijving, zodra de verkoop bevestigd is: je krijgt onze bankgegevens samen met de bevestiging. Wacht daarop voor je betaalt.",
    withdrawTitle: "Herroepingsrecht",
    consumer: "Als je als consument koopt (voor privégebruik), heb je de volgende rechten.",
    // Belgian WER Boek VI, Bijlage 1 (modelinstructies voor herroeping), filled in as in French.
    // Keep in step with _includes/conditions/nl.html.
    model: ({ several, online, returnCost }) => [
      "U heeft het recht om binnen een termijn van 14 dagen zonder opgave van redenen de overeenkomst te herroepen.",
      `De herroepingstermijn verstrijkt 14 dagen na de dag waarop u of een door u aangewezen derde, die niet de vervoerder is, ${several ? "het laatste goed" : "het goed"} fysiek in bezit krijgt.`,
      `Om het herroepingsrecht uit te oefenen, moet u ons (HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, België, +32 495 29 22 25, ateliersauvageheusy@gmail.com) via een ondubbelzinnige verklaring (bijvoorbeeld schriftelijk per post of e-mail) op de hoogte stellen van uw beslissing de overeenkomst te herroepen. U kunt hiervoor gebruikmaken van het bijgevoegde modelformulier voor herroeping, maar bent hiertoe niet verplicht. U kunt uw herroepingsrecht ook online uitoefenen op ${online}. Indien u deze onlinefunctie gebruikt, sturen wij u onverwijld een ontvangstbevestiging van de herroeping op een duurzame gegevensdrager (bv. per e-mail), met vermelding van de inhoud en de datum en het tijdstip van indiening daarvan.`,
      "Om de herroepingstermijn na te leven volstaat het om uw mededeling betreffende uw uitoefening van het herroepingsrecht te verzenden voordat de herroepingstermijn is verstreken.",
      "## Gevolgen van de herroeping",
      "Als u de overeenkomst herroept, ontvangt u alle betalingen die u tot op dat moment heeft gedaan, inclusief leveringskosten (met uitzondering van eventuele extra kosten ten gevolge van uw keuze voor een andere wijze van levering dan de door ons geboden goedkoopste standaard levering) onverwijld en in ieder geval niet later dan 14 dagen nadat wij op de hoogte zijn gesteld van uw beslissing de overeenkomst te herroepen, van ons terug. Wij betalen u terug met hetzelfde betaalmiddel als waarmee u de oorspronkelijke transactie heeft verricht, tenzij u uitdrukkelijk anderszins heeft ingestemd; in ieder geval zullen u voor zulke terugbetaling geen kosten in rekening worden gebracht. Wij mogen wachten met terugbetaling tot wij de goederen hebben teruggekregen, of u heeft aangetoond dat u de goederen heeft teruggezonden, al naar gelang welk tijdstip eerst valt.",
      "U dient de goederen onverwijld, doch in ieder geval niet later dan 14 dagen na de dag waarop u het besluit de overeenkomst te herroepen aan ons heeft medegedeeld, aan ons terug te zenden of te overhandigen. U bent op tijd als u de goederen terugstuurt voordat de termijn van 14 dagen is verstreken.",
      returnCost === 0
        ? "Wij zullen de kosten van het terugzenden van de goederen voor onze rekening nemen."
        : `De directe kosten van het terugzenden van de goederen komen voor uw rekening.${returnCost != null ? ` De kosten worden geraamd op een maximum van ongeveer ${returnCost} EUR.` : ""}`,
      "U bent alleen aansprakelijk voor de waardevermindering van de goederen die het gevolg is van het gebruik van de goederen, dat verder gaat dan nodig is om de aard, de kenmerken en de werking van de goederen vast te stellen.",
    ],
    withdrawMore: (link) => `Alle details: ${link}`,
    formTitle: "Modelformulier voor herroeping",
    form: [
      "(dit formulier alleen invullen en terugzenden als u de overeenkomst wilt herroepen)",
      "Aan HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, België, ateliersauvageheusy@gmail.com:",
      "Ik/Wij (*) deel/delen (*) u hierbij mede dat ik/wij (*) onze overeenkomst betreffende de verkoop van de volgende goederen/levering van de volgende dienst (*) herroep/herroepen (*)",
      "Besteld op (*)/Ontvangen op (*)",
      "Naam/Namen consument(en)",
      "Adres consument(en)",
      "Handtekening van consument(en) (alleen wanneer dit formulier op papier wordt ingediend)",
      "Datum",
      "(*) Doorhalen wat niet van toepassing is.",
    ],
    guaranteeTitle: "Wettelijke garantie",
    guarantee: (n, defects, link, notice) => `Als je als consument koopt, ${n ? "hebben deze objecten" : "heeft dit object"} de wettelijke conformiteitsgarantie van 2 jaar: was een gebrek er al toen je het object ontving, ook al was het niet te zien, en komt het binnen 2 jaar aan het licht, dan staan wij ervoor in. Een gebrek dat binnen die termijn aan het licht komt, wordt vermoed er al bij de levering te zijn geweest, behoudens tegenbewijs, of tenzij dat onverenigbaar is met de aard van het object of van het gebrek, onder meer omdat het object tweedehands is.${defects ? " De hierboven beschreven bekende gebreken vallen er niet onder als je ze aanvaardt." : ""} De officiële kennisgeving van de Europese Unie over deze garantie: ${notice}. Meer informatie: ${link}`,
    noticeLabel: "hier te lezen (pdf)",
    law: "Op deze verkoop is het Belgische recht van toepassing. Woon je in een ander land, dan behoud je ook de bescherming van de dwingende regels van dat land.",
    complaintTitle: "Een vraag, een probleem",
    complaint: "Antwoord gewoon op deze e-mail of bel ons op +32 495 29 22 25. Vinden we samen geen oplossing, dan kun je gratis terecht bij de Consumentenombudsdienst, Koning Albert II-laan 8 bus 1, 1000 Brussel (consumentenombudsdienst.be).",
    bye: "Tot binnenkort,",
    seller: "Verkoper",
    shop: "Winkel",
    ref: "Referentie van de aanvraag",
    linkLabel: "ateliersauvageheusy.be/nl/livraison-retours",
    onlineLabel: "ateliersauvageheusy.be/nl/retractation",
  },
  de: {
    colon: ": ",
    quote: ["„", "“"],
    subject: (nums) => `Ihr Angebot vom Atelier Sauvage: Nr. ${nums}`,
    hello: (n) => (n ? `Guten Tag ${n},` : "Guten Tag,"),
    intro: (place) => `Vielen Dank für Ihre Anfrage. Hier ist unser Angebot${place ? `, mit Lieferung an diese Adresse: ${place}` : ""}.`,
    no: "Nr.",
    dims: "Maße",
    condition: "Zustand",
    defects: "Bekannte Mängel",
    items: "Objekte",
    delivery: "Lieferung",
    totalDelivery: "Gesamtbetrag mit Lieferung",
    totalPickup: "Gesamtbetrag bei Abholung im Laden",
    vat: "inkl. MwSt.",
    deliveryBy: { us: "Wir liefern selbst", carrier: "Lieferung durch eine Spedition" },
    deliveryWhen: (d) => `, spätestens ${d} Tage nach Eingang Ihrer Zahlung.`,
    pickup: (n) => `Sie können ${n ? "die Objekte" : "das Objekt"} auch im Laden abholen, ohne Lieferkosten: Chaussée de Theux 59, 4802 Verviers, zu unseren Öffnungszeiten.`,
    risk: (n) => `Bis Sie ${n ? "sie erhalten haben, reisen die Objekte" : "es erhalten haben, reist das Objekt"} auf unsere Gefahr, außer wenn Sie selbst eine Spedition beauftragen.`,
    available: (n) => n
      ? "Die Objekte bleiben zum Verkauf, bis wir Ihnen den Kauf bestätigen: Wird eines davon inzwischen verkauft, sagen wir Ihnen Bescheid und können Ihnen ein neues Angebot für die anderen senden."
      : "Das Objekt bleibt zum Verkauf, bis wir Ihnen den Kauf bestätigen: Wird es inzwischen verkauft, sagen wir Ihnen Bescheid.",
    acceptTitle: "Annahme",
    accept: "Antworten Sie auf diese E-Mail mit:",
    acceptDelivery: (sum) => `Ich nehme dieses Angebot mit Lieferung an und verpflichte mich, ${sum} zu zahlen.`,
    acceptPickup: (sum, n) => `Ich nehme dieses Angebot an, hole ${n ? "die Objekte" : "das Objekt"} im Laden ab und verpflichte mich, ${sum} zu zahlen.`,
    orPickup: "oder, wenn Sie in den Laden kommen:",
    acceptDefects: "Ich akzeptiere die oben beschriebenen bekannten Mängel.",
    acceptDefectsLead: "Fügen Sie in einer eigenen Zeile hinzu:",
    after: (n) => `Wir prüfen dann, ob ${n ? "die Objekte noch verfügbar sind" : "das Objekt noch verfügbar ist"}, und bestätigen Ihnen den Kauf per E-Mail mit der Rechnung. In diesem Moment ist der Kauf geschlossen: Bis dahin sind weder Sie noch wir gebunden.`,
    payTitle: "Zahlung",
    pay: "Per Überweisung, sobald der Kauf bestätigt ist: Unsere Bankverbindung erhalten Sie mit der Bestätigung. Bitte warten Sie darauf, bevor Sie zahlen.",
    withdrawTitle: "Widerrufsrecht",
    consumer: "Wenn Sie als Verbraucher kaufen (für private Zwecke), haben Sie die folgenden Rechte.",
    // Directive 2011/83/EU, Anhang I(A) (Muster-Widerrufsbelehrung), filled in as in French.
    // Keep in step with _includes/conditions/de.html.
    model: ({ several, online, returnCost }) => [
      "Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.",
      `Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, ${several ? "die letzte Ware" : "die Waren"} in Besitz genommen haben bzw. hat.`,
      `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, Belgien, +32 495 29 22 25, ateliersauvageheusy@gmail.com) mittels einer eindeutigen Erklärung (z. B. mit der Post versandter Brief oder E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Sie können Ihr Widerrufsrecht auch online unter ${online} ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) unverzüglich eine Eingangsbestätigung mit Informationen zum Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.`,
      "Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.",
      "## Folgen des Widerrufs",
      "Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet. Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem, welches der frühere Zeitpunkt ist.",
      "Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von vierzehn Tagen absenden.",
      returnCost === 0
        ? "Wir tragen die Kosten der Rücksendung der Waren."
        : `Sie tragen die unmittelbaren Kosten der Rücksendung der Waren.${returnCost != null ? ` Die Kosten werden auf höchstens etwa ${returnCost} EUR geschätzt.` : ""}`,
      "Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.",
    ],
    withdrawMore: (link) => `Alle Einzelheiten: ${link}`,
    formTitle: "Muster-Widerrufsformular",
    form: [
      "(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück)",
      "An HAMAPA SRL (Atelier Sauvage), Chaussée de Theux 59, 4802 Verviers, Belgien, ateliersauvageheusy@gmail.com:",
      "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)",
      "Bestellt am (*)/erhalten am (*)",
      "Name des/der Verbraucher(s)",
      "Anschrift des/der Verbraucher(s)",
      "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)",
      "Datum",
      "(*) Unzutreffendes streichen.",
    ],
    guaranteeTitle: "Gesetzliche Gewährleistung",
    guarantee: (n, defects, link, notice) => `Wenn Sie als Verbraucher kaufen, ${n ? "gilt für diese Objekte" : "gilt für dieses Objekt"} die gesetzliche Gewährleistung von 2 Jahren: War ein Mangel schon da, als Sie das Objekt erhalten haben, auch wenn er nicht zu sehen war, und zeigt er sich innerhalb von 2 Jahren, haften wir dafür. Bei einem Mangel, der sich in dieser Zeit zeigt, wird vermutet, dass er schon bei der Lieferung da war, außer das Gegenteil wird bewiesen oder dies ist mit der Art des Objekts oder des Mangels unvereinbar, insbesondere weil das Objekt gebraucht ist.${defects ? " Die oben beschriebenen bekannten Mängel sind davon ausgenommen, wenn Sie sie akzeptieren." : ""} Die offizielle Mitteilung der Europäischen Union über diese Gewährleistung: ${notice}. Mehr Informationen: ${link}`,
    noticeLabel: "hier lesen (PDF)",
    law: "Für diesen Kauf gilt belgisches Recht. Wenn Sie in einem anderen Land wohnen, behalten Sie auch den Schutz der zwingenden Vorschriften dieses Landes.",
    complaintTitle: "Eine Frage, ein Problem",
    complaint: "Antworten Sie einfach auf diese E-Mail oder rufen Sie uns an: +32 495 29 22 25. Finden wir gemeinsam keine Lösung, können Sie sich kostenlos an den belgischen Ombudsdienst für Verbraucher wenden, Boulevard du Roi Albert II 8 Bte 1, 1000 Brüssel (ombudsdienstverbraucher.be).",
    bye: "Bis bald,",
    seller: "Verkäufer",
    shop: "Laden",
    ref: "Referenz der Anfrage",
    linkLabel: "ateliersauvageheusy.be/de/livraison-retours",
    onlineLabel: "ateliersauvageheusy.be/de/retractation",
  },
};

/**
 * data: { lang, name, place, ref, items: [{ number, description, sold, price, dims, condition, defects: [] }],
 *         delivery: { price, by: "us"|"carrier", days, returnCost }, company: {...}, origin }
 * Returns { subject, html, text, total, totalPickup, warnings }. A quote with warnings lacks something the law asks
 * for: the tool does not let it be copied.
 */
export function composeQuote(data) {
  const lang = TEXTS[data.lang] ? data.lang : "fr";
  const t = TEXTS[lang];
  const origin = data.origin && /^https?:\/\//.test(data.origin) ? data.origin : SITE;
  const items = (data.items || []).filter((i) => i.number);
  const d = data.delivery || {};
  const c = data.company || {};
  const warnings = [];

  const itemsTotal = items.reduce((s, i) => s + (Number(i.price) || 0), 0);
  const deliveryPrice = Number(d.price) || 0;
  const total = itemsTotal + deliveryPrice;
  const several = items.length > 1;
  const anyDefects = items.some((i) => i.defects && i.defects.length);
  // Return cost in the model's "... EUR" form: 0 means the shop pays it, empty means not estimated yet.
  const returnCost = d.returnCost == null ? null : Number(d.returnCost) === 0 ? 0 : new Intl.NumberFormat(lang === "en" ? "en-IE" : `${lang}-BE`, { maximumFractionDigits: 2 }).format(Number(d.returnCost));

  if (!items.length) warnings.push("Ajoute au moins un objet.");
  items.forEach((i) => {
    if (!i.description) warnings.push(`N° ${i.number} : pas dans le catalogue.`);
    if (i.sold) warnings.push(`N° ${i.number} est marqué vendu.`);
    if (!i.price) warnings.push(`N° ${i.number} : pas de prix.`);
  });
  if (d.price == null) warnings.push("Indique le prix de la livraison (0 si elle est offerte).");
  if (!d.days) warnings.push("Indique le délai de livraison.");
  if (d.returnCost == null) warnings.push("Indique les frais de retour estimés.");
  const conditionsUrl = page(origin, lang, "/livraison-retours/");
  const onlineUrl = page(origin, lang, "/retractation/");
  const noticeUrl = `${origin}/assets/legal/garantie-legale-${lang}.pdf`;
  const acceptDelivery = t.acceptDelivery(eur(total, lang));
  const acceptPickup = t.acceptPickup(eur(itemsTotal, lang), several);
  const quoted = (x) => t.quote[0] + x + t.quote[1];
  const itemUrl = (n) => page(origin, lang, `/catalogue/${encodeURIComponent(n)}/`);
  const a = (href, label) => `<a href="${esc(href)}" style="color:#292524">${esc(label)}</a>`;
  const nums = items.map((i) => i.number).join(", ");

  // ── HTML ──
  const h = [];
  const p_ = (s, style = "") => h.push(`<p style="margin:0 0 12px;${style}">${s}</p>`);
  const title = (s) => h.push(`<p style="margin:20px 0 6px;font-weight:bold">${esc(s)}</p>`);

  p_(esc(t.hello(data.name)));
  p_(esc(t.intro(data.place)));

  const rows = items
    .map((i) => {
      const details = [
        i.dims ? `${esc(t.dims)}${t.colon}${esc(i.dims)}` : "",
        i.condition ? `${esc(t.condition)}${t.colon}${esc(i.condition)}` : "",
        i.defects && i.defects.length
          ? `${esc(t.defects)}${t.colon.trimEnd()}<ul style="margin:2px 0 0;padding-left:18px">${i.defects.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
          : "",
      ].filter(Boolean).map((x) => `<div style="${SMALL}">${x}</div>`).join("");
      return `<tr><td style="padding:8px 16px 8px 0;vertical-align:top">${a(itemUrl(i.number), i.description || `${t.no} ${i.number}`)} <span style="color:#78716c">(${esc(t.no)} ${esc(i.number)})</span>${details}</td><td style="padding:8px 0;vertical-align:top;text-align:right;white-space:nowrap">${esc(eur(Number(i.price) || 0, lang))}</td></tr>`;
    })
    .join("");
  h.push(`<table style="border-collapse:collapse;width:100%;max-width:640px;${FONT}">${rows}
<tr><td style="padding:8px 16px 8px 0;border-top:1px solid #d6d3d1">${esc(t.delivery)}</td><td style="padding:8px 0;border-top:1px solid #d6d3d1;text-align:right;white-space:nowrap">${esc(eur(deliveryPrice, lang))}</td></tr>
<tr><td style="padding:8px 16px 8px 0;font-weight:bold">${esc(t.totalDelivery)} <span style="font-weight:normal;color:#78716c">(${esc(t.vat)})</span></td><td style="padding:8px 0;text-align:right;white-space:nowrap;font-weight:bold">${esc(eur(total, lang))}</td></tr>
<tr><td style="padding:0 16px 8px 0">${esc(t.totalPickup)} <span style="color:#78716c">(${esc(t.vat)})</span></td><td style="padding:0 0 8px;text-align:right;white-space:nowrap">${esc(eur(itemsTotal, lang))}</td></tr>
</table>`);

  title(t.delivery);
  p_(esc((t.deliveryBy[d.by] || t.deliveryBy.us) + (d.days ? t.deliveryWhen(d.days) : ".")) + " " + esc(t.risk(several)));
  p_(esc(t.pickup(several)));
  p_(esc(t.available(several)));

  title(t.acceptTitle);
  p_(`${esc(t.accept)} <b>${esc(quoted(acceptDelivery))}</b>`);
  p_(`${esc(t.orPickup)} <b>${esc(quoted(acceptPickup))}</b>`);
  if (anyDefects) p_(`${esc(t.acceptDefectsLead)} <b>${esc(quoted(t.acceptDefects))}</b>`);
  p_(esc(t.after(several)));

  title(t.payTitle);
  p_(esc(t.pay));

  title(t.withdrawTitle);
  p_(esc(t.consumer));
  const model = t.model({ several, online: "\u0000ONLINE\u0000", returnCost });
  model.forEach((x) => {
    if (x.startsWith("## ")) h.push(`<p style="margin:12px 0 6px;font-style:italic">${esc(x.slice(3))}</p>`);
    else p_(esc(x).replace("\u0000ONLINE\u0000", a(onlineUrl, t.onlineLabel)));
  });
  p_(t.withdrawMore(a(`${conditionsUrl}#retractation`, t.linkLabel)));

  title(t.guaranteeTitle);
  p_(t.guarantee(several, anyDefects, a(`${conditionsUrl}#garantie`, t.linkLabel), a(noticeUrl, t.noticeLabel)));

  title(t.complaintTitle);
  p_(esc(t.complaint));
  p_(esc(t.law));

  p_(`${esc(t.bye)}<br>Atelier Sauvage`, "margin-top:20px");

  const sellerLine = [c.legal_name, c.seat, c.number, c.register].filter(Boolean).join(" · ");
  const shopLine = [c.shop_name, c.shop_address, c.phone, c.email].filter(Boolean).join(" · ");
  h.push(`<p style="margin:20px 0 0;${SMALL}">${esc(t.seller)}${t.colon}${esc(sellerLine)}<br>${esc(t.shop)}${t.colon}${esc(shopLine)}${data.ref ? `<br>${esc(t.ref)}${t.colon}${esc(data.ref)}` : ""}</p>`);

  h.push(`<div style="margin:24px 0 0;padding:12px 16px;border:1px solid #d6d3d1;${SMALL}"><p style="margin:0 0 6px;font-weight:bold">${esc(t.formTitle)}</p>${t.form.map((x) => `<p style="margin:0 0 4px">${esc(x)}</p>`).join("")}</div>`);

  const html = `<div style="${FONT}">${h.join("\n")}</div>`;

  // ── plain text ──
  const tx = [];
  tx.push(t.hello(data.name), "", t.intro(data.place), "");
  items.forEach((i) => {
    tx.push(`- ${i.description || ""} (${t.no} ${i.number}): ${eur(Number(i.price) || 0, lang)}`);
    tx.push(`  ${itemUrl(i.number)}`);
    if (i.dims) tx.push(`  ${t.dims}: ${i.dims}`);
    if (i.condition) tx.push(`  ${t.condition}: ${i.condition}`);
    if (i.defects && i.defects.length) tx.push(`  ${t.defects}:`, ...i.defects.map((x) => `   * ${x}`));
  });
  tx.push(`${t.delivery}: ${eur(deliveryPrice, lang)}`, `${t.totalDelivery} (${t.vat}): ${eur(total, lang)}`, `${t.totalPickup} (${t.vat}): ${eur(itemsTotal, lang)}`, "");
  tx.push(t.delivery.toUpperCase(), (t.deliveryBy[d.by] || t.deliveryBy.us) + (d.days ? t.deliveryWhen(d.days) : ".") + " " + t.risk(several), t.pickup(several), t.available(several), "");
  tx.push(t.acceptTitle.toUpperCase(), `${t.accept} ${quoted(acceptDelivery)}`, `${t.orPickup} ${quoted(acceptPickup)}`);
  if (anyDefects) tx.push(`${t.acceptDefectsLead} ${quoted(t.acceptDefects)}`);
  tx.push(t.after(several), "", t.payTitle.toUpperCase(), t.pay);
  tx.push("", t.withdrawTitle.toUpperCase(), t.consumer, ...model.map((x) => (x.startsWith("## ") ? x.slice(3) : x.replace("\u0000ONLINE\u0000", onlineUrl))), t.withdrawMore(`${conditionsUrl}#retractation`), "");
  tx.push(t.guaranteeTitle.toUpperCase(), t.guarantee(several, anyDefects, `${conditionsUrl}#garantie`, noticeUrl), "");
  tx.push(t.complaintTitle.toUpperCase(), t.complaint, t.law, "", t.bye, "Atelier Sauvage", "");
  tx.push(`${t.seller}: ${sellerLine}`, `${t.shop}: ${shopLine}`, ...(data.ref ? [`${t.ref}: ${data.ref}`] : []), "");
  tx.push(t.formTitle.toUpperCase(), ...t.form);
  const text = tx.join("\n");

  return { subject: t.subject(nums), html, text, total, totalPickup: itemsTotal, warnings };
}
