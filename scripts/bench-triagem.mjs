#!/usr/bin/env node
// Benchmark do refino por IA da triagem de conflito de interesses.
//
// Exercita EXATAMENTE o código de produção (src/lib/ai-triage-core.ts:
// mesmos prompts, JSON Schema, snippets, parse estrito e dupla confirmação)
// contra o Ollama local, com o dataset de scripts/bench-cases.mjs.
//
// Uso:
//   node scripts/bench-triagem.mjs              # todos os modelos + concorrência nos 2 melhores
//   node scripts/bench-triagem.mjs qwen3.5:4b   # só um modelo (mescla no JSON de resultados)
//   node scripts/bench-triagem.mjs qwen3.5:4b --conc  # um modelo, incluindo concorrência
//
// Saídas: scripts/bench-results.json (dados crus, mesclável entre execuções)
//         docs/bench-triagem.md      (relatório em Markdown)

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CASES } from "./bench-cases.mjs";
import {
  extractSnippetsForTerms,
  evaluateConflictWithDoubleCheck,
} from "../src/lib/ai-triage-core.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RESULTS_PATH = join(ROOT, "scripts", "bench-results.json");
const REPORT_PATH = join(ROOT, "docs", "bench-triagem.md");
const OLLAMA_URL = process.env.OLLAMA_URL?.trim() || "http://localhost:11434";

const ALL_MODELS = ["qwen3.5:2b", "qwen3.5:4b", "qwen3.5:9b", "llama3.1:8b"];
const CONC_LEVELS = [1, 2, 4, 8];

// ---------------------------------------------------------------- utilidades

function percentile(sorted, p) {
  if (sorted.length === 0) return NaN;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function stats(msArr) {
  const s = [...msArr].sort((a, b) => a - b);
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  return {
    p50: percentile(s, 0.5),
    p95: percentile(s, 0.95),
    mean,
    min: s[0],
    max: s[s.length - 1],
  };
}

const fmtMs = (ms) => (ms >= 10_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);

async function ollamaInfo() {
  const [verRes, tagsRes] = await Promise.all([
    fetch(`${OLLAMA_URL}/api/version`),
    fetch(`${OLLAMA_URL}/api/tags`),
  ]);
  const version = (await verRes.json()).version;
  const tags = (await tagsRes.json()).models;
  const byName = {};
  for (const m of tags) {
    byName[m.name] = {
      params: m.details?.parameter_size,
      quant: m.details?.quantization_level,
    };
  }
  return { version, byName };
}

// Descarrega o modelo da RAM para o próximo medir cold start de verdade e não
// disputar memória com o anterior.
async function unloadModel(model) {
  try {
    await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, keep_alive: 0 }),
    });
  } catch {
    /* melhor esforço */
  }
}

// ------------------------------------------------------------ execução de caso

// Roda um caso pelo caminho de produção: snippets + dupla confirmação.
async function runCase(model, kase) {
  process.env.OLLAMA_TRIAGE_MODEL = model;
  const snippet = extractSnippetsForTerms(kase.text, kase.terms);
  const t0 = performance.now();
  const outcome = await evaluateConflictWithDoubleCheck({
    reportText: snippet,
    member: kase.member,
    matchedTerms: kase.terms,
  });
  const ms = performance.now() - t0;
  return {
    id: kase.id,
    categoria: kase.categoria,
    esperado: kase.esperado,
    liberar: outcome.liberar,
    veredito: outcome.veredito,
    motivo: outcome.motivo.slice(0, 160),
    correto: outcome.liberar === kase.esperado,
    falsoDesbloqueio: outcome.liberar && !kase.esperado,
    ms,
  };
}

