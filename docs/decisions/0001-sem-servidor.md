# 1. Sem servidor: um ficheiro de preços por dia

**Decisão.** O GitHub Actions recolhe os preços e publica `catalog.json` no ramo `catalog` deste repositório. A app descarrega o ficheiro.

**Porquê.** É para uso próprio, os preços mudam uma vez por dia e o ficheiro cabe no telemóvel. Não há custos nem contas para gerir, e o histórico fica no Git.

**Consequência.** Enquanto o repositório for privado, a app precisa de um token de leitura. Se passar a negócio, muda-se o endereço para um alojamento próprio, sem mexer no resto.
