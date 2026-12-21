/** Match Express: deterministic, draft-only; this module has no network or publication authority. */
const normalize = value => String(value ?? '').normalize('NFD')
  .replace(/\p{M}+/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const inline = (value, max = 120) => typeof value === 'string'
  ? value.trim().replace(/\s+/gu, ' ').slice(0, max)
  : '';

// Output title/dek/body are plain text. Render with textContent, never innerHTML.
// Escape markdown/HTML metacharacters when inserting sourced text into the body.
const asMarkdown = s => s.replace(/[\\`*_{}\[\]<>|~#]/g, '\\$&');
const editionDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return null;
  const stamp = new Date(value + 'T00:00:00Z');
  return Number.isNaN(stamp.getTime()) || stamp.toISOString().slice(0, 10) !== value ? null : value;
};

function finalScore(value) {
  if (typeof value !== 'string') return null;
  const match = /^\s*(\d{1,3})\s*[-–—:]\s*(\d{1,3})\s*$/u.exec(value);
  return match ? Object.freeze([Number(match[1]), Number(match[2])]) : null;
}

function sourceKey(value) {
  if (!value) return null;
  if (!/^(?:[\w+.-]+:\/\/|www\.)/i.test(value)) return normalize(value) || null;
  try {
    const url = new URL(value.startsWith('www.') ? 'https://' + value : value);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
    // Two pages of one source host are not independent.
    return url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  } catch { return null; }
}

const clubKey = value => normalize(value).split(' ').filter(Boolean).join('-');
const frDate = iso => new Intl.DateTimeFormat('fr-FR', { timeZone:'UTC', dateStyle:'long' }).format(new Date(iso + 'T00:00:00Z'));

export function buildMatchDraft(raw, { trustVerifiedQuote = false } = {}) {
  const x = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const date = editionDate(x.date), sport = inline(x.sport, 60), competition = inline(x.competition, 100);
  const home = inline(x.home), away = inline(x.away);
  const sourceA = inline(x.sourceA, 400), sourceB = inline(x.sourceB, 400);
  const scoreA = finalScore(x.scoreA), scoreB = finalScore(x.scoreB);
  const sourceAKey = sourceKey(sourceA), sourceBKey = sourceKey(sourceB);
  const inputId = inline(x.id, 180) || null;
  const reviewNotes = inline(x.notes, 3500);
  const reasons = [];

  if (!date) reasons.push('Date du match invalide : format AAAA-MM-JJ.');
  if (!normalize(sport) || !normalize(competition)) reasons.push('Discipline et compétition requises.');
  if (!normalize(home) || !normalize(away) || normalize(home) === normalize(away)) reasons.push('Deux équipes distinctes sont nécessaires.');
  if (!scoreA || !scoreB) reasons.push('Deux scores finaux complets sont nécessaires (ex. 2–1 ou 83–71).');
  else if (scoreA[0] !== scoreB[0] || scoreA[1] !== scoreB[1]) reasons.push('Les sources ne donnent pas le même score final domicile–extérieur.');
  if (!sourceAKey || !sourceBKey) reasons.push('Deux références de source sont nécessaires.');
  else if (sourceAKey === sourceBKey) reasons.push('Les références ne représentent qu’une seule source.');

  // Libellé neutre pour l'historique du propriétaire (équipes saisies, aucun fait déduit).
  const label = normalize(home) && normalize(away) ? home + ' – ' + away : null;
  if (reasons.length) return {kind:'blocked', reasons, inputId, id:null, matchKey:null, draft:null, reviewNotes, label};

  // Canonical key is independent from source order, score corrections and user-proposed identifiers.
  const key = [date,sport,competition,home,away].map(clubKey).join('_');
  const matchKey = 'match-express/' + key;
  const id = 'match-express-' + key;
  const score = scoreA.join('–');
  const title = home + ' – ' + away + ' : ' + score;
  const dek = 'En ' + competition + ', ' + home + ' et ' + away + ' ont terminé sur le score de ' + score + ' le ' + frDate(date) + '.';
  let body = 'Résultat final en ' + asMarkdown(competition) + ' (' + asMarkdown(sport) + ') : ' + asMarkdown(home) +
    ' ' + scoreA[0] + ', ' + asMarkdown(away) + ' ' + scoreA[1] + '.';
  const quote = inline(x.quote, 1000), quoteSource = x.quoteSource;
  const speaker = inline(quoteSource?.speaker);
  const reference = inline(quoteSource?.reference, 400);
  if (quote && trustVerifiedQuote === true && quoteSource?.verified === true && speaker && sourceKey(reference)) {
    body += '\n\n« ' + asMarkdown(quote) + ' », déclare ' + asMarkdown(speaker) + '.';
    return {kind:'review', reasons, inputId, id, matchKey, draft:{title,dek,body}, reviewNotes, quoteReference:reference};
  }
  if (quote) reasons.push('Citation non vérifiée : exclue du brouillon.');
  return {kind:'review', reasons, inputId, id, matchKey, draft:{title,dek,body}, reviewNotes};
}
