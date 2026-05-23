const logoutButton = document.getElementById("logoutButton");
const appMessage = document.getElementById("appMessage");
const globalSearch = document.getElementById("globalSearch");

const state = {
  user: null,
  pessoas: [],
  pessoaTipos: [],
  tipoTitulos: [],
  contas: [],
  activeView: "pessoas",
  selectedFornecedorId: null,
  selectedPessoaId: null,
  selectedContaId: null,
  selectedRelatorioContaId: null
};

const fornecedorForm = document.getElementById("fornecedorForm");
const pessoaForm = document.getElementById("pessoaForm");
const boletoForm = document.getElementById("boletoForm");
const financeiroForm = document.getElementById("financeiroForm");
const deleteFornecedorButton = document.getElementById("deleteFornecedorButton");
const deletePessoaButton = document.getElementById("deletePessoaButton");

function byId(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setMessage(message, type = "") {
  appMessage.textContent = message || "";
  appMessage.className = "erp-message";

  if (type) {
    appMessage.classList.add(`is-${type}`);
  }
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return "GF";
  }

  return parts.map((part) => part[0]?.toUpperCase()).join("");
}

function toBRDate(value) {
  if (!value) {
    return "";
  }

  const normalized = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return value;
  }

  const [year, month, day] = normalized.split("-");
  return `${day}/${month}/${year}`;
}

function toBRDateTime(value) {
  if (!value) {
    return "";
  }

  const [date, time = ""] = String(value).split(" ");
  const formattedDate = toBRDate(date);
  return time ? `${formattedDate} ${time.slice(0, 5)}` : formattedDate;
}

function toISODate(value, allowEmpty = false) {
  const trimmed = String(value || "").trim();

  if (!trimmed) {
    return allowEmpty ? "" : null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return null;
  }

  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

function todayBR() {
  const date = new Date();
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatCurrency(value) {
  const numberValue = Number(value || 0);
  return numberValue.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function parseCurrency(value) {
  const normalized = String(value || "")
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const numberValue = Number(normalized);
  return Number.isFinite(numberValue) && numberValue > 0 ? Math.round(numberValue) : null;
}

function parsePositiveId(value) {
  const match = String(value || "").match(/\d+/);
  const numberValue = match ? Number(match[0]) : Number(value);
  return Number.isInteger(numberValue) && numberValue > 0 ? numberValue : null;
}

function pessoaTipoLabel(tipoId, tipoNome) {
  if (!tipoId) {
    return "-";
  }

  return tipoNome ? `${tipoId} - ${tipoNome}` : String(tipoId);
}

function resolvePessoaTipo(tipoId) {
  return state.pessoaTipos.find((tipo) => Number(tipo.pessoa_tipo_id) === Number(tipoId)) || null;
}

function resolvePessoaById(id) {
  return state.pessoas.find((pessoa) => Number(pessoa.pessoa_id) === Number(id)) || null;
}

function resolveContaById(id) {
  return state.contas.find((conta) => Number(conta.contas_receber_id) === Number(id)) || null;
}

function resolveFornecedor(value) {
  const typed = String(value || "").trim();
  const byNumericId = resolvePessoaById(parsePositiveId(typed));

  if (byNumericId) {
    return byNumericId;
  }

  return state.pessoas.find((pessoa) => pessoa.nome.toLowerCase() === typed.toLowerCase()) || null;
}

function resolveTituloPadrao() {
  const boletoTipo = state.tipoTitulos.find((tipo) => /boleto/i.test(tipo.descricao));
  return boletoTipo || state.tipoTitulos[0] || null;
}

function filteredRecords(records, fields) {
  const query = String(globalSearch.value || "").trim().toLowerCase();

  if (!query) {
    return records;
  }

  return records.filter((record) => (
    fields.some((field) => String(record[field] ?? "").toLowerCase().includes(query))
  ));
}

function activateView(view) {
  state.activeView = view;

  document.querySelectorAll("[data-view-panel]").forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.viewPanel === view);
  });

  document.querySelectorAll(".erp-menu-item").forEach((item) => {
    item.classList.toggle("is-active", item.dataset.view === view && !item.dataset.sectionLabel);
  });

  renderTables();
  setMessage("");
}

function fillPessoaTipos() {
  const options = state.pessoaTipos.map((tipo) => (
    `<option value="${tipo.pessoa_tipo_id}">${escapeHtml(tipo.pessoa_tipo_id)} - ${escapeHtml(tipo.nome)}</option>`
  ));

  byId("pessoaTipoId").innerHTML = `<option value="">Selecione</option>${options.join("")}`;
  byId("fornecedorTipoId").innerHTML = `<option value="">Selecione</option>${options.join("")}`;
}

