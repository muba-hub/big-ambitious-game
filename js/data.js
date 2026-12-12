/* Do Zero ao Império — dados do jogo (cidade fictícia de Porto Celeste) */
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
  cafe:        { n: 'Café expresso',    c: 0.9,  r: 6,    col: '#5b3a29' },
  capuccino:   { n: 'Cappuccino',       c: 1.6,  r: 10,   col: '#c89f74' },
  pao_queijo:  { n: 'Pão de queijo',    c: 0.9,  r: 5,    col: '#f1c75b' },
  bolo:        { n: 'Fatia de bolo',    c: 2.2,  r: 9,    col: '#e98aa0' },
  suco:        { n: 'Suco natural',     c: 1.8,  r: 8,    col: '#ff9f1c' },
  hamburguer:  { n: 'Hambúrguer',       c: 5.5,  r: 22,   col: '#9a5130' },
  batata:      { n: 'Batata frita',     c: 1.8,  r: 11,   col: '#ffd23f' },
  refrigerante:{ n: 'Refrigerante',     c: 2,    r: 6,    col: '#d7263d' },
  salgado:     { n: 'Coxinha',          c: 1.2,  r: 7,    col: '#e0a458' },
  sorvete:     { n: 'Casquinha',        c: 1.4,  r: 8,    col: '#ffc2d4' },
  acai:        { n: 'Açaí na tigela',   c: 5,    r: 18,   col: '#5e2a6e' },
  picole:      { n: 'Picolé',           c: 0.9,  r: 5,    col: '#7bdff2' },
  agua:        { n: 'Água mineral',     c: 0.6,  r: 4,    col: '#9ad1f5' },
  buque:       { n: 'Buquê de flores',  c: 22,   r: 75,   col: '#ff5d8f' },
  vaso:        { n: 'Planta em vaso',   c: 15,   r: 48,   col: '#3a9d5d' },
  cartao:      { n: 'Cartão',           c: 1.2,  r: 9,    col: '#ffe066' },
  chocolate:   { n: 'Caixa de bombons', c: 7,    r: 20,   col: '#6b3e26' },
  pao:         { n: 'Pão fresco',       c: 1.6,  r: 6,    col: '#d9a05b' },
  leite:       { n: 'Leite',            c: 2.8,  r: 6,    col: '#f4f4f4' },
  frutas:      { n: 'Frutas',           c: 3.5,  r: 9,    col: '#f25c54' },
  biscoito:    { n: 'Biscoito',         c: 1.8,  r: 5,    col: '#c98b4a' },
  livro:       { n: 'Livro',            c: 22,   r: 59,   col: '#2b59c3' },
  revista:     { n: 'Revista',          c: 5,    r: 15,   col: '#f78c6b' },
  camiseta:    { n: 'Camiseta',         c: 16,   r: 59,   col: '#4ea8de' },
  calca:       { n: 'Calça jeans',      c: 42,   r: 139,  col: '#33658a' },
  tenis:       { n: 'Tênis',            c: 85,   r: 279,  col: '#f2f2f2' },
  fone:        { n: 'Fone sem fio',     c: 45,   r: 149,  col: '#2a2a2a' },
  carregador:  { n: 'Carregador',       c: 10,   r: 39,   col: '#dddddd' },
  capinha:     { n: 'Capinha',          c: 4,    r: 29,   col: '#ff6b6b' },
  celular:     { n: 'Celular',          c: 650,  r: 1499, col: '#3d3d3d' },
};

