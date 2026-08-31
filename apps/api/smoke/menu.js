const inquirer = require('inquirer');

const authTests = require('./auth.test');
const curriculoTests = require('./curriculo.test');
const serverTests = require('./server.test');
const setupTests = require('./setup.test');

// Cores ANSI
const BLUE = '\x1b[0;34m';
const LIGHT_BLUE = '\x1b[1;36m';
const GREEN = '\x1b[0;32m';
const LIGHT_GREEN = '\x1b[1;32m';
const YELLOW = '\x1b[0;33m';
const RED = '\x1b[0;31m';
const GRAY = '\x1b[0;90m';
const WHITE = '\x1b[1;37m';
const NC = '\x1b[0m';

function exibirBanner() {
  console.clear();
  console.log(`${LIGHT_BLUE}╔══════════════════════════════════════════════════════╗${NC}`);
  console.log(`${LIGHT_BLUE}║${NC}    ${WHITE}MENU DE TESTES - BACKEND API${NC}                    ${LIGHT_BLUE}║${NC}`);
  console.log(`${LIGHT_BLUE}╚══════════════════════════════════════════════════════╝${NC}`);
  console.log('');
  console.log(`${GRAY}📡 Host:${NC} localhost:9101`);
  console.log(`${GRAY}🔐 Credenciais:${NC} admin@admin.com / admin123`);
  console.log('');
}

async function mostrarMenu() {
  exibirBanner();
  
  const choices = [
    new inquirer.Separator(`${YELLOW}━━━ TESTES DE AUTENTICAÇÃO ━━━${NC}`),
    { name: `${BLUE}●${NC} Login`, value: '1' },
    { name: `${BLUE}●${NC} Login com credenciais inválidas`, value: '2' },
    { name: `${BLUE}●${NC} Obter perfil`, value: '3' },
    { name: `${BLUE}●${NC} Registrar usuário`, value: '4' },
    { name: `${BLUE}●${NC} Listar usuários`, value: '5' },
    { name: `${BLUE}●${NC} Alterar senha`, value: '6' },
    { name: `${LIGHT_GREEN}●${NC} ${GREEN}TODOS os testes de autenticação${NC}`, value: '7' },
    
    new inquirer.Separator(`${YELLOW}━━━ TESTES DE CURRÍCULO ━━━${NC}`),
    { name: `${BLUE}●${NC} Obter currículo`, value: '11' },
    { name: `${BLUE}●${NC} Atualizar currículo`, value: '12' },
    { name: `${LIGHT_GREEN}●${NC} ${GREEN}TODOS os testes de currículo${NC}`, value: '13' },
    
    new inquirer.Separator(`${YELLOW}━━━ TESTES DE SERVERS ━━━${NC}`),
    { name: `${BLUE}●${NC} Listar servers`, value: '21' },
    { name: `${BLUE}●${NC} Criar server`, value: '22' },
    { name: `${LIGHT_GREEN}●${NC} ${GREEN}TODOS os testes de servers${NC}`, value: '23' },
    
    new inquirer.Separator(`${YELLOW}━━━ TESTES DE SETUP ━━━${NC}`),
    { name: `${BLUE}●${NC} Obter setup`, value: '31' },
    { name: `${BLUE}●${NC} Atualizar setup`, value: '32' },
    { name: `${LIGHT_GREEN}●${NC} ${GREEN}TODOS os testes de setup${NC}`, value: '33' },
    
    new inquirer.Separator(`${GRAY}────────────────────────────────────────────────────${NC}`),
    { name: `${LIGHT_GREEN}🚀 ${WHITE}EXECUTAR TODOS OS TESTES${NC}`, value: '99' },
    new inquirer.Separator(`${GRAY}────────────────────────────────────────────────────${NC}`),
    { name: `${RED}✖${NC} Sair`, value: '0' }
  ];
  
  const { opcao } = await inquirer.prompt([{
    type: 'list',
    name: 'opcao',
    message: `${BLUE}●●●●${NC} Selecione o teste para executar:`,
    choices,
    pageSize: 20
  }]);
  
  return opcao;
}

