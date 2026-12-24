import type { DefinicaoDePele } from '@/tipos/sistema'

type Bloqueio = DefinicaoDePele['bloqueio']

/**
 * A mesma tela em cinco arranjos: muda a posição das partes, nunca os componentes.
 * Em tela estreita os três primeiros viram uma coluna só, ao centro; os dois últimos, das peles de celular, são sempre assim.
 */
export const ARRANJOS: Record<Bloqueio['relogio'], { tela: string; relogio: string; perfil: string; dica: string }> = {
  'grande-embaixo': {
    tela: 'md:grid md:grid-cols-[1fr_auto] md:grid-rows-[1fr_auto] md:items-end md:px-20 md:py-16',
    relogio: 'text-[4.5rem] font-light md:row-start-2 md:text-left md:text-[7rem]',
    perfil: 'md:col-span-2 md:row-start-1 md:self-center',
    dica: 'md:row-start-2 md:pb-3'
  },
  'grande-topo': {
    tela: 'md:py-[4vh]',
    relogio: 'text-[4.5rem] font-light md:text-[min(7.5rem,14vh)]',
    perfil: 'md:mb-0',
    dica: ''
  },
  'discreto-topo': {
    tela: 'md:py-8',
    relogio: 'text-medio font-semibold',
    perfil: '',
    dica: ''
  },
  'pequeno-topo': {
    tela: 'pt-[9vh] [@media(height<560px)]:gap-2 [@media(height<560px)]:py-4',
    relogio: 'text-[3.5rem] font-normal [&>span]:mt-2 [&>span]:text-corpo',
    perfil: '',
    dica: ''
  },
  'data-antes': {
    tela: '[@media(height<560px)]:gap-2 [@media(height<560px)]:py-4',
    relogio: 'flex flex-col-reverse gap-1 text-[4.75rem] font-semibold [&>span]:mt-0 [&>span]:font-semibold',
    perfil: '',
    dica: ''
  }
}

/** Como a tela vai embora. A raiz sempre anima a duração inteira: é o fim dela que encerra a passagem.
 * O conteúdo some na primeira metade, antes de a área de trabalho aparecer. */
export const SAIDAS: Record<Bloqueio['saida'] | 'so-opacidade', { tela: string; conteudo: string }> = {
  subir: { tela: 'opacity-0', conteudo: '-translate-y-1/4 opacity-0' },
  esmaecer: { tela: 'opacity-0', conteudo: 'scale-110 opacity-0' },
  'subir-inteira': { tela: '-translate-y-full', conteudo: '' },
  'so-opacidade': { tela: 'opacity-0', conteudo: '' }
}
