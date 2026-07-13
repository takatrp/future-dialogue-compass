(() => {
"use strict";
const SUPPORTS = {
  successionPlan: {
    number: 1,
    title: "事業承継計画の整理",
    description: "関係者との合意形成、後継者育成、株式・資産の移行を時間軸に置いて整理します。"
  },
  shareTaxEstimate: {
    number: 2,
    title: "株価・税負担の概算",
    description: "自社株の評価と、贈与・相続を含む承継時の負担を概算し、論点を見える化します。"
  },
  valuationMeasures: {
    number: 3,
    title: "株価への対応策",
    description: "株価に影響する要因を確認し、実行時期と事業への影響を踏まえて選択肢を検討します。"
  },
  funding: {
    number: 4,
    title: "納税・買取資金の準備",
    description: "納税や株式買取に必要となる資金について、保険・資金計画などの準備方法を検討します。"
  },
  thirdParty: {
    number: 5,
    title: "第三者承継（M&A）の検討",
    description: "従業員・取引先・技術を残す方法の一つとして、第三者への承継可能性を検討します。"
  },
  businessTransfer: {
    number: 6,
    title: "事業譲渡の検討",
    description: "引き継ぐ事業や資産・負債の範囲を分け、必要な部分を承継する方法を検討します。"
  },
  closeLiquidate: {
    number: 7,
    title: "廃業・清算の準備",
    description: "他の承継手段と比較したうえで、雇用・取引先・資産・手続きへの影響を早めに整理します。"
  }
};

const NEEDS = {
  seniorOwner: "経営者の年齢や体力を踏まえ、将来の経営継続に備えたい",
  noSuccessor: "後継者候補が決まっていない",
  nonFamilyEmployees: "親族外の従業員が複数おり、雇用を守りたい",
  talentShortage: "人材の採用・育成に課題がある",
  costPressure: "原価・エネルギー価格の上昇で収益が圧迫されている",
  delayedInvestment: "設備・デジタル投資の遅れが気になる",
  cashFlow: "資金繰りや追加融資に不安がある",
  inheritance: "自社株を含む相続負担が気になる"
};

function initialState() {
  return {
    meta: { client: "", date: "", participants: "", facilitator: "" },
    outlook: "",
    outlookReason: "",
    timing: "",
    successor: "",
    hasSupport: "",
    successorWilling: "",
    taxEstimated: "",
    taxAffordable: "",
    thirdPartyCandidate: "",
    candidateChecks: [],
    thirdPartyChecks: [],
    leaveResources: "",
    resources: [],
    resourceNotes: "",
    fiveYearVision: "",
    needs: [],
    priorities: [],
    nonNegotiables: "",
    concerns: "",
    readiness: 3,
    urgency: 3,
    notes: "",
    nextAction: "",
    nextOwner: "",
    nextDate: "",
    updatedAt: ""
  };
}

const ALLOWED_ENUMS = {
  outlook: ["", "continue", "notContinue", "undecided"],
  timing: ["", "within1", "within3", "within5", "after5", "undecided"],
  successor: ["", "self", "family", "employee", "thirdParty", "undecided"],
  hasSupport: ["", "yes", "no", "unknown"],
  successorWilling: ["", "yes", "no", "unknown"],
  taxEstimated: ["", "yes", "no", "unknown"],
  taxAffordable: ["", "yes", "no", "unknown"],
  thirdPartyCandidate: ["", "yes", "no", "unknown"],
  leaveResources: ["", "yes", "no", "unknown"]
};

const ALLOWED_ARRAYS = {
  resources: ["人", "モノ", "カネ", "情報"],
  needs: Object.keys(NEEDS),
  priorities: ["従業員の雇用", "顧客・取引先", "社名・地域での信用", "技術・ノウハウ", "成長機会", "ご家族の安心", "手取り・経済条件", "実行時期"],
  candidateChecks: ["能力・適性", "意欲・覚悟", "借入・保証の承継", "株式取得資金"],
  thirdPartyChecks: ["決算・情報の透明性", "相手の資金力", "事業規模と進行ペース"]
};

function normalizeState(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const normalized = initialState();
  const textFields = [
    "outlookReason", "resourceNotes", "fiveYearVision", "nonNegotiables", "concerns",
    "notes", "nextAction", "nextOwner", "nextDate", "updatedAt"
  ];

  for (const field of textFields) {
    normalized[field] = typeof source[field] === "string" ? source[field] : "";
  }
  for (const [field, allowed] of Object.entries(ALLOWED_ENUMS)) {
    normalized[field] = allowed.includes(source[field]) ? source[field] : "";
  }
  for (const [field, allowed] of Object.entries(ALLOWED_ARRAYS)) {
    normalized[field] = Array.isArray(source[field])
      ? unique(source[field].filter((item) => typeof item === "string" && allowed.includes(item)))
      : [];
  }

  const meta = source.meta && typeof source.meta === "object" && !Array.isArray(source.meta) ? source.meta : {};
  for (const field of Object.keys(normalized.meta)) {
    normalized.meta[field] = typeof meta[field] === "string" ? meta[field] : "";
  }

  for (const field of ["readiness", "urgency"]) {
    normalized[field] = Number.isInteger(source[field]) && source[field] >= 1 && source[field] <= 5
      ? source[field]
      : 3;
  }

  return normalized;
}

function unique(values) {
  return [...new Set(values)];
}

function supportsFromKeys(keys) {
  return unique(keys).map((key) => ({ key, ...SUPPORTS[key] })).sort((a, b) => a.number - b.number);
}

function evaluateDialogue(state) {
  const supportKeys = [];
  const confirmations = [];
  let route = "方向性を一緒に探索する";
  let routeTone = "explore";

  if (state.outlook === "continue") {
    route = "事業を継続する前提で承継方法を比べる";
    routeTone = "continue";

    if (!state.timing) confirmations.push("承継を考える時期");
    if (!state.successor) confirmations.push("承継を担う候補");

    if (state.successor === "self") {
      supportKeys.push("successionPlan");
      if (state.hasSupport === "no") supportKeys.push("thirdParty", "businessTransfer");
      if (!state.hasSupport) confirmations.push("経営を支える人・体制の有無");
    }

    if (state.successor === "family" || state.successor === "employee") {
      supportKeys.push("successionPlan", "shareTaxEstimate");
      if (state.successorWilling === "no") supportKeys.push("thirdParty", "businessTransfer");
      if (state.successorWilling === "yes" && state.taxEstimated === "yes") {
        supportKeys.push("valuationMeasures", "funding");
        if (state.taxAffordable === "no") supportKeys.push("thirdParty", "businessTransfer");
      }
      if (!state.successorWilling) confirmations.push("候補者本人の意思");
      if ((state.candidateChecks ?? []).length < 4) confirmations.push("候補者の能力・意欲・借入承継・株式取得資金");
      if (state.successorWilling === "yes" && !state.taxEstimated) confirmations.push("自社株評価・税負担の概算");
      if (state.taxEstimated === "yes" && !state.taxAffordable) confirmations.push("納税・株式買取資金の見通し");
    }

    if (state.successor === "thirdParty") {
      supportKeys.push("thirdParty", "businessTransfer");
      if (!state.thirdPartyCandidate) confirmations.push("第三者候補や探索方法");
      if ((state.thirdPartyChecks ?? []).length < 3) confirmations.push("情報の透明性・相手の資金力・進行ペース");
    }

    if (state.successor === "undecided") {
      supportKeys.push("successionPlan", "thirdParty", "businessTransfer");
    }
  } else if (state.outlook === "notContinue") {
    routeTone = "not-continue";
    if (state.leaveResources === "yes") {
      route = "残したい経営資源から承継方法を考える";
      supportKeys.push("thirdParty", "businessTransfer");
      if (!state.resources?.length) confirmations.push("残したい経営資源（人・モノ・カネ・情報）");
    } else if (state.leaveResources === "no") {
      route = "廃業・清算を含め、影響と手順を比べる";
      supportKeys.push("closeLiquidate");
    } else {
      route = "事業を終える場合に何を残すかを話し合う";
      confirmations.push("従業員・設備・資金・顧客や技術を残す意思");
    }
  } else {
    supportKeys.push("successionPlan", "thirdParty", "businessTransfer");
    confirmations.push("5年後も事業を続けたいか");
  }

  if (state.needs?.includes("inheritance") && !supportKeys.includes("shareTaxEstimate")) {
    supportKeys.push("shareTaxEstimate");
  }
  if (!state.fiveYearVision?.trim()) confirmations.push("実現したい5年後の姿");
  if (!state.priorities?.length) confirmations.push("優先して守りたいもの");
  if (!state.nextAction?.trim()) confirmations.push("次回までの具体的な確認・行動");

  return {
    route,
    routeTone,
    supports: supportsFromKeys(supportKeys),
    confirmations: unique(confirmations),
    needs: (state.needs ?? []).map((key) => NEEDS[key]).filter(Boolean)
  };
}

function completionScore(state) {
  const fields = [
    Boolean(state.meta?.client?.trim()),
    Boolean(state.outlook),
    Boolean(state.outlookReason?.trim()),
    Boolean(state.fiveYearVision?.trim()),
    Boolean(state.priorities?.length),
    Boolean(state.concerns?.trim()),
    Boolean(state.nextAction?.trim())
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

function buildSummary(state) {
  const result = evaluateDialogue(state);
  const labels = {
    continue: "事業継続を中心に考える",
    notContinue: "事業を継続しない可能性を考える",
    undecided: "まだ決めていない"
  };
  const successorLabels = {
    self: "現経営者が当面継続",
    family: "親族",
    employee: "役員・従業員",
    thirdParty: "第三者",
    undecided: "候補は未定"
  };
  const lines = [
    "# 将来方向性 対話メモ",
    "",
    `- 会社・お客様: ${state.meta?.client || "未入力"}`,
    `- 対話日: ${state.meta?.date || "未入力"}`,
    `- 参加者: ${state.meta?.participants || "未入力"}`,
    `- 担当者: ${state.meta?.facilitator || "未入力"}`,
    "",
    "## 5年後の展望",
    `- 現時点の考え: ${labels[state.outlook] || "未選択"}`,
    `- その理由: ${state.outlookReason || "未入力"}`,
    `- 実現したい姿: ${state.fiveYearVision || "未入力"}`,
    ...(state.outlook === "continue" ? [`- 承継候補: ${successorLabels[state.successor] || "未選択"}`] : []),
    "",
    "## 現時点の対話仮説",
    `- ${result.route}`,
    "",
    "## 優先して守りたいもの",
    `- ${(state.priorities ?? []).join("、") || "未選択"}`,
    `- 譲れない条件: ${state.nonNegotiables || "未入力"}`,
    `- 気がかり: ${state.concerns || "未入力"}`,
    "",
    "## 考えられる検討テーマ",
    ...(result.supports.length
      ? result.supports.map((item) => `- ${item.number}. ${item.title}: ${item.description}`)
      : ["- 追加の対話から整理"]),
    "",
    "## 次回までの確認事項",
    ...(result.confirmations.length ? result.confirmations.map((item) => `- ${item}`) : ["- 主要事項を確認済み"]),
    "",
    "## 次の一歩",
    `- 行動: ${state.nextAction || "未入力"}`,
    `- 担当: ${state.nextOwner || "未入力"}`,
    `- 期限: ${state.nextDate || "未入力"}`,
    "",
    "## 対話メモ",
    state.notes || "未入力",
    "",
    "> このメモは対話時点の仮説整理です。税務・法務・M&A等の判断は、必要な資料を確認し専門家と検討してください。"
  ];
  return lines.join("\n");
}

const STORAGE_KEY = "future-dialogue-compass:v1";
const ARRAY_FIELDS = new Set(["resources", "needs", "priorities", "candidateChecks", "thirdPartyChecks"]);
const form = document.querySelector("#dialogueForm");
const stepPanels = [...document.querySelectorAll("[data-step]")];
const stepButtons = [...document.querySelectorAll("[data-step-target]")];
let currentStep = 0;
let saveTimer;

function today() {
  return new Date().toLocaleDateString("sv-SE");
}

function mergeState(value = {}) {
  return normalizeState(value);
}

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return mergeState(JSON.parse(stored));
  } catch {
    showToast("前回データを読み込めなかったため、新しい対話を開始しました。", true);
  }
  const fresh = initialState();
  fresh.meta.date = today();
  return fresh;
}

let state = loadState();

function setNestedValue(path, value) {
  const parts = path.split(".");
  if (parts.length === 1) {
    state[parts[0]] = value;
    return;
  }
  const [parent, child] = parts;
  state[parent] = { ...(state[parent] ?? {}), [child]: value };
}

function updateFromInput(input) {
  const { name } = input;
  if (!name) return;

  if (ARRAY_FIELDS.has(name)) {
    state[name] = [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((item) => item.value);
  } else if (input.type === "range") {
    setNestedValue(name, Number(input.value));
  } else if (input.type === "radio") {
    if (input.checked) setNestedValue(name, input.value);
  } else {
    setNestedValue(name, input.value);
  }

  state.updatedAt = new Date().toISOString();
  queueSave();
  render();
}

function syncInputs() {
  [...form.elements].forEach((input) => {
    if (!input.name) return;
    const value = input.name.includes(".")
      ? input.name.split(".").reduce((current, key) => current?.[key], state)
      : state[input.name];
    if (input.type === "checkbox") input.checked = Array.isArray(value) && value.includes(input.value);
    else if (input.type === "radio") input.checked = value === input.value;
    else input.value = value ?? "";
  });
}

function queueSave() {
  const status = document.querySelector("#saveStatus");
  status.textContent = "保存中…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      status.textContent = "保存済み";
    } catch {
      status.textContent = "保存できませんでした";
    }
  }, 180);
}

