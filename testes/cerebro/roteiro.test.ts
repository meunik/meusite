import assert from 'node:assert/strict'
import { it } from 'vitest'
import { PC } from '@/cerebro/conhecimento/dados'
import { DADOS } from '@/dados'
import { ATUAL, B2, CONFIRMA, OFICIO, VIVA, tituloDe } from './apoio'
import { conversar, type Conversa } from './conversar'

/* As sequências R-201 a R-236 de D-02, com as frases como estão lá. O conteúdo certo sai de DADOS sempre que dá. */

type Trechos = (string | RegExp)[]
interface Linha {
  id: string
  mensagens: string[]
  /** Por posição da mensagem, a partir de 1. */
  contem: Record<number, Trechos>
  naoContem?: Record<number, Trechos>
  /** O que tem de estar aberto no fim, fora o Marcos Code. Sem isto, nada. */
  janelas?: Record<string, string>
  confere?: (conversa: Conversa) => void
}

const semMarcas = (texto: string) => texto.replaceAll('**', '')
const emails = DADOS.curriculo.informacoesPessoais.email
const TODAS = [ATUAL, VIVA, B2, OFICIO]
const descricoes = (exps: typeof TODAS) => exps.map((e) => semMarcas(e.descricao).slice(0, 60))
const NAO_ENTENDI = 'Não entendi'
const [LG, AOC] = PC.video.monitores

