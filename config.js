window.SITE = {
  nome: "Temperus Churrascaria e Pizzaria",

  telefone: "+556330132299",

  whatsapp: {
    numero: "556330132299", // só dígitos, com 55 + DDD
    mensagem: "Olá! Vim pelo site da Temperus e gostaria de fazer uma reserva.",
    mensagemEvento: "Olá! Gostaria de um orçamento para um evento na Temperus.",
  },

  contato: {
    email: "", // vazio = o formulário não aparece
    web3formsChave: "",
    assunto: "Novo contato pelo site Temperus",
  },

  // Vídeos das reservas: coloque o arquivo em assets/video/ e escreva o caminho em "video".
  // Com o arquivo, o play toca no próprio site e o clique no vídeo abre a publicação.
  publicacoes: {
    Dgh3HVZRz9X: { video: "" }, // mesa com flores vermelhas
    DgLLozeMFE9: { video: "" }, // mesa com flores escuras e rosas
    DgGgsRhpSPr: { video: "" }, // mesa com flores coloridas
  },

  // Avaliações do Google, copiadas pelo restaurante: { nome: "", texto: "", estrelas: 5 }
  // Só as de 5 estrelas aparecem. Com pelo menos uma, elas substituem o resumo dos elogios.
  avaliacoes: [],

  frames: {
    total: 190,
    desktop: "assets/frames/desktop/f_v5_{n}.webp",
    mobile: "assets/frames/mobile/f_v5_{n}.webp",
  },
};
