/**
 * dsh-plugin-academic-writing — pure academic-writing helpers: outlines,
 * titles, abstracts, citation formatting, phrasing QA, submission checklist.
 *
 * No DSH or Cordis imports here, so this module is unit-testable in
 * isolation. The model composes prose; these helpers give it structure,
 * formats, and deterministic checks.
 */

const OUTLINE_TEMPLATES = {
  research: [
    ["1", "Introduction", "Background, research gap, research question, hypothesis."],
    ["2", "Literature Review", "Key theories and prior findings; position your contribution."],
    ["3", "Methods", "Design, data/sample, procedures, analysis plan."],
    ["4", "Results", "Findings with tables/figures; no interpretation."],
    ["5", "Discussion", "Interpretation, comparison with prior work, limitations."],
    ["6", "Conclusion", "Summary, implications, future work."],
  ],
  review: [
    ["1", "Scope & Criteria", "Inclusion/exclusion criteria, databases, time window."],
    ["2", "Descriptive Overview", "Study characteristics and quality assessment."],
    ["3", "Thematic Synthesis", "Themes across studies, contradictions, gaps."],
    ["4", "Discussion", "Implications and limitations of the review."],
    ["5", "Conclusion", "Main takeaway and research agenda."],
  ],
  proposal: [
    ["1", "Background & Problem", "Motivation and the problem statement."],
    ["2", "Research Questions", "Central question and sub-questions / hypotheses."],
    ["3", "Literature Review", "State of the art and the gap."],
    ["4", "Methodology", "Design, data, timeline, ethics."],
    ["5", "Expected Contributions", "Anticipated results and significance."],
    ["6", "References", "Key sources."],
  ],
  essay: [
    ["1", "Introduction", "Hook, context, thesis statement."],
    ["2", "Body Paragraph 1", "First argument with evidence."],
    ["3", "Body Paragraph 2", "Second argument with evidence."],
    ["4", "Body Paragraph 3", "Counterargument / synthesis."],
    ["5", "Conclusion", "Restate thesis, implications."],
  ],
};

const TITLE_TEMPLATES = {
  descriptive: "A Study of {topic}",
  question: "How Does {topic} Affect Outcomes?",
  declarative: "{topic} Predicts {outcome}",
  colon: "{topic}: {subtitle}",
  concise: "{topic} Revisited",
};

const ABSTRACT_STEPS = [
  ["background", "Background", "Context and importance of the problem."],
  ["methods", "Methods", "Design, sample, and main procedures."],
  ["results", "Results", "Key findings with the most important numbers."],
  ["conclusion", "Conclusion", "Implication and significance."],
];

const HEDGING = /\b(may|might|could|perhaps|possibly|suggests?|seems?|likely|unlikely|tends?|appears?)\b/i;
const PASSIVE = /\b(was|were|is|are)\s+(conducted|performed|analyzed|analysed|measured|observed|reported|found|shown|collected|carried\s+out|designed|evaluated|examined|tested)\b/i;
const FIRST_PERSON = /\b(I|we|my|our|you|your)\b/i;

function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}

/** Build a markdown outline skeleton for a paper. */
export function buildOutline({ topic = "", type = "research", sections } = {}) {
  const tpl = OUTLINE_TEMPLATES[type] ?? OUTLINE_TEMPLATES.research;
  const rows = sections != null ? tpl.slice(0, clamp(Math.floor(sections), 1, tpl.length)) : tpl;
  const lines = ["# Outline" + (topic ? ": " + topic : ""), ""];
  for (const [no, title, hint] of rows) {
    lines.push("## " + no + ". " + title, "", "- " + hint, "");
  }
  return lines.join("\n").trimEnd();
}

/** Propose title variants for a paper topic. */
export function suggestTitles({ topic = "", outcome = "the outcome", subtitle = "a closer look", variants = 3 } = {}) {
  const n = clamp(Math.floor(variants), 1, Object.keys(TITLE_TEMPLATES).length);
  const entries = Object.entries(TITLE_TEMPLATES);
  const out = [];
  for (let i = 0; i < n; i++) {
    const [style, tpl] = entries[i % entries.length];
    out.push({
      style,
      title: tpl
        .replaceAll("{topic}", topic || "the research topic")
        .replaceAll("{outcome}", outcome)
        .replaceAll("{subtitle}", subtitle),
    });
  }
  return out;
}

/** Build a structured abstract skeleton from the four standard moves. */
export function buildAbstract({ background = "", methods = "", results = "", conclusion = "" } = {}) {
  const moves = [
    ["Background", background],
    ["Methods", methods],
    ["Results", results],
    ["Conclusion", conclusion],
  ];
  const lines = ["Abstract (structured):", ""];
  for (const [label, text] of moves) {
    lines.push("**" + label + ".** " + (text || "(to be drafted)")); // placeholder; fixed below
  }
  return lines.join("\n").trimEnd();
}

