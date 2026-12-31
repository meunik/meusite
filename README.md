# meusite: o portfólio como um sistema operacional

Portfólio do Marcos em Vue 3, Pinia, Tailwind 4 e TypeScript, na versão 3. Começa numa tela de bloqueio e abre uma área de trabalho com o **Marcos Code** (um chat que responde sobre o Marcos e controla a página), VSCode, Currículo, Impressão, Meu Setup, Fotos, Projetos e Configurações. O visual acompanha o sistema de quem visita: Windows, macOS ou Linux.

O currículo, o setup e os projetos vão dentro do build, que é estático. Um servidor pequeno (`servidor/`) cuida do que não pode ir: os arquivos que os visitantes salvam no VSCode e o álbum de fotos.

## Instalar

Com o Node 22 (conferido no 22.19, com o npm 10.9), na raiz do projeto:

```
npm ci
```

Ele instala exatamente o que está no `package-lock.json`, sem alterá-lo. As versões do `package.json` são fixas.

- Para instalar, use `npm ci`, não `npm install`: o npm 10 reescreve partes da trava.
- **Não apague o `package-lock.json`**: sem ele, o `npm install` do npm 10 quebra com `Cannot read properties of null (reading 'edgesOut')`. Se precisar gerá-lo de novo, use `npx npm@11 install` e confira depois com `npm ci`.

## Rodar

| Para | Comando |
|---|---|
| Desenvolver, em `http://localhost:5180` | `npm run dev` |
| Testar | `npm run test` |
| Conferir os tipos | `npm run typecheck` |
| Conferir os padrões do projeto | `npm run padroes` |
| Construir em `dist/` | `npm run build` |
| Ver o que foi construído, em `http://localhost:4173` | `npm run preview` |
| Subir no Docker, em `http://localhost:9001`, atualizando a cada arquivo salvo | `docker compose up -d --build` |
| Subir no Docker igual à produção | `docker compose -f docker-compose.yml up -d --build` |
| Publicar em `https://marcospaulo.dev` | `npm run deploy` |

O `build` gera também o `dist-servidor/`. O `dev` e o `preview` já trazem o `/api/` junto; no container, o nginx entrega o `dist/` e repassa o `/api/` para o Node. Servido sozinho, o `dist/` funciona, mas sem salvar arquivos e sem fotos. Ele espera ficar na raiz do endereço, não numa subpasta.

## Publicar

1. Copie `.env.example` para `.env` e preencha `SSH_USER` e `SSH_PASSWORD`. O que faltar é perguntado na hora.
2. Com o Docker aberto, rode `npm run deploy`.

O script constrói a imagem aqui, envia por SSH e troca o container `meusite` no servidor, na porta 9001. Se o novo não responder em 20 tentativas, o anterior volta ao ar sozinho. No fim, ele mostra o comando para voltar à versão anterior, que fica parada no servidor.

Imagem, nome do container, porta e volume vêm do `docker-compose.yml`. O volume `meusite-dados` guarda os arquivos dos visitantes e sobrevive à troca do container. Versão nova: mude a tag da imagem ali e o `version` do `package.json`. `npm run deploy -- --no-push` só constrói a imagem.

## Pastas

```
src/
  abertura/          o carregamento da página e o minigame, que vão dentro do index.html
  aplicacoes/<id>/   uma pasta por aplicação, com registro.ts
  arranque/          links diretos, ordem de abertura, pré-carga das aplicações
  cerebro/           o que o Marcos Code entende e responde (sem Vue)
  componentes/       base, bloqueio, conteudo, gestos, janelas, perfil, sistema
  composables/       arrastar, reordenar, redimensionar, pele, relógio
  dados/json/        os fatos sobre o Marcos
  estilos/           tokens.css, base.css, papeis.css, temas/, materiais/, peles/
  icones/desenhos/   ícones próprios (app:<nome>)
  servicos/          API do GitHub, arquivos de 24 horas e fotos
  sistema/           listas de temas, papéis, peles e aplicações; ações
  stores/            Pinia: janelas, preferências, bloqueio, conversa, avisos, GitHub
  tipos/  utilitarios/
  vitrine/           catálogo dos componentes, só em desenvolvimento
servidor/            o /api/: arquivos de 24 horas e fotos (Node, sem dependências)
ferramentas/         captura, padrões, ícones, deploy e roteiros de navegador
testes/              Vitest
public/              arquivos servidos como estão (ícone da página)
esboco/              a referência visual, em HTML puro
```