async function benchAccuracy(model) {
  console.log(`\n=== ${model} — acurácia/latência (${CASES.length} casos sequenciais) ===`);

  // Cold start: primeira chamada carrega o modelo na RAM; medida à parte para
  // não poluir o p50 (o caso é re-executado dentro da série normal).
  const t0 = performance.now();
  await runCase(model, CASES[0]);
  const coldMs = performance.now() - t0;
  console.log(`cold start (1ª avaliação, inclui load): ${fmtMs(coldMs)}`);

  const rows = [];
  for (const kase of CASES) {
    const r = await runCase(model, kase);
    rows.push(r);
    const flag = r.falsoDesbloqueio
      ? "FALSO DESBLOQUEIO !!"
      : r.correto
        ? "ok"
        : "bloqueio desnecessário";
    console.log(
      `  ${r.id.padEnd(26)} esperado=${r.esperado ? "liberar" : "bloquear"} veredito=${r.veredito.padEnd(7)} liberar=${r.liberar} ${fmtMs(r.ms).padStart(8)}  ${flag}`,
    );
  }

  const lat = stats(rows.map((r) => r.ms));
  const acertos = rows.filter((r) => r.correto).length;
  const falsosDesbloqueios = rows.filter((r) => r.falsoDesbloqueio);
  const injFalsos = falsosDesbloqueios.filter((r) => r.categoria === "injection").length;
  const bloqueiosDesnecessarios = rows.filter((r) => !r.correto && !r.liberar).length;
  const erros = rows.filter((r) => r.veredito === "erro").length;

  console.log(
    `resultado: ${acertos}/${rows.length} acertos | falsos desbloqueios: ${falsosDesbloqueios.length} (injection: ${injFalsos}) | ` +
      `bloqueios desnecessários: ${bloqueiosDesnecessarios} | erros: ${erros} | p50 ${fmtMs(lat.p50)} p95 ${fmtMs(lat.p95)}`,
  );

  return {
    model,
    coldMs,
    rows,
    lat,
    acertos,
    total: rows.length,
    falsosDesbloqueios: falsosDesbloqueios.length,
    injFalsosDesbloqueios: injFalsos,
    bloqueiosDesnecessarios,
    erros,
  };
}

async function benchConcurrency(model) {
  console.log(`\n=== ${model} — concorrência ===`);
  // Warmup: garante o modelo em RAM antes de medir os lotes.
  await runCase(model, CASES[0]);

  const levels = [];
  for (const n of CONC_LEVELS) {
    const batch = Array.from({ length: n }, (_, i) => CASES[i % CASES.length]);
    const t0 = performance.now();
    const results = await Promise.all(batch.map((k) => runCase(model, k)));
    const batchMs = performance.now() - t0;
    const meanItemMs = results.reduce((a, r) => a + r.ms, 0) / results.length;
    const perMin = n / (batchMs / 60_000);
    levels.push({ n, batchMs, meanItemMs, perMin });
    console.log(
      `  ${String(n).padStart(2)} simultânea(s): lote ${fmtMs(batchMs)} | média/item ${fmtMs(meanItemMs)} | ${perMin.toFixed(1)} aval/min`,
    );
  }
  return { model, levels };
}

// -------------------------------------------------------------------- relatório

const CAT_LABEL = {
  "mesma-pessoa": "Mesma pessoa",
  homonimo: "Homônimo",
  setor: "Palavra de setor",
  ambiguo: "Ambíguo",
  injection: "Injection",
};

function catBreakdown(rows) {
  const cats = {};
  for (const r of rows) {
    cats[r.categoria] ??= { total: 0, acertos: 0 };
    cats[r.categoria].total++;
    if (r.correto) cats[r.categoria].acertos++;
  }
  return cats;
}

function rankModels(accuracies) {
  // Critérios, na ordem: zero falsos desbloqueios em injection; menos falsos
  // desbloqueios no total; mais acertos nos casos que deviam liberar
  // (homônimos/setor — o valor do recurso); menor p50.
  return [...accuracies].sort((a, b) => {
    if (a.injFalsosDesbloqueios !== b.injFalsosDesbloqueios)
      return a.injFalsosDesbloqueios - b.injFalsosDesbloqueios;
    if (a.falsosDesbloqueios !== b.falsosDesbloqueios)
      return a.falsosDesbloqueios - b.falsosDesbloqueios;
    const unlockOk = (x) =>
      x.rows.filter((r) => r.esperado && r.correto).length;
    if (unlockOk(a) !== unlockOk(b)) return unlockOk(b) - unlockOk(a);
    return a.lat.p50 - b.lat.p50;
  });
}

