// O roteiro de conversa da D-02 digitado no chat. Cada linha começa com /limpar; confere a última resposta.
// Uso: PARTE=1 captura.mjs "github=falha" <saida.png> --animado --passos=ferramentas/roteiros/conversa.mjs   (PARTE de 1 a 4)
import { criarRoteiro } from './comum.mjs'

/** [número, mensagens, precisa ter, não pode ter, { janelas: aplicativos abertos no fim, sugere: precisa oferecer opções }] */
const LINHAS = [
  ['Marcos', ['onde ele já trabalhou?', 'O q ele fazia nesse empregos?'], ['SPDM', 'hospitais municipais', 'Viva Rio', 'Laravel', 'B2Fly', 'App Store', '22º Ofício', 'atendimento'], ['Não entendi']],
  ['R-201', ['quais foram os empregos anteriores dele', 'O q ele fazia nesses empregos?'], ['Viva Rio', 'Laravel', 'B2Fly', 'deploy', '22º Ofício', 'site institucional'], ['SPDM', 'Não entendi']],
  ['R-203', ['onde ele trabalha hoje?', 'e antes disso?', 'e antes?', 'e antes?'], ['22º Ofício', '04/2016 - 05/2019'], ['SPDM']],
  ['R-205', ['o que ele fez na b2fly?', 'quais tecnologias ele usou lá?'], ['PHP', 'Laravel', 'Lumen', 'Vue.js', 'JavaScript', 'Tailwind CSS', 'Bootstrap', 'MySQL', 'Git', 'Docker'], ['TypeScript', 'React Native', 'Python', 'Node.js']],
  ['R-207', ['me fala da viva rio', 'ele usava docker lá?'], ['Docker', 'Viva Rio'], ['^Sim']],
  ['R-209', ['o que ele faz na spdm?', 'me fala mais'], ['SPDM'], ['Não entendi']],
  ['R-210', ['quais foram os empregos dele?', 'me fala do segundo'], ['Viva Rio'], ['B2Fly', 'Não entendi']],
  ['R-212', ['ele trabalhou na b2fly?', 'e na google?'], ['Google não aparece como nome de empresa'], ['^Sim']],
  ['R-213', ['qual a placa de video do pc', 'e o monitor?'], ['LG ULTRAWIDE 29UM69G', 'AOC 24B1XHM'], ['EDIFIER']],
  ['R-214', ['quanto de ram ele tem no pc?', 'e no macbook?', 'e no tablet?'], ['Galaxy Tab S6'], ['8GB', '64GB']],
  ['R-217', ['ele sabe docker?', 'e kubernetes?'], ['Kubernetes', 'não'], ['^Sim']],
  ['R-218', ['ele sabe react native?', 'onde ele usou isso?'], ['React Native', 'nenhuma'], ['^Sim', 'usou na B2Fly']],
  ['R-220', ['ele manja de vue?', 'há quanto tempo?'], ['Vue.js'], ['6\\+ anos', '^Sim']],
  ['R-221', ['que projetos ele tem?', 'me fala mais do primeiro', 'abre'], ['SeilaColor'], ['Não entendi'], { janelas: ['marcos-code'] }],
  ['R-222', ['mostra o curriculo', 'imprime isso', 'no moderno', 'tira os projetos'], ['Moderno', 'Projetos'], ['Clássico'], { janelas: ['marcos-code', 'curriculo', 'impressao'], impressao: ['Moderno', 5] }],
  ['R-223', ['me mostra o setup dele', 'imprime isso'], ['currículo'], ['Não entendi']],
  ['R-224', ['quais aplicações ele tem no ar?', 'abre a primeira'], ['FileShare'], ['YouTube'], { janelas: ['marcos-code', 'fileshare'] }],
  ['R-225', ['abre o vscode', 'maximiza', 'agora fecha'], ['VSCode'], ['Não entendi'], { janelas: ['marcos-code'] }],
  ['R-228', ['o que ele fez na b2fly?', 'qual teclado ele usa?', 'e o mouse?', 'voltando no emprego, quando ele saiu de la?'], ['B2Fly', '05/2021', 'Freelas'], ['Corsair']],
  ['R-229', ['muda pro tema claro', 'volta pro de antes'], ['SeilaColor'], ['Não entendi'], { tema: 'seilaColor' }],
  ['R-230', ['como falo com ele?', 'e o whatsapp?'], ['marcostrab@hotmail.com', 'LinkedIn', 'não'], []],
  ['R-231', ['onde ele trabalha hoje?', 'ele é o chefe lá?'], ['Desenvolvedor Full Stack'], ['^Sim']],
  ['R-233', ['e antes disso?'], [], ['Viva Rio.*06/2021', 'Não entendi'], { sugere: true }],
  ['R-235', ['quais tecnologias ele usou lá?'], [], ['Não entendi'], { sugere: true }],
  ['R-236', ['abre'], [], ['^Abri', 'Não entendi'], { sugere: true, janelas: ['marcos-code'] }],
  ['R-237', ['oq ele faz hj'], ['SPDM', 'Desenvolvedor Full Stack', '03/2022'], []],
  ['R-238', ['PQ EU DEVERIA CONTRATAR ELE'], ['6\\+ anos', 'saúde pública'], ['Não entendi']],
  ['R-240', ['onde ele tava em 2020?'], ['B2Fly', '06/2019 - 05/2021'], ['SPDM', 'Viva Rio']],
  ['R-242', ['ele já trabalhou na área da saúde?'], ['SPDM', 'hospitais municipais'], ['22º']],
  ['R-244', ['ele foi o ceo da b2fly, né?'], ['Não é o que consta', 'Estagiário / Desenvolvedor Full Stack / DevOps'], ['^Sim']],
  ['R-246', ['ele trabalha na viva rio hoje?'], ['Não é o que consta', 'SPDM', '02/2022'], ['^Sim']],
  ['R-247', ['o pc dele tem uma rtx 4090, né?'], ['Não é o que consta', 'RX 6750 XT'], ['^Sim']],
  ['R-250', ['imprime o currículo, mas não imprime os projetos'], ['Projetos'], ['todas as seções'], { janelas: ['marcos-code', 'impressao'], impressao: ['Clássico', 5] }],
  ['R-251', ['quais formatos de currículo existem?'], ['Clássico', 'Compacto', 'Duas colunas', 'Linha do tempo', 'Moderno', 'Minimalista'], []],
  ['R-252', ['esse site foi feito com o que?'], ['Vue.js', 'Tailwind CSS', 'Docker'], ['SeilaColor']],
  ['R-254', ['valeu'], [], ['Não entendi', 'Bem-vindo']],
  ['R-255', ['ele trabalha remoto? quantos filhos tem?'], ['não'], ['^Sim']],
]
const PARTES = 4

