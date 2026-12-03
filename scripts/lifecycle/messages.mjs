// Trackly lifecycle messages. Placeholders: {name} {amount} {count}
// Footer is added to every message. Keep push texts free of payment/plan words (the admin page warns about this).
export const FOOTER = {
  rw: "Ukeneye ubufasha? Hamagara 0785004175 cyangwa wandike support@ivanexo.com.",
  en: "Need help? Call 0785004175 or email support@ivanexo.com.",
  fr: "Besoin d'aide ? Appelez le 0785004175 ou écrivez à support@ivanexo.com.",
};

// channel: "push" or "email". Payment/plan wording must be "email".
export const MESSAGES = {
  welcome: {
    channel: "push",
    rw: { title: "Murakaza neza kuri Trackly", body: "Muraho {name}! Kugira ngo utangire, kanda \"Gurisha byihuse\", wandike icyo wacuruje n'amafaranga wakiriye, ubike. Bifata amasegonda macye." },
    en: { title: "Welcome to Trackly", body: "Hi {name}! To start, tap Quick sale, type what you sold and the amount, then save. It takes seconds." },
    fr: { title: "Bienvenue sur Trackly", body: "Bonjour {name} ! Pour commencer, touchez Vente rapide, indiquez ce que vous avez vendu et le montant, puis enregistrez. Quelques secondes suffisent." },
  },
  firstSale: {
    channel: "push",
    rw: { title: "Ni byiza!", body: "Ni byiza {name}! Wanditse igurisha rya mbere kuri Trackly. Komeza wandike buri gurisha, ubone raporo y'ibyo wacuruje buri munsi." },
    en: { title: "Well done!", body: "Well done {name}! You recorded your first sale on Trackly. Keep recording each sale and see your daily report." },
    fr: { title: "Bravo !", body: "Bravo {name} ! Vous avez enregistré votre première vente sur Trackly. Continuez et suivez votre rapport du jour." },
  },
  quiet3: {
    channel: "push",
    rw: { title: "Wacuruje uyu munsi?", body: "Muraho {name}, wacuruje uyu munsi? Andika igurisha ryawe kuri Trackly mu masegonda macye. Nta stock ukeneye kubanza kwandika." },
    en: { title: "Did you sell today?", body: "Hi {name}, did you sell today? Record it on Trackly in seconds. No stock needed." },
    fr: { title: "Vous avez vendu aujourd'hui ?", body: "Bonjour {name}, avez-vous vendu aujourd'hui ? Enregistrez-le sur Trackly en quelques secondes. Aucun stock requis." },
  },
  quiet7: {
    channel: "push",
    rw: { title: "Ubucuruzi bumeze bute?", body: "Muraho {name}, tumaze icyumweru tutakubona kuri Trackly. Ubucuruzi bwawe bumeze bute? Kanda \"Gurisha byihuse\" wandike ibyo wacuruje. Niba hari ikibazo, turagufasha." },
    en: { title: "How is business?", body: "Hi {name}, we haven't seen you on Trackly for a week. How is business? Tap Quick sale and record what you sold. If something is wrong, we will help." },
    fr: { title: "Comment vont les affaires ?", body: "Bonjour {name}, nous ne vous avons pas vu sur Trackly depuis une semaine. Touchez Vente rapide pour enregistrer vos ventes. Si quelque chose ne va pas, nous vous aidons." },
  },
  quiet30: {
    channel: "push",
    rw: { title: "Trackly iracyagutegereje", body: "Muraho {name}, Trackly iracyagutegereje, kandi ibyo wanditse byose biracyahari. Subira kuri \"Gurisha byihuse\" igihe cyose ubishaka." },
    en: { title: "Trackly is still here", body: "Hi {name}, Trackly is still here and everything you recorded is safe. Come back to Quick sale any time." },
    fr: { title: "Trackly est toujours là", body: "Bonjour {name}, Trackly est toujours là et tout ce que vous avez enregistré est conservé. Revenez à Vente rapide quand vous voulez." },
  },
  pending: {
    channel: "email",
    rw: { title: "Subscription ya Trackly", body: "Muraho {name}, watangiye kwishyura Subscription ya Trackly ariko ntiwayirangiza. Utangirira kuri 3.000 RWF gusa ku kwezi ugakoresha ibindi bikoresho byinshi. Niba hari ikibazo cyo kwishyura, tuhamagare tugufashe." },
    en: { title: "Your Trackly subscription", body: "Hi {name}, you started paying for a Trackly subscription but did not finish. You can start from only 3,000 RWF a month and unlock more tools. If payment gave you trouble, call us." },
    fr: { title: "Votre abonnement Trackly", body: "Bonjour {name}, vous avez commencé à payer un abonnement Trackly sans le terminer. Vous pouvez commencer à partir de 3 000 RWF par mois et débloquer plus d'outils. En cas de souci de paiement, appelez-nous." },
  },
  weekly: {
    channel: "email",
    rw: { title: "Raporo y'icyumweru", body: "Muraho {name}! Muri iki cyumweru wacuruje {amount} RWF mu bigurisha {count}. Komeza gutyo!" },
    en: { title: "Your week on Trackly", body: "Hi {name}! This week you sold {amount} RWF across {count} sales. Keep going!" },
    fr: { title: "Votre semaine sur Trackly", body: "Bonjour {name} ! Cette semaine vous avez vendu {amount} RWF en {count} ventes. Continuez !" },
  },
};