function fillFornecedorLists() {
  const pessoaOptions = state.pessoas.map((pessoa) => (
    `<option value="${escapeHtml(`${pessoa.pessoa_id} - ${pessoa.nome}`)}"></option>`
  ));

  byId("fornecedorOptions").innerHTML = pessoaOptions.join("");
  byId("fornecedorIdOptions").innerHTML = pessoaOptions.join("");
}

function clearFornecedorForm() {
  state.selectedFornecedorId = null;
  fornecedorForm.reset();
  byId("fornecedorId").value = "";
  byId("fornecedorCadastro").value = todayBR();
  byId("fornecedorAtualizadoPor").value = state.user?.nome || "";
  byId("fornecedorAtualizadoEm").value = "";
  deleteFornecedorButton.disabled = true;
  fillFornecedorSummary(null);
  renderTables();
}

function fillFornecedorSummary(record) {
  const tipo = record ? resolvePessoaTipo(record.pessoa_tipo_id) : null;
  byId("fornecedorResumoInitials").textContent = getInitials(record?.nome || "Fornecedor");
  byId("fornecedorResumoNome").textContent = record?.nome || "Novo fornecedor";
  byId("fornecedorResumoDocumento").textContent = record?.cpf || "CPF/CNPJ";
  byId("fornecedorResumoTipo").textContent = pessoaTipoLabel(record?.pessoa_tipo_id, record?.pessoa_tipo_nome || tipo?.nome);
  byId("fornecedorAuditoriaData").textContent = toBRDateTime(record?.atualizado_em) || "-";
  byId("fornecedorAuditoriaUsuario").textContent = `Atualizado por ${record?.atualizado_por_nome || state.user?.nome || "-"}`;
}

function fillFornecedorForm(record) {
  state.selectedFornecedorId = record?.pessoa_id || null;
  byId("fornecedorId").value = record?.pessoa_id || "";
  byId("fornecedorNome").value = record?.nome || "";
  byId("fornecedorDocumento").value = record?.cpf || "";
  byId("fornecedorCadastro").value = toBRDate(record?.nascimento) || todayBR();
  byId("fornecedorTelefone").value = record?.telefone || "";
  byId("fornecedorTipoId").value = record?.pessoa_tipo_id || "";
  byId("fornecedorAtualizadoPor").value = record?.atualizado_por_nome || state.user?.nome || "";
  byId("fornecedorAtualizadoEm").value = toBRDateTime(record?.atualizado_em);
  deleteFornecedorButton.disabled = !state.selectedFornecedorId;
  fillFornecedorSummary(record);
  renderTables();
}

function clearPessoaForm() {
  state.selectedPessoaId = null;
  pessoaForm.reset();
  byId("pessoaId").value = "";
  byId("pessoaAtualizadoPor").value = state.user?.nome || "";
  byId("pessoaAtualizadoEm").value = "";
  deletePessoaButton.disabled = true;
  fillPessoaSummary(null);
  renderTables();
}

function fillPessoaSummary(record) {
  const tipo = record ? resolvePessoaTipo(record.pessoa_tipo_id) : null;
  byId("pessoaResumoInitials").textContent = getInitials(record?.nome);
  byId("pessoaResumoNome").textContent = record?.nome || "Nova pessoa";
  byId("pessoaResumoCpf").textContent = record?.cpf || "CPF";
  byId("pessoaResumoTipo").textContent = pessoaTipoLabel(record?.pessoa_tipo_id, record?.pessoa_tipo_nome || tipo?.nome);
  byId("pessoaAuditoriaData").textContent = toBRDateTime(record?.atualizado_em) || "-";
  byId("pessoaAuditoriaUsuario").textContent = `Atualizado por ${record?.atualizado_por_nome || state.user?.nome || "-"}`;
}

function fillPessoaForm(record) {
  state.selectedPessoaId = record?.pessoa_id || null;
  byId("pessoaId").value = record?.pessoa_id || "";
  byId("pessoaNome").value = record?.nome || "";
  byId("pessoaCpf").value = record?.cpf || "";
  byId("pessoaNascimento").value = toBRDate(record?.nascimento);
  byId("pessoaTelefone").value = record?.telefone || "";
  byId("pessoaTipoId").value = record?.pessoa_tipo_id || "";
  byId("pessoaAtualizadoPor").value = record?.atualizado_por_nome || state.user?.nome || "";
  byId("pessoaAtualizadoEm").value = toBRDateTime(record?.atualizado_em);
  deletePessoaButton.disabled = !state.selectedPessoaId;
  fillPessoaSummary(record);
  renderTables();
}

function clearFinanceiroForm() {
  state.selectedContaId = null;
  financeiroForm.reset();
  byId("financeiroTituloId").value = "";
  byId("financeiroAtualizadoPor").value = state.user?.nome || "";
  byId("financeiroAtualizadoEm").value = "";
  fillFinanceiroSummary(null);
  renderTables();
}