function setVisible(element, visible) {
  if (element) element.hidden = !visible;
}

function renderBranch() {
  const prompt = document.querySelector("#branchPrompt");
  const branchText = {
    continue: ["事業を継続する方向", "承継の時期と担い手を置き、本人の意思・能力・資金など未確認の条件を整理します。"],
    notContinue: ["事業を継続しない方向", "事業を終えることと、経営資源まで失うことは同じではありません。何を残したいかを確かめます。"],
    undecided: ["まだ決めていない", "迷いを分解し、判断に必要な事実と、先に話す相手を整理します。"],
    empty: ["5年後の展望から始めましょう", "前のステップで展望を選ぶと、ここに合わせた質問が表示されます。"]
  };
  const [title, description] = branchText[state.outlook || "empty"];
  prompt.innerHTML = `<strong>${title}</strong>${description}`;

  setVisible(document.querySelector("#continueBranch"), state.outlook === "continue");
  setVisible(document.querySelector("#notContinueBranch"), state.outlook === "notContinue");
  setVisible(document.querySelector("#undecidedBranch"), state.outlook === "undecided" || !state.outlook);

  setVisible(document.querySelector("#selfQuestions"), state.outlook === "continue" && state.successor === "self");
  setVisible(document.querySelector("#internalQuestions"), state.outlook === "continue" && ["family", "employee"].includes(state.successor));
  setVisible(document.querySelector("#thirdPartyQuestions"), state.outlook === "continue" && state.successor === "thirdParty");
  setVisible(document.querySelector("[data-requires-willing]"), state.successorWilling === "yes");
  setVisible(document.querySelector("[data-requires-tax]"), state.successorWilling === "yes" && state.taxEstimated === "yes");
  setVisible(document.querySelector("#resourceQuestions"), state.outlook === "notContinue" && state.leaveResources === "yes");
  setVisible(document.querySelector("#closureCaution"), state.outlook === "notContinue" && state.leaveResources === "no");
}

