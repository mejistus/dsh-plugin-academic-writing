/**
 * dsh-plugin-academic-writing — a model-facing `academic_writing` tool and
 * academic prompt guidance for DeepSeek Harness agents.
 *
 * A Cordis plugin: when the package is a profile layer (declares
 * `dsh.bundle.patch`), cordis.patch.yml inserts this row into the launcher
 * composition and the host runner loads this file. All logic is pure and
 * lives in ./academic.js; this module wires it up as a model tool.
 *
 * @module dsh-plugin-academic-writing
 */
import z from "@deepseek-ai/schemastery";
import { defineTool } from "@deepseek-ai/dsh-tools";
import {
  academicCheck,
  analyzeStructure,
  buildGlossary,
  buildAbstract,
  buildOutline,
  formatCitation,
  buildReferenceList,
  latexBibliography,
  latexCode,
  latexEquation,
  latexTable,
  submissionChecklist,
  suggestTitles,
} from "./academic.js";

/** Cordis plugin name (registered with the loader). */
const name = "academic-writing";

/** Services this plugin must resolve before it applies. */
const inject = ["tools", "systemPrompt"];

/** Composition-row configuration for the plugin entry. */
const Config = z.object({
  /** Register the academic prompt-guidance section. */
  personaSection: z.boolean().default(true),
  /** Order of the section (ascending; persona is 0). */
  sectionOrder: z.number().default(6),
});

const SECTION_TEXT = [
  "Academic writing guidance:",
  "- Structure first: use the `academic_writing` tool with action `outline` to draft the paper skeleton, then fill each section.",
  "- Use `title` for title variants, `abstract` for a structured abstract skeleton, and `citation` to format references (GB/T 7714, APA 7, MLA 9) consistently.",
  "- Before delivering a passage, run `check` for phrasing issues (passive voice, first-person pronouns, hedging, sentence length).",
  "- Finish with `checklist` before submission; every item must be resolved.",
  "- For the final manuscript, build the reference list with `references` and generate LaTeX snippets (`latex`: table/equation/code/bibliography) as needed.",
  "- Before submitting, run `structure` (heading levels, paragraph budget, outline coverage) and `glossary` (terms/abbreviations with definitions).",
].join("\n");