function fillFinanceiroSummary(record) {
  byId("financeiroResumoId").textContent = record ? `Titulo ${record.contas_receber_id}` : "Titulo";
  byId("financeiroResumoValor").textContent = formatCurrency(record?.valor);
  byId("financeiroResumoFornecedor").textContent = record?.fornecedor_id ? `ID ${record.fornecedor_id}` : "-";
  byId("financeiroResumoVencimento").textContent = toBRDate(record?.data_vencimento) || "-";
  byId("financeiroAuditoriaData").textContent = toBRDateTime(record?.atualizado_em) || "-";
  byId("financeiroAuditoriaUsuario").textContent = `Atualizado por ${record?.atualizado_por_nome || state.user?.nome || "-"}`;
}

function fillFinanceiroForm(record) {
  state.selectedContaId = record?.contas_receber_id || null;
  byId("financeiroFornecedorId").value = record?.fornecedor_id
    ? `${record.fornecedor_id} - ${record.fornecedor_nome || ""}`.trim()
    : "";
  byId("financeiroValor").value = record ? formatCurrency(record.valor) : "";
  byId("financeiroVencimento").value = toBRDate(record?.data_vencimento);
  byId("financeiroPagamento").value = toBRDate(record?.data_pagamento);
  byId("financeiroTituloId").value = record?.contas_receber_id || "";
  byId("financeiroAtualizadoPor").value = record?.atualizado_por_nome || state.user?.nome || "";
  byId("financeiroAtualizadoEm").value = toBRDateTime(record?.atualizado_em);
  fillFinanceiroSummary(record);
  renderTables();
}

function fillBoletoPreview() {
  const banco = byId("boletoBanco").value.trim() || "001 - Banco do Brasil";
  const [codigoBanco, nomeBanco] = banco.split(" - ");
  const linha = byId("boletoLinha").value.trim() || "00190.00009 01234.567890 12345.678901 7 10230000125000";

  byId("boletoResumoBancoCodigo").textContent = codigoBanco || "001-9";
  byId("boletoResumoBancoNome").textContent = nomeBanco || banco || "Banco do Brasil";
  byId("boletoResumoLinha").innerHTML = escapeHtml(linha).replace(/\s(?=\d{5})/, "<br>");
  byId("boletoResumoFornecedor").textContent = byId("boletoFornecedor").value.trim() || "-";
  byId("boletoResumoValor").textContent = formatCurrency(parseCurrency(byId("boletoValor").value));
  byId("boletoResumoVencimento").textContent = byId("boletoVencimento").value.trim() || "-";
}

function renderKpis() {
  const today = new Date();
  const month = today.getMonth();
  const year = today.getFullYear();
  const sevenDays = new Date(today);
  sevenDays.setDate(today.getDate() + 7);

  const openContas = state.contas.filter((conta) => !conta.data_pagamento);
  const openInMonth = openContas.filter((conta) => {
    const vencimento = new Date(`${conta.data_vencimento}T00:00:00`);
    return vencimento.getMonth() === month && vencimento.getFullYear() === year;
  });
  const dueSoon = openContas.filter((conta) => {
    const vencimento = new Date(`${conta.data_vencimento}T00:00:00`);
    return vencimento >= today && vencimento <= sevenDays;
  });

  const sum = (records) => records.reduce((total, conta) => total + Number(conta.valor || 0), 0);
  const completePeople = state.pessoas.filter((pessoa) => (
    pessoa.nome && pessoa.cpf && pessoa.nascimento && pessoa.telefone && pessoa.pessoa_tipo_id
  )).length;
  const completePercent = state.pessoas.length ? Math.round((completePeople / state.pessoas.length) * 100) : 0;

  byId("kpiOpenAmount").textContent = formatCurrency(sum(openInMonth));
  byId("kpiOpenCount").textContent = `${openInMonth.length} titulos programados`;
  byId("kpiDueAmount").textContent = formatCurrency(sum(dueSoon));
  byId("kpiDueCount").textContent = `${dueSoon.length} boletos aguardando aprovacao`;
  byId("kpiSuppliers").textContent = state.pessoas.length;
  byId("kpiSuppliersHint").textContent = `${completePercent}% com dados completos`;
  byId("kpiDda").textContent = openContas.length;
  byId("kpiDdaHint").textContent = `${Math.max(openContas.length - dueSoon.length, 0)} divergencias para revisar`;
}

