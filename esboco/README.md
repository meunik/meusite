# Esboço: a página do Marcos como um desktop

Uma tela de computador dentro do navegador. Tem janelas que abrem, minimizam, maximizam e se arrastam, uma barra de tarefas e um app que já começa aberto: o **Marcos Code**, um chat em forma de terminal que responde sobre o Marcos e abre os outros apps (VSCode, Currículo, Imprimir currículo, Meu Setup, Fotos, Aplicações, Configurações).

## O que é e o que não é

É um **esboço estático**: HTML, CSS e JavaScript puros, sem dependência, sem build e sem `npm install`.

Não é o produto:

- **Não tem backend.** Os dados do currículo, do setup e das aplicações estão copiados em `js/dados.js`.
- **Não tem LLM de verdade.** O chat entende as frases por regras escritas à mão (`js/cerebro.js`). Ele não gera texto: escolhe uma ferramenta e monta a resposta com os dados. O que as regras não reconhecem recebe "Não entendi" ou "Não tenho essa informação".
- **Não tem login** nem edição de currículo.

Da rede, em tempo de execução, vêm só os ícones (Iconify), a foto do perfil, a lista de repositórios (API do GitHub) e os sites abertos em iframe.

## Como abrir

Duas formas, as duas funcionam:

1. Dois cliques em `esboco/index.html`.
2. Por um servidor local, a partir da raiz do repositório:

   ```
   node esboco/ferramentas/servidor.mjs
   ```

   e abrir http://127.0.0.1:4780/. Para com Ctrl+C. Se a porta estiver ocupada ele avisa e sai sem encerrar nada; passe outra porta: `node esboco/ferramentas/servidor.mjs 4791`.

Feito para Chrome e Edge atuais. Os comandos deste arquivo foram conferidos com Node 22.

## Mapa dos arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | A página: área de trabalho, barra de tarefas e as tags de todos os estilos e scripts, na ordem de carga |
| `css/base.css` | Cores dos dois temas (tokens), tamanhos, reset e utilitários `.u-` |
| `css/sistema.css` | Área de trabalho, janelas, barra de tarefas, menu, avisos, Configurações |
| `css/marcos-code.css` | O chat |
| `css/vscode.css` | O VSCode |
| `css/curriculo.css` | O currículo na tela |
| `css/impressao.css` | Tela de impressão, folha A4 e todo o `@media print` do projeto |
| `css/setup.css` | Meu Setup |
| `css/navegador.css` | Fotos, Aplicações e as janelas com iframe |
| `js/util.js` | `Util`: criar elementos, markdown seguro, conferência de endereço (`Util.enderecoSeguro`), ícones, guardar preferência |
| `js/so.js` | `SO`: o sistema de janelas, a barra, o menu, temas, papel de parede, avisos |
| `js/inicio.js` | Arranque e leitura dos parâmetros da URL (último script) |
| `js/dados.js` | `DADOS`: tudo o que a página sabe sobre o Marcos. Arquivo gerado, não se edita à mão |
| `js/ferramentas.js` | `FERRAMENTAS`: o catálogo do que o chat sabe fazer (17 ferramentas, em JSON Schema) |
| `js/cerebro.js` | `Cerebro`: entende a frase, escolhe a ferramenta e monta a resposta com os dados |
| `js/github.js` | `GitHub`: busca os repositórios públicos e os README |
| `js/app-configuracoes.js` | App Configurações (tema e papel de parede) |
| `js/app-marcos-code.js` | App Marcos Code (o chat) |
| `js/app-vscode.js` | App VSCode (explorador, abas, currículo em markdown, setup em JSON, repositórios) |
| `js/app-curriculo.js` | App Currículo |
| `js/app-impressao.js` | App Imprimir currículo e `Impressao` (os 6 modelos de folha A4) |
| `js/app-setup.js` | App Meu Setup |
| `js/app-navegador.js` | Apps Fotos, Aplicações e um app por aplicação dos dados (FileShare, YouTube Downloader, QR Code Generator) |
| `img/favicon.svg`, `img/aplicacoes/*.png` | Ícone da página e as imagens das três aplicações |
| `testes/dados.test.mjs` | Confere que `dados.js` é cópia fiel dos JSON de origem |
| `testes/cerebro.test.mjs` | Confere frase por frase o que o chat responde e que ações pede |
| `testes/github.test.mjs` | Confere a lista de repositórios guardada no navegador e a conferência de endereços, sem usar a rede |
| `ferramentas/servidor.mjs` | Servidor estático local, só em 127.0.0.1 |
| `ferramentas/captura.mjs` | Tira captura de tela, PDF de impressão ou o HTML final, num navegador sem janela |

