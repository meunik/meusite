/**
 * Respostas que mudaram de propósito em relação ao esboço. A paridade confere, para cada frase daqui, que a
 * resposta de fato mudou; toda frase fora daqui tem de sair igual à do esboço. A lista nasce vazia no porte:
 * só entra o que a T-216 e a T-217 mudarem por decisão.
 */
export const MUDANCAS: { frase: string; motivo: string }[] = [
  {
    frase: 'abre o constructor',
    motivo: 'Dizia "Não entendi". Agora diz que esta página não tem esse aplicativo e lista os que dá para abrir (T-217).'
  },
  {
    frase: 'abre o toString',
    motivo: 'Dizia "Não entendi". Agora diz que esta página não tem esse aplicativo e lista os que dá para abrir (T-217).'
  },
  {
    frase: 'abre o __proto__',
    motivo: 'Dizia "Não entendi". Agora diz que esta página não tem esse aplicativo e lista os que dá para abrir (T-217).'
  },
  {
    frase: 'abre o hasOwnProperty',
    motivo: 'Dizia "Não entendi". Agora diz que esta página não tem esse aplicativo e lista os que dá para abrir (T-217).'
  },
  {
    frase: 'abre o valueOf',
    motivo: 'Dizia "Não entendi". Agora diz que esta página não tem esse aplicativo e lista os que dá para abrir (T-217).'
  },
  {
    frase: 'abre o isPrototypeOf',
    motivo: 'Dizia "Não entendi". Agora diz que esta página não tem esse aplicativo e lista os que dá para abrir (T-217).'
  },
  {
    frase: 'ele usa nvidia?',
    motivo: 'Mostrava a placa de vídeo sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele tem uma rtx 4090, né?',
    motivo: 'Mostrava a placa de vídeo sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'o processador dele é ryzen?',
    motivo: 'Mostrava o processador sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele tem 128gb de ram?',
    motivo: 'Mostrava a memória do PC sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'o macbook dele tem 32gb de ram?',
    motivo: 'Mostrava a memória do notebook sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'o notebook dele tem 64gb de ram?',
    motivo: 'Mostrava a memória do notebook sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele é gerente na spdm?',
    motivo: 'Mostrava a experiência sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele é formado em medicina?',
    motivo: 'Mostrava a formação sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele se formou na usp?',
    motivo: 'Mostrava a formação sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele terminou matemática, né?',
    motivo: 'Mostrava a formação sem dizer que o valor perguntado não confere. Agora abre com "Não é o que consta nos dados" (T-217, CA-262).'
  },
  {
    frase: 'ele já trabalhou na área da saúde?',
    motivo: 'Dizia que saúde não está na lista de habilidades. Agora responde que consta, com a experiência primeiro (T-217, R-242).'
  },
  {
    frase: 'ele trabalhou na área de saúde?',
    motivo: 'Dizia que saúde não está na lista de habilidades. Agora responde que consta, com a experiência primeiro (T-217, R-242).'
  },
  {
    frase: 'ele trabalha na viva rio hoje?',
    motivo: 'Mostrava os dois empregos sem dizer que não. Agora abre com "Não é o que consta nos dados" (T-217, R-246).'
  },
  {
    frase: 'imprime no modelo constructor',
    motivo: 'Dizia "Não entendi". Agora avisa que o modelo não existe, lista os que existem e abre a impressão no padrão (T-217).'
  },
  {
    frase: 'imprime no modelo toString',
    motivo: 'Dizia "Não entendi". Agora avisa que o modelo não existe, lista os que existem e abre a impressão no padrão (T-217).'
  },
  {
    frase: 'imprime no modelo __proto__',
    motivo: 'Dizia "Não entendi". Agora avisa que o modelo não existe, lista os que existem e abre a impressão no padrão (T-217).'
  },
  {
    frase: 'imprime no modelo hasOwnProperty',
    motivo: 'Dizia "Não entendi". Agora avisa que o modelo não existe, lista os que existem e abre a impressão no padrão (T-217).'
  },
  {
    frase: 'imprime no modelo valueOf',
    motivo: 'Dizia "Não entendi". Agora avisa que o modelo não existe, lista os que existem e abre a impressão no padrão (T-217).'
  },
  {
    frase: 'imprime no modelo isPrototypeOf',
    motivo: 'Dizia "Não entendi". Agora avisa que o modelo não existe, lista os que existem e abre a impressão no padrão (T-217).'
  },
  {
    frase: 'ele começou na spdm em 2019?',
    motivo: 'Trazia a ficha inteira do emprego. Agora responde só o período dele, que é o que foi perguntado (T-216, rodada 2).'
  },
  {
    frase: 'o primeiro emprego foi no cartório, né?',
    motivo: '"Cartório" passou a ser reconhecido como o ofício de notas, e a premissa é conferida; a fala é a mesma (T-216, rodada 2).'
  },
  {
    frase: 'ele é casado?',
    motivo: 'Dizia que não tinha a informação. Agora os dados trazem: responde e mostra a foto da esposa com o gato.'
  },
  {
    frase: 'ele tem filhos?',
    motivo: 'Dizia que não tinha a informação. Agora os dados trazem: responde e mostra a foto da esposa com o gato.'
  },
  {
    frase: 'abre as fotos da esposa dele',
    motivo: 'Dizia que não tinha a informação. Agora os dados trazem: responde e mostra a foto da esposa com o gato.'
  },
  {
    frase: 'ele é casado? ele usa docker?',
    motivo: 'Dizia que não tinha a informação. Agora os dados trazem: responde e mostra a foto da esposa com o gato.'
  },
  {
    frase: 'is he married?',
    motivo: 'Dizia que não tinha a informação. Agora os dados trazem: responde e mostra a foto da esposa com o gato.'
  },
  {
    frase: 'ele sabe php? é casado com uma médica, né?',
    motivo: 'Dizia que não tinha a informação. Agora os dados trazem: responde e mostra a foto da esposa com o gato.'
  }
]
