import test from "node:test";
import assert from "node:assert/strict";
import { buildSummary, completionScore, evaluateDialogue, initialState, normalizeState } from "./dialogue-core.mjs";

test("親族承継で税負担を把握済みなら計画・評価・株価・資金を提示する", () => {
  const state = {
    ...initialState(),
    outlook: "continue",
    timing: "within3",
    successor: "family",
    successorWilling: "yes",
    taxEstimated: "yes",
    taxAffordable: "yes",
    fiveYearVision: "従業員と顧客を守る",
    priorities: ["従業員の雇用"],
    nextAction: "株価資料を確認"
  };
  assert.deepEqual(evaluateDialogue(state).supports.map((item) => item.number), [1, 2, 3, 4]);
});

test("継続せず経営資源を残す場合は第三者承継と事業譲渡を提示する", () => {
  const state = {
    ...initialState(),
    outlook: "notContinue",
    leaveResources: "yes",
    resources: ["人", "情報"],
    fiveYearVision: "雇用を残す",
    priorities: ["従業員の雇用"],
    nextAction: "引継ぎ対象を棚卸し"
  };
  assert.deepEqual(evaluateDialogue(state).supports.map((item) => item.number), [5, 6]);
});

test("継続せず経営資源も残さない場合は廃業・清算を提示する", () => {
  const state = { ...initialState(), outlook: "notContinue", leaveResources: "no" };
  assert.deepEqual(evaluateDialogue(state).supports.map((item) => item.number), [7]);
});

test("要確認事項は未回答の重要項目だけを重複なく返す", () => {
  const result = evaluateDialogue({ ...initialState(), outlook: "continue", successor: "employee" });
  assert.ok(result.confirmations.includes("候補者本人の意思"));
  assert.equal(result.confirmations.length, new Set(result.confirmations).size);
});

test("完成度とMarkdown要約を決定的に生成する", () => {
  const state = {
    ...initialState(),
    meta: { client: "テスト社", date: "2026-07-13", participants: "社長", facilitator: "担当者" },
    outlook: "undecided",
    outlookReason: "選択肢を知りたい",
    fiveYearVision: "事業を残したい",
    priorities: ["顧客・取引先"],
    concerns: "後継者",
    nextAction: "候補を整理"
  };
  assert.equal(completionScore(state), 100);
  const first = buildSummary(state);
  assert.equal(first, buildSummary(state));
  assert.match(first, /テスト社/);
  assert.match(first, /方向性を一緒に探索する/);
});

test("親回答を戻したとき非表示の資金回答を分岐結果へ使わない", () => {
  const state = {
    ...initialState(),
    outlook: "continue",
    successor: "employee",
    successorWilling: "unknown",
    taxEstimated: "yes",
    taxAffordable: "no"
  };
  assert.deepEqual(evaluateDialogue(state).supports.map((item) => item.number), [1, 2]);
});

test("非継続ルートの要約に以前の承継候補を残さない", () => {
  const state = {
    ...initialState(),
    outlook: "notContinue",
    successor: "thirdParty",
    leaveResources: "no"
  };
  assert.doesNotMatch(buildSummary(state), /承継候補: 第三者/);
});

test("資金繰り課題だけで第三者承継を自動提示しない", () => {
  const state = {
    ...initialState(),
    outlook: "notContinue",
    leaveResources: "no",
    needs: ["cashFlow"]
  };
  assert.deepEqual(evaluateDialogue(state).supports.map((item) => item.number), [7]);
});

test("読込データは型と選択肢を正規化し安全に評価できる", () => {
  const state = normalizeState({
    meta: { client: 123 },
    outlook: "unexpected",
    fiveYearVision: null,
    resources: { broken: true },
    priorities: ["従業員の雇用", "偽の選択肢"],
    readiness: 99
  });
  assert.equal(state.meta.client, "");
  assert.equal(state.outlook, "");
  assert.equal(state.fiveYearVision, "");
  assert.deepEqual(state.resources, []);
  assert.deepEqual(state.priorities, ["従業員の雇用"]);
  assert.equal(state.readiness, 3);
  assert.doesNotThrow(() => evaluateDialogue(state));
});
