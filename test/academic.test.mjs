import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyzeStructure,
  buildGlossary,
  buildReferenceList,
  latexBibliography,
  latexCode,
  latexEquation,
  latexTable,
  academicCheck,
  buildAbstract,
  buildOutline,
  formatCitation,
  submissionChecklist,
  suggestTitles,
} from "../lib/academic.js";

test("buildOutline renders a research skeleton with numbered sections", () => {
  const out = buildOutline({ topic: "LLM Agents", type: "research" });
  assert.ok(out.startsWith("# Outline: LLM Agents"));
  assert.ok(out.includes("## 1. Introduction"));
  assert.ok(out.includes("## 6. Conclusion"));
  assert.ok(!out.includes("## 7."));
});

test("buildOutline caps section count", () => {
  const out = buildOutline({ type: "research", sections: 3 });
  assert.ok(out.includes("## 3. Methods"));
  assert.ok(!out.includes("## 4."));
});

test("suggestTitles respects variants and substitutes placeholders", () => {
  const titles = suggestTitles({ topic: "Sleep", outcome: "memory", subtitle: "a meta-analysis", variants: 4 });
  assert.equal(titles.length, 4);
  assert.ok(titles.some((t) => t.title.includes("Sleep")));
  assert.ok(titles.some((t) => t.title.includes("memory")));
  assert.ok(titles.some((t) => t.title.includes("meta-analysis")));
});

test("buildAbstract builds the four standard moves", () => {
  const out = buildAbstract({ background: "ctx", methods: "design", results: "effect", conclusion: "imply" });
  assert.ok(out.includes("**Background.** ctx"));
  assert.ok(out.includes("**Methods.** design"));
  assert.ok(out.includes("**Results.** effect"));
  assert.ok(out.includes("**Conclusion.** imply"));
});

test("formatCitation gb7714 journal", () => {
  const c = formatCitation({
    style: "gb7714", authors: ["Zhang San", "Li Si"], year: "2024",
    title: "A Study", kind: "journal", journal: "J. AI", volume: "12", issue: "3", pages: "1-9",
  });
  assert.ok(c.includes("Zhang San, Li Si A Study[J]. J. AI, 2024, 12(3): 1-9."));
});

test("formatCitation apa book", () => {
  const c = formatCitation({
    style: "apa", authors: ["Jane Doe"], year: "2023", title: "The Book",
    kind: "book", publisher: "Press", city: "New York",
  });
  assert.ok(c.includes("Doe, J. (2023). The Book. New York: Press."));
});

test("formatCitation mla journal", () => {
  const c = formatCitation({
    style: "mla", authors: ["Alice Smith"], year: "2022", title: "Title",
    kind: "journal", journal: "J. Lit", volume: "5", issue: "2", pages: "10-20",
  });
  assert.ok(c.includes('Alice Smith. "Title." J. Lit, vol. 5, no. 2, 2022, pp. 10-20.'));
});

test("academicCheck flags passive voice and missing punctuation", () => {
  const res = academicCheck("The experiment was conducted by the team");
  assert.ok(res.issues.length > 0);
  assert.ok(res.issues.some((i) => /passive/i.test(i)));
  assert.ok(res.issues.some((i) => /punctuation/i.test(i)));
  assert.equal(res.passed, false);
});

test("academicCheck passes a clean sentence", () => {
  const res = academicCheck("The model outperformed all baselines.");
  assert.equal(res.passed, true);
  assert.equal(res.issues.length, 0);
});

test("submissionChecklist marks done items", () => {
  const out = submissionChecklist({ ethics: true, funding: true });
  assert.ok(out.includes("- [x] Ethics approval"));
  assert.ok(out.includes("- [ ] Conflict-of-interest"));
  assert.ok(out.includes("- [x] Funding sources"));
});


test("buildReferenceList dedupes and sorts entries (apa)", () => {
  const refs = buildReferenceList({
    style: "apa",
    entries: [
      { authors: ["Bob Smith"], year: "2020", title: "Zeta Study", kind: "journal", journal: "J. X" },
      { authors: ["Alice Doe"], year: "2021", title: "Alpha Paper", kind: "journal", journal: "J. Y" },
      { authors: ["Bob Smith"], year: "2020", title: "Zeta Study", kind: "journal", journal: "J. X" },
    ],
  });
  assert.ok(refs.startsWith("References (apa):"));
  assert.ok(refs.indexOf("Doe") < refs.indexOf("Smith"), "sorted by author surname");
  assert.equal((refs.match(/J\. X/g) || []).length, 1, "deduped");
});