async function executarOpcao(opcao) {
  console.log('');
  
  switch (opcao) {
    // Autenticação
    case '1':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Login${NC}\n`);
      await authTests.testarLogin();
      break;
    case '2':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Login com credenciais inválidas${NC}\n`);
      await authTests.testarLoginInvalido();
      break;
    case '3':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Obter perfil${NC}\n`);
      await authTests.testarLogin();
      await authTests.testarObterPerfil();
      break;
    case '4':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Registrar usuário${NC}\n`);
      await authTests.testarLogin();
      await authTests.testarRegistrarUsuario();
      break;
    case '5':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Listar usuários${NC}\n`);
      await authTests.testarLogin();
      await authTests.testarListarUsuarios();
      break;
    case '6':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Alterar senha${NC}\n`);
      await authTests.testarLogin();
      await authTests.testarAlterarSenha();
      break;
    case '7':
      console.log(`${LIGHT_GREEN}🚀 Executando: ${WHITE}TODOS os testes de autenticação${NC}\n`);
      await authTests.executarTodosOsTestes();
      break;

    // Currículo
    case '11':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Obter currículo${NC}\n`);
      await curriculoTests.testarObterCurriculo();
      break;
    case '12':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Atualizar currículo${NC}\n`);
      await curriculoTests.testarAtualizarCurriculo();
      break;
    case '13':
      console.log(`${LIGHT_GREEN}🚀 Executando: ${WHITE}TODOS os testes de currículo${NC}\n`);
      await curriculoTests.executarTodosOsTestes();
      break;

    // Servers
    case '21':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Listar servers${NC}\n`);
      await serverTests.testarListarServers();
      break;
    case '22':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Criar server${NC}\n`);
      await serverTests.testarCriarServer();
      break;
    case '23':
      console.log(`${LIGHT_GREEN}🚀 Executando: ${WHITE}TODOS os testes de servers${NC}\n`);
      await serverTests.executarTodosOsTestes();
      break;

    // Setup
    case '31':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Obter setup${NC}\n`);
      await setupTests.testarObterSetup();
      break;
    case '32':
      console.log(`${BLUE}🧪 Executando: ${WHITE}Atualizar setup${NC}\n`);
      await setupTests.testarAtualizarSetup();
      break;
    case '33':
      console.log(`${LIGHT_GREEN}🚀 Executando: ${WHITE}TODOS os testes de setup${NC}\n`);
      await setupTests.executarTodosOsTestes();
      break;

    // Executar tudo
    case '99':
      console.log(`${LIGHT_GREEN}🚀 EXECUTANDO TODOS OS TESTES${NC}\n`);
      await authTests.executarTodosOsTestes();
      await curriculoTests.executarTodosOsTestes();
      await serverTests.executarTodosOsTestes();
      await setupTests.executarTodosOsTestes();
      console.log(`\n${LIGHT_GREEN}✅ Todos os testes foram executados!${NC}`);
      break;

    case '0':
      console.log(`\n${GRAY}👋 Até logo!${NC}\n`);
      process.exit(0);
      break;

    default:
      console.log(`\n${RED}❌ Opção inválida!${NC}`);
      break;
  }
}

async function aguardarContinuar() {
  console.log('');
  const { continuar } = await inquirer.prompt([{
    type: 'confirm',
    name: 'continuar',
    message: `${GRAY}Voltar ao menu?${NC}`,
    default: true
  }]);
  
  return continuar;
}

async function iniciarMenu() {
  console.log(`${LIGHT_BLUE}╔══════════════════════════════════════════════════════╗${NC}`);
  console.log(`${LIGHT_BLUE}║${NC}  ${WHITE}INICIANDO SISTEMA DE TESTES DO BACKEND API${NC}       ${LIGHT_BLUE}║${NC}`);
  console.log(`${LIGHT_BLUE}╚══════════════════════════════════════════════════════╝${NC}`);
  console.log('');
  console.log(`${GRAY}📡 Host:${NC} localhost:9101`);
  console.log(`${GRAY}🔐 Credenciais padrão:${NC} admin@admin.com / admin123`);
  console.log('');
  
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  while (true) {
    const opcao = await mostrarMenu();
    
    if (opcao === '0') {
      console.log(`\n${GRAY}👋 Até logo!${NC}\n`);
      break;
    }
    
    await executarOpcao(opcao);
    
    const continuar = await aguardarContinuar();
    if (!continuar) {
      console.log(`\n${GRAY}👋 Até logo!${NC}\n`);
      break;
    }
  }
}

// Iniciar o menu
iniciarMenu().catch(error => {
  console.error(`\n${RED}❌ Erro fatal:${NC}`, error);
  process.exit(1);
});