### Camadas

```
núcleo        Util, SO                    não sabem nada sobre o Marcos
dados         DADOS, GitHub               os fatos; ninguém altera em tempo de execução
cérebro       FERRAMENTAS, Cerebro        frase -> ferramenta -> resposta montada com os dados
apps          app-*.js                    cada um só chama SO.registrar
```

Regras que seguram o conjunto:

- Scripts clássicos, um global por módulo (os sete da tabela). Os `app-*.js` não criam global.
- Um app não chama outro: pede ao `SO` (`SO.abrir('curriculo')`).
- Nenhum fato sobre o Marcos fora de `dados.js`.
- Texto que vem de dados, da URL, do GitHub ou do visitante entra na tela por `textContent` ou por `Util.mdInline`/`Util.mdBloco`, que escapam tudo. Nunca por `innerHTML` direto.
- Endereço que vem de dados ou de fora só vira link, imagem ou iframe depois de passar por `Util.enderecoSeguro` (ou por `Util.linkExterno`, que já o usa). Link aceita `https:`, `http:`, `mailto:` e `tel:`; iframe, só `https:`. O que é recusado aparece como texto.
- `dados.js`, `ferramentas.js` e `cerebro.js` não usam a página: rodam em `node` puro, e é assim que são testados.

## Links diretos

Parâmetros na URL abrem a página já arrumada. Servem para compartilhar e para testar. Exemplos com o servidor local; com dois cliques é o mesmo, depois de `index.html`.

| Parâmetro | O que faz | Exemplo |
|---|---|---|
| `abrir` | Abre os apps na ordem; o último fica na frente. Id desconhecido é ignorado | `http://127.0.0.1:4780/?abrir=vscode,setup` |
| `<app>.<chave>` | Passa um argumento ao app | `?abrir=vscode&vscode.arquivo=Setup.json` |
| `cmd` | Envia a frase ao chat. Pode repetir; vão em fila. Limites: 10 frases por link e 600 caracteres por frase. O que passa disso é descartado e a página avisa | `?cmd=muda pro tema claro&cmd=/contato` |
| `tema` | Tema desta visita, sem gravar: `seilaColor` ou `light` | `?tema=light` |
| `papel` | Papel de parede desta visita: `grade`, `ondas` ou `liso` | `?papel=ondas` |
| `max=1` | Maximiza o último app aberto por `abrir` | `?abrir=setup&max=1` |
| `semchat=1` | Não abre o Marcos Code (ignorado se houver `cmd`) | `?abrir=curriculo&semchat=1` |
| `rapido=1` | Sem animação e sem texto surgindo aos poucos | `?rapido=1` |
| `github=falha` | Finge que o GitHub não respondeu, para ver o aviso | `?abrir=vscode&github=falha` |

Ids de app: `marcos-code`, `vscode`, `curriculo`, `impressao`, `setup`, `fotos`, `aplicacoes`, `fileshare`, `yd`, `qr`, `configuracoes`.
Apelidos aceitos: `chat`, `code`, `c`, `ft`, `foto`, `fs`, `youtube`, `qrcode`, `config`.

Argumentos por app:

