/**
 * Parent Dashboard Controller (Multi-Family Tenant Scoped)
 * - Views child's learning reports + highlighted 1v1 advisor coaching notes
 * - Submits monthly 1v1 textbook customization requests & tracks delivery status
 * - Manages child's worlds, English level, and OpenAI/Ollama LLM configuration
 */

let config = null;
let children = [];
let activeChildId = new URLSearchParams(location.search).get("child") || "";
let units = [];
let sessions = [];
let myRequests = [];

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => (p.style.display = "none"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).style.display = "block";
  };
});

function renderReports() {
  const wrap = document.getElementById("reports-container");
  if (!sessions.length) {
    wrap.innerHTML = `<div class="card"><p>该学员还没有学习记录，点击右上角「进入宝贝专属 3D 世界」体验一局并生成复盘报告吧！</p></div>`;
    return;
  }

  wrap.innerHTML = sessions
    .map((s) => {
      const st = s.stats || {};
      const r = s.report || {};
      const usedBadges = (st.targetWordsUsed || []).map((w) => `<span class="pill green">✓ ${w}</span>`).join(" ");
      const missedBadges = (st.targetWordsMissed || []).map((w) => `<span class="pill gray">${w}</span>`).join(" ");

      const advisorHtml = s.advisorFeedback
        ? `<div style="background:linear-gradient(135deg,#eef2ff,#f5f3ff);border:1.5px solid #c7d2fe;border-radius:16px;padding:14px 16px;margin-bottom:14px;">
            <div style="font-size:13px;font-weight:900;color:#4338ca;margin-bottom:4px;">👩‍🏫 1v1 专属英语顾问点评</div>
            <div style="font-size:14px;line-height:1.65;color:#1e1b4b;">${s.advisorFeedback}</div>
          </div>`
        : "";

      const tipsHtml = (r.gentleTips || [])
        .map(
          (t) => `
          <div class="tip-card">
            <div><strong>宝贝原句：</strong>"${t.original || ""}"</div>
            <div style="color:#15803d;margin-top:4px;"><strong>建议表达：</strong>"${t.improved || ""}"</div>
            <div style="color:var(--text-muted);margin-top:4px;font-size:13px;">💡 ${t.reason || ""}</div>
          </div>`
        )
        .join("");

      const transcriptHtml = (s.transcript || [])
        .map(
          (line) =>
            `<div class="transcript-line ${line.role === "child" ? "child" : ""}">[${line.time || ""}] <strong>${line.speaker || line.role}:</strong> ${line.text}</div>`
        )
        .join("");

      return `
        <article class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="margin:0;">${s.unitTitle || "英语学习记录"}</h3>
                <span class="pill">${s.level || "L1"}</span>
                <span class="pill amber">⭐ ${s.collectedStars || 0} 颗星</span>
              </div>
              <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">
                宝贝：${s.childName || "宝贝"} · 时间：${s.createdAt || ""} · 时长：${Math.round((s.durationSec || 60) / 60)} 分钟
              </div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="window.deleteSession('${s.id}')">删除记录</button>
          </div>

          ${advisorHtml}

          <div class="stat-row">
            <div class="stat-box"><div class="num">${st.turns || 0}</div><div class="lbl">英语开口轮次</div></div>
            <div class="stat-box"><div class="num">${st.childWordCount || 0}</div><div class="lbl">开口总词数</div></div>
            <div class="stat-box"><div class="num">${st.coveragePct || 0}%</div><div class="lbl">课本核心词覆盖率</div></div>
            <div class="stat-box"><div class="num">${(st.targetWordsUsed || []).length}/${st.targetWordsTotal || 0}</div><div class="lbl">命中课本词汇</div></div>
          </div>

          <p style="font-size:15px;line-height:1.65;margin-bottom:14px;"><strong>📝 AI 综合评价：</strong>${r.summary || ""}</p>

          <div style="margin-bottom:14px;">
            <div style="font-size:13px;font-weight:800;color:var(--text-muted);margin-bottom:6px;">🎯 课本目标词汇掌握情况</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">${usedBadges} ${missedBadges}</div>
          </div>

          <div class="grid-2" style="margin-bottom:14px;">
            <div>
              <div style="font-size:14px;font-weight:800;margin-bottom:8px;">✨ 表达亮点</div>
              <ul style="padding-left:18px;line-height:1.7;font-size:14px;">
                ${(r.highlights || []).map((h) => `<li>${h}</li>`).join("")}
              </ul>
            </div>
            <div>
              <div style="font-size:14px;font-weight:800;margin-bottom:8px;">🏡 家庭日常延伸建议</div>
              <ul style="padding-left:18px;line-height:1.7;font-size:14px;">
                ${(r.homeActivities || []).map((a) => `<li>${a}</li>`).join("")}
              </ul>
            </div>
          </div>

          ${tipsHtml ? `<div style="margin-bottom:14px;"><div style="font-size:14px;font-weight:800;margin-bottom:8px;">🌱 温和纠偏与提升建议</div>${tipsHtml}</div>` : ""}

          ${
            Array.isArray(r.bedtimeScript) && r.bedtimeScript.length
              ? `<div style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:16px;padding:12px 16px;margin-bottom:14px;">
                  <div style="font-size:14px;font-weight:900;color:#15803d;margin-bottom:6px;">🌙 睡前 2 分钟亲子英语小剧本（照着念即可）</div>
                  ${r.bedtimeScript
                    .map(
                      (b) =>
                        `<div style="font-size:13px;line-height:1.65;margin-bottom:4px;"><strong>${b.role}：</strong><span style="color:#14532d;font-weight:700;">"${b.en}"</span> <span style="color:var(--text-muted);">（${b.cn}）</span></div>`
                    )
                    .join("")}
                </div>`
              : ""
          }

          <details>
            <summary style="cursor:pointer;font-weight:800;font-size:14px;color:var(--primary);margin-bottom:8px;">💬 查看本次完整对话记录（${(s.transcript || []).length} 条）</summary>
            <div class="transcript-box">${transcriptHtml || "暂无对话明细"}</div>
          </details>
        </article>`;
    })
    .join("");
}

