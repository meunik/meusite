import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import { FERRAMENTAS } from '@/cerebro/catalogo'
import { fundos } from '@/sistema/fundos'
import { temas } from '@/sistema/temas'
import { FERRAMENTAS_DE_CONVERSA } from '@/cerebro/catalogo/conversa'
import { Cerebro, abrir, app, c, cv, falar, hab, janelas, semHtml, semRotulo } from './apoio'
import { ROTEIRO, VARIACOES, VISITANTES } from './frases'

/** O texto de todos os arquivos do cérebro. */
const FONTES = import.meta.glob<string>('../../src/cerebro/**/*.ts', { query: '?raw', import: 'default', eager: true })

it('CA-22 minimiza só o vscode, fecha só as fotos', async () => {
  const contexto = janelas('vscode', 'fotos')
  assert.deepEqual(semRotulo((await falar('minimiza o vscode', contexto)).acoes), [{ tipo: 'minimizar', alvo: 'vscode' }])
  assert.deepEqual(semRotulo((await falar('fecha as fotos', contexto)).acoes), [{ tipo: 'fechar', alvo: 'fotos' }])
})

it('CA-23 app que não está aberto', async () => {
  const r = await falar('fecha as fotos', janelas('vscode'))
  assert.deepEqual(r.chamadas, [c('controlar_janela', { operacao: 'fechar', alvo: 'fotos' })])
  assert.match(r.texto, /não está aberto/)
  assert.equal(r.acoes.length, 0)
})

it('todas as janelas poupam o chat; sem outra janela, nada muda', async () => {
  assert.deepEqual(semRotulo((await falar('fecha tudo', janelas('vscode'))).acoes), [
    { tipo: 'fechar', alvo: 'todas', exceto: 'marcos-code' }
  ])
  assert.equal((await falar('fecha tudo', janelas())).acoes.length, 0)
})

it('abre e maximiza na mesma frase', async () => {
  assert.deepEqual(semRotulo((await falar('abre e maximiza o vscode')).acoes), [abrir('vscode'), { tipo: 'maximizar', alvo: 'vscode' }])
})

