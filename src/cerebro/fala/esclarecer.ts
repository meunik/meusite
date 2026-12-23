import type { Parametros } from '../tipos'
import type { SobreO } from '../catalogo/conversa'
import { DADOS } from '@/dados'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { SUGESTOES } from './blocos'
import { perguntaSobreEmprego } from '../texto/porExtenso'

interface Esclarecimento {
  pergunta: string
  /** Frases completas: clicar em uma delas não depende de contexto nenhum. */
  opcoes: () => string[]
}

const PERGUNTAS: Record<SobreO, Esclarecimento> = {
  emprego: { pergunta: 'De qual emprego você está falando?', opcoes: () => CV.experiencia.map((e) => perguntaSobreEmprego('', [nomeCurto(e)])) },
  tecnologia: {
    pergunta: 'De qual tecnologia você está falando?',
    opcoes: () => ['Quais tecnologias ele usa?', ...CV.habilidades.map((cat) => `Ele sabe ${cat.itens[0].nome}?`)]
  },
  setup: { pergunta: 'De qual peça ou aparelho você está falando?', opcoes: () => ['Me mostra o setup dele', 'Quais monitores ele tem?', 'Qual o processador dele?'] },
  projeto: { pergunta: 'De qual projeto você está falando?', opcoes: () => CV.projetos.map((p) => `Me fala do projeto ${p.nome}`) },
  aplicacao: { pergunta: 'Qual aplicação?', opcoes: () => DADOS.aplicacoes.map((a) => `Abre o ${a.nome}`) },
  janela: { pergunta: 'O que você quer abrir?', opcoes: () => ['Abre o currículo', 'Abre o VSCode', 'Abre o setup', 'Abre as fotos'] },
  impressao: { pergunta: 'Por aqui só dá para imprimir o currículo. Quer abrir a impressão dele?', opcoes: () => ['Imprime o currículo', 'Mostra o currículo'] },
  tema: { pergunta: 'Para qual tema você quer mudar?', opcoes: () => ['Quais temas existem?', 'Muda pro tema claro', 'Muda pro tema escuro'] },
  formacao: { pergunta: 'De qual curso você está falando?', opcoes: () => ['Qual a formação dele?', 'Mostra o currículo'] },
  idioma: { pergunta: 'De qual idioma você está falando?', opcoes: () => ['Quais idiomas ele fala?', 'Mostra o currículo'] },
  geral: { pergunta: 'Do que você está falando?', opcoes: () => SUGESTOES }
}

export function esclarecimento(p: Parametros): { pergunta: string; opcoes: string[] } {
  const { pergunta, opcoes } = PERGUNTAS[p.sobre ?? 'geral']
  const doEmprego = p.sobre === 'emprego' && p.topico
  return {
    pergunta,
    opcoes: (doEmprego ? CV.experiencia.map((e) => perguntaSobreEmprego(p.topico ?? '', [nomeCurto(e)])) : opcoes()).slice(0, 4)
  }
}