test("buildReferenceList renders gb7714 numbered list", () => {
  const refs = buildReferenceList({
    style: "gb7714",
    entries: [
      { authors: ["Zhang San"], year: "2024", title: "A Study", kind: "journal", journal: "J. AI", volume: "12", issue: "3", pages: "1-9" },
      { authors: ["Li Si"], year: "2023", title: "B Study", kind: "journal", journal: "J. B" },
    ],
  });
  assert.ok(refs.startsWith("References (gb7714):"));
  assert.ok(refs.includes("1. "));
  assert.ok(refs.includes("2. "));
  assert.ok(refs.includes("Zhang San A Study[J]"));
});

test("latexTable renders booktabs and escapes specials", () => {
  const out = latexTable({ columns: ["A & B", "Rate %"], rows: [["x", "50%"], ["y", "100_"]], caption: "Table 1 & more", label: "tab:one" });
  assert.ok(out.includes("\\begin{table}"));
  assert.ok(out.includes("\\toprule"));
  assert.ok(out.includes("A \\& B"));
  assert.ok(out.includes("50\\%"));
  assert.ok(out.includes("100\\_"));
  assert.ok(out.includes("\\caption{Table 1 \\& more}"));
  assert.ok(out.includes("\\label{tab:one}"));
});

test("latexEquation supports inline/display/align", () => {
  assert.equal(latexEquation({ kind: "inline", latex: "a=b" }), "$a=b$");
  assert.ok(latexEquation({ kind: "display", latex: "a=b" }).includes("\\begin{equation}"));
  assert.ok(latexEquation({ kind: "align", latex: "a&=b" }).includes("\\begin{align}"));
});

test("latexCode wraps a listing", () => {
  const out = latexCode({ language: "python", code: "print(1)" });
  assert.ok(out.includes("\\begin{lstlisting}[language=python]"));
  assert.ok(out.includes("print(1)"));
  assert.ok(out.includes("\\end{lstlisting}"));
});

test("latexBibliography builds bibitems", () => {
  const out = latexBibliography({ entries: [{ authors: ["Jane Doe"], year: "2023", title: "The Book", kind: "book", publisher: "Press" }] });
  assert.ok(out.includes("\\begin{thebibliography}"));
  assert.ok(out.includes("\\bibitem{ref1}"));
  assert.ok(out.includes("Jane Doe The Book[M]"));
});


test("analyzeStructure flags heading jumps and missing outline sections", () => {
  const res = analyzeStructure({
    text: "# Title\n\n### Deep jump\n\nsome text here.\n\n## Method\n\nmore text.",
    outlineSections: ["Method", "Results"],
  });
  assert.equal(res.headings.length, 3);
  assert.ok(res.issues.some((i) => /跳级/.test(i)), "heading jump flagged");
  assert.deepEqual(res.missing, ["Results"]);
  assert.equal(res.passed, false);
  assert.ok(res.report.startsWith("# Structure check"));
});

test("analyzeStructure enforces paragraph word budget", () => {
  const res = analyzeStructure({ text: "# T\n\n## A\n\n" + "x".repeat(50) + ".", wordBudget: 10 });
  assert.ok(res.issues.some((i) => /超出预算/.test(i)));
});

test("analyzeStructure passes a clean manuscript", () => {
  const res = analyzeStructure({ text: "# Title\n\n## Intro\n\nshort.\n\n## Method\n\nbrief.", outlineSections: ["Intro", "Method"] });
  assert.equal(res.passed, true);
  assert.equal(res.issues.length, 0);
});

test("buildGlossary extracts abbreviations with definitions", () => {
  const g = buildGlossary({ text: "Large Language Model (LLM) works. The LLM is fast. Another LLM. GDPR (General Data Protection Regulation) applies." });
  const llm = g.entries.find((e) => e.term === "LLM");
  assert.ok(llm, "LLM found");
  assert.equal(llm.count, 3);
  assert.equal(llm.definition, "Large Language Model");
  assert.ok(g.defined >= 2);
  assert.ok(g.report.includes("| Term | Definition | Count |"));
});

test("buildGlossary respects minCount and maxTerms", () => {
  const g = buildGlossary({ text: "OnlyOnce appears here. Twice here. Twice again.", minCount: 2, maxTerms: 5 });
  assert.ok(g.entries.every((e) => e.count >= 2));
  const capped = buildGlossary({ text: "AA BB CC DD EE", maxTerms: 2 });
  assert.ok(capped.entries.length <= 2);
});
