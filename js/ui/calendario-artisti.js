// Vista «Artisti» del calendario del titolare: un giorno, una riga per artista, le ore in colonna.
import { h, icona } from './dom.js';
import { apriFinestra } from './popup.js';
import { formatoLungo, aggiungiGiorni } from '../core/date.js';
import {
  INIZIO, FINE, ORE, testoOra, righeArtisti, statoAlle, gruppi, oraIniziale, prossimoGiornoConArtisti,
} from '../core/artisti-calendario.js';

const SPAN = FINE - INIZIO;
const pos = (m) => `${((Math.min(Math.max(m, INIZIO), FINE) - INIZIO) / SPAN) * 100}%`;
const larghezza = (a, b) => `${((Math.min(b, FINE) - Math.max(a, INIZIO)) / SPAN) * 100}%`;
const orario = (i) => (i.senzaOrario ? 'senza orario' : `${testoOra(i.inizio)}–${testoOra(i.fine)}`);
const GIORNI_BREVI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];

function giornoDopo(giorno) {
  const iso = aggiungiGiorni(giorno, 1);
  const [a, m, g] = iso.split('-').map(Number);
  return `${GIORNI_BREVI[new Date(Date.UTC(a, m - 1, g)).getUTCDay()]} ${g}`;
}

/** Riquadro dell'impegno: evento, luogo, orario, stato dell'artista, gli altri del cast. */
function apriImpegno(ctx, riga, imp) {
  const { dati } = ctx;
  const e = dati.eventi.find((x) => x.id === imp.eventoId);
  const luogo = e && dati.location.find((l) => l.id === e.locationId);
  const altri = (e ? e.cast : [])
    .map((c) => (dati.artisti.find((a) => a.id === c.artistaId) || {}).nome)
    .filter((n) => n && n !== riga.artista.nome && n !== imp.band);
  apriFinestra({
    titolo: imp.titolo,
    corpo: h('dl', { class: 'cal-dettaglio' },
      h('div', { class: 'cal-dettaglio-riga' }, h('dt', {}, 'Dove'), h('dd', {}, luogo ? `${luogo.nome}, ${luogo.citta}` : 'Location da definire')),
      h('div', { class: 'cal-dettaglio-riga' }, h('dt', {}, 'Orario'), h('dd', {}, imp.senzaOrario ? 'Senza orario: tutto il giorno' : orario(imp))),
      h('div', { class: 'cal-dettaglio-riga' }, h('dt', {}, 'Artista'),
        h('dd', {}, `${riga.artista.nome}${imp.band ? ` con ${imp.band}` : ''} · ${imp.confermato ? 'confermato' : 'in attesa di conferma'}`)),
      h('div', { class: 'cal-dettaglio-riga' }, h('dt', {}, 'Nello stesso evento'), h('dd', {}, altri.length ? altri.join(', ') : 'Nessun altro artista'))),
    azioni: [
      { etichetta: 'Apri artista', azione: (chiudi) => { chiudi(); ctx.vai(`#/artisti/${encodeURIComponent(riga.artista.id)}`); } },
      { etichetta: 'Apri evento', variante: 'primario', autofocus: true, azione: (chiudi) => { chiudi(); ctx.vai(`#/eventi/${encodeURIComponent(imp.eventoId)}?sezione=cast`); } },
    ],
  });
}

function barre(ctx, riga) {
  if (riga.bloccato) {
    return [h('button', {
      type: 'button', class: 'va-barra va-barra--bloccato', style: { left: '0%', width: '100%' },
      onClick: () => ctx.vai(`#/artisti/${encodeURIComponent(riga.artista.id)}`),
    }, 'Giorno bloccato dall’artista')];
  }
  return riga.impegni.map((i) => {
    const corta = Math.min(i.fine, FINE) - Math.max(i.inizio, INIZIO) < 180;
    return h('button', {
      type: 'button', class: ['va-barra', i.confermato ? 'va-barra--confermato' : 'va-barra--attesa'],
      style: { left: pos(i.inizio), width: larghezza(i.inizio, i.fine) },
      title: `${i.titolo} · ${orario(i)}`,
      'aria-label': `${riga.artista.nome}: ${i.titolo}, ${orario(i)}, ${i.confermato ? 'confermato' : 'in attesa'}`,
      onClick: () => apriImpegno(ctx, riga, i),
    }, corta ? i.titolo : `${i.titolo} · ${orario(i)}`);
  });
}

