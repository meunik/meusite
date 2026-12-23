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

async function testarListarServers() {
  console.log('\n🧪 Testando LISTAR SERVERS');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  try {
    const res = await request('GET', '/api/servers');

    if (res.status === 200) {
      console.log('✅ Servers listados com sucesso');
      console.log(`   Total: ${res.data.length} server(s)`);
      res.data.forEach((s, i) => {
        console.log(`   ${i + 1}. ${s.nome} - ${s.descricao?.substring(0, 40) || 'Sem descrição'}...`);
        console.log(`      Ativo: ${s.ativo ? 'Sim' : 'Não'} | Ordem: ${s.ordem}`);
      });
      return true;
    } else {
      console.log(`❌ Falha ao listar (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarCriarServer() {
  console.log('\n🧪 Testando CRIAR SERVER');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  const novoServer = {
    id: `server-teste-${Date.now()}`,
    hostname: 'localhost',
    nome: `Server de Teste ${Date.now()}`,
    url: 'https://example.com',
    icone: 'server',
    posicao: 99,
    novo: false,
    personalizado: true,
  };

  try {
    const res = await request('POST', '/api/servers', novoServer);

    if (res.status === 201) {
      console.log('✅ Server criado com sucesso');
      console.log(`   ID: ${res.data.id}`);
      console.log(`   Nome: ${res.data.nome}`);
      console.log(`   URL: ${res.data.url}`);
      console.log(`   Hostname: ${res.data.hostname}`);
      return res.data.id;
    } else {
      console.log(`❌ Falha ao criar (${res.status}):`, res.data);
      return null;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return null;
  }
}

async function testarObterServerPorId(serverId) {
  console.log('\n🧪 Testando OBTER SERVER POR ID');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  if (!serverId) {
    console.log('❌ ID do server não fornecido.');
    return false;
  }

  try {
    const res = await request('GET', `/api/servers/${serverId}`);

    if (res.status === 200) {
      console.log('✅ Server obtido com sucesso');
      console.log(`   Nome: ${res.data.nome}`);
      console.log(`   Descrição: ${res.data.descricao}`);
      console.log(`   URL: ${res.data.url}`);
      console.log(`   Ícone: ${res.data.icone}`);
      return true;
    } else {
      console.log(`❌ Falha ao obter (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAtualizarServer(serverId) {
  console.log('\n🧪 Testando ATUALIZAR SERVER');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  if (!serverId) {
    console.log('❌ ID do server não fornecido.');
    return false;
  }

  try {
    const res = await request('PUT', `/api/servers/${serverId}`, {
      nome: 'Server Atualizado',
      hostname: 'updated.localhost',
    });

    if (res.status === 200) {
      console.log('✅ Server atualizado com sucesso');
      console.log(`   Nome: ${res.data.nome}`);
      console.log(`   Hostname: ${res.data.hostname}`);
      console.log(`   URL: ${res.data.url}`);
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

async function testarExcluirServer(serverId) {
  console.log('\n🧪 Testando EXCLUIR SERVER');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  if (!serverId) {
    console.log('❌ ID do server não fornecido.');
    return false;
  }

  try {
    const res = await request('DELETE', `/api/servers/${serverId}`);

    if (res.status === 200) {
      console.log('✅ Server excluído com sucesso');
      console.log(`   Mensagem: ${res.data.message}`);
      return true;
    } else {
      console.log(`❌ Falha ao excluir (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarCriarSemAutenticacao() {
  console.log('\n🧪 Testando CRIAR sem autenticação');
  console.log('━'.repeat(50));

  const tokenOriginal = authToken;
  authToken = null;

  try {
    const res = await request('POST', '/api/servers', {
      nome: 'Teste',
      descricao: 'Teste',
    });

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
  console.log('║  TESTES DE SERVERS - SUITE COMPLETA           ║');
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

  // Teste 1: Listar Servers
  resultados.total++;
  if (await testarListarServers()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 2: Criar Server
  resultados.total++;
  const serverId = await testarCriarServer();
  if (serverId) resultados.sucesso++;
  else resultados.falha++;

  // Teste 3: Obter Server por ID
  if (serverId) {
    resultados.total++;
    if (await testarObterServerPorId(serverId)) resultados.sucesso++;
    else resultados.falha++;
  }

  // Teste 4: Atualizar Server
  if (serverId) {
    resultados.total++;
    if (await testarAtualizarServer(serverId)) resultados.sucesso++;
    else resultados.falha++;
  }

  // Teste 5: Listar novamente
  resultados.total++;
  if (await testarListarServers()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 6: Excluir Server
  if (serverId) {
    resultados.total++;
    if (await testarExcluirServer(serverId)) resultados.sucesso++;
    else resultados.falha++;
  }

  // Teste 7: Criar sem autenticação
  resultados.total++;
  if (await testarCriarSemAutenticacao()) resultados.sucesso++;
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
  testarListarServers,
  testarCriarServer,
  testarObterServerPorId,
  testarAtualizarServer,
  testarExcluirServer,
  testarCriarSemAutenticacao,
  executarTodosOsTestes,
};

if (require.main === module) {
  executarTodosOsTestes();
}