Com o `dev` no ar, `http://localhost:5180/?vitrine=1` mostra os componentes.

`esboco/` é a referência visual aprovada. **Não apagar nem editar.** Para ver: `node esboco/ferramentas/servidor.mjs 4780` e abrir `http://localhost:4780`.

## Padrões

- **Tailwind só por `.css`**: não existe `tailwind.config`. As cores são variáveis em `estilos/temas/` (e `estilos/materiais/`, para o vidro), viram classes em `estilos/tokens.css` e nenhum componente escreve cor direta.
- **Sem bordas**: o que separa é a cor do fundo. Exceções: `aplicacoes/vscode/`, o interior do `aplicacoes/marcos-code/` (copiam visual conhecido) e a folha impressa. Cantos arredondados vêm dos tokens.
- **Componente pequeno**: até cerca de 120 linhas. Antes de criar, procure em `componentes/base/`, `conteudo/` e `perfil/`; se faltar pouco, acrescente uma propriedade.
- **Pele não é componente**: o que é número ou cor fica em `estilos/peles/`, o que é estrutura em `sistema/peles.ts`. Nada de `BarraWindows.vue`.
- **Ícones** não usam rede: escreva o nome (`lucide:printer`, `app:setup`) entre aspas em `src/` e o build embute o desenho. Conjuntos: devicon, grommet-icons, logos, lucide, material-icon-theme, mdi, vscode-icons e os próprios (`app:`).

`npm run padroes` cobra cor direta, borda, tamanho de `.vue` e dependência fora da lista.

## Criar

### Um tema

1. Copie `src/estilos/temas/light.css` para `src/estilos/temas/oceano.css`, troque o seletor para `[data-tema="oceano"]` e mude as cores. Mantenha todas as variáveis e acerte o `color-scheme` (`light` ou `dark`).
2. Em `src/estilos/principal.css`, junto dos outros temas: `@import "./temas/oceano.css";`
3. Em `src/sistema/temas.ts`: `{ id: 'oceano', nome: 'Oceano', tipo: 'claro' }`.

Ele aparece em Configurações e em `?tema=oceano`. O `npm run test` confere o contraste.

### Um fundo

O tema dá as cores; o fundo diz como as superfícies se comportam (cor cheia ou vidro), e qualquer fundo funciona com qualquer tema. Um fundo só escolhe um **material** para cada parte da tela, em `src/sistema/fundos.ts`:

```ts
{ id: 'janelasDeVidro', nome: 'Janelas de vidro', resumo: 'Barra e menus normais', vidro: true, geral: 'solido', janelas: 'liquidGlass' }
```

`geral` vale na página toda (barra, menus, ícones e avisos); `janelas`, quando elas são diferentes do resto; `emUso`, quando a janela da frente é diferente das outras. Com os materiais que já existem, basta a linha: ele aparece em Configurações, em `?fundo=janelasDeVidro` e no chat.

Material novo:

1. Crie `src/estilos/materiais/neblina.css` com o seletor `[data-material="neblina"]`. O que os vidros têm em comum já vem de `vidro.css`; defina quanto se vê através (`--janela-bg`, `--bg-menu`, `--bg-barra`) e como (`--vidro` e `--vidro-barra`, o desfoque). `--brilho`, `--raio-botao`, `--miolo` e `--moldura` são opcionais; veja `liquidGlass.css` e `aero.css`. Cor, só a partir das variáveis do tema.
2. Em `src/estilos/principal.css`, junto dos outros materiais: `@import "./materiais/neblina.css";`
3. Acrescente o id em `materiais`, no `src/sistema/fundos.ts`, e use em algum fundo.

Quem não escolheu nenhum fica com o do sistema: Fosco no Windows e no Android, Liquid Glass no macOS e no iOS, e Janelas de vidro no Linux (campo `fundo` em `src/sistema/peles.ts`).

O `npm run test` mede o contraste de cada tema com cada material.

### Uma aplicação

Crie `src/aplicacoes/notas/` com dois arquivos. `registro.ts`:

```ts
import type { DefinicaoApp } from '@/tipos/aplicacoes'

export default {
  id: 'notas',
  titulo: 'Notas',
  icone: 'lucide:notebook-pen',
  componente: () => import('./Notas.vue'),
  largura: 640,
  altura: 480,
  larguraMinima: 360,
  alturaMinima: 300,
  ordem: 65
} satisfies DefinicaoApp
```

`Notas.vue`:

```vue
<script setup lang="ts">
import Secao from '@/componentes/base/Secao.vue'
import type { ArgsApp } from '@/tipos/sistema'

defineProps<{ args: ArgsApp }>()
</script>

<template>
  <div class="rolagem min-h-0 flex-1 p-4">
    <Secao titulo="Notas">
      <p class="text-texto-principal">{{ args.texto ?? 'Nada por aqui.' }}</p>
    </Secao>
  </div>
</template>
```

Nenhuma lista precisa ser editada: ícone, menu e `?abrir=notas&notas.texto=oi` já funcionam. Opcionais no registro: `apelidos`, `ampla`, `larga`, `fixoNaBarra`, `naArea`, `noMenu`, `cabecalho`, `dentroDe`. Com `dentroDe: 'configuracoes'` ela vira uma página de Configurações, como Meu Setup e Projetos: mantém ícone, link e nome no chat, mas não tem janela própria nem lugar na barra. Para o **chat** abrir pelo nome é preciso ensinar também o vocabulário do cérebro.

### Um papel de parede

Uma linha em `src/sistema/papeis.ts` e o desenho em `src/estilos/papeis.css`, em `.papel[data-papel="<id>"]`, só com tokens, para seguir o tema.

### Uma pele

Acrescente o id ao tipo `Pele` (`src/tipos/sistema.ts`), a definição em `src/sistema/peles.ts` (inclusive o fundo padrão e, em `ajustes`, a forma da tela de Configurações), o `src/estilos/peles/<id>.css` com o `@import` em `principal.css` e a variante em `tokens.css`. O `typecheck` aponta o que faltar.

Android e iOS são peles de celular: o campo `celular` diz como são a tela inicial, a lista de aplicativos e o cabeçalho, e os componentes ficam em `src/componentes/celular/`. Nelas o site começa na tela inicial, mostra um aplicativo por vez e o voltar do aparelho volta uma tela (`retorno.ts`). O navegador é reconhecido em `detectarPele`; iPad e tablet Android ficam com a pele de computador. No computador, veja com `?so=android` ou `?so=ios` numa janela estreita. `tituloPequeno` no `registro.ts` da aplicação tira o título grande do iOS.

No celular, nada que se move usa `backdrop-filter` nem `filter`: refazer o desfoque a cada quadro trava aparelhos de verdade. O fundo do aplicativo é um degradê com as cores do papel (`FundoDeCelular.vue`), e os gestos só mexem em `transform`, `translate` e `opacity`. Todo gesto parte de `usePuxada.ts`. Os aplicativos abertos em cartões são as próprias janelas, menores (`src/stores/abertos.ts` e `useCartao.ts`). Para pôr uma linha e botões no alto do aplicativo, use `definirNoAlto`, de `useJanelaAtual()`.

## Atualizar os dados

Currículo (com os projetos), setup e aplicações ficam em `src/dados/json/`. Os meses de início do tempo de profissão, que aparece no bloqueio e no Currículo, ficam em `src/dados/carreira.ts`. Em `trabalhos.json`, os cinco primeiros projetos de cada empresa são os que o Currículo mostra. Edite o arquivo, rode `npm run test` e publique de novo: o currículo da página, o da impressão, o do VSCode e as respostas do chat saem todos daqui.

A tela de Projetos junta os `projetos` do currículo com as aplicações. Aplicação de **mesmo nome** que um projeto não se repete: dá a imagem e o botão que abre a página dela aqui dentro. No projeto, `icone` é opcional (sem ele, uma pasta), `situacao` é a etiqueta do que ainda não está pronto ("Em desenvolvimento") e `publicacao` (`{ "onde", "url" }`) cria o botão da loja.