const LINHAS: Linha[] = [
  {
    id: 'R-201',
    mensagens: ['quais foram os empregos anteriores dele', 'O q ele fazia nesses empregos?'],
    contem: { 2: [...descricoes([VIVA, B2, OFICIO]), 'PHP para Laravel', 'App Store', 'Atendimento ao cliente', 'site institucional do cartório'] },
    naoContem: { 2: [NAO_ENTENDI, ...descricoes([ATUAL])] }
  },
  {
    id: 'R-202',
    mensagens: ['onde ele já trabalhou?', 'O q ele fazia nesse empregos?'],
    contem: { 2: [...descricoes(TODAS), 'hospitais municipais'] },
    naoContem: { 2: [NAO_ENTENDI] }
  },
  {
    id: 'R-203',
    mensagens: ['onde ele trabalha hoje?', 'e antes disso?', 'e antes?', 'e antes?'],
    contem: { 2: [tituloDe(VIVA), VIVA.periodo], 3: [tituloDe(B2), B2.periodo], 4: [tituloDe(OFICIO), OFICIO.periodo] },
    naoContem: { 2: [tituloDe(ATUAL)], 3: [tituloDe(VIVA), 'SPDM'], 4: [tituloDe(B2), 'SPDM'] }
  },
  {
    id: 'R-204',
    mensagens: ['qual o primeiro emprego dele?', 'e antes disso?'],
    contem: { 2: ['não registra emprego anterior', '22º Ofício', '04/2016'] },
    naoContem: { 2: ['SPDM', 'Viva Rio', 'B2Fly'] }
  },
  {
    id: 'R-205',
    mensagens: ['o que ele fez na b2fly?', 'quais tecnologias ele usou lá?'],
    contem: { 2: ['B2Fly', 'PHP, Laravel, Lumen, Vue.js, JavaScript, Tailwind CSS, Bootstrap, MySQL, Git, Docker'] },
    naoContem: { 2: ['TypeScript', 'React Native', 'Python', 'Node.js'] }
  },
  {
    id: 'R-206',
    mensagens: ['qual o emprego antes do atual?', 'quais tecnologias ele usou lá?'],
    contem: { 2: ['Viva Rio', 'PHP, Laravel, MySQL, Git.'] },
    naoContem: { 2: ['Vue.js', 'Docker', 'Tailwind'] }
  },
  {
    id: 'R-207',
    mensagens: ['me fala da viva rio', 'ele usava docker lá?'],
    contem: { 2: ['Docker não aparece na experiência Viva Rio', 'Docker, nas habilidades do currículo'] },
    naoContem: { 2: [CONFIRMA] }
  },
  {
    id: 'R-208',
    mensagens: ['onde ele trabalha hoje?', 'quanto ele ganha lá?', 'e o que ele faz lá?'],
    contem: { 2: ['Não tenho essa informação'], 3: ['SPDM', '+11 sistemas internos', 'portal principal da regulação', 'SISGER', 'VITACARE', 'CADWEB', 'Laravel', 'CI/CD'] },
    naoContem: { 2: [/R\$|\d/] }
  },
  {
    id: 'R-209',
    mensagens: ['o que ele faz na spdm?', 'me fala mais'],
    contem: { 2: ['SPDM', 'Não tenho mais detalhes'] },
    naoContem: { 2: [NAO_ENTENDI] },
    confere: ({ passos }) => assert.notEqual(passos[0].texto, passos[1].texto)
  },
  {
    id: 'R-210',
    mensagens: ['quais foram os empregos dele?', 'me fala do segundo'],
    contem: { 2: [tituloDe(VIVA)] },
    naoContem: { 2: ['SPDM', 'B2Fly', '22º'] }
  },
  {
    id: 'R-211',
    mensagens: ['o que ele fazia no cartório?', 'e quais resultados ele teve lá?'],
    contem: { 2: [...OFICIO.realizacoes.map(semMarcas), '1ª posição no Google', 'LGPD', 'ANPD', 'AES-256 (MySQL TDE)', 'TLS 1.3'] },
    naoContem: { 2: [...ATUAL.realizacoes, ...B2.realizacoes].map(semMarcas) as Trechos }
  },
  {
    id: 'R-212',
    mensagens: ['ele trabalhou na b2fly?', 'e na google?'],
    contem: { 2: ['Google não aparece como nome de empresa'] },
    naoContem: { 2: [CONFIRMA, tituloDe(B2)] }
  },
  {
    id: 'R-213',
    mensagens: ['qual a placa de video do pc', 'e o monitor?'],
    contem: { 2: ['LG ULTRAWIDE 29UM69G', '29"', 'IPS', '75Hz', '2560x1080@60Hz', 'AOC 24B1XHM', '23.8"', 'LED', '1920x1080@60Hz'] },
    naoContem: { 2: ['EDIFIER'] }
  },
  {
    id: 'R-214',
    mensagens: ['quanto de ram ele tem no pc?', 'e no macbook?', 'e no tablet?'],
    contem: { 1: ['64GB'], 2: ['MacBook Air M2', '8GB RAM'], 3: ['Galaxy Tab S6', 'Samsung', 'não informam a memória'] },
    naoContem: { 2: ['64GB'], 3: ['8GB', '64GB'] }
  },
  {
    id: 'R-215',
    mensagens: ['quais monitores ele tem?', 'qual é o maior?'],
    contem: { 2: [`O maior monitor é o ${LG.nome}`, '29"'] },
    naoContem: { 2: [`O maior monitor é o ${AOC.nome}`] }
  },
  {
    id: 'R-216',
    mensagens: ['qual o processador dele?', 'e a placa mãe?', 'tem wifi?'],
    contem: { 2: ['ASUS TUF GAMING B760M-PLUS WIFI II', 'LGA1700'], 3: ['WIFI'] },
    naoContem: { 3: [NAO_ENTENDI, /Wi-?Fi \d|Mbps|Gbps|802\.11/i, CONFIRMA] }
  },
  {
    id: 'R-217',
    mensagens: ['ele sabe docker?', 'e kubernetes?'],
    contem: { 2: ['Não encontrei "Kubernetes" com essas palavras no currículo'] },
    naoContem: { 2: [CONFIRMA] }
  },
  {
    id: 'R-218',
    mensagens: ['ele sabe react native?', 'onde ele usou isso?'],
    contem: { 2: ['React Native', 'habilidades do currículo, em Frontend', 'Não aparece em nenhuma experiência'] },
    naoContem: { 2: ['B2Fly', 'SPDM', 'Viva Rio', '22º', CONFIRMA] }
  },
  {
    id: 'R-219',
    mensagens: ['ele sabe typescript?', 'em qual emprego ele usou?'],
    contem: { 2: ['22º Ofício', OFICIO.periodo] },
    naoContem: { 2: ['B2Fly', 'SPDM', 'Viva Rio', CONFIRMA] }
  },
  {
    id: 'R-220',
    mensagens: ['ele manja de vue?', 'há quanto tempo?'],
    contem: { 2: ['Vue.js', 'não informam há quanto tempo'] },
    naoContem: { 2: [/\d+\+? anos/, CONFIRMA] }
  },
  {
    id: 'R-221',
    mensagens: ['que projetos ele tem?', 'me fala mais do primeiro', 'abre'],
    contem: { 2: ['SeilaColor', 'Tema dark com acentos rosa para VS Code', 'marketplace.visualstudio.com'], 3: ['SeilaColor', 'marketplace.visualstudio.com'] },
    naoContem: { 2: ['Meu Site Pessoal'], 3: ['Meu Site Pessoal', 'Abri'] }
  },
  {
    id: 'R-222',
    mensagens: ['mostra o curriculo', 'imprime isso', 'no moderno', 'tira os projetos'],
    contem: { 2: ['Deixei o currículo pronto'], 3: ['Moderno'], 4: ['Moderno', 'sem Projetos'] },
    naoContem: { 4: ['Clássico'] },
    janelas: { curriculo: 'normal', impressao: 'normal' },
    confere: ({ argumentos }) => assert.deepEqual(argumentos.impressao, { layout: 'moderno', ocultar: ['projetos'] })
  },
  {
    id: 'R-223',
    mensagens: ['me mostra o setup dele', 'imprime isso'],
    contem: { 2: ['só dá para imprimir o currículo'] },
    naoContem: { 2: ['Deixei'] },
    janelas: { setup: 'normal' },
    confere: ({ ultimo }) => {
      assert.equal(ultimo.acoes.length, 0)
      assert.ok(ultimo.sugestoes.includes('Imprime o currículo'))
    }
  },
  {
    id: 'R-224',
    mensagens: ['quais aplicações ele tem no ar?', 'abre a primeira'],
    contem: { 2: ['Abri FileShare'] },
    naoContem: { 2: ['YouTube', 'QR Code'] },
    janelas: { fileshare: 'normal' }
  },
  {
    id: 'R-225',
    mensagens: ['abre o vscode', 'maximiza', 'agora fecha'],
    contem: { 1: ['VSCode'], 2: ['Maximizei VSCode'], 3: ['Fechei VSCode'] },
    confere: async ({ janelas }) => {
      assert.equal(janelas['marcos-code'], 'normal')
      assert.equal((await conversar(['abre o vscode', 'maximiza'])).janelas.vscode, 'maximizada')
    }
  },
  {
    id: 'R-226',
    mensagens: ['qual a formaçao dele', 'e a outra?'],
    contem: { 2: ['Sistema De Informação', '07/2022', 'Concluído', /Matemática.*Incompleto/] },
    naoContem: { 2: [/Matemática[^\n]*(Concluído|Formado)/] }
  },
  {
    id: 'R-227',
    mensagens: ['ele fala inglês?', 'e espanhol?'],
    contem: { 2: ['Não encontrei "Espanhol"', 'Português: Nativo', 'Inglês: Intermediário'] },
    naoContem: { 2: [CONFIRMA, /Espanhol: /] }
  },
  {
    id: 'R-228',
    mensagens: ['o que ele fez na b2fly?', 'qual teclado ele usa?', 'e o mouse?', 'voltando no emprego, quando ele saiu de la?'],
    contem: { 2: ['Corsair K55 RGB'], 3: ['Corsair Harpoon RGB Wireless'], 4: ['B2Fly', '05/2021 + Freelas'] },
    naoContem: { 4: ['SPDM', 'Viva Rio', '22º', 'Corsair'] }
  },
  {
    id: 'R-229',
    mensagens: ['muda pro tema claro', 'volta pro de antes'],
    contem: { 2: ['SeilaColor'] },
    confere: ({ tema }) => assert.equal(tema, 'seilaColor')
  },
  {
    id: 'R-230',
    mensagens: ['como falo com ele?', 'e o whatsapp?'],
    contem: { 2: ['Não tenho essa informação', emails, 'linkedin.com'] },
    naoContem: { 2: [/\(?\d{2}\)? ?9?\d{4}-?\d{4}(?!\d)/] }
  },
  {
    id: 'R-231',
    mensagens: ['onde ele trabalha hoje?', 'ele é o chefe lá?'],
    contem: { 2: ['Desenvolvedor Full Stack', 'os dados não informam'] },
    naoContem: { 2: [CONFIRMA] }
  },
  {
    id: 'R-232',
    mensagens: ['vc é uma ia?', 'e vc sabe oq sobre ele?'],
    contem: { 2: ['experiência', 'habilidades', 'contato', 'setup', 'aplicações', 'currículo'] },
    naoContem: { 2: [/LLM|modelo de linguagem|sou o Marcos(?! Code)/] }
  },
  { id: 'R-234', mensagens: ['me fala mais dele'], contem: { 1: ['Marcos Paulo'] }, naoContem: { 1: [NAO_ENTENDI] } }
]

