/**
 * 1v1 Consultant Studio & CRM Controller
 * - Manages seed families & child profiles
 * - Processes parent monthly customization requests with AI-assisted draft generation & OTA publishing
 * - Writes personalized 1v1 advisor coaching notes directly onto session reports
 */

let children = [];
let requests = [];
let sessions = [];
let activeDraft = null;
let activeReqFilter = "all";

const THEME_PREVIEW_NOTES = {
  castle: "🏰 牛津树魔法钥匙城堡 + 旋转巨型黄金魔法钥匙 + Biff/Chip/Kipper + Floppy 彩蛋",
  ocean: "🐠 珊瑚海底王国 + 游动热带鱼群 + 发光珍珠大贝壳 + 上升海底泡泡",
  school: "🏫 牛津树阳光校园 + 钟楼教室 + 字母黑板 + 操场滑梯与足球",
  sky: "☁️ 浮空左纳乌群岛 + 4道上升气流 + 天空单词环 + 滑翔伞",
  dino: "🌋 发光火山熔岩环 + 史前恐龙蕨类 + 天气魔法 + 古代神庙",
  space: "🚀 马里奥星际空间站 + 飞碟 + 陨石带 + 零重力星光",
  market: "🍎 海拉鲁阳光果蔬集市 + 烹饪锅 + 骑马草原 + 瀑布营地",
  zoo: "🐼 黏土风大象长颈鹿狮子野生动物园 + 骑马探索 + 呀哈哈",
  home: "🏡 蘑菇童话小屋 + 温馨庭院 + 生活场景对话",
  park: "🌈 海拉鲁阳光草坪公园 + 滑翔伞塔 + 宝箱寻宝",
};

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => (p.style.display = "none"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).style.display = "block";
  };
});

function statusBadge(st) {
  if (st === "published") return '<span class="pill green">✅ 已上线推送</span>';
  if (st === "drafted") return '<span class="pill">✏️ 草稿待发布</span>';
  return '<span class="pill amber">⏳ 待定制</span>';
}

function renderKpis() {
  document.getElementById("kpi-families").textContent = children.length;
  document.getElementById("kpi-pending").textContent = requests.filter((r) => r.status !== "published").length;
  document.getElementById("kpi-published").textContent = requests.filter((r) => r.status === "published").length;
  document.getElementById("kpi-sessions").textContent = sessions.length;
}

function renderRequests() {
  const wrap = document.getElementById("requests-list");
  const filtered = requests.filter((r) => {
    if (activeReqFilter === "pending") return r.status !== "published";
    if (activeReqFilter === "published") return r.status === "published";
    return true;
  });
  if (!filtered.length) {
    wrap.innerHTML = "<p style='color:var(--text-muted);'>当前筛选条件下暂无家长定制需求。</p>";
    return;
  }
  wrap.innerHTML = filtered
    .map(
      (r) => `
      <div style="border:1.5px solid #e2e8f0;border-radius:16px;padding:14px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <strong>${r.month} · ${r.childName}（${r.parentName || "家长"}）</strong>
          ${statusBadge(r.status)}
        </div>
        <div style="font-size:14px;font-weight:700;margin-bottom:4px;">📘 ${r.textbookName}</div>
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">
          偏好主题：<strong>${r.favoriteTheme}</strong> · 兴趣：${r.childInterests || "未填"}<br/>
          薄弱点：${r.weakPoints || "无特殊说明"}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">
          ${(r.targetWords || []).map((w) => `<span class="pill gray">${w}</span>`).join("")}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="window.generateDraft('${r.id}')">🪄 AI 生成 3D 场景包草稿</button>
          <a href="/tv?child=${encodeURIComponent(r.childId)}" target="_blank" class="btn btn-ghost btn-sm">📺 ${r.publishedUnitId ? "电视端验货" : "预览定制世界"}</a>
        </div>
      </div>`
    )
    .join("");
}

