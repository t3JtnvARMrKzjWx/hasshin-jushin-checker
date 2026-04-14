const fetchBtn = document.getElementById("fetchBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const inputText = document.getElementById("inputText");
const result = document.getElementById("result");

fetchBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    showMessage("アクティブなタブを取得できませんでした。");
    return;
  }

  chrome.tabs.sendMessage(tab.id, { type: "GET_POST_TEXT" }, (response) => {
    if (chrome.runtime.lastError) {
      inputText.value = "";
      showMessage("このページでは投稿文を取得できませんでした。手動で貼り付けてください。");
      return;
    }

    const text = response?.text || "";
    inputText.value = text;

    if (!text.trim()) {
      showMessage("投稿欄らしきテキストは見つかりませんでした。手動で貼り付けてください。");
      return;
    }

    showMessage("投稿文を取得しました。必要なら修正してから診断してください。");
  });
});

analyzeBtn.addEventListener("click", () => {
  const text = inputText.value.trim();

  if (!text) {
    showMessage("診断する文章を入力してください。");
    return;
  }

  const analysis = analyzeText(text);
  renderAnalysis(analysis);
});

function analyzeText(text) {
  const sentences = splitSentences(text);
  const sentenceLengths = sentences.map((s) => s.length);
  const avgSentenceLength =
    sentenceLengths.length > 0
      ? Math.round(sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length)
      : text.length;

  const abstractWords = [
    "構造", "制度", "本質", "社会", "認知", "文脈", "機能", "最適化",
    "責任", "秩序", "思想", "抽象", "原理", "前提", "設計", "層"
  ];

  const conflictWords = [
    "絶対", "必ず", "愚か", "ダメ", "終わってる", "許されない",
    "おかしい", "異常", "敵", "無能", "最悪"
  ];

  const hedgeWords = [
    "かもしれない", "と思う", "可能性", "一部", "場合がある", "だろう"
  ];

  const ambiguousSubjects = [
    "彼ら", "あいつら", "みんな", "世間", "日本人", "政府", "会社", "組織"
  ];

  const metrics = {
    length: text.length,
    sentenceCount: sentences.length,
    avgSentenceLength,
    abstractCount: countMatches(text, abstractWords),
    conflictCount: countMatches(text, conflictWords),
    hedgeCount: countMatches(text, hedgeWords),
    ambiguousSubjectCount: countMatches(text, ambiguousSubjects),
    hasQuestion: /[？?]/.test(text),
    hasExcessivePunctuation: /[!！]{2,}|[?？]{2,}/.test(text),
    hasLineBreaks: /\n/.test(text)
  };

  const readabilityNotes = [];
  const riskNotes = [];
  const audienceNotes = [];
  const rewriteSuggestions = [];

  let readabilityScore = 100;
  let riskScore = 0;

  if (metrics.length > 140) {
    readabilityScore -= 12;
    readabilityNotes.push("全体がやや長めです。標準読解層では途中で要点を見失う可能性があります。");
  }

  if (metrics.avgSentenceLength > 45) {
    readabilityScore -= 18;
    readabilityNotes.push("一文が長めです。1文1論点に分けた方が伝わりやすいです。");
  }

  if (metrics.abstractCount >= 3) {
    readabilityScore -= 10;
    riskScore += 8;
    readabilityNotes.push("抽象語が多めです。具体例を1つ入れると理解しやすくなります。");
    audienceNotes.push("高読解層には通りますが、標準層では『結局何が言いたいのか』がぼやけやすいです。");
  }

  if (metrics.conflictCount >= 1) {
    riskScore += 20;
    riskNotes.push("断定・対立的に読まれやすい語があります。敵味方の構図として受け取られる恐れがあります。");
    audienceNotes.push("感情反応が強い受信者には、内容より態度の問題として受け取られやすいです。");
  }

  if (metrics.ambiguousSubjectCount >= 1) {
    riskScore += 14;
    readabilityScore -= 8;
    riskNotes.push("主語が大きい、または曖昧です。『誰について言っているか』を具体化した方が安全です。");
    audienceNotes.push("標準層では、自分や自分の側が責められていると誤解される可能性があります。");
  }

  if (!metrics.hedgeCount && metrics.conflictCount === 0 && !metrics.hasQuestion) {
    riskScore += 8;
    riskNotes.push("言い切りが続く印象があります。少し緩衝表現を入れると摩擦を下げやすいです。");
  }

  if (metrics.hasExcessivePunctuation) {
    riskScore += 10;
    riskNotes.push("記号の強さが感情的圧力として読まれる恐れがあります。");
  }

  if (!metrics.hasLineBreaks && metrics.length > 80) {
    readabilityScore -= 8;
    readabilityNotes.push("改行がありません。視認性のために1〜2か所で改行すると読みやすくなります。");
  }

  if (readabilityNotes.length === 0) {
    readabilityNotes.push("読みやすさは概ね良好です。");
  }

  if (riskNotes.length === 0) {
    riskNotes.push("大きな誤読リスクは目立ちません。");
  }

  if (audienceNotes.length === 0) {
    audienceNotes.push("標準読解層にも比較的そのまま届きやすい文です。");
  }

  rewriteSuggestions.push(...buildRewriteSuggestions(text, metrics));

  const riskLevel = riskScore >= 35 ? "高" : riskScore >= 18 ? "中" : "低";

  return {
    metrics,
    readabilityScore: clamp(readabilityScore, 0, 100),
    riskScore: clamp(riskScore, 0, 100),
    riskLevel,
    readabilityNotes,
    riskNotes,
    audienceNotes,
    rewriteSuggestions
  };
}