| App | Argumento | Exemplo |
|---|---|---|
| `vscode` | `arquivo`: `README.md`, `Setup.json`, `Profissional/Curriculo.md`, `Profissional/GitHub` ou `Profissional/GitHub/<arquivo do repositório>` | `?abrir=vscode&vscode.arquivo=Profissional/Curriculo.md` |
| `curriculo` | `secao`: `resumo`, `habilidades`, `experiencia`, `formacao`, `projetos`, `idiomas` | `?abrir=curriculo&curriculo.secao=experiencia` |
| `impressao` | `layout`: `classico`, `compacto`, `duas-colunas`, `timeline`, `moderno`, `minimalista`; `ocultar`: seções separadas por vírgula | `?abrir=impressao&impressao.layout=moderno&impressao.ocultar=projetos,idiomas` |
| `setup` | `destaque`: uma peça (`cpu`, `gpu`, `memoria`, `monitores`...) | `?abrir=setup&setup.destaque=gpu` |
| `configuracoes` | `aba`: `tema` ou `papel` | `?abrir=configuracoes&configuracoes.aba=papel` |

## Como criar um app novo

1. Crie `js/app-ola.js`:

   ```js
   /* app-ola.js: app "ola", exemplo mínimo */
   (function () {
     'use strict';
     if (!window.SO || !window.Util) return;

     function montar(conteudoEl, args, janela) {
       var nome = window.DADOS ? DADOS.curriculo.informacoesPessoais.nome : 'visitante';
       conteudoEl.appendChild(Util.el('div', { class: 'u-vazio' }, [
         Util.el('p', { text: 'Olá! Esta é a página de ' + nome + '.' }),
         Util.el('button', {
           class: 'u-botao u-botao--primario', type: 'button', text: 'Abrir o currículo', 'data-foco-inicial': '',
           on: { click: function () { SO.abrir('curriculo'); } }
         })
       ]));
       if (args.titulo) janela.definirTitulo(args.titulo);
     }

     SO.registrar({
       id: 'ola',
       titulo: 'Olá',
       icone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="12" cy="12" r="8"/></svg>',
       largura: 420, altura: 300,
       ordem: 80,
       montar: montar
     });
   })();
   ```

2. Em `index.html`, acrescente `<script src="js/app-ola.js"></script>` **antes** de `js/inicio.js`.

Pronto: o app ganha ícone na área de trabalho, entrada no menu, botão na barra de tarefas e link direto (`?abrir=ola&ola.titulo=Teste`).

O que saber:

- `montar` roda uma vez por janela. Se lançar erro, só essa janela mostra o erro; o resto segue.
- O conteúdo recebe a classe `app-ola`. Todo o CSS do app fica debaixo dela, com um prefixo próprio, e usa só os tokens de `base.css` para cor.
- Estado da janela fica em `janela.dados` ou dentro de `montar`. O que o app ligar (temporizador, `ResizeObserver`) ele desliga em `aoFechar(janela)`.
- `aoReceber(args, janela)` é chamado quando pedem para abrir um app que já está aberto.
- Para pôr um link, use `Util.linkExterno(url, rotulo)`. Se o endereço vier de dados e for para `src` de imagem ou de iframe, passe antes por `Util.enderecoSeguro(url, ['https:'])`, que devolve texto vazio quando recusa.
- **O chat não abre o app novo sozinho.** A lista de apps do chat é escrita em `js/ferramentas.js` (`APPS`) e os nomes que o visitante usa em `js/cerebro.js` (`APELIDOS`, `TITULOS`). Sem entrar ali, "abre o ola" responde "Não entendi".

Campos de `SO.registrar`:

| Campo | Para que serve |
|---|---|
| `id`, `titulo`, `icone`, `montar` | Obrigatórios. `id` só com letras minúsculas, números e hífen; `icone` é um SVG em texto. Sem um deles, ou com `id` repetido, o registro devolve `false` |
| `largura`, `altura` | Tamanho inicial (padrão 800 x 560) |
| `larguraMin`, `alturaMin` | Tamanho mínimo (nunca menor que 360 x 240) |
| `unica` | Padrão `true`: abrir de novo traz a mesma janela. Com `false`, cada pedido cria outra |
| `apelidos` | Outros nomes aceitos por `SO.abrir` e por `?abrir=` |
| `ordem` | Posição nos ícones e no menu, menor primeiro (padrão 100) |
| `visivel` | `{ areaDeTrabalho, menu }`, os dois `true` por padrão |
| `aoReceber`, `aoFechar` | Opcionais, descritos acima |

