/**
 * Unified Git Diff Parser, Auditor, and Patcher
 * Enforces strict constraints: no prose, minimal hunks, single code block.
 */

import { ParsedDiff, DiffHunk, DiffConstraintAudit } from '../types/pipeline';

export function extractDiffContent(rawText: string): {
  diffText: string;
  hasMarkdownBlock: boolean;
  preText: string;
  postText: string;
} {
  const trimmed = rawText.trim();
  const codeBlockRegex = /```(?:diff|patch)?\s*\n([\s\S]*?)```/g;
  const matches = [...trimmed.matchAll(codeBlockRegex)];

  if (matches.length > 0) {
    const firstMatch = matches[0];
    const matchIndex = firstMatch.index ?? 0;
    const matchLength = firstMatch[0].length;
    const preText = trimmed.substring(0, matchIndex).trim();
    const postText = trimmed.substring(matchIndex + matchLength).trim();
    return {
      diffText: firstMatch[1],
      hasMarkdownBlock: true,
      preText,
      postText,
    };
  }

  // If no markdown block found, check if it starts with unified diff header
  return {
    diffText: trimmed,
    hasMarkdownBlock: false,
    preText: '',
    postText: '',
  };
}

export function auditDiffConstraints(rawText: string, expectedFilePath?: string): DiffConstraintAudit {
  const { diffText, hasMarkdownBlock, preText, postText } = extractDiffContent(rawText);
  const findings: DiffConstraintAudit['findings'] = [];

  // Check 1: Single code block
  const codeBlockMatches = rawText.match(/```/g) || [];
  const codeBlockCount = Math.floor(codeBlockMatches.length / 2);
  const isSingleBlock = hasMarkdownBlock && codeBlockCount === 1;
  findings.push({
    label: 'Single Markdown Code Block',
    passed: isSingleBlock,
    detail: isSingleBlock
      ? 'Correctly contained within exactly one markdown diff block.'
      : hasMarkdownBlock
      ? `Found ${codeBlockCount} markdown code blocks. Expected exactly 1.`
      : 'Missing markdown ```diff code block markers.',
  });

  // Check 2: Zero prose or chatter outside code block
  const hasExtraneousProse = preText.length > 0 || postText.length > 0;
  findings.push({
    label: 'No Explanations / Summaries / Prose',
    passed: !hasExtraneousProse,
    detail: !hasExtraneousProse
      ? 'Clean! Zero prose, greetings, summaries, or follow-up questions.'
      : `Found text outside diff block (${(preText ? 'pre-text: "' + preText.slice(0, 30) + '..." ' : '') + (postText ? 'post-text: "' + postText.slice(0, 30) + '..."' : '')}).`,
  });

  // Check 3: Unified diff header structure
  const hasDiffHeader = /--- [ab]\/.*\n\+\+\+ [ab]\//.test(diffText);
  const hasHunkHeader = /@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/.test(diffText);
  const isValidDiffSyntax = hasDiffHeader && hasHunkHeader;
  findings.push({
    label: 'Valid Unified Diff Syntax (--- / +++ / @@)',
    passed: isValidDiffSyntax,
    detail: isValidDiffSyntax
      ? 'Standard unified git diff with file headers and hunk boundaries.'
      : 'Missing standard unified git diff headers (e.g. --- a/... +++ b/... @@ ... @@).',
  });

  // Check 4: Minimal, surgical hunk check (not dumping entire file)
  const lines = diffText.split('\n');
  const addLines = lines.filter((l) => l.startsWith('+') && !l.startsWith('+++')).length;
  const delLines = lines.filter((l) => l.startsWith('-') && !l.startsWith('---')).length;
  const isMinimal = addLines + delLines <= 35; // Surgical edit threshold
  findings.push({
    label: 'Surgical Edits (Minimal Diff)',
    passed: isMinimal,
    detail: isMinimal
      ? `Surgical change: +${addLines} / -${delLines} lines modified.`
      : `Large change (+${addLines} / -${delLines} lines). Check if file was rewritten instead of patched.`,
  });

  // Check 5: Target file match
  let targetsExpected = true;
  if (expectedFilePath) {
    targetsExpected = diffText.includes(expectedFilePath);
    findings.push({
      label: `Targets Specified File (${expectedFilePath})`,
      passed: targetsExpected,
      detail: targetsExpected
        ? `Diff correctly references ${expectedFilePath}.`
        : `Diff does not appear to reference ${expectedFilePath}.`,
    });
  }

  const passedCount = findings.filter((f) => f.passed).length;
  const scorePercent = Math.round((passedCount / findings.length) * 100);

  return {
    isSingleDiffBlock: isSingleBlock,
    noProseOrChatter: !hasExtraneousProse,
    isMinimalHunk: isMinimal,
    targetsValidFile: targetsExpected,
    scorePercent,
    findings,
  };
}