/* kind: register | display | table | decor */
DZ.EQUIP = {
  caixa:        { n: 'Balcão com caixa', w: 2, h: 1, p: 450, kind: 'register', d: 'Onde os clientes pagam. Precisa de alguém atendendo.' },
  prateleira:   { n: 'Prateleira', w: 2, h: 1, p: 180, kind: 'display', holds: ['biscoito', 'cartao', 'chocolate', 'carregador', 'capinha', 'tenis'], cap: 30 },
  geladeira:    { n: 'Geladeira de bebidas', w: 1, h: 1, p: 650, kind: 'display', holds: ['refrigerante', 'suco', 'agua', 'leite'], cap: 40 },
  freezer:      { n: 'Freezer de sorvetes', w: 2, h: 1, p: 900, kind: 'display', holds: ['sorvete', 'picole', 'acai'], cap: 60 },
  maquina_cafe: { n: 'Máquina de café', w: 1, h: 1, p: 900, kind: 'display', holds: ['cafe', 'capuccino'], cap: 80 },
  vitrine:      { n: 'Vitrine de salgados', w: 2, h: 1, p: 600, kind: 'display', holds: ['pao_queijo', 'bolo', 'salgado'], cap: 30 },
  chapa:        { n: 'Chapa de lanches', w: 2, h: 1, p: 1100, kind: 'display', holds: ['hamburguer'], cap: 40 },
  fritadeira:   { n: 'Fritadeira', w: 1, h: 1, p: 700, kind: 'display', holds: ['batata'], cap: 50 },
  cesto:        { n: 'Cesto de feira', w: 1, h: 1, p: 120, kind: 'display', holds: ['frutas', 'pao'], cap: 30 },
  floreira:     { n: 'Expositor de flores', w: 2, h: 1, p: 350, kind: 'display', holds: ['buque', 'vaso'], cap: 20 },
  estante:      { n: 'Estante', w: 2, h: 1, p: 260, kind: 'display', holds: ['livro', 'revista'], cap: 40 },
  vitrine_vidro:{ n: 'Vitrine de vidro', w: 2, h: 1, p: 1500, kind: 'display', holds: ['celular', 'fone'], cap: 15 },
  arara:        { n: 'Arara de roupas', w: 2, h: 1, p: 300, kind: 'display', holds: ['camiseta', 'calca'], cap: 30 },
  mesa:         { n: 'Mesa com cadeiras', w: 1, h: 1, p: 220, kind: 'table', seats: 2, d: 'Clientes de comida gostam de sentar. Mais satisfação.' },
  planta:       { n: 'Planta decorativa', w: 1, h: 1, p: 90, kind: 'decor', amb: 1, d: 'Deixa o ambiente mais agradável.' },
  luminaria:    { n: 'Luminária de chão', w: 1, h: 1, p: 250, kind: 'decor', amb: 1.5, d: 'Luz quente e aconchegante.' },
  som:          { n: 'Caixa de som', w: 1, h: 1, p: 450, kind: 'decor', amb: 2, d: 'Música ambiente: clientes mais felizes.' },
  ar:           { n: 'Climatizador', w: 1, h: 1, p: 1300, kind: 'decor', amb: 1, cool: true, d: 'Evita reclamações nos dias de calorão.' },
  lixeira:      { n: 'Lixeira', w: 1, h: 1, p: 60, kind: 'decor', bin: true, d: 'A loja suja mais devagar.' },
  provador:     { n: 'Provador', w: 1, h: 1, p: 700, kind: 'decor', fit: true, only: ['boutique'], d: 'Clientes de roupa compram mais felizes.' },
};

