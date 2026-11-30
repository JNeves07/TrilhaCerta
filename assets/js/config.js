/* Configuração da API do TrilhaCerta.
   Por padrão a página roda apenas com o motor local, sem requisições de rede.
   Para conectar ao FastAPI, defina o endereço de uma destas formas:
     - parâmetro de URL: ?api=http://127.0.0.1:8000
     - localStorage: localStorage.setItem("tc-api", "http://127.0.0.1:8000")
   Isso evita erros de rede em publicação estática e mantém a demo offline. */
(function () {
  "use strict";
  var params = new URLSearchParams(window.location.search);
  var sobrepor = params.get("api");
  var salvo = null;
  try { salvo = localStorage.getItem("tc-api"); } catch (e) { /*storage indisponível*/ }
  var api = sobrepor || salvo || "";
  if (sobrepor) {
    try { localStorage.setItem("tc-api", sobrepor); } catch (e) { /*storage indisponível*/ }
  }
  window.TRILHACERTA_API = api.replace(/\/+$/, "");
}());
