/* Custodio · configuração da nuvem (Firebase, projeto imc2026 reaproveitado para o Custodio). Estes dados de configuração web são públicos por natureza:
   quem protege os dados são as regras de segurança do Firestore. */
window.CUSTODIO_CLOUD = {
  firebase: {
    apiKey: 'AIzaSyC3w_8r7PZoLc5kjajRoIxhkcfo0JfpRYk',
    authDomain: 'imc2026.firebaseapp.com',
    projectId: 'imc2026',
    storageBucket: 'imc2026.firebasestorage.app',
    messagingSenderId: '974305038776',
    appId: '1:974305038776:web:34eda2fef84162ea2d3f4d',
  },
  turma: 'cgc2026',
  // true = app fechado: só o administrador entra (trava.js). Mude para false para reabrir para a turma.
  fechado: true,
  admins: ['sha256:400579b717fe5f337aabfa9c2421e99fbe488391156cf1b1657fcc2ac343af7b'],
  // endereço do Apps Script da conta do Custodio (registro de acessos, e-mails e boletim); vazio = desligado
  appsScript: '',
};