/* peaks: [hora inicial, hora final, multiplicador] */
DZ.BIZ = {
  mercado: { n: 'Mercadinho', lvl: 1, food: false, conv: .96, extra: .8,
    prods: { pao: 5, leite: 4, frutas: 3, biscoito: 3, refrigerante: 3, agua: 3 },
    peaks: [[0, 9, 1.4], [9, 16, .9], [16, 20, 1.4], [20, 24, .6]],
    awn: '#f29e1f', floor: ['#f3efe6', '#e6dfcf'], wall: '#f7e3c2',
    names: ['Mercadinho Bom Preço', 'Empório da Vila', 'Mercearia Celeste', 'Mercadinho Família', 'Armazém do Porto'],
    d: 'Venda de giro rápido: pão, leite, frutas e bebidas. Margem pequena, muito movimento.' },
  cafe: { n: 'Cafeteria', lvl: 1, food: true, conv: .97, extra: .5,
    prods: { cafe: 5, capuccino: 3, pao_queijo: 4, bolo: 2, suco: 2 },
    peaks: [[0, 10, 1.6], [10, 15, 1], [15, 18, 1.2], [18, 24, .6]],
    awn: '#7a4b2a', floor: ['#ead9c3', '#dfcab0'], wall: '#f0dcc4',
    names: ['Café Grão Dourado', 'Cantinho do Café', 'Café da Esquina', 'Xícara Feliz', 'Café Bom Dia'],
    d: 'Movimento forte de manhã. Mesas deixam a clientela feliz.' },
  floricultura: { n: 'Floricultura', lvl: 1, food: false, conv: .45, extra: .3,
    prods: { buque: 3, vaso: 2, cartao: 4, chocolate: 3 },
    peaks: [[0, 9, .6], [9, 19, 1.1], [19, 24, .6]],
    awn: '#3a9d5d', floor: ['#eef3ea', '#e1e9d9'], wall: '#e3f0dc',
    names: ['Flor de Lis', 'Jardim Secreto', 'Pétalas & Cia', 'Floricultura Primavera', 'Flores do Porto'],
    d: 'Poucos clientes, mas cada venda rende bem. Vai melhor em bairros mais ricos.' },
  lanchonete: { n: 'Lanchonete', lvl: 2, food: true, conv: .97, extra: .45,
    prods: { hamburguer: 4, batata: 4, refrigerante: 5, salgado: 4 },
    peaks: [[0, 11, .6], [11, 15, 1.6], [15, 18, .8], [18, 24, 1.5]],
    awn: '#d62828', floor: ['#f1f1f1', '#d8d8d8'], wall: '#fbe3d6',
    names: ['Lanches do Porto', 'Chapa Quente', 'Burguer da Vila', 'Lanchonete Aurora', 'Ponto do Lanche'],
    d: 'Picos no almoço e à noite. Equipamento caro, ticket bom.' },
  sorveteria: { n: 'Sorveteria', lvl: 2, food: true, conv: .96, extra: .35,
    prods: { sorvete: 5, acai: 4, picole: 3, agua: 2 },
    peaks: [[0, 11, .5], [11, 19, 1.5], [19, 24, .9]],
    awn: '#ff6f9c', floor: ['#fdf1f5', '#f4d9e4'], wall: '#fde4ec',
    names: ['Gelato Celeste', 'Sorvetes da Orla', 'Picolé Feliz', 'Doce Gelo', 'Sorveteria Brisa'],
    d: 'Explode no calor e na praia. Sofre na chuva.' },
  livraria: { n: 'Livraria', lvl: 3, food: false, conv: .5, extra: .35,
    prods: { livro: 5, revista: 3, cafe: 2 },
    peaks: [[0, 10, .5], [10, 22, 1.1], [22, 24, .5]],
    awn: '#2f5d73', floor: ['#d8c3a5', '#cdb593'], wall: '#efe3cf',
    names: ['Livraria Página Nova', 'Sebo & Café', 'Livros do Porto', 'Estante Aberta', 'Capítulo Um'],
    d: 'Clientes demoram e compram bem em bairros cultos. Chuva ajuda.' },
  boutique: { n: 'Boutique', lvl: 3, food: false, conv: .22, extra: .25,
    prods: { camiseta: 6, calca: 3, tenis: 1 },
    peaks: [[0, 10, .4], [10, 20, 1.2], [20, 24, .7]],
    awn: '#1d1d1f', floor: ['#f7f7f7', '#ebebeb'], wall: '#f2efe9',
    names: ['Ateliê Celeste', 'Moda da Orla', 'Vitrine Chique', 'Estilo Porto', 'Boutique Aurora'],
    d: 'Ticket alto. Provador e ambiente bonito fazem diferença.' },
  eletronicos: { n: 'Loja de eletrônicos', lvl: 5, food: false, conv: .25, extra: .4,
    prods: { fone: 4, carregador: 5, capinha: 4, celular: .3 },
    peaks: [[0, 10, .4], [10, 20, 1.2], [20, 24, .6]],
    awn: '#1e6fd9', floor: ['#e9eef5', '#dce3ed'], wall: '#e6edf7',
    names: ['Plugado', 'Porto Tech', 'Conecta Eletrônicos', 'Volt Store', 'Bit a Bit'],
    d: 'Celulares valem uma fortuna. Brilha no Distrito Financeiro.' },
};

