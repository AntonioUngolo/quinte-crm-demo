// Vista «Artisti» del calendario (come il punto 24.16 dell'app): chi è libero e chi è occupato
// a una certa ora di un giorno. Logica senza DOM. I minuti oltre le 24:00 sono del giorno dopo.
import { minuti } from './agenda-viste.js';

export const INIZIO = 10 * 60; // la tabella parte dalle 10
export const FINE = 26 * 60; // e arriva alle 02 del giorno dopo
export const DURATA_SENZA_FINE = 60;
/** Ore che si possono scegliere: a ore intere dalle 10:00 alle 01:00. */
export const ORE = Array.from({ length: 16 }, (_, i) => INIZIO + i * 60);

/** 1500 → '01:00'. */
export const testoOra = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Inizio e fine dell'evento in minuti: senza ora tutto il giorno, senza fine un'ora, fine minore = dopo mezzanotte. */
export function oreEvento(e) {
  const inizio = minuti(e.ora);
  if (inizio === null) return { inizio: INIZIO, fine: FINE, senzaOrario: true };
  let fine = minuti(e.oraFine);
  if (fine === null || fine === inizio) fine = inizio + DURATA_SENZA_FINE;
  else if (fine < inizio) fine += 24 * 60;
  return { inizio, fine, senzaOrario: false };
}

const confermato = (c) => c.statoIncarico === 'Accettato';

// Categorie della vista: poche e larghe, così i gruppi restano leggibili.
const CATEGORIE = {
  Cantante: 'Voci', Band: 'Band e gruppi', "Quartetto d'archi": 'Band e gruppi', 'Trio jazz': 'Band e gruppi', DJ: 'DJ',
  'Tecnico audio': 'Altro',
};
export const categoriaDi = (ruolo) => CATEGORIE[ruolo] || (ruolo ? 'Musicisti' : 'Altro');

/**
 * Una riga per artista del roster (le band sono una riga sola; i membri senza accesso non hanno riga).
 * Ogni riga: { artista, categoria, impegni: [{ eventoId, titolo, inizio, fine, senzaOrario, confermato, band }], bloccato }.
 */
export function righeArtisti(dati, giorno) {
  const eventi = dati.eventi.filter((e) => e.data === giorno && e.stato !== 'Cancellato');
  return dati.artisti.map((a) => {
    const impegni = [];
    for (const e of eventi) {
      for (const c of e.cast || []) {
        if (c.statoIncarico === 'Rifiutato') continue;
        const band = c.artistaId !== a.id && (c.formazione || []).some((m) => m.artistaId === a.id)
          ? (dati.artisti.find((x) => x.id === c.artistaId) || {}).nome || 'Band' : null;
        if (c.artistaId !== a.id && !band) continue;
        impegni.push({ eventoId: e.id, titolo: e.titolo || 'Senza titolo', ...oreEvento(e), confermato: confermato(c), band });
      }
    }
    impegni.sort((x, y) => x.inizio - y.inizio);
    return { artista: a, categoria: categoriaDi(a.ruolo), impegni, bloccato: (a.dateBloccate || []).includes(giorno) };
  });
}

/** 'libero' | 'bloccato' | l'impegno in corso a quel minuto. */
export function statoAlle(riga, m) {
  if (riga.bloccato) return 'bloccato';
  return riga.impegni.find((i) => i.inizio <= m && m < i.fine) || 'libero';
}

export const liberoAlle = (riga, m) => statoAlle(riga, m) === 'libero';

/** Gruppi per categoria in ordine alfabetico, «Altro» in fondo; dentro, nomi in ordine alfabetico. */
export function gruppi(righe) {
  const per = new Map();
  for (const r of righe) {
    if (!per.has(r.categoria)) per.set(r.categoria, []);
    per.get(r.categoria).push(r);
  }
  return [...per]
    .sort(([a], [b]) => (a === 'Altro') - (b === 'Altro') || a.localeCompare(b, 'it'))
    .map(([categoria, rr]) => ({ categoria, righe: rr.sort((x, y) => x.artista.nome.localeCompare(y.artista.nome, 'it')) }));
}

/** Ora all'apertura: se è oggi l'ora attuale arrotondata (dentro le 10:00-01:00), altrimenti le 20:00. */
export function oraIniziale(giorno, oggi, adesso = new Date()) {
  if (giorno !== oggi) return 20 * 60;
  let m = Math.round((adesso.getHours() * 60 + adesso.getMinutes()) / 60) * 60;
  if (m < 2 * 60) m += 24 * 60; // mezzanotte e l'una sono della serata
  return Math.min(Math.max(m, ORE[0]), ORE[ORE.length - 1]);
}

/** Il primo giorno da `da` in poi con almeno un artista nel cast di un evento, o null. */
export function prossimoGiornoConArtisti(dati, da) {
  return dati.eventi
    .filter((e) => e.data && e.data >= da && e.stato !== 'Cancellato' && (e.cast || []).length)
    .map((e) => e.data).sort()[0] || null;
}
