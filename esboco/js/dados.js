/* dados.js: window.DADOS, a única fonte de fatos sobre o Marcos (T-002).
   curriculo, setup e aplicacoes são cópia fiel de .ai/desktop/dados/*.json, gerada por script:
   não corrija nem acrescente nada à mão (testes/dados.test.mjs compara com os JSON). */
(function (raiz) {
  'use strict';

  var DADOS = {
    curriculo: {
      "_id": "6959eca1b938a3c46a5044db",
      "informacoesPessoais": {
        "nome": "Marcos Paulo",
        "sobreNome": "Chagas da Silva",
        "arroba": "meunik",
        "cargo": "Desenvolvedor Full Stack",
        "email": "marcostrab@hotmail.com",
        "foto": "https://avatars.githubusercontent.com/u/50606021?v=4",
        "resumo": "Desenvolvedor **Full Stack** com **6+ anos de experiência** em sistemas web de médio e grande porte, com forte atuação em **saúde pública**, **sistemas críticos**, **modernização de legados** e **entregas orientadas a negócio**. Experiência sólida com **PHP/Laravel**, **Vue.js**, **Docker**, **MySQL** e integração com **APIs governamentais**. Perfil autônomo, com visão de produto, foco em performance, segurança (LGPD) e escalabilidade."
      },
      "links": [
        {
          "tipo": "cidade",
          "titulo": "Rio de Janeiro/RJ",
          "url": null,
          "icone": "grommet-icons:location"
        },
        {
          "tipo": "email",
          "titulo": "marcostrab@hotmail.com",
          "url": "mailto:marcostrab@hotmail.com",
          "icone": "grommet-icons:mail"
        },
        {
          "tipo": "linkedin",
          "titulo": "LinkedIn",
          "url": "https://www.linkedin.com/in/marcospaulo505058185/",
          "icone": "grommet-icons:linkedin"
        },
        {
          "tipo": "instagram",
          "titulo": "meunikmp",
          "url": "https://www.instagram.com/meunikmp",
          "icone": "grommet-icons:instagram"
        },
        {
          "tipo": "github",
          "titulo": "GitHub",
          "url": "https://github.com/meunik",
          "icone": "grommet-icons:github"
        }
      ],
      "habilidades": [
        {
          "categoria": "Frontend",
          "itens": [
            {
              "nome": "Vue.js",
              "icone": "devicon:vuejs"
            },
            {
              "nome": "JavaScript",
              "icone": "devicon:javascript"
            },
            {
              "nome": "TypeScript",
              "icone": "devicon:typescript"
            },
            {
              "nome": "React Native",
              "icone": "devicon:reactnative"
            },
            {
              "nome": "HTML5/CSS3",
              "icone": "devicon:html5"
            },
            {
              "nome": "Tailwind CSS",
              "icone": "devicon:tailwindcss"
            },
            {
              "nome": "Bootstrap",
              "icone": "devicon:bootstrap"
            },
            {
              "nome": "jQuery",
              "icone": "devicon:jquery"
            }
          ]
        },
        {
          "categoria": "Backend",
          "itens": [
            {
              "nome": "Laravel",
              "icone": "devicon:laravel"
            },
            {
              "nome": "PHP",
              "icone": "devicon:php"
            },
            {
              "nome": "Node.js",
              "icone": "devicon:nodejs"
            },
            {
              "nome": "Python",
              "icone": "devicon:python"
            },
            {
              "nome": "MySQL",
              "icone": "devicon:mysql"
            }
          ]
        },
        {
          "categoria": "Ferramentas",
          "itens": [
            {
              "nome": "Git",
              "icone": "devicon:git"
            },
            {
              "nome": "Docker",
              "icone": "devicon:docker"
            },
            {
              "nome": "Figma",
              "icone": "devicon:figma"
            },
            {
              "nome": "Copilot",
              "icone": "devicon:githubcopilot"
            },
            {
              "nome": "Linux",
              "icone": "devicon:linux"
            },
            {
              "nome": "MacOS",
              "icone": "devicon:apple"
            }
          ]
        }
      ],
      "experiencia": [
        {
          "cargo": "Desenvolvedor Full Stack",
          "empresa": "SPDM - Complexo Regulador do Município do Rio de Janeiro",
          "periodo": "03/2022 - Presente",
          "descricao": "Atuação no desenvolvimento e manutenção de sistemas utilizados por **hospitais municipais, clínicas da família e UPAs**, integrados ao ecossistema de saúde pública do RJ.",
          "realizacoes": [
            "Desenvolvimento e manutenção de **+11 sistemas internos**, incluindo o **portal principal da regulação**.",
            "Integração com APIs governamentais de saúde (**SISGER**, **VITACARE**, **CADWEB**).",
            "Modernização de interfaces utilizando Vue 3 + Tailwind CSS, elevando usabilidade e padronização visual.",
            "**Migração de sistemas legados em PHP puro para Laravel**, além de estruturação de novos projetos já no framework.",
            "Criação de **pipelines de CI/CD** para backend e frontend, automatizando deploy e reduzindo falhas.",
            "Atuação com **autonomia técnica** na definição de arquitetura e início de novos projetos."
          ],
          "stacks": [
            "devicon:php",
            "devicon:laravel",
            "devicon:vuejs",
            "devicon:javascript",
            "devicon:tailwindcss",
            "devicon:bootstrap",
            "devicon:mysql",
            "devicon:git",
            "devicon:docker"
          ]
        },
        {
          "cargo": "Desenvolvedor Backend",
          "empresa": "Viva Rio - Complexo Regulador do Município do Rio de Janeiro",
          "periodo": "06/2021 - 02/2022",
          "descricao": "Coordenei a **migração** de sistemas legado **PHP** para **Laravel**, e auxiliei na criação de novos projeto já em laravel.",
          "realizacoes": [],
          "stacks": [
            "devicon:php",
            "devicon:laravel",
            "devicon:mysql",
            "devicon:git"
          ]
        },
        {
          "cargo": "Estagiário / Desenvolvedor Full Stack / DevOps",
          "empresa": "B2Fly",
          "periodo": "06/2019 - 05/2021 + Freelas",
          "descricao": "Atuação em projetos web e mobile, com foco em **deploy**, manutenção evolutiva e suporte a sistemas em produção. Responsável pela publicação e atualização de aplicações nas lojas **App Store** (**iOS**) e **Google Play** (**Android**), além de melhorias contínuas em sistemas novos e legados.",
          "realizacoes": [
            "**Responsável por deploy web** e publicação de aplicativos nas lojas **App Store** (**iOS**) e **Google Play** (**Android**).",
            "Implementação de melhorias em sistemas novos e legados.",
            "Desenvolvimento de novas funcionalidades e suporte contínuo à operação."
          ],
          "stacks": [
            "devicon:php",
            "devicon:laravel",
            "devicon:lumen",
            "devicon:vuejs",
            "devicon:javascript",
            "devicon:tailwindcss",
            "devicon:bootstrap",
            "devicon:mysql",
            "devicon:git",
            "devicon:docker",
            "logos:apple-app-store",
            "logos:google-play-icon"
          ]
        },
        {
          "cargo": "Auxiliar de Serviços Notariais / Desenvolvedor",
          "empresa": "22º Ofício De Notas - RJ",
          "periodo": "04/2016 - 05/2019 + Freelas",
          "descricao": "Trabalhava em Atendimento ao cliente. Prestativamente auxiliava em assuntos gerais Informáticos, navegação em Browser, manutenção de micros, Word, planilhas de Excel e outros. Futuramente **responsável pelo desenvolvimento completo do site institucional do cartório, com foco em performance, acessibilidade, SEO e conformidade legal**.",
          "realizacoes": [
            "Desenvolvimento site moderno e responsivo, dinâmico, com temas Dark, Light e automático conforme sistema do usuário.",
            "**SEO avançado**, alcançando **1ª posição no Google** para buscas relacionadas ao cartório + número 22.",
            "Conduzi a adequação à **LGPD** após notificação da **ANPD**, com **criptografia AES-256 (MySQL TDE)** e **TLS 1.3**, sistema de **consentimento rastreável** e **documentação para auditoria**, entregando o projeto **100% em conformidade no prazo regulatório**."
          ],
          "stacks": [
            "devicon:php",
            "devicon:laravel",
            "devicon:vuejs",
            "devicon:typescript",
            "devicon:tailwindcss",
            "devicon:mysql",
            "devicon:git",
            "devicon:docker"
          ]
        }
      ],
      "formacao": [
        {
          "curso": "Sistema De Informação",
          "instituicao": "Universidade Estácio de Sá (Nova América) | Rio de Janeiro",
          "periodo": "Formado em 07/2022",
          "status": "Concluído"
        },
        {
          "curso": "Matemática",
          "instituicao": "UERJ Maracanã | Rio de Janeiro",
          "periodo": "Incompleto",
          "status": "Incompleto"
        }
      ],
      "projetos": [
        {
          "nome": "SeilaColor",
          "descricao": "Tema dark com acentos rosa para VS Code",
          "tecnologias": [
            "devicon:vscode",
            "vscode-icons:file-type-light-json",
            "devicon:css3"
          ],
          "url": "https://marketplace.visualstudio.com/items?itemName=SeilaColor.seilacolor"
        },
        {
          "nome": "Meu Site Pessoal",
          "descricao": "Portfolio interativo que simula o VS Code",
          "tecnologias": [
            "devicon:vscode",
            "devicon:vuejs",
            "devicon:tailwindcss",
            "devicon:docker"
          ],
          "url": "https://marcospaulo.dev"
        }
      ],
      "idiomas": [
        {
          "idioma": "Português",
          "nivel": "Nativo"
        },
        {
          "idioma": "Inglês",
          "nivel": "Intermediário"
        }
      ],
      "configuracoes": {
        "atualizacao": "21/12/2025",
        "mostrarFoto": true,
        "mostrarNivelHabilidades": true
      },
      "createdAt": "2026-01-04T04:29:21.573Z",
      "updatedAt": "2026-01-04T04:29:21.573Z",
      "__v": 0
    },

    setup: {
      "_id": "6959eca1b938a3c46a5044de",
      "cpu": {
        "nome": "Intel Core i7-13700F",
        "icone": "mdi:cpu-64-bit",
        "cor": "blue"
      },
      "placaMae": {
        "nome": "ASUS TUF GAMING B760M-PLUS WIFI II",
        "socket": "LGA1700",
        "icone": "mdi:memory",
        "cor": "yellow"
      },
      "memoriaRam": {
        "quantidade": "64GB",
        "detalhes": "2x32GB Dual-Channel DDR5 5200MHz Corsair Vengeance",
        "icone": "mdi:expansion-card",
        "cor": "green"
      },
      "video": {
        "gpu": {
          "nome": "AMD Radeon RX 6750 XT",
          "fabricante": "MSI",
          "icone": "mdi:expansion-card-variant",
          "cor": "red"
        },
        "monitores": [
          {
            "nome": "LG ULTRAWIDE 29UM69G",
            "tamanho": "29\"",
            "tipo": "IPS",
            "taxa": "75Hz",
            "resolucao": "2560x1080@60Hz",
            "icone": "mdi:monitor"
          },
          {
            "nome": "AOC 24B1XHM",
            "tamanho": "23.8\"",
            "tipo": "LED",
            "resolucao": "1920x1080@60Hz",
            "icone": "mdi:monitor"
          }
        ]
      },
      "armazenamento": [
        {
          "tipo": "M.2",
          "capacidade": "931GB",
          "modelo": "SSD Kingston Fury Renegade M.2 2280 NVMe",
          "icone": "mdi:expansion-card"
        },
        {
          "tipo": "M.2",
          "capacidade": "447GB",
          "modelo": "Western Digital WDC WDS480G2G0C-00AJM0",
          "icone": "mdi:expansion-card"
        },
        {
          "tipo": "SSD",
          "capacidade": "223GB",
          "modelo": "KINGSTON SUV400S37240G",
          "icone": "mdi:harddisk"
        },
        {
          "tipo": "HD",
          "capacidade": "931GB",
          "modelo": "Seagate ST1000LM024 HN-M101MBB",
          "icone": "mdi:harddisk"
        },
        {
          "tipo": "HD",
          "capacidade": "931GB",
          "modelo": "Seagate ST1000LM024 HN-M101MBB",
          "icone": "mdi:harddisk"
        }
      ],
      "perifericos": [
        {
          "nome": "Mouse sem fio Corsair Harpoon RGB Wireless",
          "categoria": "mouse",
          "icone": "mdi:mouse"
        },
        {
          "nome": "Teclado Corsair K55 RGB",
          "categoria": "teclado",
          "icone": "mdi:keyboard"
        },
        {
          "nome": "Cadeira Gamer Terabyte Style",
          "categoria": "cadeira",
          "cor": "Azul",
          "icone": "mdi:office-chair"
        },
        {
          "nome": "Headphone bluetooth W830BT Edifier",
          "categoria": "audio",
          "cor": "preto",
          "icone": "mdi:headphones"
        },
        {
          "nome": "Microfone HyperX QuadCast S",
          "categoria": "microfone",
          "icone": "mdi:microphone"
        },
        {
          "nome": "Monitor de Áudio EDIFIER R2850DB",
          "categoria": "audio",
          "detalhes": "Bluetooth 150W RMS",
          "icone": "mdi:speaker"
        }
      ],
      "outrosDispositivos": [
        {
          "nome": "MacBook Air M2",
          "tipo": "Notebook",
          "detalhes": "Apple Silicon M2, 8GB RAM",
          "icone": "mdi:laptop"
        },
        {
          "nome": "Galaxy Tab S6",
          "tipo": "Tablet",
          "detalhes": "Samsung",
          "icone": "mdi:tablet"
        }
      ],
      "createdAt": "2026-01-04T04:29:21.582Z",
      "updatedAt": "2026-01-04T04:29:21.582Z",
      "__v": 0
    },

    aplicacoes: [
      {
        "_id": "6959eca1b938a3c46a5044e1",
        "id": "cf_fileshare.marcospaulo.dev",
        "hostname": "fileshare.marcospaulo.dev",
        "nome": "FileShare",
        "url": "https://fileshare.marcospaulo.dev",
        "icone": "1765055625336.png",
        "corFundo": null,
        "posicao": 2,
        "novo": false,
        "personalizado": false,
        "createdAt": "2026-01-04T04:29:21.591Z",
        "updatedAt": "2026-01-04T04:29:21.591Z",
        "__v": 0
      },
      {
        "_id": "6959eca1b938a3c46a5044e5",
        "id": "cf_yd.marcospaulo.dev",
        "hostname": "yd.marcospaulo.dev",
        "nome": "YouTube Downloader",
        "url": "https://yd.marcospaulo.dev",
        "icone": "1765055250293.png",
        "corFundo": null,
        "posicao": 4,
        "novo": false,
        "personalizado": false,
        "createdAt": "2026-01-04T04:29:21.594Z",
        "updatedAt": "2026-01-04T04:29:21.594Z",
        "__v": 0
      },
      {
        "_id": "6959eca1b938a3c46a5044e8",
        "id": "cf_qr.marcospaulo.dev",
        "hostname": "qr.marcospaulo.dev",
        "nome": "QR Code Generator",
        "url": "https://qr.marcospaulo.dev",
        "icone": "1765055036423.png",
        "corFundo": null,
        "posicao": 5,
        "novo": false,
        "personalizado": false,
        "createdAt": "2026-01-04T04:29:21.596Z",
        "updatedAt": "2026-01-04T04:29:21.596Z",
        "__v": 0
      }
    ],

    layoutsImpressao: [
      { id: 'classico', nome: 'Clássico', descricao: 'Uma coluna, tipografia sóbria, compatível com ATS.' },
      { id: 'compacto', nome: 'Compacto', descricao: 'Uma coluna com espaçamento reduzido: cabe mais em uma página.' },
      { id: 'duas-colunas', nome: 'Duas colunas', descricao: 'Barra lateral com contato, habilidades, formação e idiomas.' },
      { id: 'timeline', nome: 'Linha do tempo', descricao: 'Experiência em linha do tempo vertical com marcadores.' },
      { id: 'moderno', nome: 'Moderno', descricao: 'Cabeçalho com faixa de cor e títulos de seção destacados.' },
      { id: 'minimalista', nome: 'Minimalista', descricao: 'Serifado, bastante respiro e fios finos.' }
    ],
    layoutPadrao: 'classico',

    secoesCurriculo: [
      { id: 'resumo', nome: 'Resumo' },
      { id: 'habilidades', nome: 'Habilidades' },
      { id: 'experiencia', nome: 'Experiência' },
      { id: 'formacao', nome: 'Formação' },
      { id: 'projetos', nome: 'Projetos' },
      { id: 'idiomas', nome: 'Idiomas' }
    ],

    github: { usuario: 'meunik', perfil: 'https://github.com/meunik' },
    fotos: { titulo: 'Fotos', url: 'https://fotos.marcospaulo.dev/s/fotos' },

    /* Única informação que não vem dos JSON: está no pedido do Marcos (DEMANDA.md). */
    notas: {
      comoTrabalha: 'Hoje o Marcos programa principalmente com o Claude Code e usa o VSCode como apoio, para ver o código e fazer pequenos ajustes.'
    }
  };

  /* Congela tudo: nenhum app pode mudar um fato em tempo de execução. */
  function congelar(valor) {
    if (valor && typeof valor === 'object') {
      Object.keys(valor).forEach(function (chave) { congelar(valor[chave]); });
      Object.freeze(valor);
    }
    return valor;
  }

  raiz.DADOS = congelar(DADOS);
})(typeof window !== 'undefined' ? window : globalThis);