/** Format a reference entry in GB/T 7714, APA 7, or MLA 9. */
export function formatCitation({ style = "gb7714", authors = [], year = "", title = "", kind = "journal", journal = "", volume = "", issue = "", pages = "", doi = "", url = "", publisher = "", city = "", edition = "", accessed = "" } = {}) {
  const auth = Array.isArray(authors) ? authors.filter(Boolean) : [];
  const first = auth[0] ?? "";
  const rest = auth.slice(1);
  if (style === "gb7714") {
    const name = (auth.length > 3 ? [first, ...rest.slice(0, 2)].join(", ") + ", et al." : auth.join(", ")) || "(no author)";
    const tag = kind === "book" ? "M" : kind === "conference" ? "C" : kind === "web" ? "EB/OL" : "J";
    let out = name + " " + title + "[" + tag + "]. ";
    if (kind === "book") out += (city ? city + ": " : "") + (publisher || "") + (year ? ", " + year : "") + ".";
    else if (kind === "web") out += (journal || publisher ? journal || publisher + ", " : "") + (year ? year + ". " : "") + (url ? url + "." : "");
    else out += (journal || "") + (year ? ", " + year : "") + (volume ? ", " + volume : "") + (issue ? "(" + issue + ")" : "") + (pages ? ": " + pages + "." : ".");
    if (doi) out += " DOI: " + doi + ".";
    if (kind === "web" && accessed) out += " Accessed " + accessed + ".";
    return out;
  }
  if (style === "apa") {
    const names = auth.length === 0 ? "(n.d.)" : auth.map((a) => {
      const parts = a.trim().split(/\s+/);
      if (parts.length >= 2) return parts[parts.length - 1] + ", " + parts.slice(0, parts.length - 1).map((p) => p[0] + ".").join(" ");
      return a;
    });
    const joined = names.length > 1 ? names.slice(0, -1).join(", ") + ", & " + names[names.length - 1] : names[0];
    let out = joined + " (" + (year || "n.d.") + "). " + title + ". ";
    if (kind === "book") out += (city ? city + ": " : "") + (publisher || "");
    else if (kind === "web") out += (journal || publisher || "") + (url ? " Retrieved from " + url : "");
    else out += (journal || "") + (volume ? ", " + volume : "") + (issue ? "(" + issue + ")" : "") + (pages ? ", " + pages : "");
    return out.trimEnd() + ".";
  }
  // mla
  const names = auth.length === 0 ? "" : auth[0] + (auth.length > 1 ? ", et al." : "") + ".";
  let out = names + ' "' + title + '." ';
  if (kind === "book") out += (publisher || "") + ", " + (year || "") + ".";
  else if (kind === "web") out += (journal || publisher || "") + ", " + (year || "") + (url ? ", " + url : "") + ".";
  else out += (journal || "") + ", vol. " + (volume || "") + ", no. " + (issue || "") + ", " + (year || "") + ", pp. " + (pages || "") + ".";
  if (doi) out += " DOI: " + doi + ".";
  return out;
}

/** Deterministic academic-phrasing QA on a passage. */
export function academicCheck(text = "") {
  const issues = [];
  const passiveCount = (text.match(PASSIVE) || []).length;
  const firstPersonCount = (text.match(FIRST_PERSON) || []).length;
  const hedgingCount = (text.match(HEDGING) || []).length;
  const sentences = text.split(/[.!?。！？]+/).filter((s) => s.trim().length > 0).length;
  if (passiveCount > 0) issues.push(passiveCount + " passive-voice construction(s) found — consider whether the agent voice is intended.");
  if (firstPersonCount > 0) issues.push(firstPersonCount + " first/second-person pronoun(s) found — most academic registers avoid them (check the target venue).");
  if (hedgingCount > 0) issues.push(hedgingCount + " hedging word(s) found — fine for cautious claims; avoid over-hedging.");
  if (sentences > 0 && text.length / sentences > 160) issues.push("Average sentence length exceeds ~160 characters — consider splitting long sentences.");
  if (!/[.!?。！？]$/.test(text.trim())) issues.push("The passage does not end with sentence-final punctuation.");
  return { issues, passiveCount, firstPersonCount, hedgingCount, sentences, passed: issues.length === 0 };
}