it('CA-25 tema que não existe', async () => {
  const r = await falar('coloca o tema matrix', {
    tema: 'seilaColor',
    temas: [
      { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
      { id: 'light', nome: 'Light', tipo: 'claro' },
      { id: 'dracula', nome: 'Dracula', tipo: 'escuro' }
    ]
  })
  assert.equal(r.acoes.length, 0)
  for (const nome of ['Matrix', 'SeilaColor', 'Light', 'Dracula']) assert.ok(r.texto.includes(nome), nome)
})

it('cada tema do site atende pelo nome', async () => {
  const pedidos = [['muda pro solarized light', 'solarized'], ['quero o tema dracula', 'dracula'], ['muda pro tema light', 'light']]
  for (const [frase, id] of pedidos) {
    assert.deepEqual(semRotulo((await falar(frase, { tema: 'seilaColor', temas: [...temas] })).acoes), [{ tipo: 'tema', id }], frase)
  }
})

it('o fundo troca sozinho, sem mexer na cor', async () => {
  const pedidos: [frase: string, id: string, emUso: string][] = [
    ['coloca o tema liquid glass', 'liquidGlass', 'solido'], ['ativa o liquid glass', 'liquidGlass', 'solido'], ['liquid glass', 'liquidGlass', 'solido'],
    ['/tema liquid glass', 'liquidGlass', 'solido'], ['deixa as janelas transparentes', 'transparente', 'solido'], ['coloca um fundo de vidro', 'liquidGlass', 'solido'],
    ['tira o liquid glass', 'solido', 'liquidGlass'], ['tira o efeito de vidro', 'solido', 'liquidGlass'], ['volta pro fundo sólido', 'solido', 'liquidGlass']
  ]
  for (const [frase, id, fundo] of pedidos) {
    assert.deepEqual(semRotulo((await falar(frase, { tema: 'dracula', temas: [...temas], fundo, fundos: [...fundos] })).acoes), [{ tipo: 'fundo', id }], frase)
  }
  assert.equal((await falar('ativa o liquid glass', { fundo: 'liquidGlass' })).acoes.length, 0)
})

it('cada fundo do site atende pelo nome', async () => {
  for (const { id, nome } of fundos.filter((f) => f.vidro)) {
    for (const frase of [nome, `ativa o ${nome}`, `muda pro fundo ${nome}`, `/tema ${nome}`]) {
      assert.deepEqual(semRotulo((await falar(frase, { fundo: 'solido', fundos: [...fundos] })).acoes), [{ tipo: 'fundo', id }], frase)
    }
  }
})

it('tirar o vidro só da barra deixa as janelas de vidro', async () => {
  for (const frase of ['tira o liquid glass da barra', 'tira o vidro da barra de tarefas', 'deixa a barra de tarefas sem transparência']) {
    assert.deepEqual(semRotulo((await falar(frase, { fundo: 'liquidGlass', fundos: [...fundos] })).acoes), [{ tipo: 'fundo', id: 'janelasDeVidro' }], frase)
  }
})

it('cor e fundo no mesmo pedido', async () => {
  for (const [frase, id] of [['coloca o tema dracula com liquid glass', 'dracula'], ['muda pro tema claro com fundo de vidro', 'light']]) {
    const { acoes } = await falar(frase, { tema: 'seilaColor', temas: [...temas] })
    assert.deepEqual(semRotulo(acoes), [{ tipo: 'tema', id }, { tipo: 'fundo', id: 'liquidGlass' }], frase)
  }
})

it('"volta pro de antes" também desfaz o fundo', async () => {
  const { memoria } = await falar('ativa o liquid glass', { fundo: 'solido' })
  assert.deepEqual(semRotulo((await falar('volta pro de antes', { fundo: 'liquidGlass', memoria })).acoes), [{ tipo: 'fundo', id: 'solido' }])
})

it('vidro e sólido em outro assunto não trocam o fundo', async () => {
  for (const frase of ['ele tem conhecimento sólido em php?', 'o gabinete dele é de vidro?', 'ele usa liquid glass?', 'o que é liquid glass?', 'ele é transparente com o cliente?', 'quero alguém transparente']) {
    assert.deepEqual((await falar(frase, { fundos: [...fundos] })).acoes, [], frase)
  }
})

it('tema já em uso não gera ação', async () => {
  assert.equal((await falar('muda pro tema claro', { tema: 'light' })).acoes.length, 0)
})

it('CA-27 impressão sem modelo usa o padrão', async () => {
  const r = await falar('imprime o currículo')
  assert.deepEqual(semRotulo(r.acoes), [abrir('impressao', { layout: DADOS.layoutPadrao, ocultar: [] })])
})

it('CA-29 /ajuda lista todos os comandos', async () => {
  const { texto } = await falar('/ajuda')
  const esperados = '/ajuda /curriculo /setup /fotos /vscode /projetos /imprimir /repos /arquivos /contato /tema /config /sobre /limpar'.split(' ')
  assert.deepEqual(
    Cerebro.comandos().map((x) => x.comando),
    esperados
  )
  for (const comando of esperados) assert.ok(texto.includes(comando), comando)
})

it('CA-30 comandos de barra', async () => {
  const mapa = {
    '/curriculo': c('mostrar_curriculo'),
    '/setup': c('mostrar_setup'),
    '/fotos': app('fotos'),
    '/vscode': app('vscode'),
    '/projetos': app('projetos'),
    '/imprimir': c('imprimir_curriculo'),
    '/imprimir moderno': c('imprimir_curriculo', { layout: 'moderno' }),
    '/repos': c('listar_repositorios'),
    '/arquivos': c('listar_arquivos'),
    '/contato': cv('contato'),
    '/tema': c('trocar_tema'),
    '/tema light': c('trocar_tema', { tema: 'light' }),
    '/config': app('configuracoes'),
    '/sobre': c('sobre_assistente')
  }
  for (const [comando, esperada] of Object.entries(mapa)) assert.deepEqual((await falar(comando)).chamadas, [esperada], comando)
})

it('CA-31 /limpar', async () => {
  const r = await falar('/limpar')
  assert.deepEqual(r.fala, [])
  assert.deepEqual(semRotulo(r.acoes), [{ tipo: 'limpar' }])
})

it('CA-32 comando desconhecido', async () => {
  const r = await falar('/xyz')
  assert.deepEqual(r.chamadas, [c('comando_desconhecido', { comando: '/xyz' })])
  assert.ok(r.texto.includes('/xyz') && r.texto.includes('/ajuda'))
  semHtml(await falar('/<img src=x>'))
})

it('CA-34 texto sem sentido', async () => {
  const r = await falar('asdfgh')
  assert.deepEqual(r.chamadas, [c('nao_entendi')])
  assert.match(r.texto, /Não entendi/)
  assert.equal(r.acoes.length, 0)
  assert.ok(r.sugestoes.length)
})

it('CA-74 você é uma IA?', async () => {
  const r = await falar('você é uma IA?')
  assert.deepEqual(r.chamadas, [c('sobre_assistente')])
  assert.match(r.texto, /Não sou o Marcos/)
  assert.doesNotMatch(r.texto, /LLM|modelo de linguagem|Claude/)
})

it('repositórios: com lista, sem lista', async () => {
  const itens = Array.from({ length: 10 }, (_, i) => ({ nome: `repo-${i}`, url: `https://github.com/meunik/repo-${i}`, linguagem: 'PHP' }))
  const cheia = await falar('quais repositórios ele tem?', { repositorios: { estado: 'ok', itens, erro: null } })
  assert.ok(cheia.texto.includes('10') && cheia.texto.includes('repo-7') && !cheia.texto.includes('repo-8'))
  assert.ok((await falar('quais repositórios ele tem?')).texto.includes(DADOS.github.perfil))
})

/** Contrato */
it('exemplos do catálogo voltam para a própria ferramenta', () => {
  // os exemplos das ferramentas da conversa dependem do que foi dito antes: estão em memoria.test.ts
  const daConversa = FERRAMENTAS_DE_CONVERSA.map((f) => f.nome)
  for (const f of FERRAMENTAS) {
    assert.ok(f.exemplos.length >= 2, f.nome)
    if (daConversa.includes(f.nome)) continue
    for (const e of f.exemplos) assert.deepEqual(Cerebro.interpretar(e.frase), [c(f.nome, e.parametros)], e.frase)
  }
})

it('toda sugestão oferecida é entendida', async () => {
  const frases = [...ROTEIRO.map((l) => l[1]), '/ajuda', '/tema', '/sobre', 'asdfgh', '/xyz']
  const sugestoes = new Set(Cerebro.boasVindas().sugestoes)
  for (const frase of frases) (await falar(frase)).sugestoes.forEach((s) => sugestoes.add(s))
  for (const s of sugestoes) {
    assert.ok(!['nao_entendi', 'sem_informacao', 'comando_desconhecido'].includes(Cerebro.interpretar(s)[0].ferramenta), s)
  }
})

it('boas-vindas com 3 a 5 sugestões', () => {
  const r = Cerebro.boasVindas()
  assert.ok(r.sugestoes.length >= 3 && r.sugestoes.length <= 5)
  assert.ok(Cerebro.falaEmTexto(r.fala).includes('Marcos Paulo'))
})

it('responder nunca rejeita', async () => {
  for (const frase of ['', '   ', null, undefined, 42, {}, 'a'.repeat(5000), '???', '/']) {
    for (const contexto of [undefined, null, {}, { janelas: null, temas: 'x', apps: 3, repositorios: null }, { janelas: [null] }]) {
      const r = await Cerebro.responder(frase, contexto)
      assert.ok(Array.isArray(r.fala) && Array.isArray(r.acoes) && r.chamadas.length >= 1)
    }
  }
})

it('chamada fora do catálogo vira nao_entendi (trava para a LLM)', () => {
  for (const ruim of [
    c('inventar'),
    c('constructor'),
    c('consultar_curriculo', { topico: 'salario' }),
    c('consultar_curriculo'),
    c('abrir_app', { app: 'x' }),
    c('verificar_habilidade', { termo: 'php', nivel: 'alto' }),
    c('consultar_setup', { itens: ['toString'] }),
    null,
    'oi'
  ])
    assert.deepEqual(Cerebro.executar([ruim]).chamadas, [c('nao_entendi')], JSON.stringify(ruim))
})

it('termo com HTML ou markdown sai limpo', () => {
  const r = Cerebro.executar([hab('<img src=x>[a](http://b.c)**')])
  assert.doesNotMatch(JSON.stringify(r.fala), /<|\]\(/)
})

it('todo número dito sobre o Marcos existe nos dados', async () => {
  const base = JSON.stringify(DADOS)
  const frases = [...ROTEIRO.map((l) => l[1]), ...[...VARIACOES, ...VISITANTES].map((v) => v[0])]
  for (const frase of frases.filter((f) => !/2018/.test(f))) {
    for (const numero of (await falar(frase)).texto.match(/\d+/g) || []) assert.ok(base.includes(numero), `${numero} em "${frase}"`)
  }
})

it('src/cerebro não traz fato escrito à mão, em nenhum arquivo', () => {
  const codigo = Object.values(FONTES).join(' ').toLowerCase()
  assert.ok(Object.keys(FONTES).length > 80, 'os fontes do cérebro não foram lidos')
  const proibidos = [
    ...DADOS.curriculo.experiencia.flatMap((e) => [e.empresa.split(' - ')[0], e.periodo.slice(0, 7)]),
    ...DADOS.curriculo.formacao.map((f) => f.instituicao.split(' ')[1]),
    DADOS.curriculo.informacoesPessoais.email,
    DADOS.curriculo.informacoesPessoais.sobreNome,
    ...['corsair', 'kingston', 'seagate', 'edifier', 'hyperx', 'asus', 'i7-', 'radeon', 'macbook air', '64gb', 'intermediário']
  ]
  for (const p of proibidos) assert.ok(p && !codigo.includes(p.toLowerCase()), p)
})