DZ.SIZES = {
  P: { n: 'Pequeno', w: 8,  h: 6, rent: 220,  cap: 250,  tf: 1,    lvl: 1 },
  M: { n: 'Médio',   w: 10, h: 7, rent: 420,  cap: 500,  tf: 1.35, lvl: 2 },
  G: { n: 'Grande',  w: 13, h: 8, rent: 800,  cap: 1000, tf: 1.75, lvl: 4 },
  X: { n: 'Enorme',  w: 16, h: 9, rent: 1500, cap: 2000, tf: 2.2,  lvl: 6 },
};

DZ.DISTRICTS = [
  { id: 'vila', n: 'Vila Operária', lvl: 1, rent: 1, traffic: 5, wealth: .85, weekend: 1.1,
    d: 'Comércio de bairro, aluguel barato e clientes fiéis que gostam de preço justo.',
    curve: [0,0,0,0,0,.2,.6,1,1.1,.9,.8,.9,1.1,1,.8,.8,.9,1.2,1.3,1.1,.8,.5,.3,.1],
    demand: { cafe: .9, lanchonete: 1.25, sorveteria: .9, floricultura: .45, mercado: 1.4, livraria: .5, boutique: .4, eletronicos: .5 } },
  { id: 'jardim', n: 'Jardim das Palmeiras', lvl: 2, rent: 1.6, traffic: 6.5, wealth: 1.05, weekend: 1.2,
    d: 'Bairro residencial arborizado, cheio de famílias. Ótimo para o dia a dia.',
    curve: [0,0,0,0,0,.1,.4,.8,.9,1,1,1,1.1,1,.9,1,1.1,1.2,1.2,1,.7,.4,.2,.1],
    demand: { cafe: 1, lanchonete: .9, sorveteria: 1.1, floricultura: .85, mercado: 1.3, livraria: .8, boutique: .6, eletronicos: .5 } },
  { id: 'centro', n: 'Centro Histórico', lvl: 3, rent: 2.6, traffic: 7, wealth: 1, weekend: 1.2,
    d: 'Casarões coloridos, turistas e muito movimento o dia inteiro.',
    curve: [0,0,0,0,0,.1,.3,.6,.9,1.1,1.2,1.3,1.4,1.3,1.2,1.2,1.2,1.2,1.1,1,.9,.8,.5,.2],
    demand: { cafe: 1.3, lanchonete: .9, sorveteria: 1, floricultura: .7, mercado: .8, livraria: 1, boutique: .75, eletronicos: .7 } },
  { id: 'orla', n: 'Orla Dourada', lvl: 4, rent: 3.4, traffic: 8, wealth: 1.3, weekend: 1.5,
    d: 'Praia, hotéis e turistas com dinheiro no bolso. Depende muito do tempo.',
    curve: [0,0,0,0,0,.1,.3,.5,.7,.9,1.1,1.3,1.4,1.5,1.5,1.4,1.3,1.2,1.1,1.1,1,.9,.7,.3],
    demand: { cafe: 1, lanchonete: 1.2, sorveteria: 1.7, floricultura: .6, mercado: .9, livraria: .6, boutique: .7, eletronicos: .5 } },
  { id: 'fin', n: 'Distrito Financeiro', lvl: 5, rent: 4.8, traffic: 9, wealth: 1.6, weekend: .45,
    d: 'Torres espelhadas e executivos apressados. Vazio no fim de semana.',
    curve: [0,0,0,0,0,.1,.5,1.2,1.5,1,.8,1.2,1.6,1.4,.9,.8,.9,1.3,1.2,.6,.4,.2,.1,0],
    demand: { cafe: 1.5, lanchonete: 1.1, sorveteria: .6, floricultura: .7, mercado: .7, livraria: .8, boutique: .7, eletronicos: .9 } },
];

DZ.ROLES = {
  caixa:     { n: 'Atendente de caixa', wage: 14, d: 'Opera um caixa. Quanto mais habilidade, mais rápido atende.' },
  repositor: { n: 'Repositor', wage: 13, d: 'Leva o estoque do depósito para os expositores.' },
  limpeza:   { n: 'Auxiliar de limpeza', wage: 12, d: 'Mantém a loja limpa durante o expediente e à noite.' },
  gerente:   { n: 'Gerente', wage: 32, d: 'Faz pedidos automáticos ao fornecedor às 21h e deixa a equipe 10% mais rápida.' },
};

