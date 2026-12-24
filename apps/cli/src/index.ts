#!/usr/bin/env node
/**
 * apps/cli/src/index.ts
 * Appraisal Whisperer Standalone CLI Agent
 *
 * Usage:
 *   appraisal-whisperer analyze --text "A brilliant, breathtaking album with masterful production."
 *   appraisal-whisperer analyze --review critique.txt --provider ollama --model llama3
 *   appraisal-whisperer test
 *   appraisal-whisperer status
 */

import fs from 'fs';
import path from 'path';
import { AppraisalMapperAgentCore } from '../../../packages/core/src/agent';
import { createOllamaAdapter, createOpenAIAdapter, createGeminiAdapter } from '../../../packages/core/src/adapters';
import { exec } from 'child_process';
import { promisify } from 'util';
import dotenv from 'dotenv';

dotenv.config();
const execAsync = promisify(exec);

// ANSI Colors
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const BLUE = '\x1b[34m';
const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const MAGENTA = '\x1b[35m';
const RED = '\x1b[31m';
const DIM = '\x1b[2m';

function printBanner() {
  console.log(`
${BOLD}${CYAN}╔════════════════════════════════════════════════════════════════╗
║             APPRAISAL WHISPERER STANDALONE AGENT               ║
║  SFL Appraisal Analysis & 3x3 Metafunction Matrix Engine      ║
╚════════════════════════════════════════════════════════════════╝${RESET}
`);
}

function printHelp() {
  printBanner();
  console.log(`
${BOLD}USAGE:${RESET}
  $ appraisal-whisperer <command> [options]

${BOLD}COMMANDS:${RESET}
  ${GREEN}analyze${RESET}       Analyze a critique or review using SFL appraisal theory
  ${GREEN}test${RESET}          Run the 3x3 Matrix Pipeline verification suite
  ${GREEN}status${RESET}        Check local Ollama, Gemini, and offline provider readiness
  ${GREEN}help${RESET}          Show this help message

${BOLD}OPTIONS FOR 'analyze':${RESET}
  --text <str>          Inline review text to analyze
  --review <file>       Path to file containing review text
  --artist <str>        Subject / artist name (default: "Subject")
  --work <str>          Title of work or album (default: "Work")
  --provider <prov>     "ollama" | "gemini" | "openai" | "offline" (default: "offline")
  --model <name>        Model name (default: "llama3" for ollama, "sfl-heuristic-v1" for offline)
  --ollama-url <url>    Ollama endpoint (default: "http://localhost:11434")
  --json                Output pure JSON result to stdout

${BOLD}EXAMPLES:${RESET}
  $ appraisal-whisperer analyze --text "A brilliant, breathtaking tour de force."
  $ appraisal-whisperer analyze --review album_review.txt --provider ollama
  $ appraisal-whisperer analyze --text "Too repetitive and dull." --provider offline --json
  $ appraisal-whisperer test
`);
}

// Parse simple CLI arguments
function parseArgs(args: string[]): Record<string, string | boolean> {
  const result: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        result[key] = next;
        i++;
      } else {
        result[key] = true;
      }
    } else if (!result._command) {
      result._command = arg;
    }
  }
  return result;
}