/** Pre-submission checklist with completed items marked. */
export function submissionChecklist({ ethics = false, conflict = false, data = false, funding = false, formatting = false } = {}) {
  const items = [
    ["Ethics approval / consent statement is included", ethics],
    ["Conflict-of-interest declaration is present", conflict],
    ["Data availability statement covers reproducibility", data],
    ["Funding sources are acknowledged", funding],
    ["Formatting (template, references, figures) matches the venue guide", formatting],
  ];
  const lines = ["Pre-submission checklist:", ""];
  for (const [label, done] of items) {
    lines.push("- [" + (done ? "x" : " ") + "] " + label);
  }
  lines.push("", "Unchecked items must be resolved before submission.");
  return lines.join("\n");
}

/** Build a sorted, deduplicated reference list in a citation style. */
export function buildReferenceList({ style = "gb7714", entries = [] } = {}) {
  const list = (Array.isArray(entries) ? entries : []).filter((e) => e && (e.title || (Array.isArray(e.authors) ? e.authors.length : 0) > 0));
  const seen = new Set();
  const unique = [];
  for (const e of list) {
    const key = String(e.title || "") + "|" + String(Array.isArray(e.authors) ? e.authors[0] : e.authors || "") + "|" + String(e.year || "");
    if (seen.has(key.toLowerCase())) continue;
    seen.add(key.toLowerCase());
    unique.push(e);
  }
  unique.sort((a, b) => {
    const fa = String(Array.isArray(a.authors) ? a.authors[0] : a.authors || "").toLowerCase();
    const fb = String(Array.isArray(b.authors) ? b.authors[0] : b.authors || "").toLowerCase();
    if (fa !== fb) return fa < fb ? -1 : 1;
    const ya = String(a.year || "");
    const yb = String(b.year || "");
    if (ya !== yb) return ya < yb ? -1 : 1;
    return String(a.title || "") < String(b.title || "") ? -1 : 1;
  });
  const lines = unique.map((e, i) => (i + 1) + ". " + formatCitation({ style, ...e }));
  return "References (" + style + "):\n\n" + lines.join("\n") + (lines.length === 0 ? "\n(no entries)" : "");
}

