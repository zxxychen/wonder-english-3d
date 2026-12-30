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

function buildGrowthSvgChart(sessList) {
  const recent = [...sessList].slice(0, 8).reverse();
  if (!recent.length) {
    return `<div style="font-size:13px;color:var(--text-muted);padding:16px 0;">完成至少 1 局 3D 探险后，此处将自动绘制宝贝开口频次与词汇掌握率曲线！</div>`;
  }
  const w = 520;
  const h = 155;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const stepX = recent.length > 1 ? innerW / (recent.length - 1) : 0;

  const covPts = recent.map((s, i) => {
    const x = padL + (recent.length > 1 ? i * stepX : innerW / 2);
    const pct = Math.max(0, Math.min(100, Number(s.stats?.coveragePct || 0)));
    const y = padT + innerH * (1 - pct / 100);
    return { x, y, pct, turns: Number(s.stats?.turns || 0), label: (s.createdAt || "").slice(5, 10) || `#${i + 1}` };
  });

  const maxTurns = Math.max(4, ...covPts.map((p) => p.turns));
  const polyCov = covPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaCov = `${padL},${padT + innerH} ${polyCov} ${covPts[covPts.length - 1].x.toFixed(1)},${padT + innerH}`;

  const bars = covPts
    .map((p) => {
      const bh = Math.max(4, (p.turns / maxTurns) * (innerH * 0.85));
      const by = padT + innerH - bh;
      return `<rect x="${(p.x - 10).toFixed(1)}" y="${by.toFixed(1)}" width="20" height="${bh.toFixed(1)}" rx="5" fill="rgba(79,110,247,0.22)" />`;
    })
    .join("");

  const dots = covPts
    .map(
      (p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#16a34a" stroke="#ffffff" stroke-width="2" />
      <text x="${p.x.toFixed(1)}" y="${Math.max(12, p.y - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="800" fill="#15803d">${p.pct}%</text>
      <text x="${p.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#64748b">${p.label}</text>`
    )
    .join("");

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;max-height:175px;display:block;" role="img" aria-label="孩子英语开口与词汇覆盖成长曲线">
      <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <line x1="${padL}" y1="${padT + innerH / 2}" x2="${w - padR}" y2="${padT + innerH / 2}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="#cbd5e1" />
      <text x="6" y="${padT + 4}" font-size="10" fill="#94a3b8">100%</text>
      <text x="10" y="${padT + innerH / 2 + 4}" font-size="10" fill="#94a3b8">50%</text>
      <text x="16" y="${padT + innerH + 4}" font-size="10" fill="#94a3b8">0%</text>
      ${bars}
      ${recent.length > 1 ? `<polygon points="${areaCov}" fill="rgba(22,163,74,0.12)" /><polyline points="${polyCov}" fill="none" stroke="#16a34a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />` : ""}
      ${dots}
    </svg>
    <div style="display:flex;gap:14px;font-size:12px;color:var(--text-muted);margin-top:4px;">
      <span>🟢 绿线：课本核心词覆盖率 (%)</span>
      <span>🔵 蓝柱：开口对话轮次</span>
    </div>`;
}

function renderGrowthOverview() {
  const wrap = document.getElementById("growth-overview-container");
  if (!wrap) return;
  const curChild = children.find((c) => c.id === activeChildId) || {};
  const masteredSet = new Set((curChild.masteredVocab || []).map((w) => String(w).toLowerCase()));
  for (const s of sessions) {
    for (const w of s.stats?.targetWordsUsed || []) masteredSet.add(String(w).toLowerCase());
  }
  const allUnitWords = [];
  const seen = new Set();
  for (const u of units) {
    for (const w of u.targetWords || []) {
      const k = String(w).toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        allUnitWords.push(w);
      }
    }
  }
  const masteredList = [...masteredSet];
  const pendingList = allUnitWords.filter((w) => !masteredSet.has(w.toLowerCase())).slice(0, 18);

  wrap.innerHTML = `
    <div class="grid-2" style="margin-bottom:16px;">
      <div class="card" style="margin-bottom:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <h3 style="margin:0;">📈 ${curChild.childName || "宝贝"} 英语成长趋势</h3>
          <span class="pill amber">${curChild.heroRank || "🌱 新手林克"}</span>
        </div>
        <div class="stat-row" style="margin-bottom:12px;">
          <div class="stat-box"><div class="num">🔥 ${curChild.streakDays || 0}</div><div class="lbl">连续打卡天数</div></div>
          <div class="stat-box"><div class="num">💎 ${curChild.totalStars || 0}</div><div class="lbl">累计宝石/星星</div></div>
          <div class="stat-box"><div class="num">📖 ${masteredList.length}</div><div class="lbl">已掌握词汇</div></div>
        </div>
        ${buildGrowthSvgChart(sessions)}
      </div>

      <div class="card" style="margin-bottom:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <h3 style="margin:0;">🗂️ 课本词汇掌握矩阵</h3>
          <button class="btn btn-primary btn-sm" id="copy-latest-wechat-btn">📋 复制微信成长战报</button>
        </div>
        <div style="font-size:12px;font-weight:800;color:#15803d;margin-bottom:6px;">✅ 已熟练开口掌握 (${masteredList.length})</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          ${masteredList.length ? masteredList.slice(0, 24).map((w) => `<span class="pill green">✓ ${w}</span>`).join("") : '<span style="font-size:13px;color:var(--text-muted);">等待点亮第一张金色词汇卡~</span>'}
        </div>
        <div style="font-size:12px;font-weight:800;color:var(--text-muted);margin-bottom:6px;">🔒 下次探险待解锁 (${pendingList.length})</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${pendingList.map((w) => `<span class="pill gray">${w}</span>`).join("")}
        </div>
      </div>
    </div>`;

  const copyBtn = document.getElementById("copy-latest-wechat-btn");
  if (copyBtn) {
    copyBtn.onclick = () => window.copyWechatReport(sessions[0]?.id || "", copyBtn);
  }
}

window.copyWechatReport = async (sessId, btnEl = null) => {
  const curChild = children.find((c) => c.id === activeChildId) || {};
  const s = sessions.find((x) => x.id === sessId) || sessions[0];
  const st = s?.stats || {};
  const used = (st.targetWordsUsed || curChild.masteredVocab || []).slice(0, 8).join(", ") || "继续加油";
  const text = [
    `🌟 WonderEnglish 3D 英语探险战报`,
    `🧒 小冒险家：${curChild.childName || "宝贝"} (${curChild.level || "L1"}) · ${curChild.heroRank || "🌱 新手林克"}`,
    `🔥 连续打卡：${curChild.streakDays || 1} 天 · 累计宝石：💎 ${curChild.totalStars || s?.collectedStars || 0}`,
    s ? `🗺️ 本次世界：${s.unitTitle} · 开口 ${st.turns || 0} 轮 · 覆盖率 ${st.coveragePct || 0}%` : "",
    `✅ 开口掌握词汇：${used}`,
    s?.report?.summary ? `💬 AI 点评：${s.report.summary}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await navigator.clipboard.writeText(text);
    if (btnEl) {
      const old = btnEl.textContent;
      btnEl.textContent = "✅ 已复制战报！";
      setTimeout(() => (btnEl.textContent = old), 2000);
    } else {
      alert("✅ 微信成长战报已复制到剪贴板，可直接粘贴发送给家人或老师！");
    }
  } catch {
    prompt("请复制下方微信成长战报：", text);
  }
};

function renderReports() {
  renderGrowthOverview();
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
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-sm" onclick="window.copyWechatReport('${s.id}', this)">📋 复制微信战报</button>
              <button class="btn btn-danger btn-sm" onclick="window.deleteSession('${s.id}')">删除记录</button>
            </div>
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
    const av = curChild.avatarStyle || {};
    if (document.getElementById("cfg-hero-class")) document.getElementById("cfg-hero-class").value = av.heroClass || "ranger";
    if (document.getElementById("cfg-pet-type")) document.getElementById("cfg-pet-type").value = av.petType || "floppy";
    if (document.getElementById("cfg-hat")) document.getElementById("cfg-hat").value = av.hat || "none";
    if (document.getElementById("cfg-back-prop")) document.getElementById("cfg-back-prop").value = av.backProp || "none";
    const eyeEl = document.getElementById("cfg-eyecare");
    if (eyeEl) eyeEl.value = curChild.eyeCareMinutes || 15;
    const rateEl = document.getElementById("cfg-tts-rate");
    if (rateEl) {
      const rVal = Number(curChild.ttsRate || 1.0);
      rateEl.value = rVal <= 0.9 ? "0.82" : rVal >= 1.1 ? "1.15" : "1.0";
    }
    const trickEl = document.getElementById("cfg-trickster-enabled");
    if (trickEl) trickEl.checked = curChild.tricksterEnabled !== false;
    const immEl = document.getElementById("cfg-immersion-en");
    if (immEl) immEl.checked = Boolean(curChild.defaultImmersionEn);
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

async function previewNeuralVoice(role, sampleText) {
  const msg = document.getElementById("tts-preview-msg");
  const rate = Number(document.getElementById("cfg-tts-rate")?.value || 1.0);
  if (msg) msg.textContent = "🔊 正在合成微软 Edge Neural 卡通音色...";
  try {
    const resp = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: sampleText, role, rate: 0.85 * rate }),
    });
    if (resp.ok && (resp.headers.get("content-type") || "").includes("audio/")) {
      const blob = await resp.blob();
      const audio = new Audio(URL.createObjectURL(blob));
      await audio.play();
      if (msg) msg.textContent = `✅ 正在播放 Edge Neural 真人卡通语音 (${role})`;
      return;
    }
  } catch {}
  if (msg) msg.textContent = "ℹ️ 当前离线无网络，自动使用浏览器本地英语语音试听";
  if ("speechSynthesis" in window) {
    const u = new SpeechSynthesisUtterance(sampleText);
    u.lang = "en-US";
    window.speechSynthesis.speak(u);
  }
}