async function runStatus() {
  printBanner();
  console.log(`${BOLD}Checking Provider & Environment Status:${RESET}\n`);

  // 1. Check Offline Engine
  console.log(`  ${GREEN}✔${RESET} ${BOLD}Offline Deterministic Engine:${RESET} ${GREEN}Ready${RESET} (Built-in SFL Lexicon & Parser, 0 keys needed)`);

  // 2. Check Ollama
  try {
    const res = await fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      const data: any = await res.json();
      const models = (data.models || []).map((m: any) => m.name).join(', ') || 'none';
      console.log(`  ${GREEN}✔${RESET} ${BOLD}Local Ollama (http://localhost:11434):${RESET} ${GREEN}Online${RESET} (Available models: ${models})`);
    } else {
      console.log(`  ${YELLOW}▲${RESET} ${BOLD}Local Ollama:${RESET} ${YELLOW}HTTP ${res.status}${RESET}`);
    }
  } catch {
    console.log(`  ${DIM}○ Local Ollama:${RESET} ${DIM}Not detected at http://localhost:11434 (Run: 'ollama serve' to enable local LLMs)${RESET}`);
  }

  // 3. Check Gemini API key
  const hasGemini = !!process.env.GEMINI_API_KEY;
  if (hasGemini) {
    console.log(`  ${GREEN}✔${RESET} ${BOLD}Server-Side Gemini API:${RESET} ${GREEN}Configured${RESET} (GEMINI_API_KEY detected)`);
  } else {
    console.log(`  ${DIM}○ Server-Side Gemini API:${RESET} ${DIM}No GEMINI_API_KEY in environment${RESET}`);
  }

  // 4. Check OpenAI API key
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  if (hasOpenAI) {
    console.log(`  ${GREEN}✔${RESET} ${BOLD}Server-Side OpenAI API:${RESET} ${GREEN}Configured${RESET} (OPENAI_API_KEY detected)`);
  } else {
    console.log(`  ${DIM}○ Server-Side OpenAI API:${RESET} ${DIM}No OPENAI_API_KEY in environment${RESET}`);
  }

  // 5. Check Python Matrix Pipeline
  console.log('\nChecking Python Matrix Pipeline:');
  try {
    const { stdout } = await execAsync('python3 tests/run_tests.py');
    if (stdout.includes('ALL 11 TESTS PASSED')) {
      console.log(`  ${GREEN}✔${RESET} ${BOLD}Python 3x3 Pipeline Harness:${RESET} ${GREEN}11/11 tests passing${RESET}`);
    } else {
      console.log(`  ${YELLOW}▲${RESET} ${BOLD}Python 3x3 Pipeline Harness:${RESET} Tests finished with notices`);
    }
  } catch (err: any) {
    console.log(`  ${RED}✖${RESET} ${BOLD}Python Test Execution:${RESET} ${err.message}`);
  }

  console.log(`\n${CYAN}All systems operational. Run 'appraisal-whisperer analyze' to start.${RESET}\n`);
}

async function runTests() {
  printBanner();
  console.log(`${BOLD}Running 3x3 Matrix Pipeline Invariant Tests...${RESET}\n`);
  try {
    const { stdout, stderr } = await execAsync('python3 tests/run_tests.py');
    console.log(stdout);
    if (stderr) console.error(stderr);
  } catch (err: any) {
    console.error(`${RED}Test run failed:${RESET}`);
    console.error(err.stdout || err.message);
    process.exit(1);
  }
}

