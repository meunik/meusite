import { abrirSecao } from './registro'
import { SEM_DADOS } from './semDados'

const grupo = abrirSecao('pessoal')

export const CASAMENTO = SEM_DADOS.estado_civil.concat(
  grupo('casados|casamento|casar|namorando|conjuge|viuvo|wife|girlfriend')
)
export const FILHOS = grupo('filho|filhos|filha|filhas|kids|children').concat('tem crianca', 'tem criancas')
export const PETS = grupo(
  'gato|gatos|gata|gatas|gatinho|cachorro|cachorros|cachorra|pet|pets|animal|animais|bicho|bichos|bichinho|estimacao|felino|hamster|papagaio|coelho|passaro'
)

/** O que se pergunta da esposa ou do gato e os dados não trazem: nome, idade, raça, profissão, data. */
export const DETALHE_PESSOAL =
  'nome|chama|quem|idade|anos|quando|onde|como|quanto tempo|desde|raca|pesa|peso|trabalha|trabalhou|profissao|faz|mora|conheceu|casado com|casou com|namora com'.split('|')