function renderMyRequests() {
  const wrap = document.getElementById("my-requests-list");
  if (!myRequests.length) {
    wrap.innerHTML = "<p style='color:var(--text-muted);font-size:14px;'>还没有提交过月度定制需求，快在左侧告诉 1v1 顾问本月教材内容吧~</p>";
    return;
  }
  wrap.innerHTML = myRequests
    .map((r) => {
      const badge =
        r.status === "published"
          ? '<span class="pill green">✅ 已上线推送到电视</span>'
          : r.status === "drafted"
            ? '<span class="pill">🎨 顾问正在精修中</span>'
            : '<span class="pill amber">⏳ 已收到，待顾问定制</span>';
      return `
        <div style="border:1.5px solid #e2e8f0;border-radius:16px;padding:14px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <strong>${r.month} · ${r.textbookName}</strong>
            ${badge}
          </div>
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">
            主题风格：${r.favoriteTheme} · 词汇：${(r.targetWords || []).join(", ")}
          </div>
          ${r.advisorNotes ? `<div style="font-size:13px;background:#eef2ff;padding:8px 12px;border-radius:10px;color:#3730a3;margin-bottom:8px;">👩‍🏫 顾问留言：${r.advisorNotes}</div>` : ""}
          ${
            r.status === "published"
              ? `<a href="/tv?child=${encodeURIComponent(activeChildId)}" class="btn btn-primary btn-sm">📺 立即进入本月专属新世界</a>`
              : ""
          }
        </div>`;
    })
    .join("");
}

