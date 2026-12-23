import type { Component } from 'vue'
import type { IdPainel } from '../tipos'
import PainelExplorador from './explorador/PainelExplorador.vue'
import PainelExtensoes from './extensoes/PainelExtensoes.vue'
import PainelGit from './git/PainelGit.vue'
import PainelPesquisa from './pesquisa/PainelPesquisa.vue'

/** Os painéis da barra lateral. Cada um ocupa a altura do contêiner e rola por dentro. */
export const paineis: Record<IdPainel, Component> = {
  explorador: PainelExplorador,
  pesquisa: PainelPesquisa,
  git: PainelGit,
  extensoes: PainelExtensoes
}
