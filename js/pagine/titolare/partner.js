// Partner: wedding planner, fotografi e location partner, con la loro fee e i loro eventi. Sola lettura.
import { h } from '../../ui/dom.js';
import { intestazione, card, tabella, bottoneSolaLettura } from '../../ui/componenti.js';
import { euro } from '../../core/numeri.js';
import { formatoBreve } from '../../core/date.js';

/** '10% del totale' oppure '€ 200 a evento'. */
export const testoFee = (fee) => (!fee ? 'Nessuna fee'
  : fee.tipo === 'percentuale' ? `${fee.valore}% del totale` : `${euro(fee.valore)} a evento`);

/** Il partner di un evento: { tipo, nome } oppure null. La location partner sta tra le location. */
export function partnerEvento(dati, e) {
  if (!e.partner) return null;
  const elenco = e.partner.tipo === 'Location' ? dati.location : (dati.partner || []);
  const p = elenco.find((x) => x.id === e.partner.id);
  return p ? { tipo: e.partner.tipo, nome: p.nome } : null;
}

/** Somma delle spese «Fee partner» dell'evento. */
export const feeEvento = (dati, e) => dati.spese
  .filter((s) => s.eventoId === e.id && s.categoria === 'Fee partner')
  .reduce((t, s) => t + s.importo, 0);

export function render(ctx) {
  const { dati } = ctx;
  const partner = dati.partner || [];
  const locationPartner = dati.location.filter((l) => l.fee);
  // Eventi non cancellati arrivati da quel partner (una location o un partner dell'elenco).
  const eventiDi = (location, id) => dati.eventi.filter((e) => e.partner && e.stato !== 'Cancellato'
    && (e.partner.tipo === 'Location') === location && e.partner.id === id);

  const colonne = [
    {
      titolo: 'Partner',
      valore: (p) => h('div', { class: 'cella-evento' },
        h('span', { class: 'cella-evento-titolo' }, p.nome),
        h('span', { class: 'cella-evento-sotto' }, p.tipo)),
    },
    { titolo: 'Fee', valore: (p) => testoFee(p.fee) },
    { titolo: 'Telefono', valore: (p) => p.telefono || 'Non indicato' },
    { titolo: 'Eventi', valore: (p) => String(eventiDi(false, p.id).length), allinea: 'destra' },
  ];
  const colonneLocation = [
    {
      titolo: 'Location',
      valore: (l) => h('div', { class: 'cella-evento' },
        h('span', { class: 'cella-evento-titolo' }, l.nome),
        h('span', { class: 'cella-evento-sotto' }, l.citta)),
    },
    { titolo: 'Fee', valore: (l) => testoFee(l.fee) },
    { titolo: 'Eventi', valore: (l) => String(eventiDi(true, l.id).length), allinea: 'destra' },
  ];

  const conPartner = dati.eventi
    .filter((e) => partnerEvento(dati, e) && e.stato !== 'Cancellato')
    .sort((a, b) => (a.data || '9999').localeCompare(b.data || '9999'));
  const colonneEventi = [
    {
      titolo: 'Evento',
      valore: (e) => h('div', { class: 'cella-evento' },
        h('span', { class: 'cella-evento-titolo' }, e.titolo),
        h('span', { class: 'cella-evento-sotto' }, e.data ? formatoBreve(e.data) : 'Data da definire')),
    },
    { titolo: 'Partner', valore: (e) => { const p = partnerEvento(dati, e); return `${p.tipo} · ${p.nome}`; } },
    { titolo: 'Stato', valore: (e) => e.stato },
    { titolo: 'Fee', valore: (e) => (feeEvento(dati, e) ? euro(feeEvento(dati, e)) : 'Da inserire'), allinea: 'destra' },
  ];

  return h('div', { class: 'pagina-anagrafica' },
    intestazione({
      titolo: 'Partner',
      sottotitolo: 'Chi ti porta clienti: wedding planner, fotografi e location partner. Non hanno un accesso all’app, sono un costo.',
      azioni: [bottoneSolaLettura('Nuovo partner', ctx, { variante: 'primario', icona: 'plus' })],
    }),
    card({ titolo: 'Elenco partner', conteggio: partner.length, piatto: true },
      tabella(colonne, partner, { vuoto: 'Nessun partner in elenco.', etichetta: 'Elenco partner' })),
    card({ titolo: 'Location partner', conteggio: locationPartner.length, piatto: true },
      tabella(colonneLocation, locationPartner, { vuoto: 'Nessuna location partner.', etichetta: 'Location partner' })),
    card({
      titolo: 'Eventi con partner', conteggio: conPartner.length, piatto: true,
      sottotitolo: 'La fee entra tra le spese dell’evento e nel margine.',
    },
    tabella(colonneEventi, conPartner, {
      vuoto: 'Nessun evento arrivato da un partner.', etichetta: 'Eventi con partner',
      suRiga: (e) => ctx.vai(`#/eventi/${encodeURIComponent(e.id)}`),
    })));
}
