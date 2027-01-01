// Relais d'envoi « NAT-INF » : à coller dans un projet sur https://script.google.com, avec le compte Gmail qui répond.
// Aucun mot de passe ni validation en deux étapes : Google envoie le message au nom du propriétaire du script.
// 1. Choisir la fonction « preparer », puis Exécuter : elle affiche la clé à copier dans le secret MAIL_CLE de Supabase.
// 2. Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : Moi. Accès : Tout le monde.
//    L'adresse obtenue, qui finit par /exec, va dans le secret MAIL_RELAIS.

function preparer() {
  const reserve = PropertiesService.getScriptProperties();
  const cle = reserve.getProperty('CLE') || Utilities.getUuid() + Utilities.getUuid();
  reserve.setProperty('CLE', cle);
  console.log('MAIL_CLE : ' + cle);
  console.log('Messages encore possibles aujourd\'hui : ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  const rendre = (corps) => ContentService.createTextOutput(JSON.stringify(corps)).setMimeType(ContentService.MimeType.JSON);
  try {
    const m = JSON.parse(e.postData.contents), cle = PropertiesService.getScriptProperties().getProperty('CLE');
    if (!cle || m.cle !== cle) return rendre({ erreur: 'cle' });
    // Une seule adresse par message : le relais ne peut pas servir à un envoi en masse.
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(m.a) || !m.sujet || !m.texte || m.texte.length > 20000) return rendre({ erreur: 'contenu' });
    if (MailApp.getRemainingDailyQuota() < 1) return rendre({ erreur: 'quota' });
    MailApp.sendEmail({ to: m.a, subject: String(m.sujet), body: String(m.texte), name: 'NAT-INF' });
    return rendre({ ok: true });
  } catch (x) {
    console.error(x);
    return rendre({ erreur: 'envoi' });
  }
}