Os **projetos de trabalho** ficam em `trabalhos.json`, por empresa. São sistemas de clientes e empregadores: só o que cada um faz e onde o Marcos atuou, sem link, imagem, endereço nem nome de pessoas (o teste barra endereço). `papel` diz o tamanho da participação, e `situacao` só marca o que é protótipo. Aparecem na tela de Projetos e no chat, e não no currículo nem na impressão.

A **vida pessoal** (casamento, filhos, gato e a foto) fica em `pessoal.json`, e só o chat usa. Os textos vão para a tela como estão; `esposa` e `gato` são os nomes que o chat reconhece na pergunta. A foto é `src/dados/imagens/esposa-e-gato.webp`; ao trocar, acerte a largura e a altura no JSON.

O teste aponta campo obrigatório vazio ou fora do formato e ícone que não exista nos conjuntos. Ele também pergunta ao chat sobre cada nome que está nos dados. Os testes de `testes/cerebro/` usam uma foto fixa dos dados (`testes/cerebro/fatos/`), que não precisa acompanhar as mudanças.

## Os arquivos de 24 horas

Dois cliques na área livre ao lado das abas do VSCode criam um arquivo, que só entra no DIRETÓRIO depois de salvo com `Ctrl+S`. Salvo, ele vai para o servidor, ganha um endereço (`/teste.txt/`; dois abertos, `/teste.txt/teste/`) e qualquer pessoa pode ler e mudar. O chat lista, lê e abre.

- Dura 24 horas a partir do primeiro salvamento. A barra de baixo mostra quanto falta. Se alguém estiver com ele aberto quando o prazo acabar, ganha mais 24.
- Arquivo vazio que ninguém tem aberto é apagado depois de 1 minuto.
- A barra de baixo mostra quantas pessoas estão com ele aberto. Conta quem o tem numa aba do VSCode do site; o mesmo navegador conta uma vez só, mesmo com várias janelas.
- O botão direito na área livre do DIRETÓRIO cria arquivo ou pasta e recolhe ou expande tudo. Num arquivo, abre ao lado, mostra no chat, compartilha, copia, renomeia e exclui (`src/aplicacoes/vscode/menu/`). Excluir uma pasta apaga todos os arquivos dentro dela. Qualquer visitante pode renomear e excluir; os arquivos da própria página ninguém pode.
- Mora na pasta `Arquivos` ou, se houver uma criada por visitante selecionada no DIRETÓRIO, nela. O nome não se repete nem em pastas diferentes, porque é ele o endereço. Pasta sem arquivo só existe na página de quem criou, até recarregar.
- Depois do primeiro `Ctrl+S`, o que se escreve sobe sozinho e aparece na hora em todos os computadores com o arquivo aberto. Não há dono nem senha: quem tem o endereço muda.
- Duas pessoas escrevendo ao mesmo tempo: em trechos diferentes, ficam as duas mudanças; no mesmo trecho, vale a de quem salvou por último.
- Abrir um endereço nunca cria arquivo: se não existe, a página avisa.
- O DIRETÓRIO mostra todos, para todos. No chat, `/arquivos` ou perguntar ("tem algum arquivo no VSCode?") lista os mesmos.
- Limites: 100 KB por arquivo, 300 arquivos ao mesmo tempo, 20 novos por hora e 600 salvamentos por minuto por visitante, 20 páginas com o VSCode aberto por visitante e 300 no total.

Cada um é um `.json` em `/dados`, no container (em `.dados/`, no `npm run dev`). **Para tirar um do ar antes da hora, apague o `.json` dele**; o nome do arquivo está dentro.

O tempo real é um canal só de ida (`/api/ao-vivo`, Server-Sent Events, em `servidor/aoVivo.ts`): avisa o que mudou, e a página busca o texto. Cada salvamento diz de que versão partiu; se já houver outra, o servidor recusa, e a página junta as duas (`src/utilitarios/fundir.ts`) e tenta de novo. Quem cuida disso no navegador é `src/aplicacoes/vscode/stores/sincronia.ts`. A mesma página conta o que tem aberto por `POST /api/vendo`, e `servidor/presenca.ts` guarda isso só na memória. Um proxy na frente do container não pode juntar as respostas desse endereço em blocos nem cortar conexão calada por menos de 15 s.

