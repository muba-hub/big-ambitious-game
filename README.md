# Do Zero ao Império

Jogo de simulação de negócios para o navegador. Você desembarca em **Nova York** com
US$ 4.000 e um quarto dividido no Queens, e precisa virar magnata (US$ 1 milhão de patrimônio):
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

- **Nova York com 5 bairros** (Queens, Brooklyn, Coney Island, Midtown e Wall Street),
  cada um com movimento, poder de compra, curva de horário, procura por tipo de negócio e
  concorrência próprios. O panorama tem metrô elevado, Ponte do Brooklyn, telões de
  Times Square, roda-gigante, táxis amarelos e ciclo de dia e noite.
- **Estações do ano** a cada 14 dias, com chuva, ondas de calor e neve. Coney Island lota
  no verão e esvazia no inverno.
- **8 tipos de negócio**: bodega, cafeteria, floricultura, hamburgueria, sorveteria,
  livraria, boutique e loja de eletrônicos.
- **Montagem da loja em grade**, com 20 equipamentos (caixas, expositores, mesas,
  decoração, ar-condicionado, lixeira, provador). A loja precisa manter caminho livre até a porta.
- **Clientes simulados um a um**: entram, andam até os expositores (busca de caminho),
  desistem se o preço está alto ou o produto acabou, fazem fila no caixa, sentam nas
  mesas e saem satisfeitos ou não. A satisfação vira reputação, que traz mais clientes.
- **Estoque e logística**: depósito com capacidade, pedidos normais (chegam às 6h) ou
  expressos (+30%). As entregas enchem primeiro os expositores do produto e o resto vai para
  o depósito; durante o dia é preciso repor os expositores (você ou um repositor).
- **Equipe**: atendentes, repositores, limpeza e gerente, com habilidade, traços de
  personalidade, faltas e salário por hora.
- **Gerente**: com um salário só (dividido entre as lojas abertas), cuida de até 3 lojas
  pequenas, 2 médias ou 1 média e 1 pequena do mesmo bairro; loja grande ou enorme tem
  gerente só dela. Ele deixa as equipes 10% mais rápidas e, se faltar, nenhuma delas recebe pedido
  naquela noite. Calcula sozinho quanto manter de cada produto pelas vendas dos últimos dias
  (e pelos clientes que ficaram sem), faz os pedidos às 21h e sugere investimentos na aba
  Loja: expositores quando o depósito não comporta tudo, caixas, mesas, lixeira, decoração,
  ar-condicionado, contratações e consertos. Cada sugestão pode ser comprada e instalada
  com um toque, posicionada à mão ou adiada.
- **Horário de funcionamento**: um gráfico mostra a previsão de lucro das vendas em cada hora
  de um dia típico da estação (com a reputação média dos últimos dias, os preços e a equipe
  de agora) e marca as horas que não pagam a equipe. O jogo sugere o melhor horário e o
  aplica com um toque.
- **RH do grupo** (libera com 4 lojas, US$ 300 por dia): cobre as faltas com temporários da
  agência (1,5× o salário de quem faltou), contrata quando uma loja precisa de gente por 2 dias
  seguidos (fila, expositores vazios, sujeira) ou na hora se a loja ficar sem atendente, troca
  quem falta 3 vezes ou mais em 14 dias e troca qualquer funcionário quando você pede (botão
  Trocar). Demitir atendente que sobra é opcional e começa desligado; se a fila voltar depois, ele
  recontrata no dia seguinte. Cada função pode ser desligada. Cada funcionário tem a própria
  frequência de faltas (média de 4% por dia); o histórico aparece na aba Equipe.
- **Resumo do dia** (aba Resumo): lucro de cada loja no fim do dia, da mais lucrativa para a
  menos, com vendas, margem, clientes e ocorrências (faltas, produtos que acabaram, desistências
  na fila). Cada loja abre as próprias contas (com o aluguel dividido pelos 7 dias da semana) e o
  total fecha com o resultado do caixa. Guarda os últimos 14 dias.
- **Vida do jogador**: energia, bicos para juntar dinheiro, dormir, moradias melhores.
- **Finanças**: DRE do dia, gráfico de lucro, empréstimos, juros, aluguel e impostos semanais,
  compra de imóveis.
- **Marketing, clima e eventos aleatórios** (feriado, praia lotada, desfile na Quinta
  Avenida, nevasca, maratona, compras de fim de ano, pane no metrô, inspeção sanitária,
  crítico, equipamento quebrado, promoção no atacado, post viral).
- **8 níveis e 16 metas** que guiam a progressão.

Saves da primeira versão (cidade fictícia, em reais) são convertidos automaticamente
para Nova York na primeira vez que o jogo abre.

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
