# 3. Testes funcionais com Playwright sobre a versão web

**Decisão.** A app é para iOS e Android. Os testes funcionais correm na versão web do mesmo código, em tamanho de telemóvel.

**Porquê.** São rápidos o suficiente para correr em cada PR e cobrem cada funcionalidade de ponta a ponta.

**Consequência.** Câmara, porta-chaves, ficheiros e separadores nativos não são testados assim. Têm de ser vistos num telemóvel antes de cada versão.
