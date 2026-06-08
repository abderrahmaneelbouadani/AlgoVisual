/**
 * Centralised "is this a real, usable email?" check.
 *
 * Three layers, in order of cost:
 *   1. Format        — regex, instant
 *   2. Disposable    — blocklist of throwaway-mail providers, instant
 *   3. MX records    — DNS lookup via Google's public DNS-over-HTTPS, ~150ms
 *
 * Result:
 *   { valid: true }                          → safe to submit
 *   { valid: false, reason: 'format' }       → bad shape
 *   { valid: false, reason: 'disposable' }   → throwaway provider
 *   { valid: false, reason: 'no_mx' }        → domain can't receive mail
 *   { valid: false, reason: 'network' }      → DNS unreachable (we fail-open
 *                                              on the server, but the UI
 *                                              treats this as "unknown")
 */

export const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Top-50 most-used disposable / temp-mail providers.
 * If you spot more in the wild, add them here — exact match on the domain.
 */
export const DISPOSABLE_DOMAINS: ReadonlySet<string> = new Set([
  '0815.ru', '0wnd.net', '0wnd.org', '10minutemail.com', '10minutemail.net',
  '20minutemail.com', '2prong.com', '30minutemail.com', '3d-painting.com',
  'anonbox.net', 'anonymbox.com', 'antichef.com', 'antichef.net', 'antispam.de',
  'binkmail.com', 'bobmail.info', 'bofthew.com', 'brefmail.com', 'bsnow.net',
  'bspamfree.org', 'bugmenot.com', 'cuvox.de', 'deadaddress.com', 'despam.it',
  'devnullmail.com', 'discardmail.com', 'discardmail.de', 'disposableaddress.com',
  'disposableinbox.com', 'dispostable.com', 'dodgeit.com', 'dodgit.com',
  'dontreg.com', 'dontsendmespam.de', 'drdrb.net', 'dudmail.com', 'duskmail.com',
  'einrot.com', 'emailgo.de', 'emailias.com', 'emaillime.com', 'emailmiser.com',
  'emailondeck.com', 'emailsensei.com', 'emailtemporario.com.br', 'emailto.de',
  'emailwarden.com', 'emailx.at.hm', 'emailxfer.com', 'emeil.in', 'emeil.ir',
  'evopo.com', 'fakeinbox.com', 'fakemailgenerator.com', 'fastacura.com',
  'fastchevy.com', 'fastchrysler.com', 'fastkawasaki.com', 'fastmazda.com',
  'fastmitsubishi.com', 'fastnissan.com', 'fastsubaru.com', 'fastsuzuki.com',
  'fasttoyota.com', 'fastyamaha.com', 'filzmail.com', 'fizmail.com', 'frapmail.com',
  'front14.org', 'fux0ringduh.com', 'garliclife.com', 'getairmail.com',
  'getnada.com', 'getonemail.com', 'ghosttexter.de', 'girlsundertheinfluence.com',
  'gishpuppy.com', 'gowikibooks.com', 'gowikicampus.com', 'gowikicars.com',
  'gowikifilms.com', 'gowikigames.com', 'gowikimusic.com', 'gowikinetwork.com',
  'gowikitravel.com', 'gowikitv.com', 'guerrillamail.biz', 'guerrillamail.com',
  'guerrillamail.de', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com',
  'haltospam.com', 'harakirimail.com', 'hidemail.de', 'hochsitze.com',
  'hopemail.biz', 'hulapla.de', 'inboxalias.com', 'inboxbear.com', 'inboxclean.com',
  'inboxclean.org', 'incognitomail.com', 'incognitomail.net', 'incognitomail.org',
  'jetable.com', 'jetable.fr.nf', 'jetable.net', 'jetable.org', 'jnxjn.com',
  'jourrapide.com', 'jsrsolutions.com', 'kasmail.com', 'kaspop.com', 'killmail.com',
  'killmail.net', 'klassmaster.com', 'klzlk.com', 'kurzepost.de', 'lifebyfood.com',
  'link2mail.net', 'litedrop.com', 'lookugly.com', 'lortemail.dk', 'mail-filter.com',
  'mail-temporaire.fr', 'mail.by', 'mail.mezimages.net', 'mail.zp.ua', 'mail1a.de',
  'mail21.cc', 'mail2rss.org', 'mail333.com', 'mailbidon.com', 'mailcatch.com',
  'maildrop.cc', 'maileater.com', 'mailexpire.com', 'mailfa.tk', 'mailguard.me',
  'mailimate.com', 'mailin8r.com', 'mailinater.com', 'mailinator.com', 'mailinator.net',
  'mailinator.org', 'mailinator2.com', 'mailincubator.com', 'mailismagic.com',
  'mailme.lv', 'mailmetrash.com', 'mailmoat.com', 'mailms.com', 'mailnesia.com',
  'mailnull.com', 'mailproxsy.com', 'mailshell.com', 'mailsiphon.com', 'mailtemp.info',
  'mailtome.de', 'mailtothis.com', 'mailtrash.net', 'mailtv.net', 'mailtv.tv',
  'mailzilla.com', 'mailzilla.org', 'mbx.cc', 'mega.zik.dj', 'meinspamschutz.de',
  'meltmail.com', 'messagebeamer.de', 'mintemail.com', 'mohmal.com', 'moncourrier.fr.nf',
  'monemail.fr.nf', 'monmail.fr.nf', 'msa.minsmail.com', 'mt2009.com', 'mx0.wwwnew.eu',
  'mycard.net.ua', 'myemailboxy.com', 'mymail-in.net', 'mypartyclip.de', 'myphantomemail.com',
  'mysamp.de', 'mytempemail.com', 'mytempmail.com', 'mytrashmail.com',
  'nepwk.com', 'nervmich.net', 'nervtmich.net', 'netmails.com', 'netmails.net',
  'no-spam.ws', 'nobulk.com', 'noclickemail.com', 'nogmailspam.info', 'nomail.xl.cx',
  'nomail2me.com', 'nomorespamemails.com', 'nospam.ze.tc', 'nospam4.us', 'nospamfor.us',
  'nospamthanks.info', 'notmailinator.com', 'nowhere.org', 'nowmymail.com',
  'objectmail.com', 'obobbo.com', 'odnorazovoe.ru', 'oneoffemail.com', 'onewaymail.com',
  'online.ms', 'oopi.org', 'ordinaryamerican.net', 'otherinbox.com', 'ovpn.to',
  'owlpic.com', 'pancakemail.com', 'pcusers.otherinbox.com', 'pjjkp.com', 'plexolan.de',
  'poofy.org', 'pookmail.com', 'privacy.net', 'punkass.com', 'putthisinyourspamdatabase.com',
  'quickinbox.com', 'rcpt.at', 'recode.me', 'recursor.net', 'regbypass.com',
  'regbypass.comsafe-mail.net', 'rmqkr.net', 'royal.net', 's0ny.net', 'safe-mail.net',
  'safersignup.de', 'safetymail.info', 'safetypost.de', 'sandelf.de', 'saynotospams.com',
  'schafmail.de', 'selfdestructingmail.com', 'sendspamhere.com', 'shieldedmail.com',
  'shiftmail.com', 'shitmail.me', 'shortmail.net', 'sibmail.com', 'skeefmail.com',
  'slaskpost.se', 'slopsbox.com', 'smellfear.com', 'snakemail.com', 'sneakemail.com',
  'sofort-mail.de', 'sogetthis.com', 'soodonims.com', 'spam.la', 'spam.su',
  'spam4.me', 'spamavert.com', 'spambob.com', 'spambob.net', 'spambob.org',
  'spambog.com', 'spambog.de', 'spambog.ru', 'spambox.info', 'spambox.us',
  'spamcero.com', 'spamcorptastic.com', 'spamcowboy.com', 'spamcowboy.net',
  'spamcowboy.org', 'spamday.com', 'spamex.com', 'spamfree24.com', 'spamfree24.de',
  'spamfree24.eu', 'spamfree24.info', 'spamfree24.net', 'spamfree24.org',
  'spamgourmet.com', 'spamgourmet.net', 'spamgourmet.org', 'spamherelots.com',
  'spamhereplease.com', 'spamhole.com', 'spamify.com', 'spaminator.de', 'spamkill.info',
  'spaml.com', 'spaml.de', 'spammotel.com', 'spamobox.com', 'spamoff.de',
  'spamslicer.com', 'spamspot.com', 'spamthis.co.uk', 'spamthisplease.com',
  'spamtroll.net', 'speed.1s.fr', 'streetwisemail.com', 'super-auswahl.de',
  'supergreatmail.com', 'supermailer.jp', 'superrito.com', 'superstachel.de',
  'suremail.info', 'tagyourself.com', 'talkinator.com', 'tapchicuoihoi.com',
  'teewars.org', 'teleworm.com', 'teleworm.us', 'temp-mail.org', 'temp-mail.ru',
  'tempalias.com', 'tempe-mail.com', 'tempemail.biz', 'tempemail.co.za',
  'tempemail.com', 'tempemail.net', 'tempinbox.co.uk', 'tempinbox.com',
  'tempmail.it', 'tempmail2.com', 'tempmaildemand.com', 'tempmailer.com',
  'tempmailer.de', 'tempomail.fr', 'temporarily.de', 'temporarioemail.com.br',
  'temporaryemail.net', 'temporaryforwarding.com', 'temporaryinbox.com',
  'temporarymailaddress.com', 'tempthe.net', 'thanksnospam.info', 'thankyou2010.com',
  'thc.st', 'thelimestones.com', 'thisisnotmyrealemail.com', 'throwawayemailaddress.com',
  'throwawaymail.com', 'tilien.com', 'tmailinator.com', 'toomail.biz', 'topranklist.de',
  'tradermail.info', 'trash-amil.com', 'trash-mail.at', 'trash-mail.com', 'trash-mail.de',
  'trash2009.com', 'trashemail.de', 'trashmail.at', 'trashmail.com', 'trashmail.de',
  'trashmail.me', 'trashmail.net', 'trashmail.org', 'trashymail.com', 'trashymail.net',
  'trillianpro.com', 'twinmail.de', 'tyldd.com', 'uggsrock.com', 'umail.net',
  'uplipht.com', 'venompen.com', 'veryrealemail.com', 'viditag.com', 'viralplays.com',
  'vpn.st', 'vsimcard.com', 'vubby.com', 'wasteland.rfc822.org', 'webemail.me',
  'weg-werf-email.de', 'wegwerf-email-addressen.de', 'wegwerf-emails.de',
  'wegwerfadresse.de', 'wegwerfemail.com', 'wegwerfemail.de', 'wegwerfmail.de',
  'wegwerfmail.info', 'wegwerfmail.net', 'wegwerfmail.org', 'wh4f.org', 'whatpaas.com',
  'whyspam.me', 'willhackforfood.biz', 'willselfdestruct.com', 'winemaven.info',
  'wronghead.com', 'wuzup.net', 'wuzupmail.net', 'www.e4ward.com', 'www.gishpuppy.com',
  'www.mailinator.com', 'wwwnew.eu', 'x.ip6.li', 'xagloo.com', 'xemaps.com',
  'xents.com', 'xmaily.com', 'xoxy.net', 'yep.it', 'yogamaven.com', 'yopmail.com',
  'yopmail.fr', 'yopmail.net', 'ypmail.webarnak.fr.eu.org', 'yuurok.com',
  'zehnminutenmail.de', 'zippymail.info', 'zoemail.net', 'zomg.info',
]);

