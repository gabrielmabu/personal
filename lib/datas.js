"use strict";
// Datas no fuso do Brasil (FUSO_HORAS, padrão -3): "hoje" do aluno não pode virar amanhã às 21h.
const FUSO = Number(process.env.FUSO_HORAS ?? -3);

const agoraLocal = (agora = Date.now()) => new Date(agora + FUSO * 3600e3);
const hoje = (agora) => agoraLocal(agora).toISOString().slice(0, 10);
const diaMais = (dia, n) => new Date(Date.parse(dia + "T12:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
// "AAAA-MM-DDTHH:MM" no horário local, sem fuso: é como a atividade é guardada
const agoraTexto = (agora) => agoraLocal(agora).toISOString().slice(0, 16);

module.exports = { hoje, diaMais, agoraTexto };
