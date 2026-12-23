import { abrirSecao } from './registro'

const grupo = abrirSecao('pedidos')

export const PEDIDO = {
  // verbos de pedido
  abrir: grupo(
    'abre|abrir|abra|abri|open|mostra|mostrar|mostre|exibe|exibir|exiba|ver|veja|vejo|visualizar|visualiza|olhar|olhada|inicia|iniciar|executa|executar|entra|entrar|acessa|acessar|passa|passar|manda|mandar|envia|enviar|usar|gera|gerar|baixa|baixar|compartilhar|traz'
  ),
  imprimir: grupo('imprime|imprimir|imprima|imprimi|imprimindo|impressao|impresso|pdf|download'),
  fechar: grupo('fecha|fechar|feche|close|encerra|encerrar|encerre'),
  minimizar: grupo('minimiza|minimizar|minimize|esconde|esconder|esconda'),
  maximizar: grupo('maximiza|maximizar|maximize|tela cheia|amplia|ampliar'),
  restaurar: grupo('restaura|restaurar|restaure|desminimiza|volta|voltar'),
  mudar: grupo(
    'muda|mudar|mude|troca|trocar|troque|coloca|colocar|coloque|bota|botar|poe|por|ponha|ativa|ativar|ative|aplica|aplicar|deixa|deixar|deixe|usa|usar|use|quero|volta|voltar'
  ),
  limpar: grupo('limpa|limpar|limpe|apaga|apagar|apague|zera|zerar|reinicia|reiniciar')
}

export const PERGUNTA = grupo(
  'qual|quais|quem|onde|quando|quanto|quanta|quantos|quantas|que|como|por que|porque|cade|sabe|fala|fale|diz|diga|conta|conte|explica|explique'
)

export const SOBRE_ELE = grupo(
  'ele|dele|nele|marcos|voce|seu|sua|seus|suas|cara|rapaz|esse dev|qual|quais|quem|onde|quando|quanto|quanta|quantos|quantas|tem|como|por que|porque'
)

export const CUMPRIMENTO = grupo(
  'bom dia|boa tarde|boa noite|tudo bem|tudo bom|tudo certo|como vai|e ai|oi|ola|opa|eai|salve|hey|hi|hello|alo|beleza|blz|obrigado|obrigada|valeu|vlw|brigado|tchau|ate mais|ate logo|falou'
)

export const CORTESIA = grupo(
  'por favor|por gentileza|pfv|pfvr|pf|please|gentileza|antes de tudo|antes de mais nada|antes de qualquer coisa'
)
