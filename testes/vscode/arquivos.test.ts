import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { achatar } from '@/aplicacoes/vscode/arquivos/arvore'
import { useArquivosStore } from '@/aplicacoes/vscode/stores/arquivos'
import { useEditorStore } from '@/aplicacoes/vscode/stores/editor'
import { useGithubStore } from '@/stores/github'
import type { Repo } from '@/tipos/github'

const repo = (nome: string, extra: Partial<Repo> = {}): Repo => ({
  nome, descricao: 'Uma descrição', linguagem: 'Vue', extensao: 'vue', nomeArquivo: `${nome}.vue`, url: `https://github.com/meunik/${nome}`,
  estrelas: 1, forks: 0, atualizadoEm: null, arquivado: false, fork: false, ...extra
})

beforeEach(() => setActivePinia(createPinia()))

describe('árvore', () => {
  it('tem os arquivos pedidos, em vários níveis, com pastas antes de arquivos', () => {
    const { arvore, achar } = useArquivosStore()
    for (const caminho of ['README.md', 'Setup.json', 'Profissional/Curriculo.md', 'package.json', 'public/index.html', 'src/components/layout/Header.vue']) {
      expect(achar(caminho)?.tipo, caminho).toBe('arquivo')
    }
    expect(achar('Profissional/GitHub')?.tipo).toBe('pasta')
    expect(arvore.map(({ nome }) => nome)).toEqual(['Arquivos', 'Profissional', 'public', 'src', 'package.json', 'README.md', 'Setup.json'])
  })

  it('mostra só o que está em pasta aberta', () => {
    const arquivos = useArquivosStore()
    const visiveis = () => achatar(arquivos.arvore, arquivos.abertas).map(({ item }) => item.caminho)
    expect(visiveis()).toContain('Profissional/Curriculo.md')
    expect(visiveis()).not.toContain('src/main.ts')
    arquivos.recolherTodas()
    expect(visiveis()).toHaveLength(arquivos.arvore.length)
    arquivos.alternar('src')
    expect(visiveis()).toContain('src/main.ts')
    arquivos.expandirTodas()
    expect(visiveis()).toEqual(arquivos.todos.map(({ caminho }) => caminho))
  })

  it('revelar abre as pastas até o arquivo', () => {
    const arquivos = useArquivosStore()
    arquivos.recolherTodas()
    arquivos.revelar('src/components/layout/Header.vue')
    expect([...arquivos.abertas]).toEqual(['src', 'src/components', 'src/components/layout'])
    expect(arquivos.selecionado).toBe('src/components/layout/Header.vue')
    arquivos.revelar('extensao:qr')
    expect(arquivos.selecionado).toBeNull()
  })
})

describe('abrir', () => {
  it('abre uma aba e não duplica; pasta e caminho inventado não abrem', () => {
    const arquivos = useArquivosStore()
    const editor = useEditorStore()
    expect(arquivos.abrirArquivo('src/main.ts')).toBe(true)
    expect(arquivos.abrirArquivo('SRC/main.ts')).toBe(true)
    expect(editor.abas).toHaveLength(1)
    expect(editor.ativa).toBe('src/main.ts')
    expect(arquivos.abrirArquivo('src')).toBe(false)
    expect(arquivos.abrirArquivo('__proto__')).toBe(false)
  })
})

describe('criar pasta', () => {
  it.each([
    ['', 'Escreva'], ['   ', 'Escreva'], ['a/b', 'barra'], ['a\\b', 'barra'], ['x'.repeat(61), '60'], ['..', 'permitido'],
    ['extensao:qr', 'permitido'], ['boas-vindas', 'permitido'], ['readme.MD', 'Já existe'], ['SRC', 'Já existe']
  ])('recusa %j', (nome, motivo) => {
    const arquivos = useArquivosStore()
    const antes = arquivos.todos.length
    const resultado = arquivos.criarPasta(nome)
    expect(resultado.ok).toBe(false)
    expect(resultado.motivo).toContain(motivo)
    expect(arquivos.todos).toHaveLength(antes)
  })

  it('entra na pasta selecionada, que se abre, e vira o destino; não abre aba', () => {
    const arquivos = useArquivosStore()
    arquivos.recolherTodas()
    arquivos.selecionado = 'src/composables'
    expect(arquivos.criarPasta(` ${'x'.repeat(60)} `)).toEqual({ ok: true })
    expect(arquivos.abertas.has('src') && arquivos.abertas.has('src/composables')).toBe(true)
    expect(arquivos.destino).toBe(`src/composables/${'x'.repeat(60)}`)
    arquivos.selecionado = null
    expect(arquivos.criarPasta('rascunhos').ok).toBe(true)
    expect(arquivos.achar('rascunhos')?.tipo).toBe('pasta')
    expect(useEditorStore().abas).toHaveLength(0)
  })
})

describe('conteúdo', () => {
  it('guarda o que foi digitado e só nos arquivos editáveis', async () => {
    const arquivos = useArquivosStore()
    const original = await arquivos.conteudo('src/main.ts')
    arquivos.definirConteudo('src/main.ts', 'mudei')
    arquivos.definirConteudo('README.md', 'mudei')
    arquivos.definirConteudo('nao-existe', 'mudei')
    expect(await arquivos.conteudo('src/main.ts')).toBe('mudei')
    expect(await arquivos.conteudo('README.md')).not.toBe('mudei')
    expect(arquivos.alteracoes).toEqual([{ caminho: 'src/main.ts', tipo: 'M' }])
    arquivos.definirConteudo('src/main.ts', original)
    expect(arquivos.alteracoes).toEqual([])
  })

  it('repositório entra na pasta GitHub e traz fatos e README', async () => {
    const arquivos = useArquivosStore()
    const github = useGithubStore()
    github.itens = [repo('zeta', { fork: true }), repo('Alfa')]
    expect(arquivos.achar('Profissional/GitHub')?.filhos?.map(({ nome }) => nome)).toEqual(['Alfa.vue', 'zeta.vue'])
    vi.spyOn(github, 'buscarReadme').mockResolvedValueOnce({ ok: true, markdown: '# Leia' }).mockResolvedValueOnce({ ok: false, markdown: '', ausente: true })
      .mockResolvedValueOnce({ ok: false, markdown: '' })
    const texto = await arquivos.conteudo('Profissional/GitHub/zeta.vue')
    for (const parte of ['# zeta', 'Uma descrição', '1 estrela', 'Fork', '(https://github.com/meunik/zeta)', '# Leia']) expect(texto).toContain(parte)
    const semReadme = await arquivos.conteudo('Profissional/GitHub/Alfa.vue')
    expect(semReadme).toContain('não tem README')
    expect(semReadme).not.toContain('Fork')
    // O GitHub não respondeu: rejeita, e o editor oferece tentar de novo.
    await expect(arquivos.conteudo('Profissional/GitHub/Alfa.vue')).rejects.toThrow()
  })
})
