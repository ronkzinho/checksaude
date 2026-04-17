"use strict";
/**
 * CheckSaúde API - Servidor
 * API simulada que analisa conteúdo de saúde e retorna veredito.
 * Simula o comportamento de um modelo de IA (Gemini/Claude/ChatGPT).
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const database_1 = require("./database");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
// ── Middleware ──
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: "5mb" }));
// ── Logging middleware ──
app.use((req, _res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path}`);
    next();
});
// ═══════════════════════════════════════════════════
// ENDPOINTS
// ═══════════════════════════════════════════════════
/**
 * POST /api/analyze
 * Recebe conteúdo de uma página e retorna análise de saúde.
 */
app.post("/api/analyze", (req, res) => {
    const body = req.body;
    if (!body.url) {
        res.status(400).json({
            error: "URL é obrigatório",
            message: "O campo 'url' deve ser fornecido no corpo do pedido.",
        });
        return;
    }
    console.log(`[ANALYZE] URL: ${body.url}`);
    console.log(`[ANALYZE] Platform: ${body.platform}`);
    console.log(`[ANALYZE] Title: ${body.title || "N/A"}`);
    // 1. Procurar na tabela pré-definida
    let result;
    for (const entry of database_1.PREDEFINED_RESPONSES) {
        // Match exato por URL
        if (body.url === entry.url || body.url.startsWith(entry.url)) {
            result = entry;
            break;
        }
        // Match por padrão regex na URL
        if (entry.urlPattern) {
            const regex = new RegExp(entry.urlPattern, "i");
            if (regex.test(body.url)) {
                result = entry;
                break;
            }
        }
    }
    // 2. Se não encontrou na tabela, usar análise heurística genérica
    if (!result) {
        const content = body.html_content || body.transcript || body.description || "";
        result = (0, database_1.getGenericAnalysis)(body.url, body.title || "", content);
        console.log(`[ANALYZE] Usando análise genérica para URL não mapeado`);
    }
    else {
        console.log(`[ANALYZE] Encontrado na tabela pré-definida: ${result.verdict}`);
    }
    // 3. Simular delay de processamento (como se fosse uma chamada real à IA)
    const delay = Math.floor(Math.random() * 500) + 300;
    setTimeout(() => {
        res.json({
            success: true,
            timestamp: new Date().toISOString(),
            analysis: {
                url: body.url,
                platform: body.platform,
                verdict: result.verdict,
                confidence_score: result.confidenceScore,
                summary: result.summary,
                flags: result.flags,
                sources: result.sources,
                recommendation: result.recommendation,
            },
        });
    }, delay);
});
/**
 * GET /api/health
 * Health check endpoint.
 */
app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        service: "CheckSaúde API",
        version: "1.0.0",
        description: "API simulada de análise de conteúdo de saúde",
        endpoints: [
            { method: "POST", path: "/api/analyze", description: "Analisa conteúdo de saúde" },
            { method: "GET", path: "/api/health", description: "Health check" },
            { method: "GET", path: "/api/database", description: "Lista URLs na base de dados" },
        ],
    });
});
/**
 * GET /api/database
 * Lista todos os URLs na tabela pré-definida (para debug/demo).
 */
app.get("/api/database", (_req, res) => {
    const entries = database_1.PREDEFINED_RESPONSES.map((entry) => ({
        url: entry.url,
        verdict: entry.verdict,
        confidence_score: entry.confidenceScore,
        summary: entry.summary.substring(0, 100) + "...",
    }));
    res.json({
        total: entries.length,
        entries,
    });
});
// ── Iniciar servidor ──
app.listen(PORT, () => {
    console.log(`\n╔══════════════════════════════════════════╗`);
    console.log(`║     CheckSaúde API - Servidor Ativo      ║`);
    console.log(`║                                          ║`);
    console.log(`║  URL: http://localhost:${PORT}              ║`);
    console.log(`║  Endpoints:                              ║`);
    console.log(`║    POST /api/analyze                     ║`);
    console.log(`║    GET  /api/health                      ║`);
    console.log(`║    GET  /api/database                    ║`);
    console.log(`║                                          ║`);
    console.log(`║  URLs na base de dados: ${database_1.PREDEFINED_RESPONSES.length}                ║`);
    console.log(`╚══════════════════════════════════════════╝\n`);
});
exports.default = app;
//# sourceMappingURL=server.js.map