function renderFornecedoresTable() {
  const records = filteredRecords(state.pessoas, ["pessoa_id", "nome", "cpf", "telefone", "pessoa_tipo_nome"])
    .slice()
    .sort((a, b) => Number(b.pessoa_id) - Number(a.pessoa_id));
  const body = byId("fornecedoresTableBody");

  if (records.length === 0) {
    body.innerHTML = `<tr><td colspan="6">Nenhum fornecedor encontrado.</td></tr>`;
    return;
  }

  body.innerHTML = records.map((fornecedor) => {
    const selected = Number(fornecedor.pessoa_id) === Number(state.selectedFornecedorId) ? "is-selected" : "";
    return `
      <tr class="${selected}" data-fornecedor-id="${fornecedor.pessoa_id}">
        <td>${escapeHtml(fornecedor.pessoa_id)}</td>
        <td>${escapeHtml(fornecedor.nome)}</td>
        <td>${escapeHtml(fornecedor.cpf)}</td>
        <td>${escapeHtml(fornecedor.telefone)}</td>
        <td><span class="erp-table-chip">${escapeHtml(fornecedor.pessoa_tipo_nome || fornecedor.pessoa_tipo_id)}</span></td>
        <td>${escapeHtml(toBRDateTime(fornecedor.atualizado_em))}</td>
      </tr>
    `;
  }).join("");
}

function renderPessoasTable() {
  const records = filteredRecords(state.pessoas, ["pessoa_id", "nome", "cpf", "telefone", "pessoa_tipo_nome"])
    .slice()
    .sort((a, b) => Number(b.pessoa_id) - Number(a.pessoa_id));
  const body = byId("pessoasTableBody");

  if (records.length === 0) {
    body.innerHTML = `<tr><td colspan="6">Nenhuma pessoa encontrada.</td></tr>`;
    return;
  }

  body.innerHTML = records.map((pessoa) => {
    const selected = Number(pessoa.pessoa_id) === Number(state.selectedPessoaId) ? "is-selected" : "";
    return `
      <tr class="${selected}" data-pessoa-id="${pessoa.pessoa_id}">
        <td>${escapeHtml(pessoa.pessoa_id)}</td>
        <td>${escapeHtml(pessoa.nome)}</td>
        <td>${escapeHtml(pessoa.cpf)}</td>
        <td>${escapeHtml(pessoa.telefone)}</td>
        <td><span class="erp-table-chip">${escapeHtml(pessoa.pessoa_tipo_nome || pessoa.pessoa_tipo_id)}</span></td>
        <td>${escapeHtml(toBRDateTime(pessoa.atualizado_em))}</td>
      </tr>
    `;
  }).join("");
}

function renderFinanceiroTable() {
  const records = filteredRecords(state.contas, ["contas_receber_id", "fornecedor_id", "fornecedor_nome", "tipo_titulo_descricao"])
    .slice()
    .sort((a, b) => Number(b.contas_receber_id) - Number(a.contas_receber_id));
  const body = byId("financeiroTableBody");

  if (records.length === 0) {
    body.innerHTML = `<tr><td colspan="6">Nenhum titulo financeiro encontrado.</td></tr>`;
    return;
  }

  body.innerHTML = records.map((conta) => {
    const selected = Number(conta.contas_receber_id) === Number(state.selectedContaId) ? "is-selected" : "";
    return `
      <tr class="${selected}" data-conta-id="${conta.contas_receber_id}">
        <td>${escapeHtml(conta.contas_receber_id)}</td>
        <td>${escapeHtml(conta.fornecedor_id)}</td>
        <td>${escapeHtml(formatCurrency(conta.valor))}</td>
        <td>${escapeHtml(toBRDate(conta.data_vencimento))}</td>
        <td>${escapeHtml(toBRDate(conta.data_pagamento) || "-")}</td>
        <td>${escapeHtml(conta.atualizado_por_nome || "-")}</td>
      </tr>
    `;
  }).join("");
}

function renderBoletosTable() {
  const openRecords = state.contas.filter((conta) => !conta.data_pagamento);
  const records = filteredRecords(openRecords, ["contas_receber_id", "fornecedor_nome", "tipo_titulo_descricao"])
    .slice()
    .sort((a, b) => Number(b.contas_receber_id) - Number(a.contas_receber_id));
  const body = byId("boletosTableBody");

  if (records.length === 0) {
    body.innerHTML = `<tr><td colspan="6">Nenhum boleto em aberto.</td></tr>`;
    return;
  }

  body.innerHTML = records.map((conta) => `
    <tr data-conta-id="${conta.contas_receber_id}">
      <td>${escapeHtml(conta.tipo_titulo_descricao || `Titulo ${conta.contas_receber_id}`)}</td>
      <td>${escapeHtml(conta.fornecedor_nome || "-")}</td>
      <td>${escapeHtml(inferBankLabel(conta.tipo_titulo_descricao))}</td>
      <td>${escapeHtml(toBRDate(conta.data_vencimento))}</td>
      <td>${escapeHtml(formatCurrency(conta.valor))}</td>
      <td><span class="erp-table-chip erp-table-chip-blue">Aprovacao</span></td>
    </tr>
  `).join("");
}