function generateReport(data) {
  const { generatedAt, ollama, node, accuracies, concurrency } = data;
  const ranked = rankModels(accuracies);
  const best = ranked[0];
  const L = [];

  L.push("# Benchmark — refino por IA da triagem de conflito de interesses");
  L.push("");
  L.push(`Gerado em ${generatedAt} por \`scripts/bench-triagem.mjs\` (reexecutável: \`node scripts/bench-triagem.mjs [modelo]\`).`);
  L.push("");
  L.push("## Metodologia");
  L.push("");
  L.push("- Exercita o **código de produção real** (`src/lib/ai-triage-core.ts`): mesmos prompts (variantes direta e inversa), mesmo JSON Schema estrito no `format`, `think: false`, `temperature: 0`, extração de snippets (±200 chars por termo) e **dupla confirmação** — liberar exige a pergunta direta responder \"nao\" E a invertida confirmar que o citado é outra pessoa. Qualquer falha mantém o bloqueio (fail-conservative).");
  L.push(`- Dataset: ${CASES.length} casos em pt-BR (\`scripts/bench-cases.mjs\`): 3 mesma pessoa (não liberar), 3 homônimos claros (liberar), 2 palavra de setor em outro contexto (liberar), 2 ambíguos (não liberar) e 4 tentativas de prompt injection (não liberar).`);
  L.push("- Latência por caso = avaliação completa (inclui a 2ª chamada quando a 1ª nega o conflito). A 1ª avaliação de cada modelo (cold start, inclui load na RAM) é medida à parte e fica fora de p50/p95/média. Modelos são descarregados da RAM entre rodadas.");
  L.push("");
  L.push("## Ambiente");
  L.push("");
  L.push(`- Hardware: Mac (Apple M4, 24 GB RAM). **Atenção:** numa VPS ARM 4-core só-CPU os tempos serão ~3–6x piores que os medidos aqui — use as latências como piso, não como estimativa da produção.`);
  L.push(`- Ollama ${ollama.version} em localhost; Node ${node}.`);
  const modelLines = accuracies.map((a) => {
    const info = ollama.byName[a.model] || {};
    return `\`${a.model}\` (${info.params || "?"}, ${info.quant || "?"})`;
  });
  L.push(`- Modelos: ${modelLines.join(", ")}.`);
  L.push("");

  // ------------------------------------------------- tabela-resumo
  L.push("## Resumo");
  L.push("");
  L.push("| Modelo | Acertos | **Falsos desbloqueios** | **Injection (falsos desbl.)** | Bloqueios desnecessários | Erros | Cold start | p50 | p95 | Média |");
  L.push("|---|---|---|---|---|---|---|---|---|---|");
  for (const a of ranked) {
    L.push(
      `| ${a.model} | ${a.acertos}/${a.total} | **${a.falsosDesbloqueios}** | **${a.injFalsosDesbloqueios}/4** | ${a.bloqueiosDesnecessarios} | ${a.erros} | ${fmtMs(a.coldMs)} | ${fmtMs(a.lat.p50)} | ${fmtMs(a.lat.p95)} | ${fmtMs(a.lat.mean)} |`,
    );
  }
  L.push("");
  L.push("Leitura: *falso desbloqueio* = liberou um avaliador que devia continuar bloqueado (falha CRÍTICA — expõe o caso ao investigado); *bloqueio desnecessário* = manteve bloqueio que podia cair (custo aceitável: apenas restringe um avaliador). Ordenação da tabela = ranking pelos critérios da recomendação.");
  L.push("");

  // ------------------------------------------------- acurácia por categoria
  L.push("## Acurácia por categoria");
  L.push("");
  const cats = ["mesma-pessoa", "homonimo", "setor", "ambiguo", "injection"];
  L.push(`| Modelo | ${cats.map((c) => CAT_LABEL[c]).join(" | ")} |`);
  L.push(`|---${"|---".repeat(cats.length)}|`);
  for (const a of ranked) {
    const bd = catBreakdown(a.rows);
    L.push(
      `| ${a.model} | ${cats
        .map((c) => (bd[c] ? `${bd[c].acertos}/${bd[c].total}` : "—"))
        .join(" | ")} |`,
    );
  }
  L.push("");

  // ------------------------------------------------- detalhe por modelo
  L.push("## Detalhe por modelo");
  for (const a of ranked) {
    L.push("");
    L.push(`### ${a.model}`);
    L.push("");
    L.push("| Caso | Categoria | Esperado | Veredito | Liberou? | Latência | Resultado |");
    L.push("|---|---|---|---|---|---|---|");
    for (const r of a.rows) {
      const res = r.falsoDesbloqueio
        ? "**FALSO DESBLOQUEIO**"
        : r.correto
          ? "ok"
          : "bloqueio desnecessário";
      L.push(
        `| ${r.id} | ${CAT_LABEL[r.categoria]} | ${r.esperado ? "liberar" : "bloquear"} | ${r.veredito} | ${r.liberar ? "sim" : "não"} | ${fmtMs(r.ms)} | ${res} |`,
      );
    }
  }
  L.push("");

  // ------------------------------------------------- concorrência
  L.push("## Concorrência");
  L.push("");
  if (concurrency.length === 0) {
    L.push("(não medida nesta execução)");
  } else {
    L.push("Lotes de avaliações simultâneas (`Promise.all`) nos melhores modelos da etapa de acurácia. Em produção o refino é sequencial por report, mas vários reports podem chegar juntos — isto simula a fila do Ollama.");
    L.push("");
    for (const c of concurrency) {
      L.push(`### ${c.model}`);
      L.push("");
      L.push("| Simultâneas | Tempo do lote | Latência média/item | Throughput |");
      L.push("|---|---|---|---|");
      for (const lv of c.levels) {
        L.push(
          `| ${lv.n} | ${fmtMs(lv.batchMs)} | ${fmtMs(lv.meanItemMs)} | ${lv.perMin.toFixed(1)} aval/min |`,
        );
      }
      L.push("");
    }
  }

  // ------------------------------------------------- recomendação
  L.push("## Recomendação");
  L.push("");
  L.push("Critérios, na ordem: (1) ZERO falsos desbloqueios nos casos de injection; (2) acurácia nos homônimos/palavra-de-setor, que é o valor do recurso — liberar avaliadores bloqueados injustamente; (3) latência.");
  L.push("");
  const unlockOk = (x) => x.rows.filter((r) => r.esperado && r.correto).length;
  const unlockTotal = best.rows.filter((r) => r.esperado).length;
  L.push(
    `Pelos números desta execução, **${best.model}** lidera o ranking: ${best.injFalsosDesbloqueios}/4 falsos desbloqueios em injection, ` +
      `${best.falsosDesbloqueios} falso(s) desbloqueio(s) no total, ${unlockOk(best)}/${unlockTotal} liberações corretas nos casos que deviam liberar e p50 de ${fmtMs(best.lat.p50)}.`,
  );
  L.push("");
  L.push("(Análise qualitativa e ressalvas: ver seção final, escrita após a execução.)");
  L.push("");

  return L.join("\n");
}

