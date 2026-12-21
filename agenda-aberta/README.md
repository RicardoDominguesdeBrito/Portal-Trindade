# Agenda Aberta

Uma agenda de eventos para sites de cidades, paróquias e associações. Lê o JSON-LD já publicado no site, permite escolher um dia, copiar a programação e salvar os eventos no calendário. Funciona sem cadastro, banco de dados, chaves de API ou bibliotecas externas.

[Abrir a Agenda Aberta de Trindade](https://www.trindadeportal.com.br/agenda-aberta/) · [Ver a fonte dos eventos](../agenda.html) · [Licença MIT](LICENSE)

## Para quem visita

- Selecione **Hoje** ou escolha uma data. **Todos** mostra os eventos em andamento e os próximos.
- **Copiar programação** prepara texto para colar no WhatsApp. A ferramenta não envia mensagens.
- **Google Agenda** abre um evento para conferir e salvar. Para eventos com intervalos separados, use **Salvar (.ics)**. Importe o arquivo no calendário de sua preferência.
- **Baixar todos** reúne os eventos da lista filtrada. O arquivo inclui o período inteiro de cada evento, mesmo quando você escolhe um único dia. É uma cópia estática. Confira mudanças na fonte antes de sair.

## Testar localmente

Na raiz do repositório, execute `python3 -m http.server 8000 --bind 127.0.0.1` e abra [a página local](http://127.0.0.1:8000/agenda-aberta/). Abrir o HTML diretamente pelo gerenciador de arquivos pode bloquear a leitura dos dados.

Para testar o conversor e gerar um calendário, use Node.js 20 ou mais recente. Não é preciso instalar pacotes.

```sh
cd agenda-aberta
node --test test/*.test.js
node exportar.js ../agenda.html > agenda.ics
```

O comando exporta todos os registros válidos da fonte, inclusive históricos. Aceita também um arquivo JSON e a URL pública para resolver links relativos, por exemplo `node exportar.js eventos.json https://example.org/agenda > eventos.ics`. Em caso de dados inválidos, retorna erro. Confira o resultado antes de substituir um arquivo publicado.

## Adaptar ao seu município

1. Copie esta pasta com o arquivo de licença. Ajuste os nomes e os links em `index.html`, `pagina.js` e `exportar.js`.
2. Publique uma página `agenda.html` um nível acima, no mesmo domínio, ou altere a fonte em `pagina.js`. Inclua um bloco como este. Os dados abaixo são fictícios.

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Event",
  "name": "Feira de livros",
  "startDate": "2027-06-05",
  "endDate": "2027-06-07",
  "location": {"@type": "Place", "name": "Praça Central"},
  "description": "Troca de livros usados.",
  "url": "/feira.html"
}
</script>
```

3. Em `config.js`, ajuste o fuso e substitua as folgas locais. Se a feira fechar no domingo, use `folgas: { "Feira de livros|2027-06-05": ["2027-06-06"] }`. Se não houver pausas, use `folgas: {}`.
4. Confira a lista no celular e o arquivo gerado. Ao atualizar nome ou início de um evento com folgas, atualize também sua chave em `config.js`. O conversor não deduz dias fechados a partir da descrição.

## Regras e limites

- Aceita eventos Schema.org do tipo `Event` em objeto, lista, `@graph` e `ItemList`. Não interpreta recorrências. Publique cada ocorrência separadamente.
- Uma data sem horário ocupa o dia inteiro. O último dia informado é inclusivo. Em iCalendar o fim é exclusivo, por isso o arquivo usa o dia seguinte.
- Com horário, informe início e fim com fuso explícito, como `2027-06-05T19:30-03:00`. O arquivo usa UTC. Eventos cancelados ou adiados ficam fora da lista.
- A página mostra um aviso quando há dados inválidos e preserva os válidos. A exportação por terminal interrompe o processamento nesses casos.
- A página lê a agenda no navegador. Somente ao abrir o Google Agenda os dados públicos do evento são encaminhados ao Google. Nenhuma conta é acessada automaticamente.

## Contribuições e licença

Para propor uma correção, inclua um exemplo mínimo de evento, resultado esperado e um teste em `test/`. Não inclua dados pessoais de visitantes.

A [licença MIT](LICENSE) cobre apenas o código novo, os testes e a documentação desta pasta. Marca, fotos, conteúdo editorial, dados da agenda e demais arquivos do Portal Trindade ficam fora dela.