function renderSteps() {
  stepPanels.forEach((panel) => { panel.hidden = Number(panel.dataset.step) !== currentStep; });
  stepButtons.forEach((button) => {
    const step = Number(button.dataset.stepTarget);
    button.classList.toggle("active", step === currentStep);
    button.classList.toggle("complete", step < currentStep);
    button.setAttribute("aria-current", step === currentStep ? "step" : "false");
  });
  document.querySelector("#backButton").disabled = currentStep === 0;
  document.querySelector("#backButton").style.visibility = currentStep === 0 ? "hidden" : "visible";
  const next = document.querySelector("#nextButton");
  next.hidden = currentStep === stepPanels.length - 1;
  next.textContent = currentStep === stepPanels.length - 2 ? "まとめを見る →" : "次へ進む →";
  document.querySelector("#stepCounter").textContent = `${currentStep + 1} / ${stepPanels.length}`;
}

function appendTextTag(container, text, className = "") {
  const tag = document.createElement("span");
  tag.textContent = text;
  if (className) tag.className = className;
  container.append(tag);
}

function renderLiveSummary(result) {
  const route = document.querySelector("#liveRoute");
  route.textContent = state.outlook ? result.route : "まだ方向性は選ばれていません";

  const vision = document.querySelector("#liveVision");
  vision.textContent = state.fiveYearVision.trim() || "入力すると、ここに要約されます";
  vision.classList.toggle("emptyText", !state.fiveYearVision.trim());

  const priorities = document.querySelector("#livePriorities");
  priorities.replaceChildren();
  if (state.priorities.length) state.priorities.forEach((item) => appendTextTag(priorities, item));
  else appendTextTag(priorities, "未選択", "emptyTag");

  const confirmations = document.querySelector("#liveConfirmations");
  confirmations.replaceChildren();
  result.confirmations.slice(0, 4).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    confirmations.append(li);
  });
}

