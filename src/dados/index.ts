import type { AplicacaoPublicada, Curriculo, Dados, Setup, TrabalhosDaEmpresa, VidaPessoal } from '@/tipos/dominio'
import { FOTOS } from './fotos'
import curriculo from './json/curriculo.json'
import setup from './json/setup.json'
import aplicacoes from './json/aplicacoes.json'
import trabalhos from './json/trabalhos.json'
import pessoal from './json/pessoal.json'
import fotoDaFamilia from './imagens/esposa-e-gato.webp'

/**
 * A única fonte de fatos sobre o Marcos. Para mudar um fato, edite o JSON dele em `json/`
 * e rode `npm run test`.
 */

/** Congela até o fundo: ninguém muda um fato em tempo de execução. */
function congelar<T>(valor: T): T {
  if (valor && typeof valor === 'object') {
    Object.values(valor).forEach(congelar)
    Object.freeze(valor)
  }
  return valor
}

export const DADOS: Dados = congelar({
  curriculo: curriculo satisfies Curriculo,
  setup: setup satisfies Setup,
  aplicacoes: aplicacoes satisfies AplicacaoPublicada[],
  trabalhos: trabalhos satisfies TrabalhosDaEmpresa[],
  pessoal: { ...pessoal, foto: { ...pessoal.foto, endereco: fotoDaFamilia } } satisfies VidaPessoal,

  layoutsImpressao: [
    { id: 'classico', nome: 'Clássico', descricao: 'Uma coluna, tipografia sóbria, compatível com ATS.' },
    { id: 'compacto', nome: 'Compacto', descricao: 'Uma coluna com espaçamento reduzido: cabe mais em uma página.' },
    { id: 'duas-colunas', nome: 'Duas colunas', descricao: 'Barra lateral com contato, habilidades, formação e idiomas.' },
    { id: 'timeline', nome: 'Linha do tempo', descricao: 'Experiência em linha do tempo vertical com marcadores.' },
    { id: 'moderno', nome: 'Moderno', descricao: 'Cabeçalho com faixa de cor e títulos de seção destacados.' },
    { id: 'minimalista', nome: 'Minimalista', descricao: 'Serifado, bastante respiro e fios finos.' }
  ],
  layoutPadrao: 'classico',

  secoesCurriculo: [
    { id: 'resumo', nome: 'Resumo' },
    { id: 'habilidades', nome: 'Habilidades' },
    { id: 'experiencia', nome: 'Experiência' },
    { id: 'formacao', nome: 'Formação' },
    { id: 'projetos', nome: 'Projetos' },
    { id: 'idiomas', nome: 'Idiomas' }
  ],

  github: { usuario: 'meunik', perfil: 'https://github.com/meunik' },
  fotos: FOTOS,

  // Única informação que não vem dos JSON: está no pedido do Marcos (DEMANDA.md da fase 1).
  notas: {
    comoTrabalha: 'Hoje o Marcos programa principalmente com o Claude Code e usa o VSCode como apoio, para ver o código e fazer pequenos ajustes.'
  }
})