As regras do nome e da pasta ficam em `src/utilitarios/arquivoSalvo.ts`, e valem na página e no servidor. Item novo na raiz do VSCode precisa entrar nos nomes reservados dali, e pasta nova, nas pastas do site; o teste cobra.

## O Marcos Code

Não há LLM hoje: são regras em TypeScript, e a resposta sai na hora, sem rede. O caminho de cada mensagem:

1. `src/cerebro/conversa/resolver.ts` completa a mensagem com o que foi dito antes ("e antes disso?", "me fala do segundo").
2. `src/cerebro/interpretar.ts` escolhe ferramentas de um catálogo fixo, sem escrever nenhuma frase.
3. `src/cerebro/executar.ts` monta a fala lendo `src/dados/json/` e devolve as ações (abrir janela, trocar tema, imprimir).

**Para pôr uma LLM, troque só o passo 2**: ela recebe a pergunta e devolve `{ chamadas }` do mesmo catálogo. Os fatos continuam saindo dos dados. A chave da LLM precisa ficar num servidor seu, nunca nesta página.

A memória vale enquanto a janela está aberta; `/limpar` a apaga.

## Abertura

O `ferramentas/plugin-abertura.ts` põe o conteúdo de `src/abertura/` dentro do `index.html`, com as cores de `estilos/temas/` e os papéis de parede de `estilos/papeis.css`: o desenho aparece antes de qualquer outro arquivo chegar, sobre o papel que o visitante escolheu. O site baixa e se monta por baixo. A abertura fica pelo menos 2,8 s na tela e leva 1,5 s para sair (`MINIMO` e `SAIDA` em `abertura.ts`; a saída também está em `abertura.css`).

Espaço, ou um toque no convite, começa o minigame. Com ele em andamento a página não entra sozinha: espera o Enter ou o botão. A regra do jogo está em `jogo.ts`, sem tela, e o recorde fica no navegador do visitante. Os carregamentos de dentro das janelas (`Carregando.vue`) usam o mesmo `personagem.svg`, sem o jogo.

## Links diretos

| Parâmetro | Efeito |
|---|---|
| `abrir=curriculo,vscode` | Abre aplicações, por id ou apelido |
| `<app>.<chave>=valor` | `curriculo.secao=formacao`, `impressao.layout=moderno`, `impressao.ocultar=projetos`, `setup.destaque=gpu`, `configuracoes.aba=papel` (`tema`, `fundo`, `papel`, `sistema`, `setup`, `aplicacoes`), `vscode.arquivo=Setup.json`, `projetos.empresa=B2Fly` |
| `cmd=quem é o marcos?` | Envia ao chat depois de destravar. Até 10 por link, 600 caracteres cada |
| `tema=light` `fundo=liquidGlass` `papel=aurora` `so=macos` | Valem só naquela visita |
| `max=1` | Maximiza a última janela aberta |
| `semchat=1` | Não abre o Marcos Code (ignorado se houver `cmd`) |
| `bloqueio=0` `rapido=1` | Pula o bloqueio; sem animação nem abertura |
| `github=falha` | Simula o GitHub fora do ar |

Exemplo: `http://localhost:5180/?abrir=impressao&impressao.layout=moderno&impressao.ocultar=projetos`

## Teclado

| Onde | Teclas |
|---|---|
| Em qualquer lugar | `Ctrl+L` bloqueia a tela; `Ctrl+P` abre Imprimir currículo e, com ela na frente, imprime a folha |
| Abertura | Espaço (ou seta para cima) começa o jogo, pula e recomeça; Enter ou Esc entram no site |
| Bloqueio | Qualquer tecla entra; Tab percorre as redes |
| Barra de título | Setas movem, Shift+setas redimensionam, Enter maximiza e restaura |
| Barra, ícones e abas do VSCode | Shift+setas mudam a ordem |
| Abas do VSCode | Setas trocam, Delete fecha |
| Texto do VSCode | `Ctrl+S` salva |
| Foto aberta | Setas trocam, Esc fecha |
| Divisas do VSCode | Setas redimensionam |
| Chat | Seta para cima repete a última mensagem; `/` lista os comandos |
| Menu | Setas, Enter, Esc |

Com o foco dentro de um site embutido, a tecla é dele e os atalhos não chegam à página.

## Ferramentas de conferência