function texEscape(s) {
  return String(s ?? "").replace(/([&%_#$])/g, "\\$1");
}

/** LaTeX table snippet (booktabs). */
export function latexTable({ columns = [], rows = [], caption = "", label = "" } = {}) {
  const cols = (Array.isArray(columns) ? columns : []).map((c) => String(c));
  const body = Array.isArray(rows) ? rows : [];
  const n = Math.max(cols.length, ...body.map((r) => (Array.isArray(r) ? r.length : 1)), 1);
  const lines = [
    "\\begin{table}[htbp]",
    "  \\centering",
    "  \\caption{" + texEscape(caption) + "}" + (label ? " \\label{" + texEscape(label) + "}" : ""),
    "  \\begin{tabular}{" + cols.map(() => "c").join("") + "}",
    "    \\toprule",
  ];
  if (cols.length > 0) lines.push("    " + cols.map(texEscape).join(" & ") + " \\\\");
  lines.push("    \\midrule");
  for (const r of body) {
    const cells = (Array.isArray(r) ? r : [r]).slice(0, n).map(texEscape);
    while (cells.length < n) cells.push("");
    lines.push("    " + cells.join(" & ") + " \\\\");
  }
  lines.push("    \\bottomrule", "  \\end{tabular}", "\\end{table}");
  return lines.join("\n");
}

/** LaTeX equation snippet (inline / display / align). */
export function latexEquation({ kind = "display", latex = "" } = {}) {
  const body = String(latex ?? "");
  if (kind === "inline") return "$" + body + "$";
  if (kind === "align") return "\\begin{align}\n" + body + "\n\\end{align}";
  return "\\begin{equation}\n" + body + "\n\\end{equation}";
}

/** LaTeX code listing snippet. */
export function latexCode({ language = "python", code = "" } = {}) {
  const body = String(code ?? "").replace(/\n+$/, "");
  return "\\begin{lstlisting}[language=" + String(language) + "]\n" + body + "\n\\end{lstlisting}";
}

/** LaTeX thebibliography snippet from citation entries. */
export function latexBibliography({ entries = [] } = {}) {
  const items = (Array.isArray(entries) ? entries : []).map((e, i) => {
    const key = "ref" + (i + 1);
    return "\\bibitem{" + key + "} " + formatCitation({ style: "gb7714", ...e });
  });
  if (items.length === 0) return "% (no bibliography entries)";
  return "\\begin{thebibliography}{99}\n" + items.join("\n") + "\n\\end{thebibliography}";
}
/** Analyze manuscript structure: heading levels, paragraph budget, outline coverage. */
export function analyzeStructure({ text = "", outlineSections = [], wordBudget = 0 } = {}) {
  const src = String(text);
  const headings = [];
  for (const line of src.split("\n")) {
    const m = line.match(/^(#{1,3})\s+(.+?)\s*$/);
    if (m) headings.push({ level: m[1].length, title: m[2].trim() });
  }
  const issues = [];
  if (headings.length === 0) issues.push("未检测到任何标题（H1-H3）");
  let prev = 0;
  for (const h of headings) {
    if (prev !== 0 && h.level > prev + 1) issues.push("标题层级跳级：" + h.title + "（H" + prev + " -> H" + h.level + "）");
    prev = h.level;
  }
  const h1 = headings.filter((h) => h.level === 1);
  if (h1.length > 1) issues.push("发现 " + h1.length + " 个 H1 标题，通常应只保留一个（论文标题）");
  const paragraphs = src.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !p.startsWith("#"));
  const counts = paragraphs.map((p) => p.replace(/\s+/g, "").length);
  const avgWords = counts.length > 0 ? Math.round(counts.reduce((a, b) => a + b, 0) / counts.length) : 0;
  const budget = Number(wordBudget) || 0;
  if (budget > 0) {
    counts.forEach((c, i) => {
      if (c > budget) issues.push("第 " + (i + 1) + " 段 " + c + " 字，超出预算 " + budget);
    });
  }
  const missing = [];
  for (const s of (Array.isArray(outlineSections) ? outlineSections : [])) {
    const label = String(s || "").trim();
    if (!label) continue;
    const found = headings.some((h) => h.title.toLowerCase().includes(label.toLowerCase()));
    if (!found) missing.push(label);
  }
  if (missing.length > 0) issues.push("大纲章节缺失：" + missing.join("、"));
  const report = [
    "# Structure check",
    "",
    "Headings: " + headings.length + " | paragraphs: " + counts.length + " | avg length: " + avgWords + " chars",
    "",
    headings.length > 0 ? "## Heading tree" : "",
    ...headings.map((h) => "  ".repeat(h.level - 1) + "- H" + h.level + " " + h.title),
    "",
    "## Issues",
    issues.length === 0 ? "- 无结构问题" : issues.map((i) => "- " + i).join("\n"),
  ].filter((l) => l !== "").join("\n");
  return { headings, paragraphs: counts.length, avgWords, missing, issues, passed: issues.length === 0, report };
}

/** Build a glossary of terms/abbreviations with first-occurrence definitions. */
export function buildGlossary({ text = "", minCount = 1, maxTerms = 40 } = {}) {
  const src = String(text);
  const defs = new Map();
  const patterns = [
    { re: /([A-Za-z][A-Za-z0-9-]*(?:\s+[A-Za-z][A-Za-z0-9-]*){0,4})\s*\(([A-Z][A-Za-z0-9-]{1,8})\)/g, term: 2, def: 1 },
    { re: /([A-Z][A-Za-z0-9-]{1,8})\s*\(([A-Za-z][A-Za-z0-9-]*(?:\s+[A-Za-z][A-Za-z0-9-]*){0,4})\)/g, term: 1, def: 2 },
    { re: /([\u4e00-\u9fff]{2,12})[（(]([A-Za-z][A-Za-z0-9\s-]{1,40})[)）]/g, term: 1, def: 2 },
  ];
  for (const p of patterns) {
    let m;
    while ((m = p.re.exec(src)) !== null) {
      const term = String(m[p.term] || "").trim();
      const def = String(m[p.def] || "").trim();
      if (!term || !def || term === def) continue;
      if (!defs.has(term)) defs.set(term, def);
    }
  }
  const counts = new Map();
  const candRe = /\b([A-Z]{2,6}|[a-z]+[A-Z][A-Za-z]*)\b/g;
  const stop = /^(?:THE|AND|OR|OF|IN|TO|IS|ARE|IT|AS|AT|BY|FOR|ON|WE|BE|ALL|NOT)$/;
  let m2;
  while ((m2 = candRe.exec(src)) !== null) {
    const t = m2[1];
    if (stop.test(t)) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const min = Math.max(1, Number(minCount) || 1);
  const entries = [...counts.entries()]
    .filter(([, c]) => c >= min)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(1, Number(maxTerms) || 40))
    .map(([term, count]) => ({ term, count, definition: defs.get(term) || "" }));
  const report = [
    "# Glossary",
    "",
    "| Term | Definition | Count |",
    "|------|------------|-------|",
    ...entries.map((e) => "| " + e.term + " | " + (e.definition || "-") + " | " + e.count + " |"),
  ].join("\n");
  return { entries, defined: entries.filter((e) => e.definition).length, report };
}