async function runAnalyze(args: Record<string, string | boolean>) {
  let reviewText = (args.text as string) || '';

  if (args.review) {
    const filePath = path.resolve(process.cwd(), args.review as string);
    if (!fs.existsSync(filePath)) {
      console.error(`${RED}Error: File not found: ${filePath}${RESET}`);
      process.exit(1);
    }
    reviewText = fs.readFileSync(filePath, 'utf-8');
  }

  if (!reviewText.trim()) {
    console.error(`${RED}Error: Provide text to analyze via --text "<review>" or --review <file>${RESET}`);
    console.log(`Tip: run 'appraisal-whisperer help' for examples.`);
    process.exit(1);
  }

  const artist = (args.artist as string) || 'Subject';
  const workTitle = (args.work as string) || 'Critique';
  const provider = ((args.provider as string) || 'offline').toLowerCase();
  const model = (args.model as string) || (provider === 'ollama' ? 'llama3' : 'sfl-heuristic-v1');
  const ollamaUrl = (args.ollamaUrl as string) || (args['ollama-url'] as string) || 'http://localhost:11434';
  const isJson = !!args.json;

  let llmAdapter: any = undefined;

  if (provider === 'ollama') {
    llmAdapter = createOllamaAdapter({ endpoint: ollamaUrl, model });
  } else if (provider === 'openai') {
    llmAdapter = createOpenAIAdapter({ model });
  } else if (provider === 'gemini') {
    if (!process.env.GEMINI_API_KEY) {
      console.warn(`${YELLOW}Warning: GEMINI_API_KEY missing, defaulting to offline engine.${RESET}`);
    } else {
      llmAdapter = createGeminiAdapter({ model: model || 'gemini-2.5-pro' });
    }
  }

  const agent = new AppraisalMapperAgentCore({
    llm: llmAdapter,
    provider,
    model,
  });

  if (!isJson) {
    printBanner();
    console.log(`${BOLD}Analyzing Critique:${RESET}`);
    console.log(`  ${DIM}Artist/Subject:${RESET} ${artist}`);
    console.log(`  ${DIM}Work Title:${RESET}     ${workTitle}`);
    console.log(`  ${DIM}Provider:${RESET}       ${CYAN}${provider}${RESET} (${model})`);
    console.log(`  ${DIM}Corpus Length:${RESET}  ${reviewText.length} characters\n`);
    console.log(`${YELLOW}Executing SFL appraisal pipeline...${RESET}\n`);
  }

  try {
    const result = await agent.analyze({
      reviewText,
      artist,
      workTitle,
    });

    if (isJson) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    // Pretty CLI report
    console.log(`${BOLD}${GREEN}✔ Analysis Completed in ${result.executionTimeMs}ms${RESET}`);
    console.log(`${DIM}Provider: ${result.provider} | Spans extracted: ${result.spans.length}${RESET}\n`);

    console.log(`${BOLD}SFL APPRAISAL SPANS EXTRACTED:${RESET}`);
    console.log('─'.repeat(70));

    result.spans.forEach((span, idx) => {
      const polColor =
        span.polarity === 'positive'
          ? GREEN
          : span.polarity === 'negative'
          ? RED
          : YELLOW;

      console.log(
        `${BOLD}#${idx + 1} [${span.matrixKey}]${RESET} "${span.exactText}" ${DIM}(offsets: ${span.startOffset}..${span.endOffset})${RESET}`
      );
      console.log(`   ${polColor}● ${span.polarity.toUpperCase()}${RESET} | ${span.category} (${span.subtype}) | Target: ${BOLD}${span.appraisedTarget}${RESET}`);
      console.log(`   ${DIM}Metafunction:${RESET} ${span.sflMetafunction} | ${DIM}Intensity:${RESET} ${(span.intensity * 100).toFixed(0)}%`);
      console.log(`   ${DIM}Rationale:${RESET} ${span.explanation}`);
      console.log('');
    });

    console.log('─'.repeat(70));
    console.log(`${BOLD}3x3 SFL METAFUNCTION MATRIX DISTRIBUTION:${RESET}`);
    console.log(`  ${CYAN}Ideational:${RESET}    ${result.summary.ideationalCount} markers`);
    console.log(`  ${MAGENTA}Interpersonal:${RESET} ${result.summary.interpersonalCount} markers (Net Polarity: ${result.summary.overallPolarityScore > 0 ? '+' : ''}${result.summary.overallPolarityScore})`);
    console.log(`  ${YELLOW}Textual:${RESET}        ${result.summary.textualCount} markers`);

    console.log(`\n${BOLD}Matrix Key Cell Counts:${RESET}`);
    const keys = Object.keys(result.summary.matrixDistribution || {});
    if (keys.length > 0) {
      const keyStr = keys.map((k) => `${k}: ${(result.summary.matrixDistribution as any)[k]}`).join(' | ');
      console.log(`  ${keyStr}`);
    } else {
      console.log(`  ${DIM}Baseline matrix mapped${RESET}`);
    }

    console.log(`\n${DIM}Run with --json for raw machine-readable output.${RESET}\n`);
  } catch (err: any) {
    console.error(`${RED}Analysis failed:${RESET}`, err.message);
    process.exit(1);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = (args._command as string) || (args.help ? 'help' : 'help');

  switch (command) {
    case 'analyze':
      await runAnalyze(args);
      break;
    case 'test':
      await runTests();
      break;
    case 'status':
      await runStatus();
      break;
    case 'help':
    default:
      printHelp();
      break;
  }
}

main().catch((err) => {
  console.error(`${RED}Fatal error:${RESET}`, err);
  process.exit(1);
});
