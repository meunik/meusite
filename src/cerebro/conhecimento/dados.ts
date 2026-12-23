import { DADOS } from '@/dados'

export const CV = DADOS.curriculo

const setup = DADOS.setup

/** O setup sem campo faltando: o que os dados não trazem vira texto vazio, e a fala diz que não consta. */
export const PC = {
  cpu: { nome: setup.cpu?.nome ?? '' },
  placaMae: { nome: setup.placaMae?.nome ?? '', socket: setup.placaMae?.socket ?? '' },
  memoriaRam: { quantidade: setup.memoriaRam?.quantidade ?? '', detalhes: setup.memoriaRam?.detalhes ?? '' },
  video: {
    gpu: { nome: setup.video?.gpu?.nome ?? '', fabricante: setup.video?.gpu?.fabricante ?? '' },
    monitores: setup.video?.monitores ?? []
  },
  armazenamento: (setup.armazenamento ?? []).map((disco) => ({
    tipo: disco.tipo,
    modelo: disco.modelo ?? '',
    capacidade: disco.capacidade
  })),
  perifericos: (setup.perifericos ?? []).map((p) => ({ ...p, categoria: p.categoria ?? '' })),
  outrosDispositivos: (setup.outrosDispositivos ?? []).map((o) => ({ nome: o.nome, tipo: o.tipo ?? '', detalhes: o.detalhes ?? '' }))
}
