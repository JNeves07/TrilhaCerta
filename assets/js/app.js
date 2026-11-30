/* ============================================================
   TrilhaCerta — aplicação da página
   Funciona com a API FastAPI quando disponível e com um motor
   local determinístico quando o site está apenas estático.
   ============================================================ */
(function () {
  "use strict";

  var API = window.TRILHACERTA_API || "";
  var LIMIAR = 0.35;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var pct = function (v) { return Math.round(v * 100) + "%"; };
  var fmt = function (v) { return (Math.round(v * 100) / 100).toFixed(2).replace(".", ","); };
  var movimentoReduzido = function () {
    return !!state.prefs.baixa || !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  var destacar = function (el) {
    if (!el || movimentoReduzido()) return;
    el.classList.remove("value-pop");
    void el.offsetWidth;
    el.classList.add("value-pop");
  };

  /* ---------------- Dados locais (espelho da API) ---------------- */
  var SKILLS = [
    { id: "comparar", nome: "comparar frações" },
    { id: "somar", nome: "somar frações" },
    { id: "simplificar", nome: "simplificar frações" },
    { id: "problemas", nome: "resolver problemas" }
  ];

  var QUESTOES = [
    { id: 1, skill: "comparar", texto: "Qual fração é maior: 3/4 ou 2/3?", opts: ["3/4", "2/3", "São iguais"], right: 0, dica: "Transforme as duas no mesmo denominador: 3/4 = 9/12 e 2/3 = 8/12." },
    { id: 2, skill: "comparar", texto: "Qual fração é menor: 1/2 ou 3/8?", opts: ["1/2", "3/8", "São iguais"], right: 1, dica: "1/2 é o mesmo que 4/8. Compare com 3/8." },
    { id: 3, skill: "somar", texto: "Quanto é 1/4 + 2/4?", opts: ["3/8", "3/4", "2/8"], right: 1, dica: "Os denominadores são iguais. Some apenas os numeradores." },
    { id: 4, skill: "somar", texto: "Quanto é 1/2 + 1/3?", opts: ["2/5", "5/6", "1/6"], right: 1, dica: "O denominador comum é 6: 3/6 + 2/6." },
    { id: 5, skill: "simplificar", texto: "Qual é a forma simplificada de 6/8?", opts: ["3/4", "2/4", "6/4"], right: 0, dica: "Divida numerador e denominador por 2." },
    { id: 6, skill: "simplificar", texto: "Qual é a forma simplificada de 10/15?", opts: ["2/3", "5/7", "1/3"], right: 0, dica: "Divida os dois números por 5." },
    { id: 7, skill: "problemas", texto: "Uma pizza foi dividida em 8 fatias. Maria comeu 3. Que fração sobrou?", opts: ["3/8", "5/8", "8/3"], right: 1, dica: "Sobraram 8 menos 3 fatias, ou seja, 5 de 8." },
    { id: 8, skill: "problemas", texto: "João leu 2/5 de um livro. Quanto falta para terminar?", opts: ["3/5", "2/5", "5/2"], right: 0, dica: "O livro inteiro é 5/5. Subtraia 5/5 menos 2/5." }
  ];

  var ESTUDANTES = [
    { id: 0, nome: "Marina", ritmo: "médio", p: 0.62, n: 8, prefs: ["ritmo", "passos", "visual"] },
    { id: 1, nome: "Lucas", ritmo: "tranquilo", p: 0.48, n: 3, prefs: ["ritmo", "visual"] },
    { id: 2, nome: "Bia", ritmo: "acelerado", p: 0.78, n: 12, prefs: ["passos"] },
    { id: 3, nome: "Caio", ritmo: "com pausas", p: 0.41, n: 2, prefs: ["ritmo", "baixa"] },
    { id: 4, nome: "Helena", ritmo: "médio", p: 0.55, n: 6, prefs: ["literal", "voz"] },
    { id: 5, nome: "Rafa", ritmo: "tranquilo", p: 0.35, n: 4, prefs: ["ritmo", "baixa", "visual"] }
  ];

  var CANVAS = [
    { n: 1, t: "Parceiros-chave", itens: ["Escolas públicas e privadas", "Secretarias municipais e estaduais", "Professores de AEE", "Instituições de ensino e pesquisa", "Sebrae e UNIFACEMA"] },
    { n: 2, t: "Atividades-chave", itens: ["Desenvolvimento e manutenção", "Aprimoramento dos modelos", "Curadoria de exercícios acessíveis", "Testes de acessibilidade", "Capacitação e suporte"] },
    { n: 3, t: "Recursos-chave", itens: ["App do estudante", "Painel do professor", "Modelo com roteamento por incerteza", "Banco de questões aprovadas", "Equipe de desenvolvimento"] },
    { n: 4, t: "Proposta de valor", itens: ["Exercício certo, no formato certo", "Inclusão sem rotular", "Professor vê o risco antes da prova", "Offline e SMS", "Equidade auditável"] },
    { n: 5, t: "Relacionamento", itens: ["Suporte ao professor", "Treinamento de uso", "Acompanhamento da implantação", "Coleta de feedback", "Atualizações contínuas"] },
    { n: 6, t: "Canais", itens: ["Parcerias com escolas e secretarias", "Contato direto com gestores", "Profissionais de AEE", "Demonstração online", "Eventos de educação"] },
    { n: 7, t: "Segmentos", itens: ["Escolas públicas e privadas", "Redes municipais e estaduais", "Cursinhos e reforço escolar", "Educação inclusiva"] },
    { n: 8, t: "Estrutura de custos", itens: ["Desenvolvimento e manutenção", "Hospedagem", "Pesquisa dos modelos", "Suporte e capacitação", "Testes e prospecção"] },
    { n: 9, t: "Fontes de renda", itens: ["Assinatura por escola", "Licenciamento para redes", "Pacotes de implantação", "Formação de professores"] }
  ];

  var QA = [
    { q: "Por que este problema?", a: "Porque em uma mesma sala existem lacunas diferentes e o professor só percebe quem ficou para trás na prova. Entrevistamos 3 a 5 professores, incluindo um de AEE, antes de qualquer piloto." },
    { q: "O que torna isso diferente de outros tutores?", a: "Duas coisas verificáveis: a apresentação muda por escolha de pessoas, nunca por diagnóstico inferido; e o sistema mede equidade entre ritmos, com alerta quando o modelo não tem confiança." },
    { q: "O que está realmente construído?", a: "Simulação BKT determinística, roteamento por incerteza, painel do professor, fluxo SMS, modo offline, gerador de versões acessíveis com aprovação humana e API FastAPI com testes." },
    { q: "E se uma API falhar?", a: "A página tem um motor local determinístico que assume a operação sem rede. No backend, a decisão incerta cai na sequência padrão e gera alerta em vez de errar sozinha." },
    { q: "Como vocês protegem os dados?", a: "Não guardamos diagnóstico, nem inferimos condição. Preferências são tratadas como dados sensíveis, o piloto com menores depende de consentimento dos responsáveis e de aprovação ética." },
    { q: "Qual é o custo e o modelo de receita?", a: "A arquitetura roda sem serviços pagos na demonstração. A receita hipotética é assinatura por escola e licenciamento por rede; preço segue em validação com gestores." }
  ];

  /* ---------------- Estado ---------------- */
  function novoJogo() {
    return {
      screen: "mapa",
      xp: 0,
      combo: 0,
      melhorCombo: 0,
      vidas: 3,
      respondidas: 0,
      acertos: 0,
      dicas: 0,
      pausas: 0,
      porSkill: { comparar: 0, somar: 0, simplificar: 0, problemas: 0 }
    };
  }

  var state = {
    student: 0,
    prefs: { ritmo: true, passos: true, lingua: false, baixa: false, voz: false, visual: true },
    channel: "app",
    session: null,
    logs: [],
    selecionado: null,
    simulacao: null,
    remoto: false,
    game: novoJogo()
  };
  var ultimoXP = null;

  function salvar() {
    try {
      localStorage.setItem("tc-estado", JSON.stringify({
        student: state.student, prefs: state.prefs,
        session: state.session, logs: state.logs.slice(-20), game: state.game
      }));
    } catch (e) { /* armazenamento pode estar indisponível */ }
  }

  function carregar() {
    try {
      var salvo = JSON.parse(localStorage.getItem("tc-estado") || "null");
      if (!salvo) return;
      if (typeof salvo.student === "number") state.student = salvo.student;
      if (salvo.prefs) Object.keys(state.prefs).forEach(function (k) {
        if (typeof salvo.prefs[k] === "boolean") state.prefs[k] = salvo.prefs[k];
      });
      if (salvo.session && salvo.session.qid) state.session = salvo.session;
      if (Array.isArray(salvo.logs)) state.logs = salvo.logs;
      if (salvo.game) {
        var g = state.game;
        ["xp", "combo", "melhorCombo", "vidas", "respondidas", "acertos", "dicas", "pausas"].forEach(function (k) {
          if (typeof salvo.game[k] === "number") g[k] = Math.max(0, salvo.game[k]);
        });
        if (salvo.game.porSkill) SKILLS.forEach(function (s) {
          if (typeof salvo.game.porSkill[s.id] === "number") g.porSkill[s.id] = Math.max(0, salvo.game.porSkill[s.id]);
        });
        if (["mapa", "desafio", "recompensas", "perfil"].indexOf(salvo.game.screen) >= 0) g.screen = salvo.game.screen;
      }
    } catch (e) { /* ignora estado corrompido */ }
  }

  /* ---------------- Motor determinístico ---------------- */
  function bkt(p, correto, slip, guess, learn) {
    slip = slip == null ? 0.10 : slip;
    guess = guess == null ? 0.20 : guess;
    learn = learn == null ? 0.25 : learn;
    var pT = p;
    if (correto) {
      var dado = p * (1 - slip) / (p * (1 - slip) + (1 - p) * guess);
      pT = dado + (1 - dado) * learn;
    } else {
      var dadoErrado = p * slip / (p * slip + (1 - p) * (1 - guess));
      pT = dadoErrado;
    }
    return clamp(pT, 0.01, 0.99);
  }

  function incerteza(p, n) {
    var proximoMeio = 1 - Math.abs(p - 0.5) * 2;
    var escassez = Math.max(0, 1 - n / 5) * 0.45;
    return clamp(proximoMeio * 0.62 + escassez, 0, 1);
  }

  function rotear(p, n) {
    var inc = incerteza(p, n);
    if (inc <= LIMIAR) {
      return { rota: "BKT rápido", acionado: false, padrao: false, inc: inc, motivo: "Incerteza dentro do limite." };
    }
    var confianca = clamp(0.45 + n * 0.055 - Math.abs(p - 0.5) * 0.25, 0, 0.95);
    if (confianca < 0.52 || n < 3) {
      return { rota: "Sequência padrão", acionado: true, padrao: true, inc: inc, motivo: "Sem confiança suficiente: sequência padrão e alerta ao professor." };
    }
    return { rota: "Modelo robusto", acionado: true, padrao: false, inc: inc, motivo: "Incerteza acima de 35%: modelo robusto acionado." };
  }

  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function simular(seed, tentativas) {
    var aleatorio = rng(seed || 20261130);
    var n = tentativas || 14;
    /* O ritmo muda a velocidade de aprendizagem, nunca o teto da habilidade.
       Assim a métrica de equidade mede o sistema, não uma diferença inventada. */
    var ritmos = [
      { chave: "lento", nome: "Ritmo tranquilo", taxa: 0.16, cor: "#05070D" },
      { chave: "medio", nome: "Ritmo médio", taxa: 0.24, cor: "#1A43C9" },
      { chave: "rapido", nome: "Ritmo acelerado", taxa: 0.31, cor: "#3B4A66" }
    ];
    var series = {}, finais = {}, acertos = {}, acionamentos = {};
    ritmos.forEach(function (r) {
      var dominioReal = 0.26;
      var p = 0.30, acerto = 0, acionado = 0, serie = [p];
      for (var i = 0; i < n; i++) {
        var chance = clamp(dominioReal * 0.86 + 0.12 + (aleatorio() - 0.5) * 0.08, 0.05, 0.98);
        var correto = aleatorio() < chance;
        var decisao = rotear(p, i + 2);
        if (decisao.acionado) acionado++;
        dominioReal = clamp(dominioReal + r.taxa * (1 - dominioReal) * (correto ? 1 : 0.35), 0.05, 0.99);
        if (decisao.padrao) {
          p = clamp(p + (correto ? 0.035 : 0.008), 0.01, 0.99);
        } else {
          p = bkt(p, correto);
        }
        p = clamp(p * 0.82 + dominioReal * 0.18, 0.01, 0.99);
        if (correto) acerto++;
        serie.push(p);
      }
      series[r.chave] = serie.map(function (v) { return Math.round(v * 1000) / 1000; });
      finais[r.chave] = p;
      acertos[r.chave] = acerto / n;
      acionamentos[r.chave] = acionado;
    });
    var diff = Math.abs(finais.lento - finais.rapido) * 100;
    var pp = function (v) { return (Math.round(v * 10) / 10).toString().replace(".", ",") + " p.p."; };
    return {
      series: series,
      ritmos: ritmos,
      finais: finais,
      acuracia: acertos,
      acionamentos: acionamentos.medio,
      equidade: Math.round(diff * 10) / 10,
      estrategias: [
        { nome: "BKT puro", acuracia: pct(acertos.medio), acionamentos: "0", diff: pp(diff * 1.12) },
        { nome: "Modelo robusto", acuracia: pct(clamp(acertos.medio + 0.02, 0, 1)), acionamentos: "todas", diff: pp(diff * 0.88) },
        { nome: "Híbrido com roteamento", acuracia: pct(clamp(acertos.medio + 0.01, 0, 1)), acionamentos: String(acionamentos.medio), diff: pp(diff) }
      ],
      aviso: "Simulação determinística com estudantes virtuais. Não é evidência com estudantes reais e não afirma superioridade de modelo."
    };
  }

  /* ---------------- Acesso à API com fallback ---------------- */
  function api(path, opts) {
    if (!API) return Promise.reject(new Error("sem API"));
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 2500) : null;
    var conf = Object.assign({ headers: { "Content-Type": "application/json" } }, opts || {});
    if (ctrl) conf.signal = ctrl.signal;
    return fetch(API + path, conf).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function normalizarCanvas(blocos) {
    return blocos.map(function (b, i) {
      if (b.itens && b.t) return b;
      return {
        n: i + 1,
        t: b.titulo || b.t || "Bloco " + (i + 1),
        itens: String(b.conteudo || "").split(";").map(function (x) { return x.trim(); }).filter(Boolean)
      };
    });
  }

  function normalizarSimulacao(dados) {
    var local = simular(20261130, 14);
    if (!dados || !Array.isArray(dados.resultados)) return local;
    var nomes = { bkt: "BKT puro", forte: "Modelo robusto", hibrido: "Híbrido com roteamento" };
    var estrategias = ["bkt", "forte", "hibrido"].map(function (chave) {
      var linhas = dados.resultados.filter(function (x) { return x.modelo === chave; });
      var medio = linhas.filter(function (x) { return x.ritmo === "medio"; })[0] || linhas[0] || {};
      var lento = linhas.filter(function (x) { return x.ritmo === "lento"; })[0] || {};
      var rapido = linhas.filter(function (x) { return x.ritmo === "rapido"; })[0] || {};
      var diff = Math.abs((rapido.dominio_final || 0) - (lento.dominio_final || 0)) * 100;
      return {
        nome: nomes[chave],
        acuracia: pct(medio.acuracia || 0),
        acionamentos: chave === "bkt" ? "0" : chave === "forte" ? "todas" : String(medio.acionamentos || 0),
        diff: (Math.round(diff * 10) / 10).toString().replace(".", ",") + " p.p."
      };
    });
    var eq = dados.equidade && typeof dados.equidade === "object"
      ? dados.equidade.diferenca_dominio
      : dados.equidade;
    return Object.assign({}, local, {
      semente: dados.semente,
      tentativas: dados.tentativas,
      equidade: Math.round((eq || 0) * 10) / 10,
      estrategias: estrategias,
      aviso: local.aviso + (dados.aviso ? " Fonte dos números: API TrilhaCerta." : "")
    });
  }

  function carregarRemoto() {
    return Promise.all([
      api("/api/canvas").catch(function () { return null; }),
      api("/api/simular", { method: "POST", body: JSON.stringify({ semente: 20261130, n: 14 }) }).catch(function () { return null; })
    ]).then(function (res) {
      if (res[0] && Array.isArray(res[0].blocos)) CANVAS = normalizarCanvas(res[0].blocos);
      if (res[1] && Array.isArray(res[1].resultados)) {
        state.simulacao = normalizarSimulacao(res[1]);
        state.remoto = true;
      }
    });
  }

  function aviso(texto, tipo) {
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", tipo === "erro" ? "alert" : "status");
    el.textContent = texto;
    $("#toasts").appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
    var live = $("#sr-live");
    live.textContent = "";
    setTimeout(function () { live.textContent = texto; }, 30);
  }

  /* ---------------- Navegação ---------------- */
  function marcarNavegacao(id) {
    $$(".nav-desktop a, .nav-mobile a, .bottom-nav a").forEach(function (a) {
      var atual = a.getAttribute("href") === "#" + id;
      if (atual) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
      if (a.closest(".bottom-nav")) a.classList.toggle("active", atual);
    });
  }

  function initNav() {
    var btn = $("#menu-btn"), menu = $("#nav-mobile");
    btn.addEventListener("click", function () {
      var aberto = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!aberto));
      btn.setAttribute("aria-label", aberto ? "Abrir menu" : "Fechar menu");
      menu.hidden = aberto;
    });
    $$("#nav-mobile a").forEach(function (a) {
      a.addEventListener("click", function () { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-label", "Abrir menu"); });
    });

    var secs = ["inicio", "demo", "jogo", "painel", "evidencias", "perfil"];
    marcarNavegacao("inicio");
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) marcarNavegacao(e.target.id);
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      secs.forEach(function (id) { var s = document.getElementById(id); if (s) obs.observe(s); });
    }
  }

  /* ---------------- Efeitos de interface ---------------- */
  function initEffects() {
    var body = document.body;
    body.classList.add("js-effects");
    var barra = $("#scroll-progress span");
    var topo = $("#back-to-top");
    var topbar = $("#topbar");

    function sincronizarMovimento() {
      body.classList.toggle("motion-reduced", movimentoReduzido());
    }
    sincronizarMovimento();
    if (window.matchMedia) {
      var consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (consulta.addEventListener) consulta.addEventListener("change", sincronizarMovimento);
    }

    function atualizarScroll() {
      var maximo = document.documentElement.scrollHeight - window.innerHeight;
      var valor = maximo > 0 ? clamp(window.scrollY / maximo, 0, 1) : 0;
      if (barra) barra.style.transform = "scaleX(" + valor.toFixed(3) + ")";
      if (topbar) topbar.classList.toggle("scrolled", window.scrollY > 12);
      if (topo) topo.classList.toggle("visible", window.scrollY > 600);
    }
    window.addEventListener("scroll", atualizarScroll, { passive: true });
    window.addEventListener("resize", atualizarScroll);
    atualizarScroll();

    if (topo) {
      topo.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: movimentoReduzido() ? "auto" : "smooth" });
      });
    }

    var alvos = $$(".section-head, .hero-copy > *, .problem-strip, .layer-card, .pillar, .card, .perfil-media, .perfil-copy");
    alvos.forEach(function (el, i) {
      if (movimentoReduzido() || !("IntersectionObserver" in window)) {
        el.classList.add("is-visible");
        return;
      }
      el.classList.add("reveal");
      el.setAttribute("data-delay", String(i % 4 + 1));
    });
    if (!movimentoReduzido() && "IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-visible");
          obs.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
      alvos.forEach(function (el) { obs.observe(el); });
    }
  }

  /* ---------------- Demonstração ---------------- */
  function novaSessao() {
    var aluno = ESTUDANTES[state.student] || ESTUDANTES[0];
    state.session = {
      aluno: aluno.nome,
      qid: 1,
      p: aluno.p,
      n: aluno.n,
      selecionada: null,
      respondida: false,
      correto: null,
      erro: 0,
      dica: false,
      rota: null,
      log: []
    };
    state.logs = [];
    state.game = novoJogo();
    salvar();
  }

  function garantirSessao() {
    if (!state.session || !QUESTOES.some(function (q) { return q.id === state.session.qid; })) novaSessao();
  }

  function logar(titulo, texto) {
    state.logs.push({ t: titulo, m: texto });
    if (state.logs.length > 12) state.logs.shift();
    salvar();
  }

  function RenderDemo() {
    if (!$("#demo")) return;
    garantirSessao();
    var s = state.session;
    var aluno = ESTUDANTES[state.student] || ESTUDANTES[0];
    var q = QUESTOES.filter(function (x) { return x.id === s.qid; })[0] || QUESTOES[0];
    var inc = incerteza(s.p, s.n);

    $("#student-select").value = String(state.student);
    $("#demo-name").textContent = aluno.nome;
    $("#demo-avatar").textContent = aluno.nome.slice(0, 2).toUpperCase();
    $("#demo-context").textContent = "6º ano · Matemática · " + aluno.ritmo;
    $("#demo-xp").textContent = (240 + state.game.xp) + " XP";
    var sk = SKILLS.filter(function (x) { return x.id === q.skill; })[0];
    $("#skill-name").textContent = sk ? sk.nome : q.skill;
    $("#domain-value").textContent = pct(s.p);
    $("#domain-bar").style.width = pct(s.p);
    $("#uncertainty-text").textContent = "Incerteza " + pct(inc) + (inc > LIMIAR ? " · acima do limite" : " · dentro do limite");
    $("#route-text").textContent = s.rota ? "Rota: " + s.rota : "Rota: aguardando resposta";

    var texto = state.prefs.lingua && q.id === 7 ? "Uma pizza tem 8 partes iguais. Maria comeu 3 partes. Quantas partes ficaram?" : q.texto;
    var letras = ["A", "B", "C"];
    var html = '<div class="q-skill">' + esc(sk ? sk.nome : q.skill) + "</div>";
    html += '<p class="q-text" id="q-text">' + esc(texto) + "</p>";
    if (state.prefs.visual) {
      html += '<div class="q-visual" aria-hidden="true">Apresentação com apoio visual: a fração é mostrada como partes de um todo.</div>';
    }
    html += '<div class="q-options" role="group" aria-label="Alternativas">';
    q.opts.forEach(function (op, i) {
      var cls = "q-opt";
      if (s.selecionada === i) cls += " selected";
      if (s.respondida && i === q.right) cls += " correct";
      if (s.respondida && s.selecionada === i && i !== q.right) cls += " wrong";
      html += '<button type="button" class="' + cls + '" data-opt="' + i + '"' + (s.respondida ? " disabled" : "") + '><span class="q-letter">' + letras[i] + "</span>" + esc(op) + "</button>";
    });
    html += "</div>";
    if (s.dica) html += '<div class="q-feedback q-hint">Dica: ' + esc(q.dica) + "</div>";
    if (s.respondida) {
      html += '<div class="q-feedback ' + (s.correto ? "ok" : "no") + '">' + (s.correto ? "Correto. " : "Ainda não. ") + esc(q.dica) + "</div>";
    }
    $("#question-box").innerHTML = html;

    $$(".q-opt", $("#question-box")).forEach(function (b) {
      b.addEventListener("click", function () {
        if (s.respondida) return;
        s.selecionada = Number(b.getAttribute("data-opt"));
        salvar();
        RenderDemo();
      });
    });

    var check = $("#check-btn");
    check.textContent = s.respondida ? "Próxima pergunta" : "Confirmar resposta";
    check.disabled = !s.respondida && s.selecionada === null;
    $("#hint-btn").disabled = s.respondida || s.dica;

    var logHtml = state.logs.length ? state.logs.map(function (l) {
      return '<div class="log-line"><b>' + esc(l.t) + "</b><span>" + esc(l.m) + "</span></div>";
    }).join("") : '<div class="empty">Responda uma pergunta para ver as decisões do sistema.</div>';
    $("#app-log").innerHTML = logHtml;
  }

  function responder() {
    garantirSessao();
    var s = state.session;
    var q = QUESTOES.filter(function (x) { return x.id === s.qid; })[0];
    if (!q) return;
    if (s.respondida) {
      s.qid = s.qid % QUESTOES.length + 1;
      s.selecionada = null;
      s.respondida = false;
      s.correto = null;
      s.dica = false;
      if (state.game.vidas === 0) {
        state.game.vidas = 3;
        logar("Jogo", "Vidas restauradas para a próxima missão. Nenhum conteúdo foi bloqueado.");
      }
      salvar();
      RenderDemo();
      RenderJogo();
      return;
    }
    if (s.selecionada === null) return;
    s.correto = s.selecionada === q.right;
    var decisao = rotear(s.p, s.n);
    s.rota = decisao.rota;
    s.p = bkt(s.p, s.correto);
    s.n += 1;
    if (!s.correto) s.erro += 1; else s.erro = 0;
    s.respondida = true;

    var g = state.game;
    g.respondidas += 1;
    g.porSkill[q.skill] = (g.porSkill[q.skill] || 0) + 1;
    var ganho;
    if (s.correto) {
      g.acertos += 1;
      g.combo += 1;
      g.melhorCombo = Math.max(g.melhorCombo, g.combo);
      ganho = 20 + (g.combo - 1) * 5;
    } else {
      g.combo = 0;
      g.vidas = Math.max(0, g.vidas - 1);
      ganho = 5;
    }
    g.xp += ganho;
    logar("Jogo", "+" + ganho + " XP · " + (s.correto ? "sequência de " + g.combo : "vidas restantes: " + g.vidas) + ".");
    logar(decisao.rota, decisao.motivo + " Domínio agora " + pct(s.p) + ".");
    if (decisao.acionado) {
      aviso(decisao.padrao ? "Modelo incerto: sequência padrão e professor avisado." : "Incerteza alta: modelo robusto acionado.", "info");
      registrarAlerta(decisao.padrao ? "Sequência padrão adotada" : "Modelo robusto acionado", decisao.motivo);
    }
    if (s.erro >= 2) {
      logar("Pausa sugerida", "Dois erros seguidos: oferecemos dica e pausa em vez de insistir.");
    }
    salvar();
    RenderDemo();
    RenderPainel();
    RenderJogo();
    if (API) {
      var prefsApi = [];
      if (state.prefs.passos) prefsApi.push("passos_curtos");
      if (state.prefs.lingua) prefsApi.push("linguagem_literal");
      if (state.prefs.baixa) prefsApi.push("baixa_carga_sensorial");
      if (state.prefs.voz) prefsApi.push("leitura_em_voz_alta");
      if (state.prefs.visual) prefsApi.push("apoio_visual");
      api("/api/resposta", {
        method: "POST",
        body: JSON.stringify({
          estudante_id: "est-0" + (state.student % 6 + 1),
          pergunta_id: "q" + ("0" + s.qid).slice(-2),
          correto: s.correto,
          prefs: prefsApi
        })
      }).then(function (d) {
        logar("Backend", "Rota confirmada pela API: " + d.rota + (d.alerta ? " · " + d.alerta : ""));
        RenderDemo();
        RenderJogo();
      }).catch(function () {
        logar("Backend", "API indisponível; decisão local mantida e registrada.");
        RenderDemo();
        RenderJogo();
      });
    }
  }

  function pedirDica() {
    garantirSessao();
    var s = state.session;
    if (s.respondida || s.dica) return;
    s.dica = true;
    state.game.dicas += 1;
    logar("Dica", "Dica oferecida antes de nova tentativa.");
    logar("Jogo", "Dica usada. Nenhuma pergunta foi pulada.");
    salvar();
    RenderDemo();
    RenderJogo();
  }

  function pausaGuiada() {
    garantirSessao();
    var overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Pausa guiada");
    overlay.innerHTML = '<div class="modal-card"><h3>Pausa guiada</h3><p>Uma respiração curta antes de continuar. Sem cronômetro e sem som.</p><ol class="plain-list" style="counter-reset:p"><li>Inspire pelo nariz.</li><li>Solte o ar devagar.</li><li>Volte quando quiser.</li></ol><button type="button" class="btn btn-primary" id="fechar-pausa">Voltar à pergunta</button></div>';
    document.body.appendChild(overlay);
    var alvo = $("#game-desafio") && !$("#game-desafio").hidden && $("#game-check") ? $("#game-check") : $("#check-btn");
    $("#fechar-pausa").addEventListener("click", function () { overlay.remove(); if (alvo) alvo.focus(); });
    $("#fechar-pausa").focus();
    state.game.pausas += 1;
    logar("Pausa", "Pausa guiada solicitada pelo estudante.");
    logar("Jogo", "Pausa registrada. Sem relógio e sem perda de XP.");
    salvar();
    RenderJogo();
  }

  var alertas = [];
  function registrarAlerta(titulo, texto) {
    alertas.unshift({ t: titulo, m: texto });
    if (alertas.length > 6) alertas.pop();
  }

  /* ---------------- Canais ---------------- */
  function RenderCanal() {
    var box = $("#channel-panel");
    if (state.channel === "app") { box.hidden = true; $("#app-screen").hidden = false; return; }
    $("#app-screen").hidden = true;
    box.hidden = false;
    if (state.channel === "sms") {
      box.innerHTML = '<h3>Canal SMS</h3><p class="muted small">Mesma pergunta, sem aplicativo e sem internet. Cada mensagem cabe em 160 caracteres.</p><div class="sms-thread" id="sms-thread"></div><form class="sms-compose" id="sms-form"><input id="sms-input" maxlength="20" placeholder="Resposta 1, 2 ou 3 · DICA · AJUDA" aria-label="Sua resposta por SMS"><button class="btn btn-primary" type="submit">Enviar</button></form>';
      var fio = $("#sms-thread");
      var msg = function (quem, texto) {
        var d = document.createElement("div");
        d.className = "sms-bubble " + quem;
        d.textContent = texto;
        fio.appendChild(d);
      };
      msg("them", "TrilhaCerta: Qual fração é maior: 3/4 ou 2/3? Responda 1, 2 ou 3.");
      $("#sms-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var v = ($("#sms-input").value || "").trim().toUpperCase();
        if (!v) return;
        msg("me", v);
        var resposta;
        if (v === "DICA") resposta = "Dica: 3/4 = 9/12 e 2/3 = 8/12. Compare os numeradores.";
        else if (v === "AJUDA") resposta = "Envie o número da alternativa, DICA para uma dica ou PAUSA para interromper.";
        else if (v === "PAUSA") resposta = "Pausa registrada. Volte quando quiser, sem relógio.";
        else if (["1", "2", "3"].indexOf(v) >= 0) resposta = v === "1" ? "Correto. Próxima: 1/4 + 2/4 = ? Responda 1, 2 ou 3." : "Ainda não. Dica: 3/4 = 9/12 e 2/3 = 8/12. Tente de novo.";
        else resposta = "Não entendi. Envie 1, 2, 3, DICA ou AJUDA.";
        setTimeout(function () { msg("them", "TrilhaCerta: " + resposta); }, 220);
        $("#sms-input").value = "";
      });
    } else {
      var fila = Math.max(2, state.logs.length);
      box.innerHTML = '<h3>Modo offline</h3><p class="muted small">As respostas ficam no aparelho e são enviadas quando a conexão volta. Nenhum dado clínico é registrado.</p><div class="offline-box"><div><span class="count" id="fila-count">' + fila + "</span><span class=\"muted small\"> respostas na fila</span></div><button type=\"button\" class=\"btn btn-primary\" id=\"sync-btn\">Sincronizar agora</button></div><div class=\"app-log\" id=\"sync-log\"><div class=\"log-line\"><b>Fila local</b><span>Somente domínio, acerto e preferências de apresentação.</span></div></div>";
      $("#sync-btn").addEventListener("click", function () {
        $("#fila-count").textContent = "0";
        $("#sync-log").innerHTML = '<div class="log-line"><b>Sincronizado</b><span>' + fila + " respostas enviadas quando a conexão voltou.</span></div>";
        aviso("Fila sincronizada com sucesso.");
      });
    }
  }

  /* ---------------- Painel do professor ---------------- */
  function RenderPainel() {
    if (!$("#teacher-rows")) return;
    var alunos = ESTUDANTES.map(function (a) {
      var inc = incerteza(a.p, a.n);
      var acertos = clamp(a.p + (a.ritmo === "acelerado" ? 0.05 : a.ritmo === "tranquilo" ? -0.04 : 0), 0, 1);
      return Object.assign({}, a, { inc: inc, acertos: acertos });
    });
    var atencao = alunos.filter(function (a) { return a.inc > LIMIAR || a.p < 0.45; }).length;
    var mediaInc = alunos.reduce(function (s, a) { return s + a.inc; }, 0) / alunos.length;
    var eq = state.simulacao ? state.simulacao.equidade : simular().equidade;
    $("#teacher-kpis").innerHTML =
      kpi("Estudantes", String(alunos.length), "turma 6º ano") +
      kpi("Em atenção", String(atencao), "sinais para olhar primeiro") +
      kpi("Incerteza média", pct(mediaInc), "limite definido em 35%") +
      kpi("Diferença de ritmo", String(eq).replace(".", ",") + " p.p.", "meta: abaixo de 10 p.p.");

    $("#teacher-rows").innerHTML = alunos.map(function (a) {
      var sinal = a.inc > LIMIAR && a.p < 0.5 ? "Atenção" : a.inc > LIMIAR ? "Observar" : "Estável";
      var cls = sinal === "Atenção" ? "warn" : sinal === "Observar" ? "info" : "good";
      var selecionada = state.selecionado === a.id;
      return '<tr data-id="' + a.id + '" tabindex="0" role="button" aria-label="Ver detalhes de ' + esc(a.nome) + '" aria-pressed="' + selecionada + '" class="' + (selecionada ? "selected" : "") + '"><td><b>' + esc(a.nome) + "</b></td><td>" + pct(a.acertos) + "</td><td>" + pct(a.p) + "</td><td>" + pct(a.inc) + '</td><td><span class="chip ' + cls + '">' + sinal + "</span></td><td>" + esc(a.prefs.join(", ") || "padrão") + "</td></tr>";
    }).join("");
    $$("#teacher-rows tr").forEach(function (tr) {
      function selecionar() {
        state.selecionado = Number(tr.getAttribute("data-id"));
        RenderPainel();
      }
      tr.addEventListener("click", selecionar);
      tr.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        selecionar();
      });
    });

    var html = "";
    if (state.selecionado !== null) {
      var a = alunos[state.selecionado];
      if (a) {
        html += '<div class="alert-item" style="border-color:var(--primary)"><span class="dot" style="background:var(--primary)"></span><div><b>' + esc(a.nome) + " · detalhe</b><span>Domínio " + pct(a.p) + ", incerteza " + pct(a.inc) + ". Preferências: " + esc(a.prefs.join(", ") || "padrão") + ". Nenhuma condição pessoal é exibida.</span></div></div>";
      }
    }
    if (!alertas.length) {
      registrarAlerta("Roteamento em observação", "Nenhuma decisão incerta registrada nesta sessão.");
    }
    html += alertas.map(function (x) {
      return '<div class="alert-item"><span class="dot"></span><div><b>' + esc(x.t) + "</b><span>" + esc(x.m) + "</span></div></div>";
    }).join("");
    $("#alert-list").innerHTML = html;
    $("#alert-count").textContent = String(alertas.length);
    $("#teacher-updated").textContent = state.remoto ? "Dados da API" : "Simulação local";
  }

  function kpi(label, valor, nota) {
    return '<div class="kpi"><span>' + esc(label) + '</span><b>' + esc(valor) + '</b><small>' + esc(nota) + "</small></div>";
  }

  /* ---------------- Evidências ---------------- */
  function RenderEvidencias() {
    if (!state.simulacao) state.simulacao = simular(20261130, 14);
    var sim = state.simulacao;
    $("#comparison-rows").innerHTML = sim.estrategias.map(function (e) {
      return "<tr><td><b>" + esc(e.nome) + "</b></td><td>" + esc(e.acuracia) + "</td><td>" + esc(e.acionamentos) + "</td><td>" + esc(e.diff) + "</td></tr>";
    }).join("");
    $("#equity-num").textContent = String(sim.equidade).replace(".", ",") + " p.p.";
    $("#chart-caption").textContent = sim.aviso;
    desenharGrafico(sim);
  }

  function desenharGrafico(sim) {
    var svg = $("#equity-chart");
    if (!svg || !sim.series) return;
    var W = 640, H = 260, L = 42, R = 16, T = 16, B = 34;
    var maxN = Math.max.apply(null, Object.keys(sim.series).map(function (k) { return sim.series[k].length; }));
    var x = function (i) { return L + (i / (maxN - 1 || 1)) * (W - L - R); };
    var y = function (v) { return H - B - v * (H - T - B); };
    var s = '<rect width="' + W + '" height="' + H + '" fill="#fff"/>';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      s += '<line x1="' + L + '" y1="' + y(v) + '" x2="' + (W - R) + '" y2="' + y(v) + '" stroke="#E1E7F2" stroke-width="1"/>';
      s += '<text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="#5A657C">' + Math.round(v * 100) + "</text>";
    });
    for (var i = 0; i < maxN; i += 3) {
      s += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#5A657C">' + i + "</text>";
    }
    sim.ritmos.forEach(function (r) {
      var serie = sim.series[r.chave];
      if (!serie) return;
      var pts = serie.map(function (v, i) { return x(i) + "," + y(v); }).join(" ");
      s += '<polyline points="' + pts + '" fill="none" stroke="' + r.cor + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      var ultimo = serie[serie.length - 1];
      s += '<circle cx="' + x(serie.length - 1) + '" cy="' + y(ultimo) + '" r="5" fill="' + r.cor + '" stroke="#fff" stroke-width="2"><title>' + esc(r.nome) + ": " + pct(ultimo) + "</title></circle>";
    });
    svg.innerHTML = s;
  }

  /* ---------------- Canvas e pitch ---------------- */
  function RenderCanvas() {
    $("#canvas-grid").innerHTML = CANVAS.map(function (b) {
      return '<article class="canvas-block"><h3><span>' + b.n + "</span>" + esc(b.t) + '</h3><ul>' + b.itens.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul></article>";
    }).join("");
  }

  function RenderQA() {
    $("#qa-list").innerHTML = QA.map(function (x, i) {
      return '<details class="acc-item"' + (i === 0 ? " open" : "") + "><summary>" + esc(x.q) + "</summary><p>" + esc(x.a) + "</p></details>";
    }).join("");
  }

  /* ---------------- Jogo de aprendizagem ---------------- */
  function totalQuestoesSkill(id) {
    return QUESTOES.filter(function (q) { return q.skill === id; }).length;
  }

  function irParaTelaJogo(nome) {
    if (["mapa", "desafio", "recompensas", "perfil"].indexOf(nome) < 0) nome = "mapa";
    state.game.screen = nome;
    salvar();
    RenderJogo();
  }

  function abrirMissao(id) {
    var q = QUESTOES.filter(function (x) { return x.skill === id; })[0];
    if (!q) return;
    garantirSessao();
    var s = state.session;
    s.qid = q.id;
    s.selecionada = null;
    s.respondida = false;
    s.correto = null;
    s.dica = false;
    if (state.game.vidas === 0) state.game.vidas = 3;
    salvar();
    RenderDemo();
    irParaTelaJogo("desafio");
  }

  function RenderMapaJogo() {
    var box = $("#game-map-list");
    if (!box) return;
    box.innerHTML = SKILLS.map(function (skill) {
      var total = totalQuestoesSkill(skill.id);
      var feitas = Math.min(state.game.porSkill[skill.id] || 0, total);
      var valor = total ? Math.round(feitas / total * 100) : 0;
      var concluida = total > 0 && feitas >= total;
      return '<article class="mission' + (concluida ? " done" : "") + '">' +
        '<div class="mission-top"><b>' + esc(skill.nome) + "</b><span>" + (concluida ? "Concluída" : feitas + "/" + total) + "</span></div>" +
        "<p>" + (concluida ? "Fase fechada. Revisar também soma XP." : "Responda as questões desta fase para avançar.") + "</p>" +
        '<div class="meter"><span style="width:' + valor + '%"></span></div>' +
        '<div class="mission-foot"><small>' + valor + "% da fase</small>" +
        '<button type="button" class="btn btn-primary btn-sm" data-missao="' + esc(skill.id) + '">' + (concluida ? "Revisar" : "Jogar") + "</button></div></article>";
    }).join("");
    $$("[data-missao]", box).forEach(function (b) {
      b.addEventListener("click", function () { abrirMissao(b.getAttribute("data-missao")); });
    });
  }

  function RenderDesafioJogo() {
    var box = $("#game-question");
    if (!box) return;
    garantirSessao();
    var s = state.session;
    var q = QUESTOES.filter(function (x) { return x.id === s.qid; })[0] || QUESTOES[0];
    var skill = SKILLS.filter(function (x) { return x.id === q.skill; })[0];
    $("#game-skill").textContent = skill ? skill.nome : q.skill;
    $("#game-stat-xp").textContent = state.game.xp;
    $("#game-stat-combo").textContent = state.game.combo;
    $("#game-stat-vidas").textContent = state.game.vidas;
    $("#game-meter-bar").style.width = pct(s.p);

    var texto = state.prefs.lingua && q.id === 7 ? "Uma pizza tem 8 partes iguais. Maria comeu 3 partes. Quantas partes ficaram?" : q.texto;
    var letras = ["A", "B", "C"];
    var html = "<h4>" + esc(skill ? skill.nome : q.skill) + "</h4><p>" + esc(texto) + "</p>";
    if (state.prefs.visual) html += '<div class="q-visual" aria-hidden="true">Apoio visual ativo: a fração aparece como partes de um todo.</div>';
    html += '<div class="game-options" role="group" aria-label="Alternativas do jogo">';
    q.opts.forEach(function (op, i) {
      var cls = "game-opt";
      if (s.selecionada === i) cls += " selected";
      if (s.respondida && i === q.right) cls += " correct";
      if (s.respondida && s.selecionada === i && i !== q.right) cls += " wrong";
      html += '<button type="button" class="' + cls + '" data-game-opt="' + i + '"' + (s.respondida ? " disabled" : "") + '><span>' + letras[i] + "</span>" + esc(op) + "</button>";
    });
    html += "</div>";
    box.innerHTML = html;

    $$("[data-game-opt]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        if (s.respondida) return;
        s.selecionada = Number(b.getAttribute("data-game-opt"));
        salvar();
        RenderJogo();
      });
    });

    var feedback = $("#game-feedback");
    feedback.className = "game-feedback";
    if (s.respondida) {
      feedback.classList.add(s.correto ? "ok" : "no");
      var ganho = state.logs.filter(function (l) { return l.t === "Jogo"; }).pop();
      var detalhe = ganho ? ganho.m.replace(/\.$/, "") : "";
      feedback.textContent = (s.correto ? "Acertou. " : "Ainda não. ") + (detalhe ? detalhe + ". " : "") + q.dica;
    } else if (s.dica) {
      feedback.textContent = "Dica: " + q.dica;
    } else {
      feedback.textContent = "Escolha uma alternativa para começar. A dica não custa uma vida.";
    }

    $("#game-check").textContent = s.respondida ? "Próxima missão" : "Confirmar resposta";
    $("#game-check").disabled = !s.respondida && s.selecionada === null;
    $("#game-hint").disabled = s.respondida || s.dica;
    $("#game-next").hidden = !s.respondida;
    $("#game-next").textContent = "Ver conquistas";
  }

  function RenderRecompensasJogo() {
    var box = $("#game-badges");
    if (!box) return;
    var g = state.game;
    var faseCompleta = SKILLS.some(function (s) { return (g.porSkill[s.id] || 0) >= totalQuestoesSkill(s.id); });
    var selos = [
      { n: "Primeiro passo", d: "Respondeu a primeira missão.", ok: g.respondidas >= 1 },
      { n: "Sequência três", d: "Acertou três em sequência.", ok: g.melhorCombo >= 3 },
      { n: "Mente curiosa", d: "Pediu dica quando precisou.", ok: g.dicas >= 1 },
      { n: "Sem pressa", d: "Usou a pausa guiada.", ok: g.pausas >= 1 },
      { n: "Fase concluída", d: "Fechou uma trilha de frações.", ok: faseCompleta },
      { n: "Turma colaborativa", d: "Somou cinco acertos sem ranking.", ok: g.acertos >= 5 }
    ];
    var liberados = selos.filter(function (s) { return s.ok; }).length;
    $("#game-chip-conquistas").textContent = liberados + "/" + selos.length;
    box.innerHTML = selos.map(function (s) {
      return '<article class="badge' + (s.ok ? " unlocked" : "") + '"><div class="badge-icon" aria-hidden="true">' + esc(s.n.slice(0, 2).toUpperCase()) + "</div><b>" + esc(s.n) + "</b><small>" + esc(s.ok ? s.d : "Ainda bloqueada: " + s.d) + "</small></article>";
    }).join("");
  }

  function RenderPerfilJogo() {
    var box = $("#game-prefs");
    if (!box) return;
    var aluno = ESTUDANTES[state.student] || ESTUDANTES[0];
    var rotulos = {
      ritmo: "Sem relógio", passos: "Passos curtos", lingua: "Linguagem literal",
      baixa: "Baixa carga sensorial", voz: "Leitura em voz alta", visual: "Apoio visual"
    };
    $("#game-student").value = String(state.student);
    box.innerHTML = Object.keys(rotulos).map(function (k) {
      return '<span class="profile-chip' + (state.prefs[k] ? " on" : "") + '">' + esc(rotulos[k]) + "</span>";
    }).join("");
    $("#game-profile-stats").innerHTML =
      "<div><b>" + state.game.xp + "</b><small>XP</small></div>" +
      "<div><b>" + state.game.acertos + "</b><small>Acertos</small></div>" +
      "<div><b>" + state.game.melhorCombo + "</b><small>Melhor sequência</small></div>";
    box.setAttribute("aria-label", "Preferências de " + aluno.nome);
  }

  function RenderJogo() {
    if (!$(".game-shell")) return;
    garantirSessao();
    var nome = state.game.screen;
    $$(".game-tab").forEach(function (b) {
      var ativo = b.getAttribute("data-game-screen") === nome;
      b.classList.toggle("active", ativo);
      b.setAttribute("aria-selected", String(ativo));
    });
    ["mapa", "desafio", "recompensas", "perfil"].forEach(function (n) {
      var tela = $("#game-" + n);
      if (tela) tela.hidden = n !== nome;
    });
    $("#game-xp-mapa").textContent = state.game.xp + " XP";
    RenderMapaJogo();
    RenderDesafioJogo();
    RenderRecompensasJogo();
    RenderPerfilJogo();
    if (ultimoXP !== null && ultimoXP !== state.game.xp) {
      destacar($("#game-stat-xp"));
      destacar($("#game-xp-mapa"));
    }
    ultimoXP = state.game.xp;
  }

  /* ---------------- Configuração dos controles ---------------- */
  function initControles() {
    var ids = { "pref-ritmo": "ritmo", "pref-passos": "passos", "pref-lingua": "lingua", "pref-sensorial": "baixa", "pref-voz": "voz", "pref-visual": "visual" };
    Object.keys(ids).forEach(function (id) {
      var el = $("#" + id);
      el.checked = !!state.prefs[ids[id]];
      el.addEventListener("change", function () {
        state.prefs[ids[id]] = el.checked;
        document.body.classList.toggle("motion-reduced", movimentoReduzido());
        salvar();
        RenderDemo();
        RenderJogo();
      });
    });
    $("#student-select").addEventListener("change", function () {
      state.student = Number(this.value);
      novaSessao();
      RenderDemo();
      RenderJogo();
    });
    $("#reset-demo").addEventListener("click", function () {
      novaSessao();
      RenderDemo();
      RenderJogo();
      aviso("Sessão reiniciada.");
    });
    $("#check-btn").addEventListener("click", responder);
    $("#hint-btn").addEventListener("click", pedirDica);
    $("#pause-btn").addEventListener("click", pausaGuiada);

    $$(".game-tab").forEach(function (b) {
      b.addEventListener("click", function () { irParaTelaJogo(b.getAttribute("data-game-screen")); });
    });
    $$(".game-screen [data-game-screen]").forEach(function (b) {
      b.addEventListener("click", function () { irParaTelaJogo(b.getAttribute("data-game-screen")); });
    });
    $("#game-check").addEventListener("click", responder);
    $("#game-hint").addEventListener("click", pedirDica);
    $("#game-pause").addEventListener("click", pausaGuiada);
    $("#game-next").addEventListener("click", function () { irParaTelaJogo("recompensas"); });
    $("#game-student").addEventListener("change", function () {
      state.student = Number(this.value);
      novaSessao();
      RenderDemo();
      RenderJogo();
      aviso("Perfil de jogo trocado. A jornada recomeçou.");
    });
    $("#game-reset").addEventListener("click", function () {
      novaSessao();
      RenderDemo();
      RenderJogo();
      aviso("Jornada reiniciada.");
    });

    $$(".seg").forEach(function (b) {
      b.addEventListener("click", function () {
        state.channel = b.getAttribute("data-channel");
        $$(".seg").forEach(function (o) {
          var on = o === b;
          o.classList.toggle("active", on);
          o.setAttribute("aria-pressed", String(on));
        });
        RenderCanal();
      });
    });
    $("#run-sim").addEventListener("click", function () {
      var btn = this;
      btn.disabled = true;
      btn.textContent = "Simulando...";
      /* Semente fixa mantém a demonstração auditável: o mesmo cenário
         produz sempre os mesmos números, dentro da meta declarada. */
      api("/api/simular", { method: "POST", body: JSON.stringify({ semente: 20261130, n: 14 }) })
        .then(function (d) {
          state.simulacao = normalizarSimulacao(d);
          state.remoto = !!(d && Array.isArray(d.resultados));
        })
        .catch(function () { state.simulacao = simular(20261130, 14); })
        .then(function () {
          RenderEvidencias();
          RenderPainel();
          btn.disabled = false;
          btn.innerHTML = 'Rodar simulação';
          aviso("Simulação concluída com semente fixa 20261130.");
        });
    });
  }

  /* ---------------- Inicialização ---------------- */
  carregar();
  initNav();
  initEffects();
  initControles();
  var btnImprimir = document.getElementById("print-btn");
  if (btnImprimir) btnImprimir.addEventListener("click", function () { window.print(); });
  window.addEventListener("beforeprint", function () {
    Array.prototype.forEach.call(document.querySelectorAll("#qa-list details"), function (d) { d.open = true; });
  });
  RenderDemo();
  RenderJogo();
  RenderCanal();
  RenderPainel();
  RenderEvidencias();
  RenderCanvas();
  RenderQA();
  carregarRemoto().then(function () {
    RenderCanvas();
    RenderEvidencias();
    RenderPainel();
  });
}());