O objeto `janela` tem `id`, `app`, `el`, `conteudoEl`, `dados`, `definirTitulo(texto)`, `estado()` (`normal`, `minimizada` ou `maximizada`) e `fechar()`, `minimizar()`, `maximizar()`, `restaurar()`, `focar()`.

O contrato completo (API do `SO`, do `Util` e do `Cerebro`) está em `.ai/desktop/ARQUITETURA.md`, na pasta de trabalho da equipe, que o git ignora.

## Como atualizar os dados

`js/dados.js` é gerado. Não corrija nada nele à mão: os testes comparam com a origem.

De onde vem cada parte:

| Parte de `DADOS` | Origem |
|---|---|
| `curriculo`, `setup`, `aplicacoes` | Cópia fiel de três JSON (`curriculo.json`, `setup.json`, `servers.json`), que são as respostas das rotas `curriculo`, `setup` e `servers` da API de produção (`apps/api`) |
| `layoutsImpressao`, `secoesCurriculo`, `fotos`, `github`, `notas` | Escritos no próprio gerador |
| Repositórios | Não ficam em `dados.js`: vêm da API do GitHub quando a página abre |

Hoje o gerador e os três JSON **não estão no repositório**. Ficaram na pasta de trabalho da equipe, `.ai/desktop/`, que o git ignora:

```
node .ai/desktop/tmp/T-002/gerar-dados.mjs      (lê .ai/desktop/dados/*.json e grava esboco/js/dados.js)
node esboco/testes/dados.test.mjs               (confere a cópia)
```

Rodar o gerador sem mudar os JSON reproduz o `dados.js` atual, byte a byte. Para atualizar: troque os JSON pelas respostas novas da API, rode o gerador e depois os testes (seção "Como testar"). Se o currículo mudar de forma (empresa nova, habilidade nova), alguns casos de `cerebro.test.mjs` vão falhar de propósito: eles conferem nomes e datas.

Atenção: sem a pasta `.ai/desktop/dados/`, `dados.test.mjs` avisa, **pula a comparação** e passa do mesmo jeito. Num clone limpo é isso que acontece. Trazer o gerador e os JSON para dentro de `esboco/` é uma decisão em aberto (última seção).

## Como plugar a LLM depois

O caminho de uma frase hoje:

```
texto -> Cerebro.interpretar -> chamadas [{ ferramenta, parametros }] -> Cerebro.executar -> resposta { fala, acoes, sugestoes }
         (regras)                                                        (código, lendo DADOS e relendo o texto original)
```

**O que muda: só o `interpretar`.** Dentro de `Cerebro.responder` (em `js/cerebro.js`, marcado com o comentário "Para ligar a LLM"), a chamada ao `interpretar` de regras passa a ser um pedido a um backend, que devolve a mesma lista de chamadas.

No backend:

- `FERRAMENTAS` vira a lista de `tools` do modelo: `nome`, `descricao` e `parametros` já estão no formato certo (JSON Schema). Os `exemplos` vão para o prompt de sistema.
- A base de conhecimento (`DADOS` em JSON) vai no prompt de sistema, com cache, porque é igual em todo pedido.
- Basta um modelo pequeno com chamada de ferramentas. Ele é obrigado a responder com chamada de ferramenta.
- **A chave nunca vai para o navegador.** O endpoint entra no `apps/api` (NestJS), que já existe, com limite de pedidos por IP e limite de tamanho do texto.
- Backend fora do ar ou lento: o navegador cai no `interpretar` de regras, que continua no arquivo.

**O que não muda:**

- A tela do chat. Ela só conhece `Cerebro.responder` e o formato da resposta.
- `Cerebro.executar`: a fala continua montada pelo código, a partir de `DADOS`. Ele recebe as chamadas e também o texto original do visitante (`contexto.pergunta`), que o `Cerebro.responder` já entrega hoje. O backend tem de devolver as chamadas sem mexer nesse texto: é com ele que o código confere a resposta.
- `SO.executar` (abrir, fechar, trocar tema), o catálogo e os comandos de barra (`/ajuda`, `/curriculo`...), que são resolvidos no navegador sem gastar pedido.

**As regras contra invenção:**

