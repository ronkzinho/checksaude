/**
 * CheckSaúde v2 - Content Script
 * 
 * Fluxo:
 * 1. Deteta se a página contém conteúdo de saúde (via keywords)
 * 2. Identifica a plataforma (YouTube, TikTok, Instagram, Facebook, ou website genérico)
 * 3. Extrai dados relevantes (vídeo: título, descrição, transcrição, tags, thumbnail; site: HTML)
 * 4. Envia para a API via background service worker
 * 5. Mostra resultado ao utilizador (semáforo + painel)
 * 6. Monitoriza mudanças de conteúdo (MutationObserver + mensagens do background)
 */

(function () {
  "use strict";

  // ── Estado ──
  let currentUrl = window.location.href;
  let isAnalyzing = false;
  let lastAnalysisUrl = "";
  let analysisTimeout = null;

  // ── Configuração ──
  const CONFIG = {
    MIN_HEALTH_TERMS: 2,
    MAX_TEXT_LENGTH: 50000,
    DEBOUNCE_MS: 2000,
    MUTATION_DEBOUNCE_MS: 3000,
  };

  // ═══════════════════════════════════════════════════
  // UTILITÁRIOS
  // ═══════════════════════════════════════════════════

  function normalizeText(text) {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getPageText() {
    const body = document.body;
    if (!body) return "";
    const clone = body.cloneNode(true);
    clone.querySelectorAll("script, style, noscript, iframe, svg").forEach((el) => el.remove());
    let text = clone.innerText || clone.textContent || "";
    if (text.length > CONFIG.MAX_TEXT_LENGTH) text = text.substring(0, CONFIG.MAX_TEXT_LENGTH);
    return text;
  }

  function countKeywordMatches(normalizedText, termsList) {
    let count = 0;
    for (const term of termsList) {
      const nt = normalizeText(term);
      if (nt.length < 2) continue;
      const escaped = nt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp("(?:^|\\s|[^a-z0-9])" + escaped + "(?:$|\\s|[^a-z0-9])", "gi");
      if (regex.test(normalizedText)) count++;
    }
    return count;
  }

  // ═══════════════════════════════════════════════════
  // DETEÇÃO DE PLATAFORMA
  // ═══════════════════════════════════════════════════

  function detectPlatform() {
    const hostname = window.location.hostname.toLowerCase();
    const url = window.location.href;

    if (hostname.includes("youtube.com") || hostname.includes("youtu.be")) {
      return "youtube";
    }
    if (hostname.includes("tiktok.com")) {
      return "tiktok";
    }
    if (hostname.includes("instagram.com")) {
      return "instagram";
    }
    if (hostname.includes("facebook.com") || hostname.includes("fb.com") || hostname.includes("fb.watch")) {
      return "facebook";
    }
    return "website";
  }

  // ═══════════════════════════════════════════════════
  // EXTRAÇÃO DE DADOS POR PLATAFORMA
  // ═══════════════════════════════════════════════════

  function extractYouTubeData() {
    const data = {
      title: "",
      description: "",
      transcript: "",
      thumbnail_text: "",
      tags: [],
      channel: "",
    };

    // Título
    const titleEl =
      document.querySelector("h1.ytd-watch-metadata yt-formatted-string") ||
      document.querySelector("h1.ytd-watch-metadata") ||
      document.querySelector("yt-shorts-video-title-view-model") ||
      document.querySelector("#title h1") ||
      document.querySelector("title");

    if (titleEl) data.title = titleEl.textContent.trim();

    // Descrição
    const descEl =
      document.querySelector("#description-inline-expander yt-attributed-string") ||
      document.querySelector("#description yt-attributed-string") ||
      document.querySelector("ytd-text-inline-expander");

    if (descEl) data.description = descEl.textContent.trim();

    // Canal
    const channelEl =
      document.querySelector("#channel-name a") ||
      document.querySelector("ytd-channel-name a") ||
      document.querySelector("[itemprop='author'] link[itemprop='name']");

    if (channelEl) data.channel = channelEl.textContent?.trim() || channelEl.getAttribute("content") || "";

    // Tags (dos hashtags no título ou descrição)
    const hashtagEls = document.querySelectorAll("a[href*='/hashtag/']");
    hashtagEls.forEach((el) => {
      const tag = el.textContent.trim();
      if (tag && !data.tags.includes(tag)) data.tags.push(tag);
    });

    // Meta tags
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords) {
      const keywords = metaKeywords.getAttribute("content") || "";
      keywords.split(",").forEach((k) => {
        const tag = k.trim();
        if (tag && !data.tags.includes(tag)) data.tags.push(tag);
      });
    }

    // Transcrição (texto visível no vídeo, se disponível)
    const captionEls = document.querySelectorAll(".ytp-caption-segment");
    if (captionEls.length > 0) {
      data.transcript = Array.from(captionEls).map((el) => el.textContent).join(" ");
    }

    // Thumbnail text (do overlay do vídeo)
    const overlayText = document.querySelector(".ytp-videowall-still-info-content");
    if (overlayText) data.thumbnail_text = overlayText.textContent.trim();

    return data;
  }

  function extractTikTokData() {
    const data = { title: "", description: "", transcript: "", tags: [], channel: "" };

    const titleEl = document.querySelector("[data-e2e='browse-video-desc']") ||
      document.querySelector(".tiktok-j2a19r-SpanText") ||
      document.querySelector("title");
    if (titleEl) data.title = titleEl.textContent.trim();

    const channelEl = document.querySelector("[data-e2e='browse-username']") ||
      document.querySelector("h3[data-e2e='video-author-uniqueid']");
    if (channelEl) data.channel = channelEl.textContent.trim();

    document.querySelectorAll("a[href*='/tag/']").forEach((el) => {
      const tag = el.textContent.trim();
      if (tag && !data.tags.includes(tag)) data.tags.push(tag);
    });

    return data;
  }

  function extractInstagramData() {
    const data = { title: "", description: "", transcript: "", tags: [], channel: "" };

    const captionEl = document.querySelector("h1._ap3a") ||
      document.querySelector("div._a9zs span") ||
      document.querySelector("title");
    if (captionEl) {
      data.title = captionEl.textContent.trim();
      data.description = data.title;
    }

    const usernameEl = document.querySelector("a._acan._acao._acat._acaw") ||
      document.querySelector("header a");
    if (usernameEl) data.channel = usernameEl.textContent.trim();

    const text = data.title + " " + data.description;
    const hashtagRegex = /#[\w\u00C0-\u024F]+/g;
    const matches = text.match(hashtagRegex);
    if (matches) data.tags = [...new Set(matches)];

    return data;
  }

  function extractFacebookData() {
    const data = { title: "", description: "", transcript: "", tags: [], channel: "" };

    const postEl = document.querySelector("[data-ad-preview='message']") ||
      document.querySelector("div[dir='auto'][style]") ||
      document.querySelector("title");
    if (postEl) {
      data.title = postEl.textContent.trim();
      data.description = data.title;
    }

    return data;
  }

  function extractWebsiteData() {
    const data = {
      title: document.title || "",
      description: "",
      html_content: "",
    };

    // Meta description
    const metaDesc = document.querySelector('meta[name="description"]') ||
      document.querySelector('meta[property="og:description"]');
    if (metaDesc) data.description = metaDesc.getAttribute("content") || "";

    // Conteúdo HTML principal (texto limpo)
    data.html_content = getPageText();

    return data;
  }

  // ═══════════════════════════════════════════════════
  // VERIFICAÇÃO DE SAÚDE (KEYWORDS)
  // ═══════════════════════════════════════════════════

  function isHealthContent(text) {
    const normalizedText = normalizeText(text);
    const healthCount = countKeywordMatches(normalizedText, CHECKSAUDE_KEYWORDS.health_terms);
    return healthCount >= CONFIG.MIN_HEALTH_TERMS;
  }

  // ═══════════════════════════════════════════════════
  // COMUNICAÇÃO COM A API (VIA BACKGROUND)
  // ═══════════════════════════════════════════════════

  function sendToAPI(payload) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { type: "ANALYZE_CONTENT", payload: payload },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          if (response && response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response?.error || "Erro desconhecido"));
          }
        }
      );
    });
  }

  // ═══════════════════════════════════════════════════
  // ANÁLISE PRINCIPAL
  // ═══════════════════════════════════════════════════

  async function runAnalysis() {
    const url = window.location.href;

    // Evitar análises duplicadas
    if (isAnalyzing || url === lastAnalysisUrl) return;
    isAnalyzing = true;

    try {
      // 1. Detetar plataforma
      const platform = detectPlatform();

      // 2. Extrair dados conforme a plataforma
      let extractedData;
      if (platform === "youtube") {
        extractedData = extractYouTubeData();
      } else if (platform === "tiktok") {
        extractedData = extractTikTokData();
      } else if (platform === "instagram") {
        extractedData = extractInstagramData();
      } else if (platform === "facebook") {
        extractedData = extractFacebookData();
      } else {
        extractedData = extractWebsiteData();
      }

      // 3. Verificar se é conteúdo de saúde
      const textToCheck = [
        extractedData.title || "",
        extractedData.description || "",
        extractedData.transcript || "",
        extractedData.html_content || "",
        (extractedData.tags || []).join(" "),
      ].join(" ");

      if (!isHealthContent(textToCheck)) {
        // Não é conteúdo de saúde — extensão fica invisível
        clearUI();
        saveResult(null);
        isAnalyzing = false;
        return;
      }

      // 4. Construir payload para a API
      const payload = {
        url: url,
        platform: platform,
        title: extractedData.title || undefined,
        description: extractedData.description || undefined,
        transcript: extractedData.transcript || undefined,
        thumbnail_text: extractedData.thumbnail_text || undefined,
        tags: extractedData.tags || undefined,
        html_content: extractedData.html_content || undefined,
      };

      // 5. Enviar para a API
      showLoadingState();
      const apiResponse = await sendToAPI(payload);

      // 6. Processar resultado
      if (apiResponse && apiResponse.analysis) {
        const analysis = apiResponse.analysis;
        const result = {
          verdict: analysis.verdict,
          summary: analysis.summary,
          flags: analysis.flags,
          sources: analysis.sources,
          recommendation: analysis.recommendation,
          platform: platform,
          extractedTitle: extractedData.title || document.title,
        };

        displayResult(result);
        saveResult(result);
        lastAnalysisUrl = url;
      }
    } catch (error) {
      console.error("[CheckSaúde] Erro na análise:", error);
      showErrorState(error.message);
    } finally {
      isAnalyzing = false;
    }
  }

  // ═══════════════════════════════════════════════════
  // INTERFACE VISUAL
  // ═══════════════════════════════════════════════════

  function getVerdictConfig(verdict) {
    switch (verdict) {
      case "VERDADEIRO":
        return { color: "#43A047", emoji: "🟢", label: "VERDADEIRO", bgLight: "#e8f5e9" };
      case "SUSPEITO":
        return { color: "#FFA000", emoji: "🟡", label: "SUSPEITO", bgLight: "#fff3e0" };
      case "FALSO":
        return { color: "#E53935", emoji: "🔴", label: "FALSO", bgLight: "#ffebee" };
      default:
        return { color: "#757575", emoji: "⚪", label: "DESCONHECIDO", bgLight: "#f5f5f5" };
    }
  }

  function clearUI() {
    const badge = document.getElementById("checksaude-badge");
    const banner = document.getElementById("checksaude-banner");
    const panel = document.getElementById("checksaude-panel");
    if (badge) badge.remove();
    if (banner) banner.remove();
    if (panel) panel.remove();
    document.body.style.marginTop = "";
  }

  function showLoadingState() {
    clearUI();
    const badge = document.createElement("div");
    badge.id = "checksaude-badge";
    badge.innerHTML = `
      <div class="checksaude-badge-circle" style="background-color: #1565C0;">
        <span class="checksaude-badge-icon checksaude-spin">⟳</span>
      </div>
    `;
    document.body.appendChild(badge);
  }

  function showErrorState(msg) {
    clearUI();
    const badge = document.createElement("div");
    badge.id = "checksaude-badge";
    badge.innerHTML = `
      <div class="checksaude-badge-circle" style="background-color: #757575;">
        <span class="checksaude-badge-icon">!</span>
      </div>
    `;
    badge.title = "CheckSaúde: Erro na análise - " + msg;
    document.body.appendChild(badge);
  }

  function displayResult(result) {
    clearUI();
    const vc = getVerdictConfig(result.verdict);

    // Badge flutuante
    const badge = document.createElement("div");
    badge.id = "checksaude-badge";
    badge.innerHTML = `
      <div class="checksaude-badge-circle" style="background-color: ${vc.color};">
        <span class="checksaude-badge-icon">+</span>
      </div>
    `;
    badge.addEventListener("click", () => togglePanel(result));
    document.body.appendChild(badge);

    // Banner de topo (só para SUSPEITO e FALSO)
    if (result.verdict !== "VERDADEIRO") {
      createTopBanner(result, vc);
    }
  }

  function createTopBanner(result, vc) {
    const banner = document.createElement("div");
    banner.id = "checksaude-banner";
    banner.className = result.verdict === "FALSO" ? "checksaude-banner-red" : "checksaude-banner-yellow";

    const flagCount = result.flags ? result.flags.filter((f) => f.type === "red").length : 0;
    const yellowCount = result.flags ? result.flags.filter((f) => f.type === "yellow").length : 0;

    let alertTitle = "";
    let alertSubtitle = "";
    if (result.verdict === "FALSO") {
      alertTitle = "ATENÇÃO: Esta informação pode ser FALSA";
      alertSubtitle = "Não partilhe este conteúdo com a sua família ou amigos.";
    } else {
      alertTitle = "CUIDADO: Este conteúdo é SUSPEITO";
      alertSubtitle = "Verifique esta informação antes de acreditar ou partilhar.";
    }

    let flagsLine = "";
    if (flagCount > 0) flagsLine += `<span class='checksaude-banner-flag-red'>${flagCount} sinal(is) de alto risco</span>`;
    if (yellowCount > 0) flagsLine += `<span class='checksaude-banner-flag-yellow'>${yellowCount} sinal(is) de atenção</span>`;

    banner.innerHTML = `
      <div class="checksaude-banner-main">
        <div class="checksaude-banner-icon-area">
          <span class="checksaude-banner-big-icon">${result.verdict === "FALSO" ? "🚫" : "⚠️"}</span>
        </div>
        <div class="checksaude-banner-text-area">
          <div class="checksaude-banner-title">${alertTitle}</div>
          <div class="checksaude-banner-subtitle">${alertSubtitle}</div>
          <div class="checksaude-banner-summary">${result.summary}</div>
          <div class="checksaude-banner-flags-line">${flagsLine}</div>
        </div>
        <div class="checksaude-banner-actions">
          <button class="checksaude-banner-btn-big" id="checksaude-banner-details">Ver detalhes</button>
          <button class="checksaude-banner-dismiss-big" id="checksaude-banner-dismiss">Fechar ✕</button>
        </div>
      </div>
    `;

    document.body.prepend(banner);
    // Esperar render para medir altura
    requestAnimationFrame(() => {
      document.body.style.marginTop = banner.offsetHeight + "px";
    });

    document.getElementById("checksaude-banner-dismiss").addEventListener("click", () => {
      banner.remove();
      document.body.style.marginTop = "";
    });

    document.getElementById("checksaude-banner-details").addEventListener("click", () => {
      togglePanel(result);
    });
  }

  function togglePanel(result) {
    const existing = document.getElementById("checksaude-panel");
    if (existing) {
      existing.remove();
      return;
    }
    createPanel(result);
  }

  function createPanel(result) {
    const vc = getVerdictConfig(result.verdict);
    const panel = document.createElement("div");
    panel.id = "checksaude-panel";

    // Flags HTML
    let flagsHTML = "";
    if (result.flags && result.flags.length > 0) {
      const flagItems = result.flags
        .map((f) => {
          const icon = f.type === "red" ? "🔴" : f.type === "yellow" ? "🟡" : "ℹ️";
          const locationLabel = {
            titulo: "Título",
            conteudo: "Conteúdo",
            descricao: "Descrição",
            thumbnail: "Thumbnail",
            tags: "Tags",
            geral: "Geral",
          }[f.location] || f.location;

          return `
            <div class="checksaude-flag-card ${f.type === 'red' ? 'checksaude-flag-red' : f.type === 'yellow' ? 'checksaude-flag-yellow' : 'checksaude-flag-info'}">
              <div class="checksaude-flag-header">
                <span>${icon}</span>
                <span class="checksaude-flag-location">${locationLabel}</span>
              </div>
              <div class="checksaude-flag-desc">${f.description}</div>
              ${f.quote ? `<div class="checksaude-flag-quote">"${f.quote}"</div>` : ""}
            </div>
          `;
        })
        .join("");

      flagsHTML = `
        <div class="checksaude-panel-section">
          <h4 class="checksaude-section-title">Sinais detetados (${result.flags.length})</h4>
          ${flagItems}
        </div>
      `;
    }

    // Sources HTML
    let sourcesHTML = "";
    if (result.sources && result.sources.length > 0) {
      const sourceItems = result.sources
        .map(
          (s) => `
          <div class="checksaude-fact-card">
            <div class="checksaude-fact-topic">${s.name}</div>
            <div class="checksaude-fact-text">${s.what_it_says}</div>
            <a href="${s.url}" target="_blank" rel="noopener" class="checksaude-fact-link">Ver fonte</a>
          </div>
        `
        )
        .join("");

      sourcesHTML = `
        <div class="checksaude-panel-section">
          <h4 class="checksaude-section-title" style="color: #1565C0;">📚 O que dizem as fontes fidedignas</h4>
          ${sourceItems}
        </div>
      `;
    }

    panel.innerHTML = `
      <div class="checksaude-panel-inner">
        <div class="checksaude-panel-header" style="background-color: ${vc.color};">
          <span class="checksaude-panel-title">CheckSaúde ${vc.emoji} ${vc.label}</span>
          <button class="checksaude-panel-close" id="checksaude-close">&times;</button>
        </div>
        <div class="checksaude-panel-body">
          <div class="checksaude-verdict-bar" style="background: ${vc.bgLight}; border-left: 4px solid ${vc.color};">
            <div class="checksaude-verdict-text">
              <strong style="color: ${vc.color}; font-size: 18px;">${vc.emoji} ${vc.label}</strong>
              <p style="margin: 4px 0 0; font-size: 12px; color: #555;">${result.platform === "youtube" ? "Vídeo do YouTube" : result.platform === "tiktok" ? "Vídeo do TikTok" : result.platform === "instagram" ? "Post do Instagram" : result.platform === "facebook" ? "Post do Facebook" : "Página web"}</p>
            </div>
          </div>

          <p class="checksaude-panel-message">${result.summary}</p>

          ${flagsHTML}
          ${sourcesHTML}

          <div class="checksaude-recommendation">
            <h4 class="checksaude-section-title" style="color: #333;">💡 Recomendação</h4>
            <p>${result.recommendation}</p>
          </div>

          <div class="checksaude-panel-footer">
            <p class="checksaude-footer-text">
              <strong>Verifique sempre em fontes oficiais:</strong><br>
              <a href="https://www.health.harvard.edu" target="_blank" rel="noopener">Harvard Health</a> · 
              <a href="https://www.sns24.gov.pt" target="_blank" rel="noopener">SNS 24</a> · 
              <a href="https://www.dgs.pt" target="_blank" rel="noopener">DGS</a>
            </p>
            <p class="checksaude-privacy-note">
              🔒 Análise 100% local · Sem envio de dados pessoais
            </p>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    document.getElementById("checksaude-close").addEventListener("click", () => panel.remove());
    panel.addEventListener("click", (e) => {
      if (e.target === panel) panel.remove();
    });
  }

  // ── Guardar resultado para o popup (via background, por tabId) ──
  function saveResult(result) {
    const data = {
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      platform: detectPlatform(),
      result: result,
    };
    // Enviar ao background para guardar por tabId
    chrome.runtime.sendMessage(
      { type: "SAVE_TAB_RESULT", payload: data },
      () => { if (chrome.runtime.lastError) {} }
    );
  }

  // ═══════════════════════════════════════════════════
  // MONITORIZAÇÃO DE MUDANÇAS
  // ═══════════════════════════════════════════════════

  // MutationObserver para detetar mudanças dinâmicas no DOM
  let mutationTimer = null;
  const observer = new MutationObserver((mutations) => {
    // Verificar se o URL mudou (SPA navigation)
    if (window.location.href !== currentUrl) {
      currentUrl = window.location.href;
      lastAnalysisUrl = ""; // Reset para permitir nova análise

      // Debounce para esperar que o conteúdo carregue
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(() => {
        runAnalysis();
      }, CONFIG.MUTATION_DEBOUNCE_MS);
      return;
    }

    // Verificar se houve mudanças significativas no conteúdo
    let significantChange = false;
    for (const mutation of mutations) {
      if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node;
            // Ignorar elementos da extensão
            if (el.id && el.id.startsWith("checksaude")) continue;
            // Verificar se é um elemento significativo
            if (el.tagName === "ARTICLE" || el.tagName === "MAIN" ||
                el.classList?.contains("ytd-watch-metadata") ||
                el.id === "content" || el.id === "primary") {
              significantChange = true;
              break;
            }
          }
        }
      }
      if (significantChange) break;
    }

    if (significantChange && !isAnalyzing) {
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(() => {
        lastAnalysisUrl = ""; // Reset
        runAnalysis();
      }, CONFIG.MUTATION_DEBOUNCE_MS);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // ── Listener para mensagens do background (navegação) ──
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "URL_CHANGED" || message.type === "PAGE_LOADED") {
      if (message.url !== lastAnalysisUrl) {
        currentUrl = message.url;
        lastAnalysisUrl = "";

        clearTimeout(analysisTimeout);
        analysisTimeout = setTimeout(() => {
          runAnalysis();
        }, CONFIG.DEBOUNCE_MS);
      }
    }
  });

  // ═══════════════════════════════════════════════════
  // INICIALIZAÇÃO
  // ═══════════════════════════════════════════════════

  function init() {
    setTimeout(() => {
      runAnalysis();
    }, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