export function parseUnifiedDiff(rawDiff: string): ParsedDiff[] {
  const { diffText } = extractDiffContent(rawDiff);
  const files: ParsedDiff[] = [];
  const lines = diffText.split('\n');

  let currentFile: ParsedDiff | null = null;
  let currentHunk: DiffHunk | null = null;

  let oldLineCursor = 0;
  let newLineCursor = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('--- ')) {
      // old path
      const oldPath = line.substring(4).trim().replace(/^[ab]\//, '');
      if (currentFile && currentHunk) {
        currentFile.hunks.push(currentHunk);
        currentHunk = null;
      }
      if (currentFile) {
        files.push(currentFile);
      }
      currentFile = {
        filePath: oldPath,
        oldPath,
        newPath: '',
        hunks: [],
        rawDiff: line,
        addedCount: 0,
        deletedCount: 0,
      };
      continue;
    }

    if (line.startsWith('+++ ') && currentFile) {
      const newPath = line.substring(4).trim().replace(/^[ab]\//, '');
      currentFile.newPath = newPath;
      currentFile.filePath = newPath || currentFile.filePath;
      currentFile.rawDiff += '\n' + line;
      continue;
    }

    const hunkMatch = line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)/);
    if (hunkMatch && currentFile) {
      if (currentHunk) {
        currentFile.hunks.push(currentHunk);
      }
      const oldStart = parseInt(hunkMatch[1], 10);
      const oldCount = hunkMatch[2] !== undefined ? parseInt(hunkMatch[2], 10) : 1;
      const newStart = parseInt(hunkMatch[3], 10);
      const newCount = hunkMatch[4] !== undefined ? parseInt(hunkMatch[4], 10) : 1;

      oldLineCursor = oldStart;
      newLineCursor = newStart;

      currentHunk = {
        oldStart,
        oldCount,
        newStart,
        newCount,
        header: line,
        lines: [],
      };
      currentFile.rawDiff += '\n' + line;
      continue;
    }

    if (currentHunk && currentFile) {
      currentFile.rawDiff += '\n' + line;
      if (line.startsWith('+')) {
        currentFile.addedCount++;
        currentHunk.lines.push({
          type: 'add',
          content: line.substring(1),
          newLine: newLineCursor++,
        });
      } else if (line.startsWith('-')) {
        currentFile.deletedCount++;
        currentHunk.lines.push({
          type: 'del',
          content: line.substring(1),
          oldLine: oldLineCursor++,
        });
      } else if (line.startsWith(' ') || line === '') {
        currentHunk.lines.push({
          type: 'context',
          content: line.startsWith(' ') ? line.substring(1) : line,
          oldLine: oldLineCursor++,
          newLine: newLineCursor++,
        });
      }
    }
  }

  if (currentFile && currentHunk) {
    currentFile.hunks.push(currentHunk);
  }
  if (currentFile) {
    files.push(currentFile);
  }

  return files;
}

export function applyUnifiedDiffToFile(
  fileContent: string,
  parsedDiff: ParsedDiff
): {
  success: boolean;
  newContent: string;
  appliedHunks: number;
  totalHunks: number;
  message: string;
} {
  const fileLines = fileContent.split('\n');
  let currentLines = [...fileLines];
  let appliedCount = 0;

  for (const hunk of parsedDiff.hunks) {
    const oldContextLines = hunk.lines
      .filter((l) => l.type === 'context' || l.type === 'del')
      .map((l) => l.content);

    const replacementLines = hunk.lines
      .filter((l) => l.type === 'context' || l.type === 'add')
      .map((l) => l.content);

    // Find the matching block in currentLines starting around hunk.oldStart - 1
    const targetLength = oldContextLines.length;
    let matchIndex = -1;

    // First try exact position
    const idealIndex = Math.max(0, hunk.oldStart - 1);
    if (checkMatchAt(currentLines, oldContextLines, idealIndex)) {
      matchIndex = idealIndex;
    } else {
      // Search with sliding window in proximity (+- 15 lines)
      const searchRadius = 30;
      const minIdx = Math.max(0, idealIndex - searchRadius);
      const maxIdx = Math.min(currentLines.length - targetLength, idealIndex + searchRadius);

      for (let i = minIdx; i <= maxIdx; i++) {
        if (checkMatchAt(currentLines, oldContextLines, i)) {
          matchIndex = i;
          break;
        }
      }

      // If still not found, search the entire file
      if (matchIndex === -1) {
        for (let i = 0; i <= currentLines.length - targetLength; i++) {
          if (checkMatchAt(currentLines, oldContextLines, i)) {
            matchIndex = i;
            break;
          }
        }
      }
    }

    if (matchIndex !== -1) {
      currentLines.splice(matchIndex, targetLength, ...replacementLines);
      appliedCount++;
    } else {
      console.warn(`Hunk could not be applied at expected position: ${hunk.header}`);
    }
  }

  if (appliedCount === 0 && parsedDiff.hunks.length > 0) {
    return {
      success: false,
      newContent: fileContent,
      appliedHunks: 0,
      totalHunks: parsedDiff.hunks.length,
      message: `Failed to apply diff: no hunks matched the file content.`,
    };
  }

  return {
    success: appliedCount === parsedDiff.hunks.length,
    newContent: currentLines.join('\n'),
    appliedHunks: appliedCount,
    totalHunks: parsedDiff.hunks.length,
    message:
      appliedCount === parsedDiff.hunks.length
        ? `Successfully applied all ${appliedCount} hunk(s) cleanly.`
        : `Partially applied: ${appliedCount}/${parsedDiff.hunks.length} hunks succeeded.`,
  };
}

function checkMatchAt(haystack: string[], needle: string[], startIdx: number): boolean {
  if (startIdx + needle.length > haystack.length) return false;
  for (let i = 0; i < needle.length; i++) {
    // Normalise trailing whitespace to be forgiving
    if (haystack[startIdx + i].trimEnd() !== needle[i].trimEnd()) {
      return false;
    }
  }
  return true;
}