1. A LLM só escolhe a ferramenta e os parâmetros. Ela não escreve nada do que aparece na tela.
2. Parâmetro fora do catálogo é recusado. Isso já funciona hoje: `Cerebro.executar` confere cada chamada, e ferramenta desconhecida, parâmetro a mais ou valor fora do `enum` vira "Não entendi". Valor de lista fechada que só difere por acento, maiúscula, hífen, plural ou por vir com o rótulo no lugar do id é acertado antes (`Duas Colunas` vale por `duas-colunas`, `Meu Setup` por `setup`); o que não casa com uma só opção continua recusado.
3. Texto livre que a LLM devolver é descartado.
4. Uma confirmação nunca depende de parâmetro que a LLM preenche. **Isto já está pronto.** O `executar` relê a pergunta original com as regras do próprio código e decide sozinho o que pode afirmar.

**O que a regra 4 garante hoje** (conferido chamando `Cerebro.executar` direto, com chamadas escritas à mão, como uma LLM faria):

- O "Sim, X consta" só sai quando a pergunta original é a pergunta simples sobre X e os dados sustentam. Sem a pergunta, com pergunta acima de 600 caracteres, ou com um termo que não está na pergunta, a fala sai neutra: "Nos dados dele consta: X...".
- Pergunta com premissa ("ele sabe php desde 2005, né?") não recebe "Sim", mesmo que a chamada venha sem o parâmetro `ressalva`. Esse parâmetro só consegue tirar a confirmação, nunca dar.
- A empresa, o aparelho do setup e a ordem dos empregos citados na pergunta valem sobre os parâmetros. "quanta ram tem o macbook?" responde o MacBook mesmo que a chamada aponte outro aparelho; "onde ele trabalhou depois da b2fly?" responde o emprego posterior mesmo que a chamada peça o anterior.
- Peça do setup sempre sai com o nome do dono ("No PC dele:", "MacBook Air M2:"), e emprego anterior ou posterior sai com a referência e o período.
- O "Não" segue a mesma regra. Só existe um, o da ordem dos empregos ("o primeiro emprego dele foi na spdm, certo?"), e ele sai quando a mensagem inteira (até 600 caracteres) é uma única afirmação de ordem e as datas do currículo a desmentem. Outra frase, uma condição a mais ou uma palavra desconhecida tiram a palavra, e a fala sai só com o dado. O parâmetro `premissa` sozinho não produz "Não": preenchido errado, é apagado ou trocado pelo que a pergunta diz.
- Várias chamadas de impressão na mesma mensagem viram uma só ação, com o último modelo e a soma das seções tiradas.

**O que ela não garante.** A fala é verdadeira, mas pode não responder à pergunta:

- Ferramenta errada. "quanto ele ganha?" com a ferramenta de resumo mostra o resumo do currículo, em vez de "Não tenho essa informação".
- Termo trocado. "ele sabe java?" com o termo `javascript` responde que JavaScript consta, sem dizer que Java não consta.
- Peça, aparelho ou ordem errados quando a pergunta não nomeia o que conferir. "quanta ram tem o pc?" com o aparelho MacBook mostra a RAM do MacBook, com o nome dele na frente.
- Ação que ninguém pediu (abrir um app, trocar o tema) é executada, e a fala diz o que foi feito. Nenhuma ação do catálogo envia dado, sai da página ou imprime sem um clique.
- Da quarta chamada em diante, a resposta é cortada sem aviso.
- Um resto conhecido no "Não": condição que usa uma palavra do nome da empresa passa como se fosse o nome. "o primeiro emprego dele foi na spdm no rio, certo?" ainda recebe "Não", porque "Rio" faz parte do nome da SPDM nos dados. Com os dados de hoje a resposta continua certa.
- Duas perguntas na mesma mensagem, quando a segunda retoma a tecnologia: "ele sabe docker? quantos anos de experiência com isso?" responde "Sim, Docker consta" e depois o resumo, que traz "6+ anos de experiência". Cada frase é verdadeira, mas juntas sugerem mais do que os dados dizem.

Esses pontos se medem na validação abaixo e se melhoram no prompt e nas descrições do catálogo. A lista completa, com cada caso reproduzido, está na seção 9.8 de `.ai/desktop/ARQUITETURA.md`.

