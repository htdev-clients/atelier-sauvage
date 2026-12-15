// The quote email the shop sends after a request (outils/devis.html), in the customer's language. It holds what
// the law asks for before a distance sale (docs/quote-request-brief.md, checklist A): who sells, each item with its
// known defects to accept, the total, delivery (and pickup), payment, withdrawal with the model form, the legal
// guarantee, complaints, and how to accept. Being an email, it is the "durable medium" the law asks for.
// Pure function, tested by quote/compose.test.mjs. Client-facing texts: no em-dash (HTDev rule).

import { formatIban } from "./payment.mjs";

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
    intro: (place) => `Merci pour votre demande. Voici notre devis${place ? `, avec la livraison à ${place}` : ""}.`,
    no: "n°",
    dims: "Dimensions",
    condition: "État",
    defects: "Défauts connus",
    items: "Objets",
    delivery: "Livraison",
    total: "Total à payer",
    vat: "TVA comprise",
    deliveryBy: { us: "Nous livrons nous-mêmes", carrier: "Livraison par un transporteur" },
    deliveryWhen: (d) => `, au plus tard ${d} jours après la réception de votre paiement.`,
    pickup: "Vous pouvez aussi venir chercher l'objet au magasin, sans frais de livraison : Chaussée de Theux 59, 4802 Verviers, pendant nos heures d'ouverture.",
    risk: "Jusqu'à ce que vous l'ayez reçu, l'objet voyage à nos risques.",
    available: "Les objets restent en vente jusqu'à votre accord : si l'un d'eux est vendu entre-temps, nous vous prévenons et ce devis tombe pour lui.",
    acceptTitle: "Pour accepter",
    accept: "Répondez à cet e-mail en écrivant :",
    acceptQuote: "J'accepte ce devis.",
    acceptDefects: "J'accepte les défauts connus décrits ci-dessus.",
    acceptDefectsLead: "et, sur une ligne à part :",
    after: "Nous vous confirmons alors la vente par e-mail, avec la facture, et organisons la livraison dès réception du paiement.",
    payTitle: "Paiement par virement",
    payHolder: "Bénéficiaire",
    payAmount: "Montant",
    payComm: "Communication structurée",
    payQr: "Ou scannez ce QR code avec l'application de votre banque :",
    payNoIban: "Nos coordonnées bancaires vous seront envoyées avec la confirmation.",
    withdrawTitle: "Droit de rétractation",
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
    guarantee: (link) => `Comme tout achat d'un consommateur, ces objets bénéficient de la garantie légale de conformité de 2 ans : nous répondons de tout défaut qui existait à la livraison et apparaît dans les 2 ans, à l'exception des défauts connus que vous avez acceptés ci-dessus. Plus d'informations : ${link}`,
    complaintTitle: "Une question, un problème",
    complaint: "Répondez simplement à cet e-mail ou appelez-nous au +32 495 29 22 25. Si nous ne trouvons pas de solution ensemble, vous pouvez vous adresser au Service de médiation pour le consommateur, boulevard du Roi Albert II 8 boîte 1, 1000 Bruxelles (mediationconsommateur.be).",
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
    intro: (place) => `Thank you for your request. Here is our quote${place ? `, with delivery to ${place}` : ""}.`,
    no: "no.",
    dims: "Dimensions",
    condition: "Condition",
    defects: "Known defects",
    items: "Items",
    delivery: "Delivery",
    total: "Total to pay",
    vat: "VAT included",
    deliveryBy: { us: "We deliver ourselves", carrier: "Delivery by a carrier" },
    deliveryWhen: (d) => `, no later than ${d} days after we receive your payment.`,
    pickup: "You can also collect the item from the shop, with no delivery charge: Chaussée de Theux 59, 4802 Verviers, during our opening hours.",
    risk: "Until you have received it, the item travels at our risk.",
    available: "The items stay on sale until you accept: if one of them is sold in the meantime, we will let you know and this quote lapses for it.",
    acceptTitle: "To accept",
    accept: "Reply to this email with:",
    acceptQuote: "I accept this quote.",
    acceptDefects: "I accept the known defects described above.",
    acceptDefectsLead: "and, on a separate line:",
    after: "We will then confirm the sale by email, with the invoice, and arrange delivery as soon as we receive your payment.",
    payTitle: "Payment by bank transfer",
    payHolder: "Beneficiary",
    payAmount: "Amount",
    payComm: "Structured reference",
    payQr: "Or scan this QR code with your banking app:",
    payNoIban: "Our bank details will be sent to you with the confirmation.",
    withdrawTitle: "Right of withdrawal",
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
    guarantee: (link) => `Like any consumer purchase, these items come with the 2-year legal guarantee of conformity: we are liable for any defect that existed at delivery and appears within 2 years, except the known defects you accepted above. More information: ${link}`,
    complaintTitle: "A question, a problem",
    complaint: "Simply reply to this email or call us on +32 495 29 22 25. If we cannot find a solution together, you can turn to the Belgian Consumer Mediation Service, Boulevard du Roi Albert II 8 box 1, 1000 Brussels (consumerombudsman.be).",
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
    intro: (place) => `Bedankt voor je aanvraag. Hier is onze offerte${place ? `, met levering naar ${place}` : ""}.`,
    no: "nr.",
    dims: "Afmetingen",
    condition: "Staat",
    defects: "Bekende gebreken",
    items: "Objecten",
    delivery: "Levering",
    total: "Totaal te betalen",
    vat: "btw inbegrepen",
    deliveryBy: { us: "We leveren zelf", carrier: "Levering door een vervoerder" },
    deliveryWhen: (d) => `, uiterlijk ${d} dagen nadat we je betaling ontvangen.`,
    pickup: "Je kunt het object ook in de winkel komen ophalen, zonder leveringskosten: Chaussée de Theux 59, 4802 Verviers, tijdens onze openingsuren.",
    risk: "Tot je het hebt ontvangen, reist het object op ons risico.",
    available: "De objecten blijven te koop tot je akkoord gaat: wordt er intussen een verkocht, dan laten we het je weten en vervalt deze offerte voor dat object.",
    acceptTitle: "Akkoord gaan",
    accept: "Antwoord op deze e-mail met:",
    acceptQuote: "Ik ga akkoord met deze offerte.",
    acceptDefects: "Ik aanvaard de hierboven beschreven bekende gebreken.",
    acceptDefectsLead: "en, op een aparte regel:",
    after: "We bevestigen de verkoop dan per e-mail, met de factuur, en regelen de levering zodra we je betaling ontvangen.",
    payTitle: "Betaling per overschrijving",
    payHolder: "Begunstigde",
    payAmount: "Bedrag",
    payComm: "Gestructureerde mededeling",
    payQr: "Of scan deze QR-code met de app van je bank:",
    payNoIban: "Onze bankgegevens sturen we je met de bevestiging.",
    withdrawTitle: "Herroepingsrecht",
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
    guarantee: (link) => `Zoals elke aankoop door een consument hebben deze objecten de wettelijke conformiteitsgarantie van 2 jaar: we staan in voor elk gebrek dat bij de levering bestond en binnen 2 jaar aan het licht komt, behalve de bekende gebreken die je hierboven hebt aanvaard. Meer informatie: ${link}`,
    complaintTitle: "Een vraag, een probleem",
    complaint: "Antwoord gewoon op deze e-mail of bel ons op +32 495 29 22 25. Vinden we samen geen oplossing, dan kun je terecht bij de Consumentenombudsdienst, Koning Albert II-laan 8 bus 1, 1000 Brussel (consumentenombudsdienst.be).",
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
    intro: (place) => `Vielen Dank für Ihre Anfrage. Hier ist unser Angebot${place ? `, mit Lieferung nach ${place}` : ""}.`,
    no: "Nr.",
    dims: "Maße",
    condition: "Zustand",
    defects: "Bekannte Mängel",
    items: "Objekte",
    delivery: "Lieferung",
    total: "Zu zahlender Betrag",
    vat: "inkl. MwSt.",
    deliveryBy: { us: "Wir liefern selbst", carrier: "Lieferung durch eine Spedition" },
    deliveryWhen: (d) => `, spätestens ${d} Tage nach Eingang Ihrer Zahlung.`,
    pickup: "Sie können das Objekt auch im Laden abholen, ohne Lieferkosten: Chaussée de Theux 59, 4802 Verviers, zu unseren Öffnungszeiten.",
    risk: "Bis Sie es erhalten haben, reist das Objekt auf unsere Gefahr.",
    available: "Die Objekte bleiben bis zu Ihrer Zusage zum Verkauf: Wird eines davon inzwischen verkauft, sagen wir Ihnen Bescheid, und dieses Angebot entfällt dafür.",
    acceptTitle: "Annahme",
    accept: "Antworten Sie auf diese E-Mail mit:",
    acceptQuote: "Ich nehme dieses Angebot an.",
    acceptDefects: "Ich akzeptiere die oben beschriebenen bekannten Mängel.",
    acceptDefectsLead: "und, in einer eigenen Zeile:",
    after: "Wir bestätigen Ihnen dann den Kauf per E-Mail mit der Rechnung und organisieren die Lieferung, sobald Ihre Zahlung eingegangen ist.",
    payTitle: "Zahlung per Überweisung",
    payHolder: "Empfänger",
    payAmount: "Betrag",
    payComm: "Strukturierte Mitteilung",
    payQr: "Oder scannen Sie diesen QR-Code mit Ihrer Banking-App:",
    payNoIban: "Unsere Bankverbindung erhalten Sie mit der Bestätigung.",
    withdrawTitle: "Widerrufsrecht",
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
    guarantee: (link) => `Wie jeder Kauf eines Verbrauchers unterliegen diese Objekte der gesetzlichen Gewährleistung von 2 Jahren: Wir haften für jeden Mangel, der bei der Lieferung bestand und innerhalb von 2 Jahren auftritt, außer den bekannten Mängeln, die Sie oben akzeptiert haben. Mehr Informationen: ${link}`,
    complaintTitle: "Eine Frage, ein Problem",
    complaint: "Antworten Sie einfach auf diese E-Mail oder rufen Sie uns an: +32 495 29 22 25. Finden wir gemeinsam keine Lösung, können Sie sich an den belgischen Ombudsdienst für Verbraucher wenden, Boulevard du Roi Albert II 8 Bte 1, 1000 Brüssel (ombudsdienstverbraucher.be).",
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
 *         delivery: { price, by: "us"|"carrier", days, returnCost }, payment: { holder, iban, bic },
 *         company: {...}, comm: { digits, formatted }, origin }
 * Returns { subject, html, htmlForCopy, text, total, warnings }. html has an empty [data-qr-spot] the tool fills
 * with the QR image for the preview; htmlForCopy has a note there instead (Gmail drops pasted embedded images).
 */