function getContaStatus(record) {
  if (!record) {
    return "-";
  }

  return record?.data_pagamento ? "Pago" : "Em aberto";
}

function getBoletoReference(record) {
  if (!record) {
    return "-";
  }

  const id = String(record.contas_receber_id || 0).padStart(6, "0");
  const fornecedor = String(record.fornecedor_id || 0).padStart(4, "0");
  const vencimento = String(record.data_vencimento || "").replaceAll("-", "");
  const valor = String(record.valor || 0).padStart(8, "0");
  return `${id}.${fornecedor} ${vencimento} ${valor}`;
}

function fillRelatorioBoleto(record) {
  state.selectedRelatorioContaId = record?.contas_receber_id || null;
  const banco = inferBankLabel(record?.tipo_titulo_descricao);
  const [codigoBanco, nomeBanco] = banco.split(" - ");

  byId("relatorioBoletoBancoCodigo").textContent = codigoBanco || "001";
  byId("relatorioBoletoBancoNome").textContent = nomeBanco || banco;
  byId("relatorioBoletoDocumento").textContent = record ? `Titulo ${record.contas_receber_id}` : "Titulo -";
  byId("relatorioBoletoEmissao").textContent = todayBR();
  byId("relatorioBoletoStatus").textContent = getContaStatus(record);
  byId("relatorioBoletoLinha").textContent = record ? getBoletoReference(record) : "Selecione um boleto para imprimir.";
  byId("relatorioBoletoFornecedor").textContent = record?.fornecedor_nome || "-";
  byId("relatorioBoletoVencimento").textContent = toBRDate(record?.data_vencimento) || "-";
  byId("relatorioBoletoValor").textContent = formatCurrency(record?.valor);
  byId("relatorioBoletoCodigo").textContent = record ? `${record.fornecedor_id}-${record.contas_receber_id}` : "-";
  renderRelatoriosTable();
}

function renderRelatoriosTable() {
  const records = filteredRecords(state.contas, ["contas_receber_id", "fornecedor_nome", "tipo_titulo_descricao"])
    .slice()
    .sort((a, b) => Number(b.contas_receber_id) - Number(a.contas_receber_id));
  const body = byId("relatoriosTableBody");
  const openTotal = records
    .filter((conta) => !conta.data_pagamento)
    .reduce((total, conta) => total + Number(conta.valor || 0), 0);

  byId("relatorioTotalAberto").textContent = formatCurrency(openTotal);
  byId("relatorioTotalBoletos").textContent = records.length;

  if (records.length === 0) {
    body.innerHTML = `<tr><td colspan="6">Nenhum boleto encontrado para impressao.</td></tr>`;
    return;
  }

  body.innerHTML = records.map((conta) => {
    const selected = Number(conta.contas_receber_id) === Number(state.selectedRelatorioContaId) ? "is-selected" : "";
    return `
      <tr class="${selected}" data-relatorio-conta-id="${conta.contas_receber_id}">
        <td>${escapeHtml(conta.tipo_titulo_descricao || `Titulo ${conta.contas_receber_id}`)}</td>
        <td>${escapeHtml(conta.fornecedor_nome || "-")}</td>
        <td>${escapeHtml(toBRDate(conta.data_vencimento))}</td>
        <td>${escapeHtml(formatCurrency(conta.valor))}</td>
        <td><span class="erp-table-chip ${conta.data_pagamento ? "" : "erp-table-chip-blue"}">${escapeHtml(getContaStatus(conta))}</span></td>
        <td><button class="erp-table-action" type="button" data-print-conta-id="${conta.contas_receber_id}">Imprimir</button></td>
      </tr>
    `;
  }).join("");
}

function inferBankLabel(description) {
  const text = String(description || "");
  const match = text.match(/\b(\d{3})\b/);
  return match ? `${match[1]} - Banco` : "001 - BB";
}

function renderTables() {
  renderFornecedoresTable();
  renderPessoasTable();
  renderFinanceiroTable();
  renderBoletosTable();
  renderRelatoriosTable();
}