export type EmailValidationReason = 'format' | 'disposable' | 'no_mx' | 'network';
export interface EmailValidationResult {
  valid: boolean;
  reason?: EmailValidationReason;
  message?: string;
}

/** Cheap synchronous checks (format + disposable). */
export function checkEmailSync(email: string): EmailValidationResult {
  const em = email.trim().toLowerCase();
  if (!EMAIL_FORMAT_RE.test(em)) {
    return { valid: false, reason: 'format', message: 'Adresse email invalide' };
  }
  const domain = em.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { valid: false, reason: 'disposable',
      message: 'Les emails jetables ne sont pas autorisés' };
  }
  return { valid: true };
}

/**
 * Async MX-record lookup via Google's public DNS-over-HTTPS.
 * Honors an optional AbortSignal so the caller can cancel inflight checks
 * (used for debounced typing).
 */
export async function checkEmailAsync(
  email: string,
  signal?: AbortSignal,
): Promise<EmailValidationResult> {
  const sync = checkEmailSync(email);
  if (!sync.valid) return sync;

  const domain = email.trim().toLowerCase().split('@')[1];
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`,
      { signal: signal ?? AbortSignal.timeout(4000) },
    );
    if (!res.ok) return { valid: false, reason: 'network', message: '' };
    const json = await res.json();
    const hasMx = Array.isArray(json.Answer) && json.Answer.length > 0;
    if (!hasMx) {
      return { valid: false, reason: 'no_mx',
        message: "Cette adresse email n'existe pas (domaine sans serveur mail)" };
    }
    return { valid: true };
  } catch {
    // Aborted / DNS unreachable — UI shows "checking…", server fails-open.
    return { valid: false, reason: 'network', message: '' };
  }
}
