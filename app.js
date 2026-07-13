import { buildSummary, completionScore, evaluateDialogue, initialState, normalizeState } from "./dialogue-core.mjs";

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