function renderAll() {
  fillPessoaTipos();
  fillFornecedorLists();
  renderKpis();
  renderTables();

  if (state.selectedPessoaId && !resolvePessoaById(state.selectedPessoaId)) {
    state.selectedPessoaId = null;
  }

  if (state.selectedFornecedorId && !resolvePessoaById(state.selectedFornecedorId)) {
    state.selectedFornecedorId = null;
  }

  if (state.selectedContaId && !resolveContaById(state.selectedContaId)) {
    state.selectedContaId = null;
  }

  if (state.selectedRelatorioContaId && !resolveContaById(state.selectedRelatorioContaId)) {
    state.selectedRelatorioContaId = null;
  }

  if (!state.selectedPessoaId && state.pessoas[0]) {
    fillPessoaForm(state.pessoas.slice().sort((a, b) => Number(b.pessoa_id) - Number(a.pessoa_id))[0]);
  } else if (!state.pessoas[0]) {
    clearPessoaForm();
  }

  if (!state.selectedFornecedorId && state.pessoas[0]) {
    fillFornecedorForm(state.pessoas.slice().sort((a, b) => Number(b.pessoa_id) - Number(a.pessoa_id))[0]);
  } else if (!state.pessoas[0]) {
    clearFornecedorForm();
  }

  if (!state.selectedContaId && state.contas[0]) {
    fillFinanceiroForm(state.contas.slice().sort((a, b) => Number(b.contas_receber_id) - Number(a.contas_receber_id))[0]);
  } else if (!state.contas[0]) {
    clearFinanceiroForm();
  }

  if (!state.selectedRelatorioContaId && state.contas[0]) {
    fillRelatorioBoleto(state.contas.slice().sort((a, b) => Number(b.contas_receber_id) - Number(a.contas_receber_id))[0]);
  } else if (!state.contas[0]) {
    fillRelatorioBoleto(null);
  }

  fillBoletoPreview();
}

async function loadSession() {
  const token = getToken();
  const storedUser = getStoredUser();

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  if (storedUser) {
    state.user = storedUser;
    byId("userInitials").textContent = getInitials(storedUser.nome);
  }

  try {
    const result = await apiRequest("/api/auth/me");
    state.user = result.user;
    saveSession(token, result.user);
    byId("userInitials").textContent = getInitials(result.user.nome);
    byId("userRole").textContent = "Financeiro";
  } catch {
    clearSession();
    window.location.href = "login.html";
  }
}

async function loadData() {
  const [pessoaTiposResult, tipoTitulosResult, pessoasResult, contasResult] = await Promise.all([
    apiRequest("/api/pessoa-tipos"),
    apiRequest("/api/tipo-titulos"),
    apiRequest("/api/pessoas"),
    apiRequest("/api/contas-receber")
  ]);

  state.pessoaTipos = pessoaTiposResult.pessoaTipos || [];
  state.tipoTitulos = tipoTitulosResult.tipoTitulos || [];
  state.pessoas = pessoasResult.pessoas || [];
  state.contas = contasResult.contasReceber || [];
  renderAll();
}

function getFornecedorPayload() {
  const nascimento = toISODate(byId("fornecedorCadastro").value);

  if (!nascimento) {
    throw new Error("Informe a data de cadastro no formato dd/mm/aaaa.");
  }

  return {
    nome: byId("fornecedorNome").value.trim(),
    cpf: byId("fornecedorDocumento").value.trim(),
    nascimento,
    telefone: byId("fornecedorTelefone").value.trim(),
    pessoa_tipo_id: byId("fornecedorTipoId").value
  };
}

function getPessoaPayload() {
  const nascimento = toISODate(byId("pessoaNascimento").value);

  if (!nascimento) {
    throw new Error("Informe a data de nascimento no formato dd/mm/aaaa.");
  }

  return {
    nome: byId("pessoaNome").value.trim(),
    cpf: byId("pessoaCpf").value.trim(),
    nascimento,
    telefone: byId("pessoaTelefone").value.trim(),
    pessoa_tipo_id: byId("pessoaTipoId").value
  };
}

async function saveFornecedor(event) {
  event.preventDefault();

  try {
    if (state.pessoaTipos.length === 0) {
      throw new Error("Cadastre um tipo de pessoa antes de salvar o fornecedor.");
    }

    const payload = getFornecedorPayload();
    const endpoint = state.selectedFornecedorId ? `/api/pessoas/${state.selectedFornecedorId}` : "/api/pessoas";
    const method = state.selectedFornecedorId ? "PUT" : "POST";
    const result = await apiRequest(endpoint, { method, body: JSON.stringify(payload) });

    await loadData();
    fillFornecedorForm(result.pessoa);
    setMessage(result.message.replace("Pessoa", "Fornecedor"), "success");
  } catch (error) {
    setMessage(error.message, "error");
  }
}

async function deleteFornecedor() {
  if (!state.selectedFornecedorId) {
    setMessage("Selecione um fornecedor para excluir.", "error");
    return;
  }

  const selectedFornecedor = resolvePessoaById(state.selectedFornecedorId);
  const confirmed = window.confirm(`Deseja realmente excluir "${selectedFornecedor?.nome || "este fornecedor"}"?`);

  if (!confirmed) {
    return;
  }

  try {
    deleteFornecedorButton.disabled = true;
    const result = await apiRequest(`/api/pessoas/${state.selectedFornecedorId}`, { method: "DELETE" });
    if (Number(state.selectedPessoaId) === Number(state.selectedFornecedorId)) {
      state.selectedPessoaId = null;
    }
    state.selectedFornecedorId = null;
    await loadData();
    clearFornecedorForm();
    setMessage(result.message.replace("Pessoa", "Fornecedor").replace("pessoa", "fornecedor"), "success");
  } catch (error) {
    deleteFornecedorButton.disabled = !state.selectedFornecedorId;
    setMessage(error.message, "error");
  }
}

