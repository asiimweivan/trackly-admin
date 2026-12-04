// Ready-written WhatsApp messages. Each one holds Kinyarwanda, English and French in a single message.
const APP = "https://trackly.ivanexo.com/app/";
const HELP = { rw: "Ukeneye ubufasha? Hamagara 0785004175 cyangwa wandike kuri support@ivanexo.com.", en: "Need help? Call 0785004175 or email support@ivanexo.com.", fr: "Besoin d'aide ? Appelez le 0785004175 ou écrivez à support@ivanexo.com." };

/** First name, tidy capitals ("MUSABEYEZU Cyprien" -> "Musabeyezu"). */
export const firstName = (full?: string | null) => {
  const w = String(full || "").trim().split(/\s+/)[0] || "";
  return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : "";
};

const join = (rw: string, en: string, fr: string) => `${rw}\n\n${en}\n\n${fr}`;
const hi = (n: string) => ({ rw: n ? `Muraho ${n}` : "Muraho", en: n ? `Hello ${n}` : "Hello", fr: n ? `Bonjour ${n}` : "Bonjour" });

/** Signed up, never recorded a sale. */
export function neverSoldMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, murakaza neza kuri Trackly. Andika igurisha ryawe rya mbere mu masegonda macye: fungura Trackly, kanda "Gurisha byihuse", wandike icyo wacuruje n'amafaranga, uhitemo Kashi cyangwa MoMo. Trackly igufasha kudatakaza amafaranga yawe.\n${APP}\n${HELP.rw}`,
    `${h.en}, welcome to Trackly. Record your first sale in seconds: open Trackly, tap "Gurisha byihuse" (Quick sale), type what you sold and the amount, choose Cash or MoMo. Trackly helps you not lose your money.\n${APP}\n${HELP.en}`,
    `${h.fr}, bienvenue sur Trackly. Enregistrez votre première vente en quelques secondes : ouvrez Trackly, touchez « Gurisha byihuse » (Vente rapide), saisissez ce que vous avez vendu et le montant, choisissez Cash ou MoMo. Trackly vous aide à ne pas perdre votre argent.\n${APP}\n${HELP.fr}`);
}

/** Has a few sales: motivate to keep going. */
export function fewSoldMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, watangiye neza kuri Trackly! Komeza wandike buri gurisha ryose, ubone ibyo wacuruje uyu munsi n'inyungu yawe. Andika icyiranguzo (igiciro waranguyeho) ubone Inyungu rusange n'Inyungu nyayo, kugira ngo utagira amafaranga atakara.\n${APP}\n${HELP.rw}`,
    `${h.en}, you started well on Trackly! Keep recording every sale to see what you sold today and your profit. Add your cost price (icyiranguzo) to see your gross and net profit, so no money gets lost.\n${APP}\n${HELP.en}`,
    `${h.fr}, vous avez bien commencé sur Trackly ! Continuez à enregistrer chaque vente pour voir vos ventes du jour et votre bénéfice. Ajoutez votre prix d'achat (icyiranguzo) pour voir votre bénéfice brut et net, et ne perdre aucun argent.\n${APP}\n${HELP.fr}`);
}

/** Used to sell, has gone quiet. */
export function quietMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, tumaze iminsi tutakubona kuri Trackly. Byose bimeze neza? Komeza wandike ibyo wacuruje kugira ngo ubone inyungu yawe.\n${APP}\n${HELP.rw}`,
    `${h.en}, we have not seen you on Trackly for a few days. Is everything fine? Keep recording your sales to see your profit.\n${APP}\n${HELP.en}`,
    `${h.fr}, nous ne vous avons pas vu sur Trackly depuis quelques jours. Tout va bien ? Continuez à enregistrer vos ventes pour voir votre bénéfice.\n${APP}\n${HELP.fr}`);
}

/** Chose a plan, payment not completed. */
export function pendingMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, ifatabuguzi ryawe kuri Trackly ntiriruzura kwishyurwa. Ushobora gutangirira ku 3,000 RWF gusa ugafungura serivisi nyinshi.\n${APP}\n${HELP.rw}`,
    `${h.en}, your Trackly plan payment is not finished yet. You can start small at only 3,000 RWF to unlock more features.\n${APP}\n${HELP.en}`,
    `${h.fr}, le paiement de votre abonnement Trackly n'est pas terminé. Vous pouvez commencer petit, à partir de 3 000 RWF, pour débloquer plus de fonctions.\n${APP}\n${HELP.fr}`);
}

/** Plan ends soon. */
export function expiringMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, ifatabuguzi ryawe kuri Trackly rigiye kurangira. Rishyure kugira ngo ukomeze gukoresha serivisi zose.\n${APP}\n${HELP.rw}`,
    `${h.en}, your Trackly plan ends soon. Renew it to keep all your features.\n${APP}\n${HELP.en}`,
    `${h.fr}, votre abonnement Trackly se termine bientôt. Renouvelez-le pour garder toutes vos fonctions.\n${APP}\n${HELP.fr}`);
}

/** Registered as agent, application not finished. */
export function agentMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, murakaza neza kuri Trackly. Watangiye kwiyandikisha nk'agent wa Trackly ariko ntiwarangije. Agent azana abacuruzi kuri Trackly, agahabwa komisiyo buri kwezi kuri MoMo.\nRangiriza aho wari ugeze: ${APP}\nWinjire ukoresheje telefone wiyandikishishije, ifishi irafunguka (bifata nk'iminota 3).\n${HELP.rw}`,
    `${h.en}, welcome to Trackly. You started to become a Trackly agent but did not finish. An agent brings businesses to Trackly and earns a commission every month, paid to MoMo.\nContinue where you stopped: ${APP}\nLog in with the phone number you registered with and the application opens (about 3 minutes).\n${HELP.en}`,
    `${h.fr}, bienvenue sur Trackly. Vous avez commencé à devenir agent Trackly mais vous n'avez pas terminé. Un agent amène des commerçants sur Trackly et gagne une commission chaque mois, payée par MoMo.\nReprenez là où vous vous êtes arrêté : ${APP}\nConnectez-vous avec le numéro utilisé à l'inscription et le formulaire s'ouvre (environ 3 minutes).\n${HELP.fr}`);
}

/** Plain friendly check-in for anyone else. */
export function helloMsg(name?: string | null) {
  const h = hi(firstName(name));
  return join(
    `${h.rw}, turi Trackly. Ukeneye ubufasha ku bucuruzi bwawe? ${HELP.rw}`,
    `${h.en}, this is Trackly. Do you need help with your business? ${HELP.en}`,
    `${h.fr}, ici Trackly. Avez-vous besoin d'aide pour votre commerce ? ${HELP.fr}`);
}

/** Pick the right message for a business from its sales count and status. */
export function bizMsg(b: any, f: { pending: boolean; quiet: boolean; neverSold: boolean; sold: boolean }) {
  const n = b.ownerName;
  if (f.pending) return pendingMsg(n);
  if (!f.sold) return neverSoldMsg(n);
  if (f.quiet) return quietMsg(n);
  if (Number(b.totalSales || 0) < 5) return fewSoldMsg(n);
  return helloMsg(n);
}