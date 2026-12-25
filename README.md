# Cestu

App móvel que te diz onde fazer hoje as compras de supermercado em Portugal, contando com os preços e com a viagem.

- **Pesquisa** por produto, marca ou código de barras, com todas as marcas e o supermercado de cada uma
- **Carrinho** que indica a loja mais barata, ou duas quando compensa
- **Trocas** por marcas equivalentes mais baratas
- **Lojas** perto de ti, com Google Maps e Waze
- **Português e inglês**, preparado para mais línguas

| Supermercado | Preços |
|---|---|
| Pingo Doce, Auchan | Recolha todas as noites |
| Lidl, Aldi | Recolha todas as noites, só da parte do sortido que publicam |
| Continente, Mercadona | Registados por ti na app, mais os do Open Prices ([porquê](docs/decisions/0002-continente-mercadona.md)) |

## Começar

Precisas de Node 24.

```bash
npm install
npm run mobile
```

Lê o código QR com a app Expo Go. A app já traz preços; para os receber todos os dias, segue ["Ligar a atualização diária"](docs/user-guide.md#ligar-a-atualização-diária).

## Instalar no telemóvel

1. Cria uma conta em [expo.dev](https://expo.dev) e corre `npx eas-cli init`.
2. Guarda um token do Expo no segredo `EXPO_TOKEN` do repositório.
3. No GitHub, Actions > **Release** > Run workflow, perfil `preview`. O link do instalador aparece no expo.dev.

## Testar

```bash
npm run check   # tipos, lint, formato, documentação e testes unitários
npm run e2e     # Playwright, um ficheiro por funcionalidade
```

Na primeira vez, corre `npx playwright install chromium`.

## CI/CD

| Workflow | Quando | O que faz |
|---|---|---|
| CI | Cada PR e `main` | Verificações, Playwright, pacotes iOS e Android |
| Prices | Todas as noites | Recolhe preços e publica-os no ramo `catalog`; abre um issue se uma loja falhar |
| Release | Tag `v*` ou à mão | Cria os instaladores com o EAS |

## Documentação

- [Guia do utilizador](docs/user-guide.md) ([English](docs/user-guide.en.md))
- [Arquitetura](docs/architecture.md) e [decisões](docs/decisions/0001-sem-servidor.md)
- [Contexto para agentes de IA](context.md), [regras Expo](AGENTS.md) e skills em `.claude/skills/`
- [Desenho original](docs/superpowers/specs/2026-12-25-cestu-design.md)

## Antes de um lançamento público

Os termos dos sites e os direitos sobre as bases de dados têm de ser vistos por um jurista. O repositório é privado por isso. Dados do OpenStreetMap e do Open Prices: licença ODbL, com atribuição.
