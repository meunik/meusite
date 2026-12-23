import { abrirSecao } from './registro'

const grupo = abrirSecao('semDados')

/** O que os dados não trazem. A ordem importa: o primeiro que casar responde. */
export const SEM_DADOS: Record<string, string[]> = {
  salario: grupo(
    'salario|salarial|salarios|remuneracao|ganha|ganhar|ganhando|ganhava|recebia|renda|pretensao|cobra|cobrar|rico|dinheiro|patrimonio|valor da hora|valor hora|quanto recebe|quanto ele recebe|faturamento|holerite'
  ).concat(['paga', 'pagam', 'pagava']),
  idade: grupo('idade|nasceu|nascimento|aniversario|velho|jovem|nascido|faz anos|how old'),
  estado_civil: grupo(
    'casado|casada|solteiro|solteira|namora|namorada|namorado|noivo|noiva|esposa|marido|mulher|divorciado|estado civil|relacionamento|casou|married'
  ),
  politica: grupo(
    'votou|vota|votaria|voto|politica|politico|partido|presidente|lula|bolsonaro|esquerdista|direitista|comunista|eleicao|eleicoes'
  ),
  religiao: grupo('religiao|religioso|deus|igreja|catolico|evangelico|ateu|crente|espirita|umbanda'),
  telefone: grupo(
    'telefone|telefones|celular|whatsapp|whats|zap|zapzap|fone de contato|ligar|numero dele|numero do marcos|seu numero|telegram'
  ),
  endereco: grupo('endereco|bairro|cep|rua|logradouro|mora exatamente|apartamento|casa dele'),
  outro: grupo(
    'filho|filhos|filha|filhas|familia|familiar|pai|mae|irmao|irmaos|irma|pais dele|cachorro|gato|pet|cpf|rg|documento|senha|senhas|cartao|conta bancaria|banco dele|pix|doenca|doencas|altura|pesa|peso|time|torce|flamengo|vasco|hobby|hobbies|passatempo|comida|favorito|favorita|favoritos|favoritas|preferido|preferida|prefere|gosta|gostos|curte|signo|gay|hetero|sexualidade|raca|disponivel|disponibilidade|remoto|remota|presencial|hibrido|home office|clt|pj|referencia|referencias|defeito|defeitos|fraqueza|fraquezas|ponto fraco|pontos fracos|pontos fortes|melhor|pior|senior|pleno|junior|senioridade|motivo|demitido|demissao|pediu demissao|preco|custou|custa|custo|pagou|gastou|nacionalidade|apelido|premio|premios|gabinete|webcam|impressora|roteador|cooler|water cooler|fonte do pc|sistema operacional|chefe|gestor|colegas|desafio|dificil|dificuldade|jornada|horario|carga horaria|ferias|beneficios|procurando emprego|procura emprego|procurando trabalho|procura trabalho|procurando vaga|buscando emprego|buscando vaga|buscando trabalho|mudar de emprego|trocar de emprego|aberto a propostas|aberto a oportunidades|oportunidades'
  ).concat(['cnpj'])
}
