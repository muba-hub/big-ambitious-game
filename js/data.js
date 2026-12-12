/* Do Zero ao Império — dados do jogo (Nova York) */
(() => {
const DZ = window.DZ = window.DZ || {};

DZ.LEVELS = [
  { n: 1, name: 'Sonhador', worth: 0 },
  { n: 2, name: 'Empreendedor', worth: 8000 },
  { n: 3, name: 'Comerciante', worth: 25000 },
  { n: 4, name: 'Empresário', worth: 60000 },
  { n: 5, name: 'Investidor', worth: 130000 },
  { n: 6, name: 'Barão do comércio', worth: 280000 },
  { n: 7, name: 'Tubarão', worth: 550000 },
  { n: 8, name: 'Magnata', worth: 1000000 },
];

DZ.PRODUCTS = {
  cafe:        { n: 'Café coado',       c: 0.63, r: 4,  col: '#5b3a29' },
  capuccino:   { n: 'Cappuccino',       c: 1.04, r: 6,  col: '#c89f74' },
  pao_queijo:  { n: 'Bagel',            c: 0.69, r: 4,  col: '#e2b26b' },
  bolo:        { n: 'Cheesecake',       c: 1.97, r: 8,  col: '#f3dca0' },
  suco:        { n: 'Smoothie',         c: 2.06, r: 9,    col: '#ff7aa8' },
  hamburguer:  { n: 'Hambúrguer',       c: 3.81, r: 15,   col: '#9a5130' },
  batata:      { n: 'Batata frita',     c: 0.96, r: 6,    col: '#ffd23f' },
  refrigerante:{ n: 'Refrigerante',     c: 0.96, r: 3,  col: '#d7263d' },
  salgado:     { n: 'Hot dog',          c: 0.88, r: 5,    col: '#c8553d' },
  sorvete:     { n: 'Casquinha',        c: 1.08, r: 6,    col: '#ffc2d4' },
  acai:        { n: 'Açaí bowl',        c: 3.85, r: 14,   col: '#5e2a6e' },
  picole:      { n: 'Picolé',           c: 0.73, r: 4,    col: '#7bdff2' },
  agua:        { n: 'Água',             c: 0.38, r: 2.5,    col: '#9ad1f5' },
  buque:       { n: 'Buquê de flores',  c: 14.44, r: 50,   col: '#ff5d8f' },
  vaso:        { n: 'Planta em vaso',   c: 11.08, r: 35,   col: '#3a9d5d' },
  cartao:      { n: 'Cartão',           c: 0.93, r: 7,    col: '#ffe066' },
  chocolate:   { n: 'Caixa de bombons', c: 6.24, r: 18,   col: '#6b3e26' },
  pao:         { n: 'Pão de forma',     c: 1.31, r: 5,    col: '#d9a05b' },
  leite:       { n: 'Leite',            c: 2.57, r: 5.5,  col: '#f4f4f4' },
  frutas:      { n: 'Frutas',           c: 2.28, r: 6,    col: '#f25c54' },
  biscoito:    { n: 'Salgadinho',       c: 1.28, r: 3.5,    col: '#e8a33d' },
  livro:       { n: 'Livro',            c: 9.66, r: 25,   col: '#2b59c3' },
  revista:     { n: 'Revista',          c: 3.04, r: 9,    col: '#f78c6b' },
  camiseta:    { n: 'Camiseta',         c: 8.4, r: 30,   col: '#4ea8de' },
  calca:       { n: 'Calça jeans',      c: 24, r: 80,   col: '#33658a' },
  tenis:       { n: 'Tênis',            c: 46.07, r: 150,  col: '#f2f2f2' },
  fone:        { n: 'Fone sem fio',     c: 39.09, r: 129,   col: '#2a2a2a' },
  carregador:  { n: 'Carregador',       c: 7.54, r: 29,   col: '#dddddd' },
  capinha:     { n: 'Capinha',          c: 3.5, r: 25,   col: '#ff6b6b' },
  celular:     { n: 'Celular',          c: 433.38, r: 999,  col: '#3d3d3d' },
};

/* kind: register | display | table | decor */
DZ.EQUIP = {
  caixa:        { n: 'Balcão com caixa', w: 2, h: 1, p: 380, kind: 'register', d: 'Onde os clientes pagam. Precisa de alguém atendendo.' },
  prateleira:   { n: 'Prateleira', w: 2, h: 1, p: 160, kind: 'display', holds: ['biscoito', 'cartao', 'chocolate', 'carregador', 'capinha', 'tenis'], cap: 30 },
  geladeira:    { n: 'Geladeira de bebidas', w: 1, h: 1, p: 560, kind: 'display', holds: ['refrigerante', 'suco', 'agua', 'leite'], cap: 40 },
  freezer:      { n: 'Freezer de sorvetes', w: 2, h: 1, p: 780, kind: 'display', holds: ['sorvete', 'picole', 'acai'], cap: 60 },
  maquina_cafe: { n: 'Máquina de café', w: 1, h: 1, p: 780, kind: 'display', holds: ['cafe', 'capuccino'], cap: 80 },
  vitrine:      { n: 'Vitrine de lanches', w: 2, h: 1, p: 520, kind: 'display', holds: ['pao_queijo', 'bolo', 'salgado'], cap: 30 },
  chapa:        { n: 'Chapa de lanches', w: 2, h: 1, p: 950, kind: 'display', holds: ['hamburguer'], cap: 40 },
  fritadeira:   { n: 'Fritadeira', w: 1, h: 1, p: 600, kind: 'display', holds: ['batata'], cap: 50 },
  cesto:        { n: 'Cesto de hortifrúti', w: 1, h: 1, p: 100, kind: 'display', holds: ['frutas', 'pao'], cap: 30 },
  floreira:     { n: 'Expositor de flores', w: 2, h: 1, p: 300, kind: 'display', holds: ['buque', 'vaso'], cap: 20 },
  estante:      { n: 'Estante', w: 2, h: 1, p: 220, kind: 'display', holds: ['livro', 'revista'], cap: 40 },
  vitrine_vidro:{ n: 'Vitrine de vidro', w: 2, h: 1, p: 1300, kind: 'display', holds: ['celular', 'fone'], cap: 15 },
  arara:        { n: 'Arara de roupas', w: 2, h: 1, p: 260, kind: 'display', holds: ['camiseta', 'calca'], cap: 30 },
  mesa:         { n: 'Mesa com cadeiras', w: 1, h: 1, p: 190, kind: 'table', seats: 2, d: 'Clientes de comida gostam de sentar. Mais satisfação.' },
  planta:       { n: 'Planta decorativa', w: 1, h: 1, p: 80, kind: 'decor', amb: 1, d: 'Deixa o ambiente mais agradável.' },
  luminaria:    { n: 'Luminária de chão', w: 1, h: 1, p: 220, kind: 'decor', amb: 1.5, d: 'Luz quente e aconchegante.' },
  som:          { n: 'Caixa de som', w: 1, h: 1, p: 400, kind: 'decor', amb: 2, d: 'Música ambiente: clientes mais felizes.' },
  ar:           { n: 'Ar-condicionado', w: 1, h: 1, p: 1100, kind: 'decor', amb: 1, cool: true, d: 'Evita reclamações nas ondas de calor do verão.' },
  lixeira:      { n: 'Lixeira', w: 1, h: 1, p: 50, kind: 'decor', bin: true, d: 'A loja suja mais devagar.' },
  provador:     { n: 'Provador', w: 1, h: 1, p: 600, kind: 'decor', fit: true, only: ['boutique'], d: 'Clientes de roupa compram mais felizes.' },
};

/* peaks: [hora inicial, hora final, multiplicador] */
DZ.BIZ = {
  mercado: { n: 'Bodega', lvl: 1, food: false, conv: .96, extra: .8,
    prods: { pao: 5, leite: 4, frutas: 3, biscoito: 3, refrigerante: 3, agua: 3 },
    peaks: [[0, 9, 1.4], [9, 16, .9], [16, 20, 1.4], [20, 24, .6]],
    awn: '#f29e1f', floor: ['#f3efe6', '#e6dfcf'], wall: '#f7e3c2',
    names: ['Corner Bodega', 'Deli & Grocery', 'Mini Mart 24h', 'Lucky Deli', 'Sunrise Grocery'],
    d: 'A mercearia de esquina de Nova York: pão, leite, frutas e bebidas. Margem pequena, muito movimento.' },
  cafe: { n: 'Cafeteria', lvl: 1, food: true, conv: .97, extra: .5,
    prods: { cafe: 5, capuccino: 3, pao_queijo: 4, bolo: 2, suco: 2 },
    peaks: [[0, 10, 1.6], [10, 15, 1], [15, 18, 1.2], [18, 24, .6]],
    awn: '#7a4b2a', floor: ['#ead9c3', '#dfcab0'], wall: '#f0dcc4',
    names: ['Morning Brew', 'Steam Café', 'Cup & Co.', 'Brick Lane Coffee', 'Hudson Roasters'],
    d: 'Café e bagel para quem corre para o metrô. Movimento forte de manhã; mesas deixam a clientela feliz.' },
  floricultura: { n: 'Floricultura', lvl: 1, food: false, conv: .45, extra: .3,
    prods: { buque: 3, vaso: 2, cartao: 4, chocolate: 3 },
    peaks: [[0, 9, .6], [9, 19, 1.1], [19, 24, .6]],
    awn: '#3a9d5d', floor: ['#eef3ea', '#e1e9d9'], wall: '#e3f0dc',
    names: ['Petal & Stem', 'Bloom Corner', 'Wild Rose', 'Fresh Petals', 'Green Stoop'],
    d: 'Poucos clientes, mas cada venda rende bem. Vai melhor em bairros mais ricos.' },
  lanchonete: { n: 'Hamburgueria', lvl: 2, food: true, conv: .97, extra: .45,
    prods: { hamburguer: 4, batata: 4, refrigerante: 5, salgado: 4 },
    peaks: [[0, 11, .6], [11, 15, 1.6], [15, 18, .8], [18, 24, 1.5]],
    awn: '#d62828', floor: ['#f1f1f1', '#d8d8d8'], wall: '#fbe3d6',
    names: ['Smash Grill', 'Grill 54', 'Hot Patty', 'Diner Express', 'Fries & Co.'],
    d: 'Hambúrguer, fritas e hot dog. Picos no almoço e à noite; equipamento caro, ticket bom.' },
  sorveteria: { n: 'Sorveteria', lvl: 2, food: true, conv: .96, extra: .35,
    prods: { sorvete: 5, acai: 4, picole: 3, agua: 2 },
    peaks: [[0, 11, .5], [11, 19, 1.5], [19, 24, .9]],
    awn: '#ff6f9c', floor: ['#fdf1f5', '#f4d9e4'], wall: '#fde4ec',
    names: ['Scoop Shop', 'Boardwalk Cones', 'Sugar Cone', 'Polar Treats', 'Frozen Wave'],
    d: 'Explode no verão e na praia. No inverno, quase ninguém aparece.' },
  livraria: { n: 'Livraria', lvl: 3, food: false, conv: .5, extra: .35,
    prods: { livro: 5, revista: 3, cafe: 2 },
    peaks: [[0, 10, .5], [10, 22, 1.1], [22, 24, .5]],
    awn: '#2f5d73', floor: ['#d8c3a5', '#cdb593'], wall: '#efe3cf',
    names: ['Page Turner', 'Chapter One', 'Story House', 'Ink & Paper', 'The Reading Room'],
    d: 'Clientes demoram e compram bem em bairros cultos. Chuva e neve ajudam.' },
  boutique: { n: 'Boutique', lvl: 3, food: false, conv: .22, extra: .25,
    prods: { camiseta: 6, calca: 3, tenis: 1 },
    peaks: [[0, 10, .4], [10, 20, 1.2], [20, 24, .7]],
    awn: '#1d1d1f', floor: ['#f7f7f7', '#ebebeb'], wall: '#f2efe9',
    names: ['Studio Nine', 'Thread & Co.', 'Loft Boutique', 'Avenue Mode', 'Stitch NYC'],
    d: 'Ticket alto. Provador e ambiente bonito fazem diferença.' },
  eletronicos: { n: 'Loja de eletrônicos', lvl: 5, food: false, conv: .25, extra: .4,
    prods: { fone: 4, carregador: 5, capinha: 4, celular: .3 },
    peaks: [[0, 10, .4], [10, 20, 1.2], [20, 24, .6]],
    awn: '#1e6fd9', floor: ['#e9eef5', '#dce3ed'], wall: '#e6edf7',
    names: ['TechHub', 'Volt Store', 'Gadget Lab', 'Pixel Point', 'Byte Shop'],
    d: 'Celulares valem uma fortuna. Brilha em Wall Street e Midtown.' },
};

DZ.SIZES = {
  P: { n: 'Pequeno', w: 8,  h: 6, rent: 400,  cap: 250,  tf: 1,    lvl: 1 },
  M: { n: 'Médio',   w: 10, h: 7, rent: 800,  cap: 500,  tf: 1.35, lvl: 2 },
  G: { n: 'Grande',  w: 13, h: 8, rent: 1500, cap: 1000, tf: 1.75, lvl: 4 },
  X: { n: 'Enorme',  w: 16, h: 9, rent: 2800, cap: 2000, tf: 2.2,  lvl: 6 },
};

/* Os ids internos vêm da primeira versão (vila, jardim, orla, centro, fin) para manter saves antigos. */
DZ.DISTRICTS = [
  { id: 'vila', n: 'Queens', lvl: 1, rent: 1, traffic: 7.5, wealth: .85, weekend: 1.1,
    d: 'Bairro de imigrantes sob o metrô elevado. Aluguel barato e clientes fiéis que gostam de preço justo.',
    curve: [0,0,0,0,0,.2,.6,1,1.1,.9,.8,.9,1.1,1,.8,.8,.9,1.2,1.3,1.1,.8,.5,.3,.1],
    demand: { cafe: .9, lanchonete: 1.25, sorveteria: .9, floricultura: .45, mercado: 1.4, livraria: .5, boutique: .4, eletronicos: .5 } },
  { id: 'jardim', n: 'Brooklyn', lvl: 2, rent: 1.6, traffic: 8.5, wealth: 1.1, weekend: 1.25,
    d: 'Brownstones, famílias e cafés descolados. Ótimo para o dia a dia.',
    curve: [0,0,0,0,0,.1,.4,.8,.9,1,1,1,1.1,1,.9,1,1.1,1.2,1.2,1,.7,.4,.2,.1],
    demand: { cafe: 1.2, lanchonete: .9, sorveteria: 1.05, floricultura: .7, mercado: 1.25, livraria: .95, boutique: .65, eletronicos: .5 } },
  { id: 'orla', n: 'Coney Island', lvl: 3, rent: 2.2, traffic: 9.5, wealth: .95, weekend: 1.6,
    d: 'Praia, calçadão e parque de diversões. Lota no verão e fica deserta no inverno.',
    curve: [0,0,0,0,0,.1,.2,.4,.6,.8,1.1,1.3,1.4,1.5,1.5,1.5,1.4,1.3,1.2,1.1,1,.8,.5,.2],
    demand: { cafe: .8, lanchonete: 1.4, sorveteria: 1.8, floricultura: .45, mercado: .9, livraria: .45, boutique: .55, eletronicos: .45 } },
  { id: 'centro', n: 'Midtown', lvl: 4, rent: 3.4, traffic: 10.5, wealth: 1.25, weekend: 1.15,
    d: 'Times Square, escritórios e turistas do mundo todo. Movimento até tarde da noite.',
    curve: [0,0,0,0,0,.1,.3,.7,1,1.1,1.2,1.3,1.4,1.3,1.2,1.2,1.2,1.3,1.3,1.2,1.1,1,.7,.3],
    demand: { cafe: 1.3, lanchonete: 1.1, sorveteria: .9, floricultura: .7, mercado: .75, livraria: 1, boutique: .85, eletronicos: .8 } },
  { id: 'fin', n: 'Wall Street', lvl: 5, rent: 4.8, traffic: 11.5, wealth: 1.6, weekend: .45,
    d: 'Torres de vidro, a Bolsa e executivos apressados. Vazio no fim de semana.',
    curve: [0,0,0,0,0,.1,.5,1.2,1.5,1,.8,1.2,1.6,1.4,.9,.8,.9,1.3,1.2,.6,.4,.2,.1,0],
    demand: { cafe: 1.5, lanchonete: 1.1, sorveteria: .6, floricultura: .7, mercado: .7, livraria: .8, boutique: .75, eletronicos: 1.05 } },
];

DZ.ROLES = {
  caixa:     { n: 'Atendente de caixa', wage: 15, d: 'Opera um caixa. Quanto mais habilidade, mais rápido atende.' },
  repositor: { n: 'Repositor', wage: 14.5, d: 'Leva o estoque do depósito para os expositores.' },
  limpeza:   { n: 'Auxiliar de limpeza', wage: 14, d: 'Mantém a loja limpa durante o expediente e à noite.' },
  gerente:   { n: 'Gerente', wage: 28, d: 'Com um salário só, cuida de até 3 lojas pequenas ou 2 médias do mesmo bairro (loja grande ou enorme tem gerente só dela): calcula o estoque e faz os pedidos às 21h, sugere investimentos e deixa as equipes 10% mais rápidas.' },
};

DZ.TRAITS = {
  simpatico: { n: 'Simpático', d: 'Clientes atendidos saem mais felizes.' },
  rapido:    { n: 'Ágil', d: 'Trabalha 20% mais rápido.' },
  pontual:   { n: 'Pontual', d: 'Nunca falta ao trabalho.' },
  distraido: { n: 'Distraído', d: 'Trabalha 15% mais devagar.' },
  economico: { n: 'Pede pouco', d: 'Aceitou salário mais baixo.' },
};

DZ.FIRST = ['Ana', 'Carlos', 'Maria', 'Jamal', 'Mei', 'Diego', 'Priya', 'Kevin', 'Sofia', 'Malik', 'Elena', 'Tyler', 'Aisha', 'Luis', 'Grace', 'Omar', 'Nina', 'Marcus', 'Yuki', 'Rosa', 'Andre', 'Leah', 'Raj', 'Brianna', 'Tony', 'Fatima', 'Sam', 'Camila', 'Dmitri', 'Keisha'];
DZ.LAST = ['Rodriguez', 'Chen', 'Johnson', 'Patel', 'Kim', 'Garcia', 'Williams', 'Nguyen', 'Cohen', 'Rossi', 'Okafor', 'Murphy', 'Santos', 'Kowalski', 'Haddad'];

DZ.HOMES = [
  { id: 'quarto', n: 'Quarto dividido no Queens', rent: 200, maxE: 100, lvl: 1, d: 'Beliche, três colegas e um aquecedor barulhento. Dá pra começar.' },
  { id: 'ap', n: 'Estúdio no Brooklyn', rent: 700, maxE: 115, lvl: 2, d: 'Seu canto, enfim: energia máxima 115.' },
  { id: 'casa', n: 'Apartamento em Midtown', rent: 2200, maxE: 130, lvl: 4, d: 'Porteiro e vista para os prédios: energia máxima 130.' },
  { id: 'cobertura', n: 'Cobertura no Upper East Side', rent: 9000, maxE: 150, lvl: 6, d: 'Terraço sobre o Central Park: energia máxima 150.' },
];

DZ.GIGS = [
  { id: 'panfleto', n: 'Panfletos na Times Square', h: 2, pay: 50, e: 10, from: 8, to: 18 },
  { id: 'cachorros', n: 'Passear com cachorros', h: 3, pay: 80, e: 15, from: 8, to: 18 },
  { id: 'entrega', n: 'Entregas de bicicleta', h: 4, pay: 130, e: 25, from: 7, to: 21 },
  { id: 'garcom', n: 'Garçom em evento', h: 5, pay: 200, e: 30, from: 17, to: 23 },
  { id: 'mudanca', n: 'Ajudar numa mudança', h: 6, pay: 260, e: 45, from: 7, to: 15 },
];

DZ.MKT = {
  panfleto: { n: 'Panfletos no quarteirão', cost: 70, m: 1.15, lvl: 1 },
  redes:    { n: 'Anúncios nas redes', cost: 200, m: 1.35, lvl: 1 },
  radio:    { n: 'Spot na rádio', cost: 500, m: 1.6, lvl: 3 },
  outdoor:  { n: 'Telão na Times Square', cost: 1500, m: 2, lvl: 5 },
};

DZ.WEATHER = {
  sol:     { n: 'Ensolarado', m: 1 },
  nublado: { n: 'Nublado', m: .95 },
  chuva:   { n: 'Chuva', m: .8 },
  calor:   { n: 'Onda de calor', m: 1.05 },
  neve:    { n: 'Neve', m: .75 },
};
DZ.WEATHER_BIZ = {
  sorveteria: { sol: 1.2, nublado: .85, chuva: .5, calor: 1.7, neve: .3 },
  cafe: { chuva: 1.2, calor: .85, neve: 1.3 },
  lanchonete: { chuva: .9, neve: .9 },
  livraria: { chuva: 1.25, calor: .9, neve: 1.2 },
  mercado: { chuva: 1.05, neve: 1.15 },
};
DZ.WEATHER_DIST = { orla: { sol: 1.15, nublado: .85, chuva: .55, calor: 1.35, neve: .3 } };
DZ.COLD = ['refrigerante', 'agua', 'suco', 'sorvete', 'picole', 'acai'];

/* Cada estação dura SEASON_LEN dias. wx: chance de cada clima. dist/biz: efeito no movimento. */
DZ.SEASON_LEN = 14;
DZ.SEASONS = [
  { id: 'prim', n: 'Primavera', wx: { sol: 42, nublado: 30, chuva: 24, calor: 4 }, dist: { orla: .95 }, biz: { floricultura: 1.15 } },
  { id: 'ver', n: 'Verão', wx: { sol: 48, nublado: 14, chuva: 12, calor: 26 }, dist: { orla: 1.35 }, biz: { sorveteria: 1.25, cafe: .92 } },
  { id: 'out', n: 'Outono', wx: { sol: 38, nublado: 36, chuva: 26 }, dist: { orla: .75 }, biz: { livraria: 1.1 } },
  { id: 'inv', n: 'Inverno', wx: { sol: 24, nublado: 34, chuva: 10, neve: 32 }, dist: { orla: .5 }, biz: { sorveteria: .65, cafe: 1.12, boutique: 1.1, eletronicos: 1.1 } },
];

DZ.SEASON_TIP = {
  prim: 'Flores vendem mais e o tempo vira de um dia para o outro.',
  ver: 'Coney Island lota e sorvete vende como nunca. Cuidado com as ondas de calor.',
  out: 'A praia esvazia. Livrarias e cafeterias ganham clientes.',
  inv: 'Neve à vista: sorveteria e praia sofrem, café e compras de fim de ano bombam.',
};

/* seasons: só acontece nessas estações; wx: força o clima do dia */
DZ.EVENTS = [
  { id: 'feriado', w: 2, t: 'Feriado nacional', d: 'Cidade cheia: movimento 35% maior em todos os bairros.', mult: 1.35 },
  { id: 'festival', w: 2.5, seasons: ['ver'], t: 'Praia lotada em Coney Island', d: 'Meio Nova York foi para a praia: movimento 80% maior em Coney Island.', mult: 1.8, district: 'orla', wx: 'sol' },
  { id: 'feira', w: 1.5, t: 'Desfile na Quinta Avenida', d: 'Multidão em Midtown: movimento 50% maior lá hoje.', mult: 1.5, district: 'centro' },
  { id: 'feirabk', w: 1.2, seasons: ['prim', 'ver', 'out'], t: 'Feira de rua no Brooklyn', d: 'Barracas e música na rua: movimento 50% maior no Brooklyn.', mult: 1.5, district: 'jardim' },
  { id: 'greve', w: 1, t: 'Pane no metrô', d: 'Linhas paradas e menos gente nas ruas: movimento 30% menor.', mult: .7, bad: true },
  { id: 'nevasca', w: 2, seasons: ['inv'], t: 'Nevasca', d: 'Ruas cobertas de neve: movimento 40% menor em toda a cidade.', mult: .6, bad: true, wx: 'neve' },
  { id: 'natal', w: 2, seasons: ['inv'], t: 'Compras de fim de ano', d: 'Roupas, eletrônicos, livros, flores e bombons vendem 60% mais hoje.', prods: ['camiseta', 'calca', 'tenis', 'fone', 'carregador', 'capinha', 'celular', 'livro', 'buque', 'chocolate'], pmult: 1.6 },
  { id: 'maratona', w: 1.5, seasons: ['out'], t: 'Maratona da cidade', d: 'Corredores e torcida por toda parte: movimento 25% maior, e água e smoothies vendem 60% mais.', mult: 1.25, prods: ['agua', 'suco'], pmult: 1.6 },
  { id: 'saudavel', w: 1.2, seasons: ['prim', 'ver'], t: 'Onda fitness na cidade', d: 'Smoothies, frutas, açaí e água vendem 60% mais hoje.', prods: ['suco', 'frutas', 'acai', 'agua'], pmult: 1.6 },
  { id: 'viral', w: 1.2, store: true, t: 'Viralizou!', d: 'Um perfil famoso postou sobre {loja}. Movimento dobrado hoje.', smult: 2 },
  { id: 'promo', w: 1.5, store: true, t: 'Promoção no atacado', d: '{produto} sai 30% mais barato no fornecedor hoje.' },
  { id: 'fiscal', w: 1, store: true, bad: true, at: 14, t: 'Inspeção sanitária', d: 'Fiscais da prefeitura visitam {loja} às 14h. Loja suja leva multa.' },
  { id: 'critico', w: 1, store: true, at: 13, t: 'Crítico na área', d: 'Um crítico de um blog famoso visita {loja} às 13h.' },
  { id: 'quebra', w: 1, store: true, bad: true, t: 'Equipamento quebrou', d: 'Um equipamento de {loja} parou de funcionar. Conserte na aba Montar.' },
];

DZ.GOALS = [
  { id: 'gig', t: 'Primeiro trampo', d: 'Faça um bico na aba Você para juntar dinheiro.', ok: S => S.stats.gigs >= 1 },
  { id: 'loja', t: 'Portas abertas', d: 'Alugue um ponto em Imóveis e escolha um negócio. Uma bodega no Queens é um bom começo.', ok: S => S.stores.length >= 1 },
  { id: 'venda', t: 'Primeira venda', d: 'Monte a loja (caixa + expositores), compre estoque, reponha, abra as portas e atenda o caixa.', ok: S => S.stats.sales >= 1 },
  { id: 'contrata', t: 'Chefe de verdade', d: 'Contrate seu primeiro funcionário na aba Equipe.', ok: S => S.stats.hires >= 1 },
  { id: 'dia500', t: 'Dia bom', d: 'Feche um dia com US$ 500 de lucro.', ok: S => S.stats.bestDay >= 500 },
  { id: 'n2', t: 'Empreendedor', d: 'Chegue a US$ 8 mil de patrimônio para liberar o Brooklyn.', ok: S => S.peak >= 8000 },
  { id: 'duas', t: 'Rede de bairro', d: 'Tenha 2 negócios ao mesmo tempo.', ok: S => S.stores.length >= 2 },
  { id: 'estrelas', t: 'Queridinho do bairro', d: 'Deixe uma loja com 4 estrelas de reputação.', ok: S => S.stores.some(s => s.rep >= 80) },
  { id: 'casa', t: 'Vida nova', d: 'Saia do quarto dividido e mude para um estúdio (aba Você).', ok: S => S.player.home !== 'quarto' },
  { id: 'praia', t: 'Pé na areia', d: 'Abra um negócio em Coney Island. Aproveite o verão!', ok: S => S.stores.some(s => s.district === 'orla') },
  { id: 'centro', t: 'Luzes da Times Square', d: 'Abra um negócio em Midtown.', ok: S => S.stores.some(s => s.district === 'centro') },
  { id: 'imovel', t: 'Dono do ponto', d: 'Compre um imóvel comercial (aba Loja).', ok: S => S.stats.bought >= 1 },
  { id: 'cinco', t: 'Franquia', d: 'Tenha 5 negócios funcionando.', ok: S => S.stores.length >= 5 },
  { id: 'dia5k', t: 'Máquina de dinheiro', d: 'Feche um dia com US$ 5 mil de lucro.', ok: S => S.stats.bestDay >= 5000 },
  { id: 'fin', t: 'Terno e gravata', d: 'Abra um negócio em Wall Street.', ok: S => S.stores.some(s => s.district === 'fin') },
  { id: 'magnata', t: 'Magnata', d: 'Chegue a US$ 1 milhão de patrimônio.', ok: S => S.peak >= 1000000 },
];
})();
