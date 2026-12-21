/* Famílias de movimento: qual articulação conta as repetições, de que lado filmar e o que medir.
   Usado pelo app do aluno (orientação de filmagem) e pelo do treinador (análise do vídeo). */
(function () {
  const n0 = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  /* ordem importa: a primeira regra que casar com o nome do exercício vale */
  const REGRAS = [
    ['core', /prancha|abdominal|crunch|v-up|russian|dead bug|bird dog|vacuo|elevacao de pernas|bicicleta/],
    ['gluteo', /coice|abducao|aducao|abdutora|adutora|extensao de quadril|extensao de gluteo|gluteo na maquina|kickback/],
    ['quadril', /terra|stiff|bom dia|hip thrust|elevacao pelvica|pull.?through|hiperextens|ponte|swing|rack pull|romeno/],
    ['joelho', /extensora|flexora|panturrilha/],
    ['agach', /agach|leg press|hack|afundo|avanco|bulgaro|step.?up|sissy|box jump|pendular|passada/],
    ['ombro', /elevacao lateral|elevacao frontal|crucifixo inver|voador inver|face pull|remada alta|encolhimento|volta ao mundo/],
    ['braco', /rosca|triceps|biceps|punho|frances|testa|coice de triceps/],
    ['empurrar', /supino|desenvolvimento|flexao|paralela|mergulho|push|crucifixo|voador|crossover|peck/],
    ['puxar', /puxada|remada|barra fixa|pulldown|pullover|serrote|gravitron|graviton/]
  ];
  const FAM = {
    agach: { nome: 'Agachamento e pernas', vista: 'lado', altura: 'do quadril', sinal: 'joelho', exc: true,
      dicas: ['Filme de lado, com o celular parado na altura do quadril.', 'Corpo inteiro no vídeo, dos pés à cabeça (e a barra, se tiver).', 'Para ver os joelhos, mande também um vídeo de frente.'] },
    joelho: { nome: 'Cadeira e mesa (joelho)', vista: 'lado', altura: 'do joelho', sinal: 'joelho', exc: false,
      dicas: ['Filme de lado, com o celular na altura do joelho.', 'Quadril, joelho e pé aparecendo o tempo todo.'] },
    quadril: { nome: 'Terra, stiff e quadril', vista: 'lado', altura: 'do quadril', sinal: 'quadril', exc: true,
      dicas: ['Filme de lado, com o celular parado na altura do quadril.', 'Corpo inteiro no vídeo, com a barra ou os halteres aparecendo.', 'Evite roupa larga: precisamos ver o quadril e as costas.'] },
    empurrar: { nome: 'Supino, desenvolvimento e flexão', vista: 'lado', altura: 'do peito (no supino, da altura do banco)', sinal: 'cotovelo', exc: true,
      dicas: ['Filme de lado, com o celular na altura do peito. No supino, na altura do banco.', 'Ombro, cotovelo e punho aparecendo o tempo todo.', 'Para ver se um lado sobe antes do outro, mande também um vídeo de frente.'] },
    puxar: { nome: 'Puxadas e remadas', vista: 'lado', altura: 'do peito', sinal: 'cotovelo', exc: false,
      dicas: ['Filme de lado, com o celular na altura do peito.', 'Tronco inteiro, braço e a barra ou o puxador aparecendo.'] },
    braco: { nome: 'Rosca e tríceps', vista: 'lado', altura: 'do cotovelo', sinal: 'cotovelo', exc: false,
      dicas: ['Filme de lado, com o celular na altura do cotovelo.', 'Tronco e o braço inteiro aparecendo, do ombro ao punho.'] },
    ombro: { nome: 'Elevações de ombro', vista: 'frente', altura: 'do peito', sinal: 'braco', exc: false,
      dicas: ['Filme de frente, com o celular na altura do peito.', 'Os dois braços inteiros aparecendo, mesmo no ponto mais alto.'] },
    gluteo: { nome: 'Glúteo e quadril no cabo ou máquina', vista: 'lado', altura: 'do quadril', sinal: 'quadril', exc: false,
      dicas: ['Filme de lado, com o celular na altura do quadril.', 'A perna que trabalha do lado da câmera, com o corpo inteiro aparecendo.'] },
    core: { nome: 'Abdômen e pranchas', vista: 'lado', altura: 'do corpo (celular baixo, perto do chão, nos exercícios deitados)', sinal: 'quadril', exc: false,
      dicas: ['Filme de lado. Nos exercícios no chão, apoie o celular baixo, perto do chão.', 'Corpo inteiro aparecendo, da cabeça aos pés.'] }
  };
  function familiaDe(nome) { const n = n0(nome); for (const [k, re] of REGRAS) if (re.test(n)) return k; return 'agach'; }
  /* de que lado filmar: quase tudo de lado; estes ficam melhores de frente */
  function vistaDe(nome) { const n = n0(nome), f = familiaDe(nome); if (/abducao|aducao|abdutora|adutora/.test(n)) return 'frente'; if (/elevacao frontal|face pull|encolhimento/.test(n)) return 'lado'; return FAM[f].vista; }
  const GERAIS = ['Celular na vertical e parado (apoiado ou em tripé), a 2 ou 3 metros.', 'Boa luz, sem ninguém passando na frente.', '2 a 3 repetições com a carga do treino, em até 20 segundos.'];
  window.Familias = { FAM, familiaDe, vistaDe, GERAIS };
})();
