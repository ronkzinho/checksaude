/**
 * CheckSaúde - Background Service Worker
 * Recebe dados do content script, envia para a API e devolve o resultado.
 * Guarda resultados por tabId para que o popup mostre sempre os dados da aba ativa.
 */

const API_BASE_URL = "http://localhost:3000";

// ── Listener para mensagens do content script ──
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "ANALYZE_CONTENT") {
    analyzeContent(message.payload)
      .then((result) => {
        // Guardar resultado associado ao tabId
        if (sender.tab && sender.tab.id) {
          saveTabResult(sender.tab.id, {
            url: message.payload.url,
            title: message.payload.title || "",
            platform: message.payload.platform,
            result: result,
            timestamp: new Date().toISOString(),
          });
        }
        sendResponse({ success: true, data: result });
      })
      .catch((error) => {
        console.error("[CheckSaúde BG] Erro na análise:", error);
        sendResponse({ success: false, error: error.message });
      });

    return true;
  }

  // Content script a guardar resultado (para quando não passa pela API, ex: não é saúde)
  if (message.type === "SAVE_TAB_RESULT") {
    if (sender.tab && sender.tab.id) {
      saveTabResult(sender.tab.id, message.payload);
    }
    sendResponse({ success: true });
    return false;
  }
});

// ── Função de análise via API ──
async function analyzeContent(payload) {
  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`API respondeu com status ${response.status}`);
  }

  const data = await response.json();
  return data;
}

// ── Guardar resultado por tabId ──
function saveTabResult(tabId, data) {
  const key = `checksaude_tab_${tabId}`;
  chrome.storage.local.set({ [key]: data });
  // Também guardar qual é a aba ativa para o popup
  chrome.storage.local.set({ checksaude_active_tab: tabId });
}

// ── Quando a aba ativa muda, atualizar a referência da aba ativa ──
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.storage.local.set({ checksaude_active_tab: activeInfo.tabId });
});

// ── Quando uma aba é fechada, limpar os dados ──
chrome.tabs.onRemoved.addListener((tabId) => {
  const key = `checksaude_tab_${tabId}`;
  chrome.storage.local.remove(key);
});

// ── Listener para navegação (detetar mudanças de página) ──
chrome.webNavigation.onCompleted.addListener((details) => {
  if (details.frameId !== 0) return;

  chrome.tabs.sendMessage(details.tabId, {
    type: "PAGE_LOADED",
    url: details.url,
  }).catch(() => {});
});

// ── Listener para mudanças de URL via History API (SPA como YouTube) ──
chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.frameId !== 0) return;

  chrome.tabs.sendMessage(details.tabId, {
    type: "URL_CHANGED",
    url: details.url,
  }).catch(() => {});
});

// ── Quando a janela volta ao foco ──
chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;

  chrome.tabs.query({ active: true, windowId: windowId }, (tabs) => {
    if (chrome.runtime.lastError || !tabs || tabs.length === 0) return;
    const tab = tabs[0];
    if (!tab.id) return;
    chrome.storage.local.set({ checksaude_active_tab: tab.id });
  });
});

console.log("[CheckSaúde BG] Background service worker ativo");