**Como validar a LLM:** `testes/cerebro.test.mjs` já tem centenas de frases com a ferramenta, os parâmetros e os trechos de fala esperados, incluindo as perguntas capciosas que os testadores acharam ("ele sabe php? desde 2005, né?"). O mesmo roteiro, apontado para o backend, diz se a LLM escolhe tão bem quanto as regras.

## Como testar

Da raiz do repositório.

**Testes de lógica** (sem navegador, sem rede):

```
node esboco/testes/dados.test.mjs
node esboco/testes/cerebro.test.mjs
node esboco/testes/github.test.mjs
```

Cada um imprime uma linha por caso e termina com "N de N passaram". Código de saída diferente de zero se algum falhar.

Resultado em 2026-12-22, com Node 22:

| Teste | Resultado |
|---|---|
| `dados.test.mjs` | 10 de 10 passaram |
| `cerebro.test.mjs` | 812 de 812 passaram |
| `github.test.mjs` | 39 de 39 passaram |

O do cérebro leva cerca de dez segundos. O `dados.test.mjs` só compara com os JSON de origem quando a pasta `.ai/desktop/dados/` existe (seção "Como atualizar os dados").

**Capturas** (abre um Chrome ou Edge sem janela, com perfil temporário próprio; não toca no seu navegador):

```
node esboco/ferramentas/captura.mjs "<parâmetros da URL>" <saída .png, .pdf ou .html> [largura] [altura]
```

A saída tem de ficar **fora** de `esboco/`. A pasta é criada se não existir. Exemplos:

```
node esboco/ferramentas/captura.mjs "abrir=vscode,setup" .ai/desktop/tmp/leiame/desktop.png
node esboco/ferramentas/captura.mjs "abrir=curriculo&tema=light" .ai/desktop/tmp/leiame/celular.png 390 844
node esboco/ferramentas/captura.mjs "semchat=1&abrir=impressao&impressao.layout=moderno&impressao.ocultar=projetos,idiomas" .ai/desktop/tmp/leiame/curriculo.pdf
node esboco/ferramentas/captura.mjs "abrir=setup&semchat=1" .ai/desktop/tmp/leiame/setup.html
node esboco/ferramentas/captura.mjs "cmd=abre o vscode" .ai/desktop/tmp/leiame/chat.png --falhar-com-erros --avaliar="SO.janelas().map(j => j.app).join(',')"
```

- `.png` é a tela; `.pdf` é o que sairia na impressora (o currículo em uma página A4); `.html` é a página final, para procurar texto.
- A ferramenta imprime uma linha JSON: `saida`, `largura`, `altura`, `pronto`, `erros` (exceções e `console.error` da página), `avaliar` e `avisos` (o que o navegador reclamou sem ser erro, por exemplo o iframe de Fotos recusado). Se não gerar o arquivo, `saida` vem `null`, aparece o campo `falha` e o código de saída é 1.
- `--falhar-com-erros` faz sair com código 2 quando `erros` não está vazio. `--antes="<js>"` roda um trecho na página antes da captura. `--avaliar="<js>"` devolve o valor de uma expressão. `--http` usa o servidor local (que precisa estar no ar na porta 4780) em vez de abrir o arquivo.
- Procura o Chrome e o Edge nas pastas padrão do Windows. Em outro sistema, ou com o navegador em outro lugar, defina a variável `CAPTURA_NAVEGADOR` com o caminho do executável.

## Limites conhecidos e decisões do Marcos