async function savePessoa(event) {
  event.preventDefault();

  try {
    if (state.pessoaTipos.length === 0) {
      throw new Error("Cadastre um tipo de pessoa antes de salvar.");
    }

    const payload = getPessoaPayload();
    const endpoint = state.selectedPessoaId ? `/api/pessoas/${state.selectedPessoaId}` : "/api/pessoas";
    const method = state.selectedPessoaId ? "PUT" : "POST";
    const result = await apiRequest(endpoint, { method, body: JSON.stringify(payload) });

    await loadData();
    fillPessoaForm(result.pessoa);
    setMessage(result.message, "success");
  } catch (error) {
    setMessage(error.message, "error");
  }
}

async function deletePessoa() {
  if (!state.selectedPessoaId) {
    setMessage("Selecione uma pessoa para excluir.", "error");
    return;
  }

  const selectedPessoa = resolvePessoaById(state.selectedPessoaId);
  const confirmed = window.confirm(`Deseja realmente excluir "${selectedPessoa?.nome || "esta pessoa"}"?`);

  if (!confirmed) {
    return;
  }

  try {
    deletePessoaButton.disabled = true;
    const result = await apiRequest(`/api/pessoas/${state.selectedPessoaId}`, { method: "DELETE" });
    if (Number(state.selectedFornecedorId) === Number(state.selectedPessoaId)) {
      state.selectedFornecedorId = null;
    }
    state.selectedPessoaId = null;
    await loadData();
    clearPessoaForm();
    setMessage(result.message, "success");
  } catch (error) {
    deletePessoaButton.disabled = !state.selectedPessoaId;
    setMessage(error.message, "error");
  }
}

function getContaPayload(source) {
  const tipoTitulo = resolveTituloPadrao();

  if (!tipoTitulo) {
    throw new Error("Cadastre um tipo de titulo antes de salvar lancamentos financeiros.");
  }

  if (source === "boleto") {
    const fornecedor = resolveFornecedor(byId("boletoFornecedor").value);
    const valor = parseCurrency(byId("boletoValor").value);
    const dataVencimento = toISODate(byId("boletoVencimento").value);

    if (!fornecedor) {
      throw new Error("Selecione um fornecedor ja cadastrado em Pessoas.");
    }

    if (!valor || !dataVencimento) {
      throw new Error("Informe vencimento e valor validos para o boleto.");
    }

    return {
      fornecedor_id: fornecedor.pessoa_id,
      valor,
      data_vencimento: dataVencimento,
      data_pagamento: "",
      tipo_titulo_id: tipoTitulo.tipo_titulo_id
    };
  }

  const fornecedorId = parsePositiveId(byId("financeiroFornecedorId").value);
  const valor = parseCurrency(byId("financeiroValor").value);
  const dataVencimento = toISODate(byId("financeiroVencimento").value);
  const dataPagamento = toISODate(byId("financeiroPagamento").value, true);

  if (!fornecedorId || !resolvePessoaById(fornecedorId)) {
    throw new Error("Informe um ID de fornecedor cadastrado em Pessoas.");
  }

  if (!valor || !dataVencimento || dataPagamento === null) {
    throw new Error("Informe valor, vencimento e pagamento com dados validos.");
  }

  return {
    fornecedor_id: fornecedorId,
    valor,
    data_vencimento: dataVencimento,
    data_pagamento: dataPagamento,
    tipo_titulo_id: tipoTitulo.tipo_titulo_id
  };
}

async function saveFinanceiro(event) {
  event.preventDefault();

  try {
    const payload = getContaPayload("financeiro");
    const endpoint = state.selectedContaId ? `/api/contas-receber/${state.selectedContaId}` : "/api/contas-receber";
    const method = state.selectedContaId ? "PUT" : "POST";
    const result = await apiRequest(endpoint, { method, body: JSON.stringify(payload) });

    await loadData();
    fillFinanceiroForm(result.contaReceber);
    setMessage(result.message, "success");
  } catch (error) {
    setMessage(error.message, "error");
  }
}

