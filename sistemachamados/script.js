// ===== 1. CONFIGURAÇÕES =====
// Para mudar a equipe técnica, edite esta lista.
const TECNICOS = ["Não atribuído", "Ana Lima", "Bruno Souza", "Carla Dias"];

// Peso de cada prioridade, usado na ordenação.
const PESO = { "Alta": 3, "Média": 2, "Baixa": 1 };

// Atalho: $("id") é o mesmo que document.getElementById("id").
const $ = (id) => document.getElementById(id);

// ===== 2. DADOS =====
let chamados = carregar();
let detalheAtual = null; // número do chamado aberto na janela de detalhes

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem("chamados"));
    if (Array.isArray(salvo)) {
      return salvo;
    }
  } catch (erro) {
    // se o dado estiver corrompido, cai nos exemplos abaixo
  }

  // Primeira visita: alguns chamados de exemplo
  const dataHa = (dias) =>
    new Date(Date.now() - dias * 86400000).toLocaleDateString("pt-BR");

  return [
    { numero: 1, titulo: "Notebook não liga", descricao: "Ao apertar o botão, nada acontece. Já testei outro carregador.", solicitante: "Mariana", prioridade: "Alta", categoria: "Hardware", status: "Em andamento", responsavel: "Bruno Souza", dataAbertura: dataHa(3) },
    { numero: 2, titulo: "Acesso ao sistema financeiro", descricao: "Preciso de permissão de leitura nos relatórios.", solicitante: "Paulo", prioridade: "Média", categoria: "Software", status: "Aberto", responsavel: "Não atribuído", dataAbertura: dataHa(2) },
    { numero: 3, titulo: "Wi-Fi instável na sala 4", descricao: "A conexão cai a cada 10 minutos.", solicitante: "Renata", prioridade: "Alta", categoria: "Rede", status: "Aberto", responsavel: "Ana Lima", dataAbertura: dataHa(1) },
    { numero: 4, titulo: "Trocar mouse", descricao: "O clique esquerdo falha.", solicitante: "Diego", prioridade: "Baixa", categoria: "Hardware", status: "Resolvido", responsavel: "Carla Dias", dataAbertura: dataHa(6) }
  ];
}

function salvar() {
  try {
    localStorage.setItem("chamados", JSON.stringify(chamados));
  } catch (erro) {
    console.log("Não foi possível salvar:", erro);
  }
}

