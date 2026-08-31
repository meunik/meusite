const http = require('http');

const HOST = 'localhost';
const PORT = 9101;
let authToken = null;

function request(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: HOST,
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (authToken) {
      options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function fazerLogin() {
  const res = await request('POST', '/api/auth/login', {
    email: 'admin@admin.com',
    senha: 'admin123',
  });

  if (res.status === 200 || res.status === 201) {
    authToken = res.data.accessToken;
    return true;
  }
  return false;
}

async function testarObterCurriculo() {
  console.log('\n🧪 Testando OBTER CURRÍCULO');
  console.log('━'.repeat(50));

  try {
    const res = await request('GET', '/api/curriculo');

    if (res.status === 200) {
      console.log('✅ Currículo obtido com sucesso');
      console.log(`   Nome: ${res.data.nome || 'Não definido'}`);
      console.log(`   Email: ${res.data.email || 'Não definido'}`);
      console.log(`   Telefone: ${res.data.telefone || 'Não definido'}`);
      console.log(`   Resumo: ${res.data.resumo ? res.data.resumo.substring(0, 50) + '...' : 'Não definido'}`);
      console.log(`   Experiências: ${res.data.experiencias?.length || 0}`);
      console.log(`   Educação: ${res.data.educacao?.length || 0}`);
      console.log(`   Habilidades: ${res.data.habilidades?.length || 0}`);
      return true;
    } else {
      console.log(`❌ Falha ao obter currículo (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAtualizarCurriculo() {
  console.log('\n🧪 Testando ATUALIZAR CURRÍCULO');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  const curriculoAtualizado = {
    informacoesPessoais: {
      nome: 'João Silva',
      email: 'joao.silva@email.com',
      telefone: '(11) 98765-4321',
      resumo: 'Desenvolvedor Full Stack com 5 anos de experiência',
    },
    experiencia: [
      {
        empresa: 'Tech Company',
        cargo: 'Desenvolvedor Sênior',
        periodo: '2020 - Atual',
        descricao: 'Desenvolvimento de aplicações web com Vue.js e Node.js',
      },
    ],
    formacao: [
      {
        instituicao: 'Universidade XYZ',
        curso: 'Ciência da Computação',
        periodo: '2015 - 2019',
      },
    ],
    habilidades: ['JavaScript', 'Vue.js', 'Node.js', 'MongoDB', 'Docker'],
    links: [
      { tipo: 'linkedin', url: 'https://linkedin.com/in/joaosilva' },
      { tipo: 'github', url: 'https://github.com/joaosilva' },
    ],
  };

  try {
    const res = await request('PUT', '/api/curriculo', curriculoAtualizado);

    if (res.status === 200) {
      console.log('✅ Currículo atualizado com sucesso');
      console.log(`   Nome: ${res.data.informacoesPessoais?.nome || 'N/A'}`);
      console.log(`   Email: ${res.data.informacoesPessoais?.email || 'N/A'}`);
      console.log(`   Experiências: ${res.data.experiencia?.length || 0}`);
      console.log(`   Habilidades: ${res.data.habilidades?.length || 0}`);
      return true;
    } else {
      console.log(`❌ Falha ao atualizar (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAtualizarSemAutenticacao() {
  console.log('\n🧪 Testando ATUALIZAR sem autenticação');
  console.log('━'.repeat(50));

  const tokenOriginal = authToken;
  authToken = null;

  try {
    const res = await request('PUT', '/api/curriculo', { nome: 'Teste' });

    if (res.status === 401) {
      console.log('✅ Retornou 401 como esperado');
      console.log(`   Mensagem: ${res.data.message}`);
      authToken = tokenOriginal;
      return true;
    } else {
      console.log(`❌ Status inesperado (${res.status}):`, res.data);
      authToken = tokenOriginal;
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    authToken = tokenOriginal;
    return false;
  }
}

async function executarTodosOsTestes() {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║  TESTES DE CURRÍCULO - SUITE COMPLETA         ║');
  console.log('╚════════════════════════════════════════════════╝');

  const resultados = {
    total: 0,
    sucesso: 0,
    falha: 0,
  };

  // Login primeiro
  console.log('\n🔐 Fazendo login...');
  if (!(await fazerLogin())) {
    console.log('❌ Falha no login. Abortando testes.');
    return;
  }
  console.log('✅ Login realizado com sucesso');

  // Teste 1: Obter Currículo
  resultados.total++;
  if (await testarObterCurriculo()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 2: Atualizar Currículo
  resultados.total++;
  if (await testarAtualizarCurriculo()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 3: Obter novamente para verificar atualização
  resultados.total++;
  if (await testarObterCurriculo()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 4: Atualizar sem autenticação
  resultados.total++;
  if (await testarAtualizarSemAutenticacao()) resultados.sucesso++;
  else resultados.falha++;

  // Resumo
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║  RESUMO DOS TESTES                            ║');
  console.log('╚════════════════════════════════════════════════╝');
  console.log(`Total de testes: ${resultados.total}`);
  console.log(`✅ Sucesso: ${resultados.sucesso}`);
  console.log(`❌ Falha: ${resultados.falha}`);
  console.log(`Taxa de sucesso: ${((resultados.sucesso / resultados.total) * 100).toFixed(1)}%`);
  console.log('');

  return resultados;
}

module.exports = {
  testarObterCurriculo,
  testarAtualizarCurriculo,
  testarAtualizarSemAutenticacao,
  executarTodosOsTestes,
};

if (require.main === module) {
  executarTodosOsTestes();
}
