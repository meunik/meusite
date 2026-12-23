import { abrirSecao } from './registro'

const grupo = abrirSecao('assuntos')

export const IDIOMAS = grupo('idioma|idiomas|ingles|portugues|bilingue|fluente|lingua|linguas|english|speak')

export const OUTRAS_LINGUAS = grupo('espanhol|frances|alemao|italiano|japones|chines|mandarim|coreano|russo|arabe|libras')

export const ESTUDOS_AUSENTES = grupo('mestrado|doutorado|mba|pos graduacao|certificacao|certificacoes|certificado|certificados|bootcamp')

export const TOPICOS: [topico: string, expressoes: string[]][] = [
  [
    'emprego_atual',
    grupo(
      'trabalha hoje|trabalha atualmente|trabalha agora|onde ele trabalha|onde trabalha|onde voce trabalha|onde o marcos trabalha|onde marcos trabalha|trabalha onde|onde esta trabalhando|onde ele esta trabalhando|esta trabalhando|emprego atual|empresa atual|trabalho atual|cargo atual|atual emprego|atualmente|qual empresa ele trabalha|que empresa ele trabalha|esta empregado|desempregado|ele trabalha|he work|he works'
    )
  ],
  ['empregos_anteriores', grupo('anterior|anteriores|antigo|antigos|antes|passado|passados|ex empregos|ja trabalhou|trabalhava')],
  [
    'formacao',
    grupo(
      'formacao|formacoes|formado|formou|forma|faculdade|universidade|graduacao|graduado|curso|cursos|cursou|cursa|estudou|estuda|estudo|estudos|diploma|escolaridade|academica|academico|ensino superior'
    )
  ],
  [
    'contato',
    grupo(
      'contato|contatos|contatar|email|emails|linkedin|instagram|insta|rede social|redes sociais|redes|falo com|falar com|contratar|contrato|contrata|contratacao|chamar ele|mensagem|proposta|entrevista|vaga|entrar em contato'
    )
  ],
  [
    'projetos',
    grupo('projeto|projetos|portfolio|portifolio|site|sites|extensao|extensoes|tema do vscode|tema para vscode|tema pro vscode')
  ],
  ['cidade', grupo('mora|morando|moras|cidade|reside|residencia|vive|localizacao|localizado|de onde|carioca|onde ele fica')],
  [
    'habilidades',
    grupo(
      'habilidade|habilidades|tecnologia|tecnologias|stack|stacks|skill|skills|linguagem|linguagens|ferramenta|ferramentas|framework|frameworks|conhecimento|conhecimentos|competencia|competencias|que ele sabe|que ele manja|que ele domina|com o que ele trabalha|trabalha com o que|programacao|banco de dados|bancos de dados|sql|tecs|techs'
    )
  ],
  ['resumo', grupo('resumo|resume|resuma|resumidamente|perfil')],
  [
    'experiencia',
    grupo(
      'estagio|estagiario|experiencia|experiencias|emprego|empregos|trabalho|trabalhos|carreira|historico|trajetoria|empresa|empresas|trabalhou|profissional|profissionalmente'
    )
  ],
  [
    'quem',
    grupo(
      'sobre ele|sobre o marcos|sobre marcos|sobre voce|fale dele|fala dele|fale do marcos|fala do marcos|nome dele|nome completo|nome do marcos|cargo|profissao|que ele faz|que o marcos faz|que marcos faz|faz da vida|apresenta|apresente|biografia|bio|conhecer o marcos|conhecer ele|desenvolvedor|programador|who is'
    )
  ]
]

/** Amplo demais para dizer "não consta": quem responde é a lista de habilidades. */
export const ASSUNTO_AMPLO = grupo(
  'banco de dados|bancos de dados|sql|programacao|tecnologia|tecnologias|linguagem|linguagens|framework|frameworks'
)

export const COMO_TRABALHA = grupo(
  'claude code|claude|ia|inteligencia artificial|editor|ide|vscode|como ele trabalha|como ele programa|como trabalha|como programa|como o marcos trabalha|como o marcos programa|jeito de programar|fluxo de trabalho'
)

export const REPOS = grupo('repositorio|repositorios|repo|repos|github|codigo fonte|opensource|codigo aberto|codigos')

export const APLICACOES = grupo('aplicacao|aplicacoes|aplicativo|aplicativos|app|apps|no ar|servico|servicos')

export const QUEM = grupo('marcos|ele|dele|cara|dono|autor|criou|fez|rapaz|pessoa|dev|desenvolvedor|programador|site|pagina|moco')