function buildRewriteSuggestions(text, metrics) {
  const suggestions = [];

  const official = shortenSentences(text);
  const mass = simplifyAbstractTone(official);
  const safe = softenTone(official);

  suggestions.push({
    label: "公式向け",
    text: official
  });

  suggestions.push({
    label: "標準層向け",
    text: mass
  });

  suggestions.push({
    label: "炎上回避重視",
    text: safe
  });

  if (metrics.abstractCount >= 3) {
    suggestions.push({
      label: "補足案",
      text: "要するに何を言いたいかを一文で先に書き、その後で理由を書く形にすると伝わりやすいです。"
    });
  }

  return suggestions;
}

function shortenSentences(text) {
  return text
    .replace(/。/g, "。\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function simplifyAbstractTone(text) {
  let out = text;

  const replacements = [
    ["構造", "しくみ"],
    ["制度", "ルール"],
    ["本質", "大事な点"],
    ["認知", "受け取り方"],
    ["抽象", "少しむずかしい言い方"],
    ["前提", "話の土台"],
    ["設計", "作り方"]
  ];

  for (const [from, to] of replacements) {
    out = out.replaceAll(from, to);
  }

  if (!out.startsWith("要するに")) {
    out = `要するに、${out}`;
  }

  return shortenSentences(out);
}

function softenTone(text) {
  let out = text;

  const replacements = [
    ["である。", "だと思います。"],
    ["だ。", "です。"],
    ["違う", "少し違うように見えます"],
    ["おかしい", "疑問があります"],
    ["絶対", "かなり"],
    ["必ず", "多くの場合"]
  ];

  for (const [from, to] of replacements) {
    out = out.replaceAll(from, to);
  }

  if (!/個人/.test(out) && !/制度/.test(out)) {
    out = `個人の善悪というより、受け取られ方の問題として見ています。\n${out}`;
  }

  return shortenSentences(out);
}

function renderAnalysis(analysis) {
  result.classList.remove("hidden");

  const riskClass =
    analysis.riskLevel === "高"
      ? "risk-high"
      : analysis.riskLevel === "中"
      ? "risk-mid"
      : "risk-low";

  result.innerHTML = `
    <section class="section">
      <div class="section-title">診断結果</div>
      <div class="meta">
        <div class="meta-card">
          <div>読みやすさ</div>
          <div class="score">${analysis.readabilityScore}/100</div>
        </div>
        <div class="meta-card">
          <div>誤読リスク</div>
          <div class="score ${riskClass}">${escapeHtml(analysis.riskLevel)}</div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-title">読みやすさメモ</div>
      ${toList(analysis.readabilityNotes)}
    </section>

    <section class="section">
      <div class="section-title">誤読リスクメモ</div>
      ${toList(analysis.riskNotes)}
    </section>

    <section class="section">
      <div class="section-title">受信層別メモ</div>
      ${toList(analysis.audienceNotes)}
    </section>

    <section class="section">
      <div class="section-title">改善案</div>
      ${analysis.rewriteSuggestions
        .map(
          (s) => `
            <div class="rewrite-box">
              <div class="rewrite-label">${escapeHtml(s.label)}</div>
              <div class="rewrite-text">${escapeHtml(s.text)}</div>
            </div>
          `
        )
        .join("")}
    </section>

    <section class="section">
      <div class="section-title">内部指標</div>
      <ul>
        <li>文字数: ${analysis.metrics.length}</li>
        <li>文数: ${analysis.metrics.sentenceCount}</li>
        <li>平均文長: ${analysis.metrics.avgSentenceLength}</li>
        <li>抽象語数: ${analysis.metrics.abstractCount}</li>
        <li>対立語数: ${analysis.metrics.conflictCount}</li>
        <li>曖昧主語数: ${analysis.metrics.ambiguousSubjectCount}</li>
      </ul>
    </section>
  `;
}

function showMessage(message) {
  result.classList.remove("hidden");
  result.innerHTML = `<div class="message">${escapeHtml(message)}</div>`;
}

function splitSentences(text) {
  return text
    .split(/[。.!！?？\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function countMatches(text, terms) {
  let count = 0;

  for (const term of terms) {
    const pattern = new RegExp(escapeRegExp(term), "g");
    const matches = text.match(pattern);
    if (matches) {
      count += matches.length;
    }
  }

  return count;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toList(items) {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}
