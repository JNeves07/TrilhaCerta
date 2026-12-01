/* ============================================================
   TrilhaCerta — página dedicada do jogo (jogo.html)
   Lê e respeita ao vivo as regras do painel de controle (TrilhaCore).
   ============================================================ */
(function () {
  "use strict";

  var Core = window.TrilhaCore;
  if (!Core) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var controle = Core.lerControle();
  var auth = Core.getSessaoAuth();

  function novoJogoEstado(ctrl) {
    return {
      screen: "mapa",
      xp: 0,
      combo: 0,
      melhorCombo: 0,
      vidas: ctrl ? ctrl.vidasIniciais : 3,
      respondidas: 0,
      acertos: 0,
      dicas: 0,
      pausas: 0,
      porSkill: { comparar: 0, somar: 0, simplificar: 0, problemas: 0 }
    };
  }

  var state = {
    student: 0,
    channel: "app",
    session: null,
    logs: [],
    game: novoJogoEstado(controle)
  };

  function alunoAtual() {
    if (auth && auth.role === "aluno") {
      return controle.estudantes[auth.studentIdx] || controle.estudantes[0];
    }
    return controle.estudantes[state.student] || controle.estudantes[0];
  }

  function prefsAtuais() {
    var aluno = alunoAtual();
    return (aluno && aluno.prefs) || { ritmo: true, passos: true, lingua: false, baixa: false, voz: false, visual: true };
  }

  function salvarLocal() {
    try {
      localStorage.setItem(Core.STORAGE_ESTADO, JSON.stringify({
        student: state.student,
        prefs: prefsAtuais(),
        session: state.session,
        logs: state.logs.slice(-20),
        game: state.game
      }));
    } catch (e) { /* storage indisponível */ }
    Core.emitirSync("estado");
  }

  function carregarLocal() {
    try {
      var salvo = JSON.parse(localStorage.getItem(Core.STORAGE_ESTADO) || "null");
      if (!salvo) return;
      if (typeof salvo.student === "number" && controle.estudantes[salvo.student]) state.student = salvo.student;
      if (salvo.session && salvo.session.qid) state.session = salvo.session;
      if (Array.isArray(salvo.logs)) state.logs = salvo.logs;
      if (salvo.game) {
        Object.keys(state.game).forEach(function (k) {
          if (typeof salvo.game[k] === "number") state.game[k] = Math.max(0, salvo.game[k]);
        });
        if (salvo.game.porSkill) {
          Core.SKILLS.forEach(function (s) {
            if (typeof salvo.game.porSkill[s.id] === "number") state.game.porSkill[s.id] = Math.max(0, salvo.game.porSkill[s.id]);
          });
        }
        if (["mapa", "desafio", "recompensas", "config"].indexOf(salvo.game.screen) >= 0) {
          state.game.screen = salvo.game.screen;
        }
      }
    } catch (e) { /* ignora */ }
  }

  function aviso(texto) {
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.textContent = texto;
    $("#toasts").appendChild(el);
    setTimeout(function () { el.remove(); }, 3800);
    var live = $("#sr-live");
    live.textContent = "";
    setTimeout(function () { live.textContent = texto; }, 30);
  }

  function questoesDisponiveis() {
    var todas = Core.todasQuestoes(controle);
    var ativas = todas.filter(function (q) { return controle.trilhasAtivas[q.skill] !== false; });
    return ativas.length ? ativas : todas;
  }

  function novaSessao() {
    var aluno = alunoAtual();
    var lista = questoesDisponiveis();
    state.session = {
      aluno: aluno.nome,
      qid: lista[0].id,
      p: aluno.p,
      n: aluno.n,
      selecionada: null,
      respondida: false,
      correto: null,
      erro: 0,
      dica: false,
      rota: null
    };
    state.game = novoJogoEstado(controle);
    salvarLocal();
  }

  function garantirSessao() {
    var lista = questoesDisponiveis();
    if (!state.session || !lista.some(function (q) { return q.id === state.session.qid; })) {
      novaSessao();
    }
  }

  function aplicarPreferenciasMovimento() {
    var prefs = prefsAtuais();
    var reduz = !!prefs.baixa || !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    document.body.classList.toggle("motion-reduced", reduz);
  }

  function renderTopoEstado() {
    controle = Core.lerControle();
    auth = Core.getSessaoAuth();
    aplicarPreferenciasMovimento();

    var badge = $("#jogo-user-badge");
    var loginLink = $("#nav-login-link");
    var switchBtn = $("#jogo-switch-user");
    var panelBtn = $("#jogo-panel-btn");

    if (auth) {
      var papel = Core.ROLES[auth.role] ? Core.ROLES[auth.role].nome : auth.role;
      badge.textContent = papel + ": " + auth.nome;
      badge.className = "role-badge ink";
      loginLink.textContent = "Trocar conta";
      switchBtn.textContent = "Trocar conta";
      panelBtn.textContent = auth.role === "aluno" ? "Meu espaço" : "Painel de controle";
    } else {
      badge.textContent = "Visitante (demo)";
      badge.className = "role-badge";
      loginLink.textContent = "Entrar";
      switchBtn.textContent = "Fazer login";
      panelBtn.textContent = "Ir ao painel";
    }

    var modos = {
      auto: "Roteamento automático",
      rapido: "Roteamento BKT rápido",
      robusto: "Modelo robusto fixo",
      padrao: "Sequência padrão fixa"
    };
    $("#sync-meta-text").textContent = (modos[controle.modoRoteamento] || "Roteamento automático") +
      " · Limiar " + Core.pct(controle.limiarIncerteza) +
      " · XP base " + controle.xpBase;

    var bannerAviso = $("#jogo-aviso-sala");
    if (controle.avisoSala && controle.avisoSala.trim()) {
      bannerAviso.hidden = false;
      $("#jogo-aviso-texto").textContent = controle.avisoSala;
    } else {
      bannerAviso.hidden = true;
    }

    var pausado = !controle.jogoAtivo;
    $("#jogo-pausado-wall").hidden = !pausado;
    $("#jogo-shell").hidden = pausado;
    if (pausado && controle.avisoSala) {
      $("#jogo-pausado-motivo").textContent = "Recado do painel: " + controle.avisoSala;
    }
  }

  function irParaTela(nome) {
    if (["mapa", "desafio", "recompensas", "config"].indexOf(nome) < 0) nome = "mapa";
    state.game.screen = nome;
    salvarLocal();
    renderTudo();
  }

  function abrirMissao(skillId) {
    if (controle.trilhasAtivas[skillId] === false) {
      aviso("Esta trilha está bloqueada pelo painel no momento.");
      return;
    }
    var lista = questoesDisponiveis().filter(function (q) { return q.skill === skillId; });
    if (!lista.length) return;
    garantirSessao();
    state.session.qid = lista[0].id;
    state.session.selecionada = null;
    state.session.respondida = false;
    state.session.correto = null;
    state.session.dica = false;
    if (state.game.vidas === 0) state.game.vidas = controle.vidasIniciais;
    salvarLocal();
    irParaTela("desafio");
  }

  function renderMapa() {
    var box = $("#game-map-list");
    var todas = Core.todasQuestoes(controle);
    $("#game-xp-mapa").textContent = state.game.xp + " XP";
    $("#mapa-turma-info").textContent = "Turma ativa: " + controle.turmaAtiva + " · " + todas.length + " questões disponíveis.";

    box.innerHTML = Core.SKILLS.map(function (skill) {
      var ativa = controle.trilhasAtivas[skill.id] !== false;
      var daSkill = todas.filter(function (q) { return q.skill === skill.id; });
      var total = daSkill.length;
      var feitas = Math.min(state.game.porSkill[skill.id] || 0, total);
      var valor = total ? Math.round((feitas / total) * 100) : 0;
      var concluida = total > 0 && feitas >= total;

      return '<article class="mission' + (concluida ? " done" : "") + '">' +
        '<div class="mission-top"><b>' + Core.esc(skill.nome) + "</b><span>" +
        (!ativa ? "Pausada no painel" : concluida ? "Concluída" : feitas + "/" + total) + "</span></div>" +
        "<p>" + Core.esc(!ativa ? "Esta trilha foi desabilitada temporariamente pelo professor ou coordenador." : skill.desc) + "</p>" +
        '<div class="meter"><span style="width:' + valor + '%"></span></div>' +
        '<div class="mission-foot"><small>' + valor + "% da fase</small>" +
        '<button type="button" class="btn btn-primary btn-sm" data-missao="' + Core.esc(skill.id) + '"' + (ativa ? "" : " disabled") + ">" +
        (ativa ? (concluida ? "Revisar" : "Jogar") : "Bloqueada") + "</button></div></article>";
    }).join("");

    $$("[data-missao]", box).forEach(function (b) {
      b.addEventListener("click", function () { abrirMissao(b.getAttribute("data-missao")); });
    });
  }

  function renderDesafio() {
    garantirSessao();
    var s = state.session;
    var aluno = alunoAtual();
    var prefs = prefsAtuais();
    var todas = questoesDisponiveis();
    var q = todas.filter(function (x) { return x.id === s.qid; })[0] || todas[0];
    var skill = Core.SKILLS.filter(function (x) { return x.id === q.skill; })[0];
    var inc = Core.incerteza(aluno.p, aluno.n);

    $("#game-skill").textContent = skill ? skill.nome : q.skill;
    $("#game-student-label").textContent = "Estudante: " + aluno.nome + " · " + aluno.turma + " (" + aluno.ritmo + ")";
    $("#game-stat-xp").textContent = state.game.xp;
    $("#game-stat-combo").textContent = state.game.combo;
    $("#game-stat-vidas").textContent = state.game.vidas;
    $("#game-meter-bar").style.width = Core.pct(aluno.p);
    $("#game-domain-chip").textContent = "Domínio " + Core.pct(aluno.p);
    $("#game-uncertainty-chip").textContent = "Incerteza " + Core.pct(inc);
    $("#game-route-chip").textContent = s.rota ? "Rota: " + s.rota : "Rota: aguardando";

    var texto = Core.textoAdaptado(q, prefs);
    var letras = ["A", "B", "C"];
    var html = "<h4>" + Core.esc(skill ? skill.nome : q.skill) + "</h4><p>" + Core.esc(texto) + "</p>";

    if (prefs.passos && Array.isArray(q.passos) && q.passos.length) {
      html += '<ol class="q-steps">' + q.passos.map(function (passo) {
        return "<li>" + Core.esc(passo) + "</li>";
      }).join("") + "</ol>";
    }
    if (prefs.visual) {
      html += Core.renderVisualHTML(q);
    }
    html += '<div class="game-options" role="group" aria-label="Alternativas">';
    q.opts.forEach(function (op, i) {
      var cls = "game-opt";
      if (s.selecionada === i) cls += " selected";
      if (s.respondida && i === q.right) cls += " correct";
      if (s.respondida && s.selecionada === i && i !== q.right) cls += " wrong";
      html += '<button type="button" class="' + cls + '" data-game-opt="' + i + '"' + (s.respondida ? " disabled" : "") + "><span>" + letras[i] + "</span>" + Core.esc(op) + "</button>";
    });
    html += "</div>";

    var box = $("#game-question");
    box.innerHTML = html;

    $$("[data-game-opt]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        if (s.respondida) return;
        s.selecionada = Number(b.getAttribute("data-game-opt"));
        salvarLocal();
        renderDesafio();
      });
    });

    var feedback = $("#game-feedback");
    feedback.className = "game-feedback";
    if (s.respondida) {
      feedback.classList.add(s.correto ? "ok" : "no");
      feedback.textContent = (s.correto ? "Acertou! " : "Ainda não. ") + q.dica;
    } else if (s.dica) {
      feedback.textContent = "Dica: " + q.dica;
    } else {
      feedback.textContent = controle.dicaGratuita
        ? "Escolha uma alternativa. A dica é gratuita e não tira vida."
        : "Escolha uma alternativa para responder.";
    }

    $("#game-check").textContent = s.respondida ? "Próxima questão" : "Confirmar resposta";
    $("#game-check").disabled = !s.respondida && s.selecionada === null;
    $("#game-hint").disabled = s.respondida || s.dica;
    $("#game-next").hidden = !s.respondida;
    var speakBtn = $("#game-speak");
    speakBtn.hidden = !prefs.voz || prefs.baixa;
  }

  function responder() {
    garantirSessao();
    var s = state.session;
    var lista = questoesDisponiveis();
    var idxAtual = -1;
    lista.forEach(function (item, idx) { if (item.id === s.qid) idxAtual = idx; });
    var q = lista[idxAtual >= 0 ? idxAtual : 0];
    if (!q) return;

    if (s.respondida) {
      var proximo = lista[(idxAtual + 1) % lista.length];
      s.qid = proximo.id;
      s.selecionada = null;
      s.respondida = false;
      s.correto = null;
      s.dica = false;
      if (state.game.vidas === 0) state.game.vidas = controle.vidasIniciais;
      salvarLocal();
      renderTudo();
      return;
    }
    if (s.selecionada === null) return;

    var aluno = alunoAtual();
    s.correto = s.selecionada === q.right;
    var decisao = Core.rotear(aluno.p, aluno.n, controle);
    s.rota = decisao.rota;
    aluno.p = Core.bkt(aluno.p, s.correto);
    aluno.n += 1;
    s.p = aluno.p;
    s.n = aluno.n;
    s.respondida = true;
    s.erro = s.correto ? 0 : s.erro + 1;

    var g = state.game;
    g.respondidas += 1;
    g.porSkill[q.skill] = (g.porSkill[q.skill] || 0) + 1;
    var ganho;
    if (s.correto) {
      g.acertos += 1;
      g.combo += 1;
      g.melhorCombo = Math.max(g.melhorCombo, g.combo);
      ganho = controle.xpBase + (g.combo - 1) * 5;
    } else {
      g.combo = 0;
      g.vidas = Math.max(0, g.vidas - 1);
      ganho = 5;
    }
    g.xp += ganho;

    var acaoLog = aluno.nome + " respondeu (" + (s.correto ? "acerto" : "erro") + ") em " + q.skill + " · Rota: " + decisao.rota;
    controle = Core.salvarControle(controle, "Jogo", acaoLog);
    salvarLocal();

    if (window.TRILHACERTA_API) {
      var prefsApi = [];
      var prefs = prefsAtuais();
      if (prefs.passos) prefsApi.push("passos_curtos");
      if (prefs.lingua) prefsApi.push("linguagem_literal");
      if (prefs.baixa) prefsApi.push("baixa_carga_sensorial");
      if (prefs.voz) prefsApi.push("leitura_em_voz_alta");
      if (prefs.visual) prefsApi.push("apoio_visual");
      Core.api("/api/resposta", {
        method: "POST",
        body: JSON.stringify({
          estudante_id: aluno.apiId || "est-01",
          pergunta_id: q.apiId || "q01",
          correto: s.correto,
          prefs: prefsApi
        })
      }).catch(function () { /* fallback local mantido */ });
    }

    if (decisao.acionado) {
      aviso(decisao.padrao ? "Incerteza elevada: sequência padrão aplicada e professor avisado." : "Modelo robusto acionado para esta questão.");
    }
    if (s.erro >= 2) {
      aviso("Dois erros seguidos: sugerimos usar uma dica ou fazer uma pausa guiada.");
    }

    renderTudo();
  }

  function pedirDica() {
    garantirSessao();
    var s = state.session;
    if (s.respondida || s.dica) return;
    s.dica = true;
    state.game.dicas += 1;
    if (!controle.dicaGratuita) {
      state.game.xp = Math.max(0, state.game.xp - 5);
    }
    salvarLocal();
    renderDesafio();
  }

  function pausaGuiada() {
    var overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Pausa guiada");
    overlay.innerHTML = '<div class="modal-card"><h3>Pausa guiada</h3><p>Uma respiração curta antes de voltar. Sem cronômetro e sem perda de XP.</p><ol class="plain-list" style="counter-reset:p"><li>Inspire pelo nariz.</li><li>Solte o ar devagar.</li><li>Retome quando se sentir pronto.</li></ol><button type="button" class="btn btn-primary" id="fechar-pausa">Voltar ao desafio</button></div>';
    document.body.appendChild(overlay);
    $("#fechar-pausa").addEventListener("click", function () { overlay.remove(); });
    $("#fechar-pausa").focus();
    state.game.pausas += 1;
    salvarLocal();
  }

  function renderRecompensas() {
    var box = $("#game-badges");
    var g = state.game;
    var todas = Core.todasQuestoes(controle);
    var faseCompleta = Core.SKILLS.some(function (s) {
      var total = todas.filter(function (q) { return q.skill === s.id; }).length;
      return total > 0 && (g.porSkill[s.id] || 0) >= total;
    });
    var selos = [
      { n: "Primeiro passo", d: "Respondeu à primeira missão.", ok: g.respondidas >= 1 },
      { n: "Sequência três", d: "Acertou três em sequência.", ok: g.melhorCombo >= 3 },
      { n: "Mente curiosa", d: "Pediu dica quando precisou.", ok: g.dicas >= 1 },
      { n: "Sem pressa", d: "Usou a pausa guiada.", ok: g.pausas >= 1 },
      { n: "Fase concluída", d: "Fechou uma trilha de frações.", ok: faseCompleta },
      { n: "Constância", d: "Somou cinco acertos no seu ritmo.", ok: g.acertos >= 5 }
    ];
    var liberados = selos.filter(function (s) { return s.ok; }).length;
    $("#game-chip-conquistas").textContent = liberados + "/" + selos.length;
    box.innerHTML = selos.map(function (s) {
      return '<article class="badge' + (s.ok ? " unlocked" : "") + '"><div class="badge-icon" aria-hidden="true">' + Core.esc(s.n.slice(0, 2).toUpperCase()) + "</div><b>" + Core.esc(s.n) + "</b><small>" + Core.esc(s.ok ? s.d : "Bloqueada: " + s.d) + "</small></article>";
    }).join("");
  }

  function renderConfig() {
    var pickerWrap = $("#student-picker-wrap");
    var sel = $("#jogo-student-select");
    if (auth && auth.role === "aluno") {
      pickerWrap.hidden = true;
    } else {
      pickerWrap.hidden = false;
      sel.innerHTML = controle.estudantes.map(function (e, idx) {
        return '<option value="' + idx + '">' + Core.esc(e.nome + " · " + e.turma + " (" + e.ritmo + ")") + "</option>";
      }).join("");
      sel.value = String(state.student);
    }

    var prefs = prefsAtuais();
    var lista = $("#jogo-prefs-list");
    lista.innerHTML = "<legend>Apresentação</legend>" + Object.keys(Core.PREFS_ROTULOS).map(function (k) {
      return '<label class="switch-row"><span><b>' + Core.esc(Core.PREFS_ROTULOS[k]) + '</b></span><input type="checkbox" data-pref="' + k + '"' + (prefs[k] ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>';
    }).join("");

    $$("[data-pref]", lista).forEach(function (inp) {
      inp.addEventListener("change", function () {
        var chave = inp.getAttribute("data-pref");
        var aluno = alunoAtual();
        aluno.prefs[chave] = inp.checked;
        controle = Core.salvarControle(controle, aluno.nome, "Atualizou preferência: " + Core.PREFS_ROTULOS[chave]);
        aplicarPreferenciasMovimento();
        salvarLocal();
        renderDesafio();
      });
    });

    renderCanal();
  }

  function renderCanal() {
    var box = $("#jogo-channel-box");
    $$("#jogo-channel-group .seg").forEach(function (btn) {
      var ch = btn.getAttribute("data-channel");
      var habilitado = controle.canais[ch] !== false;
      btn.disabled = !habilitado;
      var ativo = state.channel === ch && habilitado;
      btn.classList.toggle("active", ativo);
      btn.setAttribute("aria-pressed", String(ativo));
    });
    if (controle.canais[state.channel] === false) state.channel = "app";

    if (state.channel === "app") {
      box.innerHTML = '<p class="muted small">Canal App ativo com suporte visual, leitura em voz alta e sincronização com o painel.</p>';
      return;
    }
    if (state.channel === "sms") {
      box.innerHTML = '<div class="sms-thread" id="jogo-sms-thread"></div><form class="sms-compose" id="jogo-sms-form"><input id="jogo-sms-input" maxlength="20" placeholder="1, 2, 3, DICA ou AJUDA"><button class="btn btn-primary btn-sm" type="submit">Enviar</button></form>';
      var fio = $("#jogo-sms-thread");
      var addMsg = function (q, t) {
        var d = document.createElement("div");
        d.className = "sms-bubble " + q;
        d.textContent = t;
        fio.appendChild(d);
      };
      addMsg("them", "TrilhaCerta: Qual fração é maior: 3/4 ou 2/3? Responda 1, 2 ou 3.");
      $("#jogo-sms-form").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var v = ($("#jogo-sms-input").value || "").trim().toUpperCase();
        if (!v) return;
        addMsg("me", v);
        var resp = v === "1" ? "Correto! Próxima enviada." : v === "DICA" ? "Dica: 3/4 = 9/12 e 2/3 = 8/12." : v === "PAUSA" ? "Pausa registrada." : "Envie 1, 2, 3, DICA ou PAUSA.";
        addMsg("them", "TrilhaCerta: " + resp);
        $("#jogo-sms-input").value = "";
      });
      return;
    }
    box.innerHTML = '<p class="muted small">Modo offline ativo via Service Worker. Progresso local salvo em ' + state.game.respondidas + ' respostas.</p>';
  }

  function renderTudo() {
    renderTopoEstado();
    var nome = state.game.screen;
    $$(".game-tab").forEach(function (b) {
      var ativo = b.getAttribute("data-game-screen") === nome;
      b.classList.toggle("active", ativo);
      b.setAttribute("aria-selected", String(ativo));
    });
    ["mapa", "desafio", "recompensas", "config"].forEach(function (n) {
      var tela = $("#game-" + n);
      if (tela) tela.hidden = n !== nome;
    });
    renderMapa();
    renderDesafio();
    renderRecompensas();
    renderConfig();
  }

  function initEventos() {
    var menuBtn = $("#menu-btn"), navMobile = $("#nav-mobile");
    if (menuBtn && navMobile) {
      menuBtn.addEventListener("click", function () {
        var aberto = menuBtn.getAttribute("aria-expanded") === "true";
        menuBtn.setAttribute("aria-expanded", String(!aberto));
        navMobile.hidden = aberto;
      });
    }

    $$(".game-tab, [data-game-screen]").forEach(function (b) {
      b.addEventListener("click", function () { irParaTela(b.getAttribute("data-game-screen")); });
    });

    $("#game-check").addEventListener("click", responder);
    $("#game-hint").addEventListener("click", pedirDica);
    $("#game-pause").addEventListener("click", pausaGuiada);
    $("#game-next").addEventListener("click", function () { irParaTela("recompensas"); });
    $("#game-speak").addEventListener("click", function () {
      var q = questoesDisponiveis().filter(function (x) { return x.id === state.session.qid; })[0];
      if (q) Core.falarTexto(Core.textoAdaptado(q, prefsAtuais()), true);
    });

    $("#jogo-student-select").addEventListener("change", function () {
      state.student = Number(this.value);
      novaSessao();
      renderTudo();
      aviso("Perfil trocado para " + alunoAtual().nome + ".");
    });

    $("#jogo-reset-btn").addEventListener("click", function () {
      novaSessao();
      renderTudo();
      aviso("Jornada reiniciada.");
    });

    $$("#jogo-channel-group .seg").forEach(function (b) {
      b.addEventListener("click", function () {
        state.channel = b.getAttribute("data-channel");
        renderCanal();
      });
    });

    Core.onSync(function (origem) {
      if (origem === "controle" || origem === Core.STORAGE_CONTROLE || origem === "auth" || origem === Core.STORAGE_AUTH) {
        controle = Core.lerControle();
        auth = Core.getSessaoAuth();
        renderTudo();
      }
    });
  }

  carregarLocal();
  if (auth && auth.role === "aluno") state.student = auth.studentIdx || 0;
  initEventos();
  renderTudo();
}());
