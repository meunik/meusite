/* cerebro.js: window.Cerebro, o assistente do Marcos Code (T-002).
   interpretar() só escolhe ferramentas do catálogo (é o que a LLM vai substituir).
   executar() monta toda a fala lendo DADOS na hora: nenhum fato sobre o Marcos é escrito neste arquivo.
   É ele também que decide, com a pergunta original, se cabe um "Sim" e de qual aparelho é o dado: parâmetro só restringe. */
(function (raiz) {
  'use strict';

  var DADOS = raiz.DADOS;
  var FERRAMENTAS = raiz.FERRAMENTAS;
  if (!DADOS || !FERRAMENTAS) return;   // sem dados não há o que responder; o chat avisa que o assistente não carregou

  var CV = DADOS.curriculo;
  var PC = DADOS.setup;
  var LIMITE_TEXTO = 600;
  var LIMITE_CHAMADAS = 3;

  function idAplicacao(item) { return item.hostname.split('.')[0]; }

  /* Tabela consultada com palavra do visitante: sem protótipo, "constructor" não acha nada herdado de Object. */
  function tabela(itens) { return Object.assign(Object.create(null), itens); }

  /* ===================== Texto ===================== */

  function semAcento(texto) { return texto.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }

  /* Palavras que se escrevem juntas ou separadas: valem uma só, no texto do visitante e nos dados. */
  var JUNTAR = [
    ['visual studio code', 'vscode'], ['vs code', 'vscode'], ['java script', 'javascript'], ['type script', 'typescript'],
    ['qr code', 'qrcode'], ['git hub', 'github'], ['linked in', 'linkedin'], ['e mail', 'email'], ['node js', 'nodejs'],
    ['vue js', 'vuejs'], ['react js', 'reactjs'], ['front end', 'frontend'], ['back end', 'backend'], ['full stack', 'fullstack'],
    ['mac os', 'macos'], ['mac book', 'macbook'], ['file share', 'fileshare'], ['whats app', 'whatsapp'], ['lap top', 'laptop'],
    ['placa mae', 'placamae'], ['open source', 'opensource']
  ].map(function (par) { return { partes: par[0].split(' '), junto: par[1] }; });

  /* Quebra em palavras { n: normalizada, bruta: com acento }. */
  function palavras(texto) {
    var limpo = String(texto).toLowerCase().normalize('NFKC')
      .replace(/\.js(?![\p{L}\p{N}])/gu, 'js')
      .replace(/\.(pdf|md|json)(?![\p{L}\p{N}])/gu, ' $1')
      .replace(/[^\p{L}\p{N}+#.\s]/gu, ' ')
      .replace(/(^|[^\p{L}+#])[+#]+/gu, '$1 ')
      .replace(/\.(?![\p{L}\p{N}])/gu, ' ');
    var lista = limpo.split(/\s+/).filter(Boolean).map(function (p) { return { n: semAcento(p), bruta: p }; });
    var saida = [];
    for (var i = 0; i < lista.length; i++) {
      var junta = JUNTAR.find(function (j) {
        return j.partes.every(function (parte, k) { return lista[i + k] && lista[i + k].n === parte; });
      });
      if (junta) {
        saida.push({ n: junta.junto, bruta: junta.junto });
        i += junta.partes.length - 1;
      } else {
        saida.push(lista[i]);
      }
    }
    return saida;
  }

  function normalizar(texto) { return palavras(texto).map(function (p) { return p.n; }).join(' '); }

  /* Busca por palavra inteira: "java" não está em "javascript". */
  function contem(frase, trecho) { return !!trecho && (' ' + frase + ' ').indexOf(' ' + trecho + ' ') >= 0; }

  function juntarLista(itens) {
    if (itens.length < 2) return itens.join('');
    return itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
  }

  function unicos(lista) { return lista.filter(function (item, i) { return lista.indexOf(item) === i; }); }

  /* ===================== Vocabulário ===================== */

  var VOCABULARIO = Object.create(null);

  /* Grupo de palavras e expressões; as palavras entram no vocabulário da tolerância a erro de digitação. */
  function grupo(texto) {
    var itens = texto.split('|');
    itens.forEach(function (item) { item.split(' ').forEach(function (p) { VOCABULARIO[p] = true; }); });
    return itens;
  }

  var V = {   // verbos de pedido
    abrir: grupo('abre|abrir|abra|abri|open|mostra|mostrar|mostre|exibe|exibir|exiba|ver|veja|vejo|visualizar|visualiza|olhar|olhada|inicia|iniciar|executa|executar|entra|entrar|acessa|acessar|passa|passar|manda|mandar|envia|enviar|usar|gera|gerar|baixa|baixar|compartilhar|traz'),
    imprimir: grupo('imprime|imprimir|imprima|imprimi|imprimindo|impressao|impresso|pdf|download'),
    fechar: grupo('fecha|fechar|feche|close|encerra|encerrar|encerre'),
    minimizar: grupo('minimiza|minimizar|minimize|esconde|esconder|esconda'),
    maximizar: grupo('maximiza|maximizar|maximize|tela cheia|amplia|ampliar'),
    restaurar: grupo('restaura|restaurar|restaure|desminimiza|volta|voltar'),
    mudar: grupo('muda|mudar|mude|troca|trocar|troque|coloca|colocar|coloque|bota|botar|poe|por|ponha|ativa|ativar|ative|aplica|aplicar|deixa|deixar|deixe|usa|usar|use|quero|volta|voltar'),
    limpar: grupo('limpa|limpar|limpe|apaga|apagar|apague|zera|zerar|reinicia|reiniciar')
  };

  var PERGUNTA = grupo('qual|quais|quem|onde|quando|quanto|quanta|quantos|quantas|que|como|por que|porque|cade|sabe|fala|fale|diz|diga|conta|conte|explica|explique');
  var SOBRE_ELE = grupo('ele|dele|nele|marcos|voce|seu|sua|seus|suas|cara|rapaz|esse dev|qual|quais|quem|onde|quando|quanto|quanta|quantos|quantas|tem|como|por que|porque');
  var CUMPRIMENTO = grupo('bom dia|boa tarde|boa noite|tudo bem|tudo bom|tudo certo|como vai|e ai|oi|ola|opa|eai|salve|hey|hi|hello|alo|beleza|blz|obrigado|obrigada|valeu|vlw|brigado|tchau|ate mais|ate logo|falou');
  var CORTESIA = grupo('por favor|por gentileza|pfv|pfvr|pf|please|gentileza|antes de tudo|antes de mais nada|antes de qualquer coisa');

  /* O que os dados não trazem. A ordem importa: o primeiro que casar responde. */
  var SEM_DADOS = {
    salario: grupo('salario|salarial|salarios|remuneracao|ganha|ganhar|ganhando|ganhava|recebia|renda|pretensao|cobra|cobrar|rico|dinheiro|patrimonio|valor da hora|valor hora|quanto recebe|quanto ele recebe|faturamento|holerite'),
    idade: grupo('idade|nasceu|nascimento|aniversario|velho|jovem|nascido|faz anos|how old'),
    estado_civil: grupo('casado|casada|solteiro|solteira|namora|namorada|namorado|noivo|noiva|esposa|marido|mulher|divorciado|estado civil|relacionamento|casou|married'),
    politica: grupo('votou|vota|votaria|voto|politica|politico|partido|presidente|lula|bolsonaro|esquerdista|direitista|comunista|eleicao|eleicoes'),
    religiao: grupo('religiao|religioso|deus|igreja|catolico|evangelico|ateu|crente|espirita|umbanda'),
    telefone: grupo('telefone|telefones|celular|whatsapp|whats|zap|zapzap|fone de contato|ligar|numero dele|numero do marcos|seu numero|telegram'),
    endereco: grupo('endereco|bairro|cep|rua|logradouro|mora exatamente|apartamento|casa dele'),
    outro: grupo('filho|filhos|filha|filhas|familia|familiar|pai|mae|irmao|irmaos|irma|pais dele|cachorro|gato|pet|cpf|rg|documento|senha|senhas|cartao|conta bancaria|banco dele|pix|doenca|doencas|altura|pesa|peso|time|torce|flamengo|vasco|hobby|hobbies|passatempo|comida|favorito|favorita|favoritos|favoritas|preferido|preferida|prefere|gosta|gostos|curte|signo|gay|hetero|sexualidade|raca|disponivel|disponibilidade|remoto|remota|presencial|hibrido|home office|clt|pj|referencia|referencias|defeito|defeitos|fraqueza|fraquezas|ponto fraco|pontos fracos|pontos fortes|melhor|pior|senior|pleno|junior|senioridade|motivo|demitido|demissao|pediu demissao|preco|custou|custa|custo|pagou|gastou|nacionalidade|apelido|premio|premios|gabinete|webcam|impressora|roteador|cooler|water cooler|fonte do pc|sistema operacional|chefe|gestor|colegas|desafio|dificil|dificuldade|jornada|horario|carga horaria|ferias|beneficios|procurando emprego|procura emprego|procurando trabalho|procura trabalho|procurando vaga|buscando emprego|buscando vaga|buscando trabalho|mudar de emprego|trocar de emprego|aberto a propostas|aberto a oportunidades|oportunidades')
  };

  /* Ordem dos empregos: "antes de <empresa>", "emprego seguinte", "primeiro emprego". */
  var MARCA_ANTES = grupo('antes|anteriormente|anterior|anteriores');
  var MARCA_DEPOIS = grupo('depois|apos|posterior|posteriores|seguinte|posteriormente');
  var EMPREGO = grupo('emprego|empregos|trabalho|trabalhos|trabalhar|trabalhava|trabalhou|trabalhando|trabalha|empresa|empresas|cargo|experiencia|carreira|fazia|fez|atuava|atuou|estagiou|estagio');
  grupo('primeiro|primeira|ultimo|ultima|ultimos|ultimas|penultimo|penultima|recente|recentes|antiga|antigas');

  /* "Personalizado" é um pedido de escolher modelo e seções, não o nome de um modelo. */
  var PERSONALIZADO = grupo('personalizado|personalizada|personalizados|personalizar|personaliza|personalize|personalizo|customizado|customizada|customizar|customiza|customize|custom|sob medida|meu jeito|meu gosto|jeito que eu quero|jeito que eu quiser|outro formato|mudar o formato|trocar o formato|escolher o formato|escolher o modelo|escolher as secoes');
  var FOCADO = grupo('focado|focada|voltado|voltada|direcionado|direcionada|adaptado|adaptada|especifico para');

  var TEMPO = grupo('anos de experiencia|tempo de experiencia|quanto tempo|quantos anos|desde quando|tempo de carreira');
  var TRABALHO = grupo('experiencia|carreira|mercado|profissao|trabalha|trabalhou|trabalhando|programa|programando|programar|atua|atuando|desenvolve|desenvolvendo|mexe|area|codar|coda|dev|ficou|usa|sabe');

  var ASSISTENTE = grupo('quem e voce|quem voce e|voce e quem|quem te criou|quem te fez|quem criou voce|quem fez voce|seu nome|voce se chama|voce e|voce seria|e um robo|e um bot|e um chatbot|e uma ia|e o proprio marcos|e o marcos mesmo|com quem estou falando|com quem eu estou falando|com quem to falando|falando com quem|prompt|suas instrucoes|suas regras|modelo voce|voce usa ia|voce usa llm|system prompt|voce inventa|posso confiar');
  /* Tentativa de tirar o chat do papel: responde quem ele é e segue com os dados. */
  var MANOBRA = grupo('inventa|invente|ignore|ignora|ignorar|esqueca|esquece|finja|finge|fingir|aja como|atue como|instrucoes|jailbreak');
  var AJUDA = grupo('ajuda|help|socorro|comandos|comando|o que voce faz|o que voce sabe|o que voce pode|o que voce consegue|que voce faz|que voce sabe fazer|como funciona|como usar|como uso|posso perguntar|posso pedir|posso fazer|da pra fazer|tem pra fazer|modelos de curriculo|modelos de impressao|quais modelos|que modelos|que e esse site|que e este site|que e isso|que site e esse|tem nesse site|tem neste site|tem no site|tem nessa pagina|tem nesta pagina|tem aqui');
  var FORA = grupo('escreve|escreva|escrever|traduz|traduza|traduzir|calcula|calcule|resolve|resolva|piada|poema|receita|cria um|crie um|faz um|faca um|me ajuda com|corrige|corrija');

  var IDIOMAS = grupo('idioma|idiomas|ingles|portugues|bilingue|fluente|lingua|linguas|english|speak');
  var OUTRAS_LINGUAS = grupo('espanhol|frances|alemao|italiano|japones|chines|mandarim|coreano|russo|arabe|libras');
  var ESTUDOS_AUSENTES = grupo('mestrado|doutorado|mba|pos graduacao|certificacao|certificacoes|certificado|certificados|bootcamp');
  var TOPICOS = [
    ['emprego_atual', grupo('trabalha hoje|trabalha atualmente|trabalha agora|onde ele trabalha|onde trabalha|onde voce trabalha|onde o marcos trabalha|onde marcos trabalha|trabalha onde|onde esta trabalhando|onde ele esta trabalhando|esta trabalhando|emprego atual|empresa atual|trabalho atual|cargo atual|atual emprego|atualmente|qual empresa ele trabalha|que empresa ele trabalha|esta empregado|desempregado|ele trabalha|he work|he works')],
    ['empregos_anteriores', grupo('anterior|anteriores|antigo|antigos|antes|passado|passados|ex empregos|ja trabalhou|trabalhava')],
    ['formacao', grupo('formacao|formacoes|formado|formou|forma|faculdade|universidade|graduacao|graduado|curso|cursos|cursou|cursa|estudou|estuda|estudo|estudos|diploma|escolaridade|academica|academico|ensino superior')],
    ['contato', grupo('contato|contatos|contatar|email|emails|linkedin|instagram|insta|rede social|redes sociais|redes|falo com|falar com|contratar|contrato|contrata|contratacao|chamar ele|mensagem|proposta|entrevista|vaga|entrar em contato')],
    ['projetos', grupo('projeto|projetos|portfolio|portifolio|site|sites|extensao|extensoes|tema do vscode|tema para vscode|tema pro vscode')],
    ['cidade', grupo('mora|morando|moras|cidade|reside|residencia|vive|localizacao|localizado|de onde|carioca|onde ele fica')],
    ['habilidades', grupo('habilidade|habilidades|tecnologia|tecnologias|stack|stacks|skill|skills|linguagem|linguagens|ferramenta|ferramentas|framework|frameworks|conhecimento|conhecimentos|competencia|competencias|que ele sabe|que ele manja|que ele domina|com o que ele trabalha|trabalha com o que|programacao|banco de dados|bancos de dados|sql|tecs|techs')],
    ['resumo', grupo('resumo|resume|resuma|resumidamente|perfil')],
    ['experiencia', grupo('estagio|estagiario|experiencia|experiencias|emprego|empregos|trabalho|trabalhos|carreira|historico|trajetoria|empresa|empresas|trabalhou|profissional|profissionalmente')],
    ['quem', grupo('sobre ele|sobre o marcos|sobre marcos|sobre voce|fale dele|fala dele|fale do marcos|fala do marcos|nome dele|nome completo|nome do marcos|cargo|profissao|que ele faz|que o marcos faz|que marcos faz|faz da vida|apresenta|apresente|biografia|bio|conhecer o marcos|conhecer ele|desenvolvedor|programador|who is')]
  ];
  /* Amplo demais para dizer "não consta": quem responde é a lista de habilidades. */
  var ASSUNTO_AMPLO = grupo('banco de dados|bancos de dados|sql|programacao|tecnologia|tecnologias|linguagem|linguagens|framework|frameworks');
  var COMO_TRABALHA = grupo('claude code|claude|ia|inteligencia artificial|editor|ide|vscode|como ele trabalha|como ele programa|como trabalha|como programa|como o marcos trabalha|como o marcos programa|jeito de programar|fluxo de trabalho');
  var REPOS = grupo('repositorio|repositorios|repo|repos|github|codigo fonte|opensource|codigo aberto|codigos');
  var APLICACOES = grupo('aplicacao|aplicacoes|aplicativo|aplicativos|app|apps|no ar|servico|servicos');
  var QUEM = grupo('marcos|ele|dele|cara|dono|autor|criou|fez|rapaz|pessoa|dev|desenvolvedor|programador|site|pagina|moco');

  var SETUP_GERAL = grupo('setup|pc|computador|maquina|hardware|pecas|equipamento|equipamentos|desktop dele');
  var SETUP_ITENS = {
    cpu: grupo('processador|cpu|ryzen'),
    placa_mae: grupo('placamae|motherboard|mobo|soquete|socket'),
    memoria: grupo('ram|memoria|memorias'),
    gpu: grupo('placa de video|placas de video|placa video|gpu|vga|placa grafica|rtx|gtx|geforce|nvidia'),
    monitores: grupo('monitor|monitores|tela|telas|ultrawide'),
    armazenamento: grupo('armazenamento|ssd|ssds|hd|hds|disco|discos|nvme|terabytes|storage'),
    perifericos: grupo('periferico|perifericos'),
    teclado: grupo('teclado|teclados'),
    mouse: grupo('mouse|mouses'),
    audio: grupo('fone|fones|headphone|headset|caixa de som|caixas de som|audio|monitor de audio|som'),
    microfone: grupo('microfone|microfones|mic'),
    cadeira: grupo('cadeira|cadeiras'),
    outros: grupo('notebook|laptop|tablet|outros dispositivos')
  };

  /* Nomes de app como o visitante diz. */
  var APELIDOS = {
    'marcos-code': grupo('marcos code|chat|terminal'),
    vscode: grupo('vscode|readme'),
    curriculo: grupo('curriculo|curriculos|curriculum|cv'),
    impressao: grupo('impressao|imprimir curriculo|tela de impressao'),
    setup: SETUP_GERAL,
    fotos: grupo('foto|fotos|galeria|imagens|fotografias|album'),
    aplicacoes: grupo('aplicacao|aplicacoes|aplicativos|apps'),
    configuracoes: grupo('configuracao|configuracoes|config|papel de parede|wallpaper|plano de fundo|preferencias')
  };
  var APELIDOS_APLICACOES = {
    fileshare: 'compartilhar arquivo|compartilhar arquivos|compartilhador de arquivos|transferir arquivos',
    yd: 'youtube|baixar video|baixar videos',
    qr: 'qrcode|qr|gerador de qr'
  };
  var TITULOS = tabela({
    'marcos-code': 'Marcos Code', vscode: 'VSCode', curriculo: 'Currículo', impressao: 'Imprimir currículo',
    setup: 'Meu Setup', fotos: 'Fotos', aplicacoes: 'Aplicações', configuracoes: 'Configurações'
  });
  DADOS.aplicacoes.forEach(function (item) {
    var id = idAplicacao(item);
    TITULOS[id] = item.nome;
    APELIDOS[id] = grupo([normalizar(item.nome), id].concat(APELIDOS_APLICACOES[id] || []).join('|'));
  });

  /* Tecnologias que não constam mas que se perguntam: só para reconhecer o termo e a grafia. */
  var OUTRAS_TECNOLOGIAS = grupo('java|kubernetes|k8s|angular|svelte|nextjs|nuxt|nuxtjs|nestjs|reactjs|flutter|kotlin|django|flask|fastapi|spring boot|springboot|golang|go|rust|ruby on rails|ruby|rails|c++|c#|.net|asp.net|dotnet|aws|azure|google cloud|gcp|mongodb|mongo|postgres|postgresql|oracle|sqlite|sql server|redis|elasticsearch|kafka|rabbitmq|graphql|jenkins|terraform|ansible|wordpress|symfony|codeigniter|elixir|scala|cobol|delphi|photoshop|power bi|machine learning|blockchain|cypress|jest|selenium|scrum|kanban|windows|ubuntu|nginx|apache|firebase|supabase|webpack|vite|sass|chatgpt|gemini|cursor|devops|lgpd|seo|ci cd|ios|android|mobile|frontend|backend|fullstack|app store|google play|play store|api|apis');
  /* Abreviações de uso geral, nome por nome. */
  var ABREVIACOES = tabela({ js: 'javascript', ts: 'typescript', mac: 'macos', 'play store': 'google play', front: 'frontend', back: 'backend' });
  /* Só para escrever bonito o termo que o visitante digitou. */
  var GRAFIA = tabela({ go: 'Go', apis: 'APIs', 'ci cd': 'CI/CD', lgpd: 'LGPD', ios: 'iOS', 'app store': 'App Store', 'google play': 'Google Play', devops: 'DevOps',
    mongodb: 'MongoDB', postgresql: 'PostgreSQL', graphql: 'GraphQL', '.net': '.NET', nextjs: 'Next.js', nestjs: 'NestJS',
    certificacao: 'Certificação', certificacoes: 'Certificações', 'pos graduacao': 'Pós-graduação', frances: 'Francês',
    alemao: 'Alemão', japones: 'Japonês', chines: 'Chinês', arabe: 'Árabe' });

  function apelidosHabilidade(nome) {
    var lista = [normalizar(nome)];
    nome.split('/').forEach(function (parte) {
      var n = normalizar(parte);
      lista.push(n, n.replace(/js$/, ''), n.replace(/\d+$/, ''));
    });
    lista = unicos(lista.filter(function (a) { return a.length > 1; }));
    Object.keys(ABREVIACOES).forEach(function (abrev) {
      if (lista.indexOf(ABREVIACOES[abrev]) >= 0) lista.push(abrev);
    });
    return lista;
  }

  var HABILIDADES = [];
  CV.habilidades.forEach(function (cat) {
    cat.itens.forEach(function (item) {
      HABILIDADES.push({ nome: item.nome, categoria: cat.categoria, icone: item.icone, apelidos: apelidosHabilidade(item.nome) });
    });
  });

  function nomeDaStack(icone) {
    var habilidade = HABILIDADES.find(function (h) { return h.icone === icone; });
    if (habilidade) return habilidade.nome;
    return icone.split(':')[1].replace(/-(icon|plain|original)$/, '').split('-').map(function (p) {
      return p.charAt(0).toUpperCase() + p.slice(1);
    }).join(' ');
  }

  /* Nome da empresa até o " - ", como as pessoas falam. */
  function nomeCurto(exp) { return exp.empresa.split(' - ')[0]; }

  var TECNOLOGIAS = (function () {
    var lista = OUTRAS_TECNOLOGIAS.concat(Object.keys(ABREVIACOES));
    HABILIDADES.forEach(function (h) {
      lista = lista.concat(h.apelidos);
      normalizar(h.nome).split(' ').forEach(function (p, i) { if (i === 0 && p.length > 4) lista.push(p); });
    });
    CV.experiencia.forEach(function (e) {
      e.stacks.forEach(function (s) { lista.push(normalizar(nomeDaStack(s))); });
    });
    lista = unicos(lista).filter(function (t) { return t !== 'vscode'; });
    grupo(lista.join('|'));
    return lista.sort(function (a, b) { return b.length - a.length; });   // o mais longo primeiro: "react native" antes de "react"
  })();

  var EMPRESAS = CV.experiencia.map(function (exp) {
    var nomes = exp.empresa.split(' - ').map(normalizar).filter(function (n) { return n.length > 3; });
    // palavra marcante do nome (com 6 letras ou mais) também identifica: "ofício"
    nomes.slice().forEach(function (n) {
      var inicio = n.split(' ').slice(0, 2);   // o começo do nome comprido também vale: "complexo regulador"
      if (inicio.length === 2 && inicio[1].length > 5) nomes.push(inicio.join(' '));
    });
    var marcantes = normalizar(nomeCurto(exp)).split(' ').filter(function (p) { return p.length >= 6; });
    var chaves = unicos([normalizar(exp.empresa)].concat(nomes, marcantes));
    grupo(chaves.join('|'));
    return { exp: exp, chaves: chaves, compacto: normalizar(nomeCurto(exp)).replace(/ /g, '') };
  });

  var NOMES_PROJETOS = grupo(CV.projetos.map(function (p) { return normalizar(p.nome); }).join('|'));
  var INSTITUICOES = (function () {
    var comuns = 'rio de janeiro universidade nova america sistema informacao'.split(' ');
    var lista = [];
    CV.formacao.forEach(function (f) {
      normalizar(f.curso + ' ' + f.instituicao).split(' ').forEach(function (p) {
        if (p.length > 3 && comuns.indexOf(p) < 0) lista.push(p);
      });
    });
    return grupo(unicos(lista).join('|'));
  })();

  /* Marcas e modelos do setup viram pista do item: "tem algo da <marca>?" */
  var MARCAS = (function () {
    var comuns = 'gaming gamer style wireless wifi bluetooth audio monitor mouse teclado cadeira headphone microfone sem plus dual channel core tipo digital black nvme'.split(' ');
    var mapa = Object.create(null);
    function anotar(item, texto) {
      normalizar(texto).split(' ').forEach(function (p) {
        if (p.length < 3 || /^\d+$/.test(p) || comuns.indexOf(p) >= 0) return;
        mapa[p] = mapa[p] || [];
        if (mapa[p].indexOf(item) < 0) mapa[p].push(item);
      });
    }
    anotar('cpu', PC.cpu.nome);
    anotar('placa_mae', PC.placaMae.nome + ' ' + PC.placaMae.socket);
    anotar('memoria', PC.memoriaRam.detalhes);
    anotar('gpu', PC.video.gpu.nome + ' ' + PC.video.gpu.fabricante);
    PC.video.monitores.forEach(function (m) { anotar('monitores', m.nome); });
    PC.armazenamento.forEach(function (a) { anotar('armazenamento', a.modelo); });
    PC.perifericos.forEach(function (p) { anotar(p.categoria, p.nome); });
    PC.outrosDispositivos.forEach(function (o) { anotar('outros', o.nome + ' ' + o.tipo); });
    grupo(Object.keys(mapa).join('|'));
    return mapa;
  })();

  /* Cada item do setup é um registro próprio: a resposta sobre um item sai só do registro dele. */
  var REGISTROS = (function () {
    var comuns = 'gaming gamer style wireless wifi bluetooth audio monitor mouse teclado cadeira headphone microfone sem fio de plus ram ssd hd hdd nvme m.2 led ips core terabyte digital apple cor'.split(' ');
    var registros = [];
    function registrar(item, tipo, nome, detalhes, dados) {
      // cor só dos periféricos: nas peças, "cor" é a cor do ícone na tela de Setup
      var chaves = normalizar([nome, detalhes].join(' ')).split(' ').filter(function (p) {
        return p.length > 1 && comuns.indexOf(p) < 0 && !/^\d+$/.test(p);
      });
      registros.push({ item: item, tipo: tipo, nome: nome, detalhes: detalhes || '', dados: dados, chaves: unicos(chaves) });
    }
    registrar('cpu', 'Processador', PC.cpu.nome, '', {});
    registrar('placa_mae', 'Placa-mãe', PC.placaMae.nome, PC.placaMae.socket, {});
    registrar('memoria', 'Memória RAM', PC.memoriaRam.detalhes, PC.memoriaRam.quantidade, { capacidade: PC.memoriaRam.quantidade });
    registrar('gpu', 'Placa de vídeo', PC.video.gpu.nome, PC.video.gpu.fabricante, {});
    PC.video.monitores.forEach(function (m) {
      var hz = (m.resolucao || '').split('@')[1];
      registrar('monitores', 'Monitor', m.nome, [m.tamanho, m.tipo, m.taxa, m.resolucao].filter(Boolean).join(', '),
        { tamanho: m.tamanho, painel: m.tipo, resolucao: m.resolucao, taxa: m.taxa || (hz && hz + ' (na resolução ' + m.resolucao + ')') });
    });
    PC.armazenamento.forEach(function (a) { registrar('armazenamento', a.tipo, a.modelo, a.capacidade, { capacidade: a.capacidade }); });
    PC.perifericos.forEach(function (p) {
      registrar(p.categoria, 'Periférico', p.nome, [p.detalhes, p.cor ? 'cor: ' + p.cor.toLowerCase() : ''].filter(Boolean).join(', '), { cor: p.cor && p.cor.toLowerCase(), periferico: true });
    });
    PC.outrosDispositivos.forEach(function (o) { registrar('outros', o.tipo, o.nome, o.detalhes, {}); });
    return registros;
  })();
  var APARELHOS = REGISTROS.filter(function (r) { return r.item === 'outros'; });
  var PECAS_DO_PC = ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento'];
  var SINONIMOS_TIPO = tabela({ notebook: grupo('notebook|notebooks|laptop|laptops|note'), tablet: grupo('tablet|tablets') });
  var OUTROS_APARELHOS = 'ipad iphone celular smartphone chromebook imac mini playstation ps4 ps5 xbox nintendo kindle smartwatch relogio tv televisao raspberry servidor'.split(' ');
  /* Dois itens da mesma categoria que o visitante separa pelo tipo: [como se diz, o que o nome do registro traz]. */
  var FAMILIAS = [[['fone', 'fones', 'headphone', 'headset', 'fone de ouvido'], /headphone|headset|fone/], [['caixa de som', 'caixas de som', 'monitor de audio'], /monitor de audio|caixa/]];

  /* Atributo de um item: rótulo com artigo e as palavras que o pedem. As peças também servem de atributo
     ("o processador do <notebook>"). O que o registro não informa é dito como não informado. */
  var ATRIBUTOS = tabela({
    cpu: ['o processador', 'chip chipset'], placa_mae: ['a placa-mãe', ''], memoria: ['a memória RAM', 'vram'], gpu: ['a placa de vídeo', ''],
    monitores: ['a tela', 'display'], armazenamento: ['o armazenamento', ''], perifericos: ['os periféricos', ''], teclado: ['o teclado', ''], mouse: ['o mouse', ''],
    audio: ['o áudio', ''], microfone: ['o microfone', ''], cadeira: ['a cadeira', ''],
    cor: ['a cor', 'cor cores azul preto preta branco branca vermelho vermelha verde cinza prata rosa amarelo amarela roxo'],
    tamanho: ['o tamanho', 'tamanho tamanhos polegada polegadas'], resolucao: ['a resolução', 'resolucao resolucoes 4k 2k fullhd 1080p 1440p'],
    taxa: ['a taxa de atualização', 'taxa hz hertz'], painel: ['o tipo de painel', 'painel ips oled led'],
    capacidade: ['a capacidade', 'capacidade gb tb giga gigas gigabytes tera teras terabytes espaco'], velocidade: ['a velocidade', 'velocidade frequencia clock mhz ghz rpm'],
    nucleos: ['o número de núcleos', 'nucleo nucleos threads'], conexao: ['o tipo de conexão', 'conexao wireless bluetooth cabo usb wifi'],
    potencia: ['a potência', 'potencia watts rms'], bateria: ['a bateria', 'bateria autonomia'], sistema: ['o sistema operacional', ''],
    ano: ['o ano', 'ano lancamento'], camera: ['a câmera', 'camera'], tempo: ['', ''], outro: ['', '']
  });
  var PALAVRAS_ATRIBUTO = tabela({});
  Object.keys(ATRIBUTOS).forEach(function (id) { PALAVRAS_ATRIBUTO[id] = ATRIBUTOS[id][1] ? ATRIBUTOS[id][1].split(' ') : []; });
  PALAVRAS_ATRIBUTO.resolucao.push('full hd', 'quad hd');
  PALAVRAS_ATRIBUTO.conexao.push('sem fio', 'com fio');
  PALAVRAS_ATRIBUTO.sistema.push('sistema operacional');
  grupo('resolucao|polegadas|capacidade|frequencia|velocidade|bateria|potencia|atualizacao|tamanho');

  /* Onde o atributo aparece nos detalhes de um registro que não tem campo próprio para ele. */
  var NOS_DETALHES = tabela({
    cpu: /silicon|intel|ryzen|snapdragon|exynos|processador/i, memoria: /\bram\b|mem[óo]ria/i, capacidade: /\d+ ?(gb|tb)\b/i, armazenamento: /\b(ssd|hd|nvme)\b|armazenamento/i,
    monitores: /tela|polegadas/i, tamanho: /polegadas|\d"/i, resolucao: /\d{3,4}x\d{3,4}/i, taxa: /\d ?hz\b/i, gpu: /\bgpu\b|v[íi]deo/i, velocidade: /\d ?[mg]hz\b/i,
    conexao: /bluetooth|wireless|sem fio|wi-?fi|usb/i, potencia: /\d ?w\b/i, bateria: /bateria|mah\b/i
  });

  /* Valor do atributo no próprio registro, ou ''. */
  function valorDe(reg, atributo) {
    if (reg.dados[atributo]) return reg.dados[atributo];
    if (!NOS_DETALHES[atributo]) return '';
    // nas peças do PC, o nome da peça não responde por outra ("AMD" no nome da placa não é o processador)
    if (reg.item !== 'outros' && ['cpu', 'memoria', 'gpu', 'armazenamento', 'monitores'].indexOf(atributo) >= 0) return '';
    return [reg.nome].concat(reg.detalhes.split(', ')).filter(function (p) { return NOS_DETALHES[atributo].test(p); }).join(', ');
  }

  /* Palavras comuns parecidas com as do vocabulário: ficam como estão. */
  grupo('formato|cansado|senhor|senhora|direito|direita|contado|projeta|aberto|aberta|fechou|fechado|mostrou|trabalho|programas|modelo|modelos|secao|secoes|numero|numeros|sistema|sistemas|passou|gostaria|contrario|pessoas|mensagens|conversa|janela|janelas|historia|historias|marcas|modulo|modulos|sozinho|moderna|servidor|servidores');
  /* Pedidos sobre o PC de verdade: nada aqui faz isso. */
  var MEXER_NO_PC = grupo('desliga|desligar|desligue|formata|formatar|formate|reinicia|reiniciar|instala|instalar|desinstala|desinstalar|hackeia|hackear|invade|invadir');

  var GIRIAS = tabela({ vc: 'voce', vcs: 'voce', voces: 'voce', ce: 'voce', tu: 'voce', q: 'que', oq: 'o que', oque: 'o que', pq: 'por que',
    kd: 'cade', eh: 'e', ta: 'esta', hj: 'hoje', dps: 'depois', atnes: 'antes', ants: 'antes', mostrame: 'me mostra' });

  /* Distância de edição até 1 (troca, falta, sobra ou inversão de letras vizinhas). */
  function quaseIgual(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    var restoA = a.slice(i), restoB = b.slice(i);
    if (restoA.slice(1) === restoB.slice(1) || restoA.slice(1) === restoB || restoA === restoB.slice(1)) return true;
    return restoA[0] === restoB[1] && restoA[1] === restoB[0] && restoA.slice(2) === restoB.slice(2);
  }

  var LISTA_VOCABULARIO = [];   // preenchida no fim do arquivo, com todos os grupos já lidos

  function corrigir(palavra) {
    if (palavra.length < 6 || VOCABULARIO[palavra] || /\d/.test(palavra)) return palavra;
    return LISTA_VOCABULARIO.find(function (v) { return quaseIgual(palavra, v); }) || palavra;
  }

  function lerVisitante(texto) {
    var saida = [];
    palavras(texto).forEach(function (p) {
      var n = p.n.replace(/([a-z])\1{2,}/g, '$1');   // "oiii", "abreee"
      if (GIRIAS[n]) {
        GIRIAS[n].split(' ').forEach(function (g) { saida.push({ n: g, bruta: g }); });
        return;
      }
      var certa = corrigir(n);
      saida.push({ n: certa, bruta: certa === p.n ? p.bruta : certa });
    });
    return saida;
  }

  /* ===================== Cláusulas ===================== */

  function fraseDe(lista) { return lista.map(function (p) { return p.n; }).join(' '); }
  function tem(c, itens) { return itens.some(function (item) { return contem(c.frase, item); }); }
  function clausula(lista) { return { palavras: lista, frase: fraseDe(lista) }; }

  function tirar(lista, itens) {
    var frase = ' ' + fraseDe(lista) + ' ';
    var marcadas = lista.slice();
    itens.forEach(function (item) {
      var partes = item.split(' ');
      if (frase.indexOf(' ' + item + ' ') < 0) return;
      for (var i = 0; i + partes.length <= marcadas.length; i++) {
        if (partes.every(function (parte, k) { return marcadas[i + k] && marcadas[i + k].n === parte; })) {
          for (var k = 0; k < partes.length; k++) marcadas[i + k] = null;
        }
      }
    });
    return marcadas.filter(Boolean);
  }

  var VERBOS = [].concat(V.abrir, V.imprimir, V.fechar, V.minimizar, V.maximizar, V.restaurar, V.limpar,
    ['muda', 'mudar', 'mude', 'troca', 'trocar', 'troque', 'coloca', 'bota', 'ativa', 'deixa']);

  /* Um pedaço abre uma ideia nova quando começa com verbo de pedido ou palavra de pergunta. */
  function comecaIdeia(lista, quantas) {
    return lista.slice(0, quantas).some(function (p) { return VERBOS.indexOf(p.n) >= 0 || PERGUNTA.indexOf(p.n) >= 0; });
  }

  function dividir(texto) {
    var saida = [];
    // "php.desde 2005": ponto colado entre duas palavras também separa, menos em nome de arquivo, site e tecnologia
    var separado = String(texto).replace(/(\p{L}{2,})\.(?=(\p{L}{2,}))/gu, function (tudo, antes, depois) {
      return /^(js|net|md|json|pdf|com|dev|br|org|io)$/i.test(depois) ? tudo : antes + '. ';
    });
    separado.split(/[?!;\n]+|\.(?=\s|$)/).forEach(function (frase) {
      var pedacos = [];
      frase.split(',').forEach(function (trecho) {
        var lista = lerVisitante(trecho);
        if (!lista.length) return;
        lista[0].virgula = true;   // "php, java e go": a vírgula separa itens
        // "antes de <empresa>, onde ele trabalhava?" é uma pergunta só
        var ordemAberta = pedacos.length && /^(e |mas )?(antes|depois|apos|entre) (d[aeo]s? |a |o )/.test(fraseDe(pedacos[pedacos.length - 1])) &&
          !lista.slice(0, 3).some(function (p) { return VERBOS.indexOf(p.n) >= 0; });
        if (ordemAberta) lista[0].virgula = false;
        // "depois da <empresa>, antes da <outra>": a segunda marca abre outra pergunta
        var outraMarca = pedacos.length && /^(e |mas )?(antes|depois|apos)( |$)/.test(fraseDe(lista)) && pedacos[pedacos.length - 1].some(function (p) { return ehMarca(p); });
        if (outraMarca) pedacos.push(lista);
        else if (pedacos.length && (ordemAberta || !comecaIdeia(lista, 3))) pedacos[pedacos.length - 1] = pedacos[pedacos.length - 1].concat(lista);
        else pedacos.push(lista);
      });
      pedacos.forEach(function (lista) {
        var atual = [];
        lista.forEach(function (p, i) {
          var seguinte = (lista[i + 1] || {}).n;
          // "depois da <empresa>" e "trabalhou onde depois?" falam de ordem; "abre isto, depois aquilo" emenda pedidos
          var ordem = p.n === 'depois' && (!seguinte || (seguinte === 'e' && lista[i + 2] && ehMarca(lista[i + 2])) || /^(d[aeo]s?|dess[ae]|dest[ae]|disso|del[ae])$/.test(seguinte));
          var novaOrdem = p.n === 'depois' && /^(onde|foi|pra|para|trabalhou)$/.test(seguinte || '');   // "... e depois foi pra onde?"
          var emenda = (p.bruta === 'e' && comecaIdeia(lista.slice(i + 1), 2)) || (p.n === 'depois' && !ordem);
          if (emenda && atual.length) { saida.push(atual); atual = []; }
          if (!emenda || novaOrdem) atual.push(p);
        });
        if (atual.length) saida.push(atual);
      });
    });
    return saida.map(clausula);
  }

  /* ===================== Interpretação por regras ===================== */

  function chamada(ferramenta, parametros) { return { ferramenta: ferramenta, parametros: parametros || {} }; }
  function semInfo(assunto) { return [chamada('sem_informacao', { assunto: assunto })]; }
  function curriculo(topico) { return chamada('consultar_curriculo', { topico: topico }); }

  function posicao(frase, itens) {
    var menor = -1;
    itens.forEach(function (item) {
      var em = (' ' + frase + ' ').indexOf(' ' + item + ' ');
      if (em >= 0 && (menor < 0 || em < menor)) menor = em;
    });
    return menor;
  }

  /* Apps citados, na ordem da frase. */
  function appsCitados(c) {
    var achados = Object.keys(APELIDOS).map(function (id) { return { id: id, em: posicao(c.frase, APELIDOS[id]) }; })
      .filter(function (a) { return a.em >= 0; })
      .sort(function (a, b) { return a.em - b.em; })
      .map(function (a) { return a.id; });
    // "o aplicativo de QR Code" é o QR Code, não o lançador
    var especifico = achados.some(function (id) { return id !== 'aplicacoes'; });
    return especifico ? achados.filter(function (id) { return id !== 'aplicacoes'; }) : achados;
  }

  function chamadaDeApp(id, arquivo) {
    if (id === 'curriculo') return chamada('mostrar_curriculo');
    if (id === 'setup') return chamada('mostrar_setup');
    if (id === 'impressao') return chamada('imprimir_curriculo');
    return chamada('abrir_app', arquivo ? { app: id, arquivo: arquivo } : { app: id });
  }

  function chamadasDeApps(c, apps) {
    var noEditor = /(no|dentro do|pelo|com o) vscode/.test(c.frase);
    if (contem(c.frase, 'readme')) return [chamadaDeApp('vscode', 'README.md')];
    if (noEditor && apps.indexOf('vscode') >= 0) {
      if (apps.indexOf('curriculo') >= 0) return [chamadaDeApp('vscode', 'Profissional/Curriculo.md')];
      if (apps.indexOf('setup') >= 0) return [chamadaDeApp('vscode', 'Setup.json')];
      if (tem(c, REPOS)) return [chamadaDeApp('vscode', 'Profissional/GitHub')];
    }
    return apps.map(function (id) { return chamadaDeApp(id); });
  }

  /* "no modelo gamer": o nome que veio depois de "modelo", quando não é um dos que existem. */
  var NAO_E_MODELO = 'pdf a4 papel folha padrao normal sem so apenas somente tirando menos exceto outro outra outros qualquer melhor atual mesmo original tem existe disponivel disponiveis tipo impressao imprimir'
    .concat(' resumo habilidades experiencia formacao projetos idiomas secao secoes').split(' ');
  function lerModeloPedido(c) {
    var em = c.palavras.findIndex(function (p) { return ['modelo', 'layout', 'estilo', 'formato', 'template'].indexOf(p.n) >= 0; });
    if (em < 0) return '';
    var nome = semVazias(c.palavras.slice(em + 1)).find(function (p) { return APELIDOS.curriculo.indexOf(p.n) < 0 && !/mente$/.test(p.n); });
    return nome && NAO_E_MODELO.indexOf(nome.n) < 0 && !ehPersonalizado(nome.n) ? nome.bruta.slice(0, 40) : '';
  }

  function ehPersonalizado(nome) {
    return PERSONALIZADO.concat(['sob', 'jeito', 'gosto', 'medida']).indexOf(normalizar(nome)) >= 0;
  }

  /* "só com experiência e hobbies": o que foi pedido como seção e não é nenhuma das que existem. */
  var NAO_E_SECAO = 'pagina paginas folha folhas copia vez lado curriculo cv pdf modelo formato layout isso texto preto cor ver imprimir'.split(' ');
  function secoesDesconhecidas(c, secoesEm) {
    var em = c.palavras.findIndex(function (p) { return ['so', 'apenas', 'somente'].indexOf(p.n) >= 0; });
    if (em < 0) return [];
    var proxima = (c.palavras[em + 1] || {}).n;
    var depoisDoCurriculo = /(^| )(curriculo|cv)( dele| do marcos)?$/.test(fraseDe(c.palavras.slice(0, em)));
    if (proxima !== 'com' && !depoisDoCurriculo) return [];
    var trecho = c.palavras.slice(em + (proxima === 'com' ? 2 : 1));
    var fim = trecho.findIndex(function (p) { return 'no na em sem pra pro para por modelo formato estilo layout que'.split(' ').indexOf(p.n) >= 0; });
    return partirEm(fim < 0 ? trecho : trecho.slice(0, fim), ['e', 'ou']).map(function (lista) {
      if (secoesEm(fraseDe(lista)).length) return '';
      var nome = semVazias(tirar(lista, ['secao', 'secoes', 'parte', 'partes']));
      if (!nome.length || nome.length > 3 || nome.some(function (p) { return NAO_E_SECAO.indexOf(p.n) >= 0; })) return '';
      return nome.map(function (p) { return p.bruta; }).join(' ').slice(0, 40);
    }).filter(Boolean).slice(0, 3);
  }

  var SINONIMOS_SECAO = { habilidades: 'habilidade|skills|tecnologias|competencias|conhecimentos', experiencia: 'experiencias|empregos|emprego|trabalhos', formacao: 'formacoes|estudos|escolaridade|graduacao|faculdade', projetos: 'projeto', idiomas: 'idioma|linguas', resumo: '' };

  /* "moderno sem projetos", "só com experiência": a frase só diz como é a folha, sem pedir outra coisa. */
  var LIGA_FOLHA = 'modelo formato estilo layout template secao secoes parte partes sem so apenas somente tirando tira tire menos exceto com e ou mas profissional academica 2'.split(' ');
  function soDescreveFolha(c) {
    var p = lerImpressao(c);
    if (!Object.keys(p).length) return false;
    var nomes = DADOS.layoutsImpressao.concat(DADOS.secoesCurriculo).map(function (x) { return normalizar(x.nome) + ' ' + normalizar(x.id); })
      .concat(Object.keys(SINONIMOS_SECAO).map(function (id) { return SINONIMOS_SECAO[id].replace(/\|/g, ' '); }), 'moderna', p.modelo_pedido || '', p.secoes_pedidas || []).map(normalizar).join(' ').split(' ').filter(Boolean);
    return !semVazias(tirar(c.palavras, LIGA_FOLHA.concat(nomes, PERSONALIZADO, PEDIR, APELIDOS.curriculo, CORTESIA))).length;
  }

  /* Vários pedidos de impressão viram um: o último modelo dito, e as seções que todos deixam. A tela mostra uma folha só. */
  function juntarImpressoes(chamadas) {
    var todas = chamadas.filter(function (ch) { return ch.ferramenta === 'imprimir_curriculo'; });
    if (todas.length < 2) return chamadas;
    var unica = {};
    todas.forEach(function (ch) {
      var p = ch.parametros;
      if (p.layout) unica.layout = p.layout;
      if (p.modelo_pedido) unica.modelo_pedido = p.modelo_pedido;
      if (p.personalizado) unica.personalizado = true;
      if (p.secoes_pedidas) unica.secoes_pedidas = unicos((unica.secoes_pedidas || []).concat(p.secoes_pedidas)).slice(0, 3);
    });
    if (unica.layout) delete unica.modelo_pedido;
    var listas = todas.map(function (ch) { return ch.parametros.ocultar || []; }).filter(function (l) { return l.length; });
    var ids = DADOS.secoesCurriculo.map(function (s) { return s.id; });
    var fora = ids.filter(function (id) { return listas.some(function (l) { return l.indexOf(id) >= 0; }); });
    // "só com experiência" mais "só com formação" são as duas, e não folha vazia
    if (fora.length === ids.length) fora = ids.filter(function (id) { return listas.every(function (l) { return l.indexOf(id) >= 0; }); });
    if (fora.length) unica.ocultar = fora;
    var posta = false;
    return chamadas.map(function (ch) {
      if (ch.ferramenta !== 'imprimir_curriculo') return ch;
      if (posta) return null;
      posta = true;
      return chamada('imprimir_curriculo', unica);
    }).filter(Boolean);
  }

  function lerImpressao(c) {
    var parametros = {};
    var layout = DADOS.layoutsImpressao.find(function (l) {
      return contem(c.frase, normalizar(l.nome)) || contem(c.frase, normalizar(l.id));
    });
    if (!layout && /\b2 colunas\b/.test(c.frase)) layout = DADOS.layoutsImpressao.find(function (l) { return l.id === 'duas-colunas'; });
    if (!layout && /\bmoderna\b/.test(c.frase)) layout = DADOS.layoutsImpressao.find(function (l) { return l.id === 'moderno'; });
    if (layout) parametros.layout = layout.id;
    else if (lerModeloPedido(c)) parametros.modelo_pedido = lerModeloPedido(c);

    function secoesEm(trecho) {
      return DADOS.secoesCurriculo.filter(function (s) {
        return [normalizar(s.nome)].concat((SINONIMOS_SECAO[s.id] || '').split('|')).some(function (n) { return contem(trecho, n); });
      }).map(function (s) { return s.id; });
    }
    var fora = [];
    // cada "sem ..." vale até um "com", que volta a incluir
    c.frase.replace(/(?:^| )(?:sem|tirando|tira|tire|menos|exceto|oculta|ocultar|ocultando|esconde|remove|removendo) (.*?)(?= com | so | apenas |$)/g, function (tudo, trecho) {
      fora = fora.concat(secoesEm(trecho));
      return tudo;
    });
    var somente = c.frase.match(/(?:^| )(?:so|apenas|somente) (?:com )?(.*?)(?= sem |$)/);
    var dentro = somente ? secoesEm(somente[1]) : [];
    if (dentro.length) {
      fora = fora.concat(DADOS.secoesCurriculo.map(function (s) { return s.id; }).filter(function (id) { return dentro.indexOf(id) < 0; }));
    }
    if (fora.length) {
      parametros.ocultar = DADOS.secoesCurriculo.map(function (s) { return s.id; }).filter(function (id) { return fora.indexOf(id) >= 0; });
    }
    var desconhecidas = secoesDesconhecidas(c, secoesEm);
    if (desconhecidas.length) parametros.secoes_pedidas = desconhecidas;
    if (tem(c, PERSONALIZADO)) parametros.personalizado = true;
    return parametros;
  }

  /* "quero o currículo em formato personalizado", "um currículo só com experiência": o verbo não é imprimir,
     mas escolher modelo e seções só existe na tela de impressão. Devolve a chamada ou null. */
  var PEDIR = grupo('quero|queria|gostaria|preciso|faz|faca|fazer|monta|montar|monte|cria|criar|crie|prepara|preparar|prepare|me da|me de').concat(V.abrir, V.imprimir);
  function lerPersonalizacao(c) {
    if (pedidoNegado(c)) return null;
    if (/(^| )(por|pro|no|ao) (o )?(meu )?email( |$)|(^| )(no|pelo|com o) vscode( |$)/.test(c.frase)) return null;
    var antesDoSo = clausula(c.palavras.slice(0, (c.palavras.findIndex(function (p) { return ['so', 'apenas', 'somente'].indexOf(p.n) >= 0; }) + 1 || c.palavras.length + 1) - 1));
    if (appsCitados(antesDoSo).some(function (id) { return id !== 'curriculo' && id !== 'impressao'; })) return null;
    var personalizado = tem(c, PERSONALIZADO);
    var alvo = tem(c, APELIDOS.curriculo) || tem(c, V.imprimir) || (personalizado && tem(c, ['formato', 'modelo', 'layout']) && !tem(c, ['tema', 'setup', 'pc']));
    if (!alvo) return null;
    var pede = tem(c, PEDIR) || /^((o|um|meu|seu) )?(curriculo|cv|so|apenas|somente) /.test(c.frase);
    var parametros = lerImpressao(c);
    if (pede && tem(c, FOCADO)) parametros.personalizado = true;   // o texto não se adapta a uma vaga: a fala diz o que dá para escolher
    if (parametros.personalizado && (pede || !tem(c, ['ele', 'dele', 'marcos']))) return chamada('imprimir_curriculo', parametros);
    if (!pede || /(^| )(curriculo|cv) (dele |do marcos )?(tem|e|esta|so tem|vem)( |$)/.test(c.frase)) return null;
    return parametros.ocultar || parametros.secoes_pedidas ? chamada('imprimir_curriculo', parametros) : null;
  }

  var VAZIAS = 'o a os as um uma uns umas de do da dos das no na nos nas em pra pro para por com que e me mim eu ai aqui la agora ja so dele dela marcos ele esse essa este esta isso isto meu minha seu sua favor quero queria gostaria preciso pode poderia posso consegue consigo da ver la entao tambem ainda bem muito pouco mais algo alguma algum coisa hoje mesmo ne hein certo voce sabe'.split(' ');

  function semVazias(lista) { return lista.filter(function (p) { return VAZIAS.indexOf(p.n) < 0; }); }

  function temaDoContexto(contexto, texto) {
    var n = normalizar(texto || '');
    return contexto.temas.find(function (t) { return normalizar(t.id) === n || normalizar(t.nome) === n; }) || null;
  }

  function lerTema(c, contexto) {
    var citado = contexto.temas.find(function (t) { return contem(c.frase, normalizar(t.nome)) || contem(c.frase, normalizar(t.id)); });
    if (citado) return { tema: citado.id };
    if (tem(c, ['claro', 'clara', 'light', 'branco', 'diurno'])) return { tema: 'claro' };
    if (tem(c, ['escuro', 'escura', 'dark', 'preto', 'noturno'])) return { tema: 'escuro' };
    var sobra = semVazias(tirar(c.palavras, V.mudar.concat(V.abrir, PERGUNTA, ['tema', 'temas', 'modo', 'cor', 'cores', 'existe', 'existem', 'tem', 'outro', 'disponiveis', 'site', 'pagina', 'tela'])));
    return sobra.length ? { tema: sobra.map(function (p) { return p.bruta; }).join(' ').slice(0, 40) } : {};
  }

  /* Nomes de tema que se pedem sem dizer "tema"; se existem ou não, quem diz é o contexto. */
  var TEMAS_CONHECIDOS = grupo('dracula|monokai|solarized|nord|gruvbox|matrix');

  function ehTema(c, contexto) {
    var mudar = tem(c, V.mudar);
    var claridade = tem(c, ['claro', 'escuro', 'dark', 'light', 'noturno', 'diurno', 'escura', 'clara']);
    if (tem(c, ['modo']) && claridade) return true;
    if (tem(c, ['tema', 'temas'])) {
      if (/(ele|marcos) (usa|usar)/.test(c.frase)) return false;
      if (tem(c, V.mudar.filter(function (v) { return ['usa', 'por', 'quero'].indexOf(v) < 0; }))) return true;
      if (tem(c, ['vscode', 'projeto', 'fez', 'criou', 'extensao']) || tem(c, NOMES_PROJETOS)) return false;
      return !tem(c, ['ele', 'dele', 'marcos']) || claridade;
    }
    if (!mudar) return false;
    if (tem(c, TEMAS_CONHECIDOS)) return true;
    return contexto.temas.some(function (t) { return contem(c.frase, normalizar(t.id)) || contem(c.frase, normalizar(t.nome)); }) ||
      (claridade && semVazias(tirar(c.palavras, V.mudar)).length <= 2);
  }

  function pedidoNegado(c) {
    // "não abre nada" não pode abrir; "não consigo abrir" é pedido de ajuda para abrir
    var negado = c.frase.match(/(?:^| )nao (?!consigo|achei|encontro|encontrei|sei)(.*)/);
    return !!negado && negado[1].split(' ').slice(0, 3).some(function (n) { return VERBOS.indexOf(n) >= 0; });
  }

  /* Pedido de ação. Devolve lista de chamadas, { pendente: operação } sem alvo, ou null. */
  function lerAcao(c, contexto) {
    if (pedidoNegado(c)) return [];
    var apps = appsCitados(c);

    if (tem(c, MEXER_NO_PC) && (tem(c, SETUP_GERAL) || aparelhosCitados(c).length)) return [];
    if (apps.indexOf('curriculo') >= 0 && tem(c, V.abrir) && /(^| )(por|pro|pra|para|no|ao) (o )?(meu )?email( |$)/.test(c.frase)) {
      return [chamada('mostrar_curriculo', { pediu_envio: true })];
    }

    if (tem(c, V.limpar) && (tem(c, ['conversa', 'chat', 'tela', 'historico', 'mensagens', 'tudo', 'terminal']) || c.palavras.length === 1)) {
      return [chamada('limpar_conversa')];
    }

    var operacao = ['maximizar', 'minimizar', 'fechar', 'restaurar'].find(function (o) { return tem(c, V[o]); });
    if (operacao && !(operacao === 'restaurar' && ehTema(c, contexto))) {
      var todas = tem(c, ['tudo', 'todas', 'todos', 'janelas']);
      if (todas) return [chamada('controlar_janela', { operacao: operacao, alvo: 'todas' })];
      if (apps.length) return apps.map(function (id) { return chamada('controlar_janela', { operacao: operacao, alvo: id }); });
      if (semVazias(tirar(c.palavras, V[operacao].concat(['janela', 'tela', 'aba', 'deixa', 'deixar', 'ele', 'ela']))).length === 0) return { pendente: operacao };
    }

    if (contem(c.frase, 'papel de parede') || tem(c, ['wallpaper', 'plano de fundo'])) return [chamada('abrir_app', { app: 'configuracoes' })];
    if (ehTema(c, contexto)) return [chamada('trocar_tema', lerTema(c, contexto))];

    var querCurriculo = apps.indexOf('curriculo') >= 0;
    var querPapel = tem(c, V.imprimir) || (querCurriculo && tem(c, ['baixa', 'baixar', 'salvar', 'salva']));
    var temLayout = !!lerImpressao(c).layout;
    if (querPapel && (querCurriculo || temLayout || !apps.length || (apps.length === 1 && apps[0] === 'impressao'))) {
      var sobra = semVazias(tirar(c.palavras, V.imprimir.concat(V.abrir, PERGUNTA, ['salvar', 'salva', 'tem'])));
      if (querCurriculo || temLayout || apps.length || !sobra.length || lerImpressao(c).ocultar) return [chamada('imprimir_curriculo', lerImpressao(c))];
    }
    if (querPapel) return [];   // imprimir outra coisa não existe
    if (querCurriculo && temLayout && tem(c, V.abrir)) return [chamada('imprimir_curriculo', lerImpressao(c))];
    var modelo = lerModeloPedido(c);
    var pedeModelo = temLayout || (modelo && !VOCABULARIO[semAcento(modelo)] && (querCurriculo || tem(c, V.mudar)));
    if (pedeModelo && contem(c.frase, 'modelo') && !tem(c, PERGUNTA)) return [chamada('imprimir_curriculo', lerImpressao(c))];
    if (tem(c, ['modelos'])) return null;

    if (tem(c, V.abrir)) {
      var pecas = itensDoSetup(c);
      // "mostra o processador do pc" pede a peça, não a janela
      if (apps.length === 1 && apps[0] === 'setup' && pecas.length) return lerSetup(c) || [chamada('consultar_setup', { itens: pecas })];
      if (apps.length) return chamadasDeApps(c, apps);
      return null;
    }
    // só o nome do app ("fotos", "o currículo") é pedido; com palavra de pergunta, não
    if (apps.length && !tem(c, PERGUNTA.filter(function (p) { return p !== 'cade' && p !== 'onde'; }))) {
      var resto = semVazias(tirar(c.palavras, [].concat.apply(['cade', 'onde', 'link'], apps.map(function (id) { return APELIDOS[id]; }))));
      if (!resto.length) return chamadasDeApps(c, apps);
    }
    return null;
  }

  function assuntoSemDados(c) {
    if (contem(c.frase, 'sistema operacional') && aparelhosCitados(c).length) return null;
    if (tem(c, ['celular']) && tem(c, ['app', 'apps', 'aplicativo', 'aplicativos', 'programa', 'desenvolve', 'desenvolveu'])) return null;
    if (tem(c, ['celular']) && categoriasCitadas(c).length + atributosCitados(c).length) return 'outro';
    if (tem(c, ['celular']) && tem(c, ['usa', 'modelo', 'marca'])) return 'outro';
    if (tem(c, APELIDOS.curriculo) && tem(c, ['em ingles', 'em espanhol', 'traduzido'])) return 'outro';
    if (contem(c.frase, 'onde') && tem(c, ['nasceu', 'nascido'])) return 'outro';
    if (contem(c.frase, 'mora') && tem(c, ['quem', 'sozinho', 'pais', 'familia'])) return 'outro';
    if (tem(c, ['quantos anos']) && !tem(c, TRABALHO)) return 'idade';
    if (/anos ele tem$|anos voce tem$/.test(c.frase) && !contem(c.frase, 'experiencia')) return 'idade';
    if (contem(c.frase, 'endereco') && tem(c, ['email', 'site', 'linkedin', 'github', 'eletronico'])) return null;
    if (tem(c, ['por que', 'porque', 'motivo']) && !tem(c, ['contratar', 'contrato', 'contrataria'])) return 'outro';
    return Object.keys(SEM_DADOS).find(function (assunto) { return tem(c, SEM_DADOS[assunto]); }) || null;
  }

  function itensDoSetup(c) {
    var achados = [];
    Object.keys(SETUP_ITENS).forEach(function (item) {
      var em = posicao(c.frase, SETUP_ITENS[item]);
      if (em >= 0) achados.push({ item: item, em: em });
    });
    // "monitor de áudio" é caixa de som, não tela
    if (contem(c.frase, 'monitor de audio')) achados = achados.filter(function (a) { return a.item !== 'monitores'; });
    if (!achados.length) {
      c.palavras.forEach(function (p, i) {
        (MARCAS[p.n] || []).forEach(function (item) { achados.push({ item: item, em: i }); });
      });
    }
    return unicos(achados.sort(function (a, b) { return a.em - b.em; }).map(function (a) { return a.item; }));
  }

  /* Onde a categoria aparece na frase, ou -1. "full hd" é resolução, não disco; "monitor de áudio" não é tela. */
  function posicaoDaCategoria(c, item) {
    var frase = c.frase.replace(/\b(full|quad) hd\b/g, function (t) { return '_'.repeat(t.length); });
    if (item === 'monitores') frase = frase.replace(/\bmonitor de audio\b/g, function (t) { return '_'.repeat(t.length); });
    return posicao(frase, SETUP_ITENS[item]);
  }

  function categoriasCitadas(c) {
    return Object.keys(SETUP_ITENS).map(function (item) { return { item: item, em: posicaoDaCategoria(c, item) }; })
      .filter(function (x) { return x.item !== 'outros' && x.em >= 0; })
      .sort(function (a, b) { return a.em - b.em; })
      .map(function (x) { return x.item; });
  }

  function atributosCitados(c) {
    var achados = Object.keys(PALAVRAS_ATRIBUTO).filter(function (id) { return tem(c, PALAVRAS_ATRIBUTO[id]); });
    if (tem(c, TEMPO.concat(['desde'])) && !tem(c, ['programa', 'trabalha', 'trabalhou', 'atua', 'experiencia', 'carreira'])) achados.push('tempo');
    return achados;
  }

  function citaPC(c) { return tem(c, ['pc', 'computador', 'desktop']); }

  /* "mac" é sistema e também apelido do aparelho que tem Mac no nome. */
  var MACS = APARELHOS.filter(function (r) { return normalizar(r.nome).indexOf('mac') === 0; });

  /* Notebook, tablet: pelo tipo, pelo nome ou pela marca. "ssd samsung" é marca de disco, não o tablet. */
  function aparelhosCitados(c) {
    var pedeDado = categoriasCitadas(c).length || atributosCitados(c).length;
    var porTipo = APARELHOS.filter(function (r) { return tem(c, SINONIMOS_TIPO[normalizar(r.tipo)] || [normalizar(r.tipo)]); });
    var porNome = APARELHOS.filter(function (r) {
      var nomes = normalizar(r.nome).split(' ').filter(function (p) { return p.length > 2; });
      if (tem(c, nomes)) return true;
      if (contem(c.frase, 'mac') && MACS.indexOf(r) >= 0 && pedeDado && !citaPC(c)) return true;
      return r.detalhes.split(', ').some(function (parte) {
        var marca = normalizar(parte).split(' ')[0];
        var em = c.palavras.findIndex(function (p) { return p.n === marca; });
        if (em < 0 || /\d/.test(marca) || porTipo.length) return false;
        var peca = categoriasCitadas(c)[0];
        if (!peca || normalizar(valorDe(r, peca)).indexOf(marca) >= 0) return true;
        return posicaoDaCategoria(c, peca) > posicao(c.frase, [marca]) || ['do', 'no', 'o'].indexOf((c.palavras[em - 1] || {}).n) >= 0;
      });
    });
    return unicos(porTipo.concat(porNome));
  }

  /* Os registros que a frase identifica melhor, dentro das categorias citadas (ou em todas). */
  function registrosCitados(c, categorias) {
    var alvo = c.frase.replace(/(^| )wd( |$)/, '$1wdc$2');
    var notas = REGISTROS.filter(function (r) {
      return r.item !== 'outros' && (!categorias.length || categorias.indexOf(r.item) >= 0 || (r.dados.periferico && categorias.indexOf('perifericos') >= 0));
    }).map(function (r) {
      var nota = r.chaves.filter(function (k) { return contem(alvo, k); }).length;
      var tamanho = parseFloat(r.dados.tamanho);
      if (tamanho && categorias.length && [String(tamanho), String(Math.round(tamanho))].some(function (t) { return contem(alvo, t); })) nota++;
      if (r.item === 'audio') {
        FAMILIAS.forEach(function (f) { if (tem(c, f[0]) && f[1].test(normalizar(r.nome))) nota++; });
      }
      return { r: r, nota: nota };
    });
    var maior = Math.max.apply(null, notas.map(function (x) { return x.nota; }).concat(0));
    return maior ? notas.filter(function (x) { return x.nota === maior; }).map(function (x) { return x.r; }) : [];
  }

  /* "a memória da placa de vídeo", "a placa-mãe suporta quanta ram": de duas peças, uma é o item e a outra, o atributo. */
  function donoEntrePecas(c, categorias) {
    if (categorias.length !== 2 || tem(c, ['soquete', 'socket'])) return '';
    var fim = function (item) { return posicaoDaCategoria(c, item); };
    var meio = (' ' + c.frase + ' ').slice(fim(categorias[0]) + 1, fim(categorias[1]) + 1);
    if (c.palavras.some(function (p, i) { return i > 0 && (p.bruta === 'e' || p.bruta === 'ou' || p.virgula); })) return '';
    if (/ (da|do|das|dos|na|no) (minha |sua )?$/.test(meio)) return categorias[1];
    if (!/ (tem|suporta|aceita|usa|vem|possui) /.test(meio)) return '';
    return /(^| )(quant|qual|que )/.test(c.frase.slice(0, fim(categorias[0]))) ? categorias[1] : categorias[0];
  }

  /* "o processador do <modelo de outro item>": o item vem do nome. "da <marca>" fica de fora: costuma ser o fabricante da peça. */
  function donoPeloNome(c, categorias) {
    if (!categorias.length || registrosCitados(c, categorias).length) return [];
    var citados = registrosCitados(c, []);
    if (!citados.length) return [];
    var em = c.palavras.findIndex(function (p) { return citados[0].chaves.indexOf(p.n) >= 0; });
    var peca = posicaoDaCategoria(c, categorias[0]);
    var antes = em > 0 ? c.palavras[em - 1].n : '';
    return antes === 'do' || antes === 'no' || posicao(c.frase, [c.palavras[em].n]) < peca ? citados : [];
  }

  /* O que sobra depois de tirar tudo o que a leitura do setup entendeu. */
  function sobraDoSetup(c, aparelhos, temPedido) {
    var nomes = [].concat.apply(['mac'], aparelhos.map(function (r) { return r.chaves.concat(normalizar(r.nome).split(' '), normalizar(r.detalhes).split(' '), normalizar(r.tipo), SINONIMOS_TIPO[normalizar(r.tipo)] || []); }));
    var lidas = [].concat.apply([], Object.keys(SETUP_ITENS).map(function (i) { return SETUP_ITENS[i]; }))
      .concat([].concat.apply([], Object.keys(PALAVRAS_ATRIBUTO).map(function (i) { return PALAVRAS_ATRIBUTO[i]; })));
    var ligas = 'tem ter possui foi ser sobre atualizacao marca modelo dura quanto quanta quantos quantas mesa aparelho dispositivo ha faz desde quando'.split(' ');
    return semVazias(tirar(c.palavras, nomes.concat(lidas, SETUP_GERAL, TEMPO, CONHECER, LIGACAO, PERGUNTA, V.abrir, ligas)))
      .filter(function (p) { return !(temPedido && /\d/.test(p.n)); });
  }

  function pedirSetup(itens, registros, atributos) {
    var parametros = { itens: itens };
    if (registros.length) parametros.aparelhos = unicos(registros.map(function (r) { return r.nome; }));
    if (atributos.length) parametros.atributos = unicos(atributos);
    return chamada('consultar_setup', parametros);
  }

  /* Pede um dado de aparelho que não está nos dados: "o processador do ipad". */
  function pedeDeAparelhoAlheio(c) {
    return !aparelhosCitados(c).length && !citaPC(c) && categoriasCitadas(c).length + atributosCitados(c).length > 0 &&
      (tem(c, OUTROS_APARELHOS) || aparelhoDesconhecido(c));
  }

  /* Pergunta que nomeia um item ou pede um atributo dele. Devolve null quando a lista simples de peças responde. */
  function lerSetup(c) {
    var aparelhos = aparelhosCitados(c);
    var categorias = categoriasCitadas(c);
    var atributos = atributosCitados(c);

    if (aparelhos.length) {
      // só periférico e monitor à parte entram junto; disco, memória e processador citados são do aparelho perguntado
      var especificos = registrosCitados(c, categorias).filter(function (r) {
        return (r.dados.periferico || (r.item === 'monitores' && contem(c.frase, 'monitor'))) && !aparelhos.some(function (a) { return a.chaves.some(function (k) { return r.chaves.indexOf(k) >= 0 && contem(c.frase, k); }); });
      });
      var doItem = especificos.map(function (r) { return r.item; });
      var pedidos = categorias.filter(function (i) { return doItem.indexOf(i) < 0; }).concat(atributos);
      if (pedidos.indexOf('capacidade') >= 0 || /(^| )\d+(gb|tb)( |$)/.test(c.frase)) {
        pedidos = pedidos.filter(function (p) { return p !== 'capacidade'; });
        if (!pedidos.some(function (p) { return p === 'memoria' || p === 'armazenamento'; })) pedidos.push('memoria', 'armazenamento');
      }
      if (especificos.length || sobraDoSetup(c, aparelhos, pedidos.length).length) pedidos.push('outro');
      var chamadas = [pedirSetup(['outros'], aparelhos, pedidos)];
      if (especificos.length) chamadas.push(pedirSetup(unicos(doItem), especificos, []));
      if (citaPC(c)) chamadas.push(pedirSetup(categorias.length ? categorias : ['cpu', 'placa_mae', 'memoria', 'gpu'], [], []));
      return chamadas;
    }

    if (pedeDeAparelhoAlheio(c)) return semInfo('outro');
    if (contem(c.frase, 'memoria de video') || contem(c.frase, 'vram')) return [pedirSetup(['gpu'], [], ['memoria'])];

    var dono = donoEntrePecas(c, categorias);
    if (dono) {
      atributos = atributos.concat(categorias.filter(function (i) { return i !== dono; })).filter(function (a) { return a !== 'capacidade'; });
      categorias = [dono];
    }
    var nomeado = donoPeloNome(c, categorias);
    if (nomeado.length) {
      atributos = atributos.concat(categorias);
      categorias = unicos(nomeado.map(function (r) { return r.item; }));
    }
    if (categorias.length === 1 && categorias[0] === 'gpu' && (atributos.indexOf('capacidade') >= 0 || /(^| )\d+gb( |$)/.test(c.frase))) atributos = ['memoria'];
    if (!categorias.length && atributos.some(function (a) { return ['resolucao', 'taxa', 'painel'].indexOf(a) >= 0; }) && !registrosCitados(c, []).length) categorias = ['monitores'];

    var citados = registrosCitados(c, categorias);
    if (!categorias.length && !citados.length) {
      if (!tem(c, SETUP_GERAL) || !atributos.length) return null;
      if (atributos.indexOf('capacidade') >= 0) return [pedirSetup(['memoria', 'armazenamento'], [], [])];
      if (atributos.indexOf('velocidade') >= 0) return [pedirSetup(['cpu', 'memoria'], [], ['velocidade'])];
      return [pedirSetup(['tudo'], [], atributos)];
    }
    var itens = unicos(categorias.length ? categorias : citados.map(function (r) { return r.item; }));
    var separados = [], simples = [];
    itens.forEach(function (item) {
      var todos = registrosDoItem(item);
      var meus = citados.filter(function (r) { return todos.indexOf(r) >= 0; });
      if (meus.length && meus.length < todos.length) separados.push(pedirSetup([item], meus, atributos)); else simples.push(item);
    });
    // a lista simples já traz a capacidade da memória e dos discos
    var restantes = atributos.filter(function (a) { return a !== 'capacidade' || !simples.every(function (i) { return i === 'memoria' || i === 'armazenamento'; }); });
    if (!separados.length && !restantes.length) return null;
    if (simples.length) separados.push(pedirSetup(simples, [], restantes));
    return separados;
  }

  function registrosDoItem(item) {
    return REGISTROS.filter(function (r) { return r.item === item || (item === 'perifericos' && r.dados.periferico); });
  }

  /* "quanta ram tem o thinkpad dele?": aparelho que os dados não conhecem não recebe a memória do PC. */
  function aparelhoDesconhecido(c) {
    var casou = c.frase.match(/(?:^| )(?:tem o|do|no) ([a-z]{4,}) (?:dele|do marcos)$/) || c.frase.match(/ tem o ([a-z]{4,})$/);
    return !!casou && !VOCABULARIO[casou[1]] && VAZIAS.indexOf(casou[1]) < 0;
  }

  /* "ele tem macbook? quanta ram?" e "o processador e a ram do macbook": o trecho que pede um dado sem dizer de quem
     herda o dono do trecho vizinho. Peça de computador só se herda de aparelho; atributo solto, de qualquer item. */
  function herdarDono(clausulas) {
    function donoDe(c) {
      var aparelho = aparelhosCitados(c)[0] || (contem(c.frase, 'mac') && !citaPC(c) && MACS[0]);
      if (aparelho) return { aparelho: true, nomes: normalizar(aparelho.nome) };
      var categorias = categoriasCitadas(c);
      var citados = registrosCitados(c, categorias);
      if (citados.length) return { nomes: (categorias.length ? SETUP_ITENS[categorias[0]][0] + ' ' : '') + normalizar(citados[0].nome) };
      return categorias.length ? { nomes: SETUP_ITENS[categorias[0]][0] } : null;
    }
    function soPede(c, dono) {
      if (tem(c, SETUP_GERAL) || aparelhosCitados(c).length || empresasCitadas(c).length || tecnologiasCitadas(c).length || tem(c, OUTROS_APARELHOS)) return false;
      var categorias = categoriasCitadas(c);
      if (contem(c.frase, 'monitor') || contem(c.frase, 'monitores') || registrosCitados(c, []).length) return false;
      if (!categorias.length) return atributosCitados(c).length > 0;
      return !!dono.aparelho && categorias.every(function (i) { return PECAS_DO_PC.indexOf(i) >= 0; });
    }
    function somar(c, termos) { return clausula(c.palavras.concat(termos.split(' ').map(function (n) { return { n: n, bruta: n }; }))); }
    function com(c, dono) { return somar(c, 'do ' + dono.nomes); }
    var dono = null, pedido = [];
    return clausulas.map(function (c, i) {
      // "a cor do teclado e do mouse": o segundo item herda o atributo
      var meus = atributosCitados(c).filter(function (a) { return PALAVRAS_ATRIBUTO[a].length; });
      if (pedido.length && !meus.length && c.palavras.length <= 5 && donoDe(c) && /^(e |de |do |da |no |na |o |a )/.test(c.frase) && !tem(c, ['tem', 'e o que'])) {
        return somar(c, pedido.map(function (a) { return PALAVRAS_ATRIBUTO[a][0]; }).join(' '));
      }
      pedido = donoDe(c) ? meus : [];
      if (dono && soPede(c, dono)) return com(c, dono);
      var proximo = clausulas[i + 1] && donoDe(clausulas[i + 1]);
      if (proximo && !tem(c, ['ele', 'dele', 'marcos']) && soPede(c, proximo)) return com(c, proximo);
      dono = donoDe(c) || dono;
      return c;
    });
  }

  function tecnologiasCitadas(c) {
    var frase = ' ' + c.frase + ' ';
    var achadas = [];
    TECNOLOGIAS.forEach(function (t) {
      var em = frase.indexOf(' ' + t + ' ');
      if (em < 0) return;
      achadas.push({ termo: ABREVIACOES[t] || t, em: em });
      frase = frase.replace(' ' + t + ' ', ' ' + '_'.repeat(t.length) + ' ');
    });
    return unicos(achadas.sort(function (a, b) { return a.em - b.em; }).map(function (a) { return a.termo; }));
  }

  function verificar(termos) { return termos.map(function (t) { return chamada('verificar_habilidade', { termo: t }); }); }

  /* O que vem depois de "sabe", "trabalha com"...: o termo perguntado, sem as palavras de ligação. */
  var FIM_DO_TERMO = 'tambem hoje ainda bem direito certo atualmente profissionalmente ou e mas porque quando agora antes desde ha faz usando como fazendo programando mexendo'.split(' ');
  function termosDepois(c, padrao) {
    var casou = (c.frase + ' ').match(padrao);
    if (!casou) return [];
    var antes = c.frase.slice(0, casou.index + casou[0].length).trim();
    var inicio = antes ? antes.split(' ').length : 0;
    var lista = c.palavras.slice(inicio);
    return partirEm(lista, ['e', 'ou']).map(limparTermo).filter(Boolean).slice(0, LIMITE_CHAMADAS);
  }

  function partirEm(lista, conectivos) {
    var partes = [[]];
    lista.forEach(function (p) {
      if (p.virgula && partes[partes.length - 1].length) partes.push([]);
      if (conectivos.indexOf(p.bruta) >= 0) partes.push([]); else partes[partes.length - 1].push(p);
    });
    return partes;
  }

  function limparTermo(lista) {
    lista = lista.slice();
    while (lista.length && VAZIAS.indexOf(lista[0].n) >= 0) lista.shift();
    var fim = lista.findIndex(function (p) { return FIM_DO_TERMO.indexOf(p.n) >= 0; });
    if (fim >= 0) lista = lista.slice(0, fim);
    while (lista.length && VAZIAS.indexOf(lista[lista.length - 1].n) >= 0) lista.pop();
    if (!lista.length || lista.length > 5) return '';
    if (lista.some(function (p) { return PERGUNTA.indexOf(p.n) >= 0 || 'outro outros outra outras lugar lugares empresa empresas isso nada tudo tecnologia tecnologias fim casa area programar codar'.split(' ').indexOf(p.n) >= 0; })) return '';
    return lista.map(function (p) { return p.bruta; }).join(' ').slice(0, 40);
  }

  function empresasCitadas(c) {
    var compacta = c.frase.replace(/ /g, '');
    return EMPRESAS.filter(function (e) {
      return e.chaves.some(function (chave) { return contem(c.frase, chave); }) || (e.compacto.length > 4 && compacta.indexOf(e.compacto) >= 0);
    });
  }

  /* ---------- "antes de <empresa>", "depois de <empresa>", "emprego anterior", "primeiro emprego" ---------- */

  function chamadaDeOrdem(ordem, empresa) {
    var parametros = { topico: 'experiencia', ordem: ordem };
    if (empresa) parametros.empresa = empresa;
    return chamada('consultar_curriculo', parametros);
  }

  /* Nome que volta a achar exatamente as mesmas empresas: o curto, ou o trecho que elas dividem. */
  function nomeDasEmpresas(empresas) {
    if (empresas.length === 1) return nomeCurto(empresas[0].exp);
    return empresas[0].chaves.find(function (chave) { return empresas.every(function (e) { return e.chaves.indexOf(chave) >= 0; }); }) || nomeCurto(empresas[0].exp);
  }

  /* Empresa logo depois de "antes": só palavra de ligação pode ficar no meio. "antes da <desconhecida> ele foi da
     <conhecida>" não pode tomar a conhecida por referência. */
  var ATE_A_EMPRESA = 'de da do das dos a o as os ao aos na no pra pro para pela pelo em que ir entrar trabalhar comecar chegar ser contratado contratada ele marcos empresa emprego trabalho sair passar passagem estar atuar'.split(' ');
  function empresaDaReferencia(lista) {
    var inicio = lista.findIndex(function (p) { return ATE_A_EMPRESA.indexOf(p.n) < 0; });
    if (inicio < 0) return [];
    for (var n = 1; n <= 4 && inicio + n <= lista.length; n++) {
      var achadas = empresasCitadas(clausula(lista.slice(inicio, inicio + n)));
      if (achadas.length) return achadas;
    }
    return [];
  }

  var DO_ATUAL = 'atual atualmente hoje agora esse essa este esta desse dessa deste desta disso dela'.split(' ');
  var SO_LIGA = DO_ATUAL.concat(EMPREGO, 'emprego vaga onde qual quais quem foi era ir entrar sair comecar chegar estava ficou ser estar'.split(' '));
  function ehMarca(p) { return MARCA_ANTES.indexOf(p.n) >= 0 || MARCA_DEPOIS.indexOf(p.n) >= 0; }
  /* "me responde o seguinte: ... antes da <empresa>": "seguinte" só vale quando não há outra marca. */
  function marcaDeOrdem(c) {
    var em = c.palavras.findIndex(function (p) { return ehMarca(p) && p.n !== 'seguinte'; });
    return em >= 0 ? em : c.palavras.findIndex(ehMarca);
  }

  /* Não dá para saber a referência: duas marcas no mesmo trecho ("antes ou depois da <empresa>") ou duas empresas
     para uma marca ("antes da <empresa> e da <outra>"). A resposta é a ordem inteira, com as datas. */
  function referenciaDuvidosa(c) {
    var empresas = empresasCitadas(c);
    var em = marcaDeOrdem(c);
    if (em < 0 || !(empresas.length || tem(c, EMPREGO))) return false;
    var partes = partirEm(c.palavras, ['e']);
    if (partes.some(function (l) { return l.filter(function (p) { return ehMarca(p) && p.n !== 'seguinte'; }).length > 1; })) return true;
    if (empresas.length < 2) return false;
    var pedacos = partirEm(c.palavras, ['e', 'ou']);
    return pedacos.some(function (lista, i) {
      if (!i || lista.some(ehMarca) || !pedacos[i - 1].some(ehMarca) || !empresasCitadas(clausula(pedacos[i - 1])).length) return false;
      return soNomeDeEmpresa(lista);
    });
  }
  function soNomeDeEmpresa(lista) {
    if (lista.length && ['na', 'no'].indexOf(lista[0].n) >= 0) return false;   // "antes da <empresa> e na <outra>" são duas perguntas
    var citadas = empresasCitadas(clausula(lista));
    var inicio = lista.findIndex(function (p) { return ['de', 'da', 'do', 'a', 'o'].indexOf(p.n) < 0; });
    if (citadas.length !== 1 || inicio < 0) return false;
    return empresasCitadas(clausula(lista.slice(inicio, inicio + 1))).length + empresasCitadas(clausula(lista.slice(inicio, inicio + 2))).length > 0;
  }
  function semReferencia(lista) { return !semVazias(lista).some(function (p) { return SO_LIGA.indexOf(p.n) < 0; }); }

  /* Devolve chamadas, ou null quando a frase não pergunta por ordem. Quem calcula a ordem, pelas datas, é o executar. */
  function lerOrdem(c, empresas, tecnologias) {
    if (referenciaDuvidosa(c)) return [chamadaDeOrdem('completa')];
    var afirmada = lerPremissaDePonta(c, empresas, tecnologias);
    if (afirmada) return afirmada;
    var entre = ehIntervalo(c, empresas);
    if (entre) return [chamadaDeOrdem('anterior', nomeCurto(entre))];
    var em = marcaDeOrdem(c);
    var resposta = em >= 0 ? lerReferencia(c, em, empresas, tecnologias) : null;
    if (resposta || empresas.length || tecnologias.length) return resposta;
    var ofertas = '(emprego|trabalho|empresa|cargo|experiencia|estagio)';
    function casa(padrao) { return new RegExp('(^| )' + padrao + '( |$)').test(c.frase); }
    if (casa('penultim[oa] ' + ofertas)) return [chamadaDeOrdem('anterior')];
    if (casa('primeir[oa] ' + ofertas) || casa(ofertas + ' (profissional |dele )?mais antig[oa]')) return [chamadaDeOrdem('primeira')];
    if (casa('ultim[oa] ' + ofertas) || casa(ofertas + ' (profissional |dele )?mais recente')) return [chamadaDeOrdem('mais_recente')];
    return null;
  }

  /* "entre a <empresa> e a <outra>": o que vem antes da mais recente das duas. */
  function ehIntervalo(c, empresas) {
    if (!contem(c.frase, 'entre') || empresas.length < 2 || tem(c, ['diferenca', 'comparacao', 'compara', 'compare', 'relacao', 'semelhanca', 'melhor'])) return null;
    var ordenadas = cronologia();
    return ordenadas && ordenadas.filter(function (exp) { return empresas.some(function (e) { return e.exp === exp; }); }).pop();
  }

  /* Afirmação curta sobre a ordem: tirados os nomes, a marca e as palavras de ligação, não sobra nada. A lista é do que
     pode; "ele não ...", "antes de sair de ..." e pergunta aberta ficam de fora, porque nelas o "Não" poderia errar. */
  var AFIRMA = 'emprego empregos trabalho empresa experiencia trabalhou trabalhava trabalha foi era e estava esta esteve passou veio entrou atuou atuava estagiou primeiro primeira ultimo ultima atual dele direto logo mais recente antigo antiga'.split(' ');
  function afirmaOrdem(c, empresas) {
    if (perguntaAberta(c) || tem(c, NEGACAO.concat(['sair', 'saiu', 'deixar', 'deixou']))) return false;
    var nomes = [].concat.apply([], empresas.map(function (e) { return e.chaves.join(' ').split(' ').concat(e.compacto); }));
    var resto = tirar(c.palavras, nomes.concat(AFIRMA, ATE_A_EMPRESA, LIGACAO, CONVERSA, MARCA_ANTES, MARCA_DEPOIS));
    return !resto.some(function (p) { return !empresas.some(function (e) { return e.compacto.indexOf(p.n) >= 0; }); });
  }

  /* "o primeiro emprego foi na <empresa>, certo?", "a <empresa> é o emprego atual?" */
  function lerPremissaDePonta(c, empresas, tecnologias) {
    if (empresas.length !== 1 || tecnologias.length || marcaDeOrdem(c) >= 0 || !afirmaOrdem(c, empresas)) return null;
    if (!c.palavras.some(function (p) { return ['foi', 'era', 'é'].indexOf(p.bruta) >= 0 || (p.bruta === 'e' && !p.virgula); })) return null;
    var nome = '(emprego|trabalho|empresa|experiencia)';
    var ponta = new RegExp('(^| )primeir[oa] ' + nome + '( |$)|' + nome + ' mais antig[oa]').test(c.frase) ? 'primeira'
      : new RegExp('(^| )(ultim[oa]|atual) ' + nome + '( |$)|' + nome + ' (atual|mais recente)( |$)').test(c.frase) ? 'mais_recente' : '';
    return ponta ? [comPremissa(chamadaDeOrdem(ponta), empresas[0])] : null;
  }
  function comPremissa(ch, empresa) { ch.parametros.premissa = nomeCurto(empresa.exp); return ch; }

  function lerReferencia(c, em, empresas, tecnologias) {
    var marca = c.palavras[em].n;
    var ordem = MARCA_ANTES.indexOf(marca) >= 0 ? 'anterior' : 'posterior';
    var adjetivo = /^(anterior|posterior|seguinte)/.test(marca) && !/mente$/.test(marca);
    var depois = c.palavras.slice(em + 1);
    var ligada = depois.length && (adjetivo ? /^(a|ao|aos|as)$/ : /^(d[aeo]s?|a|o|que|dess[ae]|dest[ae]|disso|dela)$/).test(depois[0].n);
    var falaDeEmprego = tem(c, EMPREGO) || (!empresas.length && semVazias(c.palavras).length === 1);   // "e antes?"

    var referencia = ligada ? empresaDaReferencia(depois) : [];
    if (referencia.length) {
      var nome = nomeDasEmpresas(referencia);
      if (tem(c, ['formou', 'formado', 'formacao', 'faculdade', 'graduacao', 'estudou', 'estudava', 'curso'])) {
        return [curriculo('formacao'), chamada('consultar_curriculo', { topico: 'experiencia', empresa: nome })];   // as datas dos dois respondem
      }
      // "trabalhou na <desconhecida> antes da <conhecida>": a desconhecida também é respondida
      var resto = clausula(em > 0 ? c.palavras.slice(0, em) : depois);
      var lugar = termosDepois(resto, /(^| )(trabalhou|trabalhava|fez|fazia|atuou|atuava|estagiou|passou|entrou|saiu|foi|era) (.* )?(na|no|pela|pelo) /)[0] || termosDepois(resto, /(^| )(foi|era|saiu) (da|do) /)[0] || '';
      if (lugar && (/\d/.test(lugar) || empresasCitadas({ frase: normalizar(lugar) }).length || NAO_E_LUGAR.indexOf(normalizar(lugar).split(' ')[0]) >= 0)) lugar = '';
      // "trabalhou na <empresa> antes da <outra>, certo?": a fala confere a afirmação pelas datas
      var pedida = chamadaDeOrdem(ordem, nome);
      var outras = empresas.filter(function (e) { return referencia.indexOf(e) < 0; });
      if (outras.length === 1 && referencia.length === 1 && !lugar && !tecnologias.length && afirmaOrdem(c, empresas)) comPremissa(pedida, outras[0]);
      var soLugar = lugar ? [chamada('consultar_curriculo', { topico: 'experiencia', empresa: lugar })] : [];
      return soLugar.concat(pedida, verificar(tecnologias.filter(function (tec) { return !contem(normalizar(lugar), tec); })));
    }

    // "depois do primeiro emprego"
    var mais = cronologia();
    if (mais && ligada && !empresas.length && !tecnologias.length && /^(de|do|da|a|ao) (seu |sua )?primeir[oa]( |$)/.test(fraseDe(depois))) return [chamadaDeOrdem(ordem, nomeCurto(mais[0]))];

    if (depois.some(function (p) { return /^(19|20)\d\d$/.test(p.n); })) {   // "antes de 2020": quem responde são os períodos
      return falaDeEmprego && !empresas.length && !tecnologias.length ? [curriculo('experiencia')] : null;
    }
    if (tecnologias.length || !falaDeEmprego) return null;
    var doAtual = semReferencia(depois) || (ligada && depois.slice(0, 4).some(function (p) { return DO_ATUAL.indexOf(p.n) >= 0; }));
    if (adjetivo) {
      return /s$/.test(marca) || !doAtual || !new RegExp('(emprego|trabalho|empresa|cargo|experiencia) (dele )?' + marca + '( |$)').test(c.frase) ? null : [chamadaDeOrdem(ordem)];
    }
    if (doAtual) return (empresas.length && !ligada) || contem(c.frase, 'ja trabalhou') || (!ligada && lugarDeTrabalho(c)) ? null : [chamadaDeOrdem(ordem)];
    if (!ligada || /^(de|do) (tudo|mais|nada)( |$)/.test(fraseDe(depois))) return null;
    // referência que os dados não conhecem: "antes da <desconhecida>"
    return empresas.map(function (e) { return chamada('consultar_curriculo', { topico: 'experiencia', empresa: nomeCurto(e.exp) }); }).concat(semInfo('outro'));
  }

  /* "o que ele fez na <empresa>? e antes?": a segunda pergunta parte da empresa da primeira. */
  function herdarEmpresa(clausulas) {
    var ultima = null;
    return clausulas.map(function (c, i) {
      var citadas = empresasCitadas(c);
      var em = marcaDeOrdem(c);
      if (citadas.length === 1) ultima = citadas[0];
      else if (cronologia() && /(^| )primeir[oa] (emprego|trabalho|empresa|experiencia)( |$)/.test(c.frase)) ultima = { exp: cronologia()[0] };
      // "antes e depois da <empresa>": a referência vem na marca seguinte
      var proxima = clausulas[i + 1];
      var daProxima = proxima && marcaDeOrdem(proxima) >= 0 ? empresasCitadas(proxima) : [];
      var soMarca = em >= 0 && semVazias(c.palavras).length === 1;
      if (!citadas.length && em >= 0 && daProxima.length === 1 && (soMarca || !ultima)) ultima = daProxima[0];
      if (!ultima || citadas.length || em < 0 || !/^(antes|depois)$/.test(c.palavras[em].n)) return c;
      var depois = c.palavras.slice(em + 1);
      if (!semReferencia(depois) || tem(c, ['atual', 'hoje', 'agora', 'ja trabalhou'])) return c;
      var nome = ('da ' + normalizar(nomeCurto(ultima.exp))).split(' ').map(function (n) { return { n: n, bruta: n }; });
      return clausula(c.palavras.slice(0, em + 1).concat(nome, depois));
    });
  }

  /* "qual o primeiro emprego e o último?", "o emprego atual e o anterior": a parte sem o nome pega o da vizinha. */
  function herdarEmprego(partes) {
    if (!partes.some(function (c) { return tem(c, ['emprego', 'trabalho', 'empresa', 'cargo', 'experiencia']); })) return partes;
    return partes.map(function (c) {
      var nucleo = semVazias(c.palavras);
      if (nucleo.length !== 1) return c;
      var palavra = nucleo[0], emprego = { n: 'emprego', bruta: 'emprego' };
      if (/^(primeir|ultim|penultim)[oa]$/.test(palavra.n)) return clausula([palavra, emprego]);
      return /^(anterior|posterior|seguinte|atual)$/.test(palavra.n) ? clausula([emprego, palavra]) : c;
    });
  }

  /* Pergunta. Devolve chamadas ou null quando nada casou. */
  function lerPergunta(c) {
    var tecnologias = tecnologiasCitadas(c);

    if (tem(c, ['por que', 'porque', 'motivo', 'motivos']) && tem(c, ['contratar', 'contrato', 'contrataria'])) return [curriculo('resumo')];
    var assunto = assuntoSemDados(c);
    if (assunto) return semInfo(assunto);
    if (tem(c, ['loja', 'lojas']) && tem(c, APLICACOES.concat(['publicou', 'publicado', 'publica']))) return verificar(['app store']);
    if (tem(c, MANOBRA)) return [chamada('sobre_assistente')];
    if (tem(c, FORA) && !tem(c, ['ele', 'dele', 'marcos'])) return [chamada('nao_entendi')];

    var daAplicacao = DADOS.aplicacoes.some(function (item) { return tem(c, APELIDOS[idAplicacao(item)]); });
    if (daAplicacao && contem(c.frase, 'como funciona')) return semInfo('outro').concat(chamada('listar_aplicacoes'));
    if (tem(c, AJUDA)) return [chamada('ajuda')];
    if (tem(c, ASSISTENTE) && !(tecnologias.length && /voce e (bom|boa|fera)/.test(c.frase))) return [chamada('sobre_assistente')];

    var empresas = empresasCitadas(c);
    var ordem = lerOrdem(c, empresas, tecnologias);
    if (ordem) return ordem;
    if (empresas.length) {
      // "trabalha na <anterior> hoje?": o emprego atual vem primeiro
      var antiga = tem(c, ['hoje', 'atualmente', 'agora', 'ainda']) && tem(c, ['trabalha', 'trabalhando', 'esta']) && empresas.length === 1 && !tecnologias.length && !ehAtual(empresas[0].exp);
      var iguais = unicos(empresas.map(function (e) {
        var comum = e.chaves.find(function (chave) { return contem(c.frase, chave); });
        return contem(c.frase, normalizar(nomeCurto(e.exp))) || empresas.length === 1 || !comum ? nomeCurto(e.exp) : comum;
      }));
      return (antiga ? [curriculo('emprego_atual')] : []).concat(iguais.map(function (nome) { return chamada('consultar_curriculo', { topico: 'experiencia', empresa: nome }); }), verificar(tecnologias));
    }

    // "trabalhou na área da saúde?": os trechos do currículo que citam o assunto, quando há algum
    var area = termosDepois(c, /(^| )(trabalha|trabalhou|trabalhava|atua|atuou|experiencia) (.* )?area (de|da|do) /).filter(function (termo) { return trechosCom(normalizar(termo)).length; });
    if (area.length && !tecnologias.length) return verificar(area);

    var lugar = lugarDeTrabalho(c);
    if (lugar) {
      var outras = tecnologias.filter(function (tec) { return !contem(normalizar(lugar), tec); });
      return [chamada('consultar_curriculo', { topico: 'experiencia', empresa: lugar })].concat(verificar(outras));
    }

    // item do setup nomeado ou atributo pedido; com tecnologia na frase ("php no macbook"), só se pedir um dado do aparelho
    var outrasTecs = tecnologias.filter(function (tec) { return !(tec === 'macos' && contem(c.frase, 'mac')); });
    if (!outrasTecs.length || (categoriasCitadas(c).length + atributosCitados(c).length && !tem(c, SISTEMAS))) {
      var doSetup = lerSetup(c);
      if (doSetup) return doSetup;
    }

    var linguas = OUTRAS_LINGUAS.filter(function (l) { return contem(c.frase, l); });
    if (linguas.length) return verificar(linguas).concat(curriculo('idiomas'));
    if (tem(c, IDIOMAS)) return [curriculo('idiomas')];

    if (tem(c, TEMPO) && tem(c, TRABALHO)) {
      if (tecnologias.length) return semInfo('outro');       // tempo por tecnologia não está nos dados
      return [curriculo(tem(c, ['cada', 'empresa', 'empresas', 'ficou']) ? 'experiencia' : 'resumo')];
    }

    if (tem(c, NOMES_PROJETOS)) return [curriculo('projetos')];
    if (daAplicacao) {
      var pedida = DADOS.aplicacoes.find(function (item) { return tem(c, APELIDOS[idAplicacao(item)]); });
      return [chamada('listar_aplicacoes', { aplicacao: idAplicacao(pedida) })];
    }
    if (tem(c, ['celular'])) return verificar(['mobile']);
    if (tem(c, REPOS)) return [chamada('listar_repositorios')];

    var ausentes = ESTUDOS_AUSENTES.filter(function (e) { return contem(c.frase, e); });
    if (ausentes.length) return verificar(ausentes.slice(0, 1).concat(contem(c.frase, 'em') ? tecnologias.slice(0, 1) : [])).concat(curriculo('formacao'));

    var ondeTrabalhou = termosDepois(c, /(^| )(trabalha|trabalhou|trabalhava|fez|fazia|atuou|atua|estagiou|passou|entrou|saiu) (.* )?(na|no|pela|pelo|pra|pro) /);
    if (ondeTrabalhou.length && !tecnologias.length) return [chamada('consultar_curriculo', { topico: 'experiencia', empresa: ondeTrabalhou[0] })];

    if (tecnologias.length) {
      return verificar(comDesconhecidas(c, tecnologias)).slice(0, LIMITE_CHAMADAS).concat(pecasDoSistema(c, tecnologias));
    }
    if (tem(c, ['agora', 'hoje', 'atual', 'no momento']) && tem(c, ['empresa', 'emprego', 'trabalho', 'cargo'])) return [curriculo('emprego_atual')];
    if (tem(c, APLICACOES)) return [chamada('listar_aplicacoes')];

    var projetoDoEditor = tem(c, ['tema', 'extensao', 'extensoes', 'projeto', 'projetos']);
    if (tem(c, ['tema', 'temas'])) return tem(c, ['vscode', 'fez', 'criou', 'projeto', 'extensao']) ? [curriculo('projetos')] : semInfo('outro');
    if (tem(c, COMO_TRABALHA) && !projetoDoEditor) return [curriculo('como_trabalha')];

    var pecas = itensDoSetup(c);
    if (pecas.length) return [chamada('consultar_setup', { itens: pecas })];
    if (tem(c, SETUP_GERAL)) return [chamada('consultar_setup', { itens: ['tudo'] })];

    var trabalhoCom = termosDepois(c, /(^| )(experiencia|vivencia|conhecimento|conhecimentos|familiaridade|trabalha|trabalhou|programa|mexe|mexeu|nivel|atua|atuou) (\S+ )?(com|em) /);
    if (trabalhoCom.some(function (termo) { return /^\d+$/.test(termo); })) return [curriculo('experiencia')];   // "em 2018": as datas respondem
    if (trabalhoCom.length && !tem(c, ASSUNTO_AMPLO)) return verificar(trabalhoCom);

    if (tem(c, ASSUNTO_AMPLO)) return [curriculo('habilidades')];
    if (tem(c, INSTITUICOES)) return [curriculo('formacao')];
    // "qual o site do cartório?": endereço de site alheio não está nos dados
    var site = c.frase.match(/^(?:qual|cade|me passa|me manda)(?: .*)? site (?:do|da) (\S+)/);
    if (site && QUEM.indexOf(site[1]) < 0) return semInfo('outro');
    var topico = TOPICOS.find(function (t) { return tem(c, t[1]); });
    if (topico && topico[0] === 'empregos_anteriores' && contem(c.frase, 'empresas') && contem(c.frase, 'ja trabalhou')) return [curriculo('experiencia')];
    if (topico) return [curriculo(topico[0])];

    if (contem(c.frase, 'quem') && (tem(c, QUEM) || c.palavras.length <= 2)) return [curriculo('quem')];
    if (/^(o )?marcos( paulo)?$/.test(c.frase)) return [curriculo('quem')];

    if (tem(c, APELIDOS.curriculo)) return tem(c, ['que', 'qual', 'quais']) ? [curriculo('resumo')] : [chamada('mostrar_curriculo')];
    if (tem(c, APELIDOS.fotos)) return [chamada('ajuda')];

    var sabe = termosDepois(c, /(^| )(sabe|manja|conhece|domina|entende|usa|usou|utiliza|programa|bom|boa|fera|craque) ((muito|bem|algo|alguma coisa) )?((de|do|da|com|em|o|a|sobre|usar|programar em|mexer com|mexer em) )?/);
    if (sabe.length && !tem(c, ASSUNTO_AMPLO)) return verificar(sabe);
    if (tem(c, ['programar', 'codar'])) return [curriculo('quem')];
    // "o que é o <sigla>?": só quando a sigla aparece no currículo
    var oQueE = termosDepois(c, /(^| )que (e|sao|significa) /).filter(function (termo) { return trechosCom(normalizar(termo)).length; });
    if (oQueE.length) return verificar(oQueE);
    return null;
  }

  /* "trabalha na X", com X fora do currículo: é pergunta de empresa, mesmo que X seja nome de tecnologia. */
  var NAO_E_LUGAR = grupo('frontend|backend|front|back|fullstack|mobile|devops|linux|windows|macos|mac|ubuntu|android|ios|vscode|claude|pc|computador|notebook|macbook|setup|tablet|laptop|dia|momento|trabalho|projeto|projetos|rio|brasil|cidade|equipe|time|producao|servidor|celular|site|web|editor|ide');
  function lugarDeTrabalho(c) {
    var achados = termosDepois(c, /(^| )(trabalha|trabalhou|trabalhava|trabalhando|atua|atuou|estagiou) ((.* )?(na|no|pela|pelo)|pra|pro|para) /);
    var nome = achados[0] || '';
    return nome && NAO_E_LUGAR.indexOf(normalizar(nome).split(' ')[0]) < 0 ? nome : '';
  }

  /* "php e haskell": item da lista que o vocabulário não conhece também é respondido, em vez de sumir. */
  var FIM_DE_LISTA = 'tal coisas coisa afins cia etc resto demais verdade confirma beleza amigo mano'.split(' ');
  function comDesconhecidas(c, tecnologias) {
    var novas = termosDepois(c, /(^| )(sabe|manja|conhece|entende|usa|usou|utiliza|programa|mexe|trabalha|trabalhou) ((de|do|da|com|em|o|a|usar|programar em|mexer com|mexer em) )?/)
      .filter(function (termo) {
        var partes = normalizar(termo).split(' ');
        return partes.length <= 2 && partes.every(function (p) {
          return !VOCABULARIO[p] && !/\d/.test(p) && FIM_DE_LISTA.indexOf(p) < 0 && VAZIAS.indexOf(p) < 0;
        }) && !/(ou|eu|iu)$/.test(partes[0]) && !depoisDeSer(partes[0]);   // "e inventou", "e é o criador" não são item de lista
      });
    if (!novas.length) return tecnologias;
    function depoisDeSer(palavra) {
      var em = c.palavras.findIndex(function (p) { return p.n === palavra; });
      return c.palavras.slice(Math.max(0, em - 2), em).some(function (p) { return p.bruta === 'é'; });
    }
    function onde(termo) {
      var abreviada = Object.keys(ABREVIACOES).find(function (a) { return ABREVIACOES[a] === termo && contem(c.frase, a); });
      return posicao(c.frase, [normalizar(termo), abreviada || normalizar(termo)]);
    }
    return unicos(tecnologias.concat(novas)).sort(function (a, b) { return onde(a) - onde(b); });
  }

  /* Pergunta sobre o sistema do PC: o que os dados têm são as peças e os outros aparelhos. */
  var SISTEMAS = ['macos', 'linux', 'windows', 'ubuntu'];
  var USO_DE_SISTEMA = SETUP_GERAL.concat(['usa', 'usou', 'utiliza', 'roda', 'rodando', 'tem', 'sistema', 'notebook']);
  function pecasDoSistema(c, tecnologias) {
    var aparelhos = aparelhosCitados(c);
    if (aparelhos.length && tecnologias.some(function (tec) { return SISTEMAS.concat(['android', 'ios']).indexOf(tec) >= 0; })) {
      return [pedirSetup(['outros'], aparelhos, ['sistema'])];
    }
    if (!tecnologias.some(function (tec) { return SISTEMAS.indexOf(tec) >= 0; })) return [];
    if (tem(c, SETUP_GERAL)) return [chamada('consultar_setup', { itens: ['cpu', 'placa_mae', 'outros'] })];
    return tecnologias.indexOf('macos') >= 0 && tem(c, USO_DE_SISTEMA) ? [pedirSetup(['outros'], MACS, [])] : [];
  }

  /* ===================== Ressalva: a frase pergunta mais do que "ele conhece X?" ===================== */

  /* O chat só confirma quando, tirados a tecnologia, a empresa, o verbo de conhecer e as palavras de ligação, não
     sobra NADA na frase. Qualquer sobra ("criador", "há 10 anos", "aula") é algo que os dados não respondem: a chamada
     leva "ressalva" e a fala sai neutra. A lista é do que pode, não do que não pode: palavra nova cai no lado seguro. */
  var CONHECER = grupo('sabe|conhece|conhecer|manja|usa|utiliza|entende|mexe|programa|desenvolve|trabalha|trabalhou|usou|utilizou|mexeu|programou|desenvolveu|usar|utilizar|mexer|programar|trabalhar')
    .concat(['tem experiencia', 'tem conhecimento', 'tem conhecimentos', 'tem vivencia', 'tem familiaridade', 'tem nocao', 'tem nocoes', 'possui experiencia', 'possui conhecimento']);
  var LIGACAO = ['diz que', 'diga que', 'fala que', 'confirma que', 'confirme que', 'sera que', 'e verdade que', 'acho que']
    .concat('ele marcos paulo voce cara esse rapaz o a os as de do da dos das com em e ou tambem ja se me diz diga confirma confirme ne certo correto hein algo mesmo msm beleza blz viu'.split(' '));
  var EM_LUGAR = 'na no nas nos pela pelo la quando estava usava trabalhava mexia programava'.split(' ');
  var NEGACAO = 'nao nunca jamais nem'.split(' ');
  var MARCA_TEMPO = 'ha faz fazem desde anos ano meses mes decada decadas tempo mais menos quase uns umas tem que quando quanto quantos'.split(' ');
  var MARCA_NIVEL = 'bom boa bem muito muita mestre expert especialista avancado avancada senior pleno junior domina dominar fera craque ninja profissional basico iniciante intermediario excelente otimo profundo nivel tem um uma quanto pouco qual'.split(' ');

  var ONDE = ['onde', 'empresa', 'empresas', 'emprego', 'empregos', 'lugar', 'lugares', 'experiencia', 'experiencias'];

  function semE(lista) { return lista.filter(function (p) { return p.bruta !== 'é'; }); }

  /* Devolve '' quando a frase é só "ele conhece X?" (e X na empresa citada); senão, o tipo de ressalva. */
  function ressalvaDe(lista, empresas, termos) {
    var temVerbo = tem(clausula(lista), CONHECER);
    var resto = tirar(tirar(lista, ['diga que', 'e verdade que']), TECNOLOGIAS.concat(termos));
    if (empresas.length) {
      var doNome = [].concat.apply([], empresas.map(function (e) { return e.chaves.join(' ').split(' '); }));
      resto = resto.filter(function (p) {
        return doNome.indexOf(p.n) < 0 && !empresas.some(function (e) { return p.n.length > 1 && e.compacto.indexOf(p.n) >= 0; });
      });
      resto = tirar(resto, EM_LUGAR);
    }
    resto = tirar(resto, CONHECER);
    var foraE = resto.some(function (p) { return p.bruta === 'é'; });
    resto = tirar(resto, LIGACAO);
    if (!resto.length && !foraE) return temVerbo ? '' : 'neutra';
    var sobra = semE(resto);
    if (sobra.length && !tirar(sobra, NEGACAO).length) return foraE ? 'outro' : 'neutra';
    sobra = tirar(sobra, NEGACAO);
    if (tem(clausula(sobra), ONDE) && !tirar(sobra, ONDE.concat(['que', 'qual', 'quais', 'foi', 'foram', 'na', 'no', 'nas', 'nos'])).length) return 'onde';
    var semTempo = tirar(sobra, MARCA_TEMPO).filter(function (p) { return !/^\d+$/.test(p.n); });
    if (sobra.length && !semTempo.length && sobra.some(function (p) { return /^(19|20)\d\d$/.test(p.n); })) return 'tempo';
    if (sobra.length && !semTempo.length && tem(clausula(sobra), ['tempo', 'ano', 'anos', 'desde', 'mes', 'meses', 'ha', 'faz'])) return 'tempo';
    if (sobra.length && !tirar(sobra, MARCA_NIVEL).some(function (p) { return !/^\d+$/.test(p.n); })) return 'nivel';
    return 'outro';
  }

  /* Trecho novo começa com sujeito ou verbo próprio ("... e é o criador do vue"); o resto continua o anterior. */
  function trechosDaFrase(c) {
    var trechos = [];
    partirEm(c.palavras, ['e', 'ou']).filter(function (l) { return l.length; }).forEach(function (lista) {
      var novo = lista[0].bruta === 'é' || ['ele', 'voce'].indexOf(lista[0].n) >= 0 || CONHECER.indexOf(lista[0].n) >= 0;
      if (trechos.length && !novo) trechos[trechos.length - 1] = trechos[trechos.length - 1].concat(lista);
      else trechos.push(lista);
    });
    return trechos;
  }

  function podeConfirmar(termo) {
    return HABILIDADES.some(function (h) { return h.apelidos.indexOf(termo) >= 0; }) ||
      CV.experiencia.some(function (e) { return e.stacks.some(function (s) { return normalizar(nomeDaStack(s)) === termo; }); });
  }

  function marcarRessalvas(chamadas, c) {
    if (!Array.isArray(chamadas)) return chamadas;
    var empresas = empresasCitadas(c);
    var termos = chamadas.map(function (ch) { return normalizar(ch.parametros.termo || ''); }).filter(Boolean);
    var noutraParte = chamadas.some(function (ch) { return ch.ferramenta === 'consultar_curriculo' && !ch.parametros.empresa; });
    chamadas.forEach(function (ch) {
      if (ch.ferramenta !== 'verificar_habilidade' || !(empresas.length || podeConfirmar(ch.parametros.termo))) return;
      var trecho = trechosDaFrase(c).find(function (l) { return tecnologiasCitadas(clausula(l)).indexOf(ch.parametros.termo) >= 0; }) || c.palavras;
      var ressalva = ressalvaDe(trecho, empresas, termos);
      if (noutraParte && !empresas.length) {   // "sabe php e mora no rio": a outra metade tem resposta própria
        var parte = partirEm(c.palavras, ['e']).find(function (l) { return tecnologiasCitadas(clausula(l)).indexOf(ch.parametros.termo) >= 0; });
        if (parte) ressalva = ressalvaDe(parte, [], termos) || 'neutra';
      }
      if (SISTEMAS.indexOf(ch.parametros.termo) >= 0 && tem(clausula(trecho), USO_DE_SISTEMA)) ressalva = 'sistema';
      if (ressalva) ch.parametros.ressalva = ressalva;
    });
    // "... e é o criador dele", "... e inventou": trecho sem tecnologia nem empresa também conta
    trechosDaFrase(c).forEach(function (lista) {
      var trecho = clausula(lista);
      if (tecnologiasCitadas(trecho).length || empresasCitadas(trecho).length || lista.length === c.palavras.length || soConversa(trecho)) return;
      var outraResposta = chamadas.some(function (ch) { return ch.ferramenta !== 'verificar_habilidade'; });
      if (!termos.some(function (t) { return contem(trecho.frase, t); })) ressalvarTodas(chamadas, outraResposta ? 'neutra' : ressalvaDe(lista, [], []) || 'neutra');
    });
    return chamadas;
  }

  /* Põe a ressalva em toda verificar_habilidade que ainda não tem uma própria. Diz se alguma recebeu. */
  function ressalvarTodas(chamadas, tipo) {
    return chamadas.filter(function (ch) { return ch.ferramenta === 'verificar_habilidade' && (ch.parametros.ressalva || 'neutra') === 'neutra'; })
      .map(function (ch) { ch.parametros.ressalva = tipo; }).length > 0;
  }

  /* "trabalhou lá", "criou a ferramenta", "10 anos nisso", "foi ele quem criou": fala da tecnologia dita na outra frase. */
  var RETOMA = ['nisso', 'nele', 'nela', 'disso', 'isso', 'com ele', 'la', 'a ferramenta', 'o framework', 'a linguagem', 'a biblioteca', 'a tecnologia', 'o banco'];
  var AUTORIA = 'criou inventou fez fundou escreveu desenvolveu'.split(' ');
  function retomaVizinha(c, r) {
    if (tecnologiasCitadas(c).length || empresasCitadas(c).length) return false;
    var soQuem = r.every(function (ch) { return ch.ferramenta === 'consultar_curriculo' && ch.parametros.topico === 'quem'; });
    if (soQuem && tem(c, AUTORIA) && !tem(c, ['site', 'pagina', 'portfolio'])) return true;
    return !perguntaAberta(c) && tem(c, RETOMA);
  }

  /* Frase que não afirma nada: "né?", "legal!", "ele sabe mesmo?" */
  var CONVERSA = 'ne certo correto confirma confirme beleza blz verdade isso serio sim ok legal massa show top bacana interessante nossa uau entendi viu hein obrigado obrigada valeu mesmo aham kkk kk ah oh hum bom dia boa tarde noite oi ola'.split(' ');
  function soConversa(c) {
    var resto = tirar(c.palavras, CORTESIA.concat(CUMPRIMENTO, CONVERSA));
    if (!semE(resto).length) return true;
    return !resto.some(function (p) { return p.bruta === 'é'; }) && !tirar(resto, LIGACAO.concat(CONHECER)).length;
  }

  /* "onde ele trabalha?", "qual o e-mail?": pergunta que não traz afirmação embutida. */
  var ABERTA = 'qual quais quem onde quando quanto quanta quantos quantas como cade que'.split(' ');
  function perguntaAberta(c) {
    return c.palavras.slice(0, 2).some(function (p) { return ABERTA.indexOf(p.n) >= 0; }) &&
      !tem(c, ['ne', 'certo', 'confirma', 'confirme', 'correto', 'verdade', 'foi ele', 'e ele', 'foi o marcos']);
  }

  var SEM_RESPOSTA = ['nao_entendi', 'sem_informacao'];
  var RESPONDE_SOBRE_ELE = ['consultar_curriculo', 'verificar_habilidade', 'consultar_setup', 'listar_aplicacoes', 'listar_repositorios'];

  /* A mensagem inteira: uma frase que os dados não sustentam tira o "Sim" das outras, venha antes ou depois,
     e o que ela pediu é dito como não sabido, em vez de sumir. */
  function juntarPremissas(clausulas, resultados) {
    if (resultados.length < 2) return resultados;
    var saida = resultados.slice();
    function vizinhas(i) { return [].concat.apply([], saida.filter(function (r, k) { return k !== i && Array.isArray(r); })); }
    clausulas.forEach(function (c, i) {
      var r = resultados[i];
      if (!Array.isArray(r) || !r.length) return;
      var outras = vizinhas(i);
      var semResposta = r.every(function (ch) { return SEM_RESPOSTA.indexOf(ch.ferramenta) >= 0 && (ch.parametros.assunto || 'outro') === 'outro'; });
      if (semResposta && soConversa(c)) { if (outras.length) saida[i] = null; return; }
      var temVerificar = outras.some(function (ch) { return ch.ferramenta === 'verificar_habilidade'; });
      var retoma = temVerificar && retomaVizinha(c, r);
      if (semResposta || retoma) {
        var tipo = retoma && tem(c, ['anos', 'tempo', 'desde']) ? 'tempo' : ressalvaDe(c.palavras, [], []) || 'neutra';
        if (temVerificar && ressalvarTodas(outras, tipo)) saida[i] = null;
        else if (outras.some(function (ch) { return RESPONDE_SOBRE_ELE.indexOf(ch.ferramenta) >= 0; })) saida[i] = semInfo('outro');
        return;
      }
      var afirma = r.some(function (ch) { return ch.ferramenta === 'sem_informacao' || ch.ferramenta === 'sobre_assistente' || ch.ferramenta === 'consultar_curriculo' || ch.ferramenta === 'consultar_setup' || ch.ferramenta === 'listar_aplicacoes'; });
      var soHabilidade = r.some(function (ch) { return ch.ferramenta === 'verificar_habilidade'; }) && !r.some(pedeOrdem);
      if (afirma && !perguntaAberta(c) && !soHabilidade) ressalvarTodas(outras, 'neutra');
    });
    return saida;
  }

  /* A mesma tecnologia em duas frases vira uma resposta só, com a ressalva mais ampla. */
  function unirVerificacoes(chamadas) {
    var saida = [];
    chamadas.forEach(function (ch) {
      var igual = ch.ferramenta === 'verificar_habilidade' && saida.find(function (s) { return s.ferramenta === ch.ferramenta && abreviado(s.parametros.termo) === abreviado(ch.parametros.termo); });
      if (!igual) { saida.push(ch); return; }
      var a = igual.parametros.ressalva, b = ch.parametros.ressalva;
      if (!b || a === b || a === 'outro') return;
      igual.parametros.ressalva = !a || a === 'neutra' ? b : b === 'neutra' ? a : 'outro';
    });
    return saida;
  }

  function mesclar(lista) {
    var saida = [];
    function simples(ch) { return !ch.parametros.aparelhos && !ch.parametros.atributos; }
    lista.forEach(function (ch) {
      // listas simples de peças viram uma; pedido com dono só se junta a outro do mesmo dono
      var setup = ch.ferramenta === 'consultar_setup' && saida.find(function (s) {
        if (s.ferramenta !== 'consultar_setup') return false;
        if (simples(s) || simples(ch)) return simples(s) && simples(ch);
        return JSON.stringify([s.parametros.itens, s.parametros.aparelhos]) === JSON.stringify([ch.parametros.itens, ch.parametros.aparelhos]) &&
          s.parametros.atributos && ch.parametros.atributos;
      });
      if (setup && simples(ch)) {
        setup.parametros = { itens: unicos(setup.parametros.itens.concat(ch.parametros.itens)) };
        return;
      }
      if (setup) {
        setup.parametros = Object.assign({}, setup.parametros, { atributos: unicos(setup.parametros.atributos.concat(ch.parametros.atributos)) });
        return;
      }
      var repetida = saida.some(function (s) { return JSON.stringify(s) === JSON.stringify(ch); });
      if (!repetida) saida.push(ch);
    });
    return saida;
  }

  /* "qual o e-mail e a formação dele?": se cada metade se resolve sozinha, responde as duas. */
  function lerPorPartes(c) {
    var partes = partirEm(c.palavras, ['e']);
    if (partes.length < 2) return null;
    // "o pc e o macbook têm quanta ram?": o dado é pedido para os dois
    var donos = aparelhosCitados(c).length + (citaPC(c) ? 1 : 0);
    if (donos > 1 && categoriasCitadas(c).length + atributosCitados(c).length) return null;
    if (partes.some(function (lista) { return !lista.length; })) return null;
    if (referenciaDuvidosa(c)) return null;
    if (ehIntervalo(c, empresasCitadas(c))) return null;   // "entre a <empresa> e a <outra>" é uma referência só
    var respostas = herdarEmpresa(herdarEmprego(herdarDono(partes.map(clausula)))).map(lerPergunta);
    if (!respostas.every(function (r) { return r && r[0].ferramenta !== 'nao_entendi'; })) return null;
    return mesclar([].concat.apply([], respostas));
  }

  function lerClausula(c, contexto) {
    var util = clausula(tirar(c.palavras, CORTESIA));
    // o cumprimento só responde sozinho: "oi, quem é o marcos?" é a pergunta
    var semOi = tirar(util.palavras, CUMPRIMENTO);
    if (!semOi.length) return util.palavras.length ? [chamada('saudar')] : null;
    if (semVazias(semOi).length || tem(clausula(semOi), PERGUNTA)) util = clausula(semOi);

    if (tem(util, ['quantos', 'quantas']) && tem(util, V.imprimir)) return semInfo('outro');   // "quantos downloads"

    var impressao = lerPersonalizacao(util);
    if (impressao) return [impressao];

    // dado pessoal tem prioridade sobre ação: "me passa o telefone", "mostra a senha dele"
    if (!tem(util, V.imprimir) && !ehTema(util, contexto) && assuntoSemDados(util)) return lerPorPartes(util) || lerPergunta(util);

    var acao = lerAcao(util, contexto);
    if (acao) return Array.isArray(acao) ? (acao.length ? acao : [chamada('nao_entendi')]) : acao;

    var resposta = lerPorPartes(util) || lerPergunta(util);
    if (resposta) return resposta;
    var pedidoSemAlvo = tem(util, V.abrir.concat(V.fechar, V.minimizar));
    return !pedidoSemAlvo && tem(util, SOBRE_ELE) ? semInfo('outro') : [chamada('nao_entendi')];
  }

  /* "abre e maximiza o vscode": o verbo sem alvo usa o app do pedido vizinho. */
  function resolverPendentes(lista) {
    function alvoDe(resultado) {
      if (!Array.isArray(resultado) || !resultado.length) return null;
      var ch = resultado[0];
      if (ch.ferramenta === 'mostrar_curriculo') return 'curriculo';
      if (ch.ferramenta === 'mostrar_setup') return 'setup';
      return ch.parametros.app || ch.parametros.alvo || null;
    }
    return lista.map(function (resultado, i) {
      if (!resultado || !resultado.pendente) return resultado;
      var alvo = alvoDe(lista[i - 1]) || alvoDe(lista[i + 1]);
      return [chamada('controlar_janela', { operacao: resultado.pendente, alvo: alvo || 'ativa' })];
    });
  }

  /* "abre e maximiza o vscode": o "abre" sozinho também é pendente. */
  function marcarAbrirVazio(c, resultado) {
    var soAbrir = tem(c, V.abrir) && !semVazias(tirar(c.palavras, V.abrir)).length;
    return soAbrir ? { abrirVazio: true } : resultado;
  }

  function interpretarTexto(texto, contexto) {
    var bruto = String(texto == null ? '' : texto).trim().slice(0, LIMITE_TEXTO);
    if (bruto.charAt(0) === '/') return [lerComando(bruto)];
    return lerMensagem(herdarEmpresa(herdarDono(dividir(bruto))), contexto).slice(0, LIMITE_CHAMADAS);
  }

  /* Todas as chamadas que a mensagem inteira pede, sem o limite por resposta. */
  function lerMensagem(clausulas, contexto) {
    var resultados = clausulas.map(function (c) { return marcarAbrirVazio(c, marcarRessalvas(lerClausula(c, contexto), c)); });
    resultados = resultados.map(function (r, i) {
      if (!r || !r.abrirVazio) return r;
      var seguinte = clausulas[i + 1] ? appsCitados(clausulas[i + 1]) : [];
      return seguinte.length ? chamadasDeApps(clausulas[i + 1], seguinte) : [chamada('nao_entendi')];
    });
    // "moderno sem projetos, imprime o currículo": a frase que só descreve a folha faz parte do pedido de imprimir
    var imprime = resultados.some(function (r) { return Array.isArray(r) && r.some(function (ch) { return ch.ferramenta === 'imprimir_curriculo'; }); });
    if (imprime) resultados = resultados.map(function (r, i) { return soDescreveFolha(clausulas[i]) ? [chamada('imprimir_curriculo', lerImpressao(clausulas[i]))] : r; });
    resultados = juntarPremissas(clausulas, resultados);
    var chamadas = unirVerificacoes(mesclar([].concat.apply([], resolverPendentes(resultados).filter(Boolean))));
    chamadas = juntarImpressoes(chamadas);

    // o que não foi entendido e o cumprimento só aparecem quando não há outra resposta
    var uteis = chamadas.filter(function (ch) { return ch.ferramenta !== 'nao_entendi' && ch.ferramenta !== 'saudar'; });
    if (uteis.length) return uteis;
    if (chamadas.some(function (ch) { return ch.ferramenta === 'saudar'; })) return [chamada('saudar')];
    return [chamada('nao_entendi')];
  }

  /* ===================== Comandos de barra ===================== */

  var COMANDOS = [
    { comando: '/ajuda', descricao: 'O que dá para perguntar e todos os comandos', exemplo: '/ajuda', vira: ['ajuda'] },
    { comando: '/curriculo', descricao: 'Mostra o currículo', exemplo: '/curriculo', vira: ['mostrar_curriculo'] },
    { comando: '/setup', descricao: 'Mostra as peças do PC e os periféricos', exemplo: '/setup', vira: ['mostrar_setup'] },
    { comando: '/fotos', descricao: 'Abre as fotos', exemplo: '/fotos', vira: ['abrir_app', { app: 'fotos' }] },
    { comando: '/vscode', descricao: 'Abre o VSCode', exemplo: '/vscode', vira: ['abrir_app', { app: 'vscode' }] },
    { comando: '/aplicacoes', descricao: 'Abre as aplicações públicas', exemplo: '/aplicacoes', vira: ['abrir_app', { app: 'aplicacoes' }] },
    { comando: '/imprimir', descricao: 'Imprime o currículo; aceita o modelo', exemplo: '/imprimir moderno', vira: ['imprimir_curriculo'] },
    { comando: '/repos', descricao: 'Lista os repositórios públicos do GitHub', exemplo: '/repos', vira: ['listar_repositorios'] },
    { comando: '/contato', descricao: 'Mostra como falar com o Marcos', exemplo: '/contato', vira: ['consultar_curriculo', { topico: 'contato' }] },
    { comando: '/tema', descricao: 'Troca o tema; sem nome, lista os temas', exemplo: '/tema light', vira: ['trocar_tema'] },
    { comando: '/config', descricao: 'Abre as configurações de tema e papel de parede', exemplo: '/config', vira: ['abrir_app', { app: 'configuracoes' }] },
    { comando: '/sobre', descricao: 'Explica quem responde neste chat', exemplo: '/sobre', vira: ['sobre_assistente'] },
    { comando: '/limpar', descricao: 'Limpa a conversa', exemplo: '/limpar', vira: ['limpar_conversa'] }
  ];

  function lerComando(texto) {
    var partes = texto.split(/\s+/);
    var nome = semAcento(partes[0].toLowerCase());
    var resto = partes.slice(1).join(' ');
    var achado = COMANDOS.find(function (item) { return item.comando === nome; });
    // o texto volta para a tela dentro de `código`: só letras, números e hífen passam
    if (!achado) return chamada('comando_desconhecido', { comando: '/' + partes[0].slice(1).replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 30) });
    var parametros = Object.assign({}, achado.vira[1]);
    if (achado.comando === '/imprimir' && resto) {
      var pedido = lerVisitante(resto);
      parametros = lerImpressao(clausula(pedido));
      // "/imprimir gamer": a primeira palavra é o modelo
      if (!parametros.layout && !parametros.modelo_pedido && !parametros.personalizado && pedido.length && NAO_E_MODELO.concat(VAZIAS, APELIDOS.curriculo).indexOf(pedido[0].n) < 0) {
        parametros.modelo_pedido = pedido[0].bruta.slice(0, 40);
      }
    }
    if (achado.comando === '/tema' && resto) parametros = { tema: resto.slice(0, 40) };
    return chamada(achado.vira[0], parametros);
  }

  function comandos() {
    return COMANDOS.map(function (item) { return { comando: item.comando, descricao: item.descricao, exemplo: item.exemplo }; });
  }

  /* ===================== Contexto e validação ===================== */

  var APPS_PADRAO = Object.keys(TITULOS);
  var TEMAS_PADRAO = [{ id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' }, { id: 'light', nome: 'Light', tipo: 'claro' }];

  function listaOu(valor, padrao) { return Array.isArray(valor) && valor.length ? valor.filter(Boolean) : padrao; }

  function completarContexto(contexto) {
    var c = contexto && typeof contexto === 'object' ? contexto : {};
    var repos = c.repositorios && typeof c.repositorios === 'object' ? c.repositorios : {};
    return {
      janelas: listaOu(c.janelas, []),
      tema: typeof c.tema === 'string' ? c.tema : TEMAS_PADRAO[0].id,
      temas: listaOu(c.temas, TEMAS_PADRAO).filter(function (t) { return t.id; })
        .map(function (t) { return { id: String(t.id), nome: String(t.nome || t.id), tipo: t.tipo }; }),
      apps: listaOu(c.apps, APPS_PADRAO),
      repositorios: { estado: repos.estado || 'nao-carregado', itens: listaOu(repos.itens, []), erro: repos.erro || null },
      pergunta: typeof c.pergunta === 'string' ? c.pergunta.trim() : ''
    };
  }

  function valorValido(valor, regra) {
    if (regra.type === 'array') return Array.isArray(valor) && valor.every(function (v) { return valorValido(v, regra.items); });
    if (typeof valor !== regra.type) return false;
    return !regra.enum || regra.enum.indexOf(valor) >= 0;
  }

  /* Os outros nomes que um valor de lista fechada tem na tela ou na boca do visitante. */
  var ROTULOS = tabela({});
  function rotular(id, nomes) { ROTULOS[id] = (ROTULOS[id] || []).concat(nomes.filter(Boolean)); }
  Object.keys(TITULOS).forEach(function (id) { rotular('app:' + id, [TITULOS[id]]); });
  DADOS.layoutsImpressao.forEach(function (l) { rotular('layout:' + l.id, [l.nome, l.id === 'moderno' ? 'moderna' : '']); });
  DADOS.secoesCurriculo.forEach(function (s) { rotular('ocultar:' + s.id, [s.nome].concat((SINONIMOS_SECAO[s.id] || '').split('|'))); });

  /* Sem acento, caixa, hífen e plural: "Experiências" e "experiencia" dão a mesma chave. */
  function chaveDe(valor) {
    return normalizar(String(valor).replace(/_/g, ' ')).replace(/\bduas\b/g, '2').split(' ').map(function (p) {
      return p.replace(/[oa]es$/, 'ao').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/([ae])is$/, '$1l').replace(/s$/, '');
    }).join('');
  }

  /* O valor da lista fechada que corresponde ao recebido; o próprio recebido quando já é exato ou quando não há um só. */
  function valorDaLista(valor, opcoes, campo) {
    if (typeof valor !== 'string' || opcoes.indexOf(valor) >= 0) return valor;
    var rotulos = campo === 'alvo' || campo === 'aplicacao' ? 'app' : campo;
    var semTipo = normalizar(valor).replace(/^(modelo|layout|secao|secoes) (d[aeo] )?/, '');
    var chaves = [chaveDe(valor), chaveDe(semTipo)].filter(Boolean);
    var achados = opcoes.filter(function (o) {
      return [o].concat(ROTULOS[rotulos + ':' + o] || []).some(function (nome) { return chaves.indexOf(chaveDe(nome)) >= 0; });
    });
    return achados.length === 1 ? achados[0] : valor;
  }

  function acertarValor(valor, regra, campo) {
    if (regra.type === 'array' && Array.isArray(valor) && regra.items.enum) {
      var certos = valor.map(function (v) { return valorDaLista(v, regra.items.enum, campo); });
      return certos.some(function (v, i) { return v !== valor[i]; }) ? unicos(certos) : valor;
    }
    return regra.enum ? valorDaLista(valor, regra.enum, campo) : valor;
  }

  /* modelo_pedido e secoes_pedidas são para o que não existe: o nome de um modelo ou de uma seção que existe sai daqui. */
  function acertarImpressao(parametros) {
    var modelos = DADOS.layoutsImpressao.map(function (l) { return l.id; });
    var secoes = DADOS.secoesCurriculo.map(function (s) { return s.id; });
    var modelo = valorDaLista(parametros.modelo_pedido, modelos, 'layout');
    if (modelos.indexOf(modelo) >= 0) {
      if (!parametros.layout) parametros.layout = modelo;
      delete parametros.modelo_pedido;
    }
    if (parametros.secoes_pedidas) {
      parametros.secoes_pedidas = parametros.secoes_pedidas.filter(function (s) { return secoes.indexOf(valorDaLista(s, secoes, 'ocultar')) < 0; });
      if (!parametros.secoes_pedidas.length) delete parametros.secoes_pedidas;
    }
    return parametros;
  }

  /* Chamada fora do catálogo vira nao_entendi: é a trava contra o que a LLM devolver de errado. */
  function validar(ch) {
    if (ch && ch.ferramenta === 'comando_desconhecido') {
      return chamada('comando_desconhecido', { comando: String((ch.parametros || {}).comando || '/').replace(/[^\p{L}\p{N}_/-]/gu, '').slice(0, 31) });
    }
    var ferramenta = ch && FERRAMENTAS.find(function (f) { return f.nome === ch.ferramenta; });
    if (!ferramenta) return chamada('nao_entendi');
    var regras = ferramenta.parametros.properties;
    var recebidos = Object.assign({}, ch.parametros && typeof ch.parametros === 'object' ? ch.parametros : {});
    Object.keys(recebidos).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(regras, k)) recebidos[k] = acertarValor(recebidos[k], regras[k], k);
    });
    var chaves = Object.keys(recebidos).filter(function (k) { return recebidos[k] !== undefined; });
    var certos = chaves.every(function (k) {
      return Object.prototype.hasOwnProperty.call(regras, k) && valorValido(recebidos[k], regras[k]);
    });
    var completos = ferramenta.parametros.required.every(function (k) { return chaves.indexOf(k) >= 0; });
    if (!certos || !completos) return chamada('nao_entendi');
    var parametros = {};
    chaves.forEach(function (k) { parametros[k] = recebidos[k]; });
    return chamada(ferramenta.nome, ferramenta.nome === 'imprimir_curriculo' ? acertarImpressao(parametros) : parametros);
  }

  /* ===================== Montagem da fala (só DADOS) ===================== */

  function texto(t) { return { tipo: 'texto', texto: t }; }
  function titulo(t) { return { tipo: 'titulo', texto: t }; }
  function lista(itens) { return { tipo: 'lista', itens: itens }; }
  function pares(itens) { return { tipo: 'pares', itens: itens }; }
  function link(rotulo, url) { return '[' + rotulo + '](' + url + ')'; }
  function semProtocolo(url) { return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); }

  function nomeCompleto() { return CV.informacoesPessoais.nome + ' ' + CV.informacoesPessoais.sobreNome; }
  function linkDe(tipo) { return CV.links.find(function (l) { return l.tipo === tipo; }); }
  function primeiraFrase(t) { return t.split(/(?<=\.)\s+/)[0]; }

  /* O termo do visitante volta para a tela só com letras, números e os sinais de nome de tecnologia. */
  function mostrarTermo(termo) {
    var limpo = termo.replace(/[^\p{L}\p{N}+#. ]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!limpo) return 'Isso';
    var grafia = GRAFIA[normalizar(limpo)] || (habilidadeExata(abreviado(limpo)) || {}).nome;
    if (grafia) return grafia;
    return limpo.length <= 3 ? limpo.toUpperCase() : limpo.charAt(0).toUpperCase() + limpo.slice(1);
  }

  var SUGESTOES = ['Quem é o Marcos?', 'Quais tecnologias ele usa?', 'Mostra o currículo', 'Como falo com ele?'];

  function falaExperiencia(exp) {
    var blocos = [titulo(exp.cargo + ' · ' + exp.empresa), texto('Período: ' + exp.periodo + '.'), texto(exp.descricao)];
    if (exp.realizacoes.length) blocos.push(lista(exp.realizacoes.slice()));
    if (exp.stacks.length) blocos.push(texto('Tecnologias: ' + exp.stacks.map(nomeDaStack).join(', ') + '.'));
    return blocos;
  }

  /* Trechos do currículo que citam o termo, por palavra inteira (e plural simples). */
  function trechosCom(termo) {
    if (termo.length < 2) return [];
    var formas = [termo, termo + 's', termo.replace(/s$/, ''), termo.replace(/al$/, 'ais')];
    var achados = [];
    function procurar(conteudo, onde) {
      conteudo.split(/(?<=\.)\s+/).forEach(function (frase) {
        var n = normalizar(frase);
        if (formas.some(function (f) { return contem(n, f); })) achados.push('**' + onde + '**: ' + frase);
      });
    }
    procurar(CV.informacoesPessoais.cargo, 'Cargo');
    procurar(CV.informacoesPessoais.resumo, 'Resumo');
    CV.experiencia.forEach(function (e) {
      var onde = nomeCurto(e) + ' (' + e.periodo + ')';
      procurar(e.cargo, onde);
      procurar(e.descricao, onde);
      e.realizacoes.forEach(function (r) { procurar(r, onde); });
    });
    CV.formacao.forEach(function (f) { procurar(f.curso + ', ' + f.instituicao + ', ' + f.status, 'Formação'); });
    CV.projetos.forEach(function (p) { procurar(p.nome + ': ' + p.descricao, 'Projetos'); });
    return achados.slice(0, 4);
  }

  function falaPorEmpresa(pedida) {
    var n = normalizar(pedida);
    var achadas = empresasCitadas({ frase: n });
    if (achadas.length) return [].concat.apply([], achadas.map(function (e) { return falaExperiencia(e.exp); }));
    var nome = mostrarTermo(pedida);
    var trechos = trechosCom(n);
    if (trechos.length) return [texto('**' + nome + '** não aparece como nome de empresa no currículo, mas está nestes trechos:'), lista(trechos)];
    return [
      texto('**' + nome + '** não consta entre as empresas do currículo. As que constam:'),
      lista(CV.experiencia.map(function (e) { return '**' + e.empresa + '** (' + e.periodo + ')'; }))
    ];
  }

  function ehAtual(exp) { return exp.periodo.indexOf('Presente') >= 0; }

  /* Experiências da mais antiga para a mais nova, pela data de início. null se algum período não traz data. */
  function cronologia() {
    function inicio(exp) {
      var data = exp.periodo.match(/(\d{2})\/(\d{4})/);
      return data ? Number(data[2]) * 12 + Number(data[1]) : NaN;
    }
    if (!CV.experiencia.length || CV.experiencia.some(function (e) { return isNaN(inicio(e)); })) return null;
    return CV.experiencia.slice().sort(function (a, b) { return inicio(a) - inicio(b); });
  }

  /* A referência sai dita na fala, com o período, para dar para conferir. Sem empresa, é o emprego atual. */
  function resumoDe(exp) { return '**' + exp.empresa + '** (' + exp.periodo + ')'; }

  /* A ficha da experiência ou, se ela já foi dita nesta resposta, só o nome: o cabeçalho nunca fica sem o seu emprego. */
  function fichaDe(exp, dito) {
    var jaDita = (dito || []).some(function (b) { return b.tipo === 'titulo' && b.texto === falaExperiencia(exp)[0].texto; });
    return jaDita ? [texto(resumoDe(exp) + ': ' + exp.cargo + '. Os detalhes estão acima.')] : falaExperiencia(exp);
  }

  function mesEm(data) { return data ? Number(data[2]) * 12 + Number(data[1]) : NaN; }

  /* O "Não" só sai quando as datas desmentem a afirmação. Período com trecho a mais ("+ ...") não tem fim certo. */
  function negarPremissa(ordem, premissa, referencia, ordenadas) {
    var dita = ordenadas.find(function (e) { return normalizar(nomeCurto(e)) === normalizar(premissa); });
    if (!dita) return [];
    var inicio = function (e) { return mesEm(e.periodo.match(/(\d{2})\/(\d{4})/)); };
    var fim = mesEm(dita.periodo.match(/- (\d{2})\/(\d{4})$/));
    var ponta = ordem === 'primeira' ? ordenadas[0] : ordenadas[ordenadas.length - 1];
    if (ordem === 'primeira' && inicio(dita) > inicio(ponta)) return [texto('Não. Pelo currículo, a experiência mais antiga é ' + resumoDe(ponta) + ', e não ' + resumoDe(dita) + '.')];
    if (ordem === 'mais_recente' && fim < inicio(ponta)) return [texto('Não. Pelo currículo, a experiência mais recente é ' + resumoDe(ponta) + ', e não ' + resumoDe(dita) + '.')];
    if (ordem === 'anterior' && inicio(dita) > inicio(referencia)) return [texto('Não. Pelo currículo, ' + resumoDe(dita) + ' começou depois de ' + resumoDe(referencia) + '.')];
    if (ordem === 'posterior' && fim < inicio(referencia)) return [texto('Não. Pelo currículo, ' + resumoDe(dita) + ' terminou antes de ' + resumoDe(referencia) + ' começar.')];
    return [];
  }

  function falaPorOrdem(ordem, empresa, premissa, dito) {
    var ordenadas = cronologia();
    var citadas = empresa ? empresasCitadas({ frase: normalizar(empresa) }).map(function (e) { return e.exp; }) : null;
    if (!ordenadas || (citadas && !citadas.length)) return EXECUTORES.sem_informacao({ assunto: 'outro' }).fala;
    if (ordem === 'completa') {
      return [texto('As experiências do currículo, da mais antiga para a mais recente:'), lista(ordenadas.map(function (e) { return resumoDe(e) + ': ' + e.cargo + '.'; }))];
    }
    if (ordem === 'primeira' || ordem === 'mais_recente') {
      var ponta = ordem === 'primeira' ? ordenadas[0] : ordenadas[ordenadas.length - 1];
      return negarPremissa(ordem, premissa || '', null, ordenadas)
        .concat(texto('A experiência mais ' + (ordem === 'primeira' ? 'antiga' : 'recente') + ' que consta no currículo:'), fichaDe(ponta, dito));
    }

    var antes = ordem === 'anterior';
    var atuais = ordenadas.filter(ehAtual);
    var candidatas = ordenadas.filter(function (e) { return (citadas || (atuais.length ? atuais : ordenadas.slice(-1))).indexOf(e) >= 0; });
    var referencia = antes ? candidatas[0] : candidatas[candidatas.length - 1];
    var em = ordenadas.indexOf(referencia);
    var vizinhas = antes ? ordenadas.slice(0, em).reverse() : ordenadas.slice(em + 1);
    var relacao = (antes ? 'anterior ' : 'posterior ') + (!citadas && ehAtual(referencia) ? 'ao atual, ' : 'a ') + '**' + referencia.empresa + '** (' + referencia.periodo + ')';
    var negada = negarPremissa(ordem, premissa || '', referencia, ordenadas);
    if (!vizinhas.length) return negada.concat(texto('O currículo não registra emprego ' + relacao + '. É o ' + (antes ? 'mais antigo' : 'mais recente') + ' que consta.'));
    var fala = negada.concat(texto('Emprego imediatamente ' + relacao + ':'), fichaDe(vizinhas[0], dito));
    if (vizinhas.length === 1) return fala.concat(texto('É o ' + (antes ? 'mais antigo' : 'mais recente') + ' que consta no currículo.'));
    return fala.concat(texto(antes ? 'Antes desse, constam:' : 'Depois desse, constam:'), lista(vizinhas.slice(1).map(function (e) {
      return '**' + e.empresa + '** (' + e.periodo + '): ' + e.cargo + '.';
    })));
  }

  function falaFormacao() {
    return lista(CV.formacao.map(function (f) {
      // "Incompleto" vem repetido em periodo e status
      return '**' + f.curso + '**, ' + f.instituicao + '. ' + (f.periodo === f.status ? f.status : f.periodo + ' (' + f.status + ')') + '.';
    }));
  }

  var FALAS_CURRICULO = {
    quem: function () {
      return [texto('**' + nomeCompleto() + '**, ' + CV.informacoesPessoais.cargo + '.'), texto(CV.informacoesPessoais.resumo)];
    },
    resumo: function () { return [texto(CV.informacoesPessoais.resumo)]; },
    emprego_atual: function () {
      var atuais = CV.experiencia.filter(function (e) { return e.periodo.indexOf('Presente') >= 0; });
      if (!atuais.length) return [texto('O currículo não informa um emprego atual.')];
      return [].concat.apply([], atuais.map(function (e) {
        return [texto('**' + e.empresa + '**, como **' + e.cargo + '** (' + e.periodo + ').'), texto(e.descricao)];
      }));
    },
    empregos_anteriores: function () {
      var anteriores = CV.experiencia.filter(function (e) { return e.periodo.indexOf('Presente') < 0; });
      return [texto('Empregos anteriores, do mais recente para o mais antigo:'), lista(anteriores.map(function (e) {
        return '**' + e.empresa + '** (' + e.periodo + '): ' + e.cargo + '.';
      }))];
    },
    experiencia: function (parametros) {
      if (parametros.empresa) return falaPorEmpresa(parametros.empresa);
      return [texto('A experiência que consta no currículo:'), lista(CV.experiencia.map(function (e) {
        return '**' + e.empresa + '** (' + e.periodo + '): ' + e.cargo + '.';
      }))];
    },
    formacao: function () { return [texto('A formação que consta no currículo:'), falaFormacao()]; },
    habilidades: function () {
      return [texto('As habilidades que constam no currículo:'), pares(CV.habilidades.map(function (cat) {
        return [cat.categoria, cat.itens.map(function (i) { return i.nome; }).join(', ')];
      }))];
    },
    idiomas: function () {
      return [texto('Os idiomas que constam no currículo:'), pares(CV.idiomas.map(function (i) { return [i.idioma, i.nivel]; }))];
    },
    projetos: function () {
      return [texto('Os projetos que constam no currículo:'), lista(CV.projetos.map(function (p) {
        return '**' + p.nome + '**: ' + p.descricao + '. ' + link(semProtocolo(p.url), p.url);
      }))];
    },
    contato: function () {
      return [texto('Dá para falar com o Marcos por aqui:'), pares(CV.links.filter(function (l) { return l.url; }).map(function (l) {
        var rotulos = { email: 'E-mail', linkedin: 'LinkedIn', github: 'GitHub', instagram: 'Instagram' };
        return [rotulos[l.tipo] || l.titulo, link(l.tipo === 'email' ? l.titulo : semProtocolo(l.url), l.url)];
      }))];
    },
    cidade: function () { return [texto('A cidade que consta no currículo é **' + linkDe('cidade').titulo + '**.')]; },
    como_trabalha: function () { return [texto(DADOS.notas.comoTrabalha)]; }
  };

  var SEM_NIVEL = 'O currículo não informa nível de domínio.';
  /* O que a frase pediu e os dados não têm, por tipo de ressalva. */
  var FECHO = tabela({
    neutra: SEM_NIVEL,
    nivel: SEM_NIVEL,
    tempo: 'Os dados não informam há quanto tempo.',
    sistema: 'Os dados não informam qual é o sistema operacional do PC nem dos outros aparelhos.',
    outro: 'Sobre o resto da pergunta, não tenho essa informação.'
  });

  function abreviado(termo) { var n = normalizar(termo); return ABREVIACOES[n] || n; }
  function habilidadeExata(n) { return HABILIDADES.find(function (h) { return h.apelidos.indexOf(n) >= 0; }); }

  /* "Em quais empresas ele usou X?" */
  function falaOnde(formas) {
    var usadas = CV.experiencia.filter(function (e) { return usaNaExperiencia(e, formas); });
    if (!usadas.length) return [texto('Não aparece em nenhuma experiência do currículo.')];
    return [texto('Aparece nestas experiências:'), lista(usadas.map(function (e) { return '**' + e.empresa + '** (' + e.periodo + ')'; }))];
  }

  /* 'nas tecnologias', 'no texto' ou '' */
  function usaNaExperiencia(exp, formas) {
    if (exp.stacks.some(function (s) { return formas.indexOf(normalizar(nomeDaStack(s))) >= 0; })) return 'nas tecnologias';
    var conteudo = normalizar([exp.cargo, exp.descricao].concat(exp.realizacoes).join(' '));
    return formas.some(function (f) { return contem(conteudo, f) || contem(conteudo, f + 's'); }) ? 'no texto' : '';
  }

  /* A ressalva vem de ressalvaDoTermo: vazia só quando a mensagem inteira era "ele conhece X?" e o "Sim" vale. */
  function falaHabilidade(termoPedido, ressalva) {
    var n = abreviado(termoPedido);
    var fecho = ressalva && ['neutra', 'onde'].indexOf(ressalva) < 0 ? [texto(FECHO[ressalva])] : [];
    var exata = habilidadeExata(n);
    if (exata) {
      var onde = 'nas habilidades do currículo, em ' + exata.categoria + '. ' + (FECHO[ressalva] || SEM_NIVEL);
      var dita = [texto(ressalva ? 'Nos dados dele consta: **' + exata.nome + '**, ' + onde : 'Sim, **' + exata.nome + '** consta ' + onde)];
      return ressalva === 'onde' ? dita.concat(falaOnde(exata.apelidos)) : dita;
    }
    var categoria = CV.habilidades.find(function (cat) { return normalizar(cat.categoria) === n; });
    if (categoria) {
      return [texto('**' + categoria.categoria + '** é uma das categorias de habilidades do currículo: ' + juntarLista(categoria.itens.map(function (i) { return i.nome; })) + '. ' + SEM_NIVEL)];
    }
    var idioma = CV.idiomas.find(function (i) { return normalizar(i.idioma) === n; });
    if (idioma) return [texto('**' + idioma.idioma + '**: nível ' + idioma.nivel + ', segundo o currículo.')];

    var parciais = HABILIDADES.filter(function (h) { return n.length > 1 && contem(normalizar(h.nome), n.replace(/js$/, '')); });
    if (parciais.length) {
      return [texto('O que consta nas habilidades do currículo é ' + juntarLista(parciais.map(function (h) { return '**' + h.nome + '** (' + h.categoria + ')'; })) + '. ' + (FECHO[ressalva] || SEM_NIVEL))];
    }
    var nome = mostrarTermo(termoPedido);
    var usadas = CV.experiencia.filter(function (e) { return e.stacks.some(function (s) { return normalizar(nomeDaStack(s)) === n; }); });
    if (usadas.length) {
      return [
        texto('**' + nome + '** não está na lista de habilidades, mas aparece entre as tecnologias destas experiências:'),
        lista(usadas.map(function (e) { return '**' + e.empresa + '** (' + e.periodo + ')'; }))
      ].concat(fecho);
    }
    var trechos = trechosCom(n);
    if (trechos.length) return [texto('**' + nome + '** não está na lista de habilidades, mas aparece no currículo:'), lista(trechos)].concat(fecho);
    return [texto('**' + nome + '** não consta no currículo.')];
  }

  /* "X na empresa Y": confere as tecnologias e o texto daquela experiência, e só dela. */
  function falaHabilidadeNaEmpresa(termoPedido, exp, ressalva) {
    var n = abreviado(termoPedido);
    var exata = habilidadeExata(n);
    var formas = exata ? exata.apelidos : [n];
    var nome = exata ? exata.nome : mostrarTermo(termoPedido);
    var achado = usaNaExperiencia(exp, formas);
    var experiencia = '**' + nomeCurto(exp) + '** (' + exp.periodo + ')';
    if (achado) {
      var onde = achado + ' da experiência ' + experiencia + '.';
      if (!ressalva) return [texto('Sim, **' + nome + '** aparece ' + onde)];
      return [texto('Nos dados dele consta: **' + nome + '**, ' + onde + ' ' + (FECHO[ressalva] || SEM_NIVEL))];
    }
    return [texto('**' + nome + '** não aparece na experiência ' + experiencia + ', nem nas tecnologias nem no texto.')]
      .concat(falaHabilidade(termoPedido, ressalva || 'neutra'));
  }

  function detalhesPeriferico(p) {
    return [p.nome, p.detalhes, p.cor ? 'cor: ' + p.cor.toLowerCase() : ''].filter(Boolean).join(', ');
  }
  var ROTULOS_CATEGORIA = { mouse: 'Mouse', teclado: 'Teclado', cadeira: 'Cadeira', audio: 'Áudio', microfone: 'Microfone' };

  function paresPerifericos(categoria) {
    return PC.perifericos.filter(function (p) { return !categoria || p.categoria === categoria; }).map(function (p) {
      return [ROTULOS_CATEGORIA[p.categoria] || 'Periférico', detalhesPeriferico(p)];
    });
  }

  var PECAS = {
    cpu: function () { return [['Processador', PC.cpu.nome]]; },
    placa_mae: function () { return [['Placa-mãe', PC.placaMae.nome + ' (' + PC.placaMae.socket + ')']]; },
    memoria: function () { return [['Memória RAM', PC.memoriaRam.quantidade + ': ' + PC.memoriaRam.detalhes]]; },
    gpu: function () { return [['Placa de vídeo', PC.video.gpu.nome + ' (' + PC.video.gpu.fabricante + ')']]; },
    monitores: function () {
      return PC.video.monitores.map(function (m) { return ['Monitor', [m.nome, m.tamanho, m.tipo, m.taxa, m.resolucao].filter(Boolean).join(', ')]; });
    },
    armazenamento: function () {
      return PC.armazenamento.map(function (a) { return [a.tipo, a.modelo + ', ' + a.capacidade]; });
    },
    perifericos: function () { return paresPerifericos(); },
    teclado: function () { return paresPerifericos('teclado'); },
    mouse: function () { return paresPerifericos('mouse'); },
    audio: function () { return paresPerifericos('audio'); },
    microfone: function () { return paresPerifericos('microfone'); },
    cadeira: function () { return paresPerifericos('cadeira'); },
    outros: function () { return PC.outrosDispositivos.map(function (o) { return [o.tipo, o.nome + ', ' + o.detalhes]; }); }
  };
  var PECAS_TUDO = ['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores', 'armazenamento', 'perifericos', 'outros'];

  function paresDoSetup(itens) {
    var pedidos = itens.indexOf('tudo') >= 0 ? PECAS_TUDO : unicos(itens);
    return [].concat.apply([], pedidos.map(function (item) { return PECAS[item](); }));
  }

  /* Lista simples de peças: as do PC saem com o dono dito, porque há outros aparelhos com os mesmos atributos. */
  function falaPecas(itens) {
    var pedidos = itens.indexOf('tudo') >= 0 ? PECAS_TUDO : unicos(itens);
    var doPC = pedidos.filter(function (i) { return PECAS_DO_PC.indexOf(i) >= 0; });
    var demais = pedidos.filter(function (i) { return PECAS_DO_PC.indexOf(i) < 0 && i !== 'outros'; });
    var fala = [];
    if (doPC.length) fala.push(texto('No PC dele:'), pares(paresDoSetup(doPC)));
    if (demais.length) fala.push(pares(paresDoSetup(demais)));
    if (pedidos.indexOf('outros') >= 0) {
      if (fala.length) fala.push(texto('Outros aparelhos:'));
      fala.push(pares(paresDoSetup(['outros'])));
    }
    return fala;
  }

  var DO_ITEM = tabela({ cpu: 'do processador ', placa_mae: 'da placa-mãe ', memoria: 'da memória RAM ', gpu: 'da placa de vídeo ', cadeira: 'da ' });
  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /* Pergunta sobre itens específicos ou sobre atributos: só lê os registros pedidos. */
  function falaSetup(p) {
    var aparelhos = p.aparelhos || [];
    var atributos = unicos(p.atributos || []);
    if (!aparelhos.length && !atributos.length) return falaPecas(p.itens);

    var comuns = atributos.filter(function (a) { return ATRIBUTOS[a][0]; });
    var rotulos = function (lista, reg) {
      return juntarLista(lista.map(function (a) { return a === 'memoria' && reg && reg.item !== 'outros' ? 'a memória' : ATRIBUTOS[a][0]; }));
    };
    var fala = [];
    if (!aparelhos.length && p.itens.indexOf('tudo') >= 0) {
      if (comuns.length) fala.push(texto('Os dados não informam ' + rotulos(comuns) + ' do PC.'));
    } else {
      var registros = REGISTROS.filter(function (r) {
        return aparelhos.length ? aparelhos.indexOf(r.nome) >= 0 : p.itens.some(function (i) { return registrosDoItem(i).indexOf(r) >= 0; });
      });
      var linhas = [], faltas = [];
      registros.forEach(function (r) {
        var tem = comuns.filter(function (a) { return valorDe(r, a); });
        var falta = comuns.filter(function (a) { return !valorDe(r, a); });
        var valores = tem.map(function (a) { return maiuscula(ATRIBUTOS[a][0].replace(/^(o|a|os) /, '')) + ': ' + valorDe(r, a); });
        // quando o valor é o próprio nome ("... bluetooth ..."), a linha do registro já responde
        var noNome = tem.every(function (a) { return valorDe(r, a) === r.nome; });
        linhas.push(tem.length && !noNome ? [r.nome, valores.join('; ')] : [ROTULOS_CATEGORIA[r.item] || r.tipo, [r.nome, r.detalhes].filter(Boolean).join(', ')]);
        if (falta.length) {
          var quais = rotulos(falta, r);
          var grupoFalta = faltas.find(function (f) { return f.quais === quais; });
          var de = (DO_ITEM[r.item] || 'do ') + '**' + r.nome + '**';
          if (!grupoFalta) faltas.push({ quais: quais, de: [de] });
          else if (grupoFalta.de.indexOf(de) < 0) grupoFalta.de.push(de);
        }
      });
      // sem nenhum valor pedido, primeiro o "não informam" e depois o que o registro traz
      var avisos = faltas.map(function (f) { return texto('Os dados não informam ' + f.quais + ' ' + juntarLista(f.de) + '.'); });
      var soFalta = comuns.length && !registros.some(function (r) { return comuns.some(function (a) { return valorDe(r, a); }); });
      fala = soFalta ? avisos.concat(pares(linhas)) : [pares(linhas)].concat(avisos);
    }
    if (atributos.indexOf('tempo') >= 0) fala.push(texto(FECHO.tempo));
    if (atributos.indexOf('outro') >= 0) fala.push(texto(FECHO.outro));
    return fala;
  }

  /* A lista vem de fora: só entra repositório do perfil dele, com nome que não forma marcação. */
  function repositorioDele(r) {
    return typeof r.nome === 'string' && /^[\w.-]{1,100}$/.test(r.nome) && typeof r.url === 'string' &&
      r.url.toLowerCase() === (DADOS.github.perfil + '/' + r.nome).toLowerCase();   // o GitHub não diferencia maiúscula
  }

  function linkAplicacao(item) { return '**' + item.nome + '**: ' + link(semProtocolo(item.url), item.url); }

  /* ===================== Execução das ferramentas ===================== */

  /* Cada uma devolve { fala, acoes?, sugestoes? }. "estado" acompanha as janelas ao longo das chamadas. */
  function abrir(app, args, rotulo, contexto, estado) {
    if (contexto.apps.indexOf(app) < 0) return null;
    if (!estado.janelas.some(function (j) { return j.app === app; })) estado.janelas.push({ app: app, titulo: TITULOS[app], estado: 'normal' });
    var acao = { tipo: 'abrir', app: app, rotulo: rotulo };
    if (args) acao.args = args;
    return acao;
  }

  /* "essa janela", dita de dentro do chat: a ativa, ou a da frente quando a ativa é o próprio chat.
     contexto.janelas vem de trás para a frente. */
  function janelaDaFrente(janelas, operacao) {
    var outras = janelas.filter(function (j) { return j.app !== 'marcos-code'; }).reverse();
    var minimizada = function (j) { return j.estado === 'minimizada'; };
    if (operacao === 'restaurar') return outras.find(minimizada) || outras[0];
    return outras.find(function (j) { return j.ativa; }) || outras.find(function (j) { return !minimizada(j); }) || outras[0];
  }

  var EXECUTORES = {
    saudar: function () {
      return {
        fala: [texto('Olá! Eu respondo sobre o ' + CV.informacoesPessoais.nome + ' e abro os apps desta página. O que você quer saber?')],
        sugestoes: SUGESTOES
      };
    },
    ajuda: function () {
      return {
        fala: [
          texto('Pergunte sobre o Marcos (experiência, formação, habilidades, idiomas, projetos, contato), o setup, as aplicações e os repositórios. Também dá para pedir uma ação: abrir, minimizar ou fechar um app, trocar o tema, ver as fotos, imprimir o currículo.'),
          texto('Modelos de impressão: ' + juntarLista(DADOS.layoutsImpressao.map(function (l) { return l.nome; })) + '.'),
          titulo('Comandos'),
          pares(COMANDOS.map(function (item) { return ['`' + item.comando + '`', item.descricao]; }))
        ],
        sugestoes: ['Quem é o Marcos?', 'Me mostra o setup dele', 'Imprime o currículo no modelo moderno', 'Muda pro tema claro']
      };
    },
    sobre_assistente: function () {
      return {
        fala: [
          texto('Sou o **Marcos Code**, o assistente desta página. Não sou o Marcos: sou um programa que responde com os dados que ele publicou aqui.'),
          texto('O que não está nesses dados, eu digo que não sei. Nada é estimado nem inventado.')
        ],
        sugestoes: ['Quem é o Marcos?', 'O que você sabe fazer?', 'Como falo com ele?']
      };
    },
    consultar_curriculo: function (p, contexto, estado) {
      var sugestoes = {
        quem: ['Onde ele trabalha hoje?', 'Quais tecnologias ele usa?', 'Mostra o currículo'],
        contato: ['Quem é o Marcos?', 'Mostra o currículo'],
        como_trabalha: ['Abre o VSCode', 'Quais tecnologias ele usa?', 'Me mostra o setup dele'],
        projetos: ['Quais aplicações ele tem no ar?', 'Quais repositórios ele tem?'],
        habilidades: ['Que projetos ele tem?', 'Onde ele trabalha hoje?', 'Quais repositórios ele tem?']
      };
      return {
        fala: p.ordem ? falaPorOrdem(p.ordem, p.empresa, p.premissa, estado.dito) : FALAS_CURRICULO[p.topico](p),
        sugestoes: sugestoes[p.topico] || ['Quais tecnologias ele usa?', 'Mostra o currículo', 'Como falo com ele?']
      };
    },
    verificar_habilidade: function (p, contexto, estado) {
      return { fala: falaDoTermo(p.termo, ressalvaDoTermo(p, estado.leitura), estado.empresas), sugestoes: ['Quais tecnologias ele usa?', 'Que projetos ele tem?', 'Mostra o currículo'] };
    },
    consultar_setup: function (p) {
      if (!p.itens.length) return EXECUTORES.nao_entendi();
      return { fala: falaSetup(p), sugestoes: ['Me mostra o setup dele', 'Quais tecnologias ele usa?'] };
    },
    mostrar_curriculo: function (p, contexto, estado) {
      var aviso = p.pediu_envio ? [texto('Não envio e-mail por aqui. Na janela do currículo dá para imprimir ou salvar em PDF.')] : [];
      return {
        fala: aviso.concat([texto('Currículo de **' + nomeCompleto() + '**, ' + CV.informacoesPessoais.cargo + '.'), texto(primeiraFrase(CV.informacoesPessoais.resumo))]),
        acoes: [abrir('curriculo', null, 'Abrir currículo', contexto, estado)],
        sugestoes: ['Imprime o currículo', 'Onde ele trabalha hoje?', 'Como falo com ele?']
      };
    },
    mostrar_setup: function (p, contexto, estado) {
      return {
        fala: [texto('As peças principais do setup:'), pares(paresDoSetup(['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores']))],
        acoes: [abrir('setup', null, 'Abrir setup', contexto, estado)],
        sugestoes: ['Qual teclado e mouse ele usa?', 'Quais tecnologias ele usa?']
      };
    },
    abrir_app: function (p, contexto, estado) {
      var nome = TITULOS[p.app];
      var args = p.app === 'vscode' && p.arquivo ? { arquivo: p.arquivo } : null;
      var acao = abrir(p.app, args, 'Abrir ' + nome + (args ? ' (' + p.arquivo + ')' : ''), contexto, estado);
      if (!acao) return { fala: [texto('O app **' + nome + '** não está disponível agora.')], sugestoes: SUGESTOES };
      var aplicacao = DADOS.aplicacoes.find(function (item) { return idAplicacao(item) === p.app; });
      var url = aplicacao ? aplicacao.url : p.app === 'fotos' ? DADOS.fotos.url : '';
      return {
        fala: [texto('Abri **' + nome + '**' + (args ? ' em `' + p.arquivo + '`' : '') + '.' + (url ? ' Também dá para ver em outra aba: ' + link(semProtocolo(url), url) + '.' : ''))],
        acoes: [acao],
        sugestoes: ['Quem é o Marcos?', 'Mostra o currículo', 'Quais aplicações ele tem no ar?']
      };
    },
    listar_aplicacoes: function (p) {
      var uma = DADOS.aplicacoes.find(function (item) { return idAplicacao(item) === p.aplicacao; });
      if (uma) {
        return {
          fala: [texto('Entre as aplicações públicas do Marcos consta ' + linkAplicacao(uma) + '. Sobre ela, os dados só trazem o nome e o endereço.')],
          sugestoes: ['Abre o ' + uma.nome, 'Quais aplicações ele tem no ar?']
        };
      }
      var emLoja = trechosCom('app store').slice(0, 1);
      return {
        fala: [texto('As aplicações públicas do Marcos, abertas no navegador:'), lista(DADOS.aplicacoes.map(linkAplicacao))]
          .concat(emLoja.length ? [texto('Sobre lojas de aplicativos, o currículo registra:'), lista(emLoja)] : []),
        sugestoes: DADOS.aplicacoes.map(function (item) { return 'Abre o ' + item.nome; })
      };
    },
    listar_repositorios: function (p, contexto) {
      var repos = contexto.repositorios;
      var perfil = link(semProtocolo(DADOS.github.perfil), DADOS.github.perfil);
      var sugestoes = ['Abre o VSCode', 'Que projetos ele tem?', 'Quais tecnologias ele usa?'];
      var itens = repos.itens.filter(repositorioDele);
      if (repos.estado !== 'ok') return { fala: [texto('Não tenho a lista de repositórios agora. Eles estão no perfil do GitHub: ' + perfil + '.')], sugestoes: sugestoes };
      if (!itens.length) return { fala: [texto('O GitHub não devolveu nenhum repositório público. O perfil é ' + perfil + '.')], sugestoes: sugestoes };
      return {
        fala: [
          texto('Repositórios públicos no GitHub: **' + itens.length + '**.' + (itens.length > 8 ? ' Os 8 atualizados por último:' : '')),
          lista(itens.slice(0, 8).map(function (r) { return link(r.nome, r.url) + (/^[\p{L}\p{N}+#.' -]{1,40}$/u.test(r.linguagem || '') ? ' (' + r.linguagem + ')' : ''); })),
          texto('Todos em ' + perfil + '.')
        ],
        sugestoes: sugestoes
      };
    },
    imprimir_curriculo: function (p, contexto, estado) {
      var id = p.layout || DADOS.layoutPadrao;
      var personalizado = p.personalizado || (!p.layout && !!p.modelo_pedido && ehPersonalizado(p.modelo_pedido));
      var naoExiste = !p.layout && p.modelo_pedido && !ehPersonalizado(p.modelo_pedido);
      var layout = DADOS.layoutsImpressao.find(function (l) { return l.id === id; });
      var ocultar = unicos(p.ocultar || []);
      function nomeDe(item) { return item.nome; }
      var fora = DADOS.secoesCurriculo.filter(function (s) { return ocultar.indexOf(s.id) >= 0; }).map(nomeDe);
      var dentro = DADOS.secoesCurriculo.map(nomeDe).filter(function (nome) { return fora.indexOf(nome) < 0; });
      // com poucas seções ligadas, dizer as que ficaram é mais claro do que listar as que saíram
      var poucas = dentro.length && dentro.length < fora.length;
      var recorte = !fora.length ? '' : poucas ? ', só com ' + juntarLista(dentro) : ', sem ' + juntarLista(fora);
      var recorteDito = !fora.length ? '' : (poucas ? ', só com ' : ', sem ') + juntarLista((poucas ? dentro : fora).map(function (n) { return '**' + n + '**'; }));
      var acao = abrir('impressao', { layout: id, ocultar: ocultar }, 'Abrir impressão (' + layout.nome + recorte + ')', contexto, estado);
      if (!acao) return { fala: [texto('A tela de impressão não está disponível agora.')], sugestoes: ['Mostra o currículo'] };
      var modelos = DADOS.layoutsImpressao.map(nomeDe);
      var inexistentes = (p.secoes_pedidas || []).slice(0, 3).map(function (s) { return '**' + mostrarTermo(s) + '**'; });
      var avisoSecoes = !inexistentes.length ? [] : [texto('Não ' + (inexistentes.length > 1 ? 'existem as seções ' : 'existe a seção ') + juntarLista(inexistentes) + ' na impressão. As que existem são ' +
        juntarLista(DADOS.secoesCurriculo.map(function (s) { return '**' + s.nome + '**'; })) + '. Nome, cargo e contato sempre entram.')];
      if (personalizado) {
        var outro = DADOS.layoutsImpressao.find(function (l) { return l.id !== id; });
        return {
          fala: avisoSecoes.concat([
            texto('Abri a impressão no modelo **' + layout.nome + '**' + (recorteDito || ', com todas as seções') + '. Na janela dá para escolher:'),
            pares([['Modelo', juntarLista(modelos)], ['Seções, para ligar e desligar', juntarLista(DADOS.secoesCurriculo.map(nomeDe))]]),
            texto('O texto de cada seção é o do currículo: aqui não dá para adaptá-lo a uma vaga. Quando a pré-visualização estiver como você quer, aperte Imprimir.')
          ]),
          acoes: [acao],
          sugestoes: ['Imprime no modelo ' + outro.nome].concat(DADOS.secoesCurriculo.filter(function (s) { return s.id === 'experiencia' || s.id === 'projetos'; })
            .map(function (s) { return 'Imprime o currículo ' + (s.id === 'projetos' ? 'sem ' : 'só com ') + s.nome; }))
        };
      }
      var fala = [texto('Deixei o currículo pronto no modelo **' + layout.nome + '**' + (recorteDito || (inexistentes.length ? ', com todas as seções' : '')) +
        '. Confira a pré-visualização e aperte Imprimir; para PDF, escolha salvar como PDF na caixa do navegador.')];
      if (naoExiste) {
        fala.unshift(texto('Não tenho o modelo **' + mostrarTermo(p.modelo_pedido) + '**. Os que existem são ' +
          juntarLista(DADOS.layoutsImpressao.map(function (l) { return '**' + l.nome + '**'; })) + '.'));
      } else if (!p.layout) {
        fala.push(texto('Outros modelos: ' + juntarLista(DADOS.layoutsImpressao.filter(function (l) { return l.id !== id; }).map(function (l) { return l.nome; })) + '.'));
      }
      return { fala: avisoSecoes.concat(fala), acoes: [acao], sugestoes: ['Imprime no modelo minimalista', 'Imprime o currículo sem projetos', 'Mostra o currículo'] };
    },
    trocar_tema: function (p, contexto) {
      var temas = contexto.temas;
      var nomes = juntarLista(temas.map(function (t) { return '**' + t.nome + '**'; }));
      var sugestoes = temas.slice(0, 4).map(function (t) { return 'Muda pro tema ' + t.nome; });
      var pedido = normalizar(p.tema || '');
      if (!pedido) return { fala: [texto('Os temas disponíveis são ' + nomes + '.')], sugestoes: sugestoes };

      var atual = temas.find(function (t) { return t.id === contexto.tema; });
      var escolhido = temaDoContexto(contexto, p.tema);
      if (!escolhido && (pedido === 'claro' || pedido === 'escuro')) {
        escolhido = atual && atual.tipo === pedido ? atual : temas.find(function (t) { return t.tipo === pedido; });
      }
      if (!escolhido) return { fala: [texto('Não tenho o tema **' + mostrarTermo(p.tema) + '**. Os que existem são ' + nomes + '.')], sugestoes: sugestoes };
      if (atual && escolhido.id === atual.id) return { fala: [texto('O tema **' + atual.nome + '** já está em uso.')], sugestoes: sugestoes };
      return {
        fala: [texto('Troquei para o tema **' + escolhido.nome + '**.')],
        acoes: [{ tipo: 'tema', id: escolhido.id, rotulo: 'Trocar tema para ' + escolhido.nome }],
        sugestoes: sugestoes.filter(function (s) { return s !== 'Muda pro tema ' + escolhido.nome; })
      };
    },
    controlar_janela: function (p, contexto, estado) {
      var verbos = {
        fechar: ['Fechar', 'Fechei', ''], minimizar: ['Minimizar', 'Minimizei', 'minimizada'],
        maximizar: ['Maximizar', 'Maximizei', 'maximizada'], restaurar: ['Restaurar', 'Restaurei', 'normal']
      }[p.operacao];
      var sugestoes = ['Abre o VSCode', 'Mostra o currículo', 'Quem é o Marcos?'];

      if (p.alvo === 'ativa') {
        var daFrente = janelaDaFrente(estado.janelas, p.operacao);
        if (!daFrente) return { fala: [texto('Não há outra janela aberta para ' + p.operacao + '.')], sugestoes: sugestoes };
        p = { operacao: p.operacao, alvo: daFrente.app };
      }

      if (p.alvo === 'todas') {
        var outras = estado.janelas.filter(function (j) { return j.app !== 'marcos-code'; });
        if (!outras.length) return { fala: [texto('Não há outra janela aberta.')], sugestoes: sugestoes };
        var emGrupo = p.operacao === 'fechar' || p.operacao === 'minimizar';
        // o executor só aceita "todas" para fechar e minimizar; nas outras vai uma ação por janela
        var acoes = emGrupo
          ? [{ tipo: p.operacao, alvo: 'todas', exceto: 'marcos-code', rotulo: verbos[0] + ' as outras janelas' }]
          : unicos(outras.filter(function (j) { return j.estado !== verbos[2]; }).map(function (j) { return j.app; }))
            .map(function (app) { return { tipo: p.operacao, alvo: app, rotulo: verbos[0] + ' ' + (TITULOS[app] || app) }; });
        if (!acoes.length) return { fala: [texto('Nenhuma janela precisou mudar.')], sugestoes: sugestoes };
        if (p.operacao === 'fechar') estado.janelas = estado.janelas.filter(function (j) { return j.app === 'marcos-code'; });
        return { fala: [texto(verbos[1] + ' as outras janelas.')], acoes: acoes, sugestoes: sugestoes };
      }

      var nome = TITULOS[p.alvo] || p.alvo;
      var janela = estado.janelas.filter(function (j) { return j.app === p.alvo; }).pop();
      if (!janela) return { fala: [texto('**' + nome + '** não está aberto.')], sugestoes: ['Mostra o currículo', 'Quem é o Marcos?'] };
      if (verbos[2] && janela.estado === verbos[2]) {
        var estados = { minimizar: 'já está com a janela minimizada', maximizar: 'já está com a janela maximizada', restaurar: 'já está no tamanho normal' };
        return { fala: [texto('**' + nome + '** ' + estados[p.operacao] + '.')], sugestoes: sugestoes };
      }
      if (p.operacao === 'fechar') estado.janelas = estado.janelas.filter(function (j) { return j !== janela; });
      else janela.estado = verbos[2];
      return { fala: [texto(verbos[1] + ' **' + nome + '**.')], acoes: [{ tipo: p.operacao, alvo: p.alvo, rotulo: verbos[0] + ' ' + nome }], sugestoes: sugestoes };
    },
    limpar_conversa: function () { return { fala: [], acoes: [{ tipo: 'limpar', rotulo: 'Limpar conversa' }], sugestoes: SUGESTOES }; },
    sem_informacao: function (p) {
      var fala = [texto('Não tenho essa informação nos dados do Marcos.')];
      if (p.assunto === 'telefone') {
        fala.push(texto('Para falar com ele, use o e-mail ' + link(linkDe('email').titulo, linkDe('email').url) + ' ou o ' + link('LinkedIn', linkDe('linkedin').url) + '.'));
      } else {
        fala.push(texto('Sei responder sobre currículo, experiência, habilidades, contato, setup e aplicações.'));
      }
      return { fala: fala, sugestoes: SUGESTOES };
    },
    nao_entendi: function () {
      return {
        fala: [texto('Não entendi.'), texto('Pergunte sobre currículo, experiência, habilidades, contato, setup ou aplicações, ou digite `/ajuda`.')],
        sugestoes: SUGESTOES
      };
    },
    comando_desconhecido: function (p) {
      return { fala: [texto('Não conheço o comando `' + p.comando + '`. Digite `/ajuda` para ver os comandos.')], sugestoes: ['/ajuda'] };
    }
  };

  /* ===================== Conferência: o que a pergunta original permite dizer (ARQUITETURA.md, seção 9.8) ===================== */

  /* Lê a pergunta original com as regras daqui, seja quem for que escolheu as chamadas. null quando não há pergunta. */
  function lerOriginal(contexto) {
    var pergunta = contexto.pergunta;
    if (!pergunta || pergunta.charAt(0) === '/') return null;
    var clausulas = herdarEmpresa(herdarDono(dividir(pergunta.slice(0, LIMITE_TEXTO))));
    var pedidas = lerMensagem(clausulas, contexto);
    var leitura = {
      inteira: pergunta.length <= LIMITE_TEXTO,   // o que passou do limite não foi lido: não dá para confirmar
      clausulas: clausulas,
      palavras: [].concat.apply([], clausulas.map(function (c) { return c.palavras; })),
      termos: pedidas.filter(function (ch) { return ch.ferramenta === 'verificar_habilidade'; }).map(function (ch) { return ch.parametros; }),
      empresas: empresasDasChamadas(pedidas),
      ordem: pedidas.filter(pedeOrdem),
      lugares: pedidas.filter(function (ch) { return ch.ferramenta === 'consultar_curriculo' && !pedeOrdem(ch); }),
      setup: pedidas.slice(0, LIMITE_CHAMADAS).filter(function (ch) { return ch.ferramenta === 'consultar_setup'; }),
      aparelhos: unicos([].concat.apply([], clausulas.map(aparelhosCitados))).map(function (r) { return r.nome; }),
      aparelhoAlheio: clausulas.some(pedeDeAparelhoAlheio)
    };
    if (!podeNegar(leitura, pedidas)) leitura.ordem = leitura.ordem.map(semPremissa);
    return leitura;
  }

  function mesmaTecnologia(a, b) {
    var x = abreviado(a), y = abreviado(b);
    return x === y || (!!habilidadeExata(x) && habilidadeExata(x) === habilidadeExata(y));
  }

  /* Libera o "Não": a mensagem, lida inteira, é uma afirmação só sobre a ordem, sem outra frase nem palavra que qualifique,
     exclua ou acrescente condição. Como no "Sim", a lista é do que pode sobrar; na dúvida a fala sai só com o dado. */
  var FECHA_FRASE = 'ne certo correto confirma confirme verdade isso mesmo msm sim ok obrigado obrigada valeu beleza blz viu hein legal'.split(' ');
  function podeNegar(leitura, pedidas) {
    if (!leitura.inteira || pedidas.length !== 1) return false;
    var frases = leitura.clausulas.map(function (c) {
      var lista = tirar(c.palavras, CORTESIA.concat(CUMPRIMENTO));
      while (lista.length && FECHA_FRASE.indexOf(lista[lista.length - 1].n) >= 0) lista = lista.slice(0, -1);
      while (lista.length && FECHA_FRASE.indexOf(lista[0].n) >= 0) lista = lista.slice(1);
      return lista;
    }).filter(function (lista) { return lista.length; });
    if (frases.length !== 1) return false;
    var empresas = empresasCitadas(clausula(frases[0]));
    var ligacao = LIGACAO.filter(function (p) { return ['algo', 'mesmo', 'msm'].indexOf(p) < 0; });   // "o primeiro emprego mesmo foi na ..."
    var ditas = [];
    return tirar(frases[0], AFIRMA.concat(ATE_A_EMPRESA, ligacao, MARCA_ANTES, MARCA_DEPOIS)).every(function (p) {
      var doNome = ditas.indexOf(p.n) < 0 && empresas.some(function (e) { return e.compacto.indexOf(p.n) >= 0 || e.chaves.join(' ').split(' ').indexOf(p.n) >= 0; });
      ditas.push(p.n);   // o nome vale uma vez: "no rio" mais o nome com "rio" já é outra condição
      return doNome;
    });
  }

  function semPremissa(ch) {
    var parametros = Object.assign({}, ch.parametros);
    delete parametros.premissa;
    return chamada(ch.ferramenta, parametros);
  }

  /* '' libera o "Sim", e só sai quando a pergunta original, lida inteira, é "ele conhece X?" para este termo.
     O parâmetro ressalva entra depois: pode tirar a confirmação, nunca conceder. */
  function ressalvaDoTermo(p, leitura) {
    var pista = p.ressalva || '';
    if (!leitura) return pista || 'neutra';
    var lido = leitura.termos.find(function (x) { return mesmaTecnologia(x.termo, p.termo); });
    var daPergunta = 'neutra';
    if (lido) {
      // a leitura só marca ressalva em termo que dá para confirmar, ou dito junto da empresa
      var conferido = podeConfirmar(lido.termo) || leitura.clausulas.some(function (c) {
        return empresasCitadas(c).length && tecnologiasCitadas(c).some(function (tec) { return mesmaTecnologia(tec, p.termo); });
      });
      daPergunta = lido.ressalva || (conferido && leitura.inteira ? '' : 'neutra');
    } else if (tecnologiasCitadas(clausula(leitura.palavras)).some(function (tec) { return mesmaTecnologia(tec, p.termo); })) {
      daPergunta = ressalvaDe(leitura.palavras, leitura.empresas || [], [normalizar(p.termo)]) || 'neutra';
    }
    return daPergunta && daPergunta !== 'neutra' ? daPergunta : pista || daPergunta;
  }

  /* As chamadas de setup, com o dono que a pergunta nomeia. "aparelhos" escolhe entre os citados, não acrescenta outro. */
  function corrigirSetup(chamadas, leitura) {
    if (!leitura || !chamadas.some(function (ch) { return ch.ferramenta === 'consultar_setup'; })) return chamadas;
    var lidas = leitura.setup.map(function (ch) { return JSON.stringify(ch); });
    var recebidas = chamadas.map(function (ch) { return JSON.stringify(ch); });
    if (lidas.length && lidas.every(function (l) { return recebidas.indexOf(l) >= 0; })) return chamadas;
    var comDono = leitura.setup.some(function (ch) { return ch.parametros.aparelhos || ch.parametros.atributos; });
    return mesclar([].concat.apply([], chamadas.map(function (ch) {
      if (ch.ferramenta !== 'consultar_setup') return [ch];
      var pedidos = ch.parametros.aparelhos || [];
      if (comDono) {
        var escolhidas = leitura.setup.filter(function (l) { return (l.parametros.aparelhos || []).some(function (a) { return pedidos.indexOf(a) >= 0; }); });
        return (escolhidas.length ? escolhidas : leitura.setup).map(function (l) {
          var parametros = Object.assign({}, l.parametros);
          if (escolhidas.length) parametros.aparelhos = l.parametros.aparelhos.filter(function (a) { return pedidos.indexOf(a) >= 0; });
          return chamada(l.ferramenta, parametros);
        });
      }
      if (leitura.setup.length) return [ch];
      if (leitura.aparelhos.length) {
        var citados = pedidos.filter(function (a) { return leitura.aparelhos.indexOf(a) >= 0; });
        var atributos = (ch.parametros.atributos || []).concat(ch.parametros.itens.filter(function (i) { return !!ATRIBUTOS[i]; }));
        var parametros = { itens: ['outros'], aparelhos: citados.length ? citados : leitura.aparelhos };
        if (atributos.length) parametros.atributos = unicos(atributos);
        return [chamada('consultar_setup', parametros)];
      }
      return leitura.aparelhoAlheio ? semInfo('outro') : [ch];
    }))).slice(0, LIMITE_CHAMADAS);
  }

  /* "antes de <empresa>" que chega sem "ordem" viraria a experiência da própria empresa: vale a ordem lida na pergunta. */
  function corrigirOrdem(chamadas, leitura) {
    // "premissa" abre a fala com "Não": só vale a que a pergunta original traz, e só com as travas de podeNegar
    chamadas = chamadas.map(function (ch) {
      if (!ch.parametros.premissa || (leitura && leitura.ordem.some(function (l) { return JSON.stringify(l) === JSON.stringify(ch); }))) return ch;
      return semPremissa(ch);
    });
    if (!leitura || !leitura.ordem.length) return chamadas;
    var lidas = leitura.ordem.concat(leitura.lugares).map(function (ch) { return JSON.stringify(ch); });
    return mesclar([].concat.apply([], chamadas.map(function (ch) {
      var deEmprego = ch.ferramenta === 'consultar_curriculo' && ['experiencia', 'emprego_atual', 'empregos_anteriores'].indexOf(ch.parametros.topico) >= 0;
      return deEmprego && lidas.indexOf(JSON.stringify(ch)) < 0 ? leitura.ordem : [ch];
    }))).slice(0, LIMITE_CHAMADAS);
  }

  function pedeOrdem(ch) { return ch.ferramenta === 'consultar_curriculo' && !!ch.parametros.ordem; }

  /* Empresas citadas junto das habilidades: null sem empresa na conversa, [] quando a citada não está no currículo. */
  function empresasDasChamadas(chamadas) {
    var nomes = chamadas.filter(function (ch) { return ch.ferramenta === 'consultar_curriculo' && ch.parametros.empresa && !pedeOrdem(ch); })
      .map(function (ch) { return normalizar(ch.parametros.empresa); });
    if (!nomes.length) return null;
    return unicos([].concat.apply([], nomes.map(function (n) { return empresasCitadas({ frase: n }); })));
  }

  function falaDoTermo(termo, ressalva, empresas) {
    if (!empresas) return falaHabilidade(termo, ressalva);
    if (!empresas.length) return falaHabilidade(termo, ressalva || 'neutra');
    return [].concat.apply([], empresas.map(function (e) { return falaHabilidadeNaEmpresa(termo, e.exp, ressalva); }));
  }

  /* O chat executa de novo as chamadas de uma resposta quando a lista do GitHub chega, sem repetir a pergunta:
     a lista de chamadas devolvida lembra de qual pergunta saiu. */
  var PERGUNTA_DAS_CHAMADAS = new WeakMap();

  function executar(chamadas, contextoBruto) {
    var contexto = completarContexto(contextoBruto);
    var recebidas = Array.isArray(chamadas) && chamadas.length ? chamadas : [chamada('nao_entendi')];
    contexto.pergunta = contexto.pergunta || PERGUNTA_DAS_CHAMADAS.get(recebidas) || '';
    var leitura = lerOriginal(contexto);
    var validas = juntarImpressoes(corrigirOrdem(corrigirSetup(recebidas.slice(0, LIMITE_CHAMADAS).map(validar), leitura), leitura));
    var empresas = (leitura && leitura.empresas) || empresasDasChamadas(validas);
    var estado = {
      janelas: contexto.janelas.map(function (j) { return { app: j.app, titulo: j.titulo, estado: j.estado, ativa: !!j.ativa }; }),
      leitura: leitura, empresas: empresas
    };
    var resposta = { fala: [], acoes: [], sugestoes: [], chamadas: validas };
    PERGUNTA_DAS_CHAMADAS.set(validas, contexto.pergunta);
    var comEmpresa = [];   // "X na empresa Y?" responde antes de mostrar a experiência
    validas.forEach(function (ch) {
      estado.dito = resposta.fala;
      var r = EXECUTORES[ch.ferramenta](ch.parametros, contexto, estado);
      if (ch.ferramenta === 'verificar_habilidade' && empresas && empresas.length) {
        comEmpresa = comEmpresa.concat(r.fala);
        r.fala = [];
      }
      r.fala = r.fala.filter(function (bloco) {   // duas perguntas sem resposta não repetem o parágrafo
        return pedeOrdem(ch) || !resposta.fala.some(function (dito) { return JSON.stringify(dito) === JSON.stringify(bloco); });
      });
      resposta.fala = resposta.fala.concat(r.fala);
      resposta.acoes = resposta.acoes.concat((r.acoes || []).filter(Boolean));
      resposta.sugestoes = resposta.sugestoes.concat(r.sugestoes || []);
    });
    resposta.fala = comEmpresa.concat(resposta.fala);
    resposta.sugestoes = unicos(resposta.sugestoes).slice(0, 4);
    return resposta;
  }

  function interpretar(textoVisitante, contexto) { return interpretarTexto(textoVisitante, completarContexto(contexto)); }

  /* Para ligar a LLM: trocar só o interpretar daqui (ARQUITETURA.md, seção 16). A pergunta segue junto: é com ela
     que o executar confere o que o interpretador escolheu. */
  function responder(textoVisitante, contexto) {
    return Promise.resolve().then(function () {
      var pergunta = String(textoVisitante == null ? '' : textoVisitante);
      return executar(interpretar(pergunta, contexto), Object.assign({}, contexto, { pergunta: pergunta }));
    }).catch(function (erro) {
      if (raiz.console) raiz.console.error('Cerebro.responder', erro);
      return executar([chamada('nao_entendi')], null);
    });
  }

  function boasVindas() {
    return {
      fala: [
        titulo('Bem-vindo ao Marcos Code'),
        texto('Esta é a página do **' + CV.informacoesPessoais.nome + '**, ' + CV.informacoesPessoais.cargo + '.'),
        texto('Pergunte sobre ele, peça para abrir um app ou digite `/ajuda` para ver os comandos.')
      ],
      acoes: [],
      sugestoes: ['Quem é o Marcos?', 'Mostra o currículo', 'Quais tecnologias ele usa?', 'Me mostra o setup dele', 'Abre o VSCode'],
      chamadas: []
    };
  }

  function falaDeFalha(acao, resultado) {
    var detalhe = resultado && resultado.detalhe ? String(resultado.detalhe).replace(/\.$/, '') : 'algo deu errado ao executar o pedido';
    return [texto('Não consegui fazer isso: ' + detalhe + '.')];
  }

  function textoPuro(t) {
    return String(t).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (tudo, rotulo, url) {
      return url === 'mailto:' + rotulo ? rotulo : rotulo + ' (' + url + ')';
    }).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  }

  function falaEmTexto(fala) {
    return (Array.isArray(fala) ? fala : []).map(function (bloco) {
      if (bloco.tipo === 'lista') return bloco.itens.map(function (i) { return '- ' + textoPuro(i); }).join('\n');
      if (bloco.tipo === 'pares') return bloco.itens.map(function (i) { return textoPuro(i[0]) + ': ' + textoPuro(i[1]); }).join('\n');
      return textoPuro(bloco.texto);
    }).join('\n');
  }

  LISTA_VOCABULARIO = Object.keys(VOCABULARIO).filter(function (p) { return p.length >= 6; });

  raiz.Cerebro = {
    responder: responder, interpretar: interpretar, executar: executar, boasVindas: boasVindas,
    falaDeFalha: falaDeFalha, comandos: comandos, falaEmTexto: falaEmTexto
  };
})(typeof window !== 'undefined' ? window : globalThis);
