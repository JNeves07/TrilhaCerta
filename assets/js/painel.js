/* ============================================================
   TrilhaCerta — lógica de login.html e painel.html por perfil
   ============================================================ */
(function () {
  "use strict";

  var Core = window.TrilhaCore;
  if (!Core) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function aviso(texto) {
    var box = $("#toasts");
    if (!box) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.textContent = texto;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
    var live = $("#sr-live");
    if (live) {
      live.textContent = "";
      setTimeout(function () { live.textContent = texto; }, 30);
    }
  }

  /* ---------------- Página de Login ---------------- */
  function initLogin() {
    var form = $("#login-form");
    if (!form) return;

    var sessao = Core.getSessaoAuth();
    var sessionBox = $("#login-session-box");
    if (sessao && sessionBox) {
      sessionBox.hidden = false;
      $("#login-current-role").textContent = Core.ROLES[sessao.role].nome;
      $("#login-current-name").textContent = sessao.nome + " (" + sessao.email + ")";
    }

    $("#login-logout-btn").addEventListener("click", function () {
      Core.sair();
      sessionBox.hidden = true;
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = $("#login-email").value;
      var senha = $("#login-senha").value;
      var err = $("#login-error");
      var user = Core.autenticar(email, senha);
      if (!user) {
        err.hidden = false;
        err.textContent = "E-mail ou senha inválidos, ou conta desativada.";
        return;
      }
      window.location.href = "painel.html";
    });

    $$("[data-quick-role]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var role = btn.getAttribute("data-quick-role");
        var user = Core.loginRapido(role);
        if (user) window.location.href = "painel.html";
      });
    });
  }

  /* ---------------- Painel de Controle ---------------- */
  var PERMISSOES_ABAS = {
    aluno: [
      { id: "visao", nome: "Meu progresso", desc: "Domínio e conquistas" },
      { id: "preferencias", nome: "Minhas preferências", desc: "Acessibilidade no jogo" }
    ],
    professor: [
      { id: "visao", nome: "Turma e alertas", desc: "Sinais de atenção" },
      { id: "jogo", nome: "Controle do jogo", desc: "Trilhas, pausa e recados" },
      { id: "curadoria", nome: "Curadoria e questões", desc: "Aprovação humana" }
    ],
    coordenador: [
      { id: "visao", nome: "Equidade por turma", desc: "Diferença entre ritmos" },
      { id: "jogo", nome: "Diretrizes do jogo", desc: "Limiar e trilhas AEE" },
      { id: "curadoria", nome: "Revisão pedagógica", desc: "Variantes acessíveis" }
    ],
    administrador: [
      { id: "visao", nome: "Visão da rede", desc: "Indicadores gerais" },
      { id: "jogo", nome: "Controle total do jogo", desc: "Regras, canais e roteamento" },
      { id: "curadoria", nome: "Banco de questões", desc: "Questões e curadoria" },
      { id: "usuarios", nome: "Contas e perfis", desc: "Papéis de acesso" },
      { id: "auditoria", nome: "Auditoria e API", desc: "Logs e integração" }
    ]
  };

  function initPainel() {
    if (!$("#panel-stage")) return;
    var auth = Core.getSessaoAuth();
    if (!auth) {
      window.location.href = "login.html";
      return;
    }

    var controle = Core.lerControle();
    var abas = PERMISSOES_ABAS[auth.role] || PERMISSOES_ABAS.aluno;
    var abaAtiva = abas[0].id;
    var turmaFiltro = "Todas";
    var alunoSelecionado = 0;

    function kpi(label, valor, nota) {
      return '<div class="kpi"><span>' + Core.esc(label) + "</span><b>" + Core.esc(valor) + "</b><small>" + Core.esc(nota) + "</small></div>";
    }

    function salvarEAtualizar(acaoTexto) {
      controle = Core.salvarControle(controle, auth.nome + " (" + Core.ROLES[auth.role].nome + ")", acaoTexto);
      renderPainel();
      aviso(acaoTexto);
    }

    function renderCabecalho() {
      var papel = Core.ROLES[auth.role];
      $("#panel-role-badge").textContent = papel.nome + " · " + auth.nome;
      $("#panel-eyebrow").textContent = "Perspectiva: " + papel.nome + " · " + auth.turma;
      $("#panel-title").textContent = papel.titulo;
      $("#panel-subtitle").textContent = papel.desc;

      var statusEl = $("#panel-game-status");
      var banner = $("#panel-game-banner");
      banner.classList.toggle("paused", !controle.jogoAtivo);
      statusEl.textContent = controle.jogoAtivo ? "Jogo ativo em jogo.html" : "Jogo pausado para a turma";
      $("#panel-game-meta").textContent = "Modo: " + controle.modoRoteamento + " · Limiar: " + Core.pct(controle.limiarIncerteza) +
        " · Questões ativas: " + Core.todasQuestoes(controle).length;

      var quick = $("#panel-quick-controls");
      if (auth.role === "aluno") {
        quick.innerHTML = '<a class="btn btn-primary btn-sm" href="jogo.html">Jogar minha trilha</a>';
      } else {
        quick.innerHTML =
          '<button type="button" class="btn btn-outline btn-sm" id="quick-toggle-pause">' +
          (controle.jogoAtivo ? "Pausar jogo agora" : "Retomar jogo") + "</button>" +
          '<a class="btn btn-primary btn-sm" href="jogo.html">Testar jogo ao vivo</a>';
        $("#quick-toggle-pause").addEventListener("click", function () {
          controle.jogoAtivo = !controle.jogoAtivo;
          salvarEAtualizar(controle.jogoAtivo ? "Retomou o jogo para os estudantes." : "Pausou o jogo pelo painel.");
        });
      }
    }

    function renderKPIs() {
      var estudantes = controle.estudantes;
      var emAtencao = estudantes.filter(function (e) {
        return Core.incerteza(e.p, e.n) > controle.limiarIncerteza || e.p < 0.45;
      }).length;
      var sim = Core.simular(20261130, 14);
      var mediaDom = estudantes.reduce(function (s, e) { return s + e.p; }, 0) / estudantes.length;

      if (auth.role === "aluno") {
        var me = estudantes[auth.studentIdx] || estudantes[0];
        var estadoLocal = {};
        try { estadoLocal = JSON.parse(localStorage.getItem(Core.STORAGE_ESTADO) || "{}").game || {}; } catch (e) { estadoLocal = {}; }
        $("#panel-kpis").innerHTML =
          kpi("Meu domínio", Core.pct(me.p), "estimativa BKT atual") +
          kpi("XP acumulado", String(estadoLocal.xp || 0), "sem ranking competitivo") +
          kpi("Trilhas liberadas", String(Object.keys(controle.trilhasAtivas).filter(function (k) { return controle.trilhasAtivas[k]; }).length) + "/4", "definido pelo professor") +
          kpi("Estado do jogo", controle.jogoAtivo ? "Liberado" : "Pausado", controle.avisoSala ? "há recado da turma" : "pronto para jogar");
        return;
      }

      $("#panel-kpis").innerHTML =
        kpi("Estudantes", String(estudantes.length), "em acompanhamento") +
        kpi("Sinais de atenção", String(emAtencao), "incerteza > " + Core.pct(controle.limiarIncerteza)) +
        kpi("Domínio médio", Core.pct(mediaDom), "sem rótulo clínico") +
        kpi("Diferença de ritmo", String(sim.equidade).replace(".", ",") + " p.p.", "meta: abaixo de 10 p.p.");
    }

    function renderAbas() {
      var rail = $("#panel-tabs");
      rail.innerHTML = abas.map(function (a) {
        var ativo = a.id === abaAtiva;
        return '<button type="button" class="panel-tab' + (ativo ? " active" : "") + '" data-panel-tab="' + a.id + '" role="tab" aria-selected="' + ativo + '">' +
          '<span><b>' + Core.esc(a.nome) + "</b><br><small>" + Core.esc(a.desc) + "</small></span></button>";
      }).join("");
      $$("[data-panel-tab]", rail).forEach(function (b) {
        b.addEventListener("click", function () {
          abaAtiva = b.getAttribute("data-panel-tab");
          renderPainel();
        });
      });
    }

    function renderConteudoAluno(stage) {
      var me = controle.estudantes[auth.studentIdx] || controle.estudantes[0];
      if (abaAtiva === "visao") {
        stage.innerHTML =
          '<div class="card"><div class="card-head"><h3>Sua jornada em ' + Core.esc(me.turma) + '</h3><a class="btn btn-primary btn-sm" href="jogo.html">Continuar no jogo</a></div>' +
          '<p class="muted">As preferências abaixo ajustam como os exercícios aparecem no jogo. Nenhuma configuração altera a habilidade avaliada nem expõe rótulos.</p>' +
          '<div class="game-map-grid" style="margin-top:1rem">' +
          Core.SKILLS.map(function (s) {
            var ativa = controle.trilhasAtivas[s.id] !== false;
            return '<div class="mission"><b>' + Core.esc(s.nome) + '</b><p>' + Core.esc(s.desc) + '</p><span class="chip ' + (ativa ? "good" : "warn") + '">' + (ativa ? "Disponível no jogo" : "Pausada pelo professor") + "</span></div>";
          }).join("") + "</div></div>";
        return;
      }
      stage.innerHTML =
        '<div class="card"><div class="card-head"><h3>Suas preferências de apresentação</h3><span class="chip info">Reversível a qualquer momento</span></div>' +
        '<div id="aluno-prefs-box"></div></div>';
      $("#aluno-prefs-box").innerHTML = Object.keys(Core.PREFS_ROTULOS).map(function (k) {
        return '<label class="switch-row"><span><b>' + Core.esc(Core.PREFS_ROTULOS[k]) + '</b></span><input type="checkbox" data-aluno-pref="' + k + '"' + (me.prefs[k] ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>';
      }).join("");
      $$("[data-aluno-pref]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var k = inp.getAttribute("data-aluno-pref");
          me.prefs[k] = inp.checked;
          salvarEAtualizar("Ajustou preferência pessoal: " + Core.PREFS_ROTULOS[k]);
        });
      });
    }

    function renderVisaoEquipe(stage) {
      var lista = controle.estudantes.filter(function (e) {
        return turmaFiltro === "Todas" || e.turma === turmaFiltro;
      });
      var sel = controle.estudantes[alunoSelecionado] || controle.estudantes[0];
      var turmasUnicas = ["Todas", "6º ano A", "6º ano B", "Reforço AEE"];

      var html = '<div class="card"><div class="card-head"><h3>Acompanhamento de estudantes</h3>' +
        '<div class="inline-actions"><label class="sr-only" for="filtro-turma">Filtrar turma</label><select id="filtro-turma" class="field" style="min-height:36px;width:auto">' +
        turmasUnicas.map(function (t) { return '<option value="' + Core.esc(t) + '"' + (turmaFiltro === t ? " selected" : "") + ">" + Core.esc(t) + "</option>"; }).join("") +
        '</select><a class="btn btn-outline btn-sm" href="jogo.html">Abrir jogo</a></div></div>' +
        '<div class="table-scroll"><table class="data-table"><thead><tr><th>Estudante</th><th>Turma</th><th>Domínio</th><th>Incerteza</th><th>Sinal</th><th>Apresentação</th></tr></thead><tbody>' +
        lista.map(function (e) {
          var inc = Core.incerteza(e.p, e.n);
          var sinal = inc > controle.limiarIncerteza && e.p < 0.5 ? "Atenção" : inc > controle.limiarIncerteza ? "Observar" : "Estável";
          var cls = sinal === "Atenção" ? "warn" : sinal === "Observar" ? "info" : "good";
          var ativos = Object.keys(e.prefs).filter(function (k) { return e.prefs[k]; }).map(function (k) { return Core.PREFS_ROTULOS[k]; });
          return '<tr data-est-id="' + e.id + '" class="' + (sel.id === e.id ? "selected" : "") + '"><td><b>' + Core.esc(e.nome) + "</b></td><td>" + Core.esc(e.turma) + "</td><td>" + Core.pct(e.p) + "</td><td>" + Core.pct(inc) + '</td><td><span class="chip ' + cls + '">' + sinal + "</span></td><td>" + Core.esc(ativos.join(", ") || "Padrão") + "</td></tr>";
        }).join("") +
        "</tbody></table></div></div>";

      html += '<div class="control-grid">';
      html += '<div class="card"><h3>Ajustar apresentação de ' + Core.esc(sel.nome) + '</h3><p class="muted small">Mudanças refletem no jogo imediatamente, sem rótulos.</p><div id="team-student-prefs">' +
        Object.keys(Core.PREFS_ROTULOS).map(function (k) {
          return '<label class="switch-row"><span><b>' + Core.esc(Core.PREFS_ROTULOS[k]) + '</b></span><input type="checkbox" data-team-pref="' + k + '"' + (sel.prefs[k] ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>';
        }).join("") + "</div></div>";

      if (auth.role === "coordenador" || auth.role === "administrador") {
        var porTurma = ["6º ano A", "6º ano B", "Reforço AEE"].map(function (t) {
          var grupo = controle.estudantes.filter(function (x) { return x.turma === t; });
          var media = grupo.length ? grupo.reduce(function (s, x) { return s + x.p; }, 0) / grupo.length : 0;
          return { turma: t, total: grupo.length, media: media };
        });
        html += '<div class="card"><h3>Panorama de equidade por turma</h3><div class="plain-list">' +
          porTurma.map(function (item) {
            return '<div class="metric-row"><span>' + Core.esc(item.turma) + " (" + item.total + " est.)</span><b>Domínio médio " + Core.pct(item.media) + "</b></div>";
          }).join("") +
          '</div><p class="table-note">Comparação agregada por turma para orientar apoio AEE sem exposição individual.</p></div>';
      } else {
        html += '<div class="card"><h3>Últimos eventos do jogo</h3><div class="audit-list">' +
          controle.auditoria.slice(0, 6).map(function (a) {
            return '<div class="audit-item"><b>' + Core.esc(a.hora) + "</b><span>" + Core.esc(a.ator + ": " + a.acao) + "</span></div>";
          }).join("") + "</div></div>";
      }
      html += "</div>";
      stage.innerHTML = html;

      $("#filtro-turma").addEventListener("change", function () {
        turmaFiltro = this.value;
        renderPainel();
      });
      $$("[data-est-id]", stage).forEach(function (tr) {
        tr.addEventListener("click", function () {
          alunoSelecionado = Number(tr.getAttribute("data-est-id"));
          renderPainel();
        });
      });
      $$("[data-team-pref]", stage).forEach(function (inp) {
        inp.addEventListener("change", function () {
          var k = inp.getAttribute("data-team-pref");
          sel.prefs[k] = inp.checked;
          salvarEAtualizar("Ajustou " + Core.PREFS_ROTULOS[k] + " para " + sel.nome);
        });
      });
    }

    function renderControleJogo(stage) {
      var isAdmin = auth.role === "administrador";
      var isCoord = auth.role === "coordenador";
      var html = '<div class="control-grid">';

      html += '<div class="card"><h3>Estado e recado ao vivo</h3><div class="form-stack">' +
        '<label class="switch-row"><span><b>Jogo liberado para estudantes</b><small>Pausa ou retoma o acesso em jogo.html</small></span><input type="checkbox" id="ctrl-jogo-ativo"' + (controle.jogoAtivo ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>' +
        '<div><label class="field-label" for="ctrl-turma-ativa">Turma em foco</label><select id="ctrl-turma-ativa" class="field">' +
        ["6º ano A", "6º ano B", "Reforço AEE"].map(function (t) { return '<option value="' + t + '"' + (controle.turmaAtiva === t ? " selected" : "") + ">" + t + "</option>"; }).join("") +
        "</select></div>" +
        '<div><label class="field-label" for="ctrl-aviso">Recado exibido no topo do jogo</label><input id="ctrl-aviso" class="field" value="' + Core.esc(controle.avisoSala) + '" placeholder="Ex.: Hoje focamos em simplificar frações."></div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="ctrl-salvar-aviso">Aplicar no jogo</button>' +
        "</div></div>";

      html += '<div class="card"><h3>Trilhas liberadas e roteamento</h3><div class="form-stack">' +
        Core.SKILLS.map(function (s) {
          return '<label class="switch-row"><span><b>' + Core.esc(s.nome) + '</b></span><input type="checkbox" data-ctrl-trilha="' + s.id + '"' + (controle.trilhasAtivas[s.id] !== false ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>';
        }).join("") +
        '<div><label class="field-label" for="ctrl-roteamento">Estratégia de roteamento</label><select id="ctrl-roteamento" class="field">' +
        '<option value="auto"' + (controle.modoRoteamento === "auto" ? " selected" : "") + ">Automático por incerteza (recomendado)</option>" +
        '<option value="rapido"' + (controle.modoRoteamento === "rapido" ? " selected" : "") + ">Forçar BKT rápido</option>" +
        '<option value="robusto"' + (controle.modoRoteamento === "robusto" ? " selected" : "") + ">Forçar modelo robusto</option>" +
        '<option value="padrao"' + (controle.modoRoteamento === "padrao" ? " selected" : "") + ">Travar na sequência padrão</option>" +
        "</select></div>" +
        '<div class="range-row"><label class="field-label" for="ctrl-limiar">Limiar de incerteza (' + Core.pct(controle.limiarIncerteza) + ')</label><input id="ctrl-limiar" type="range" min="15" max="60" step="5" value="' + Math.round(controle.limiarIncerteza * 100) + '"></div>' +
        "</div></div>";

      if (isAdmin || isCoord) {
        html += '<div class="card"><h3>Regras do jogo e canais</h3><div class="form-stack">' +
          '<div class="form-row-2"><div><label class="field-label" for="ctrl-xp">XP por acerto</label><input id="ctrl-xp" class="field" type="number" min="5" max="100" step="5" value="' + controle.xpBase + '"></div>' +
          '<div><label class="field-label" for="ctrl-vidas">Vidas iniciais</label><input id="ctrl-vidas" class="field" type="number" min="1" max="5" value="' + controle.vidasIniciais + '"></div></div>' +
          '<label class="switch-row"><span><b>Dica gratuita</b><small>Sem desconto de XP ao pedir ajuda</small></span><input type="checkbox" id="ctrl-dica"' + (controle.dicaGratuita ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>' +
          '<label class="switch-row"><span><b>Canal SMS ativo</b></span><input type="checkbox" id="ctrl-canal-sms"' + (controle.canais.sms !== false ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>' +
          '<label class="switch-row"><span><b>Canal Offline ativo</b></span><input type="checkbox" id="ctrl-canal-offline"' + (controle.canais.offline !== false ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>' +
          (isAdmin ? '<button type="button" class="btn btn-outline btn-sm" id="ctrl-reset-global">Restaurar configurações de fábrica</button>' : "") +
          "</div></div>";
      }

      html += "</div>";
      stage.innerHTML = html;

      $("#ctrl-jogo-ativo").addEventListener("change", function () {
        controle.jogoAtivo = this.checked;
        salvarEAtualizar(controle.jogoAtivo ? "Liberou o jogo para a turma." : "Pausou o jogo para a turma.");
      });
      $("#ctrl-turma-ativa").addEventListener("change", function () {
        controle.turmaAtiva = this.value;
        salvarEAtualizar("Alterou turma ativa para " + controle.turmaAtiva);
      });
      $("#ctrl-salvar-aviso").addEventListener("click", function () {
        controle.avisoSala = $("#ctrl-aviso").value.trim();
        salvarEAtualizar(controle.avisoSala ? "Enviou recado ao vivo para o jogo." : "Limpou o recado da turma.");
      });
      $$("[data-ctrl-trilha]", stage).forEach(function (inp) {
        inp.addEventListener("change", function () {
          var id = inp.getAttribute("data-ctrl-trilha");
          controle.trilhasAtivas[id] = inp.checked;
          salvarEAtualizar((inp.checked ? "Liberou" : "Pausou") + " a trilha " + id);
        });
      });
      $("#ctrl-roteamento").addEventListener("change", function () {
        controle.modoRoteamento = this.value;
        salvarEAtualizar("Alterou roteamento para " + this.value);
      });
      $("#ctrl-limiar").addEventListener("change", function () {
        controle.limiarIncerteza = Number(this.value) / 100;
        salvarEAtualizar("Ajustou limiar de incerteza para " + this.value + "%");
      });

      if ($("#ctrl-xp")) {
        $("#ctrl-xp").addEventListener("change", function () {
          controle.xpBase = Core.clamp(Number(this.value) || 20, 5, 100);
          salvarEAtualizar("Ajustou XP base para " + controle.xpBase);
        });
        $("#ctrl-vidas").addEventListener("change", function () {
          controle.vidasIniciais = Core.clamp(Number(this.value) || 3, 1, 5);
          salvarEAtualizar("Ajustou vidas iniciais para " + controle.vidasIniciais);
        });
        $("#ctrl-dica").addEventListener("change", function () {
          controle.dicaGratuita = this.checked;
          salvarEAtualizar("Dica gratuita: " + (this.checked ? "ativada" : "desativada"));
        });
        $("#ctrl-canal-sms").addEventListener("change", function () {
          controle.canais.sms = this.checked;
          salvarEAtualizar("Canal SMS " + (this.checked ? "ativado" : "desativado"));
        });
        $("#ctrl-canal-offline").addEventListener("change", function () {
          controle.canais.offline = this.checked;
          salvarEAtualizar("Canal Offline " + (this.checked ? "ativado" : "desativado"));
        });
      }
      if ($("#ctrl-reset-global")) {
        $("#ctrl-reset-global").addEventListener("click", function () {
          controle = Core.controlePadrao();
          salvarEAtualizar("Restaurou as configurações padrão do sistema.");
        });
      }
    }

    function renderCuradoria(stage) {
      var todas = Core.todasQuestoes(controle);
      var html = '<div class="control-grid">';

      html += '<div class="card"><h3>Adicionar questão ao jogo</h3><form class="form-stack" id="form-nova-questao">' +
        '<div><label class="field-label" for="nq-skill">Habilidade</label><select id="nq-skill" class="field">' +
        Core.SKILLS.map(function (s) { return '<option value="' + s.id + '">' + Core.esc(s.nome) + "</option>"; }).join("") +
        "</select></div>" +
        '<div><label class="field-label" for="nq-texto">Enunciado</label><input id="nq-texto" class="field" required placeholder="Ex.: Quanto é 3/5 + 1/5?"></div>' +
        '<div class="form-row-2"><div><label class="field-label" for="nq-a">Opção A</label><input id="nq-a" class="field" required></div><div><label class="field-label" for="nq-b">Opção B</label><input id="nq-b" class="field" required></div></div>' +
        '<div class="form-row-2"><div><label class="field-label" for="nq-c">Opção C</label><input id="nq-c" class="field" required></div><div><label class="field-label" for="nq-certa">Correta</label><select id="nq-certa" class="field"><option value="0">Opção A</option><option value="1">Opção B</option><option value="2">Opção C</option></select></div></div>' +
        '<div><label class="field-label" for="nq-dica">Dica pedagógica</label><input id="nq-dica" class="field" required placeholder="Explique o primeiro passo sem entregar a letra."></div>' +
        '<button type="submit" class="btn btn-primary btn-sm">Publicar no jogo</button>' +
        "</form></div>";

      html += '<div class="card"><h3>Fila de aprovação humana (variantes acessíveis)</h3><div class="form-stack">' +
        controle.filaAprovacao.map(function (item) {
          return '<div class="approval-item' + (item.aprovado ? " approved" : "") + '">' +
            '<div><span class="chip info">' + Core.esc(item.formato) + "</span> <b>" + Core.esc(item.original) + "</b></div>" +
            '<p class="small" style="margin:0">' + Core.esc(item.sugestao) + "</p>" +
            '<div class="inline-actions"><button type="button" class="btn btn-outline btn-sm" data-aprovar-var="' + item.id + '">' +
            (item.aprovado ? "Aprovada (revogar)" : "Aprovar variante") + "</button></div></div>";
        }).join("") + "</div></div>";

      html += "</div>";
      html += '<div class="card"><h3>Banco ativo no jogo (' + todas.length + ' questões)</h3><div class="table-scroll"><table class="data-table compact"><thead><tr><th>ID</th><th>Habilidade</th><th>Enunciado</th><th>Origem</th><th>Ação</th></tr></thead><tbody>' +
        todas.map(function (q) {
          var custom = String(q.id).indexOf("custom-") === 0;
          return "<tr><td>" + Core.esc(q.id) + "</td><td>" + Core.esc(q.skill) + "</td><td>" + Core.esc(q.texto) + "</td><td>" + (custom ? "Painel" : "Base") + "</td><td>" +
            (custom ? '<button type="button" class="btn btn-quiet btn-sm" data-del-q="' + Core.esc(q.id) + '">Remover</button>' : "Padrão") + "</td></tr>";
        }).join("") + "</tbody></table></div></div>";

      stage.innerHTML = html;

      $("#form-nova-questao").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var nova = {
          id: "custom-" + Date.now(),
          apiId: "q01",
          skill: $("#nq-skill").value,
          dificuldade: 0.5,
          texto: $("#nq-texto").value.trim(),
          textoLiteral: $("#nq-texto").value.trim(),
          passos: [$("#nq-texto").value.trim(), $("#nq-dica").value.trim()],
          opts: [$("#nq-a").value.trim(), $("#nq-b").value.trim(), $("#nq-c").value.trim()],
          right: Number($("#nq-certa").value),
          dica: $("#nq-dica").value.trim()
        };
        controle.questoesCustom.push(nova);
        salvarEAtualizar("Adicionou questão ao jogo na trilha " + nova.skill);
      });

      $$("[data-aprovar-var]", stage).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-aprovar-var");
          controle.filaAprovacao.forEach(function (v) {
            if (v.id === id) v.aprovado = !v.aprovado;
          });
          salvarEAtualizar("Atualizou revisão humana da variante " + id);
        });
      });

      $$("[data-del-q]", stage).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-del-q");
          controle.questoesCustom = controle.questoesCustom.filter(function (q) { return String(q.id) !== id; });
          salvarEAtualizar("Removeu questão personalizada " + id);
        });
      });
    }

    function renderUsuarios(stage) {
      var html = '<div class="control-grid">' +
        '<div class="card"><h3>Cadastrar conta de acesso</h3><form class="form-stack" id="form-novo-user">' +
        '<div><label class="field-label" for="nu-nome">Nome completo</label><input id="nu-nome" class="field" required></div>' +
        '<div><label class="field-label" for="nu-email">E-mail</label><input id="nu-email" class="field" type="email" required></div>' +
        '<div class="form-row-2"><div><label class="field-label" for="nu-role">Perfil</label><select id="nu-role" class="field">' +
        '<option value="aluno">Aluno</option><option value="professor">Professor</option><option value="coordenador">Coordenador</option><option value="administrador">Administrador</option>' +
        '</select></div><div><label class="field-label" for="nu-turma">Turma</label><input id="nu-turma" class="field" value="6º ano A" required></div></div>' +
        '<div><label class="field-label" for="nu-senha">Senha inicial</label><input id="nu-senha" class="field" value="1234" required></div>' +
        '<button type="submit" class="btn btn-primary btn-sm">Criar conta</button></form></div>' +
        '<div class="card"><h3>Contas cadastradas</h3><div class="table-scroll"><table class="data-table compact"><thead><tr><th>Nome</th><th>Perfil</th><th>Turma</th><th>Status</th><th>Ação</th></tr></thead><tbody>' +
        controle.usuarios.map(function (u) {
          return "<tr><td><b>" + Core.esc(u.nome) + "</b><br><small class='muted'>" + Core.esc(u.email) + "</small></td><td>" + Core.esc(u.role) + "</td><td>" + Core.esc(u.turma) + "</td><td>" + (u.ativo !== false ? "Ativo" : "Bloqueado") + "</td><td>" +
            (u.id === auth.id ? "Atual" : '<button type="button" class="btn btn-quiet btn-sm" data-toggle-u="' + Core.esc(u.id) + '">' + (u.ativo !== false ? "Desativar" : "Ativar") + "</button>") +
            "</td></tr>";
        }).join("") + "</tbody></table></div></div></div>";
      stage.innerHTML = html;

      $("#form-novo-user").addEventListener("submit", function (ev) {
        ev.preventDefault();
        controle.usuarios.push({
          id: "u-" + Date.now(),
          nome: $("#nu-nome").value.trim(),
          email: $("#nu-email").value.trim().toLowerCase(),
          senha: $("#nu-senha").value.trim(),
          role: $("#nu-role").value,
          studentIdx: 0,
          turma: $("#nu-turma").value.trim(),
          ativo: true
        });
        salvarEAtualizar("Cadastrou usuário " + $("#nu-nome").value.trim());
      });

      $$("[data-toggle-u]", stage).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-toggle-u");
          controle.usuarios.forEach(function (u) {
            if (u.id === id) u.ativo = u.ativo === false;
          });
          salvarEAtualizar("Alterou status da conta " + id);
        });
      });
    }

    function renderAuditoria(stage) {
      var apiAtual = window.TRILHACERTA_API || "";
      stage.innerHTML =
        '<div class="control-grid">' +
        '<div class="card"><h3>Integração opcional com API FastAPI</h3><div class="form-stack">' +
        '<div><label class="field-label" for="api-url-input">URL do backend FastAPI</label><input id="api-url-input" class="field" value="' + Core.esc(apiAtual) + '" placeholder="http://127.0.0.1:8000"></div>' +
        '<div class="inline-actions"><button type="button" class="btn btn-primary btn-sm" id="api-save-btn">Salvar e testar /api/health</button><button type="button" class="btn btn-quiet btn-sm" id="api-clear-btn">Usar apenas local</button></div>' +
        '<p class="small muted" id="api-status-msg">' + (apiAtual ? "API configurada: " + Core.esc(apiAtual) : "Modo estático local ativo (sem rede).") + "</p>" +
        "</div></div>" +
        '<div class="card"><h3>Trilha de auditoria do controle</h3><div class="audit-list">' +
        controle.auditoria.map(function (a) {
          return '<div class="audit-item"><b>' + Core.esc(a.hora) + "</b><span>" + Core.esc(a.ator + ": " + a.acao) + "</span></div>";
        }).join("") + "</div></div></div>";

      $("#api-save-btn").addEventListener("click", function () {
        var url = $("#api-url-input").value.trim().replace(/\/+$/, "");
        try { localStorage.setItem("tc-api", url); } catch (e) { /* ignora */ }
        window.TRILHACERTA_API = url;
        Core.api("/api/health").then(function (d) {
          $("#api-status-msg").textContent = "Conectado com sucesso: versão " + d.versao;
          aviso("API FastAPI respondendo normalmente.");
        }).catch(function () {
          $("#api-status-msg").textContent = "Não respondeu no momento; modo local continua ativo.";
        });
      });
      $("#api-clear-btn").addEventListener("click", function () {
        try { localStorage.removeItem("tc-api"); } catch (e) { /* ignora */ }
        window.TRILHACERTA_API = "";
        $("#api-url-input").value = "";
        $("#api-status-msg").textContent = "Modo estático local ativo.";
      });
    }

    function renderStage() {
      var stage = $("#panel-stage");
      if (auth.role === "aluno") {
        renderConteudoAluno(stage);
        return;
      }
      if (abaAtiva === "visao") renderVisaoEquipe(stage);
      else if (abaAtiva === "jogo") renderControleJogo(stage);
      else if (abaAtiva === "curadoria") renderCuradoria(stage);
      else if (abaAtiva === "usuarios") renderUsuarios(stage);
      else if (abaAtiva === "auditoria") renderAuditoria(stage);
    }

    function renderPainel() {
      controle = Core.lerControle();
      renderCabecalho();
      renderKPIs();
      renderAbas();
      renderStage();
    }

    $("#panel-logout-btn").addEventListener("click", function () {
      Core.sair();
      window.location.href = "login.html";
    });

    var menuBtn = $("#menu-btn"), navMobile = $("#nav-mobile");
    if (menuBtn && navMobile) {
      menuBtn.addEventListener("click", function () {
        var aberto = menuBtn.getAttribute("aria-expanded") === "true";
        menuBtn.setAttribute("aria-expanded", String(!aberto));
        navMobile.hidden = aberto;
      });
    }

    Core.onSync(function (origem) {
      if (origem === "controle" || origem === Core.STORAGE_CONTROLE || origem === "estado" || origem === Core.STORAGE_ESTADO) {
        renderPainel();
      }
    });

    renderPainel();
  }

  initLogin();
  initPainel();
}());
