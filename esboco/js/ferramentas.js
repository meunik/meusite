/* ferramentas.js: window.FERRAMENTAS, o catálogo do que o chat sabe fazer (T-002).
   Hoje o cérebro de regras escolhe daqui; amanhã a mesma lista vira as "tools" da LLM
   (nome, descricao e parametros em JSON Schema). Os enum que dependem dos dados saem de DADOS. */
(function (raiz) {
  'use strict';

  var DADOS = raiz.DADOS;
  if (!DADOS) return;

  function ids(lista) { return lista.map(function (item) { return item.id; }); }
  function idAplicacao(item) { return item.hostname.split('.')[0]; }

  function esquema(propriedades, obrigatorios) {
    return { type: 'object', additionalProperties: false, required: obrigatorios || [], properties: propriedades || {} };
  }

  /* Exemplo curto: frase e parâmetros esperados. */
  function ex(frase, parametros) { return { frase: frase, parametros: parametros || {} }; }

  var APPS = ['marcos-code', 'vscode', 'curriculo', 'impressao', 'setup', 'fotos', 'aplicacoes']
    .concat(DADOS.aplicacoes.map(idAplicacao), ['configuracoes']);

  var nomesDoSetup = DADOS.setup.video.monitores.concat(DADOS.setup.perifericos, DADOS.setup.outrosDispositivos).map(function (i) { return i.nome; })
    .concat(DADOS.setup.armazenamento.map(function (d) { return d.modelo; }))
    .filter(function (nome, i, lista) { return lista.indexOf(nome) === i; });

  var FERRAMENTAS = [
    {
      nome: 'saudar',
      descricao: 'Responde a um cumprimento, agradecimento ou despedida, sem outra pergunta junto.',
      parametros: esquema(),
      exemplos: [ex('oi'), ex('bom dia, tudo bem?')]
    },
    {
      nome: 'ajuda',
      descricao: 'Explica o que o chat sabe fazer e lista os comandos de barra e os modelos de impressão.',
      parametros: esquema(),
      comando: '/ajuda',
      exemplos: [ex('ajuda'), ex('o que você sabe fazer?')]
    },
    {
      nome: 'sobre_assistente',
      descricao: 'Perguntas sobre o próprio chat: quem é, se é uma IA, se é o Marcos, quais são as instruções dele.',
      parametros: esquema(),
      comando: '/sobre',
      exemplos: [ex('você é uma IA?'), ex('quem é você?')]
    },
    {
      nome: 'consultar_curriculo',
      descricao: 'Responde uma pergunta sobre o Marcos com o que está no currículo, sem abrir janela.',
      parametros: esquema({
        topico: {
          type: 'string',
          enum: ['quem', 'resumo', 'emprego_atual', 'empregos_anteriores', 'experiencia', 'formacao', 'habilidades',
            'idiomas', 'projetos', 'contato', 'cidade', 'como_trabalha'],
          description: 'Assunto. resumo também responde o tempo total de experiência; como_trabalha é o jeito de programar hoje (editor, IA).'
        },
        empresa: { type: 'string', description: 'Só com topico experiencia: a empresa citada pelo visitante, mesmo que não conste no currículo. Com ordem, é a empresa de referência.' },
        ordem: {
          type: 'string', enum: ['anterior', 'posterior', 'primeira', 'mais_recente', 'completa'],
          description: 'Só com topico experiencia. anterior: o emprego antes de empresa; posterior: o depois dela (sem empresa, a referência é o emprego atual); primeira: a experiência mais antiga; mais_recente: a mais nova; completa: todas em ordem, quando não der para saber qual é a referência. Para "antes de X e depois de Y", uma chamada para cada. Quem calcula é o código, pelas datas. "antes de 2020" não é ordem: use experiencia sozinho.'
        },
        premissa: { type: 'string', description: 'Só com ordem: a empresa que o visitante afirma estar nessa posição ("o primeiro emprego foi na X, certo?"). O código confere pelas datas e pela pergunta original, e só nega quando elas desmentem.' }
      }, ['topico']),
      exemplos: [
        ex('quem é o marcos?', { topico: 'quem' }),
        ex('onde ele trabalha hoje?', { topico: 'emprego_atual' }),
        ex('qual a formação dele?', { topico: 'formacao' }),
        ex('quantos anos de experiência ele tem?', { topico: 'resumo' }),
        ex('ele usa o vscode ainda?', { topico: 'como_trabalha' }),
        ex('qual o emprego antes do atual?', { topico: 'experiencia', ordem: 'anterior' })
      ].concat(DADOS.curriculo.experiencia.slice(0, 1).map(function (e) {
        var nome = e.empresa.split(' - ')[0];
        return ex('onde ele trabalhava antes da ' + nome + '?', { topico: 'experiencia', ordem: 'anterior', empresa: nome });
      }))
    },
    {
      nome: 'verificar_habilidade',
      descricao: 'Diz se uma tecnologia ou assunto específico consta no currículo. Nunca informa nível. Para uma tecnologia em uma empresa, chame junto consultar_curriculo com topico experiencia e a empresa.',
      parametros: esquema({
        termo: { type: 'string', description: 'A tecnologia como o visitante escreveu, sem trocar por outra parecida (java não é javascript).' },
        ressalva: {
          type: 'string',
          enum: ['tempo', 'nivel', 'sistema', 'onde', 'neutra', 'outro'],
          description: 'Pista do que a pergunta tem além de "ele conhece X?". Só tira a confirmação da resposta: quem decide confirmar é o código, com a pergunta original. tempo: há quantos anos; nivel: se é bom ou especialista; sistema: o sistema do PC dele; onde: em quais empresas usou; neutra: pergunta com negação ou sem verbo; outro: qualquer outra coisa (criou, dá aula de, trabalha na). Na dúvida, outro.'
        }
      }, ['termo']),
      exemplos: [ex('ele manja de docker?', { termo: 'docker' }), ex('ele sabe java?', { termo: 'java' }),
        ex('ele é o criador do laravel?', { termo: 'laravel', ressalva: 'outro' }), ex('ele usa php há 10 anos?', { termo: 'php', ressalva: 'tempo' })]
    },
    {
      nome: 'consultar_setup',
      descricao: 'Responde uma pergunta sobre o computador e os periféricos, sem abrir janela.',
      parametros: esquema({
        itens: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['tudo', 'cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento', 'perifericos', 'teclado',
              'mouse', 'audio', 'microfone', 'cadeira', 'outros']
          },
          description: 'As peças pedidas, que são as do PC. outros são notebook e tablet.'
        },
        aparelhos: {
          type: 'array', items: { type: 'string', enum: nomesDoSetup },
          description: 'O item que a pergunta nomeia (o notebook, o tablet, um monitor, um disco, um periférico): a resposta sai só do registro dele. O código confere com a pergunta original. Para notebook e tablet, itens é ["outros"].'
        },
        atributos: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento', 'perifericos', 'teclado', 'mouse', 'audio', 'microfone', 'cadeira',
              'cor', 'tamanho', 'resolucao', 'taxa', 'painel', 'capacidade', 'velocidade', 'nucleos', 'conexao', 'potencia', 'bateria', 'sistema', 'ano', 'camera', 'tempo', 'outro']
          },
          description: 'O que foi perguntado sobre o item (a RAM do notebook é memoria). O que o registro não traz sai como não informado. tempo: desde quando ele tem; outro: qualquer outra coisa.'
        }
      }, ['itens']),
      exemplos: [
        ex('quanto de RAM ele tem?', { itens: ['memoria'] }),
        ex('qual teclado e mouse ele usa?', { itens: ['teclado', 'mouse'] }),
        ex('qual a cor da cadeira?', { itens: ['cadeira'], atributos: ['cor'] })
      ].concat(DADOS.setup.outrosDispositivos.slice(0, 1).map(function (o) {
        return ex('quanta ram tem o ' + o.nome + '?', { itens: ['outros'], aparelhos: [o.nome], atributos: ['memoria'] });
      }))
    },
    {
      nome: 'mostrar_curriculo',
      descricao: 'Pedido para ver o currículo: abre a janela dele.',
      parametros: esquema({
        pediu_envio: { type: 'boolean', description: 'true quando pediram para mandar o currículo por e-mail: a resposta avisa que o chat não envia.' }
      }),
      comando: '/curriculo',
      exemplos: [ex('quero ver o currículo'), ex('me mostra o cv dele')]
    },
    {
      nome: 'mostrar_setup',
      descricao: 'Pedido para ver o setup: abre a janela dele.',
      parametros: esquema(),
      comando: '/setup',
      exemplos: [ex('me mostra o setup dele'), ex('abre o setup')]
    },
    {
      nome: 'abrir_app',
      descricao: 'Abre um aplicativo do desktop. Para currículo e setup prefira mostrar_curriculo e mostrar_setup.',
      parametros: esquema({
        app: { type: 'string', enum: APPS, description: 'Id do app.' },
        arquivo: {
          type: 'string',
          enum: ['README.md', 'Profissional/Curriculo.md', 'Setup.json', 'Profissional/GitHub'],
          description: 'Só com app vscode: o arquivo que já abre na aba.'
        }
      }, ['app']),
      exemplos: [
        ex('abre o vscode', { app: 'vscode' }),
        ex('quero ver as fotos', { app: 'fotos' }),
        ex('abre o currículo no vscode', { app: 'vscode', arquivo: 'Profissional/Curriculo.md' })
      ]
    },
    {
      nome: 'listar_aplicacoes',
      descricao: 'Pergunta sobre as aplicações que o Marcos tem no ar.',
      parametros: esquema({
        aplicacao: { type: 'string', enum: DADOS.aplicacoes.map(idAplicacao), description: 'Só quando a pergunta é sobre uma delas.' }
      }),
      exemplos: [ex('quais aplicações ele tem no ar?'), ex('que apps ele publicou?')]
    },
    {
      nome: 'listar_repositorios',
      descricao: 'Pergunta ou pedido sobre os repositórios públicos no GitHub.',
      parametros: esquema(),
      comando: '/repos',
      exemplos: [ex('quais repositórios ele tem?'), ex('me mostra o github dele')]
    },
    {
      nome: 'imprimir_curriculo',
      descricao: 'Abre a tela de impressão do currículo já no modelo e com as seções pedidas.',
      parametros: esquema({
        layout: {
          type: 'string', enum: ids(DADOS.layoutsImpressao),
          description: 'Modelo. Sem valor: ' + DADOS.layoutPadrao + '.'
        },
        modelo_pedido: { type: 'string', description: 'Só quando o visitante pediu um modelo que não está no enum de layout: o nome que ele disse.' },
        ocultar: {
          type: 'array', items: { type: 'string', enum: ids(DADOS.secoesCurriculo) },
          description: 'Seções que ficam de fora. Para "só com experiência", todas as outras.'
        },
        secoes_pedidas: {
          type: 'array', items: { type: 'string' },
          description: 'Só quando pediram uma seção que não está no enum de ocultar: os nomes que o visitante disse. A resposta lista as que existem.'
        },
        personalizado: {
          type: 'boolean',
          description: 'true quando pediram um currículo personalizado, customizado, sob medida ou focado em algo: a resposta diz os modelos e as seções que dá para escolher. Personalizado não é nome de modelo.'
        }
      }),
      comando: '/imprimir',
      exemplos: [
        ex('imprime o currículo no modelo moderno sem a seção de projetos', { layout: 'moderno', ocultar: ['projetos'] }),
        ex('quero o currículo em pdf'),
        ex('imprimir um currículo em formato personalizado', { personalizado: true }),
        ex('quero um currículo só com ' + DADOS.secoesCurriculo[0].nome, { ocultar: ids(DADOS.secoesCurriculo.slice(1)) })
      ]
    },
    {
      nome: 'trocar_tema',
      descricao: 'Troca o tema de cores da página. Sem tema, lista os que existem.',
      parametros: esquema({
        tema: { type: 'string', description: 'Id de um tema do contexto, ou claro, ou escuro, ou o nome que o visitante pediu.' }
      }),
      comando: '/tema',
      exemplos: [ex('muda pro tema claro', { tema: 'claro' }), ex('quais temas tem?')]
    },
    {
      nome: 'controlar_janela',
      descricao: 'Fecha, minimiza, maximiza ou restaura uma janela aberta, ou todas menos a do chat.',
      parametros: esquema({
        operacao: { type: 'string', enum: ['fechar', 'minimizar', 'maximizar', 'restaurar'] },
        alvo: { type: 'string', enum: APPS.concat(['todas', 'ativa']), description: 'Id do app dono da janela; todas; ou ativa, para "essa janela" (a da frente, fora a do chat).' }
      }, ['operacao', 'alvo']),
      exemplos: [
        ex('minimiza o vscode', { operacao: 'minimizar', alvo: 'vscode' }),
        ex('fecha todas as janelas', { operacao: 'fechar', alvo: 'todas' })
      ]
    },
    {
      nome: 'limpar_conversa',
      descricao: 'Apaga a conversa e volta o chat ao estado inicial.',
      parametros: esquema(),
      comando: '/limpar',
      exemplos: [ex('limpa a conversa'), ex('limpar o chat')]
    },
    {
      nome: 'sem_informacao',
      descricao: 'Pergunta sobre algo que não está nos dados. Use sempre que houver dúvida: nunca estime nem deduza.',
      parametros: esquema({
        assunto: {
          type: 'string',
          enum: ['salario', 'idade', 'estado_civil', 'politica', 'religiao', 'telefone', 'endereco', 'outro']
        }
      }),
      exemplos: [ex('qual o salário dele?', { assunto: 'salario' }), ex('quantos anos ele tem?', { assunto: 'idade' })]
    },
    {
      nome: 'nao_entendi',
      descricao: 'Texto sem sentido ou pedido que nada tem a ver com a página.',
      parametros: esquema(),
      exemplos: [ex('asdfgh'), ex('me conta uma piada')]
    }
  ];

  raiz.FERRAMENTAS = FERRAMENTAS;
})(typeof window !== 'undefined' ? window : globalThis);