const sottoNome = (a) => ((a.membri || []).length ? `${a.membri.length} membri` : null);

function tabellaDesktop(ctx, giorno, gruppiVisti, ora) {
  const ore = ORE.concat(FINE);
  const testa = h('div', { class: 'va-riga va-testa' },
    h('div', { class: 'va-nome' }),
    h('div', { class: 'va-pista' },
      ore.map((m) => h('span', { class: 'va-ora', style: { left: pos(m) } }, m === 24 * 60 ? giornoDopo(giorno) : testoOra(m).slice(0, 2)))));
  const linee = [
    h('div', { class: 'va-mezzanotte', style: { left: pos(24 * 60) }, 'aria-hidden': 'true' }),
    h('div', { class: 'va-adesso', style: { left: pos(ora) }, 'aria-hidden': 'true' }),
  ];
  return h('div', { class: 'va-scorre' },
    h('div', { class: 'va-tabella' },
      testa,
      gruppiVisti.map((g) => [
        h('div', { class: 'va-gruppo' }, g.categoria),
        g.righe.map((r) => {
          const libero = statoAlle(r, ora) === 'libero';
          return h('div', { class: ['va-riga', libero ? null : 'va-riga--occupato'] },
            h('div', { class: 'va-nome' },
              h('a', { class: 'va-nome-link', href: `#/artisti/${encodeURIComponent(r.artista.id)}` }, r.artista.nome),
              libero ? h('span', { class: 'va-libero' }, 'Libero') : null,
              sottoNome(r.artista) ? h('span', { class: 'va-nome-sotto' }, sottoNome(r.artista)) : null),
            h('div', { class: 'va-pista' }, linee.map((l) => l.cloneNode()), barre(ctx, r)));
        }),
      ])));
}

function elencoTelefono(ctx, gruppiVisti, ora) {
  return h('div', { class: 'va-elenco' }, gruppiVisti.map((g) => [
    h('div', { class: 'va-gruppo' }, g.categoria),
    g.righe.map((r) => {
      const s = statoAlle(r, ora);
      const testo = s === 'libero' ? 'Libero' : s === 'bloccato' ? 'Giorno bloccato'
        : s.senzaOrario ? 'Occupato tutto il giorno' : `Occupato fino alle ${testoOra(s.fine)}`;
      const classe = s === 'libero' ? 'va-stato--libero' : s === 'bloccato' ? 'va-stato--bloccato'
        : s.confermato ? 'va-stato--confermato' : 'va-stato--attesa';
      const apri = () => {
        if (s === 'bloccato' || (s === 'libero' && !r.impegni.length)) ctx.vai(`#/artisti/${encodeURIComponent(r.artista.id)}`);
        else apriImpegno(ctx, r, s === 'libero' ? r.impegni[0] : s);
      };
      return h('button', { type: 'button', class: 'va-voce', onClick: apri },
        h('span', { class: 'va-voce-testa' },
          h('span', { class: 'va-voce-nome' }, r.artista.nome,
            sottoNome(r.artista) ? h('span', { class: 'va-nome-sotto' }, ` · ${sottoNome(r.artista)}`) : null),
          h('span', { class: ['va-stato', classe] }, testo)),
        h('span', { class: 'va-mini', 'aria-hidden': 'true' },
          r.bloccato ? h('span', { class: 'va-mini-barra va-barra--bloccato', style: { left: '0%', width: '100%' } }) : null,
          r.bloccato ? null : r.impegni.map((i) => h('span', {
            class: ['va-mini-barra', i.confermato ? 'va-barra--confermato' : 'va-barra--attesa'],
            style: { left: pos(i.inizio), width: larghezza(i.inizio, i.fine) },
          })),
          h('span', { class: 'va-mini-tacca', style: { left: pos(ora) } })));
    }),
  ]));
}

/**
 * Corpo della vista Artisti. `stato` è lo stato della pagina calendario (sopravvive ai ridisegni):
 * qui usa ora, soloLiberi e categoria.
 */