document.getElementById("preview-tts-lead")?.addEventListener("click", () => {
  previewNeuralVoice("bear", "Hello adventurer! Welcome to Hyrule Fruit Village! Let's speak English together!");
});
document.getElementById("preview-tts-peer")?.addEventListener("click", () => {
  previewNeuralVoice("bunny", "Hi! I am Momo! Look at the sweet red apple! Let's play!");
});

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

const ORT_TEMPLATES = {
  ort_s1: {
    theme: "home",
    book: "牛津阅读树 ORT Stage 1: Floppy! At Home",
    words: "mum, dad, kipper, floppy, look, come, play, dog",
    sents: "Look at Floppy!\nCome here, Floppy!\nGood dog, Floppy!",
    interests: "刚起步学牛津树 Stage 1，喜欢小狗 Floppy 和温馨家庭场景",
    weak: "建立高频词 look / come / play 开口自信，单句不超过4个词",
  },
  ort_magic_key: {
    theme: "castle",
    book: "牛津阅读树 ORT Stage 2: The Magic Key",
    words: "key, magic, castle, glow, box, open, adventure, floppy",
    sents: "Look! The magic key is glowing!\nOpen the magic box, please!\nCome on, Floppy!",
    interests: "喜欢牛津树 Biff/Chip/Kipper、发光魔法钥匙与小狗 Floppy",
    weak: "鼓励孩子主动用 Look at / Open the 说完整短句",
  },
  ort_school: {
    theme: "school",
    book: "牛津阅读树 ORT Stage 3: Kipper's Sunshine School",
    words: "school, book, pencil, desk, read, write, teacher, friend",
    sents: "Good morning, Mrs. May!\nI have a red pencil and a book.\nLet's read a story!",
    interests: "喜欢 Mrs. May 老师的课堂和操场滑梯",
    weak: "巩固文具词汇和校园礼貌打招呼句型",
  },
  ort_ocean: {
    theme: "ocean",
    book: "牛津阅读树 ORT Stage 4: Under the Sea",
    words: "ocean, whale, fish, shell, swim, deep, pearl, treasure",
    sents: "Look at the deep blue ocean!\nThe little fish can swim fast.\nI see a shiny pearl inside the shell!",
    interests: "喜欢海底珊瑚王国、大鲸鱼、珍珠贝壳和彩色小鱼",
    weak: "练习 can swim / I see a ... 形容词描述句型",
  },
  ort_s5_dino: {
    theme: "dino",
    book: "牛津阅读树 ORT Stage 5: Dino Valley Rescue",
    words: "dinosaur, volcano, egg, giant, footprints, fossil, hide, rescue",
    sents: "Look at those giant dinosaur footprints!\nLet's rescue the baby egg near the volcano!",
    interests: "喜欢恐龙化石、巨型脚印和火山口恐龙蛋救援故事",
    weak: "练习多音节词汇拼读和情景救援表达",
  },
  ort_s6_space: {
    theme: "space",
    book: "牛津阅读树 ORT Stage 6: Gran's Space Rocket Quest",
    words: "rocket, planet, star, astronaut, launch, gravity, explore, mission",
    sents: "Gran is ready to launch the space rocket!\nIn space, low gravity lets us float like stars!",
    interests: "喜欢牛津树酷奶奶 Gran 的太空火箭和星球探索任务",
    weak: "鼓励使用 because / why 展开完整长句推理表达",
  },
};

