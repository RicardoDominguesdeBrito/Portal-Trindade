// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {preparar, calendario, googleAgenda, diaLocal} from '../calendario.js';

const config = {fonte:'https://example.org/agenda.html', fuso:'America/Sao_Paulo'};
const base = {'@type':'Event', name:'Feira', startDate:'2026-12-20'};
const unico = dados => preparar({...base, ...dados}, config).lista[0];
const exportar = e => calendario([e], 0).replace(/\r\n /g, '');

test('lê grafo, lista e evento direto, sem duplicar', () => {
  const dados = [{'@graph':[base, {'@type':'WebPage'}]}, base,
    {itemListElement:[{item:{...base,name:'Banda', startDate:'2026-12-18'}}]}];
  assert.deepEqual(preparar(dados, config).lista.map(e => e.nome), ['Banda','Feira']);
});

test('um dia sem horário ocupa somente aquele dia', () => {
  const e = unico({});
  assert.match(exportar(e), /DTSTART;VALUE=DATE:20261220\r\nDTEND;VALUE=DATE:20261221/);
  assert.equal(new URL(googleAgenda(e)).searchParams.get('dates'), '20261220/20261221');
  assert.ok(e.ativo(Date.parse('2026-12-21T02:59:00Z')));
  assert.ok(!e.ativo(Date.parse('2026-12-21T03:00:00Z')));
});

test('exclui folgas e preserva o último dia inclusive na virada de ano', () => {
  const {lista:[e]} = preparar({...base, endDate:'2027-01-03'},
    {...config, folgas:{'Feira|2026-12-20':['2026-12-31','2026-12-24']}});
  assert.deepEqual(['2026-12-23','2026-12-24','2026-12-25','2026-12-31','2027-01-03','2027-01-04']
    .map(e.ocorre), [true,false,true,false,true,false]);
  assert.equal(googleAgenda(e), null);
  const ics = exportar(e);
  assert.equal(new Set(ics.match(/^UID:.*$/gm)).size,3);
  assert.match(ics, /DTEND;VALUE=DATE:20270104/);
});

test('converte horários para UTC, inclusive ao atravessar a meia-noite', () => {
  const e = unico({startDate:'2026-12-31T21:00-03:00',endDate:'2027-01-01T03:00-03:00'});
  assert.match(exportar(e), /DTSTART:20270101T000000Z\r\nDTEND:20270101T060000Z/);
  assert.ok(e.ocorre('2026-12-31') && e.ocorre('2027-01-01'));
  assert.ok(!e.ativo(Date.parse('2027-01-01T06:00:00Z')));
  assert.equal(diaLocal(Date.parse('2027-01-01T00:30Z'), config.fuso), '2026-12-31');
});

test('término à meia-noite não ocupa o dia seguinte', () => {
  const e = unico({startDate:'2026-12-31T21:00-03:00',endDate:'2027-01-01T00:00-03:00'});
  assert.equal(e.ocorre('2027-01-01'),false);
});

test('descarta cancelados e adiados', () => {
  const dados = ['EventCancelled','EventPostponed'].map(s => ({...base,eventStatus:'https://schema.org/'+s}));
  assert.deepEqual(preparar(dados,config),{lista:[],avisos:[]});
});

test('isola entradas inválidas e limita links a HTTP e HTTPS', () => {
  const ruins = [{startDate:'2026-02-30'},{endDate:'2026-12-19'},{startDate:'2026-12-20T09:00'},
    {startDate:'2026-12-20T09:00Z'},{url:'javascript:alert(1)'},{name:''}];
  const {lista,avisos} = preparar([...ruins.map(x => ({...base,...x})),{...base,url:'/feira'}],config);
  assert.equal(avisos.length,ruins.length);
  assert.equal(lista[0].url,'https://example.org/feira');
});

test('escapa texto, impede quebra de campos e respeita 75 bytes por linha', () => {
  const e = unico({name:'Música 🎶'.repeat(18), description:'a,b;c\\d\r\nBEGIN:VEVENT'});
  const ics = calendario([e]);
  for (const linha of ics.split('\r\n')) assert.ok(Buffer.byteLength(linha) <= 75);
  assert.ok(exportar(e).includes('SUMMARY:' + e.nome + '\r\n'));
  assert.ok(exportar(e).includes('DESCRIPTION:a\\,b\\;c\\\\d\\nBEGIN:VEVENT'));
  assert.equal(ics.match(/^BEGIN:VEVENT$/gm).length,1);
});

test('UID permanece igual em downloads sucessivos', () => {
  const uid = t => calendario([unico({})],t).replace(/\r\n /g,'').match(/^UID:.*$/m)[0];
  assert.equal(uid(0),uid(123456));
});