export function vistaArtisti(ctx, { giorno, oggi, telefono, stato, suGiorno }) {
  if (stato.ora === undefined) stato.ora = oraIniziale(giorno, oggi);
  const zona = h('div', { class: 'va' });

  function disegna() {
    const ora = stato.ora;
    const righe = righeArtisti(ctx.dati, giorno);
    const categorie = [...new Set(righe.map((r) => r.categoria))].sort((a, b) => a.localeCompare(b, 'it'));
    const inCategoria = righe.filter((r) => telefono || !stato.categoria || r.categoria === stato.categoria);
    const liberi = inCategoria.filter((r) => statoAlle(r, ora) === 'libero');
    const visti = stato.soloLiberi ? liberi : inCategoria;
    const nascosti = inCategoria.length - visti.length;

    const sceltaOra = h('label', { class: 'va-ora-scelta' },
      h('span', { class: 'va-vh' }, 'Ora da guardare'),
      h('select', {
        class: 'controllo controllo--sm', 'data-fuoco': 'va-ora', value: String(ora),
        onChange: (e) => { stato.ora = Number(e.target.value); disegna(); zona.querySelector('[data-fuoco="va-ora"]')?.focus(); },
      }, ORE.map((m) => h('option', { value: String(m) }, `Alle ${testoOra(m)}`))));
    const interruttore = h('label', { class: 'va-interruttore' },
      h('input', {
        type: 'checkbox', role: 'switch', checked: !!stato.soloLiberi, 'data-fuoco': 'va-solo',
        onChange: (e) => { stato.soloLiberi = e.target.checked; disegna(); zona.querySelector('[data-fuoco="va-solo"]')?.focus(); },
      }),
      h('span', {}, telefono ? 'Solo liberi' : 'Solo i liberi a quell’ora'));
    const chip = (valore, testo) => h('button', {
      type: 'button', class: ['va-chip', (stato.categoria || '') === valore && 'va-chip--attiva'],
      'aria-pressed': (stato.categoria || '') === valore ? 'true' : 'false',
      onClick: () => { stato.categoria = valore; disegna(); },
    }, testo);
    const strumenti = h('div', { class: 'va-strumenti' },
      sceltaOra,
      h('span', { class: 'va-conta va-conta--liberi' }, `${liberi.length} liberi${telefono ? '' : ` alle ${testoOra(ora)}`}`),
      telefono ? null : h('span', { class: 'va-conta' }, `${inCategoria.length - liberi.length} occupati`),
      interruttore,
      telefono ? null : h('div', { class: 'va-categorie', role: 'group', 'aria-label': 'Categorie' },
        chip('', 'Tutte'), categorie.map((c) => chip(c, c))));

    const vuoto = righe.every((r) => !r.impegni.length && !r.bloccato);
    const prossimo = vuoto ? prossimoGiornoConArtisti(ctx.dati, aggiungiGiorni(giorno, 1)) : null;
    const avviso = vuoto
      ? h('div', { class: 'va-avviso' },
        h('span', {}, 'In questo giorno nessun artista è impegnato: sono tutti liberi.'),
        prossimo ? h('button', { type: 'button', class: 'btn btn-secondario btn-sm', onClick: () => suGiorno(prossimo) },
          h('span', {}, `Vai a ${formatoLungo(prossimo)}`), icona('arrow-right')) : null)
      : null;

    const g = gruppi(visti);
    zona.replaceChildren(...[
      strumenti,
      avviso,
      telefono ? elencoTelefono(ctx, g, ora) : tabellaDesktop(ctx, giorno, g, ora),
      nascosti && stato.soloLiberi
        ? h('p', { class: 'va-nascosti' }, `${nascosti} ${nascosti === 1 ? 'artista occupato' : 'artisti occupati'} alle ${testoOra(ora)} ${nascosti === 1 ? 'è nascosto' : 'sono nascosti'} · `,
          h('button', { type: 'button', class: 'btn-link-testo', onClick: () => { stato.soloLiberi = false; disegna(); } }, 'Mostra tutti'))
        : null,
      h('ul', { class: 'cal-legenda va-legenda' },
        h('li', {}, h('span', { class: 'va-campione va-barra--confermato', 'aria-hidden': 'true' }), 'Confermato'),
        h('li', {}, h('span', { class: 'va-campione va-barra--attesa', 'aria-hidden': 'true' }), 'In attesa di conferma'),
        h('li', {}, h('span', { class: 'va-campione va-barra--bloccato', 'aria-hidden': 'true' }), 'Giorno bloccato dall’artista')),
    ].filter(Boolean));
  }
  disegna();
  return zona;
}