document.getElementById("ort-template-select")?.addEventListener("change", (e) => {
  const tpl = ORT_TEMPLATES[e.target.value];
  if (!tpl) return;
  document.getElementById("r-theme").value = tpl.theme;
  document.getElementById("r-book").value = tpl.book;
  document.getElementById("r-words").value = tpl.words;
  document.getElementById("r-sents").value = tpl.sents;
  document.getElementById("r-interests").value = tpl.interests;
  document.getElementById("r-weak").value = tpl.weak;
});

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
  const eyeCareMinutes = Number(document.getElementById("cfg-eyecare")?.value || 15);
  const ttsRate = Number(document.getElementById("cfg-tts-rate")?.value || 1.0);
  const tricksterEnabled = document.getElementById("cfg-trickster-enabled")?.checked !== false;
  const defaultImmersionEn = Boolean(document.getElementById("cfg-immersion-en")?.checked);
  const curChild = children.find((c) => c.id === activeChildId) || {};
  const avatarStyle = {
    ...(curChild.avatarStyle || {}),
    heroClass: document.getElementById("cfg-hero-class")?.value || "ranger",
    petType: document.getElementById("cfg-pet-type")?.value || "floppy",
    hat: document.getElementById("cfg-hat")?.value || "none",
    backProp: document.getElementById("cfg-back-prop")?.value || "none",
  };
  await fetch("/api/children", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: activeChildId,
      childName: newName,
      level: newLevel,
      eyeCareMinutes,
      ttsRate,
      tricksterEnabled,
      defaultImmersionEn,
      avatarStyle,
    }),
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
  alert("✅ 孩子资料、护眼与分级设置已保存！");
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