function renderTextbooks() {
  const curChild = children.find((c) => c.id === activeChildId);
  const wrap = document.getElementById("textbook-list");
  wrap.innerHTML = units
    .map((u) => {
      const active = curChild?.activeUnitId === u.id;
      const isOwned = u.ownerChildId === activeChildId;
      return `
        <div style="border:1.5px solid ${active ? "var(--primary)" : "#e2e8f0"};border-radius:16px;padding:14px;margin-bottom:12px;background:${active ? "#f5f8ff" : "#fff"};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <strong>${isOwned ? "★ 1v1 专属 · " : ""}${u.title}</strong>
            ${active ? '<span class="pill">当前电视默认世界</span>' : ""}
          </div>
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">${u.subtitle || ""} · 主题: ${u.theme}</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">
            ${(u.targetWords || []).map((w) => `<span class="pill gray">${w}</span>`).join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" onclick="window.activateUnit('${u.id}')">📺 设为当前世界并进入</button>
            ${units.length > 1 ? `<button class="btn btn-danger btn-sm" onclick="window.deleteUnit('${u.id}')">删除</button>` : ""}
          </div>
        </div>`;
    })
    .join("");
}

function populateSettings() {
  const curChild = children.find((c) => c.id === activeChildId);
  if (curChild) {
    document.getElementById("cfg-child-name").value = curChild.childName || "";
    document.getElementById("cfg-level").value = curChild.level || "L1";
  }
  if (!config) return;
  document.getElementById("cfg-auto-speak").checked = config.voice?.autoSpeak !== false;
  document.getElementById("cfg-cn-hint").checked = config.voice?.showChineseHint !== false;

  const llm = config.llm || {};
  document.getElementById("cfg-llm-enabled").checked = !!llm.enabled;
  document.getElementById("cfg-base-url").value = llm.baseUrl || "https://api.openai.com/v1";
  document.getElementById("cfg-model").value = llm.model || "gpt-4o-mini";
  document.getElementById("key-status-note").textContent = llm.hasApiKey
    ? `（已保存：${llm.apiKeyMasked}）`
    : "（当前未配置，使用内置演示引擎）";
}

window.activateUnit = async (unitId) => {
  await fetch("/api/children", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: activeChildId, activeUnitId: unitId }),
  });
  location.href = `/tv?child=${encodeURIComponent(activeChildId)}`;
};

window.deleteUnit = async (unitId) => {
  if (!confirm("确定删除这个课本世界吗？")) return;
  await fetch(`/api/textbooks/${unitId}`, { method: "DELETE" });
  await loadTenantData();
};

window.deleteSession = async (sessId) => {
  if (!confirm("确定删除这条学习报告吗？")) return;
  await fetch(`/api/sessions/${sessId}`, { method: "DELETE" });
  await loadTenantData();
};

document.getElementById("monthly-req-form").onsubmit = async (e) => {
  e.preventDefault();
  await fetch("/api/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      childId: activeChildId,
      month: document.getElementById("r-month").value.trim(),
      favoriteTheme: document.getElementById("r-theme").value,
      textbookName: document.getElementById("r-book").value.trim(),
      targetWords: document.getElementById("r-words").value.split(/[,，\s]+/).filter(Boolean),
      targetSentences: document.getElementById("r-sents").value.split("\n").map((s) => s.trim()).filter(Boolean),
      childInterests: document.getElementById("r-interests").value.trim(),
      weakPoints: document.getElementById("r-weak").value.trim(),
    }),
  });
  e.target.reset();
  alert("🎉 本月定制需求已提交！1v1 英语顾问在工作台（/studio）审核生成后将直接热推送到您家电视端。");
  await loadTenantData();
};

document.getElementById("unit-form").onsubmit = async (e) => {
  e.preventDefault();
  const saved = await fetch("/api/textbooks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ownerChildId: activeChildId,
      title: document.getElementById("u-title").value.trim(),
      subtitle: document.getElementById("u-subtitle").value.trim(),
      theme: document.getElementById("u-theme").value,
      targetWords: document.getElementById("u-words").value.split(/[,，\s]+/).filter(Boolean),
      targetSentences: document.getElementById("u-sentences").value.split("\n").map((s) => s.trim()).filter(Boolean),
      npcName: document.getElementById("u-npc-name").value.trim(),
      npcRole: document.getElementById("u-npc-role").value.trim(),
    }),
  }).then((r) => r.json());

  await fetch("/api/children", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: activeChildId, activeUnitId: saved.id }),
  });

  e.target.reset();
  alert(`🎉 新 3D 课本世界「${saved.title}」已生成并设为当前默认场景！`);
  await loadTenantData();
};