async function saveBoleto(event) {
  event.preventDefault();

  try {
    const payload = getContaPayload("boleto");
    const result = await apiRequest("/api/contas-receber", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    boletoForm.reset();
    await loadData();
    fillFinanceiroForm(result.contaReceber);
    activateView("boletos");
    setMessage("Boleto programado como lancamento financeiro.", "success");
  } catch (error) {
    setMessage(error.message, "error");
  }
}

async function conciliarFinanceiro() {
  if (!state.selectedContaId) {
    setMessage("Selecione um titulo financeiro para conciliar.", "error");
    return;
  }

  byId("financeiroPagamento").value = todayBR();
  await saveFinanceiro(new Event("submit"));
}

function printSelectedBoleto() {
  const record = resolveContaById(state.selectedRelatorioContaId);

  if (!record) {
    setMessage("Selecione um boleto no relatorio antes de imprimir.", "error");
    return;
  }

  fillRelatorioBoleto(record);
  document.body.classList.add("printing-boleto");
  window.print();
  window.setTimeout(() => document.body.classList.remove("printing-boleto"), 300);
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => activateView(button.dataset.view));
});

fornecedorForm.addEventListener("submit", saveFornecedor);
pessoaForm.addEventListener("submit", savePessoa);
financeiroForm.addEventListener("submit", saveFinanceiro);
boletoForm.addEventListener("submit", saveBoleto);

byId("clearFornecedorButton").addEventListener("click", clearFornecedorForm);
deleteFornecedorButton.addEventListener("click", deleteFornecedor);
byId("clearPessoaButton").addEventListener("click", clearPessoaForm);
deletePessoaButton.addEventListener("click", deletePessoa);
byId("conciliarButton").addEventListener("click", conciliarFinanceiro);
byId("printBoletoButton").addEventListener("click", printSelectedBoleto);

byId("financeiroFornecedorId").addEventListener("input", () => {
  const selectedConta = state.contas.find((conta) => Number(conta.contas_receber_id) === Number(state.selectedContaId));
  const typedFornecedorId = parsePositiveId(byId("financeiroFornecedorId").value);

  if (selectedConta && typedFornecedorId && Number(selectedConta.fornecedor_id) !== Number(typedFornecedorId)) {
    state.selectedContaId = null;
    byId("financeiroTituloId").value = "";
    byId("financeiroAtualizadoEm").value = "";
    byId("financeiroAtualizadoPor").value = state.user?.nome || "";
    fillFinanceiroSummary(null);
    renderFinanceiroTable();
  }
});

byId("attachPdfButton").addEventListener("click", () => byId("boletoPdfInput").click());
byId("boletoPdfInput").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  setMessage(file ? `PDF selecionado: ${file.name}` : "", file ? "success" : "");
});

["boletoBanco", "boletoLinha", "boletoFornecedor", "boletoValor", "boletoVencimento"].forEach((id) => {
  byId(id).addEventListener("input", fillBoletoPreview);
});

byId("fornecedoresTableBody").addEventListener("click", (event) => {
  const row = event.target.closest("[data-fornecedor-id]");

  if (!row) {
    return;
  }

  const record = resolvePessoaById(row.dataset.fornecedorId);
  if (record) {
    fillFornecedorForm(record);
  }
});

byId("pessoasTableBody").addEventListener("click", (event) => {
  const row = event.target.closest("[data-pessoa-id]");

  if (!row) {
    return;
  }

  const record = resolvePessoaById(row.dataset.pessoaId);
  if (record) {
    fillPessoaForm(record);
  }
});

byId("financeiroTableBody").addEventListener("click", (event) => {
  const row = event.target.closest("[data-conta-id]");

  if (!row) {
    return;
  }

  const record = state.contas.find((conta) => Number(conta.contas_receber_id) === Number(row.dataset.contaId));
  if (record) {
    fillFinanceiroForm(record);
  }
});

byId("boletosTableBody").addEventListener("click", (event) => {
  const row = event.target.closest("[data-conta-id]");

  if (!row) {
    return;
  }

  const record = state.contas.find((conta) => Number(conta.contas_receber_id) === Number(row.dataset.contaId));
  if (record) {
    fillFinanceiroForm(record);
    activateView("financeiro");
  }
});

byId("relatoriosTableBody").addEventListener("click", (event) => {
  const printButton = event.target.closest("[data-print-conta-id]");
  const row = event.target.closest("[data-relatorio-conta-id]");
  const contaId = printButton?.dataset.printContaId || row?.dataset.relatorioContaId;

  if (!contaId) {
    return;
  }

  const record = resolveContaById(contaId);
  if (record) {
    fillRelatorioBoleto(record);

    if (printButton) {
      printSelectedBoleto();
    }
  }
});

globalSearch.addEventListener("input", renderTables);

logoutButton.addEventListener("click", () => {
  clearSession();
  window.location.href = "login.html";
});

loadSession()
  .then(loadData)
  .catch((error) => setMessage(error.message, "error"));