document.getElementById("run-llm-voice-diag-btn")?.addEventListener("click", async () => {
  const out = document.getElementById("llm-voice-diag-result");
  if (!out) return;
  out.innerHTML = "⏳ 正在联调：大模型推理 → 4层牛津树防发散审计 → Edge Neural 语音合成...";
  try {
    const res = await fetch("/api/debug/llm-voice-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baseUrl: document.getElementById("cfg-base-url").value.trim(),
        model: document.getElementById("cfg-model").value.trim(),
        apiKey: document.getElementById("cfg-api-key").value.trim(),
        enabled: document.getElementById("cfg-llm-enabled").checked,
        unitId: document.getElementById("diag-ort-unit")?.value || "unit-ort-magic-key",
        testText: document.getElementById("diag-test-text")?.value.trim() || "Look! The magic key is glowing!",
      }),
    }).then((r) => r.json());
    const a = res.audit || {};
    const engBadge = res.engine === "llm" ? '<span class="pill green">真实大模型 API</span>' : '<span class="pill amber">内置分级兜底引擎</span>';
    const driftBadge = a.driftRepaired
      ? '<span class="pill amber">🛡️ 防发散护栏已自动拉回主线</span>'
      : a.onTopic !== false
        ? '<span class="pill green">🔒 防发散主线锁定通过</span>'
        : '<span class="pill">⚠️ 监测中</span>';
    out.innerHTML = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
        ${engBadge} ${driftBadge}
        <span class="pill">⏱️ 对话 ${res.llmLatencyMs}ms</span>
        <span class="pill">🎙️ 语音 ${res.ttsLatencyMs}ms (${res.audioBytes || 0}B)</span>
      </div>
      <div><strong>${res.npcName} (ORT Stage ${res.ortStage || "-"} · ${res.level}):</strong> "${res.reply}"</div>
      <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
        审计：${a.sentenceCount || 1}句 / 最长 ${a.maxWordsInSentence ?? a.maxWordsObserved ?? 0}词（上限 ${a.maxWordsAllowed || 6}）· 锚点词命中：${(a.anchorHits || []).join(", ") || "主线安全"}
        ${res.note ? `<br/>提示：${res.note}` : ""}
      </div>`;
    if (res.audioBase64) {
      const audio = new Audio(`data:audio/mpeg;base64,${res.audioBase64}`);
      audio.play().catch(() => {});
    }
  } catch (err) {
    out.innerHTML = `<span style="color:var(--danger);">联调失败：${err.message}</span>`;
  }
});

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