// ===== 3. FUNÇÕES AUXILIARES =====
// Evita que texto digitado vire HTML (proteção contra XSS).
function esc(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// 3 vira "#0003"
function formatarNumero(numero) {
  return "#" + String(numero).padStart(4, "0");
}

// Maior número existente + 1 (seguro mesmo depois de excluir chamados)
function proximoNumero() {
  return chamados.reduce(function (maior, c) {
    return Math.max(maior, c.numero);
  }, 0) + 1;
}

// Lista de responsáveis: técnicos fixos + qualquer nome já salvo
function listaResponsaveis() {
  const todos = TECNICOS.concat(chamados.map(function (c) {
    return c.responsavel;
  }));
  return [...new Set(todos)]; // Set remove repetidos
}

// Mensagem rápida na parte de baixo da tela
function avisar(mensagem) {
  const toast = $("toast");
  toast.textContent = mensagem;
  toast.classList.add("on");
  clearTimeout(avisar.timer);
  avisar.timer = setTimeout(function () {
    toast.classList.remove("on");
  }, 2200);
}

// ===== 4. PESQUISA, FILTROS E ORDENAÇÃO =====
function chamadosFiltrados() {
  const busca = $("q").value.trim().toLowerCase().replace("#", "");
  const status = $("f-status").value;
  const prioridade = $("f-prio").value;
  const categoria = $("f-cat").value;
  const responsavel = $("f-resp").value;

  const lista = chamados.filter(function (c) {
    const bateNaBusca =
      busca === "" ||
      c.titulo.toLowerCase().includes(busca) ||
      c.solicitante.toLowerCase().includes(busca) ||
      String(c.numero).includes(busca.replace(/^0+/, ""));

    return (
      bateNaBusca &&
      (status === "" || c.status === status) &&
      (prioridade === "" || c.prioridade === prioridade) &&
      (categoria === "" || c.categoria === categoria) &&
      (responsavel === "" || c.responsavel === responsavel)
    );
  });

  if ($("ord").value === "prioridade") {
    return lista.sort(function (a, b) {
      return PESO[b.prioridade] - PESO[a.prioridade] || b.numero - a.numero;
    });
  }
  return lista.sort(function (a, b) {
    return b.numero - a.numero;
  });
}

// ===== 5. TELA =====
function contar(condicao) {
  return chamados.filter(condicao).length;
}

function desenharBarras(idAlvo, itens, campo) {
  const maximo = Math.max(1, chamados.length);

  $(idAlvo).innerHTML = itens.map(function (item) {
    const quantidade = contar(function (c) {
      return c[campo] === item;
    });
    const largura = (quantidade / maximo) * 100;

    return `
      <div class="row">
        <span>${item}</span>
        <div class="track"><div class="fill" style="width:${largura}%"></div></div>
        <b>${quantidade}</b>
      </div>`;
  }).join("");
}

function atualizarDashboard() {
  $("s-total").textContent = chamados.length;
  $("s-aberto").textContent = contar(function (c) { return c.status === "Aberto"; });
  $("s-and").textContent = contar(function (c) { return c.status === "Em andamento"; });
  $("s-alta").textContent = contar(function (c) {
    return c.prioridade === "Alta" && c.status !== "Resolvido";
  });

  desenharBarras("d-status", ["Aberto", "Em andamento", "Resolvido"], "status");
  desenharBarras("d-cat", ["Hardware", "Software", "Rede", "Outros"], "categoria");
}

function atualizarFiltroResponsavel() {
  const select = $("f-resp");
  const atual = select.value;

  select.innerHTML = '<option value="">Todos os responsáveis</option>' +
    listaResponsaveis().map(function (r) {
      return `<option ${r === atual ? "selected" : ""}>${esc(r)}</option>`;
    }).join("");
}

function renderizar() {
  atualizarDashboard();

  const lista = chamadosFiltrados();
  $("vazio").hidden = lista.length > 0;

  $("corpo").innerHTML = lista.map(function (c) {
    const opcoesStatus = ["Aberto", "Em andamento", "Resolvido"].map(function (s) {
      return `<option ${s === c.status ? "selected" : ""}>${s}</option>`;
    }).join("");

    const opcoesResp = listaResponsaveis().map(function (r) {
      return `<option ${r === c.responsavel ? "selected" : ""}>${esc(r)}</option>`;
    }).join("");

    return `
      <tr data-numero="${c.numero}">
        <td class="num">${formatarNumero(c.numero)}</td>
        <td>
          <button class="titulo" data-acao="ver">${esc(c.titulo)}</button>
          <div class="meta">${esc(c.solicitante)} &middot; ${esc(c.categoria)}</div>
        </td>
        <td><span class="prio ${esc(c.prioridade)}"><i></i>${esc(c.prioridade)}</span></td>
        <td>
          <select class="st ${esc(c.status)}" data-acao="status" aria-label="Status do chamado ${c.numero}">
            ${opcoesStatus}
          </select>
        </td>
        <td>
          <select data-acao="resp" aria-label="Responsável pelo chamado ${c.numero}">
            ${opcoesResp}
          </select>
        </td>
        <td class="meta">${esc(c.dataAbertura)}</td>
      </tr>`;
  }).join("");
}

// ===== 6. EVENTOS DA TABELA =====
// Delegação de eventos: um único "ouvinte" na tabela inteira.
// Descobrimos qual linha foi usada pelo data-numero do <tr>.
function chamadoDaLinha(elemento) {
  const numero = Number(elemento.closest("tr").dataset.numero);
  return chamados.find(function (c) {
    return c.numero === numero;
  });
}

$("corpo").addEventListener("change", function (evento) {
  const acao = evento.target.dataset.acao;
  if (!acao) {
    return;
  }

  const chamado = chamadoDaLinha(evento.target);

  if (acao === "status") {
    chamado.status = evento.target.value;
  }
  if (acao === "resp") {
    chamado.responsavel = evento.target.value;
  }

  salvar();
  renderizar();
  avisar("Chamado " + formatarNumero(chamado.numero) + " atualizado");
});

$("corpo").addEventListener("click", function (evento) {
  if (evento.target.dataset.acao !== "ver") {
    return;
  }

  const chamado = chamadoDaLinha(evento.target);
  detalheAtual = chamado.numero;

  $("d-titulo").textContent = formatarNumero(chamado.numero) + "  " + chamado.titulo;
  $("d-meta").textContent =
    chamado.solicitante + " abriu em " + chamado.dataAbertura +
    " (" + chamado.categoria + ", prioridade " + chamado.prioridade.toLowerCase() + ")";
  $("d-desc").textContent = chamado.descricao || "Sem descrição.";

  $("dlg-det").showModal();
});

// ===== 7. JANELA DE DETALHES =====
$("d-fechar").addEventListener("click", function () {
  $("dlg-det").close();
});

$("d-excluir").addEventListener("click", function () {
  const confirmar = confirm(
    "Excluir o chamado " + formatarNumero(detalheAtual) + "? Esta ação não pode ser desfeita."
  );

  if (!confirmar) {
    return;
  }

  chamados = chamados.filter(function (c) {
    return c.numero !== detalheAtual;
  });

  salvar();
  $("dlg-det").close();
  atualizarFiltroResponsavel();
  renderizar();
  avisar("Chamado excluído");
});

// ===== 8. JANELA DE NOVO CHAMADO =====
$("btn-novo").addEventListener("click", function () {
  $("form").reset();
  $("n-erro").textContent = "";
  $("dlg-novo").showModal();
  $("n-titulo").focus();
});

$("n-cancel").addEventListener("click", function () {
  $("dlg-novo").close();
});

$("form").addEventListener("submit", function (evento) {
  evento.preventDefault();

  const titulo = $("n-titulo").value.trim();
  const descricao = $("n-desc").value.trim();
  const solicitante = $("n-sol").value.trim();

  if (titulo === "" || descricao === "" || solicitante === "") {
    $("n-erro").textContent = "Preencha título, descrição e solicitante.";
    return;
  }

  const numero = proximoNumero();

  chamados.push({
    numero: numero,
    titulo: titulo,
    descricao: descricao,
    solicitante: solicitante,
    prioridade: $("n-prio").value,
    categoria: $("n-cat").value,
    status: "Aberto",
    responsavel: "Não atribuído",
    dataAbertura: new Date().toLocaleDateString("pt-BR")
  });

  salvar();
  $("dlg-novo").close();
  renderizar();
  avisar("Chamado " + formatarNumero(numero) + " aberto");
});

// ===== 9. EVENTOS DOS FILTROS =====
["q", "f-status", "f-prio", "f-cat", "f-resp", "ord"].forEach(function (id) {
  const evento = id === "q" ? "input" : "change";
  $(id).addEventListener(evento, renderizar);
});

// ===== 10. INÍCIO =====
atualizarFiltroResponsavel();
renderizar();
