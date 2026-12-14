"use strict";
// O pedaço de node:sqlite que lib/ usa (new DatabaseSync, exec, prepare().get/all/run), por cima do sql.js — o mesmo
// SQLite, compilado pra WebAssembly, que roda no navegador sem servidor e sem chave. Na demonstração estática, o
// require("node:sqlite") de lib/banco.js cai aqui. `bytes`: um banco salvo antes (db.export()), pra continuar dele.
function criarSqlite(SQL, bytes = () => null) {
  class DatabaseSync {
    constructor() { this.sql = new SQL.Database(bytes() || undefined); }
    exec(texto) { this.sql.exec(texto); }
    prepare(texto) {
      const db = this.sql;
      const rodar = (params, fn) => {
        const st = db.prepare(texto);
        try { st.bind(params.map((v) => (v === undefined ? null : v))); return fn(st); } finally { st.free(); }
      };
      return {
        get: (...p) => rodar(p, (st) => (st.step() ? st.getAsObject() : undefined)),
        all: (...p) => rodar(p, (st) => { const linhas = []; while (st.step()) linhas.push(st.getAsObject()); return linhas; }),
        run: (...p) => {
          rodar(p, (st) => st.step());
          const changes = db.getRowsModified();
          const lastInsertRowid = db.exec("SELECT last_insert_rowid()")[0].values[0][0];
          return { changes, lastInsertRowid };
        },
      };
    }
    // o banco inteiro em bytes, pra guardar na aba (demo/navegador.js) e abrir de novo na tela seguinte
    exportar() { return this.sql.export(); }
  }
  return { DatabaseSync };
}

// o que o empacotador põe no lugar de require("node:sqlite"): o sql.js só fica pronto depois de carregar o
// WebAssembly, então o DatabaseSync de verdade chega por usar(), antes de lib/banco.js abrir o banco
let Atual = null;
const comoNodeSqlite = {
  usar: (SQL, bytes) => { Atual = criarSqlite(SQL, bytes).DatabaseSync; },
  DatabaseSync: function DatabaseSync(caminho) { return new Atual(caminho); },
};

module.exports = { criarSqlite, comoNodeSqlite };
