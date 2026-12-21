// SPDX-License-Identifier: MIT
// Dados Schema.org → intervalos de fim exclusivo → iCalendar ou Google Agenda.
const DIA = 86400000;
const dataISO = /^\d{4}-\d{2}-\d{2}$/;
const horaISO = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/;
const iso = ms => new Date(ms).toISOString().slice(0, 10);
const texto = v => typeof v === 'string' ? v.trim() : '';

function lerData(s) {
  const data = dataISO.test(s) ? s : horaISO.exec(s)?.[1];
  const ms = Date.parse(s);
  if (!data || !Number.isFinite(ms) || iso(Date.parse(data)) !== data)
    throw new Error('Data inválida ou horário sem fuso: ' + s);
  return ms;
}

export function diaLocal(ms, fuso) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(ms);
  const valor = tipo => partes.find(p => p.type === tipo).value;
  return [valor('year'), valor('month'), valor('day')].join('-');
}

export function* eventos(no) {
  if (Array.isArray(no)) {
    for (const item of no) yield* eventos(item);
  } else if (no && typeof no === 'object') {
    if ([no['@type']].flat().some(tipo => /^(?:https?:\/\/schema\.org\/)?Event$/.test(tipo)))
      yield no;
    if (no['@graph']) yield* eventos(no['@graph']);
    if (no.itemListElement) yield* eventos(no.itemListElement);
    if (no.item) yield* eventos(no.item);
  }
}

function linkSeguro(url, fonte) {
  const u = new URL(texto(url) || fonte, fonte);
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Link inválido');
  return u.href;
}

export function preparar(dados, {fonte, fuso, folgas = {}}) {
  const lista = [], avisos = [], vistos = new Set();
  for (const item of eventos(dados)) {
    const nome = texto(item.name);
    try {
      if (!nome) throw new Error('Falta o nome do evento');
      if (/Event(Cancelled|Postponed)$/.test(item.eventStatus)) continue;
      const inicio = texto(item.startDate), fim = texto(item.endDate);
      const integral = dataISO.test(inicio);
      const de = lerData(inicio);
      if (fim && dataISO.test(fim) !== integral) throw new Error('Datas de tipos diferentes');
      if (!integral && !fim) throw new Error('Falta a hora de término');
      const ate = (fim ? lerData(fim) : de) + (integral ? DIA : 0);
      if (ate <= de) throw new Error('Término anterior ou igual ao início');
      const local = texto(item.location?.name) || texto(item.location);
      const chave = nome + '|' + inicio;
      const id = JSON.stringify([texto(item['@id']) || nome, inicio, local, fonte]);
      if (vistos.has(id)) continue;
      const pausas = [...new Set(folgas[chave] || [])].map(lerData).sort((a,b) => a-b);
      let cursor = de;
      const intervalos = [];
      for (const pausa of pausas) {
        if (!integral || pausa % DIA || pausa < de || pausa >= ate)
          throw new Error('Confira os dias de fechamento');
        if (pausa > cursor) intervalos.push([cursor, pausa]);
        cursor = pausa + DIA;
      }
      if (cursor < ate) intervalos.push([cursor, ate]);
      if (!intervalos.length) continue;
      const dia = ms => integral ? iso(ms) : diaLocal(ms, fuso);
      lista.push({id, nome, local, descricao: texto(item.description),
        url: linkSeguro(item.url, fonte), integral, intervalos,
        primeiro: dia(de), ultimo: dia(ate - 1),
        ocorre: data => intervalos.some(([a,b]) => dia(a) <= data && data <= dia(b - 1)),
        ativo: agora => integral ? diaLocal(agora, fuso) <= dia(intervalos.at(-1)[1] - 1) : agora < ate
      });
      vistos.add(id);
    } catch (erro) {
      avisos.push((nome || 'Evento sem nome') + ' — ' + erro.message);
    }
  }
  lista.sort((a,b) => a.primeiro.localeCompare(b.primeiro) || a.intervalos[0][0] - b.intervalos[0][0]);
  return {lista, avisos};
}

const compacto = (ms, integral = false) => (integral ? iso(ms) : new Date(ms).toISOString())
  .replace(/[-:]/g, '').replace('.000Z', 'Z');
const escapar = s => s.replace(/[\x00-\x09\x0b\x0c\x0e-\x1f\x7f]/g, ' ')
  .replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');

function dobrar(linha) {
  const codificador = new TextEncoder();
  let bytes = 0, resultado = '';
  for (const caractere of linha) {
    const n = codificador.encode(caractere).length;
    if (bytes + n > 75) {
      resultado += '\r\n ';
      bytes = 1;
    }
    resultado += caractere;
    bytes += n;
  }
  return resultado;
}

export function calendario(lista, agora = Date.now()) {
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Agenda Aberta//Calendario 1.0//PT'];
  for (const e of lista) {
    const tipo = e.integral ? ';VALUE=DATE:' : ':';
    for (const [a,b] of e.intervalos) {
      linhas.push('BEGIN:VEVENT', 'UID:' + encodeURIComponent(e.id) + '-' + a + '@agenda-aberta',
        'DTSTAMP:' + compacto(Math.floor(agora/1000)*1000),
        'DTSTART' + tipo + compacto(a, e.integral), 'DTEND' + tipo + compacto(b, e.integral),
        'SUMMARY:' + escapar(e.nome));
      if (e.local) linhas.push('LOCATION:' + escapar(e.local));
      if (e.descricao) linhas.push('DESCRIPTION:' + escapar(e.descricao));
      linhas.push('URL:' + e.url, 'TRANSP:TRANSPARENT', 'END:VEVENT');
    }
  }
  return [...linhas, 'END:VCALENDAR'].map(dobrar).join('\r\n') + '\r\n';
}

export function googleAgenda(e) {
  if (e.intervalos.length !== 1) return null;
  const datas = e.intervalos[0].map(ms => compacto(ms, e.integral)).join('/');
  const query = new URLSearchParams({action:'TEMPLATE', text:e.nome, dates:datas,
    location:e.local, details:[e.descricao, e.url].filter(Boolean).join('\n')});
  return 'https://calendar.google.com/calendar/render?' + query;
}