for (const { id, mensagens, contem, naoContem = {}, janelas = {}, confere } of LINHAS) {
  it(`${id} ${mensagens.join(' -> ')}`, async () => {
    const conversa = await conversar(mensagens)
    for (const [i, { texto }] of conversa.passos.entries()) {
      for (const trecho of contem[i + 1] ?? [])
        assert.ok(typeof trecho === 'string' ? texto.includes(trecho) : trecho.test(texto), `faltou ${trecho} em:\n${texto}`)
      for (const trecho of naoContem[i + 1] ?? [])
        assert.ok(typeof trecho === 'string' ? !texto.includes(trecho) : !trecho.test(texto), `não podia ter ${trecho} em:\n${texto}`)
    }
    assert.deepEqual(conversa.janelas, { 'marcos-code': 'normal', ...janelas })
    await confere?.(conversa)
  })
}

const SEM_ANTECEDENTE: [id: string, frase: string, opcoes: RegExp[]][] = [
  ['R-233', 'e antes disso?', TODAS.map((e) => new RegExp(e.empresa.split(' - ')[0]))],
  ['R-235', 'quais tecnologias ele usou lá?', TODAS.map((e) => new RegExp(`tecnologias.*${e.empresa.split(' - ')[0]}`))],
  ['R-236', 'abre', [/currículo/, /VSCode/, /setup/]]
]

