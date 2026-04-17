/**
 * CheckSaúde v2 - Popup Script
 * Lê os resultados da aba ativa (por tabId) e renderiza no popup.
 */

(function () {
  "use strict";

  const contentDiv = document.getElementById("content");

  // Obter a aba ativa e carregar o resultado correspondente
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || tabs.length === 0) {
      renderInactive(null);
      return;
    }

    const tabId = tabs[0].id;
    const key = `checksaude_tab_${tabId}`;

    chrome.storage.local.get(key, (data) => {
      const stored = data[key];

      if (!stored || !stored.result) {
        renderInactive(stored);
        return;
      }

      renderResult(stored.result, stored.url, stored.title, stored.platform);
    });
  });

  function renderInactive(stored) {
    contentDiv.innerHTML = `
      <div class="inactive">
        <div class="inactive-icon">🛡️</div>
        <h2>Página não relacionada com saúde</h2>
        <p>A extensão CheckSaúde só é ativada quando deteta conteúdo relacionado com saúde e bem-estar.</p>
        ${stored ? `<p class="inactive-url">${stored.url || ""}</p>` : ""}
      </div>
    `;
  }

  function getVerdictConfig(verdict) {
    switch (verdict) {
      case "VERDADEIRO":
        return { color: "#43A047", emoji: "🟢", label: "VERDADEIRO", bgLight: "#e8f5e9", icon: "✓" };
      case "SUSPEITO":
        return { color: "#E65100", emoji: "⚠️", label: "SUSPEITO", bgLight: "#fff3e0", icon: "⚠" };
      case "FALSO":
        return { color: "#C62828", emoji: "🚫", label: "FALSO", bgLight: "#ffebee", icon: "✗" };
      default:
        return { color: "#757575", emoji: "⚪", label: "DESCONHECIDO", bgLight: "#f5f5f5", icon: "?" };
    }
  }

  function getPlatformLabel(platform) {
    const labels = {
      youtube: "Vídeo do YouTube",
      tiktok: "Vídeo do TikTok",
      instagram: "Post do Instagram",
      facebook: "Post do Facebook",
      website: "Página web",
    };
    return labels[platform] || "Página web";
  }

  function renderResult(result, url, title, platform) {
    const vc = getVerdictConfig(result.verdict);
    const analysis = result.analysis || result;
    const verdict = analysis.verdict || result.verdict;
    const summary = analysis.summary || result.summary;
    const flags = analysis.flags || result.flags || [];
    const sources = analysis.sources || result.sources || [];
    const recommendation = analysis.recommendation || result.recommendation || "";
    const extractedTitle = result.extractedTitle || analysis.extractedTitle || "";
    const plat = platform || result.platform || analysis.platform || "website";

    let html = "";

    // Grande banner de veredito
    const isSuspect = verdict === "SUSPEITO" || verdict === "FALSO";
    const bannerBg = isSuspect
      ? `linear-gradient(135deg, ${vc.color}, ${verdict === "FALSO" ? "#B71C1C" : "#BF360C"})`
      : `linear-gradient(135deg, ${vc.color}, #2E7D32)`;

    html += `
      <div class="verdict-banner" style="background: ${bannerBg};">
        <div class="verdict-icon">${vc.emoji}</div>
        <div class="verdict-label-big">${vc.label}</div>
        <div class="verdict-platform-big">${getPlatformLabel(plat)}</div>
      </div>
    `;

    // Título do conteúdo
    if (extractedTitle) {
      html += `<div class="content-title">${extractedTitle}</div>`;
    }

    // Resumo
    html += `<div class="summary">${summary}</div>`;

    // Flags
    if (flags.length > 0) {
      const redFlags = flags.filter(f => f.type === "red").length;
      const yellowFlags = flags.filter(f => f.type === "yellow").length;
      const infoFlags = flags.filter(f => f.type === "info").length;

      html += `<div class="section">
        <div class="section-title">
          Sinais detetados
          <span class="flag-counts">`;
      if (redFlags > 0) html += `<span class="count-red">${redFlags} alto risco</span>`;
      if (yellowFlags > 0) html += `<span class="count-yellow">${yellowFlags} atenção</span>`;
      if (infoFlags > 0) html += `<span class="count-info">${infoFlags} info</span>`;
      html += `</span></div>`;

      for (const f of flags) {
        const icon = f.type === "red" ? "🔴" : f.type === "yellow" ? "🟡" : "ℹ️";
        const locationLabel = {
          titulo: "Título", conteudo: "Conteúdo", descricao: "Descrição",
          thumbnail: "Thumbnail", tags: "Tags", geral: "Geral",
        }[f.location] || f.location;

        const cardClass = f.type === "red" ? "flag-red" : f.type === "yellow" ? "flag-yellow" : "flag-info";

        html += `
          <div class="flag-card ${cardClass}">
            <div class="flag-header">
              <span>${icon}</span>
              <span class="flag-location">${locationLabel}</span>
            </div>
            <div class="flag-desc">${f.description}</div>
            ${f.quote ? `<div class="flag-quote">"${f.quote}"</div>` : ""}
          </div>
        `;
      }

      html += `</div>`;
    }

    // Sources
    if (sources.length > 0) {
      html += `<div class="section">
        <div class="section-title" style="color: #1565C0;">📚 Fontes fidedignas</div>`;

      for (const s of sources) {
        html += `
          <div class="source-card">
            <div class="source-name">${s.name}</div>
            <div class="source-text">${s.what_it_says}</div>
            <a href="${s.url}" target="_blank" class="source-link">Ver fonte →</a>
          </div>
        `;
      }

      html += `</div>`;
    }

    // Recommendation
    if (recommendation) {
      html += `
        <div class="recommendation">
          <div class="section-title">💡 Recomendação</div>
          <p>${recommendation}</p>
        </div>
      `;
    }

    contentDiv.innerHTML = html;
  }
})();