document.getElementById("save-profile-btn").onclick = async () => {
  const newName = document.getElementById("cfg-child-name").value.trim() || "宝贝";
  const newLevel = document.getElementById("cfg-level").value;
  await fetch("/api/children", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: activeChildId, childName: newName, level: newLevel }),
  });
  config = await fetch("/api/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      childName: newName,
      level: newLevel,
      voice: {
        autoSpeak: document.getElementById("cfg-auto-speak").checked,
        showChineseHint: document.getElementById("cfg-cn-hint").checked,
      },
    }),
  }).then((r) => r.json());
  alert("✅ 孩子资料与英语分级设置已保存！");
  await init();
};

document.getElementById("save-llm-btn").onclick = async () => {
  const apiKey = document.getElementById("cfg-api-key").value.trim();
  const llmPayload = {
    enabled: document.getElementById("cfg-llm-enabled").checked,
    baseUrl: document.getElementById("cfg-base-url").value.trim(),
    model: document.getElementById("cfg-model").value.trim(),
  };
  if (apiKey) llmPayload.apiKey = apiKey;

  config = await fetch("/api/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ llm: llmPayload }),
  }).then((r) => r.json());
  document.getElementById("cfg-api-key").value = "";
  populateSettings();
  alert("✅ 大模型 API 设置已保存！");
};

document.getElementById("test-llm-btn").onclick = async () => {
  const msgEl = document.getElementById("llm-test-msg");
  msgEl.textContent = "正在测试连接...";
  msgEl.style.color = "var(--text-muted)";
  const res = await fetch("/api/test-llm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      baseUrl: document.getElementById("cfg-base-url").value.trim(),
      model: document.getElementById("cfg-model").value.trim(),
      apiKey: document.getElementById("cfg-api-key").value.trim(),
    }),
  }).then((r) => r.json());
  msgEl.textContent = res.message || "";
  msgEl.style.color = res.ok ? "var(--success)" : "var(--danger)";
};

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.onclick = () => {
    document.getElementById("cfg-base-url").value = btn.dataset.url;
    document.getElementById("cfg-model").value = btn.dataset.model;
  };
});

async function loadTenantData() {
  document.getElementById("open-tv-link").href = `/tv?child=${encodeURIComponent(activeChildId)}`;
  [units, sessions, myRequests] = await Promise.all([
    fetch(`/api/textbooks?childId=${encodeURIComponent(activeChildId)}`).then((r) => r.json()),
    fetch(`/api/sessions?childId=${encodeURIComponent(activeChildId)}`).then((r) => r.json()),
    fetch(`/api/requests?childId=${encodeURIComponent(activeChildId)}`).then((r) => r.json()),
  ]);
  renderReports();
  renderMyRequests();
  renderTextbooks();
  populateSettings();
}

async function init() {
  [config, children] = await Promise.all([
    fetch("/api/config").then((r) => r.json()),
    fetch("/api/children").then((r) => r.json()),
  ]);
  if (!activeChildId || !children.some((c) => c.id === activeChildId)) {
    activeChildId = config.activeChildId || children[0]?.id || "";
  }
  const sel = document.getElementById("parent-child-select");
  sel.innerHTML = children.map((c) => `<option value="${c.id}" ${c.id === activeChildId ? "selected" : ""}>🧒 ${c.childName} (${c.level})</option>`).join("");
  sel.onchange = () => {
    activeChildId = sel.value;
    loadTenantData();
  };
  await loadTenantData();
}

init();