`captura` abre a página num Chrome sem janela e salva imagem, PDF ou HTML. Precisa do Chrome instalado. A saída não pode ficar em `src/`, `testes/`, `ferramentas/`, `public/` nem `esboco/`; use `.ai/tmp/`, que o git ignora:

```
npm run captura -- "tema=light&abrir=curriculo" .ai/tmp/tela.png 1440 900 --so=macos
```

Os roteiros de `ferramentas/roteiros/` usam a página como um visitante e devolvem `certas`, `total` e `falhas`:

```
npm run captura -- "github=falha" .ai/tmp/fim.png 1440 900 --animado --passos=ferramentas/roteiros/janelas.mjs
```

| Roteiro | O que faz |
|---|---|
| `abertura` | Entrada e saída aos poucos, o minigame, o recorde e o espaço durante a saída (passe `semchat=1`, `--animado` e `--so`; também em `390 844`) |
| `janelas`, `abrir` | Abrir, minimizar, maximizar, mover, redimensionar, fechar |
| `arquivos` | Criar, salvar, endereço, outro visitante, chat, `Ctrl+L` e `Ctrl+P` (passe `--so=windows`). Deixa dois arquivos `roteiro` no servidor por 24 horas |
| `fotos` | A grade, a foto aberta e a aba do VSCode |
| `menu-dos-arquivos` | Botão direito nos arquivos: as opções, copiar, compartilhar, ao lado, quantas pessoas, renomear, chat e excluir (passe `--so` e 1440 900). Apaga o que criou |
| `diretorio-e-curriculo` | Botão direito na área livre do DIRETÓRIO, README na largura toda, tempos no bloqueio e o caminho do Currículo até os projetos de cada empresa (passe `semchat=1`, `1440 900`, `--animado` e `--so`) |
| `menu-da-barra` | Botão direito na barra: janela, fixar e desafixar (passe `--so`) |
| `impressao` | Modelo e seções trocados por clique, chat e link; também em `390 844` |
| `recrutador` | Bloqueio, perguntas, currículo e PDF |
| `dev` | Reordenar, VSCode, tema, fundo, papel e sistema, recarregar |
| `conversa` | 37 conversas digitadas (`PARTE=1` a `4`, variável de ambiente) |
| `teclado` | Tudo sem mouse (passe `--so=windows`, `macos` ou `linux`) |
| `celular` | Só toque, em `390 844` |
| `android-ios` | Android e iPhone reconhecidos: bloqueio, tela inicial, gestos, voltar, deitado (`APARELHO=ios`, variável de ambiente, para o iPhone) |
| `links` | Links diretos e valores inválidos |
| `guardado-com-lixo` | Preferências corrompidas |
| `resolucoes` | Cinco tamanhos de tela: rolagem, cortes, contraste |
| `sem-rede` | Rede cortada. Só contra o build: `preview` no ar e `--endereco=http://127.0.0.1:<porta>` |

O cabeçalho de cada arquivo traz os parâmetros que ele espera.

## O que depende de rede

Repositórios e README do GitHub (60 consultas por hora por visitante, sem login), a foto do perfil, Fotos e as aplicações externas. Sem rede cada um avisa, e o resto continua funcionando.

### Fotos

`fotos.marcospaulo.dev` recusa ser aberto dentro de outra página (`X-Frame-Options` e `Cross-Origin-Resource-Policy`, que o Immich manda sempre). Por isso a galeria é daqui: o `servidor/fotos.ts` busca a lista e as imagens reduzidas do link público que está em `src/dados/fotos.ts`. Foto nova no álbum aparece em até 10 minutos, sem publicar de novo.

## Limites conhecidos

- Precisa de navegador de 2024 em diante (usa `light-dark()` no CSS). Conferido só no Chrome.
- O sistema é adivinhado pelo navegador; quem quiser troca em Configurações.
- Tema, papel, sistema, ordens e abas do VSCode ficam guardados no navegador do visitante. Posição de janela e conversa, não.
- No VSCode, arquivo novo que não foi salvo com `Ctrl+S` se perde ao recarregar. Mexer nos arquivos que já vêm com a página não muda a página: salvar ali cria uma cópia de 24 horas.
- O chat entende o que as regras preveem. Fora disso, diz que não sabe ou pergunta de volta.