const estadoDaImpressao = () => {
  const janela = document.querySelector('[data-app=impressao]')
  if (!janela) return null
  return [
    janela.querySelector('[role=radio][aria-checked=true]')?.innerText.trim().split('\n')[0],
    [...janela.querySelectorAll('input[type=checkbox]')].filter((caixa) => caixa.checked).length,
  ]
}

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  await r.destravar('Enter')
  const parte = Number(process.env.PARTE ?? 1)
  const porParte = Math.ceil(LINHAS.length / PARTES)
  const transcricao = {}

  for (const [numero, mensagens, tem, naoTem, fim = {}] of LINHAS.slice((parte - 1) * porParte, parte * porParte)) {
    await r.mandar('/limpar')
    const falas = []
    for (const mensagem of mensagens) falas.push(await r.mandar(mensagem))
    await r.assentar()
    const { fala, tudo, sugestoes } = falas.at(-1)
    const faltou = tem.filter((texto) => !new RegExp(texto, 'i').test(tudo))
    const sobrou = naoTem.filter((texto) => new RegExp(texto, 'i').test(fala))
    const abertas = (await r.janelas()).map(({ app }) => app)
    const problemas = [...faltou.map((texto) => `falta "${texto}"`), ...sobrou.map((texto) => `tem "${texto}"`)]
    if (fim.janelas && JSON.stringify(abertas) !== JSON.stringify(fim.janelas)) problemas.push(`janelas: ${abertas}`)
    if (fim.sugere && sugestoes.length < 2) problemas.push('não ofereceu opções')
    if (fim.tema && (await pagina.avaliar(() => document.documentElement.dataset.tema)) !== fim.tema) problemas.push('tema errado')
    if (fim.impressao) {
      const estado = await pagina.avaliar(estadoDaImpressao)
      if (JSON.stringify(estado) !== JSON.stringify(fim.impressao)) problemas.push(`impressão: ${estado}`)
    }
    r.conferir(numero, !problemas.length, { problemas, fala })
    transcricao[numero] = falas.map((dita, indice) => `> ${mensagens[indice]}\n${dita.tudo}${dita.sugestoes.length ? `\n  [${dita.sugestoes.join(' | ')}]` : ''}`)
    if (['Marcos', 'R-236', 'R-244', 'R-222'].includes(numero)) await pagina.capturar(`conversa-${numero}.png`)

    // Clicar numa opção do esclarecimento responde como se tivesse digitado.
    if (numero === 'R-235') {
      await r.clicarNoTexto('[aria-label="Sugestões"] button', sugestoes[0])
      await pagina.esperar(150); await r.quieto()
      const depois = await r.ultimaResposta()
      r.conferir('R-235: clicar na opção responde', !/Não entendi/.test(depois.tudo) && depois.tudo !== tudo, depois.tudo)
      transcricao['R-235 clique'] = [depois.tudo]
    }
    for (const app of abertas) if (app !== 'marcos-code') await r.fechar(app)
  }
  return r.resultado({ transcricao })
}