DZ.TRAITS = {
  simpatico: { n: 'Simpático', d: 'Clientes atendidos saem mais felizes.' },
  rapido:    { n: 'Ágil', d: 'Trabalha 20% mais rápido.' },
  pontual:   { n: 'Pontual', d: 'Nunca falta ao trabalho.' },
  distraido: { n: 'Distraído', d: 'Trabalha 15% mais devagar.' },
  economico: { n: 'Pede pouco', d: 'Aceitou salário mais baixo.' },
};

DZ.FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Iara', 'João', 'Karina', 'Leo', 'Marta', 'Nina', 'Otávio', 'Paula', 'Rafa', 'Sofia', 'Tiago', 'Vera', 'Wagner', 'Yara', 'Zeca', 'Luana', 'Caio', 'Bia', 'Davi', 'Lívia', 'Marcos', 'Rita'];
DZ.LAST = ['Souza', 'Lima', 'Prado', 'Costa', 'Rocha', 'Matos', 'Neves', 'Pires', 'Campos', 'Dias', 'Farias', 'Moura', 'Teles', 'Vieira', 'Braga'];

DZ.HOMES = [
  { id: 'quarto', n: 'Quarto alugado', rent: 150, maxE: 100, lvl: 1, d: 'Uma cama e um ventilador. Dá pra começar.' },
  { id: 'ap', n: 'Apartamento compacto', rent: 600, maxE: 115, lvl: 2, d: 'Dorme melhor: energia máxima 115.' },
  { id: 'casa', n: 'Casa no Jardim', rent: 2200, maxE: 130, lvl: 4, d: 'Quintal e silêncio: energia máxima 130.' },
  { id: 'cobertura', n: 'Cobertura na Orla', rent: 9000, maxE: 150, lvl: 6, d: 'Vista para o mar: energia máxima 150.' },
];

DZ.GIGS = [
  { id: 'panfleto', n: 'Distribuir panfletos', h: 2, pay: 60, e: 10, from: 8, to: 18 },
  { id: 'entrega', n: 'Entregas de bicicleta', h: 4, pay: 150, e: 25, from: 7, to: 21 },
  { id: 'garcom', n: 'Garçom em evento', h: 5, pay: 240, e: 30, from: 17, to: 23 },
  { id: 'mudanca', n: 'Ajudar numa mudança', h: 6, pay: 320, e: 45, from: 7, to: 15 },
];

DZ.MKT = {
  panfleto: { n: 'Panfletos no bairro', cost: 60, m: 1.15, lvl: 1 },
  redes:    { n: 'Anúncios nas redes', cost: 180, m: 1.35, lvl: 1 },
  radio:    { n: 'Spot na rádio local', cost: 480, m: 1.6, lvl: 3 },
  outdoor:  { n: 'Outdoor na avenida', cost: 1200, m: 2, lvl: 5 },
};

DZ.WEATHER = {
  sol:     { n: 'Ensolarado', m: 1 },
  nublado: { n: 'Nublado', m: .95 },
  chuva:   { n: 'Chuva', m: .8 },
  calor:   { n: 'Calorão', m: 1.05 },
};
DZ.WEATHER_BIZ = {
  sorveteria: { sol: 1.2, nublado: .85, chuva: .5, calor: 1.7 },
  cafe: { chuva: 1.2, calor: .85 },
  lanchonete: { chuva: .9 },
  livraria: { chuva: 1.25, calor: .9 },
  mercado: { chuva: 1.05 },
};
DZ.WEATHER_DIST = { orla: { sol: 1.15, nublado: .85, chuva: .55, calor: 1.3 } };
DZ.COLD = ['refrigerante', 'agua', 'suco', 'sorvete', 'picole', 'acai'];

