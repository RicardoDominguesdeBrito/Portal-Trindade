// SPDX-License-Identifier: MIT
import {preparar, calendario, googleAgenda, diaLocal} from './calendario.js';

import {configurar} from './config.js';
const config = configurar(new URL('../agenda.html', location.href).href);
const el = id => document.getElementById(id);
const hoje = () => diaLocal(Date.now(), config.fuso);
const dataBR = dia => dia.split('-').reverse().join('/');
const hora = ms => new Date(ms).toLocaleTimeString('pt-BR', {
  timeZone:config.fuso, hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});
let lista = [], visiveis = [];

function periodo(e) {
  const inicio = dataBR(e.primeiro);
  if (e.integral) return e.primeiro === e.ultimo ? inicio : inicio + ' a ' + dataBR(e.ultimo);
  const [a,b] = e.intervalos[0], final = diaLocal(b, config.fuso);
  return inicio + ' às ' + hora(a) + ' até ' +
    (final === e.primeiro ? '' : dataBR(final) + ' às ') + hora(b);
}

function baixar(eventos) {
  const blob = new Blob([calendario(eventos)], {type:'text/calendar;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'agenda-' + (el('data').value || hoje()) + '.ics';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function adicionar(pai, tag, valor, classe) {
  const no = document.createElement(tag);
  if (classe) no.className = classe;
  no.textContent = valor;
  pai.append(no);
  return no;
}

function cartao(e) {
  const artigo = adicionar(el('lista'), 'article', '');
  const selo = adicionar(artigo, 'div', '', 'selo');
  const iniciado = e.primeiro < hoje();
  const data = iniciado ? e.ultimo : e.primeiro;
  const mes = new Date(data + 'T12:00Z').toLocaleString('pt-BR', {month:'short',timeZone:'UTC'});
  if (iniciado) adicionar(selo, 'span', 'ATÉ');
  adicionar(selo, 'strong', data.slice(-2));
  adicionar(selo, 'span', mes.replace('.',''));
  selo.setAttribute('aria-hidden', 'true');
  const corpo = adicionar(artigo, 'div', '', 'corpo');
  adicionar(corpo, 'p', periodo(e), 'quando');
  adicionar(corpo, 'h3', e.nome);
  if (e.local) adicionar(corpo, 'p', e.local, 'local');
  if (e.descricao) adicionar(corpo, 'p', e.descricao);
  const botoes = adicionar(corpo, 'div', '', 'botoes');
  const google = googleAgenda(e);
  if (google) {
    const link = adicionar(botoes, 'a', 'Google Agenda ↗');
    link.href = google;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  adicionar(botoes, 'button', 'Salvar (.ics)').onclick = () => baixar([e]);
  if (e.url !== config.fonte) adicionar(botoes, 'a', 'Ver detalhes').href = e.url;
}

function mostrar(data = '') {
  el('feedback').textContent = '';
  el('manual').hidden = true;
  el('data').value = data;
  el('todos').setAttribute('aria-pressed', String(!data));
  el('hoje').setAttribute('aria-pressed', String(data === hoje()));
  visiveis = lista.filter(e => e.ativo(Date.now()) && (!data || e.ocorre(data)));
  const n = visiveis.length;
  el('titulo').textContent = (n === 0 ? 'Nenhum evento listado' : n === 1 ? '1 evento' : n + ' eventos')
    + (data ? ' em ' + dataBR(data) : ' na agenda');
  el('acoes').hidden = !n;
  el('baixar').hidden = n < 2;
  el('lista').replaceChildren();
  visiveis.forEach(cartao);
}

async function copiar() {
  const blocos = visiveis.map(e => [e.nome, periodo(e), e.local, e.descricao,
    e.url === config.fonte ? '' : e.url].filter(Boolean).join('\n'));
  const titulo = 'Agenda de Trindade (GO)' + (el('data').value ? ' • ' + dataBR(el('data').value) : '');
  const msg = [titulo, ...blocos, 'Portal Trindade\n' + config.fonte].join('\n\n');
  try {
    await navigator.clipboard.writeText(msg);
    el('feedback').textContent = 'Programação copiada. Cole no WhatsApp ou onde preferir.';
  } catch {
    el('manual').hidden = false;
    el('manual').value = msg;
    el('manual').select();
    el('feedback').textContent = 'Copie o texto selecionado abaixo.';
  }
}

async function iniciar() {
  const resposta = await fetch(config.fonte, {cache:'no-cache'});
  if (!resposta.ok) throw new Error('Agenda indisponível');
  const doc = new DOMParser().parseFromString(await resposta.text(), 'text/html');
  const dados = [];
  let falhas = 0;
  for (const tag of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try { dados.push(JSON.parse(tag.textContent)); } catch { falhas++; }
  }
  if (!dados.length) throw new Error('Sem dados estruturados');
  const resultado = preparar(dados, config);
  lista = resultado.lista;
  if (falhas || resultado.avisos.length) {
    el('aviso').textContent = 'Alguns dados não puderam ser lidos. Confira a agenda original.';
    console.warn(resultado.avisos);
  }
  el('data').min = hoje();
  el('data').onchange = () => mostrar(el('data').validity.valid ? el('data').value : '');
  el('hoje').onclick = () => mostrar(hoje());
  el('todos').onclick = () => mostrar();
  el('baixar').onclick = () => baixar(visiveis);
  el('copiar').onclick = copiar;
  el('filtros').hidden = false;
  mostrar();
}

iniciar().catch(() => {
  el('titulo').textContent = 'Não foi possível carregar os eventos. Consulte a agenda original.';
  el('acoes').hidden = true;
});
