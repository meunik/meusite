import { describe, expect, it } from 'vitest'
import { iconeDaAplicacao } from '@/icones/aplicacoes'
import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'


/** O que a tela e o chat precisam: 'texto', 'texto?' (pode faltar ou ficar vazio); [item] é lista com ao menos um. */
type Formato = string | [Formato] | { [chave: string]: Formato }

const FORMATOS: Record<'curriculo' | 'setup' | 'aplicacoes' | 'trabalhos' | 'pessoal', Formato> = {
  curriculo: {
    informacoesPessoais: { nome: 'texto', sobreNome: 'texto', cargo: 'texto', email: 'texto', foto: 'texto', resumo: 'texto' },
    links: [{ tipo: 'texto', titulo: 'texto', url: 'texto?', icone: 'texto?' }],
    habilidades: [{ categoria: 'texto' }],
    experiencia: [{ cargo: 'texto', empresa: 'texto', periodo: 'texto', descricao: 'texto' }],
    formacao: [{ curso: 'texto', instituicao: 'texto', periodo: 'texto?', status: 'texto?' }],
    projetos: [{ nome: 'texto', descricao: 'texto', url: 'texto?', situacao: 'texto?' }],
    idiomas: [{ idioma: 'texto', nivel: 'texto' }]
  },
  setup: {
    cpu: { nome: 'texto' },
    placaMae: { nome: 'texto' },
    memoriaRam: { quantidade: 'texto' },
    video: { gpu: { nome: 'texto' }, monitores: [{ nome: 'texto' }] },
    armazenamento: [{ tipo: 'texto', capacidade: 'texto' }],
    perifericos: [{ nome: 'texto', categoria: 'texto' }],
    outrosDispositivos: [{ nome: 'texto' }]
  },
  aplicacoes: [{ id: 'texto', nome: 'texto', url: 'texto', icone: 'texto' }],
  trabalhos: [{
    empresa: 'texto',
    projetos: [{ nome: 'texto', icone: 'texto', papel: 'texto', periodo: 'texto', situacao: 'texto?', descricao: 'texto', atuacao: 'texto', tecnologias: ['texto'] }]
  }],
  pessoal: { esposa: 'texto', gato: 'texto', casamento: 'texto', pets: 'texto', filhos: 'texto', familia: 'texto', foto: { endereco: 'texto', descricao: 'texto' } }
}

/** Lista os campos fora do formato, com o caminho de cada um. */
function problemas(valor: unknown, formato: Formato, onde: string): string[] {
  if (typeof formato === 'string') {
    if (formato.endsWith('?')) return valor == null || typeof valor === 'string' ? [] : [`${onde}: esperava um texto`]
    return typeof valor === 'string' && valor.trim() ? [] : [`${onde}: falta o texto`]
  }
  if (Array.isArray(formato)) {
    if (!Array.isArray(valor) || !valor.length) return [`${onde}: esperava uma lista com itens`]
    return valor.flatMap((item, indice) => problemas(item, formato[0], `${onde}[${indice}]`))
  }
  const objeto = (valor ?? {}) as Record<string, unknown>
  return Object.entries(formato).flatMap(([chave, dentro]) => problemas(objeto[chave], dentro, `${onde}.${chave}`))
}

describe('DADOS', () => {
  it.each(['curriculo', 'setup', 'aplicacoes', 'trabalhos', 'pessoal'] as const)('%s tem o formato que a tela e o chat esperam', (nome) => {
    expect(problemas(DADOS[nome], FORMATOS[nome], nome)).toEqual([])
  })

  it('toda aplicação e toda loja abrem por https', () => {
    for (const app of DADOS.aplicacoes) expect(app.url).toMatch(/^https:\/\//)
    for (const { publicacao } of DADOS.curriculo.projetos) if (publicacao) expect(publicacao.url).toMatch(/^https:\/\//)
  })

  it('projeto de trabalho não se repete e não traz endereço nenhum', () => {
    const nomes = DADOS.trabalhos.flatMap(({ projetos }) => projetos.map(({ nome }) => nome))
    expect(new Set(nomes).size).toBe(nomes.length)
    expect(JSON.stringify(DADOS.trabalhos)).not.toMatch(/https?:|www\.|@|smsrio|\d+\.\d+\.\d+\.\d+/i)
  })

  it('github bate com o currículo', () => {
    expect(DADOS.github.usuario).toBe(DADOS.curriculo.informacoesPessoais.arroba)
    expect(DADOS.github.perfil).toBe(DADOS.curriculo.links.find((link) => link.tipo === 'github')?.url)
  })

  it('o modelo padrão existe, e toda aplicação tem a imagem ou o desenho dela', () => {
    expect(DADOS.layoutsImpressao.map((layout) => layout.id)).toContain(DADOS.layoutPadrao)
    for (const app of DADOS.aplicacoes) expect(iconeDaAplicacao(app).icone, app.nome).not.toBe('app:aplicacao')
  })

  it('está congelado até o fundo', () => {
    const conferir = (valor: unknown): void => {
      if (!valor || typeof valor !== 'object') return
      expect(Object.isFrozen(valor)).toBe(true)
      Object.values(valor).forEach(conferir)
    }
    conferir(DADOS)
  })
})

describe('nomeDaTecnologia', () => {
  it.each([
    ['devicon:vuejs', 'Vue.js'],
    ['devicon:html5', 'HTML5/CSS3'],
    ['devicon:vscode', 'VS Code'],
    ['devicon:css3', 'CSS3'],
    ['vscode-icons:file-type-light-json', 'JSON'],
    ['logos:google-play-icon', 'Google Play'],
    ['logos:apple-app-store', 'App Store'],
    ['devicon:lumen', 'Lumen'],
    ['constructor', 'Constructor']
  ])('%s vira %s', (icone, nome) => expect(nomeDaTecnologia(icone)).toBe(nome))
})