function renderFamilies() {
  const wrap = document.getElementById("families-list");
  wrap.innerHTML = children
    .map(
      (c) => `
      <div style="border:1.5px solid #e2e8f0;border-radius:16px;padding:14px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <strong style="font-size:16px;">🧒 ${c.childName} (${c.age || 6}岁)</strong>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <span class="pill">${c.level}</span>
            <span class="pill amber">${c.heroRank || "🌱 新手林克"}</span>
            <span class="pill green">👀 ${c.eyeCareMinutes || 15}分钟护眼</span>
          </div>
        </div>
        <div style="font-size:13px;color:var(--text-muted);line-height:1.65;margin-bottom:10px;">
          家长：${c.parentName || "-"}（${c.contact || "-"}）· 套餐：${c.plan || "1v1 月度版"}<br/>
          专属造型：👗 ${c.avatarStyle?.heroClass || "ranger"} · 👑 ${c.avatarStyle?.hat || "无"} · 🪽 ${c.avatarStyle?.backProp || "无"} · 🐾 ${c.avatarStyle?.petName || "Floppy"} (${c.avatarStyle?.petType || "floppy"})<br/>
          学习活跃：🔥 连续 ${c.streakDays || 0} 天 · 💎 ${c.totalStars || 0} 宝石 · 📖 已掌握 ${(c.masteredVocab || []).length} 词<br/>
          在学教材：${c.textbookSeries || "-"} · 兴趣：${c.interests || "-"}<br/>
          已交付月度世界：${(c.monthlyWorlds || []).map((m) => `${m.month}`).join("、") || "默认世界"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="/tv?child=${encodeURIComponent(c.id)}" target="_blank" class="btn btn-primary btn-sm">📺 专属电视端</a>
          <a href="/parent?child=${encodeURIComponent(c.id)}" target="_blank" class="btn btn-ghost btn-sm">👨‍👩‍👧 专属家长端</a>
        </div>
      </div>`
    )
    .join("");
}

function renderCoaching() {
  const wrap = document.getElementById("coaching-list");
  if (!sessions.length) {
    wrap.innerHTML = "<p>暂无学习记录。</p>";
    return;
  }
  wrap.innerHTML = sessions
    .map((s) => {
      const st = s.stats || {};
      return `
        <div style="border:1.5px solid #e2e8f0;border-radius:16px;padding:16px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <strong>${s.childName} · ${s.unitTitle}</strong>
            <span class="pill">${s.level} · 覆盖率 ${st.coveragePct || 0}% · ${s.createdAt}</span>
          </div>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">AI 总结：${s.report?.summary || ""}</p>
          <div class="form-group" style="margin-bottom:8px;">
            <label>🌟 1v1 英语顾问专属点评（将直接高亮推送给家长）</label>
            <textarea class="form-control" id="fb-${s.id}" rows="2" placeholder="输入对孩子本次表现的 1v1 鼓励与下周场景调整计划...">${s.advisorFeedback || ""}</textarea>
          </div>
          <button class="btn btn-success btn-sm" onclick="window.saveFeedback('${s.id}')">💾 保存并推送至家长报告</button>
        </div>`;
    })
    .join("");
}

window.generateDraft = async (reqId) => {
  const res = await fetch(`/api/requests/${reqId}/draft`, { method: "POST" }).then((r) => r.json());
  if (!res.draft) {
    alert("生成草稿失败");
    return;
  }
  activeDraft = res.draft;
  document.getElementById("editor-empty").style.display = "none";
  document.getElementById("publish-form").style.display = "block";
  document.getElementById("pub-req-id").value = reqId;
  document.getElementById("pub-target-child").textContent = `🎯 定制对象：${res.request.childName} · ${res.request.month} 月专属场景包`;
  document.getElementById("pub-title").value = activeDraft.title || "";
  document.getElementById("pub-subtitle").value = activeDraft.subtitle || "";
  document.getElementById("pub-theme").value = activeDraft.theme || "dino";
  document.getElementById("pub-npc-name").value = activeDraft.npcName || "Buddy";
  document.getElementById("pub-npc-glb").value = activeDraft.npcs?.[0]?.glbUrl || "";
  document.getElementById("pub-words").value = (activeDraft.targetWords || []).join(", ");
  document.getElementById("pub-sentences").value = (activeDraft.targetSentences || []).join("\n");
  document.getElementById("pub-advisor-notes").value = `已根据本月教材与兴趣定制好专属 3D 世界，电视端已实时热更新上线！`;
  await loadAll();
};