- **Fotos não aparece dentro da janela.** O servidor de `fotos.marcospaulo.dev` proíbe ser aberto em iframe por outro site (`Content-Security-Policy: frame-ancestors 'self'` e `X-Frame-Options: SAMEORIGIN`). A janela explica e oferece "Abrir em outra aba". Para aparecer: no servidor de Fotos, incluir o domínio da página em `frame-ancestors`, tirar o `X-Frame-Options` e trocar o `Cross-Origin-Resource-Policy: same-origin` (que faz a janela avisar que "pode não ter carregado"); depois apagar a linha de Fotos em `SITES_QUE_RECUSAM`, em `js/app-navegador.js`.
- **Repositórios dependem da API do GitHub sem token**: 60 pedidos por hora por IP. A lista boa fica guardada 10 minutos no navegador e é conferida campo a campo antes de aparecer; guarda adulterada é descartada. Estourado o limite, o VSCode e o chat avisam e dão o link do perfil.
- **O único repositório público hoje é um fork**, e o README que aparece é o do projeto original, escrito por outra pessoa. Decidir: esconder forks ou marcar no chat (o VSCode já mostra a etiqueta "Fork").
- **README de repositório aparece simplificado**: sem imagens, sem HTML, tabela como lista, e só os primeiros 40.000 caracteres. Uma linha avisa, e "Ver no GitHub" fica no cabeçalho. Um README montado para pesar pode segurar a aba por cerca de um segundo.
- **Os ícones vêm do Iconify em tempo de execução.** Se o serviço falhar ou demorar, entra um desenho próprio no lugar. Opção: trazer os SVG usados para dentro do projeto e não depender de ninguém.
- **Os dados do currículo são de 21/12/2025.** O currículo não cita o Claude Code: o que o chat responde sobre isso vem de uma nota escrita à parte (`DADOS.notas`). Também não traz nível de habilidade, só de idioma: perguntado pelo nível, o chat diz que consta e que não tem essa informação. Atualizar antes de publicar.
- **No papel, LinkedIn, Instagram e GitHub saem só com o nome**, sem o endereço escrito. No PDF o link funciona.
- **Um link direto envia no máximo 10 frases ao chat**, e cada mensagem vale até 600 caracteres, digitada ou vinda do link. O resto é descartado, com aviso.
- **O chat é de regras.** Responde bem ao que foi previsto e de lado ao resto: "ele foi gerente na Viva Rio?" mostra a experiência registrada sem dizer "não"; "ele usava php no emprego anterior?" responde pelo currículo todo, sem olhar aquele emprego; "quais formatos de currículo existem?" mostra o resumo; "imprime o currículo, mas não imprime os projetos" abre a impressão com Projetos; lista com quatro itens responde três. Nenhum caso conhecido afirma algo falso sobre o Marcos.
- **Em telas com cerca de 1024 px de largura** a janela nova abre por cima do chat. No celular toda janela fica maximizada e o menu de aplicativos é o caminho para trocar de app.
- **O gerador de `dados.js` e os JSON de origem ficam fora do repositório** (seção "Como atualizar os dados"). Decidir se vêm para dentro de `esboco/`.
- **Não foi verificado**: Edge, Firefox e Safari, leitor de tela, toque e teclado físicos, a caixa de impressão e o papel. O `cerebro.js` usa recursos de expressão regular que o Safari anterior ao 16.4 não tem; nele o chat mostra "O assistente não carregou".

## O que falta para virar produto no `apps/web`

1. **Portar a tela** para o Vue do `apps/web` (Vue 3, Pinia, Vue Router, Vite): o `SO` vira a store de janelas, cada `app-*.js` vira um componente. Os tokens de `css/base.css` já repetem os nomes de cor de `apps/web/src/assets/css/seilaColor.css`.
2. **Dados pela API** (`/api/curriculo`, `/api/setup`, `/api/servers`) em vez de `dados.js`. O esboço já confere o esquema de todo endereço que vira link, imagem ou iframe (`Util.enderecoSeguro`); o porte precisa manter essa conferência, porque aí o dado passa a vir da rede.
3. **O endpoint do chat** no `apps/api`, com limite de pedidos por IP. A regra de confirmação já está no `Cerebro.executar`. Falta o endpoint, o prompt e a validação com as frases do teste.
4. **Antes de publicar em qualquer domínio**: as duas travas que faltavam já existem (a lista de repositórios guardada no navegador é conferida antes de aparecer, e um link envia no máximo 10 frases). Falta decidir sobre o iframe de Fotos e ver a página no domínio real, o que o esboço não testou.
5. **Testes no fluxo do repositório.** Os três testes do esboço não rodam no `npm test` da raiz.
6. **Decisões acima**: Fotos, forks, ícones, endereços no papel, dados do currículo, gerador e JSON de origem.
