import { DADOS } from '@/dados'
import { normalizar } from '../texto/normalizar'
import { abrirSecao } from './registro'
import { SEM_DADOS } from './semDados'

const grupo = abrirSecao('pessoal')
const esposa = normalizar(DADOS.pessoal.esposa)

export const CASAMENTO = SEM_DADOS.estado_civil.concat(
  grupo('casados|casamento|casar|namorando|conjuge|viuvo|wife|girlfriend'),
  // com z ou com s
  [...new Set([esposa, esposa.replace('z', 's')])].flatMap(grupo)
)
export const FILHOS = grupo('filho|filhos|filha|filhas|kids|children').concat('tem crianca', 'tem criancas')
export const PETS = grupo(
  'gato|gatos|gata|gatas|gatinho|cachorro|cachorros|cachorra|pet|pets|animal|animais|bicho|bichos|bichinho|estimacao|felino|hamster|papagaio|coelho|passaro'
)

/** O nome do gato é também o de um projeto: sozinho, não quer dizer que se fala do gato. */
export const GATO = grupo(normalizar(DADOS.pessoal.gato))
export const DO_GATO = 'quem|idade|quantos anos|raca|pesa|peso|gordo|gordinho|fofo|preto'.split('|')

export const NOME_PESSOAL = ['nome', 'chama', 'chamam']
/** O que se pergunta da esposa ou do gato e os dados não trazem: idade, raça, profissão, data. */
export const DETALHE_PESSOAL =
  'idade|anos|quando|onde|quanto tempo|desde|raca|pesa|peso|trabalha|trabalhou|profissao|faz|mora|conheceu|com um|com uma'.split('|')
