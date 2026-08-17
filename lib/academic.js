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
