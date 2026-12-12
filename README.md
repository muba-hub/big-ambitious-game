# Do Zero ao Império

Jogo de simulação de negócios para o navegador. Você chega à cidade fictícia de
**Porto Celeste** com R$ 3.000 e precisa virar magnata (R$ 1 milhão de patrimônio):
alugar pontos comerciais, montar lojas, comprar estoque, definir preços, contratar
equipe, anunciar e expandir para bairros mais ricos.

## Como rodar

Não há build. Abra `index.html` num servidor estático, por exemplo:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000
```

O progresso é salvo automaticamente no `localStorage` do navegador (todo dia do jogo,
a cada 30 s e ao fechar a aba).

## O que tem no jogo

- **Cidade com 5 bairros** (Vila Operária, Jardim das Palmeiras, Centro Histórico,
  Distrito Financeiro, Orla Dourada), cada um com movimento, poder de compra, curva de
  horário, procura por tipo de negócio e concorrência próprios. Ciclo de dia e noite.
- **8 tipos de negócio**: mercadinho, cafeteria, floricultura, lanchonete, sorveteria,
  livraria, boutique e loja de eletrônicos.
- **Montagem da loja em grade**, com 20 equipamentos (caixas, expositores, mesas,
  decoração, climatizador, lixeira, provador). A loja precisa manter caminho livre até a porta.
- **Clientes simulados um a um**: entram, andam até os expositores (busca de caminho),
  desistem se o preço está alto ou o produto acabou, fazem fila no caixa, sentam nas
  mesas e saem satisfeitos ou não. A satisfação vira reputação, que traz mais clientes.
- **Estoque e logística**: depósito com capacidade, pedidos normais (chegam às 6h) ou
  expressos (+30%), reposição dos expositores.
- **Equipe**: atendentes, repositores, limpeza e gerente (pedidos automáticos), com
  habilidade, traços de personalidade, faltas e salário por hora.
- **Vida do jogador**: energia, bicos para juntar dinheiro, dormir, moradias melhores.
- **Finanças**: DRE do dia, gráfico de lucro, empréstimos, juros, aluguel e impostos semanais,
  compra de imóveis.
- **Marketing, clima e eventos aleatórios** (feriado, festival, fiscalização sanitária,
  crítico, equipamento quebrado, promoção no atacado, post viral).
- **8 níveis e 15 metas** que guiam a progressão.

## Estrutura

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Estrutura da página |
| `css/style.css` | Visual (tema claro e escuro) |
| `js/data.js` | Dados: produtos, equipamentos, negócios, bairros, metas |
| `js/core.js` | Utilidades, estado, salvar e carregar |
| `js/sim.js` | Simulação: tempo, clientes, equipe, economia, eventos |
| `js/render.js` | Desenho em canvas da cidade e das lojas |
| `js/ui.js` | Painéis, diálogos e controles |
| `js/main.js` | Inicialização e laço principal |

## Atalhos

- Espaço: pausar e continuar
- 1, 2, 3: velocidades
- Esc: cancelar construção ou fechar diálogo