function renderResult(result) {
  document.querySelector("#resultRoute").textContent = result.route;
  const badgeLabels = { continue: "継続を軸に比較", "not-continue": "残すものから比較", explore: "方向性を探索" };
  document.querySelector("#routeBadge").textContent = badgeLabels[result.routeTone] ?? "対話仮説";

  const supports = document.querySelector("#supportCards");
  supports.replaceChildren();
  result.supports.forEach((support) => {
    const card = document.createElement("article");
    card.className = "supportCard";
    const number = document.createElement("span");
    number.className = "supportNumber";
    number.textContent = support.number;
    const body = document.createElement("div");
    const title = document.createElement("b");
    title.textContent = support.title;
    const description = document.createElement("p");
    description.textContent = support.description;
    body.append(title, description);
    card.append(number, body);
    supports.append(card);
  });

  const confirmationList = document.querySelector("#confirmationList");
  confirmationList.replaceChildren();
  const confirmationItems = result.confirmations.length ? result.confirmations : ["主要な対話項目を確認できました"];
  confirmationItems.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    confirmationList.append(li);
  });

  const needs = document.querySelector("#needsResult");
  needs.replaceChildren();
  result.needs.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    needs.append(li);
  });
  document.querySelector("#needsResultSection").hidden = result.needs.length === 0;
}

