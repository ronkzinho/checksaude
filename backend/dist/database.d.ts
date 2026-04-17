/**
 * CheckSaúde API - Base de Dados Simulada
 * Tabela pré-definida que simula respostas de um modelo de IA (Gemini/Claude/ChatGPT)
 * para análise de conteúdo de saúde.
 */
export interface AnalysisResult {
    url: string;
    urlPattern: string;
    verdict: "VERDADEIRO" | "SUSPEITO" | "FALSO";
    confidenceScore: number;
    summary: string;
    flags: Flag[];
    sources: Source[];
    recommendation: string;
}
export interface Flag {
    type: "red" | "yellow" | "info";
    location: "titulo" | "conteudo" | "descricao" | "thumbnail" | "tags" | "geral";
    description: string;
    quote?: string;
}
export interface Source {
    name: string;
    url: string;
    what_it_says: string;
}
export interface AnalysisRequest {
    url: string;
    platform: "youtube" | "tiktok" | "instagram" | "facebook" | "website";
    title?: string;
    description?: string;
    transcript?: string;
    thumbnail_text?: string;
    tags?: string[];
    html_content?: string;
}
export declare const PREDEFINED_RESPONSES: AnalysisResult[];
export declare function getGenericAnalysis(url: string, title: string, content: string): AnalysisResult;
//# sourceMappingURL=database.d.ts.map