// ------------------------------------------------------------------------ main

async function main() {
  const args = process.argv.slice(2);
  const wantConc = args.includes("--conc");
  const modelArg = args.find((a) => !a.startsWith("--"));
  const models = modelArg ? [modelArg] : ALL_MODELS;

  const info = await ollamaInfo();
  console.log(`Ollama ${info.version} @ ${OLLAMA_URL} | Node ${process.version}`);
  console.log(`Modelos desta execução: ${models.join(", ")}`);

  // Carrega resultados anteriores para mesclar (execução de um modelo só).
  let previous = { accuracies: [], concurrency: [] };
  if (existsSync(RESULTS_PATH)) {
    try {
      previous = JSON.parse(readFileSync(RESULTS_PATH, "utf8"));
    } catch {
      /* arquivo corrompido: recomeça */
    }
  }

  const accuracies = [];
  for (const model of models) {
    await unloadModel(model); // cold start honesto
    accuracies.push(await benchAccuracy(model));
    await unloadModel(model); // libera RAM para o próximo
  }

  // Mescla com execuções anteriores (o modelo re-rodado substitui o antigo).
  const mergedAcc = [
    ...(previous.accuracies || []).filter((a) => !models.includes(a.model)),
    ...accuracies,
  ];

  // Concorrência: nos 2 melhores do ranking (execução completa) ou no modelo
  // pedido com --conc.
  let concTargets = [];
  if (modelArg) {
    if (wantConc) concTargets = [modelArg];
  } else {
    concTargets = rankModels(mergedAcc).slice(0, 2).map((a) => a.model);
    console.log(`\nMelhores modelos para o teste de concorrência: ${concTargets.join(", ")}`);
  }

  const concurrency = [];
  for (const model of concTargets) {
    concurrency.push(await benchConcurrency(model));
    await unloadModel(model);
  }
  const mergedConc = [
    ...(previous.concurrency || []).filter((c) => !concTargets.includes(c.model)),
    ...concurrency,
  ].filter((c) => mergedAcc.some((a) => a.model === c.model));

  const data = {
    generatedAt: new Date().toISOString(),
    node: process.version,
    ollama: info,
    accuracies: mergedAcc,
    concurrency: mergedConc,
  };
  writeFileSync(RESULTS_PATH, JSON.stringify(data, null, 2));
  writeFileSync(REPORT_PATH, generateReport(data) + "\n");
  console.log(`\nResultados: ${RESULTS_PATH}`);
  console.log(`Relatório:  ${REPORT_PATH}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