DZ.EVENTS = [
  { id: 'feriado', w: 2, t: 'Feriado municipal', d: 'Cidade cheia: movimento 35% maior em todos os bairros.', mult: 1.35 },
  { id: 'festival', w: 1.5, t: 'Festival de verão na Orla Dourada', d: 'Movimento 80% maior na Orla hoje.', mult: 1.8, district: 'orla' },
  { id: 'feira', w: 1.5, t: 'Feira gastronômica no Centro Histórico', d: 'Movimento 50% maior no Centro hoje.', mult: 1.5, district: 'centro' },
  { id: 'greve', w: 1, t: 'Greve de ônibus', d: 'Menos gente nas ruas: movimento 30% menor.', mult: .7, bad: true },
  { id: 'saudavel', w: 1.5, t: 'Onda fitness na cidade', d: 'Sucos, frutas, açaí e água vendem 60% mais hoje.', prods: ['suco', 'frutas', 'acai', 'agua'], pmult: 1.6 },
  { id: 'viral', w: 1.2, store: true, t: 'Viralizou!', d: 'Um perfil famoso postou sobre {loja}. Movimento dobrado hoje.', smult: 2 },
  { id: 'promo', w: 1.5, store: true, t: 'Promoção no atacado', d: '{produto} sai 30% mais barato no fornecedor hoje.' },
  { id: 'fiscal', w: 1, store: true, bad: true, at: 14, t: 'Vigilância sanitária', d: 'Fiscais visitam {loja} às 14h. Loja suja leva multa.' },
  { id: 'critico', w: 1, store: true, at: 13, t: 'Crítico na área', d: 'Um crítico de um blog famoso visita {loja} às 13h.' },
  { id: 'quebra', w: 1, store: true, bad: true, t: 'Equipamento quebrou', d: 'Um equipamento de {loja} parou de funcionar. Conserte na aba Montar.' },
];

DZ.GOALS = [
  { id: 'gig', t: 'Primeiro trampo', d: 'Faça um bico na aba Você para juntar dinheiro.', ok: S => S.stats.gigs >= 1 },
  { id: 'loja', t: 'Portas abertas', d: 'Alugue um ponto em Imóveis e escolha um negócio. Mercadinho na Vila Operária é um bom começo.', ok: S => S.stores.length >= 1 },
  { id: 'venda', t: 'Primeira venda', d: 'Monte a loja (caixa + expositores), compre estoque, reponha, abra as portas e atenda o caixa.', ok: S => S.stats.sales >= 1 },
  { id: 'contrata', t: 'Chefe de verdade', d: 'Contrate seu primeiro funcionário na aba Equipe.', ok: S => S.stats.hires >= 1 },
  { id: 'dia500', t: 'Dia bom', d: 'Feche um dia com R$ 500 de lucro.', ok: S => S.stats.bestDay >= 500 },
  { id: 'n2', t: 'Empreendedor', d: 'Chegue a R$ 8 mil de patrimônio para liberar o Jardim das Palmeiras.', ok: S => S.peak >= 8000 },
  { id: 'duas', t: 'Rede de bairro', d: 'Tenha 2 negócios ao mesmo tempo.', ok: S => S.stores.length >= 2 },
  { id: 'estrelas', t: 'Queridinho do bairro', d: 'Deixe uma loja com 4 estrelas de reputação.', ok: S => S.stores.some(s => s.rep >= 80) },
  { id: 'casa', t: 'Vida nova', d: 'Mude para um apartamento (aba Você).', ok: S => S.player.home !== 'quarto' },
  { id: 'centro', t: 'No coração da cidade', d: 'Abra um negócio no Centro Histórico.', ok: S => S.stores.some(s => s.district === 'centro') },
  { id: 'imovel', t: 'Dono do ponto', d: 'Compre um imóvel comercial (aba Loja).', ok: S => S.stats.bought >= 1 },
  { id: 'cinco', t: 'Franquia', d: 'Tenha 5 negócios funcionando.', ok: S => S.stores.length >= 5 },
  { id: 'dia5k', t: 'Máquina de dinheiro', d: 'Feche um dia com R$ 5 mil de lucro.', ok: S => S.stats.bestDay >= 5000 },
  { id: 'fin', t: 'Terno e gravata', d: 'Abra um negócio no Distrito Financeiro.', ok: S => S.stores.some(s => s.district === 'fin') },
  { id: 'magnata', t: 'Magnata', d: 'Chegue a R$ 1 milhão de patrimônio.', ok: S => S.peak >= 1000000 },
];
})();