document.getElementById("publish-form").onsubmit = async (e) => {
  e.preventDefault();
  const reqId = document.getElementById("pub-req-id").value;
  if (!reqId || !activeDraft) return;

  const updatedNpcName = document.getElementById("pub-npc-name").value.trim() || activeDraft.npcName;
  const npcGlb = document.getElementById("pub-npc-glb").value.trim();
  if (activeDraft.npcs && activeDraft.npcs[0]) {
    activeDraft.npcs[0].name = updatedNpcName;
    activeDraft.npcs[0].glbUrl = npcGlb;
  }

  const unitPayload = {
    ...activeDraft,
    title: document.getElementById("pub-title").value.trim(),
    subtitle: document.getElementById("pub-subtitle").value.trim(),
    theme: document.getElementById("pub-theme").value,
    npcName: updatedNpcName,
    npcGlbUrl: npcGlb,
    targetWords: document.getElementById("pub-words").value.split(/[,，\s]+/).filter(Boolean),
    targetSentences: document.getElementById("pub-sentences").value.split("\n").map((s) => s.trim()).filter(Boolean),
  };

  const res = await fetch(`/api/requests/${reqId}/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      unit: unitPayload,
      advisorNotes: document.getElementById("pub-advisor-notes").value.trim(),
    }),
  }).then((r) => r.json());

  alert(`🚀 专属 3D 世界「${res.unit?.title}」已 OTA 热推送至 ${res.child?.childName} 的电视端！`);
  document.getElementById("publish-form").style.display = "none";
  document.getElementById("editor-empty").style.display = "block";
  activeDraft = null;
  await loadAll();
};

document.getElementById("child-form").onsubmit = async (e) => {
  e.preventDefault();
  const saved = await fetch("/api/children", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      childName: document.getElementById("c-name").value.trim(),
      age: Number(document.getElementById("c-age").value || 6),
      parentName: document.getElementById("c-parent").value.trim(),
      contact: document.getElementById("c-contact").value.trim(),
      level: document.getElementById("c-level").value,
      eyeCareMinutes: Number(document.getElementById("c-eyecare").value || 15),
      textbookSeries: document.getElementById("c-textbook").value.trim(),
      interests: document.getElementById("c-interests").value.trim(),
      avatarStyle: { tunicColor: document.getElementById("c-color").value },
    }),
  }).then((r) => r.json());
  e.target.reset();
  alert(`✅ 学员「${saved.childName}」已入驻！专属电视链接：/tv?child=${saved.id}`);
  await loadAll();
};

window.saveFeedback = async (sessId) => {
  const txt = document.getElementById(`fb-${sessId}`).value;
  await fetch(`/api/sessions/${sessId}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ advisorFeedback: txt }),
  });
  alert("✅ 1v1 顾问点评已保存并实时同步到家长报告！");
  await loadAll();
};

document.getElementById("pub-theme")?.addEventListener("change", (e) => {
  const note = document.getElementById("pub-theme-preview");
  if (note) note.textContent = THEME_PREVIEW_NOTES[e.target.value] || "🏔️ 含古代神庙、烹饪锅与动态天气";
});

document.getElementById("clean-words-btn")?.addEventListener("click", () => {
  const inp = document.getElementById("pub-words");
  if (!inp) return;
  const cleaned = [...new Set(
    inp.value
      .replace(/[;；、\n\r]+/g, ",")
      .split(/[,，\s]+/)
      .map((w) => w.replace(/[^a-zA-Z\-']/g, "").toLowerCase().trim())
      .filter((w) => w.length >= 2)
  )];
  inp.value = cleaned.join(", ");
});

document.querySelectorAll(".req-filter-btn").forEach((btn) => {
  btn.onclick = () => {
    activeReqFilter = btn.dataset.filter || "all";
    document.querySelectorAll(".req-filter-btn").forEach((b) => {
      b.className = b === btn ? "btn btn-primary btn-sm req-filter-btn" : "btn btn-ghost btn-sm req-filter-btn";
    });
    renderRequests();
  };
});

async function loadAll() {
  [children, requests, sessions] = await Promise.all([
    fetch("/api/children").then((r) => r.json()),
    fetch("/api/requests").then((r) => r.json()),
    fetch("/api/sessions").then((r) => r.json()),
  ]);
  renderKpis();
  renderRequests();
  renderFamilies();
  renderCoaching();
}

loadAll();
