# Cestu: desenho da app

Data: 2026-12-25. Estado: **aprovado com alterações**.

> **Alterações pedidas pelo Óscar:** é uma app móvel, na linha da eat-train-sleep-repeat, e o primeiro PR traz todas as funcionalidades.
>
> **Consequências:** Expo e React Native em vez de Next.js; um ficheiro diário de preços em vez de Postgres e Vercel (decisão 1). Não há mapa embutido: a lista de lojas abre o Google Maps ou o Waze. O Continente não é contornado (decisão 2). Onde este texto e `docs/architecture.md` diferirem, vale a arquitetura.

## Objetivo

Responder a "onde faço hoje estas compras, tudo contado?". Primeiro para uso próprio; se correr muito bem, passa a negócio.

**Pedido pelo Óscar:** comparar preços por produto e marca; carrinho que indica o supermercado mais barato; lojas próximas com Google Maps ou Waze; preços prontos às 8h; Portugal primeiro, preparado para várias línguas; Lidl, Pingo Doce, Auchan, Mercadona, Continente e Aldi; repositório preparado para agentes de IA, com testes e CI/CD.

**Proposto por mim:** custo da viagem no total, compra dividida por duas lojas, trocas por marcas equivalentes e registo manual de preços.

**Fora da primeira versão:** contas de utilizador, pagamentos, encomendas, apps nativas, histórico visível, alertas e leitura de talões.

**Seria um falhanço:** recomendar uma loja com base em preços errados, antigos ou incompletos sem o dizer.

## Fontes de preços (verificado em 2026-12-25)

| Cadeia | O que se observou | Fonte na v1 |
|---|---|---|
| Pingo Doce | 16 664 URLs de produto no sitemap; preço na página testada | Recolha diária |
| Auchan | 61 432 URLs, inclui não alimentar; preço e código de barras na página testada | Recolha diária, só alimentar e casa |
| Lidl | 302 URLs, inclui não alimentar; preço em 6 de 7 páginas | Recolha diária, catálogo parcial |
| Aldi | 428 URLs, inclui não alimentar; preço nas 5 páginas de produto testadas | Recolha diária, catálogo parcial |
| Continente | Página inicial e sitemap devolvem 403 ao acesso automático | Registo manual; pedir acesso autorizado |
| Mercadona | O site oficial diz não ter venda online em Portugal; devolve 403 | Registo manual |

Regras de recolha: respeitar o robots.txt, ritmo baixo, identificar o cliente de forma genérica, e **não contornar bloqueios**. Os termos de utilização e os direitos sobre as bases de dados têm de ser revistos por um jurista antes de qualquer lançamento público.

## Funcionalidades da v1

1. **Pesquisa.** "manteiga" mostra todas as marcas e cadeias, ordenadas por preço por kg/l/unidade. Cada preço mostra cadeia, data e origem.
2. **Carrinho.** Cada linha é um produto exato ou genérico ("manteiga, qualquer marca"), com quantidade. Fica guardado no dispositivo.
3. **Onde comprar.** Total por cadeia, e a melhor combinação de duas lojas, com o custo da viagem.
4. **Trocas.** Propõe produtos equivalentes mais baratos; nunca troca sem confirmação.
5. **Lojas próximas.** Lista e mapa, com botões para Google Maps e Waze. Sem permissão de localização, aceita código postal ou localidade.
6. **Registar preço.** Formulário protegido: cadeia, produto, preço, data. Serve o Continente e a Mercadona.
7. **Línguas.** Português e inglês, sem textos escritos diretamente no código.

```
Carrinho (12 produtos)
1. Pingo Doce   34,10 € + 0,90 € viagem = 35,00 €   [Maps] [Waze]
2. Auchan       33,20 € + 2,60 € viagem = 35,80 €   [Maps] [Waze]
Lidl            faltam 5 de 12 produtos: não comparável
```
(valores de exemplo)

## Regras

- Só entram no ranking cadeias com todos os produtos; as outras aparecem à parte, com o que falta.
- Um preço recolhido há mais de 48 h, ou registado à mão há mais de 30 dias, aparece como antigo e não entra no ranking.
- O preço online pode não ser o da prateleira; a app di-lo junto dos resultados.
- Preços de cartão ou promoção ficam separados do preço normal. O ranking usa promoções abertas a todos, não as que exigem cartão.
- Viagem = distância estimada, ida e volta, × custo por km (0,15 € por omissão, editável). A distância é em linha reta × 1,3 e é indicada como estimativa.
- Produtos ligam-se entre cadeias por código de barras. Sem ele, por marca, nome e quantidade; ligações duvidosas ficam por rever e não são usadas.
- Marcas próprias são "equivalentes", nunca "o mesmo produto".
- A localização é usada no dispositivo e não é guardada.

## Abordagens

| | Vantagem | Custo |
|---|---|---|
| **A. Web app instalável, recolha agendada à parte (recomendada)** | Um só código para telemóvel e computador; falhas de recolha não afetam a app | Sem presença nas lojas de apps no início |
| B. App nativa com servidor próprio | Melhor leitura de códigos e notificações | Mais trabalho antes de validar os dados |
| C. Comprar dados a um fornecedor | Menos manutenção; pode cobrir mais cadeias | Mensalidade, e a legalidade da origem continua por confirmar |

Escolha: por confirmar pelo Óscar. C pode ser juntada mais tarde, porque cada cadeia é uma fonte independente.

## Como é feito

- **App:** Next.js e TypeScript, instalável no telemóvel.
- **Dados:** Postgres (Supabase). Entidades: cadeia, loja, produto, oferta da cadeia, observação de preço, ligação entre produtos, execução da recolha.
- **Recolha:** um adaptador por cadeia, com a mesma interface; GitHub Actions de madrugada, com margem para repetir antes das 8h de Lisboa.
- **Falhas:** se uma cadeia falhar ou o número de preços cair mais de 30 %, os dados novos dessa cadeia são rejeitados, mantêm-se os anteriores com a sua data, e é aberto um alerta.
- **Lojas:** OpenStreetMap, com atribuição.
- **Alojamento:** Vercel. O repositório começa privado.

## Qualidade e trabalho com IA

- Unitários: preço por unidade, ligação de produtos, carrinho, viagem e cada adaptador, com páginas guardadas em vez de sites reais.
- Playwright: um conjunto por cada uma das 7 funcionalidades, com dados fixos.
- CI em cada PR: lint, tipos, unitários, Playwright e build. Publicação após merge em `main`.
- Contexto: `AGENTS.md` (comum a todos os agentes) e `CLAUDE.md` que o importa, `docs/architecture.md`, `docs/user-guide.md` (PT e EN) e decisões em `docs/decisions/`.
- Skills em `.claude/skills/`: adicionar cadeia, corrigir recolha, adicionar língua, criar funcionalidade com testes.
- Manter tudo atual: o modelo de PR exige rever documentação e skills, e o CI falha com ligações internas partidas.

## Ordem de construção

1. Base do repositório, CI e contexto para IA
2. Recolha do Pingo Doce e do Auchan, com pesquisa
3. Lidl, Aldi e registo manual
4. Carrinho e trocas
5. Lojas, viagem e mapas
6. Inglês, guia do utilizador e publicação

**Critério para continuar após a etapa 2:** numa amostra de 50 produtos comuns, pelo menos 95 % das ligações entre Pingo Doce e Auchan estão certas.