/** Tool parameter field descriptions keyed by action (for the JSON schema). */
function apply(ctx, config) {
  ctx.tools.register(defineTool({
    name: "academic_writing",
    description: "Academic-writing helper: `outline` (paper outline skeleton by type: research/review/proposal/essay), `title` (title variants), `abstract` (structured abstract skeleton), `citation` (reference entry formatted as GB/T 7714, APA 7, or MLA 9), `check` (phrasing QA on a passage), `checklist` (pre-submission checklist), `references` (sorted/deduplicated reference list), `latex` (LaTeX snippets: table/equation/code/bibliography), `structure` (manuscript structure check against an outline), `glossary` (term/abbreviation glossary with definitions). Use it whenever the task involves drafting or reviewing an academic paper, thesis, or report.",
    parameters: {
      action: {
        type: "string",
        required: true,
        enum: ["outline", "title", "abstract", "citation", "check", "checklist", "references", "latex", "structure", "glossary"],
        description: "Which academic-writing helper to run.",
      },
      topic: { type: "string", description: "Paper topic (outline/title)." },
      type: { type: "string", description: "Paper type for outline: research | review | proposal | essay." },
      sections: { type: "integer", description: "Max outline sections (outline)." },
      outcome: { type: "string", description: "Outcome phrase for declarative title (title)." },
      subtitle: { type: "string", description: "Subtitle for colon-style title (title)." },
      variants: { type: "integer", description: "Number of title variants (title)." },
      background: { type: "string", description: "Background move (abstract)." },
      methods: { type: "string", description: "Methods move (abstract)." },
      results: { type: "string", description: "Results move (abstract)." },
      conclusion: { type: "string", description: "Conclusion move (abstract)." },
      style: { type: "string", description: "Citation style: gb7714 | apa | mla (citation)." },
      authors: { type: "array", items: { type: "string" }, description: "Author names (citation)." },
      year: { type: "string", description: "Publication year (citation)." },
      title: { type: "string", description: "Work title (citation)." },
      kind: { type: "string", description: "Work kind: journal | book | conference | web (citation)." },
      journal: { type: "string", description: "Journal/publisher name (citation)." },
      volume: { type: "string", description: "Volume (citation)." },
      issue: { type: "string", description: "Issue/number (citation)." },
      pages: { type: "string", description: "Page range (citation)." },
      doi: { type: "string", description: "DOI (citation)." },
      url: { type: "string", description: "URL (citation, web)." },
      publisher: { type: "string", description: "Publisher (citation)." },
      city: { type: "string", description: "Publication city (citation)." },
      accessed: { type: "string", description: "Access date (citation, web)." },
      text: { type: "string", description: "Passage text to check (check)." },
      entries: { type: "array", items: { type: "object", additionalProperties: true }, description: "Citation entries, each shaped like the citation action's fields (references / latex bibliography)." },
      outlineSections: { type: "array", items: { type: "string" }, description: "Expected section titles (structure)." },
      wordBudget: { type: "integer", description: "Max words per paragraph before flagging (structure)." },
      minTermCount: { type: "integer", description: "Minimum occurrences to list a term (glossary)." },
      maxTerms: { type: "integer", description: "Max glossary entries (glossary)." },
      snippet: { type: "string", enum: ["table", "equation", "code", "bibliography"], description: "Which LaTeX snippet to build (latex)." },
      columns: { type: "array", items: { type: "string" }, description: "Column headers (latex table)." },
      rows: { type: "array", items: { type: "array", items: { type: "string" } }, description: "Table rows (latex table)." },
      caption: { type: "string", description: "Table caption (latex table)." },
      label: { type: "string", description: "LaTeX label (latex table)." },
      latexKind: { type: "string", enum: ["inline", "display", "align"], description: "Equation kind (latex equation)." },
      latex: { type: "string", description: "LaTeX equation body (latex equation)." },
      language: { type: "string", description: "Code language (latex code)." },
      code: { type: "string", description: "Code text (latex code)." },
      ethics: { type: "boolean", description: "Ethics statement done (checklist)." },
      conflict: { type: "boolean", description: "Conflict-of-interest done (checklist)." },
      data: { type: "boolean", description: "Data availability done (checklist)." },
      funding: { type: "boolean", description: "Funding acknowledged (checklist)." },
      formatting: { type: "boolean", description: "Formatting done (checklist)." },
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: true,
        properties: {
          action: { type: "string", required: true },
          text: { type: "string" },
          issues: { type: "array", items: { type: "string" } },
          passed: { type: "boolean" },
          items: { type: "array", items: { type: "object", additionalProperties: true } },
        },
      },
      render: (_args, value) => [{ type: "text", text: value.text ?? "" }],
    },
    execute: async (args) => {
      const action = args.action;
      let text = "";
      let issues;
      let passed;
      let items;
      switch (action) {
        case "outline":
          text = buildOutline({ topic: args.topic, type: args.type, sections: args.sections });
          break;
        case "title":
          items = suggestTitles({ topic: args.topic, outcome: args.outcome, subtitle: args.subtitle, variants: args.variants });
          text = items.map((t) => "- **" + t.style + ":** " + t.title).join("\n");
          break;
        case "abstract":
          text = buildAbstract({ background: args.background, methods: args.methods, results: args.results, conclusion: args.conclusion });
          break;
        case "citation":
          text = formatCitation({
            style: args.style, authors: args.authors, year: args.year, title: args.title,
            kind: args.kind, journal: args.journal, volume: args.volume, issue: args.issue,
            pages: args.pages, doi: args.doi, url: args.url, publisher: args.publisher,
            city: args.city, accessed: args.accessed,
          });
          break;
        case "check":
          ({ issues, passed } = academicCheck(args.text ?? ""));
          text = (issues.length === 0 ? "No issues found — passage looks clean." : "Issues found:\n- " + issues.join("\n- "));
          break;
        case "checklist":
          text = submissionChecklist({
            ethics: args.ethics, conflict: args.conflict, data: args.data,
            funding: args.funding, formatting: args.formatting,
          });
          break;
        case "references":
          text = buildReferenceList({ style: args.style, entries: args.entries });
          break;
        case "latex":
          if (args.snippet === "table") {
            text = latexTable({ columns: args.columns, rows: args.rows, caption: args.caption, label: args.label });
          } else if (args.snippet === "equation") {
            text = latexEquation({ kind: args.latexKind, latex: args.latex });
          } else if (args.snippet === "code") {
            text = latexCode({ language: args.language, code: args.code });
          } else if (args.snippet === "bibliography") {
            text = latexBibliography({ entries: args.entries });
          } else {
            throw new Error("academic_writing: latex needs snippet in table|equation|code|bibliography");
          }
          break;
        case "structure":
          ({ report: text, issues } = analyzeStructure({ text: args.text, outlineSections: args.outlineSections, wordBudget: args.wordBudget }));
          break;
        case "glossary":
          text = buildGlossary({ text: args.text, minCount: args.minTermCount, maxTerms: args.maxTerms }).report;
          break;
        default:
          throw new Error("academic_writing: unknown action '" + action + "'");
      }
      // DSH's tool output validation requires lossless JSON: undefined-valued
      // properties are rejected. Each action only populates some of these
      // fields, so omit the unset ones instead of returning explicit undefined.
      return Object.fromEntries(
        Object.entries({ action, text, issues, passed, items })
          .filter(([, value]) => value !== undefined),
      );
    },
    presentCall: (args) => ({
      card: "generic",
      title: "Academic writing: " + args.action,
      kind: "other",
      rawInput: args,
    }),
  }));

  if (config.personaSection) {
    ctx.effect(() => ctx.systemPrompt.section({
      name: "academic-writing:instructions",
      order: config.sectionOrder,
      text: SECTION_TEXT,
    }), "academic-writing.section()");
  }
}

export { Config, SECTION_TEXT, apply, inject, name };