function renderCompletion() {
  const score = completionScore(state);
  document.querySelector("#completionLabel").textContent = `${score}%`;
  document.querySelector("#completionBar").style.width = `${score}%`;
  document.querySelector("#readinessOutput").textContent = `${state.readiness} / 5`;
  document.querySelector("#urgencyOutput").textContent = `${state.urgency} / 5`;
}

function render() {
  const result = evaluateDialogue(state);
  renderSteps();
  renderBranch();
  renderCompletion();
  renderLiveSummary(result);
  renderResult(result);
}

function goToStep(step) {
  currentStep = Math.max(0, Math.min(stepPanels.length - 1, step));
  renderSteps();
  document.querySelector("#dialogueForm").scrollIntoView({ behavior: "smooth", block: "start" });
}

function downloadText(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function safeFilename(value) {
  const clean = (value || "対話メモ").replace(/[\\/:*?"<>|]/g, "-").trim();
  return clean || "対話メモ";
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}

function showToast(message, isError = false) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.style.background = isError ? "#8b3e33" : "";
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 3200);
}

form.addEventListener("input", (event) => updateFromInput(event.target));
form.addEventListener("change", (event) => updateFromInput(event.target));

stepButtons.forEach((button) => button.addEventListener("click", () => goToStep(Number(button.dataset.stepTarget))));
document.querySelector("#backButton").addEventListener("click", () => goToStep(currentStep - 1));
document.querySelector("#nextButton").addEventListener("click", () => goToStep(currentStep + 1));

document.querySelector("#saveButton").addEventListener("click", () => {
  downloadText(`${safeFilename(state.meta.client)}-将来方向性.json`, JSON.stringify(state, null, 2), "application/json;charset=utf-8");
  showToast("入力データをJSONで保存しました。");
});

document.querySelector("#loadButton").addEventListener("click", () => document.querySelector("#fileInput").click());
document.querySelector("#fileInput").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid");
    state = mergeState(parsed);
    syncInputs();
    queueSave();
    render();
    showToast("対話データを読み込みました。");
  } catch {
    showToast("このJSONファイルは読み込めませんでした。", true);
  } finally {
    event.target.value = "";
  }
});

document.querySelector("#resetButton").addEventListener("click", () => {
  if (!window.confirm("現在の入力内容を消して、新しい対話を始めますか？")) return;
  state = initialState();
  state.meta.date = today();
  localStorage.removeItem(STORAGE_KEY);
  syncInputs();
  currentStep = 0;
  queueSave();
  render();
  showToast("新しい対話を開始しました。");
});

document.querySelector("#copyButton").addEventListener("click", async () => {
  await copyText(buildSummary(state));
  showToast("対話メモをコピーしました。");
});

document.querySelector("#markdownButton").addEventListener("click", () => {
  downloadText(`${safeFilename(state.meta.client)}-将来方向性.md`, buildSummary(state), "text/markdown;charset=utf-8");
  showToast("対話メモをMarkdownで保存しました。");
});

document.querySelector("#printButton").addEventListener("click", () => window.print());

syncInputs();
render();

})();
