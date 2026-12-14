(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const records = Array.isArray(window.OS_DATA) ? window.OS_DATA : [];
  const statusNames = ["Recebido / Na Fila","Em Análise / Diagnóstico","Aguardando Aprovação","Em Manutenção / Reparo","Testes Finais","Pronto para Retirada"];
  let fullFileText = "";
  const updateSuggestions = {
    recebido: "Seu equipamento foi recebido pela SantoryTec e registrado para atendimento. Vamos iniciar a avaliação conforme a fila de serviço.",
    diagnostico: "A avaliação técnica do equipamento está em andamento. Após concluir os testes, informaremos o diagnóstico e os próximos passos.",
    orcamento: "O orçamento de [valor] foi enviado para sua avaliação. Aguardamos sua aprovação para iniciar o serviço proposto.",
    aprovacao: "Concluímos a avaliação e estamos aguardando sua aprovação do orçamento para iniciar o reparo. Em caso de dúvidas, fale conosco.",
    reparo: "O reparo aprovado foi iniciado. Assim que esta etapa for concluída, realizaremos os testes de funcionamento e atualizaremos o status da OS.",
    peca: "O atendimento depende da chegada de uma peça para continuidade do serviço. Atualizaremos esta OS quando houver uma nova previsão.",
    "peca-recebida": "A peça necessária para o serviço foi recebida. Vamos dar continuidade ao reparo e atualizar você sobre as próximas etapas.",
    testes: "O serviço foi realizado e o equipamento está em testes finais para validar o funcionamento antes da liberação.",
    concluido: "O serviço foi concluído e os testes finais foram realizados. Seu equipamento está pronto para retirada; entre em contato para combinar o atendimento.",
    "sem-falha": "Até o momento, não foi possível reproduzir o defeito relatado. Foram realizados os seguintes testes: [descreva]. O equipamento segue em avaliação.",
    contato: "Precisamos confirmar algumas informações para dar continuidade ao atendimento. Por favor, entre em contato com a SantoryTec."
  };
  const laudoSuggestions = {
    avaliacao: "Avaliação técnica: foram verificados [componentes e procedimentos]. Resultado observado: [descreva o diagnóstico].",
    testes: "Testes realizados: [descreva os testes]. Resultado: [informe o comportamento observado].",
    reparo: "Serviço realizado: [descreva o reparo]. Componentes substituídos, se aplicável: [informe]. Resultado após o serviço: [descreva].",
    manutencao: "Manutenção realizada: [descreva limpeza ou procedimento]. Condição observada após a manutenção: [informe].",
    "sem-falha": "Durante os testes realizados, não foi possível reproduzir o defeito relatado. Testes e condições avaliadas: [descreva].",
    pendente: "Diagnóstico em andamento. Verificações já realizadas: [descreva]. Próxima etapa: [informe o teste ou procedimento previsto].",
    "sem-reparo": "Serviço não realizado. Motivo: [descreva]. Orientação ou próximo passo: [informe, se aplicável]."
  };

  $("year").textContent = new Date().getFullYear();
  populateRecordOptions();
  $("buscarOS").addEventListener("input", () => {
    const selectedId = $("osExistente").value;
    populateRecordOptions(selectedId);
    if (!$("osExistente").value) $("output").hidden = true;
  });

  $("modeloAtualizacao").addEventListener("change", event => {
    insertSuggestion(event, updateSuggestions, "historicoTexto");
  });
  $("modeloLaudo").addEventListener("change", event => {
    insertSuggestion(event, laudoSuggestions, "laudo");
  });
  $("laudo").addEventListener("input", () => updatePlaceholderWarning("laudo", "laudo-placeholder-warning"));
  $("historicoTexto").addEventListener("input", () => updatePlaceholderWarning("historicoTexto", "historico-placeholder-warning"));

  function insertSuggestion(event, suggestions, targetId) {
    const suggestion = suggestions[event.target.value];
    if (!suggestion) return;
    $(targetId).value = suggestion;
    updatePlaceholderWarning(targetId, targetId === "laudo" ? "laudo-placeholder-warning" : "historico-placeholder-warning");
    $(targetId).focus();
    event.target.value = "";
  }

  $("modoOS").addEventListener("change", () => {
    if ($("modoOS").value === "nova") {
      $("os-form").reset();
      $("modoOS").value = "nova";
      $("osExistente").value = "";
    }
    syncMode();
  });
  $("osExistente").addEventListener("change", loadSelectedRecord);
  $("os-form").addEventListener("reset", () => setTimeout(() => {
    syncMode();
    populateRecordOptions();
    updatePlaceholderWarning("laudo", "laudo-placeholder-warning");
    updatePlaceholderWarning("historicoTexto", "historico-placeholder-warning");
  }, 0));
  syncMode();

  $("os-form").addEventListener("submit", event => {
    event.preventDefault();
    const isEdit = $("modoOS").value === "editar";
    const existing = isEdit ? records.find(item => item.id === $("osExistente").value) : null;
    if (isEdit && !existing) {
      alert("Selecione uma OS existente para editar.");
      return;
    }
    const keys = ["id","cliente","equipamento","dataEntrada","previsao","defeitoRelatado","statusAtual","laudo","valor","historicoTexto","whatsappTecnico"];
    const data = Object.fromEntries(keys.map(key => [key, $(key).value.trim()]));
    const pendingLaudo = updatePlaceholderWarning("laudo", "laudo-placeholder-warning");
    const pendingUpdate = updatePlaceholderWarning("historicoTexto", "historico-placeholder-warning");
    if (pendingLaudo.length || pendingUpdate.length) {
      (pendingLaudo.length ? $("laudo") : $("historicoTexto")).focus();
      return;
    }
    data.id = isEdit ? existing.id : (data.id ? data.id.toUpperCase() : nextCode());
    if (!/^OS-[A-Z0-9-]+$/.test(data.id)) {
      alert("Use um código no formato OS-001.");
      return;
    }
    if (!isEdit && records.some(item => String(item.id || "").toUpperCase() === data.id)) {
      alert(`Já existe uma OS com o código ${data.id}. Escolha outro código ou use a opção de edição.`);
      return;
    }

    const date = new Date();
    const stamp = `${String(date.getDate()).padStart(2,"0")}/${String(date.getMonth()+1).padStart(2,"0")}/${date.getFullYear()} ${String(date.getHours()).padStart(2,"0")}:${String(date.getMinutes()).padStart(2,"0")}`;
    const historico = Array.isArray(existing?.historico) ? [...existing.historico] : [];
    if (data.historicoTexto) historico.push({data:stamp,texto:data.historicoTexto,statusAtual:Number(data.statusAtual)});
    const record = {
      ...(existing || {}),
      id: data.id,
      cliente: data.cliente,
      equipamento: data.equipamento,
      dataEntrada: data.dataEntrada || `${String(date.getDate()).padStart(2,"0")}/${String(date.getMonth()+1).padStart(2,"0")}/${date.getFullYear()}`,
      previsao: data.previsao || "A definir",
      defeitoRelatado: data.defeitoRelatado,
      statusAtual: Number(data.statusAtual),
      laudo: data.laudo || "",
      historico: data.historicoTexto ? historico : (existing ? historico : []),
      valor: data.valor || "Em orçamento",
      whatsappTecnico: data.whatsappTecnico.replace(/\D/g,"")
    };
    const code = JSON.stringify(record, null, 2);
    const updatedRecords = isEdit
      ? records.map(item => item.id === record.id ? record : item)
      : [...records, record];
    fullFileText = `/*\n  SANTORYTEC - BASE DE ORDENS DE SERVIÇO\n  Arquivo atualizado pelo gerador de OS.\n*/\nwindow.OS_DATA = ${JSON.stringify(updatedRecords, null, 2)};\n`;
    const url = `${window.location.origin}${window.location.pathname.replace(/admin\.html$/i,"")}?id=${encodeURIComponent(record.id)}`;
    const latest = record.historico[record.historico.length - 1];
    const verb = isEdit ? "atualizada" : "registrada";
    const messageLines = [
      `Olá, ${record.cliente}! Aqui é da SantoryTec. Sua Ordem de Serviço ${record.id} foi ${verb}.`,
      "",
      `Equipamento: ${record.equipamento}`,
      `Status atual: ${statusNames[record.statusAtual-1] || "Em atendimento"}`
    ];
    if (latest?.texto) messageLines.push(`Última atualização: ${latest.texto}`);
    messageLines.push("", `Acompanhe sua OS: ${url}`, "Estamos à disposição.", "SantoryTec");

    $("code-output").value = code;
    $("file-output").value = fullFileText;
    $("output-title").textContent = isEdit ? "Atualização pronta para publicar" : "Nova OS pronta para publicar";
    $("link-output").value = url;
    $("message-output").value = messageLines.join("\n");
    $("output-instructions").innerHTML = isEdit
      ? `Baixe o arquivo completo atualizado e substitua o <code>dados.js</code> no GitHub. O arquivo mantém as demais OS e inclui o novo histórico de <strong>${escapeHtml(record.id)}</strong>. Se preferir, copie apenas o objeto abaixo e substitua o registro com esse código.`
      : `Baixe o arquivo completo atualizado e substitua o <code>dados.js</code> no GitHub. O arquivo mantém as OS existentes e acrescenta <strong>${escapeHtml(record.id)}</strong>. Se preferir, copie apenas o objeto abaixo e adicione ao array.`;
    $("copy-code").textContent = isEdit ? "Copiar objeto atualizado" : "Copiar código";
    $("output").hidden = false;
    $("output").scrollIntoView({behavior:"smooth",block:"start"});
  });

  function populateRecordOptions(selectedId = $("osExistente").value) {
    const select = $("osExistente");
    const query = normalizeText($("buscarOS").value);
    const filtered = records.filter(item => normalizeText([item.id,item.cliente,item.equipamento].join(" ")).includes(query));
    select.innerHTML = '<option value="">Selecione uma OS</option>' + filtered.map(item =>
      `<option value="${escapeHtml(item.id)}">${escapeHtml(item.id)} · ${escapeHtml(item.equipamento || "Equipamento")} · ${escapeHtml(item.cliente || "Cliente")}</option>`
    ).join("");
    if (!filtered.length) select.innerHTML = `<option value="">${records.length ? "Nenhuma OS encontrada" : "Nenhuma OS cadastrada"}</option>`;
    select.value = filtered.some(item => item.id === selectedId) ? selectedId : "";
  }

  function syncMode() {
    const isEdit = $("modoOS").value === "editar";
    $("os-existente-field").hidden = !isEdit;
    $("id").readOnly = isEdit;
    $("generate-button").textContent = isEdit ? "Gerar atualização da OS" : "Gerar código e link";
    if (isEdit) loadSelectedRecord();
  }

  function loadSelectedRecord() {
    const item = records.find(record => record.id === $("osExistente").value);
    if (!item) return;
    $("id").value = item.id || "";
    $("cliente").value = item.cliente || "";
    $("equipamento").value = item.equipamento || "";
    $("dataEntrada").value = item.dataEntrada || "";
    $("previsao").value = item.previsao || "";
    $("defeitoRelatado").value = item.defeitoRelatado || "";
    $("statusAtual").value = String(Math.min(6,Math.max(1,Number(item.statusAtual)||1)));
    $("valor").value = item.valor || "Em orçamento";
    $("laudo").value = item.laudo || "";
    $("historicoTexto").value = "";
    $("modeloAtualizacao").value = "";
    $("modeloLaudo").value = "";
    updatePlaceholderWarning("laudo", "laudo-placeholder-warning");
    updatePlaceholderWarning("historicoTexto", "historico-placeholder-warning");
    $("whatsappTecnico").value = item.whatsappTecnico || "";
    $("output").hidden = true;
  }

  function nextCode() {
    const max = records.reduce((highest, item) => {
      const match = String(item.id || "").match(/^OS-(\d+)$/i);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    return `OS-${String(max+1).padStart(3,"0")}`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }

  function normalizeText(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function updatePlaceholderWarning(fieldId, warningId) {
    const warning = $(warningId);
    const placeholders = [...new Set($(fieldId).value.match(/\[[^\]]+\]/g) || [])];
    warning.hidden = placeholders.length === 0;
    warning.innerHTML = placeholders.length
      ? `<strong>Complete antes de gerar:</strong> ${placeholders.map(item => `<mark>${escapeHtml(item)}</mark>`).join(" ")}`
      : "";
    return placeholders;
  }

  async function copy(id, buttonId) {
    const area = $(id);
    try {
      await navigator.clipboard.writeText(area.value);
    } catch (_) {
      area.select();
      document.execCommand("copy");
    }
    const button = $(buttonId);
    const old = button.textContent;
    button.textContent = "Copiado!";
    setTimeout(() => button.textContent = old, 1600);
  }
  $("copy-code").addEventListener("click", () => copy("code-output","copy-code"));
  $("copy-link").addEventListener("click", () => copy("link-output","copy-link"));
  $("copy-message").addEventListener("click", () => copy("message-output","copy-message"));
  $("download-data").addEventListener("click", () => {
    if (!fullFileText) return;
    const file = new Blob([fullFileText], {type:"text/javascript;charset=utf-8"});
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dados.js";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();
