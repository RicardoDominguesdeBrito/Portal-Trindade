// SPDX-License-Identifier: MIT
// Uso: node exportar.js ../agenda.html > agenda.ics
import {readFileSync} from 'node:fs';
import {calendario, preparar} from './calendario.js';
import {configurar} from './config.js';

function exportar(arquivo, fonte) {
  const entrada = readFileSync(arquivo, 'utf8');
  const tags = /<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi;
  const dados = arquivo.endsWith('.json') ? JSON.parse(entrada)
    : Array.from(entrada.matchAll(tags), m => JSON.parse(m[1]));
  const {lista, avisos} = preparar(dados, configurar(fonte));
  if (avisos.length) throw new Error(avisos.join('\n'));
  if (!lista.length) throw new Error('Nenhum evento disponível na fonte.');
  process.stdout.write(calendario(lista));
  console.error(lista.length + ' evento(s) exportado(s).');
}

try {
  exportar(process.argv[2] || '../agenda.html',
    process.argv[3] || 'https://www.trindadeportal.com.br/agenda.html');
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
