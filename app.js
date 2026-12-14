(() => {
  "use strict";
  const steps = [
    "Recebido / Na Fila",
    "Em Análise / Diagnóstico",
    "Aguardando Aprovação",
    "Em Manutenção / Reparo",
    "Testes Finais",
    "Pronto para Retirada"
  ];
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  const requestedId = (params.get("id") || "").trim().toUpperCase();
  $("year").textContent = new Date().getFullYear();

  if (!requestedId) {
    $("search-view").hidden = false;
    $("search-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const id = $("os-code").value.trim().toUpperCase();
      if (id) window.location.href = `?id=${encodeURIComponent(id)}`;
    });
    return;
  }

  const records = Array.isArray(window.OS_DATA) ? window.OS_DATA : [];
  const os = records.find(item => String(item.id || "").trim().toUpperCase() === requestedId);
  if (!os) {
    $("not-found").hidden = false;
    return;
  }
  $("result-view").hidden = false;
  const status = Math.min(6, Math.max(1, Number(os.statusAtual) || 1));
  const statusClass = status === 3 ? "wait" : status === 6 ? "" : "neutral";
  const fullHistory = Array.isArray(os.historico) ? os.historico : [];
  const latestUpdate = fullHistory[fullHistory.length - 1];
  const rawForecast = String(os.previsao || "").trim();
  const forecastText = !rawForecast || /^a definir$/i.test(rawForecast) ? "Ainda não definida" : rawForecast;
  const history = [...fullHistory].reverse();
  const phone = String(os.whatsappTecnico || "").replace(/\D/g, "");
  const message = encodeURIComponent(`Olá, SantoryTec! Sou cliente da OS ${os.id}, referente ao ${os.equipamento || "meu equipamento"}. Gostaria de falar sobre o atendimento.`);
  const whatsappUrl = phone ? `https://wa.me/${phone}?text=${message}` : "";

  const timeline = steps.map((name, index) => {
    const number = index + 1;
    const state = number < status ? "done" : number === status ? "current" : "";
    const symbol = number < status ? "✓" : number;
    return `<div class="step ${state}"><div class="step-dot">${symbol}</div><div class="step-name">${name}</div></div>`;
  }).join("");
  const historyHtml = history.length
    ? history.map((entry, index) => {
        const entryStatus = Number(entry.statusAtual);
        const stageName = entryStatus >= 1 && entryStatus <= steps.length ? steps[entryStatus - 1] : "Etapa não informada";
        return `<li class="${index === 0 ? "latest" : ""}"><div class="history-meta"><div class="history-date">${escapeHtml(entry.data || "")}${index === 0 ? '<span class="latest-tag">MAIS RECENTE</span>' : ""}</div><div class="history-stage">${escapeHtml(stageName)}</div></div><div class="history-text">${escapeHtml(entry.texto || "")}</div></li>`;
      }).join("")
    : `<li><div class="history-text">Nenhuma atualização técnica publicada até o momento.</div></li>`;

  $("os-content").innerHTML = `
    <section class="os-hero">
      <div><div class="os-id">${escapeHtml(os.id)}</div><h2>${escapeHtml(os.equipamento || "Equipamento")}</h2><div class="hero-client">Cliente: ${escapeHtml(os.cliente || "—")}</div><div class="hero-updated"><span aria-hidden="true">◷</span><span><strong>Última atualização</strong>${escapeHtml(latestUpdate?.data || "Ainda não há atualizações")}</span></div><div class="hero-forecast"><span aria-hidden="true">▣</span><span><strong>Previsão de entrega</strong>${escapeHtml(forecastText)}</span></div></div>
      <span class="status-pill ${statusClass}">${escapeHtml(steps[status-1])}</span>
    </section>
    <section class="card">
      <div class="section-title"><span class="section-icon">↗</span><h2>Etapas da manutenção</h2></div>
      <div class="timeline-line"><div class="timeline-progress" style="width:${((status-1)/5)*100}%"></div></div>
      <div class="timeline">${timeline}</div>
      <p class="small-note current-step-note">Etapa atual: <strong>${escapeHtml(steps[status-1])}</strong></p>
    </section>
    <section class="card">
      <div class="section-title"><span class="section-icon">▤</span><h2>Detalhes da ordem de serviço</h2></div>
      <div class="details-grid">
        ${detail("Cliente", os.cliente)}
        ${detail("Equipamento", os.equipamento)}
        ${detail("Data de entrada", os.dataEntrada)}
        ${detail("Previsão de entrega", forecastText)}
        ${detail("Defeito relatado", os.defeitoRelatado, true)}
        ${detail("Laudo / observações técnicas", os.laudo || "Aguardando atualização técnica", true)}
      </div>
    </section>
    <section class="card">
      <div class="section-title"><span class="section-icon">◷</span><h2>Histórico de atualizações</h2></div>
      <ul class="history">${historyHtml}</ul>
    </section>
    <section class="card">
      <div class="section-title"><span class="section-icon">R$</span><h2>Orçamento / Valor</h2></div>
      <div class="price-box"><div class="detail-label">Valor informado</div><div class="detail-value">${escapeHtml(os.valor || "Em orçamento")}</div></div>
      ${whatsappUrl ? `<div class="contact-row"><a class="btn btn-green" href="${whatsappUrl}" target="_blank" rel="noopener">Falar com o Técnico no WhatsApp ↗</a></div>` : ""}
    </section>
    <div class="security-note"><span class="lock">▣</span><span><strong>Privacidade do acompanhamento</strong><br>Este endereço é exclusivo para consulta desta OS. As informações exibidas foram disponibilizadas pela assistência técnica.</span></div>`;

  function detail(label, value, normal=false) {
    return `<div><div class="detail-label">${label}</div><div class="detail-value ${normal ? "normal" : ""}">${escapeHtml(value || "—")}</div></div>`;
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
})();
