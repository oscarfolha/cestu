# Arquitetura

```
sites (Pingo Doce, Auchan, Lidl, Aldi) + Open Prices
        │  todas as noites, GitHub Actions (.github/workflows/prices.yml)
        ▼
pipeline/  lê, valida e liga produtos ──► catalog.json no ramo `catalog`
                                                   │  HTTPS
                                                   ▼
telemóvel: catálogo + preços registados + carrinho + localização ──► src/domain/basket.ts ──► ecrãs
```

Não há servidor. O carrinho, os preços registados e a localização ficam no telemóvel.

## Recolha

1. `pipeline/collect.ts` corre os quatro adaptadores ao mesmo tempo, com 0,7 s entre pedidos ao mesmo site.
2. `pipeline/select.ts` escolhe as páginas: primeiro os produtos do dia a dia (`src/domain/productTypes.ts`), depois os que não são vistos há mais tempo. O limite é de 1600 páginas por loja e por noite.
3. Cada adaptador em `pipeline/adapters/` transforma uma página num preço.
4. `pipeline/merge.ts` rejeita recolhas suspeitas e mantém os preços anteriores com a data deles.
5. `src/domain/matching.ts` liga o mesmo produto entre cadeias.

Os horários do GitHub são em UTC e podem atrasar. Por isso há uma recolha às 03:17 UTC e uma segunda às 05:23 UTC, que só trabalha se a primeira não acabou.

## Na app

- `src/stores/catalog.ts` usa o catálogo mais recente entre o incluído na app, o guardado e o da rede. Sem rede, continua com o que tem.
- `src/domain/freshness.ts` decide que preços contam: 48 horas para os sites, 30 dias para os registados e o Open Prices.
- `src/domain/basket.ts` calcula cada cadeia, a melhor combinação de duas e as trocas.
- A viagem é uma estimativa: linha reta × 1,3, ida e volta, × custo por km.

## Limites conhecidos

- O preço do site pode não ser o da prateleira.
- Pingo Doce e Aldi não publicam código de barras. A ligação por marca, nome e quantidade é cautelosa e deixa produtos por ligar.
- O Pingo Doce tem cerca de 14 mil páginas e o Auchan 28 mil. Só os produtos do dia a dia são lidos todas as noites; os outros podem aparecer como preço antigo.
- Lidl e Aldi só publicam parte do sortido.