for (const [id, frase, opcoes] of SEM_ANTECEDENTE) {
  it(`${id} ${frase}: pergunta e oferece opções, no começo e depois de /limpar (CA-258)`, async () => {
    for (const antes of [[], ['o que ele fez na b2fly?', '/limpar']]) {
      const { ultimo } = await conversar([...antes, frase])
      assert.equal(ultimo.chamadas[0].ferramenta, 'pedir_esclarecimento')
      assert.equal(ultimo.chamadas.length, 1)
      assert.match(ultimo.texto, /\?$/)
      assert.equal(ultimo.acoes.length, 0)
      for (const opcao of opcoes) assert.ok(ultimo.sugestoes.some((s) => opcao.test(s)), `${opcao} em ${ultimo.sugestoes}`)
    }
  })
}

it('cada opção de um esclarecimento responde sozinha, sem outro esclarecimento', async () => {
  for (const [, frase] of SEM_ANTECEDENTE) {
    for (const sugestao of (await conversar([frase])).ultimo.sugestoes) {
      const { ultimo } = await conversar([frase, sugestao])
      assert.ok(!['pedir_esclarecimento', 'nao_entendi', 'sem_informacao'].includes(ultimo.chamadas[0].ferramenta), `${sugestao}: ${ultimo.texto}`)
    }
  }
})
