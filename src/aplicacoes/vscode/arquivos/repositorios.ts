import type { LeituraDeReadme, Repo } from '@/tipos/github'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../tipos'
import { linkEmMarkdown } from './curriculo'

export function itensDosRepositorios(repos: readonly Repo[]): ItemDaArvore[] {
  return repos.map((repo) => ({
    caminho: `${PASTA_DO_GITHUB}/${repo.nomeArquivo}`,
    nome: repo.nomeArquivo,
    tipo: 'arquivo',
    editor: 'markdown',
    repo: repo.nome
  }))
}

function corpoDoReadme({ ok, markdown }: LeituraDeReadme): string {
  if (markdown.trim()) return markdown
  return ok ? '*O README deste repositório está vazio.*' : '*Este repositório não tem README.*'
}

/** Os fatos do repositório, com o link, e o README logo abaixo. */
export function textoDoRepositorio(repo: Repo, leitura: LeituraDeReadme): string {
  const fatos = [
    repo.linguagem,
    `${repo.estrelas} ${repo.estrelas === 1 ? 'estrela' : 'estrelas'}`,
    repo.fork && '**Fork**',
    repo.arquivado && '**Arquivado**',
    linkEmMarkdown('Ver no GitHub', repo.url)
  ]
  return [`# ${repo.nome}`, repo.descricao, fatos.filter(Boolean).join(' · '), '---', corpoDoReadme(leitura)].filter(Boolean).join('\n\n')
}
