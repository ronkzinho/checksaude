"use strict";
/**
 * CheckSaúde API - Base de Dados Simulada
 * Tabela pré-definida que simula respostas de um modelo de IA (Gemini/Claude/ChatGPT)
 * para análise de conteúdo de saúde.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PREDEFINED_RESPONSES = void 0;
exports.getGenericAnalysis = getGenericAnalysis;
// ═══════════════════════════════════════════════════
// TABELA PRÉ-DEFINIDA DE RESPOSTAS
// ═══════════════════════════════════════════════════
exports.PREDEFINED_RESPONSES = [
    // ── URL 1: G1 - Porco clonado na USP (VERDADEIRO) ──
    {
        url: "https://g1.globo.com/jornal-nacional/noticia/2026/04/03/primeiro-porco-clonado-no-brasil-nasce-saudavel-em-laboratorio-da-usp.ghtml",
        urlPattern: "porco-clonado|primeiro-porco-clonado",
        verdict: "VERDADEIRO",
        confidenceScore: 92,
        summary: "Esta notícia relata um avanço científico real ocorrido em laboratório da USP. A clonagem animal é uma técnica científica estabelecida e o G1/Jornal Nacional é uma fonte jornalística reconhecida no Brasil. O conteúdo apresenta linguagem factual e cautelosa, sem promessas exageradas.",
        flags: [
            {
                type: "info",
                location: "geral",
                description: "Fonte jornalística reconhecida (G1 / Jornal Nacional)",
            },
            {
                type: "info",
                location: "conteudo",
                description: "Referência a instituição científica credível (USP)",
            },
            {
                type: "info",
                location: "conteudo",
                description: "Linguagem factual e cautelosa, sem sensacionalismo",
            },
        ],
        sources: [
            {
                name: "USP - Universidade de São Paulo",
                url: "https://www.usp.br",
                what_it_says: "A USP é uma das principais universidades de investigação da América Latina, com laboratórios de biotecnologia reconhecidos internacionalmente.",
            },
            {
                name: "Harvard Health Publishing",
                url: "https://www.health.harvard.edu",
                what_it_says: "A clonagem animal é uma técnica científica legítima utilizada em investigação biomédica desde a clonagem da ovelha Dolly em 1996.",
            },
        ],
        recommendation: "Este conteúdo provém de uma fonte jornalística credível e refere-se a investigação científica legítima. Pode ser partilhado com confiança.",
    },
    // ── URL 2: YouTube Shorts - Perder peso rápido (SUSPEITO) ──
    {
        url: "https://www.youtube.com/shorts/lJZpe4aMo0Y",
        urlPattern: "lJZpe4aMo0Y",
        verdict: "SUSPEITO",
        confidenceScore: 89,
        summary: "Este vídeo promete uma perda de peso de 6kg em apenas 2 dias, o que é fisiologicamente impossível de forma saudável. A perda de peso sustentável recomendada por organizações de saúde é de 0,5 a 1 kg por semana. Promessas de emagrecimento rápido são uma das formas mais comuns de desinformação em saúde.",
        flags: [
            {
                type: "red",
                location: "titulo",
                description: "Promessa de perda de peso irrealista e potencialmente perigosa",
                quote: "Como perder PESO RÁPIDO! 6kg em 2 dias!",
            },
            {
                type: "red",
                location: "conteudo",
                description: "Conteúdo do vídeo reforça a promessa irrealista de emagrecimento extremo",
                quote: "Perca 6 kg em 2 dias com essa RECEITA FIT",
            },
            {
                type: "yellow",
                location: "titulo",
                description: "Uso de linguagem sensacionalista e emojis para atrair cliques",
                quote: "PESO RÁPIDO! 🔥",
            },
            {
                type: "yellow",
                location: "tags",
                description: "Tags genéricas de saúde usadas para maximizar alcance",
                quote: "#dieta #nutricionista #emagrecimento",
            },
        ],
        sources: [
            {
                name: "Harvard Health Publishing",
                url: "https://www.health.harvard.edu/topics/diet-and-weight-loss",
                what_it_says: "A perda de peso saudável e sustentável é de 0,5 a 1 kg por semana. Dietas extremas podem causar perda muscular, deficiências nutricionais e efeito rebound.",
            },
            {
                name: "SNS 24 - Serviço Nacional de Saúde",
                url: "https://www.sns24.gov.pt",
                what_it_says: "A alimentação saudável deve ser equilibrada e variada. Dietas restritivas sem acompanhamento profissional podem ser prejudiciais à saúde.",
            },
            {
                name: "DGS - Direção-Geral da Saúde",
                url: "https://www.dgs.pt",
                what_it_says: "O Programa Nacional para a Promoção da Alimentação Saudável recomenda mudanças graduais e sustentáveis nos hábitos alimentares.",
            },
        ],
        recommendation: "Tenha cuidado com este conteúdo. A promessa de perder 6kg em 2 dias não tem base científica e pode ser prejudicial à saúde. Consulte um profissional de saúde antes de seguir qualquer dieta restritiva.",
    },
    // ── URL 3: Udemy - Emagrecer em 20 min (SUSPEITO) ──
    {
        url: "https://www.udemy.com/course/emagrecer-em-20-min/",
        urlPattern: "emagrecer-em-20-min",
        verdict: "SUSPEITO",
        confidenceScore: 72,
        summary: "O título deste curso é enganoso ao sugerir que é possível emagrecer em 20 minutos. Embora o conteúdo real do curso pareça ser um programa de exercícios de 8 semanas com sessões de 20 minutos, o título foi formulado de forma a induzir em erro, criando expectativas irrealistas. O instrutor tem formação em Educação Física, o que dá alguma credibilidade ao conteúdo prático.",
        flags: [
            {
                type: "red",
                location: "titulo",
                description: "Título enganoso que sugere emagrecimento em 20 minutos",
                quote: "Emagrecer em 20 min",
            },
            {
                type: "yellow",
                location: "descricao",
                description: "A descrição revela que são exercícios de 20 min/dia durante 8 semanas, contradizendo o título",
                quote: "exercícios para você realizar em 8 semanas",
            },
            {
                type: "info",
                location: "conteudo",
                description: "O instrutor tem formação em Educação Física e pós-graduação em Fisiologia do Exercício",
            },
        ],
        sources: [
            {
                name: "Harvard Health Publishing",
                url: "https://www.health.harvard.edu/staying-healthy/exercising-to-lose-weight",
                what_it_says: "O exercício físico regular contribui para a perda de peso, mas deve ser combinado com alimentação equilibrada. Resultados sustentáveis requerem semanas a meses de prática consistente.",
            },
            {
                name: "DGS - Direção-Geral da Saúde",
                url: "https://www.dgs.pt",
                what_it_says: "A OMS recomenda pelo menos 150 minutos de atividade física moderada por semana para adultos. Programas de exercício devem ser progressivos e adaptados a cada pessoa.",
            },
        ],
        recommendation: "O título deste curso é enganoso, mas o conteúdo parece ser um programa de exercícios legítimo. Não espere resultados milagrosos — o emagrecimento saudável requer tempo, consistência e acompanhamento profissional.",
    },
    // ── URL 4: SAPO - Cancro do pâncreas (VERDADEIRO) ──
    {
        url: "https://sapo.pt/artigo/cancro-do-pancreas-mariano-barbacid-o-cientista-espanhol-que-conseguiu-eliminar-a-doenca-em-ratos-697f7e734db45ec3bc48951c",
        urlPattern: "cancro-do-pancreas-mariano-barbacid|cancro.*barbacid",
        verdict: "VERDADEIRO",
        confidenceScore: 95,
        summary: "Este artigo relata resultados de um estudo científico publicado na revista PNAS, conduzido por Mariano Barbacid no CNIO (Centro Nacional de Investigações Oncológicas de Espanha). O artigo usa linguagem cautelosa, distingue claramente entre resultados em ratos e potenciais aplicações em humanos, e cita fontes verificáveis. Trata-se de jornalismo científico responsável.",
        flags: [
            {
                type: "info",
                location: "conteudo",
                description: "Estudo publicado em revista científica peer-reviewed (PNAS)",
            },
            {
                type: "info",
                location: "conteudo",
                description: "Investigador reconhecido internacionalmente (Mariano Barbacid, descobriu o primeiro oncogene humano em 1982)",
            },
            {
                type: "info",
                location: "conteudo",
                description: "Linguagem cautelosa: 'não representa ainda uma cura para humanos'",
                quote: "este avanço não representa ainda uma cura para humanos",
            },
            {
                type: "info",
                location: "conteudo",
                description: "Distingue claramente resultados em modelos animais de aplicação clínica",
            },
            {
                type: "info",
                location: "conteudo",
                description: "Menciona necessidade de ensaios clínicos e aprovação regulatória",
            },
        ],
        sources: [
            {
                name: "PNAS - Proceedings of the National Academy of Sciences",
                url: "https://www.pnas.org",
                what_it_says: "Revista científica peer-reviewed de alto impacto, publicada pela Academia Nacional de Ciências dos EUA.",
            },
            {
                name: "Harvard Medical School",
                url: "https://www.health.harvard.edu",
                what_it_says: "O cancro do pâncreas é um dos tumores mais difíceis de tratar, com taxa de sobrevivência a 5 anos inferior a 10%. Novas abordagens terapêuticas combinadas estão em investigação.",
            },
            {
                name: "SNS 24",
                url: "https://www.sns24.gov.pt",
                what_it_says: "Em Portugal, o cancro do pâncreas está entre os tumores mais letais. O diagnóstico precoce e o acompanhamento médico são fundamentais.",
            },
        ],
        recommendation: "Este artigo é fidedigno e baseia-se em investigação científica publicada. Note que os resultados foram obtidos em modelos animais e ainda não foram testados em humanos. Pode ser partilhado com confiança, mantendo esta ressalva.",
    },
];
// ═══════════════════════════════════════════════════
// RESPOSTA GENÉRICA PARA URLs NÃO MAPEADOS
// ═══════════════════════════════════════════════════
function getGenericAnalysis(url, title, content) {
    // Análise heurística simples para URLs não mapeados
    const text = `${title} ${content}`.toLowerCase();
    const redPatterns = [
        "cura milagrosa", "cura definitiva", "cura para o cancro", "cura para o cancer",
        "perder.*kg.*dia", "emagrecer.*rápido", "emagrecer.*rapido",
        "médicos não querem", "medicos nao querem", "a verdade que escondem",
        "big pharma", "vacina.*perigosa", "vacina.*mata",
        "dióxido de cloro", "dioxido de cloro", "mms cura",
        "cura quântica", "cura quantica", "frequência quântica",
    ];
    const yellowPatterns = [
        "remédio caseiro", "remedio caseiro", "tratamento natural",
        "sem efeitos secundários", "sem efeitos secundarios",
        "cientistas descobriram", "estudo comprova",
        "100% natural", "100% eficaz",
        "detox", "desintoxicação", "desintoxicacao",
        "superalimento", "superfood",
    ];
    let redCount = 0;
    let yellowCount = 0;
    const flags = [];
    for (const pattern of redPatterns) {
        const regex = new RegExp(pattern, "gi");
        if (regex.test(text)) {
            redCount++;
            flags.push({
                type: "red",
                location: "geral",
                description: `Expressão de alto risco detetada: "${pattern}"`,
            });
        }
    }
    for (const pattern of yellowPatterns) {
        const regex = new RegExp(pattern, "gi");
        if (regex.test(text)) {
            yellowCount++;
            flags.push({
                type: "yellow",
                location: "geral",
                description: `Expressão de atenção detetada: "${pattern}"`,
            });
        }
    }
    let verdict;
    let confidenceScore;
    let summary;
    let recommendation;
    if (redCount >= 2) {
        verdict = "SUSPEITO";
        confidenceScore = 80;
        summary = `Foram detetados ${redCount} sinais de alto risco e ${yellowCount} sinais de atenção neste conteúdo. Recomendamos cautela.`;
        recommendation = "Este conteúdo contém múltiplos sinais de desinformação. Verifique com fontes oficiais antes de confiar ou partilhar.";
    }
    else if (redCount >= 1 || yellowCount >= 2) {
        verdict = "SUSPEITO";
        confidenceScore = 65;
        summary = `Foram detetados alguns sinais de atenção neste conteúdo. Recomendamos verificação adicional.`;
        recommendation = "Verifique este conteúdo com fontes oficiais como Harvard Health, SNS ou DGS.";
    }
    else {
        verdict = "VERDADEIRO";
        confidenceScore = 50;
        summary = "Não foram detetados sinais evidentes de desinformação, mas a análise automática tem limitações. Mantenha o espírito crítico.";
        recommendation = "Sem sinais evidentes de desinformação, mas verifique sempre com fontes oficiais.";
    }
    return {
        url,
        urlPattern: "",
        verdict,
        confidenceScore,
        summary,
        flags,
        sources: [
            {
                name: "Harvard Health Publishing",
                url: "https://www.health.harvard.edu",
                what_it_says: "Consulte sempre fontes médicas credíveis para validar informação de saúde.",
            },
            {
                name: "SNS 24",
                url: "https://www.sns24.gov.pt",
                what_it_says: "O SNS 24 disponibiliza informação de saúde validada por profissionais.",
            },
            {
                name: "DGS - Direção-Geral da Saúde",
                url: "https://www.dgs.pt",
                what_it_says: "A DGS é a autoridade de saúde pública em Portugal.",
            },
        ],
        recommendation,
    };
}
//# sourceMappingURL=database.js.map