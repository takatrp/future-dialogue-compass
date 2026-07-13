export const SUPPORTS = {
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

export const NEEDS = {
  seniorOwner: "経営者の年齢や体力を踏まえ、将来の経営継続に備えたい",
  noSuccessor: "後継者候補が決まっていない",
  nonFamilyEmployees: "親族外の従業員が複数おり、雇用を守りたい",
  talentShortage: "人材の採用・育成に課題がある",
  costPressure: "原価・エネルギー価格の上昇で収益が圧迫されている",
  delayedInvestment: "設備・デジタル投資の遅れが気になる",
  cashFlow: "資金繰りや追加融資に不安がある",
  inheritance: "自社株を含む相続負担が気になる"
};

export function initialState() {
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

export function normalizeState(value) {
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

export function evaluateDialogue(state) {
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

export function completionScore(state) {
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

export function buildSummary(state) {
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
