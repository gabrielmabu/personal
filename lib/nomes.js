"use strict";
// No ranking, na lista de quem vai e na de quem não respondeu aparece só o primeiro nome e a inicial do sobrenome
// ("Marina S."): a turma se vê, mas não por inteiro.
function nomeCurto(nome) {
  const partes = String(nome).trim().split(/\s+/);
  return partes.length > 1 ? `${partes[0]} ${partes[partes.length - 1][0].toUpperCase()}.` : partes[0];
}

module.exports = { nomeCurto };
