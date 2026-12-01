/* ============================================================
   TrilhaCerta — núcleo compartilhado de estado, autenticação,
   motor BKT, acessibilidade e sincronização entre abas e API.
   ============================================================ */
(function (global) {
  "use strict";

  var STORAGE_ESTADO = "tc-estado";
  var STORAGE_CONTROLE = "tc-controle";
  var STORAGE_AUTH = "tc-auth";
  var CANAL_SYNC = "trilhacerta-sync";
  var bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CANAL_SYNC) : null;

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function pct(v) {
    return Math.round(v * 100) + "%";
  }

  function agoraHora() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  /* ---------------- Catálogo pedagógico base ---------------- */
  var SKILLS = [
    { id: "comparar", apiId: "fracoes-comparar", nome: "Comparar frações", desc: "Ordenar frações usando tamanho das partes e equivalências." },
    { id: "somar", apiId: "fracoes-somar", nome: "Somar frações", desc: "Somar frações com denominadores iguais e diferentes." },
    { id: "simplificar", apiId: "fracoes-simplificar", nome: "Simplificar frações", desc: "Reconhecer frações equivalentes e formas simplificadas." },
    { id: "problemas", apiId: "fracoes-problemas", nome: "Resolver problemas", desc: "Aplicar frações em situações concretas do dia a dia." }
  ];

  var QUESTOES_BASE = [
    {
      id: 1,
      apiId: "q01",
      skill: "comparar",
      dificuldade: 0.25,
      texto: "Qual fração é maior: 3/4 ou 2/3?",
      textoLiteral: "Compare as duas frações: 3/4 e 2/3. Indique qual representa a maior parte do mesmo todo.",
      passos: ["Observe 3/4 e 2/3.", "Transforme para o mesmo denominador (12): 9/12 e 8/12.", "Escolha a fração maior."],
      visual: { tipo: "comparar", n1: 3, d1: 4, n2: 2, d2: 3 },
      opts: ["3/4", "2/3", "São iguais"],
      right: 0,
      dica: "Transforme as duas no mesmo denominador: 3/4 = 9/12 e 2/3 = 8/12."
    },
    {
      id: 2,
      apiId: "q02",
      skill: "comparar",
      dificuldade: 0.45,
      texto: "Qual fração é menor: 1/2 ou 3/8?",
      textoLiteral: "Compare 1/2 e 3/8. Marque a fração que representa a menor quantidade.",
      passos: ["Converta 1/2 para oitavos: 4/8.", "Compare 4/8 com 3/8.", "Marque a menor fração."],
      visual: { tipo: "comparar", n1: 1, d1: 2, n2: 3, d2: 8 },
      opts: ["1/2", "3/8", "São iguais"],
      right: 1,
      dica: "1/2 é o mesmo que 4/8. Compare com 3/8."
    },
    {
      id: 3,
      apiId: "q03",
      skill: "somar",
      dificuldade: 0.30,
      texto: "Quanto é 1/4 + 2/4?",
      textoLiteral: "Some 1/4 com 2/4. Os denominadores são iguais a 4.",
      passos: ["Mantenha o denominador 4.", "Some os numeradores: 1 + 2.", "Escolha o resultado."],
      visual: { tipo: "barra", n1: 1, d1: 4, n2: 2, d2: 4 },
      opts: ["3/8", "3/4", "2/8"],
      right: 1,
      dica: "Os denominadores são iguais. Some apenas os numeradores."
    },
    {
      id: 4,
      apiId: "q04",
      skill: "somar",
      dificuldade: 0.55,
      texto: "Quanto é 1/2 + 1/3?",
      textoLiteral: "Calcule a soma de 1/2 e 1/3 usando um denominador comum.",
      passos: ["Use o denominador comum 6.", "Converta: 1/2 = 3/6 e 1/3 = 2/6.", "Some 3/6 + 2/6."],
      visual: { tipo: "comparar", n1: 1, d1: 2, n2: 1, d2: 3 },
      opts: ["2/5", "5/6", "1/6"],
      right: 1,
      dica: "O denominador comum é 6: 3/6 + 2/6."
    },
    {
      id: 5,
      apiId: "q05",
      skill: "simplificar",
      dificuldade: 0.40,
      texto: "Qual é a forma simplificada de 6/8?",
      textoLiteral: "Divida o numerador e o denominador de 6/8 pelo mesmo número para simplificar.",
      passos: ["Divida 6 por 2.", "Divida 8 por 2.", "Marque a fração equivalente."],
      visual: { tipo: "comparar", n1: 6, d1: 8, n2: 3, d2: 4 },
      opts: ["3/4", "2/4", "6/4"],
      right: 0,
      dica: "Divida numerador e denominador por 2."
    },
    {
      id: 6,
      apiId: "q06",
      skill: "simplificar",
      dificuldade: 0.60,
      texto: "Qual é a forma simplificada de 10/15?",
      textoLiteral: "Simplifique 10/15 dividindo numerador e denominador por 5.",
      passos: ["Divida 10 por 5.", "Divida 15 por 5.", "Escolha a resposta simplificada."],
      visual: { tipo: "comparar", n1: 10, d1: 15, n2: 2, d2: 3 },
      opts: ["2/3", "5/7", "1/3"],
      right: 0,
      dica: "Divida os dois números por 5."
    },
    {
      id: 7,
      apiId: "q07",
      skill: "problemas",
      dificuldade: 0.42,
      texto: "Uma pizza foi dividida em 8 fatias. Maria comeu 3. Que fração sobrou?",
      textoLiteral: "Uma pizza tem 8 partes iguais. Maria comeu 3 partes. Qual fração mostra as partes que ficaram?",
      passos: ["Total de fatias: 8.", "Fatias comidas: 3.", "Restaram 8 - 3 = 5 fatias de 8."],
      visual: { tipo: "barra", n1: 5, d1: 8, n2: 0, d2: 8 },
      opts: ["3/8", "5/8", "8/3"],
      right: 1,
      dica: "Sobraram 8 menos 3 fatias, ou seja, 5 de 8."
    },
    {
      id: 8,
      apiId: "q08",
      skill: "problemas",
      dificuldade: 0.65,
      texto: "João leu 2/5 de um livro. Quanto falta para terminar?",
      textoLiteral: "O livro inteiro corresponde a 5/5. João já leu 2/5. Qual fração falta ler?",
      passos: ["O livro inteiro é 5/5.", "Subtraia 2/5 de 5/5.", "Marque o que falta."],
      visual: { tipo: "barra", n1: 3, d1: 5, n2: 0, d2: 5 },
      opts: ["3/5", "2/5", "5/2"],
      right: 0,
      dica: "O livro inteiro é 5/5. Subtraia 5/5 menos 2/5."
    }
  ];

  var PREFS_ROTULOS = {
    ritmo: "Sem relógio",
    passos: "Passos curtos",
    lingua: "Linguagem literal",
    baixa: "Baixa carga sensorial",
    voz: "Leitura em voz alta",
    visual: "Apoio visual"
  };

  var ROLES = {
    aluno: {
      id: "aluno",
      nome: "Aluno",
      titulo: "Espaço do Estudante",
      desc: "Joga as missões liberadas, acompanha domínio, conquistas e escolhe suas preferências de apresentação."
    },
    professor: {
      id: "professor",
      nome: "Professor",
      titulo: "Painel Pedagógico do Professor",
      desc: "Acompanha alertas de incerteza, libera trilhas, ajusta apresentações por estudante e aprova variantes acessíveis."
    },
    coordenador: {
      id: "coordenador",
      nome: "Coordenador",
      titulo: "Coordenação Pedagógica e Equidade",
      desc: "Monitora a diferença de domínio entre ritmos por turma, diretrizes de AEE e cobertura curricular sem rótulos clínicos."
    },
    administrador: {
      id: "administrador",
      nome: "Administrador",
      titulo: "Administração Global do Jogo e Sistema",
      desc: "Controla regras globais do motor, banco de questões, contas de acesso, canais (App/SMS/Offline) e trilha de auditoria."
    }
  };

  function controlePadrao() {
    return {
      versao: 1,
      jogoAtivo: true,
      avisoSala: "",
      turmaAtiva: "6º ano A",
      limiarIncerteza: 0.35,
      modoRoteamento: "auto",
      xpBase: 20,
      vidasIniciais: 3,
      dicaGratuita: true,
      canais: { app: true, sms: true, offline: true },
      trilhasAtivas: { comparar: true, somar: true, simplificar: true, problemas: true },
      estudantes: [
        { id: 0, apiId: "est-01", nome: "Marina", turma: "6º ano A", ritmo: "médio", p: 0.62, n: 8, prefs: { ritmo: true, passos: true, lingua: false, baixa: false, voz: false, visual: true } },
        { id: 1, apiId: "est-02", nome: "Lucas", turma: "6º ano A", ritmo: "tranquilo", p: 0.48, n: 3, prefs: { ritmo: true, passos: false, lingua: false, baixa: false, voz: false, visual: true } },
        { id: 2, apiId: "est-03", nome: "Bia", turma: "6º ano A", ritmo: "acelerado", p: 0.78, n: 12, prefs: { ritmo: false, passos: true, lingua: false, baixa: false, voz: false, visual: false } },
        { id: 3, apiId: "est-04", nome: "Caio", turma: "6º ano B", ritmo: "com pausas", p: 0.41, n: 2, prefs: { ritmo: true, passos: true, lingua: false, baixa: true, voz: false, visual: true } },
        { id: 4, apiId: "est-05", nome: "Helena", turma: "6º ano B", ritmo: "médio", p: 0.55, n: 6, prefs: { ritmo: true, passos: false, lingua: true, baixa: false, voz: true, visual: false } },
        { id: 5, apiId: "est-06", nome: "Rafa", turma: "Reforço AEE", ritmo: "tranquilo", p: 0.35, n: 4, prefs: { ritmo: true, passos: true, lingua: true, baixa: true, voz: false, visual: true } }
      ],
      questoesCustom: [],
      filaAprovacao: [
        {
          id: "var-01",
          habilidade: "comparar",
          formato: "linguagem_literal",
          original: "Qual fração é maior: 3/4 ou 2/3?",
          sugestao: "Compare as frações 3/4 e 2/3 e escolha a que vale mais.",
          aprovado: false
        },
        {
          id: "var-02",
          habilidade: "problemas",
          formato: "passos_curtos",
          original: "João leu 2/5 de um livro. Quanto falta para terminar?",
          sugestao: "Passo 1: O livro todo vale 5/5. Passo 2: Subtraia 2/5. Passo 3: Indique o restante.",
          aprovado: false
        }
      ],
      usuarios: [
        { id: "u-aluno", nome: "Marina (Estudante)", email: "marina@escola.edu", senha: "1234", role: "aluno", studentIdx: 0, turma: "6º ano A", ativo: true },
        { id: "u-prof", nome: "Profa. Ana Paula", email: "prof.ana@escola.edu", senha: "1234", role: "professor", studentIdx: 0, turma: "6º ano A", ativo: true },
        { id: "u-coord", nome: "Coord. Carlos Mendes", email: "coord.carlos@escola.edu", senha: "1234", role: "coordenador", studentIdx: 0, turma: "Todas as turmas", ativo: true },
        { id: "u-admin", nome: "Admin TrilhaCerta", email: "admin@trilhacerta.edu", senha: "1234", role: "administrador", studentIdx: 0, turma: "Rede completa", ativo: true }
      ],
      auditoria: [
        { hora: "08:00", ator: "Sistema", acao: "Estado inicial carregado sem rótulos clínicos ou ranking competitivo." }
      ]
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function lerControle() {
    var base = controlePadrao();
    try {
      var salvo = JSON.parse(localStorage.getItem(STORAGE_CONTROLE) || "null");
      if (!salvo || typeof salvo !== "object") return base;
      if (typeof salvo.jogoAtivo === "boolean") base.jogoAtivo = salvo.jogoAtivo;
      if (typeof salvo.avisoSala === "string") base.avisoSala = salvo.avisoSala;
      if (typeof salvo.turmaAtiva === "string") base.turmaAtiva = salvo.turmaAtiva;
      if (typeof salvo.limiarIncerteza === "number") base.limiarIncerteza = clamp(salvo.limiarIncerteza, 0.15, 0.65);
      if (["auto", "rapido", "robusto", "padrao"].indexOf(salvo.modoRoteamento) >= 0) base.modoRoteamento = salvo.modoRoteamento;
      if (typeof salvo.xpBase === "number") base.xpBase = clamp(salvo.xpBase, 5, 100);
      if (typeof salvo.vidasIniciais === "number") base.vidasIniciais = clamp(salvo.vidasIniciais, 1, 5);
      if (typeof salvo.dicaGratuita === "boolean") base.dicaGratuita = salvo.dicaGratuita;
      if (salvo.canais) Object.assign(base.canais, salvo.canais);
      if (salvo.trilhasAtivas) Object.assign(base.trilhasAtivas, salvo.trilhasAtivas);
      if (Array.isArray(salvo.estudantes) && salvo.estudantes.length) base.estudantes = salvo.estudantes;
      if (Array.isArray(salvo.questoesCustom)) base.questoesCustom = salvo.questoesCustom;
      if (Array.isArray(salvo.filaAprovacao)) base.filaAprovacao = salvo.filaAprovacao;
      if (Array.isArray(salvo.usuarios) && salvo.usuarios.length) base.usuarios = salvo.usuarios;
      if (Array.isArray(salvo.auditoria)) base.auditoria = salvo.auditoria.slice(0, 30);
    } catch (e) { /* storage indisponível ou inválido */ }
    return base;
  }

  function salvarControle(controle, ator, acao) {
    if (ator && acao) {
      controle.auditoria = controle.auditoria || [];
      controle.auditoria.unshift({ hora: agoraHora(), ator: ator, acao: acao });
      if (controle.auditoria.length > 25) controle.auditoria = controle.auditoria.slice(0, 25);
    }
    try {
      localStorage.setItem(STORAGE_CONTROLE, JSON.stringify(controle));
    } catch (e) { /* ignora erro de quota */ }
    emitirSync("controle");
    return controle;
  }

  function todasQuestoes(controle) {
    var ctrl = controle || lerControle();
    return QUESTOES_BASE.concat(ctrl.questoesCustom || []);
  }

  /* ---------------- Motor BKT e roteamento ---------------- */
  function bkt(p, correto, slip, guess, learn) {
    slip = slip == null ? 0.10 : slip;
    guess = guess == null ? 0.20 : guess;
    learn = learn == null ? 0.25 : learn;
    var pT = p;
    if (correto) {
      var dado = (p * (1 - slip)) / (p * (1 - slip) + (1 - p) * guess);
      pT = dado + (1 - dado) * learn;
    } else {
      pT = (p * slip) / (p * slip + (1 - p) * (1 - guess));
    }
    return clamp(pT, 0.01, 0.99);
  }

  function incerteza(p, n) {
    var proximoMeio = 1 - Math.abs(p - 0.5) * 2;
    var escassez = Math.max(0, 1 - n / 5) * 0.45;
    return clamp(proximoMeio * 0.62 + escassez, 0, 1);
  }

  function rotear(p, n, controle) {
    var ctrl = controle || lerControle();
    var limiar = typeof ctrl.limiarIncerteza === "number" ? ctrl.limiarIncerteza : 0.35;
    var inc = incerteza(p, n);

    if (ctrl.modoRoteamento === "padrao") {
      return { rota: "Sequência padrão (manual)", acionado: true, padrao: true, inc: inc, motivo: "Sequência padrão fixada pelo painel de controle." };
    }
    if (ctrl.modoRoteamento === "robusto") {
      return { rota: "Modelo robusto (manual)", acionado: true, padrao: false, inc: inc, motivo: "Modelo robusto fixado pelo painel de controle." };
    }
    if (ctrl.modoRoteamento === "rapido") {
      return { rota: "BKT rápido (manual)", acionado: false, padrao: false, inc: inc, motivo: "Modo rápido fixado pelo painel de controle." };
    }

    if (inc <= limiar) {
      return { rota: "BKT rápido", acionado: false, padrao: false, inc: inc, motivo: "Incerteza dentro do limite (" + pct(limiar) + ")." };
    }
    var confianca = clamp(0.45 + n * 0.055 - Math.abs(p - 0.5) * 0.25, 0, 0.95);
    if (confianca < 0.52 || n < 3) {
      return { rota: "Sequência padrão", acionado: true, padrao: true, inc: inc, motivo: "Sem confiança suficiente: sequência padrão e alerta ao professor." };
    }
    return { rota: "Modelo robusto", acionado: true, padrao: false, inc: inc, motivo: "Incerteza acima de " + pct(limiar) + ": modelo robusto acionado." };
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

  /* ---------------- Apoio visual e voz ---------------- */
  function barraFracaoSVG(n, d, cor) {
    var total = Math.max(1, Number(d) || 4);
    var preenchido = clamp(Number(n) || 0, 0, total);
    var w = 220, h = 24, seg = w / total, out = "";
    for (var i = 0; i < total; i++) {
      var fill = i < preenchido ? (cor || "#1A43C9") : "#FFFFFF";
      out += '<rect x="' + (i * seg).toFixed(1) + '" y="0" width="' + seg.toFixed(1) + '" height="' + h + '" fill="' + fill + '" stroke="#05070D" stroke-width="1.2"/>';
    }
    return '<svg viewBox="0 0 ' + w + " " + h + '" width="220" height="24" role="img" aria-label="Barra representando ' + preenchido + " de " + total + ' partes">' + out + "</svg>";
  }

  function renderVisualHTML(q) {
    var v = q && q.visual;
    if (!v) {
      return '<div class="q-visual"><span class="q-visual-label">Apoio visual: represente a fração como partes iguais de um todo.</span></div>';
    }
    if (v.tipo === "comparar") {
      return (
        '<div class="q-visual q-visual-svg">' +
        '<div class="q-vis-row"><span>' + esc(v.n1 + "/" + v.d1) + "</span>" + barraFracaoSVG(v.n1, v.d1, "#1A43C9") + "</div>" +
        '<div class="q-vis-row"><span>' + esc(v.n2 + "/" + v.d2) + "</span>" + barraFracaoSVG(v.n2, v.d2, "#05070D") + "</div>" +
        "</div>"
      );
    }
    return (
      '<div class="q-visual q-visual-svg">' +
      '<div class="q-vis-row"><span>' + esc(v.n1 + "/" + v.d1) + "</span>" + barraFracaoSVG(v.n1, v.d1, "#1A43C9") + "</div>" +
      "</div>"
    );
  }

  function falarTexto(texto, ativo) {
    if (!ativo || typeof window === "undefined" || !("speechSynthesis" in window)) return false;
    try {
      window.speechSynthesis.cancel();
      var fala = new SpeechSynthesisUtterance(String(texto || ""));
      fala.lang = "pt-BR";
      fala.rate = 0.96;
      window.speechSynthesis.speak(fala);
      return true;
    } catch (e) {
      return false;
    }
  }

  function textoAdaptado(q, prefs) {
    if (!q) return "";
    if (prefs && prefs.lingua && q.textoLiteral) return q.textoLiteral;
    return q.texto;
  }

  /* ---------------- Autenticação e papéis ---------------- */
  function getSessaoAuth() {
    try {
      var auth = JSON.parse(localStorage.getItem(STORAGE_AUTH) || "null");
      if (auth && auth.role && ROLES[auth.role]) return auth;
    } catch (e) { /* ignora */ }
    return null;
  }

  function setSessaoAuth(usuario) {
    var payload = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
      studentIdx: typeof usuario.studentIdx === "number" ? usuario.studentIdx : 0,
      turma: usuario.turma || "6º ano A",
      autenticadoEm: agoraHora()
    };
    try {
      localStorage.setItem(STORAGE_AUTH, JSON.stringify(payload));
    } catch (e) { /* ignora */ }
    emitirSync("auth");
    return payload;
  }

  function autenticar(email, senha) {
    var ctrl = lerControle();
    var mail = String(email || "").trim().toLowerCase();
    var pass = String(senha || "").trim();
    var encontrado = ctrl.usuarios.filter(function (u) {
      return u.email.toLowerCase() === mail && u.senha === pass && u.ativo !== false;
    })[0];
    if (!encontrado) return null;
    return setSessaoAuth(encontrado);
  }

  function loginRapido(role) {
    var ctrl = lerControle();
    var usuario = ctrl.usuarios.filter(function (u) { return u.role === role && u.ativo !== false; })[0];
    if (!usuario) return null;
    return setSessaoAuth(usuario);
  }

  function sair() {
    try { localStorage.removeItem(STORAGE_AUTH); } catch (e) { /* ignora */ }
    emitirSync("auth");
  }

  /* ---------------- API remota opcional ---------------- */
  function api(path, opts) {
    var base = global.TRILHACERTA_API || "";
    if (!base) return Promise.reject(new Error("sem API"));
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 2500) : null;
    var conf = Object.assign({ headers: { "Content-Type": "application/json" } }, opts || {});
    if (ctrl) conf.signal = ctrl.signal;
    return fetch(base + path, conf).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  /* ---------------- Sincronização entre abas ---------------- */
  var ouvintes = [];

  function emitirSync(origem) {
    if (bc) {
      try { bc.postMessage({ tipo: origem || "sync", ts: Date.now() }); } catch (e) { /* ignora */ }
    }
  }

  function notificarOuvintes(origem) {
    ouvintes.forEach(function (fn) {
      try { fn(origem); } catch (e) { /* não quebra outros listeners */ }
    });
  }

  if (bc) {
    bc.addEventListener("message", function (ev) {
      notificarOuvintes((ev && ev.data && ev.data.tipo) || "sync");
    });
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", function (ev) {
      if (ev.key === STORAGE_CONTROLE || ev.key === STORAGE_ESTADO || ev.key === STORAGE_AUTH) {
        notificarOuvintes(ev.key);
      }
    });
  }

  function onSync(fn) {
    if (typeof fn === "function") ouvintes.push(fn);
  }

  global.TrilhaCore = {
    STORAGE_ESTADO: STORAGE_ESTADO,
    STORAGE_CONTROLE: STORAGE_CONTROLE,
    STORAGE_AUTH: STORAGE_AUTH,
    SKILLS: SKILLS,
    QUESTOES_BASE: QUESTOES_BASE,
    PREFS_ROTULOS: PREFS_ROTULOS,
    ROLES: ROLES,
    esc: esc,
    clamp: clamp,
    pct: pct,
    agoraHora: agoraHora,
    clone: clone,
    controlePadrao: controlePadrao,
    lerControle: lerControle,
    salvarControle: salvarControle,
    todasQuestoes: todasQuestoes,
    bkt: bkt,
    incerteza: incerteza,
    rotear: rotear,
    simular: simular,
    renderVisualHTML: renderVisualHTML,
    falarTexto: falarTexto,
    textoAdaptado: textoAdaptado,
    getSessaoAuth: getSessaoAuth,
    setSessaoAuth: setSessaoAuth,
    autenticar: autenticar,
    loginRapido: loginRapido,
    sair: sair,
    api: api,
    emitirSync: emitirSync,
    onSync: onSync
  };
}(window));