export function composeQuote(data) {
  const lang = TEXTS[data.lang] ? data.lang : "fr";
  const t = TEXTS[lang];
  const origin = data.origin && /^https?:\/\//.test(data.origin) ? data.origin : SITE;
  const items = (data.items || []).filter((i) => i.number);
  const d = data.delivery || {};
  const p = data.payment || {};
  const c = data.company || {};
  const warnings = [];

  const itemsTotal = items.reduce((s, i) => s + (Number(i.price) || 0), 0);
  const deliveryPrice = Number(d.price) || 0;
  const total = itemsTotal + deliveryPrice;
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
  let iban = "";
  try {
    iban = p.iban ? formatIban(p.iban) : "";
  } catch (e) {
    warnings.push("L'IBAN des coordonnées bancaires n'est pas valide.");
  }

  const conditionsUrl = page(origin, lang, "/livraison-retours/");
  const onlineUrl = page(origin, lang, "/retractation/");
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
<tr><td style="padding:8px 16px 8px 0;font-weight:bold">${esc(t.total)} <span style="font-weight:normal;color:#78716c">(${esc(t.vat)})</span></td><td style="padding:8px 0;text-align:right;white-space:nowrap;font-weight:bold">${esc(eur(total, lang))}</td></tr>
</table>`);

  title(t.delivery);
  p_(esc((t.deliveryBy[d.by] || t.deliveryBy.us) + (d.days ? t.deliveryWhen(d.days) : ".")) + " " + esc(t.risk));
  p_(esc(t.pickup));
  p_(esc(t.available));

  title(t.acceptTitle);
  p_(`${esc(t.accept)} <b>${esc(t.quote[0] + t.acceptQuote + t.quote[1])}</b>${anyDefects ? ` ${esc(t.acceptDefectsLead)} <b>${esc(t.quote[0] + t.acceptDefects + t.quote[1])}</b>` : ""}`);
  p_(esc(t.after));

  title(t.payTitle);
  if (iban && p.holder) {
    h.push(`<table style="border-collapse:collapse;${FONT}">
<tr><td style="padding:2px 16px 2px 0;color:#78716c">${esc(t.payHolder)}</td><td>${esc(p.holder)}</td></tr>
<tr><td style="padding:2px 16px 2px 0;color:#78716c">IBAN</td><td>${esc(iban)}</td></tr>
${p.bic ? `<tr><td style="padding:2px 16px 2px 0;color:#78716c">BIC</td><td>${esc(p.bic)}</td></tr>` : ""}
<tr><td style="padding:2px 16px 2px 0;color:#78716c">${esc(t.payAmount)}</td><td><b>${esc(eur(total, lang))}</b></td></tr>
<tr><td style="padding:2px 16px 2px 0;color:#78716c">${esc(t.payComm)}</td><td><b>${esc(data.comm?.formatted || "")}</b></td></tr>
</table>`);
    p_(esc(t.payQr), "margin-top:12px");
    h.push(`<div data-qr-spot style="margin:0 0 12px"></div>`);
  } else {
    p_(esc(t.payNoIban));
  }

  title(t.withdrawTitle);
  const model = t.model({ several: items.length > 1, online: "\u0000ONLINE\u0000", returnCost });
  model.forEach((x) => {
    if (x.startsWith("## ")) h.push(`<p style="margin:12px 0 6px;font-style:italic">${esc(x.slice(3))}</p>`);
    else p_(esc(x).replace("\u0000ONLINE\u0000", a(onlineUrl, t.onlineLabel)));
  });
  p_(t.withdrawMore(a(`${conditionsUrl}#retractation`, t.linkLabel)));

  title(t.guaranteeTitle);
  p_(t.guarantee(a(`${conditionsUrl}#garantie`, t.linkLabel)));

  title(t.complaintTitle);
  p_(esc(t.complaint));

  p_(`${esc(t.bye)}<br>Atelier Sauvage`, "margin-top:20px");

  const sellerLine = [c.legal_name, c.seat, c.number, c.register].filter(Boolean).join(" · ");
  const shopLine = [c.shop_name, c.shop_address, c.phone, c.email].filter(Boolean).join(" · ");
  h.push(`<p style="margin:20px 0 0;${SMALL}">${esc(t.seller)}${t.colon}${esc(sellerLine)}<br>${esc(t.shop)}${t.colon}${esc(shopLine)}${data.ref ? `<br>${esc(t.ref)}${t.colon}${esc(data.ref)}` : ""}</p>`);

  h.push(`<div style="margin:24px 0 0;padding:12px 16px;border:1px solid #d6d3d1;${SMALL}"><p style="margin:0 0 6px;font-weight:bold">${esc(t.formTitle)}</p>${t.form.map((x) => `<p style="margin:0 0 4px">${esc(x)}</p>`).join("")}</div>`);

  const html = `<div style="${FONT}">${h.join("\n")}</div>`;
  const htmlForCopy = html.replace(`<div data-qr-spot style="margin:0 0 12px"></div>`, `<p style="margin:0 0 12px;color:#b91c1c">[QR code]</p>`);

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
  tx.push(`${t.delivery}: ${eur(deliveryPrice, lang)}`, `${t.total} (${t.vat}): ${eur(total, lang)}`, "");
  tx.push(t.delivery.toUpperCase(), (t.deliveryBy[d.by] || t.deliveryBy.us) + (d.days ? t.deliveryWhen(d.days) : ".") + " " + t.risk, t.pickup, t.available, "");
  tx.push(t.acceptTitle.toUpperCase(), `${t.accept} ${t.quote[0]}${t.acceptQuote}${t.quote[1]}${anyDefects ? ` ${t.acceptDefectsLead} ${t.quote[0]}${t.acceptDefects}${t.quote[1]}` : ""}`, t.after, "");
  tx.push(t.payTitle.toUpperCase());
  if (iban && p.holder) {
    tx.push(`${t.payHolder}: ${p.holder}`, `IBAN: ${iban}`, ...(p.bic ? [`BIC: ${p.bic}`] : []), `${t.payAmount}: ${eur(total, lang)}`, `${t.payComm}: ${data.comm?.formatted || ""}`);
  } else tx.push(t.payNoIban);
  tx.push("", t.withdrawTitle.toUpperCase(), ...model.map((x) => (x.startsWith("## ") ? x.slice(3) : x.replace("\u0000ONLINE\u0000", onlineUrl))), t.withdrawMore(`${conditionsUrl}#retractation`), "");
  tx.push(t.guaranteeTitle.toUpperCase(), t.guarantee(`${conditionsUrl}#garantie`), "");
  tx.push(t.complaintTitle.toUpperCase(), t.complaint, "", t.bye, "Atelier Sauvage", "");
  tx.push(`${t.seller}: ${sellerLine}`, `${t.shop}: ${shopLine}`, ...(data.ref ? [`${t.ref}: ${data.ref}`] : []), "");
  tx.push(t.formTitle.toUpperCase(), ...t.form);
  const text = tx.join("\n");

  return { subject: t.subject(nums), html, htmlForCopy, text, total, warnings };
}
