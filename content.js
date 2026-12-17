!(function () {
  "use strict";
  if (window.__BOSS_DELIVERY_ASSISTANT_LOADED__) return;
  function t() {
    return location.pathname.includes("/jobs");
  }
  function e() {
    return location.pathname.includes("/chat");
  }
  window.__BOSS_DELIVERY_ASSISTANT_LOADED__ = !0;
  const n = [
    "不限",
    "在线",
    "刚刚活跃",
    "今日活跃",
    "3日内活跃",
    "本周活跃",
    "本月活跃",
    "半年前活跃",
  ];
  const autoClickedChatDialogButtons = new WeakSet();
  let a = !1,
    o = !1,
    r = !1,
    i = null;
  const c = new Set(),
    s = (t) => new Promise((e) => setTimeout(e, t)),
    l = (t, e) => t + Math.random() * (e - t);
  function u(t) {
    if (!t) return;
    const e = [],
      n = (t) => {
        if (!t || "A" !== t.tagName || !t.getAttribute) return;
        const n = t.getAttribute("href");
        n &&
          /^\s*javascript:/i.test(n) &&
          (e.push([t, n]), t.removeAttribute("href"));
      };
    try {
      n(t);
      let e = t.parentElement;
      for (; e; ) (n(e), (e = e.parentElement));
      (t.querySelectorAll && t.querySelectorAll("a").forEach(n), t.click());
    } catch (t) {}
    for (const [t, n] of e)
      try {
        t.setAttribute("href", n);
      } catch (t) {}
  }
  function d(t, e = 3e3) {
    return new Promise((n) => {
      let a = "function" == typeof t ? t() : document.querySelector(t);
      if (a) return n(a);
      const o = setTimeout(() => {
          (r.disconnect(), n(null));
        }, e),
        r = new MutationObserver(() => {
          ((a = "function" == typeof t ? t() : document.querySelector(t)),
            a && (clearTimeout(o), r.disconnect(), n(a)));
        });
      r.observe(document.body, { childList: !0, subtree: !0 });
    });
  }
  function m(t) {
    return Array.from(String(t || ""))
      .map((t) => {
        const e = t.codePointAt(0);
        return e >= 57393 && e <= 57402 ? String(e - 57393) : t;
      })
      .join("");
  }
  function y(t) {
    return m(t)
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (t) =>
        String.fromCharCode(t.charCodeAt(0) - 65248),
      )
      .replace(/[－—–~～至]/g, "-")
      .replace(/\s+/g, "")
      .toLowerCase();
  }
  function b(t, e) {
    for (const n of e) {
      const e = t.querySelector(n)?.textContent?.trim();
      if (e) return e;
    }
    return "";
  }
  const JOB_DESCRIPTION_SELECTORS = [
    ".job-sec-text",
    ".job-description",
    ".job-detail-content",
    ".job-detail",
    ".job-desc",
    ".job-sec",
    "[class*='job-sec-text']",
    "[class*='job-description']",
    "[class*='job-detail']",
    "[class*='job-desc']",
  ];
  const JOB_DESCRIPTION_LABELS = [
    "岗位职责",
    "职位描述",
    "任职要求",
    "岗位要求",
    "工作内容",
    "专业要求",
    "技能要求",
  ];
  function cleanJobText(t) {
    return String(t || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s*\n+/g, "\n")
      .trim();
  }
  function extractJobDescription(t = document) {
    const e = new Set();
    const descriptionCandidates = new Set();
    const add = (t) => {
      if (!t || e.has(t)) return;
      const n = cleanJobText(t.innerText || t.textContent);
      if (n.length >= 20 && n.length <= 20000) e.add(n);
    };
    const addExplicit = (t) => {
      const e = cleanJobText(t.innerText || t.textContent);
      if (e.length >= 20 && e.length <= 20000) descriptionCandidates.add(e);
    };
    for (const r of JOB_DESCRIPTION_SELECTORS)
      t.querySelectorAll?.(r).forEach(addExplicit);
    if (descriptionCandidates.size) {
      const r = (t) =>
        JOB_DESCRIPTION_LABELS.reduce((e, n) => e + (t.includes(n) ? 1 : 0), 0);
      return (
        [...descriptionCandidates].sort(
          (t, e) => r(e) - r(t) || t.length - e.length,
        )[0] || ""
      );
    }
    if (!e.size) {
      t.querySelectorAll?.("section, article, dl, div").forEach((t) => {
        if (
          t.id === "bossAssistant-panel" ||
          t.closest?.("#bossAssistant-panel")
        )
          return;
        const n = cleanJobText(t.innerText || t.textContent);
        if (
          n.length >= 20 &&
          n.length <= 12000 &&
          JOB_DESCRIPTION_LABELS.some((t) => n.includes(t))
        )
          e.add(n);
      });
    }
    const score = (t) =>
      JOB_DESCRIPTION_LABELS.reduce((e, n) => e + (t.includes(n) ? 1 : 0), 0);
    let description = "";
    for (const t of e) {
      if (
        score(t) > 0 &&
        (!description ||
          score(t) > score(description) ||
          (score(t) === score(description) && t.length < description.length))
      )
        description = t;
    }
    return description;
  }
  async function readJobDescription(previous = "", expectedTitle = "") {
    return (
      (await d(() => {
        const t = extractJobDescription();
        const titleMatches = expectedTitle && [
          ".position-name",
          ".job-name",
          ".job-title",
          "[class*='job-name']",
        ].some((selector) =>
          [...document.querySelectorAll(selector)].some(
            (element) => y(element.textContent) === y(expectedTitle),
          ),
        );
        return t && (titleMatches || t !== previous)
          ? t
          : null;
      }, 5000)) || ""
    );
  }
  function extractJobRequirements(t) {
    const e = [
      ".job-limit",
      ".job-limit-item",
      ".job-card-tags",
      ".job-card-footer .tag-list",
      ".job-info",
      ".job-require",
      ".tag-box",
      "[class*='job-card-tags']",
      "[class*='job-limit']",
      "[class*='job-info']",
      "[class*='job-require']",
      "[class*='tag-box']",
      "[class*='tag-list']",
    ];
    const cardTagSelectors = [
      ".job-card-tags",
      ".job-card-footer .tag-list",
      ".job-limit",
      ".job-limit-item",
      ".job-require",
      ".tag-box",
      "[class*='job-card-tags']",
      "[class*='job-limit']",
      "[class*='job-require']",
      "[class*='tag-box']",
      "[class*='tag-list']",
    ];
    const n = new Set();
    const cardTags = new Set();
    for (const a of e) {
      for (const e of t.querySelectorAll(a)) {
        const t = e.textContent?.trim();
        t && t.length <= 100 && n.add(t);
        e.querySelectorAll("li, span").forEach((t) => {
          const e = t.textContent?.trim();
          e && n.add(e);
        });
      }
    }
    for (const selector of cardTagSelectors) {
      for (const container of t.querySelectorAll(selector)) {
        const tagElements = [
          ...(container.matches?.("li, span") ? [container] : []),
          ...container.querySelectorAll("li, span"),
        ];
        for (const element of tagElements) {
          const tag = cleanJobText(element.innerText || element.textContent);
          if (tag && tag.length <= 60 && !/[\r\n]/.test(tag)) cardTags.add(tag);
        }
      }
    }
    const a = [...n];
    return {
      experience:
        a.filter((t) =>
          /经验不限|不限经验|无需经验|应届|实习|在校|\d+(?:\.\d+)?-\d+(?:\.\d+)?年|\d+(?:\.\d+)?年(?:(?:及)?以上|以下|以内)?/.test(
            y(t),
          ),
        ).sort((left, right) => left.length - right.length)[0] || "",
      education:
        a.filter((t) =>
          /学历不限|不限学历|无学历要求|博士|硕士|研究生|本科|学士|大专|专科|中专|中技|高中|初中/.test(
            y(t),
          ),
        ).sort((left, right) => left.length - right.length)[0] || "",
      cardTags: [...cardTags].slice(0, 20),
    };
  }
  function parseExperienceRequirement(t) {
    const e = y(t);
    if (!e) return null;
    if (/经验不限|不限经验|无需经验/.test(e)) return { unlimited: !0 };
    const n = e.match(/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)年/);
    if (n) return { min: Number(n[1]), max: Number(n[2]) };
    const a = e.match(/(\d+(?:\.\d+)?)年(?:及)?以上/);
    if (a) return { min: Number(a[1]), max: Number.POSITIVE_INFINITY };
    const o = e.match(/(\d+(?:\.\d+)?)年(?:以内|以下)/);
    if (o) return { min: 0, max: Number(o[1]) };
    const r = e.match(/(\d+(?:\.\d+)?)年/);
    return r
      ? { min: Number(r[1]), max: Number(r[1]) }
      : /应届|在校|实习/.test(e)
        ? { min: 0, max: 0 }
        : null;
  }
  function matchesExperience(t, e) {
    if (!Number.isFinite(e)) return !0;
    const n = parseExperienceRequirement(t);
    if (!n) return !1;
    if (n.unlimited) return !0;
    return n.max <= e || (n.min <= e && e <= n.max);
  }
  const EDUCATION_ALIASES = {
    本科: ["本科", "学士"],
    专科: ["专科", "大专"],
    硕士: ["硕士", "研究生"],
  };
  function matchesEducation(t, e) {
    if (!e.length || e.includes("学历不限")) return !0;
    const n = y(t);
    if (!n) return !1;
    if (/学历不限|不限学历|无学历要求/.test(n)) return e.includes("学历不限");
    return e.some((t) =>
      (EDUCATION_ALIASES[t] || [t]).some((t) => n.includes(y(t))),
    );
  }
  function f(t, e = "info") {
    const n = document.getElementById("bossAssistant-log");
    if (n) {
      const a = document.createElement("div");
      for (
        a.className = "bossAssistant-log-line " + e,
          a.textContent = `[${new Date().toLocaleTimeString()}] ${t}`,
          n.appendChild(a);
        n.children.length > 200;

      )
        n.removeChild(n.firstChild);
      n.scrollTop = n.scrollHeight;
    }
    try {
      chrome.runtime
        .sendMessage({ type: "POPUP_LOG", text: t, level: e })
        .catch(() => {});
    } catch (t) {}
    console.log("[Boss直聘投递助手]", t);
  }
  function isRecruiterActivityTag(value) {
    const tag = String(value || "")
      .trim()
      .replace(/\s+/g, "")
      .replace(/^boss/i, "");
    return (
      n.slice(1).some((status) => status === tag) ||
      /^(?:\d+(?:\.\d+)?分钟|\d+(?:\.\d+)?小时)前活跃$/.test(tag)
    );
  }
  function isJobEducationTag(value) {
    const tag = String(value || "").replace(/\s+/g, "");
    return /学历不限|不限学历|无学历要求|博士|硕士|研究生|本科|学士|大专|专科|中专|中技|高中|初中/.test(
      tag,
    );
  }
  function requestAiScreening(t) {
    return new Promise((e) => {
      try {
        const { education: _education, ...jobForAi } = t;
        const job = {
          ...jobForAi,
          cardTags: Array.isArray(t.cardTags)
            ? t.cardTags.filter(
                (tag) =>
                  !isRecruiterActivityTag(tag) && !isJobEducationTag(tag),
              )
            : t.cardTags,
        };
        chrome.runtime.sendMessage({ type: "AI_SCREEN_JOB", job }, (n) => {
          if (chrome.runtime.lastError)
            return e({ ok: !1, error: chrome.runtime.lastError.message });
          e(n || { ok: !1, error: "AI 后台没有返回结果" });
        });
      } catch (t) {
        e({ ok: !1, error: t.message || "AI 后台不可用" });
      }
    });
  }
  function requestAiPermission(t) {
    return new Promise((e) => {
      try {
        chrome.runtime.sendMessage(
          { type: "AI_REQUEST_PERMISSION", endpoint: t },
          (n) => {
            if (chrome.runtime.lastError)
              return e({ ok: !1, error: chrome.runtime.lastError.message });
            e(n || { ok: !1, error: "AI 接口授权没有返回结果" });
          },
        );
      } catch (t) {
        e({ ok: !1, error: t.message || "AI 接口授权失败" });
      }
    });
  }
  function aiResultReason(t) {
    const e = [
      ...(t.reasons || []),
      t.matchedRequirements?.length
        ? `匹配：${t.matchedRequirements.join("、")}`
        : "",
      t.missingRequirements?.length
        ? `缺口：${t.missingRequirements.join("、")}`
        : "",
    ].filter(Boolean);
    return e.join("；") || "AI 未提供详细理由";
  }
  function g(t) {
    const e = extractJobRequirements(t);
    return {
      title: b(t, [".job-name", ".job-title", "[class*='job-name']"]),
      company: b(t, [
        ".boss-name",
        ".company-name",
        ".company-name a",
        ".company-info .name",
        ".company-info a",
        ".company-text .name",
        ".company-text a",
        "[class*='company-name']",
        "[class*='company'] a",
      ]),
      location: b(t, [
        ".job-address-desc",
        ".company-location",
        ".job-area",
        ".job-location",
        "[class*='location']",
      ]),
      salary: m(
        b(t, [
          ".salary",
          ".job-salary",
          ".job-limit .red",
          ".job-info .salary",
          "[class*='salary']",
        ]),
      ),
      experience: e.experience,
      education: e.education,
      cardTags: e.cardTags,
      description: "",
    };
  }
  function p(t, e) {
    const n = y(t.title),
      a = y(t.location),
      o = y(t.company);
    if (!n) return { ok: !1, reason: "无标题" };
    const r = e.includeKeywords || [];
    if (r.length && !r.some((t) => t && n.includes(y(t))))
      return {
        ok: !1,
        reason: `标题未含关键词（${e.includeKeywords.join("/")}）`,
      };
    const i = (e.excludeTitleKeywords || []).find((t) => t && n.includes(y(t)));
    if (i) return { ok: !1, reason: `标题命中排除词（${i}）` };
    const c = e.locationKeywords || [];
    if (c.length && !c.some((t) => t && a.includes(y(t))))
      return {
        ok: !1,
        reason: `工作地不符（${t.location || "未知"}，要求 ${e.locationKeywords.join("/")}）`,
      };
    const d = e.experienceYears;
    if (Number.isFinite(d)) {
      if (!t.experience)
        return { ok: !1, reason: "职位工作年限未识别，无法匹配年限条件" };
      if (!matchesExperience(t.experience, d))
        return {
          ok: !1,
          reason: `工作年限不符（${t.experience}，候选人 ${d} 年）`,
        };
    }
    const h = e.educationLevels || [];
    if (h.length && !matchesEducation(t.education, h)) {
      if (!t.education)
        return { ok: !1, reason: "职位学历要求未识别，无法匹配学历条件" };
      return {
        ok: !1,
        reason: `学历要求不符（${t.education}，选择 ${h.join("/")}）`,
      };
    }
    const s = e.excludeCompanyKeywords || [];
    if (s.length && s.some((t) => t && o.includes(y(t))))
      return { ok: !1, reason: `公司命中排除词（${t.company}）` };
    if (null != e.salaryMin || null != e.salaryMax) {
      const n = (function (t) {
        const e = y(t);
        if (!e || /面议|薪资面谈|可议|待遇面议/.test(e)) return null;
        const n = [...e.matchAll(/(\d+(?:\.\d+)?)/g)]
          .map((t) => Number(t[1]))
          .filter((t) => Number.isFinite(t));
        if (!n.length) return null;
        let a;
        a = /天|日薪/.test(e)
          ? (t) => (21.75 * t) / 1e3
          : /万/.test(e)
            ? (t) => 10 * t
            : /k|千/.test(e)
              ? (t) => t
              : (t) => (t >= 1e3 ? t / 1e3 : t);
        const o = a(n[0]),
          r = a(n[1] ?? n[0]);
        return { min: Math.min(o, r), max: Math.max(o, r) };
      })(t.salary);
      if (n) {
        if (null != e.salaryMin && n.max < e.salaryMin)
          return {
            ok: !1,
            reason: `薪资偏低（${t.salary}，要求≥${e.salaryMin}K）`,
          };
        if (null != e.salaryMax && n.min > e.salaryMax)
          return {
            ok: !1,
            reason: `薪资偏高（${t.salary}，要求≤${e.salaryMax}K）`,
          };
      } else if (!e.matchSalaryUnknown)
        return { ok: !1, reason: `薪资无法解析（${t.salary || "空"}）` };
    }
    return { ok: !0 };
  }
  function h() {
    return Array.from(
      document.querySelectorAll(
        "li.job-card-box, [class*='job-card-box'], .job-card-wrapper, ul.job-list-box > li",
      ),
    );
  }
  function w() {
    const t = document.querySelector(".boss-online-tag");
    if (t && "在线" === t.textContent.trim()) return "在线";
    const e = document.querySelector(".boss-active-time")?.textContent?.trim();
    return e || "未知";
  }
  function S(t, e) {
    const n = e.activityStatus || ["不限"];
    return (
      !(n.length && !n.includes("不限")) ||
      ("未知" !== t && n.some((e) => t.includes(e) || e.includes(t)))
    );
  }
  async function x(t) {
    try {
      t ||
        (t =
          document.querySelector(".position-name")?.textContent?.trim() ||
          document.querySelector(".job-name")?.textContent?.trim() ||
          "");
      let e = await d(
        () =>
          [...document.querySelectorAll(".toolbar-btn")].find(
            (t) => "发简历" === t.textContent.trim(),
          ),
        3e3,
      );
      if (!e) return (f("未找到「发简历」按钮，跳过", "warn"), !1);
      if (
        e.classList.contains("unable") &&
        (f("发简历按钮暂不可用，3秒后重试…"),
        await s(3e3),
        (e = await d(
          () =>
            [...document.querySelectorAll(".toolbar-btn")].find(
              (t) => "发简历" === t.textContent.trim(),
            ),
          3e3,
        )),
        !e || e.classList.contains("unable"))
      )
        return (f("对方未回复，无权发送简历", "warn"), !1);
      (u(e), await s(l(800, 1200)));
      const n = document.querySelector(".panel-resume.sentence-popover");
      if (n) {
        f("只有一份附件简历，确认发送");
        const t = n.querySelector(".btn-sure-v2");
        return !!t && (u(t), X(await Storage.bumpResumeStats()), !0);
      }
      const a = await d("ul.resume-list", 6e3);
      if (!a) return (f("未找到简历列表", "warn"), !1);
      const o = Array.from(a.querySelectorAll("li.list-item"));
      if (!o.length) return (f("简历列表为空", "warn"), !1);
      let r = t
        ? (function (t, e) {
            try {
              const n = (function (t) {
                const e = String(t || "").replace(
                    /[\s,，.。:：;；""''\[\]\(\)\{\}]/g,
                    "",
                  ),
                  n = [];
                for (let t = 0; t < e.length - 1; t++)
                  n.push(e.substring(t, t + 2));
                return n;
              })(e.toLowerCase());
              for (const e of n)
                for (const n of t) {
                  const t = n.querySelector(".resume-name");
                  if (t && t.textContent.trim().toLowerCase().includes(e))
                    return (
                      f(`智能匹配简历: "${t.textContent.trim()}" 依据: "${e}"`),
                      n
                    );
                }
              return null;
            } catch (t) {
              return (f(`简历匹配出错: ${t.message}`, "warn"), null);
            }
          })(o, t)
        : null;
      (r ||
        ((r = o[0]),
        f(
          `使用第一个简历: "${r.querySelector(".resume-name")?.textContent?.trim() || "未知"}"`,
        )),
        u(r),
        await s(l(600, 1e3)));
      const i = await d("button.btn-v2.btn-sure-v2.btn-confirm", 3e3);
      return i
        ? i.disabled
          ? (f("发送按钮不可用", "warn"), !1)
          : (u(i),
            f("已发送附件简历", "success"),
            X(await Storage.bumpResumeStats()),
            !0)
        : (f("未找到简历发送确认按钮", "warn"), !1);
    } catch (t) {
      return (f(`发送附件简历出错: ${t.message}`, "error"), !1);
    }
  }
  async function z() {
    const t = document.querySelector(".chat-message .im-list");
    return !!t && t.querySelectorAll("li.message-item.item-friend").length > 0;
  }
  function v() {
    try {
      const t = document.querySelector(".chat-message .im-list");
      if (!t) return !1;
      const e = Array.from(t.querySelectorAll("li.message-item.item-friend"));
      if (0 === e.length) return !1;
      return null !== e[e.length - 1].querySelector(".message-card-wrap");
    } catch (t) {
      return !1;
    }
  }
  async function k() {
    try {
      const t = document.querySelector(".chat-message .im-list");
      if (!t) return (f("未找到聊天容器"), !1);
      const e = Array.from(t.querySelectorAll("li.message-item.item-friend"));
      if (0 === e.length) return (f("未找到HR消息"), !1);
      const n = e[e.length - 1].querySelectorAll(".card-btn");
      if (!n || 0 === n.length) return (f("未找到卡片按钮"), !1);
      for (const t of n)
        if ("同意" === t.textContent.trim())
          return (u(t), await s(l(800, 1200)), f("已点击同意按钮"), !0);
      return (f('未找到"同意"按钮'), !1);
    } catch (t) {
      return (f(`处理卡片消息出错: ${t.message}`, "error"), !1);
    }
  }
  function C(t) {
    return t.querySelector(".name-text")?.textContent?.trim() || "未知";
  }
  function $(t) {
    const e = C(t),
      n = (function (t) {
        return (
          t.querySelector(".name-box span:nth-child(2)")?.textContent?.trim() ||
          ""
        );
      })(t);
    return `${e}-${n}`.toLowerCase();
  }
  async function E(t) {
    (u(t.querySelector(".figure, .avatar, .name-text, .name-box") || t),
      await s(l(1500, 2500)));
  }
  function M() {
    const t = document.querySelector("a.op-btn-chat, .op-btn-chat");
    if (t && null !== t.offsetParent && "立即沟通" === t.textContent.trim())
      return t;
    for (const t of document.querySelectorAll(
      "a.op-btn-chat, button, a[class*='btn']",
    ))
      if (null !== t.offsetParent && "立即沟通" === t.textContent.trim())
        return t;
    return null;
  }
  async function A(config = {}) {
    const findStay = () =>
      [
        ...document.querySelectorAll(
          "button, a, [role='button'], .default-btn",
        ),
      ].find(
        (button) =>
          button.textContent.replace(/\s+/g, "") === "留在此页" &&
          button.getClientRects().length &&
          getComputedStyle(button).visibility === "visible",
      );
    const configuredMin = Number(config.intervalMin);
    const configuredMax = Number(config.intervalMax);
    const maxWait = Number.isFinite(configuredMax)
      ? Math.max(0, configuredMax)
      : 5;
    const minWait = Math.min(
      Number.isFinite(configuredMin) ? Math.max(0, configuredMin) : 3,
      maxWait,
    );
    let found = false,
      clicked = false,
      absentSince = null,
      clickAt = null,
      nextClick = 0,
      timeout = 15000;
    for (let elapsed = 0; elapsed < timeout; ) {
      if (!a || r) return false;
      const button = findStay();
      if (clicked && !button) {
        if (absentSince === null) absentSince = elapsed;
        if (elapsed - absentSince >= 500) {
          f("已点击「留在此页」，弹窗已关闭");
          return true;
        }
      } else {
        absentSince = null;
      }
      if (button) {
        if (!found) {
          found = true;
          const waitSeconds = l(minWait, maxWait);
          clickAt = elapsed + 1000 * waitSeconds;
          timeout = clickAt + 15000;
          f(`等待 ${waitSeconds.toFixed(1)} 秒后点击「留在此页」`);
        }
        if (
          !button.disabled &&
          button.getAttribute("aria-disabled") !== "true" &&
          elapsed >= clickAt &&
          elapsed >= nextClick
        ) {
          u(button);
          clicked = true;
          nextClick = elapsed + 1000;
        }
      } else if (
        T() ||
        B() ||
        (!found && document.querySelector(".chat-block-dialog"))
      )
        return true;
      const pollDelay =
        clickAt !== null && clickAt > elapsed
          ? Math.min(250, clickAt - elapsed)
          : 250;
      await s(pollDelay);
      elapsed += pollDelay;
    }
    f(
      clicked
        ? "「留在此页」点击后弹窗仍未关闭，停止投递"
        : "等待「留在此页」按钮超时，停止投递",
      "warn",
    );
    return false;
  }
  function q(t = null) {
    const e =
      t ||
      Array.from(document.querySelectorAll(".chat-block-dialog")).find((t) => {
        if (!t || "true" === t.getAttribute("aria-hidden")) return !1;
        try {
          const e = window.getComputedStyle(t);
          return "none" !== e.display && "hidden" !== e.visibility && "0" !== e.opacity;
        } catch (t) {
          return !0;
        }
      });
    if (!e) return !1;
    if (!t) {
      try {
        const t = window.getComputedStyle(e);
        if ("none" === t.display || "hidden" === t.visibility || "0" === t.opacity)
          return !1;
      } catch (t) {}
    }
    const n = Array.from(
      e.querySelectorAll(
        ".chat-block-footer a, a.sure-btn, .default-btn.sure-btn, .chat-block-footer button, button",
      ),
    ).filter((t) => {
      if (!t || t.disabled || "true" === t.getAttribute("aria-disabled")) return !1;
      try {
        const e = window.getComputedStyle(t);
        return "none" !== e.display && "hidden" !== e.visibility && "0" !== e.opacity;
      } catch (t) {
        return !0;
      }
    });
    const o =
      n.find((t) => /^(好|确定|知道|我知道了)$/.test((t.textContent || "").replace(/\s+/g, "").trim())) ||
      n[0];
    if (!o || autoClickedChatDialogButtons.has(o)) return !1;
    autoClickedChatDialogButtons.add(o);
    const r =
      e.querySelector(".chat-block-body")?.textContent?.trim().slice(0, 40) || "";
    return (f("📪 关闭沟通提示弹窗" + (r ? "（" + r + "）" : "")), u(o), !0);
  }
  function autoDismissChatQuotaDialog() {
    const t = Array.from(document.querySelectorAll(".chat-block-dialog")).find((t) => {
      if (!t || "true" === t.getAttribute("aria-hidden")) return !1;
      try {
        const e = window.getComputedStyle(t);
        if ("none" === e.display || "hidden" === e.visibility || "0" === e.opacity)
          return !1;
      } catch (t) {}
      const e = (t.querySelector(".chat-block-body")?.textContent || t.textContent || "")
        .replace(/\s+/g, "")
        .trim();
      return /温馨提示|沟通机会|已与\d+位?BOSS沟通|还剩\d+次/.test(e);
    });
    return !!t && q(t);
  }
  function watchChatQuotaDialog() {
    if (!document.body || document.body.__bossAssistantChatQuotaWatcher) return;
    document.body.__bossAssistantChatQuotaWatcher = !0;
    autoDismissChatQuotaDialog();
    new MutationObserver(() => autoDismissChatQuotaDialog()).observe(document.body, {
      childList: !0,
      subtree: !0,
      attributes: !0,
      attributeFilter: ["class", "style", "aria-hidden", "disabled"],
    });
  }
  function T() {
    const t = document.querySelector(".chat-block-dialog");
    if (t) {
      const e = (t.textContent || "").trim();
      if (/无法进行沟通|明天再来/.test(e)) return t;
    }
    return null;
  }
  function L(t) {
    (f(
      `⛔ ${(t.querySelector(".chat-block-body")?.textContent || "").trim() || "无法进行沟通"}`,
      "error",
    ),
      f("检测到「无法进行沟通」，已达直聘每日沟通上限，自动停止投递", "error"),
      (i = "已达每日沟通上限"));
    const e = t.querySelector(
      ".chat-block-footer a, a.sure-btn, .default-btn.sure-btn, button",
    );
    (e && u(e),
      (a = !1),
      W(),
      Storage.updateState({ isRunning: !1, pausedOnCaptcha: !1 }).catch(
        () => {},
      ),
      chrome.runtime.sendMessage({ type: "STOP" }).catch(() => {}));
  }
  function B() {
    if ("not-allowed" === document.body.style.cursor) return !0;
    try {
      if ("not-allowed" === window.getComputedStyle(document.body).cursor)
        return !0;
    } catch (t) {}
    const t = document.body.innerText || "";
    return !!/请完成.*验证|安全验证|滑块验证|拖动滑块|访问异常/.test(t);
  }
  async function j(t = 500) {
    const e = h().length;
    let n = e,
      o = 0,
      i = 50 * Math.floor(e / 50) + 50;
    for (let e = 0; e < 150 && a && !r; e++) {
      (window.scrollTo(0, document.documentElement.scrollHeight),
        await s(300),
        window.scrollTo(
          0,
          Math.max(0, document.documentElement.scrollHeight - 300),
        ),
        window.dispatchEvent(new Event("scroll", { bubbles: !0 })),
        await s(1100));
      const e = h().length;
      if (
        (e > n
          ? ((n = e),
            (o = 0),
            e >= i && (f(`📜 已加载 ${e} 个职位…`), (i = e + 50)))
          : o++,
        e >= t)
      ) {
        f(`📜 已加载 ${e} 个职位（达到目标 ${t}）`);
        break;
      }
      if (o >= 5) break;
    }
    const c = h().length;
    return (c > e && f(`📜 本页滚动加载完成，共 ${c} 个职位`), c > e);
  }
  async function I() {
    (window.scrollTo(0, document.documentElement.scrollHeight), await s(900));
    const t = (function () {
      const t = [
        ".options-pages a.ui-icon-arrow-right",
        "a.ui-icon-arrow-right",
        ".options-pages a:last-child",
        "[class*='pagination'] [class*='next']",
        "a.next",
        ".page-next",
        "[class*='page-next']",
      ];
      for (const e of t) {
        const t = document.querySelector(e);
        if (t && null !== t.offsetParent) return t;
      }
      return (
        [...document.querySelectorAll("a, button, li, span")].find(
          (t) => null !== t.offsetParent && "下一页" === t.textContent.trim(),
        ) || null
      );
    })();
    if (!t) {
      const t = document.querySelector(
        "[class*='options-pages'], [class*='pagination'], [class*='pager']",
      );
      return (
        f(
          "未找到「下一页」按钮" +
            (t
              ? "，分页结构：" + t.outerHTML.replace(/\s+/g, " ").slice(0, 220)
              : "（页面无分页控件）"),
          "warn",
        ),
        !1
      );
    }
    if (
      !(e = t) ||
      /disabled/.test(e.className || "") ||
      (e.getAttribute && "true" === e.getAttribute("aria-disabled")) ||
      (e.closest && e.closest(".disabled"))
    )
      return (f("已是最后一页", "warn"), !1);
    var e;
    const n = h()[0]?.textContent?.replace(/\s+/g, "").slice(0, 40) || "";
    (f("➡ 点击下一页"), u(t.querySelector("a, button") || t));
    for (let t = 0; t < 24; t++) {
      await s(500);
      const t = h()[0]?.textContent?.replace(/\s+/g, "").slice(0, 40) || "";
      if (t && t !== n) return (window.scrollTo(0, 0), await s(700), !0);
    }
    return (f("翻页后未检测到新职位（可能加载较慢或已到底）", "warn"), !1);
  }
  async function R(t) {
    const e = await Storage.getState();
    ((e.todayCount += t.todayCount || 0),
      (e.skippedCount += t.skippedCount || 0),
      (e.totalAllTime += t.totalAllTime || 0),
      await Storage.saveState(e),
      X(e),
      chrome.runtime.sendMessage({ type: "STATS_CHANGED" }).catch(() => {}));
  }
  function P() {
    const t = i;
    ((i = null),
      "" !== t &&
        chrome.runtime
          .sendMessage({
            type: "DELIVERY_STOPPED",
            reason: t || (e() ? "自动发简历已停止" : "海投已停止"),
          })
          .catch(() => {}));
  }
  function K(t) {
    ((a = !1),
      (r = !0),
      t && (i = ""),
      W(),
      Storage.updateState({ isRunning: !1, pausedOnCaptcha: !!t }));
  }
  function H(t, e = {}, n = []) {
    const a = document.createElement(t);
    return (
      Object.entries(e).forEach(([t, e]) => {
        "class" === t
          ? (a.className = e)
          : "html" === t
            ? (a.innerHTML = e)
            : "text" === t
              ? (a.textContent = e)
              : t.startsWith("on") && "function" == typeof e
                ? a.addEventListener(t.slice(2), e)
                : a.setAttribute(t, e);
      }),
      (Array.isArray(n) ? n : [n]).forEach((t) => {
        t &&
          a.appendChild("string" == typeof t ? document.createTextNode(t) : t);
      }),
      a
    );
  }
  function _(t, e, n, a = "text") {
    const o = H("input", {
      class: "bossAssistant-input",
      id: e,
      type: a,
      placeholder: n || "",
    });
    if (e === "bossAssistant-experience-years") {
      o.min = "0";
      o.step = "any";
    }
    return H("div", { class: "bossAssistant-field" }, [
      H("label", { text: t }),
      o,
    ]);
  }
  function O(t) {
    return H("div", { class: "bossAssistant-section-title", text: t });
  }
  function N(t, e, n, r = {}) {
    const a = H("input", { type: "checkbox", id: t, ...r });
    return (
      n && (a.checked = !0),
      H("label", { class: "bossAssistant-check" }, [
        a,
        document.createTextNode(e),
      ])
    );
  }
  function F(t, e) {
    const n = document.getElementById(t);
    n && (n.value = e);
  }
  function D(t) {
    return (document.getElementById(t)?.value || "").trim();
  }
  function U(t) {
    return !!document.getElementById(t)?.checked;
  }
  function G(t) {
    return t
      .split(/[,，、]/)
      .map((t) => t.trim())
      .filter(Boolean);
  }
  function selectedEducationLevels() {
    return [
      ["bossAssistant-education-bachelor", "本科"],
      ["bossAssistant-education-junior", "专科"],
      ["bossAssistant-education-unlimited", "学历不限"],
      ["bossAssistant-education-master", "硕士"],
    ]
      .filter(([t]) => U(t))
      .map(([, t]) => t);
  }
  function Z() {
    const t = [
      ...document.querySelectorAll(
        "#bossAssistant-panel .bossAssistant-chip.active",
      ),
    ].map((t) => t.getAttribute("data-val"));
    return t.length ? t : ["不限"];
  }
  async function Y() {
    const t = await Storage.getConfig();
    let e = parseFloat(D("bossAssistant-experience-years"));
    if (!Number.isFinite(e) || e < 0) e = null;
    let n = parseFloat(D("bossAssistant-salary-min"));
    Number.isFinite(n) || (n = null);
    let a = parseFloat(D("bossAssistant-salary-max"));
    if ((Number.isFinite(a) || (a = null), null != n && null != a && n > a)) {
      const t = n;
      ((n = a), (a = t));
    }
    const o = {
      includeKeywords: document.getElementById("bossAssistant-include")
        ? G(D("bossAssistant-include"))
        : t.includeKeywords,
      excludeTitleKeywords: document.getElementById(
        "bossAssistant-exclude-title",
      )
        ? G(D("bossAssistant-exclude-title"))
        : t.excludeTitleKeywords,
      locationKeywords: document.getElementById("bossAssistant-location")
        ? G(D("bossAssistant-location"))
        : t.locationKeywords,
      experienceYears: document.getElementById("bossAssistant-experience-years")
        ? e
        : t.experienceYears,
      educationLevels: document.getElementById(
        "bossAssistant-education-bachelor",
      )
        ? selectedEducationLevels()
        : t.educationLevels,
      aiScreeningEnabled: document.getElementById("bossAssistant-ai-screening")
        ? U("bossAssistant-ai-screening")
        : !!t.aiScreeningEnabled,
      aiEndpoint: document.getElementById("bossAssistant-ai-endpoint")
        ? D("bossAssistant-ai-endpoint")
        : t.aiEndpoint,
      aiModel: document.getElementById("bossAssistant-ai-model")
        ? D("bossAssistant-ai-model")
        : t.aiModel,
      aiApiKey: document.getElementById("bossAssistant-ai-key")?.value
        ? D("bossAssistant-ai-key")
        : t.aiApiKey,
      aiClearApiKey: document.getElementById("bossAssistant-ai-clear-key")
        ? U("bossAssistant-ai-clear-key")
        : !1,
      aiResumeText: document.getElementById("bossAssistant-ai-resume")
        ? D("bossAssistant-ai-resume").slice(0, 12000)
        : t.aiResumeText,
      aiPrompt: document.getElementById("bossAssistant-ai-prompt")
        ? D("bossAssistant-ai-prompt").slice(0, 4000)
        : t.aiPrompt,
      excludeCompanyKeywords: document.getElementById(
        "bossAssistant-exclude-company",
      )
        ? G(D("bossAssistant-exclude-company"))
        : t.excludeCompanyKeywords,
      salaryMin: document.getElementById("bossAssistant-salary-min")
        ? n
        : t.salaryMin,
      salaryMax: document.getElementById("bossAssistant-salary-max")
        ? a
        : t.salaryMax,
      matchSalaryUnknown: document.getElementById(
        "bossAssistant-salary-unknown",
      )
        ? U("bossAssistant-salary-unknown")
        : t.matchSalaryUnknown,
      activityStatus: document.querySelector(
        "#bossAssistant-panel .bossAssistant-chip",
      )
        ? Z()
        : t.activityStatus,
      skipProcessed: document.getElementById("bossAssistant-skip-processed")
        ? U("bossAssistant-skip-processed")
        : t.skipProcessed,
      autoSendResume: document.getElementById("bossAssistant-auto-resume")
        ? U("bossAssistant-auto-resume")
        : t.autoSendResume,
      dailyLimit: document.getElementById("bossAssistant-daily")
        ? parseInt(D("bossAssistant-daily")) || 80
        : t.dailyLimit,
      intervalMin: document.getElementById("bossAssistant-interval-min")
        ? parseFloat(D("bossAssistant-interval-min")) || 3
        : t.intervalMin,
      intervalMax: document.getElementById("bossAssistant-interval-max")
        ? parseFloat(D("bossAssistant-interval-max")) || 5
        : t.intervalMax,
      showNotification: !1,
    };
    if (o.aiClearApiKey && !D("bossAssistant-ai-key")) {
      o.aiApiKey = "";
      const clearKey = document.getElementById("bossAssistant-ai-clear-key");
      if (clearKey) clearKey.checked = !1;
    }
    delete o.aiClearApiKey;
    return (await Storage.saveConfig(o), o);
  }
  async function V() {
    if (a)
      return (
        (a = !1),
        (r = !0),
        (i = ""),
        await Storage.updateState({ isRunning: !1 }),
        W(),
        void f("收到停止指令", "warn")
      );
    const t = await Y();
    if (!e() && t.aiScreeningEnabled) {
      if (!String(t.aiResumeText || "").trim())
        return void f("已启用 AI 筛查，请先填写简历或个人条件", "warn");
      const e = await requestAiPermission(t.aiEndpoint);
      if (!e.ok)
        return void f(e.error || "AI 接口未授权，请先保存 AI 设置", "warn");
    }
    (await Storage.initToday(),
      (a = !0),
      (r = !1),
      (i = null),
      await Storage.updateState({ isRunning: !0, pausedOnCaptcha: !1 }),
      W(),
      e()
        ? (f("开始自动遍历聊天列表发简历…"),
          (async function () {
            if (!o) {
              o = !0;
              try {
                if (!(await Storage.getConfig()).autoSendResume)
                  return (
                    f(
                      "未开启「自动发附件简历」，请在面板勾选后重新启动",
                      "warn",
                    ),
                    (o = !1),
                    (a = !1),
                    void W()
                  );
                if (
                  (f("开始定时轮询整个聊天列表（每30秒一轮）…"), await t(), r)
                )
                  return void P();
                for (; !r && a && (await s(3e4), !r && a); ) await t();
                async function t() {
                  const t = (function () {
                    const t = [
                      'ul[role="group"] li[role="listitem"]',
                      ".user-list-content li",
                      ".chat-list li",
                      ".conversation-list li",
                    ];
                    for (const e of t) {
                      const t = document.querySelectorAll(e);
                      if (t.length > 0) return Array.from(t);
                    }
                    return [];
                  })();
                  if (t.length) {
                    f(`🔁 开始轮询，共 ${t.length} 个会话…`);
                    for (const e of t) {
                      if (r) break;
                      const t = C(e),
                        n = $(e);
                      if ((f(`[扫描] 检查「${t}」…`), await E(e), v())) {
                        if (await Storage.hasSentResumeHR(n)) {
                          f(`[扫描] 「${t}」简历已发送过，跳过卡片消息`);
                          const e = l(3, 5);
                          (f(
                            `[扫描] 「${t}」已发送过，等待 ${e.toFixed(1)} 秒…`,
                          ),
                            await s(1e3 * e));
                          continue;
                        }
                        if (
                          (f(
                            `[扫描] 「${t}」检测到卡片消息（索要简历），准备点击同意…`,
                          ),
                          await k())
                        ) {
                          (await Storage.addSentResumeHR(n),
                            X(await Storage.bumpResumeStats()));
                          const e = l(3, 5);
                          (f(
                            `[扫描] 「${t}」已同意发送简历，等待 ${e.toFixed(1)} 秒…`,
                          ),
                            await s(1e3 * e));
                          continue;
                        }
                      }
                      if (await Storage.hasSentResumeHR(n)) {
                        f(`[扫描] 「${t}」简历已发送过，跳过`);
                        const e = l(3, 5);
                        (f(`[扫描] 「${t}」已发送过，等待 ${e.toFixed(1)} 秒…`),
                          await s(1e3 * e));
                        continue;
                      }
                      if (!(await z())) {
                        const e = l(3, 5);
                        (f(
                          `[扫描] 「${t}」无HR回复，跳过，等待 ${e.toFixed(1)} 秒…`,
                        ),
                          await s(1e3 * e));
                        continue;
                      }
                      (f(`[扫描] 「${t}」有HR回复，准备发送简历`),
                        (await x()) &&
                          (await Storage.addSentResumeHR(n),
                          X(await Storage.bumpResumeStats())));
                      const a = l(3, 5);
                      (f(`[扫描] 「${t}」处理完毕，等待 ${a.toFixed(1)} 秒…`),
                        await s(1e3 * a));
                    }
                    f("本轮轮询完成");
                  } else f("未找到聊天列表，跳过本轮轮询");
                }
              } catch (e) {
                (console.error("[Boss直聘投递助手]", e),
                  f("❌ 自动发简历出错：" + e.message, "error"),
                  (i = "自动发简历出错：" + e.message));
              }
              ((o = !1),
                (a = !1),
                W(),
                chrome.runtime.sendMessage({ type: "STOP" }).catch(() => {}),
                P(),
                f("⏹ 已停止", "warn"));
            }
          })())
        : (f(
            `开始海投，筛选条件：标题含[${t.includeKeywords.join("、") || "不限"}] 地点[${t.locationKeywords.join("、") || "不限"}] 年限[${null == t.experienceYears ? "不限" : `${t.experienceYears}年`}] 学历[${(t.educationLevels || []).join("、") || "不限"}] 月薪[${t.salaryMin ?? "*"}-${t.salaryMax ?? "*"}K] 活跃度[${t.activityStatus.join("、")}]`,
          ),
          (async function () {
            if (o) return;
            o = !0;
            let t = 0;
            try {
              for (
                await s(1200),
                  f("开始滚动加载职位列表…"),
                  await j(),
                  window.scrollTo({ top: 0, behavior: "smooth" }),
                  await s(800);
                a && !r;

              ) {
                let e = await Storage.getConfig();
                const n = h();
                if (!n.length) {
                  if ((f("未找到职位卡片，尝试加载…", "warn"), await j()))
                    t = 0;
                  else if (++t >= 2) {
                    (f("没有更多职位，停止", "warn"), (i = "没有更多职位"));
                    break;
                  }
                  await s(1500);
                  continue;
                }
                const o = [];
                for (const t of n) {
                  if (t.dataset.bossAssistantDone) continue;
                  const n = g(t),
                    a = (n.title + "|" + n.company).toLowerCase();
                  if (e.skipProcessed && "|" !== a.trim() && c.has(a)) {
                    t.dataset.bossAssistantDone = "1";
                    continue;
                  }
                  const r = p(n, e);
                  r.ok
                    ? o.push({ card: t, info: n, key: a })
                    : ((t.dataset.bossAssistantDone = "1"),
                      f(
                        `✗ 跳过「${n.title || "未知职位"}」：${r.reason}`,
                        "warn",
                      ));
                }
                if (o.length) {
                  f(`本批匹配 ${o.length} 个职位`);
                  for (const t of o) {
                    if (!a || r) break;
                    if (
                      ((t.card.dataset.bossAssistantDone = "1"),
                      (await Storage.getState()).todayCount >= e.dailyLimit)
                    ) {
                      (f(`已达每日上限 ${e.dailyLimit}，停止`, "warn"),
                        (i = `已达每日投递上限 ${e.dailyLimit}`),
                        chrome.runtime
                          .sendMessage({ type: "STOP" })
                          .catch(() => {}),
                        (a = !1));
                      break;
                    }
                    c.add(t.key);
                    const n = T();
                    if (n) {
                      L(n);
                      break;
                    }
                    const previousDescription = e.aiScreeningEnabled
                      ? extractJobDescription()
                      : "";
                    (t.card.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                    }),
                      u(t.card),
                      await s(l(2e3, 2800)));
                    const activity = w();
                    if (!S(activity, e)) {
                      (f(
                        `✗ 跳过「${t.info.title}」：本地活跃度筛选未通过（当前：${activity}，选择：${(e.activityStatus || ["不限"]).join("/")}）`,
                        "warn",
                      ),
                        await R({ skippedCount: 1 }));
                      const waitSeconds = l(e.intervalMin || 3, e.intervalMax || 5);
                      (f(`等待 ${waitSeconds.toFixed(1)} 秒…`), await s(1e3 * waitSeconds));
                      continue;
                    }
                    if (e.aiScreeningEnabled) {
                      t.info.description = await readJobDescription(
                        previousDescription,
                        t.info.title,
                      );
                      if (!t.info.description) {
                        f(`✗ 跳过「${t.info.title}」：未识别到职位描述，无法进行 AI 筛查`, "warn");
                        await R({ skippedCount: 1 });
                        await s(1e3 * l(e.intervalMin || 3, e.intervalMax || 5));
                        continue;
                      }
                      f(`🤖 AI 筛查「${t.info.title}」…`);
                      let ai;
                      try {
                        ai = await requestAiScreening(t.info);
                      } catch (error) {
                        ai = { ok: !1, error: error.message || "AI 筛查失败" };
                      }
                      if (!a || r) break;
                      if (!ai.ok || !ai.result) {
                        f(`✗ 跳过「${t.info.title}」：AI 筛查失败（${ai.error || "无结果"}）`, "warn");
                        await R({ skippedCount: 1 });
                        await s(1e3 * l(e.intervalMin || 3, e.intervalMax || 5));
                        continue;
                      }
                      const result = ai.result;
                      f(`AI 结论「${t.info.title}」：${result.decision}（${result.score}分）${aiResultReason(result)}`, result.decision === "pass" ? "success" : "warn");
                      if (result.decision !== "pass") {
                        await R({ skippedCount: 1 });
                        await s(1e3 * l(e.intervalMin || 3, e.intervalMax || 5));
                        continue;
                      }
                    }
                    const d = M();
                    if (!d) {
                      (f(
                        `✗ 跳过「${t.info.title}」：无「立即沟通」按钮（可能已沟通过）`,
                        "warn",
                      ),
                        await R({ skippedCount: 1 }));
                      continue;
                    }
                    (f(
                      `▶ ${t.info.title} @ ${t.info.company || "未知"}（${activity}）`,
                    ),
                      u(d));
                    if (!(await A(e))) {
                      if (a && !r) i = "未能关闭留页弹窗，已停止投递";
                      a = !1;
                      break;
                    }
                    let m = null;
                    for (let t = 0; t < 2 && (await s(500), (m = T()), !m); t++)
                      document.querySelector(".chat-block-dialog") && q();
                    if (m) {
                      L(m);
                      break;
                    }
                    if (B()) {
                      (f("⛔ 检测到风控/验证码，已暂停", "error"),
                        chrome.runtime
                          .sendMessage({ type: "PAUSE" })
                          .catch(() => {}),
                        K(!0));
                      break;
                    }
                    (f(`✅ 已打招呼：${t.info.title}`, "success"),
                      await R({ todayCount: 1, totalAllTime: 1 }));
                    const y = l(e.intervalMin || 8, e.intervalMax || 18);
                    if (
                      (f(`等待 ${y.toFixed(1)} 秒…`), await s(1e3 * y), B())
                    ) {
                      (f("⛔ 间隔期间检测到风控，停止", "error"),
                        chrome.runtime
                          .sendMessage({ type: "PAUSE" })
                          .catch(() => {}),
                        K(!0));
                      break;
                    }
                  }
                } else {
                  if ((f("当前职位已处理完，尝试加载更多…"), await j())) {
                    ((t = 0), await s(800));
                    continue;
                  }
                  if (await I()) {
                    ((t = 0), await j(), await s(800));
                    continue;
                  }
                  if (++t >= 2) {
                    (f("没有更多职位，停止", "warn"), (i = "没有更多职位"));
                    break;
                  }
                  await s(1200);
                }
              }
            } catch (t) {
              (console.error("[Boss直聘投递助手]", t),
                f("❌ 运行出错：" + t.message, "error"),
                (i = "运行出错：" + t.message));
            }
            ((o = !1),
              (a = !1),
              W(),
              chrome.runtime.sendMessage({ type: "STOP" }).catch(() => {}),
              P(),
              f("⏹ 已停止", "warn"));
          })()));
  }
  function W() {
    const t = document.getElementById("bossAssistant-run");
    if (!t) return;
    const n = e() ? "▶ 启动自动发简历" : "▶ 启动海投",
      o = e() ? "⏹ 停止自动发简历" : "⏹ 停止海投";
    ((t.textContent = a ? o : n), t.classList.toggle("running", a));
  }
  function X(t) {
    const n = document.getElementById("bossAssistant-stats");
    if (!n) return;
    let a;
    ((n.innerHTML = ""),
      (a = e()
        ? [
            ["今日发简历", t.todayResumeCount || 0],
            ["累计发简历", t.totalResumeCount || 0],
          ]
        : [
            ["今日投递", t.todayCount || 0],
            ["已跳过", t.skippedCount || 0],
            ["累计", t.totalAllTime || 0],
          ]),
      a.forEach(([t, e]) => {
        n.appendChild(
          H("div", { class: "bossAssistant-stat" }, [
            H("span", { class: "bossAssistant-stat-val", text: String(e) }),
            H("span", { class: "bossAssistant-stat-label", text: t }),
          ]),
        );
      }));
  }
  function t() {
    return (
      /\/jobs(\b|\/|$)/.test(location.pathname) ||
      /\/web\/geek\/jobs/.test(location.pathname)
    );
  }
  function J() {
    (a &&
      ((a = !1),
      (r = !0),
      (i = ""),
      Storage.updateState({ isRunning: !1 }).catch(() => {})),
      document.getElementById("bossAssistant-panel")?.remove(),
      document.getElementById("bossAssistant-mini")?.remove());
  }
  function Q() {
    if (document.body)
      if (t() || e()) {
        if (!document.getElementById("bossAssistant-panel")) {
          const r = t() ? "职位列表页" : "沟通页面";
          (async function () {
            if (document.getElementById("bossAssistant-panel")) return;
            const a = await Storage.getConfig(),
              r = H("div", {
                id: "bossAssistant-mini",
                title: "展开 Boss直聘投递助手",
                html: "投",
                onclick: () => {
                  ((r.style.display = "none"), (w.style.display = "flex"));
                },
              }),
              i = H("div", { class: "bossAssistant-header" }, [
                H("div", {
                  class: "bossAssistant-title",
                  html: '<span class="bossAssistant-logo">B</span><div><b>Boss直聘投递助手</b><small>筛选 · 自动打招呼</small></div>',
                }),
                H("div", { class: "bossAssistant-header-btns" }, [
                  H("button", {
                    class: "bossAssistant-icon-btn",
                    title: "收起",
                    text: "—",
                    onclick: () => {
                      ((w.style.display = "none"), (r.style.display = "flex"));
                    },
                  }),
                ]),
              ]),
              c = H("div", { class: "bossAssistant-grid" }, [
                _("职位名包含", "bossAssistant-include", "如：前端,Java"),
                _("工作地包含", "bossAssistant-location", "如：杭州,滨江"),
                _(
                  "我的工作年限（年）",
                  "bossAssistant-experience-years",
                  "如：3",
                  "number",
                ),
                _("职位名排除", "bossAssistant-exclude-title", "如:兼职,实习"),
                _(
                  "排除公司",
                  "bossAssistant-exclude-company",
                  "如:外包,某公司",
                ),
                _(
                  "月薪下限(K)",
                  "bossAssistant-salary-min",
                  "如：15",
                  "number",
                ),
                _(
                  "月薪上限(K)",
                  "bossAssistant-salary-max",
                  "如：30",
                  "number",
                ),
              ]),
              educationPicker = H(
                "div",
                { class: "bossAssistant-education-selector" },
                [
                  H("label", {
                    class: "bossAssistant-education-label",
                    text: "学历要求（可多选）",
                  }),
                  H(
                    "div",
                    {
                      class:
                        "bossAssistant-checks bossAssistant-education-options",
                    },
                    [
                      N(
                        "bossAssistant-education-bachelor",
                        "本科",
                        (a.educationLevels || []).includes("本科"),
                        {
                          class: "bossAssistant-education-option",
                          value: "本科",
                        },
                      ),
                      N(
                        "bossAssistant-education-junior",
                        "专科",
                        (a.educationLevels || []).includes("专科"),
                        {
                          class: "bossAssistant-education-option",
                          value: "专科",
                        },
                      ),
                      N(
                        "bossAssistant-education-unlimited",
                        "学历不限",
                        (a.educationLevels || []).includes("学历不限"),
                        {
                          class: "bossAssistant-education-option",
                          value: "学历不限",
                        },
                      ),
                      N(
                        "bossAssistant-education-master",
                        "硕士",
                        (a.educationLevels || []).includes("硕士"),
                        {
                          class: "bossAssistant-education-option",
                          value: "硕士",
                        },
                      ),
                    ],
                  ),
                ],
              ),
      aiSettings = H("div", { class: "bossAssistant-ai-settings" }, [
                H("div", { class: "bossAssistant-ai-note", text: "AI 以职位描述正文为主要依据，卡片字段和标签作为补充。扩展会从浏览器直接请求这里填写的 OpenAI 兼容接口，不会自动复用 Codex 的登录、代理或接口配置；若使用 Codex 同一服务，请填写完整 endpoint、模型和 API Key。开启后职位筛选条件、职位资料、简历和额外提示词会发送到配置接口；API Key 保存在本机并随请求鉴权，不发送 BOSS 聊天记录或页面原始 HTML。" }),
                H("div", { class: "bossAssistant-checks" }, [
                  N("bossAssistant-ai-screening", "启用 AI 职位筛查", !!a.aiScreeningEnabled),
                ]),
                _("AI 接口地址", "bossAssistant-ai-endpoint", "https://api.openai.com/v1/chat/completions"),
                _("AI 模型", "bossAssistant-ai-model", "如：gpt-4o-mini"),
                _("API Key（本机保存）", "bossAssistant-ai-key", "留空保持已保存 Key", "password"),
        N("bossAssistant-ai-clear-key", "清除已保存 API Key", !1),
                H("div", { class: "bossAssistant-field bossAssistant-field-full" }, [
                  H("label", { text: "简历/个人条件（必填）" }),
                  H("textarea", { class: "bossAssistant-textarea", id: "bossAssistant-ai-resume", rows: "5", placeholder: "粘贴简历文本、技术栈、工作年限和期望方向" }),
                ]),
                H("div", { class: "bossAssistant-field bossAssistant-field-full" }, [
                  H("label", { text: "额外筛查提示词（可选）" }),
                  H("textarea", { class: "bossAssistant-textarea", id: "bossAssistant-ai-prompt", rows: "3", placeholder: "例如：排除外包和纯销售岗位；更看重 Java 后端和 AI 应用经验" }),
                ]),
                H("button", { class: "bossAssistant-ai-save", type: "button", text: "保存 AI 设置并授权接口", onclick: async () => {
                  try {
                    const config = await Y();
                    if (!config.aiEndpoint || !config.aiModel) return f("AI 接口地址和模型不能为空", "warn");
                    const permission = await requestAiPermission(config.aiEndpoint);
                    f(permission.ok ? "AI 设置已保存，接口已授权" : (permission.error || "AI 接口授权失败"), permission.ok ? "success" : "warn");
                  } catch (error) {
                    f(`保存 AI 设置失败：${error.message || "未知错误"}`, "warn");
                  }
                } }),
              ]),
              s = H(
                "div",
                { class: "bossAssistant-chips" },
                n.map((t) =>
                  H("span", {
                    class:
                      "bossAssistant-chip" +
                      ((a.activityStatus || ["不限"]).includes(t)
                        ? " active"
                        : ""),
                    "data-val": t,
                    text: t,
                    onclick: (t) =>
                      (function (t) {
                        if ("不限" === t.getAttribute("data-val"))
                          return (
                            document
                              .querySelectorAll(
                                "#bossAssistant-panel .bossAssistant-chip",
                              )
                              .forEach((t) => t.classList.remove("active")),
                            t.classList.add("active"),
                            void Y()
                          );
                        (document
                          .querySelector(
                            '#bossAssistant-panel .bossAssistant-chip[data-val="不限"]',
                          )
                          ?.classList.remove("active"),
                          t.classList.toggle("active"),
                          [
                            ...document.querySelectorAll(
                              "#bossAssistant-panel .bossAssistant-chip.active",
                            ),
                          ].length ||
                            document
                              .querySelector(
                                '#bossAssistant-panel .bossAssistant-chip[data-val="不限"]',
                              )
                              ?.classList.add("active"),
                          Y());
                      })(t.target),
                  }),
                ),
              ),
              l = H("div", { class: "bossAssistant-checks" }, [
                N(
                  "bossAssistant-skip-processed",
                  "跳过已处理",
                  a.skipProcessed,
                ),
                N(
                  "bossAssistant-salary-unknown",
                  "面议也投",
                  a.matchSalaryUnknown,
                ),
                N(
                  "bossAssistant-auto-resume",
                  "自动发附件简历",
                  a.autoSendResume,
                ),
              ]),
              u = H(
                "div",
                { class: "bossAssistant-grid bossAssistant-grid-3" },
                [
                  _("每日上限", "bossAssistant-daily", "200", "number"),
                  _("间隔min(秒)", "bossAssistant-interval-min", "3", "number"),
                  _("间隔max(秒)", "bossAssistant-interval-max", "5", "number"),
                ],
              ),
              d = H("div", {
                class: "bossAssistant-stats",
                id: "bossAssistant-stats",
              }),
              m = H("button", {
                class: "bossAssistant-run-btn",
                id: "bossAssistant-run",
                text: e() ? "▶ 启动自动发简历" : "▶ 启动海投",
                onclick: V,
              }),
              y = H("div", {
                class: "bossAssistant-log",
                id: "bossAssistant-log",
              }),
              b = H("div", { class: "bossAssistant-section-title" }, [
                H("span", { text: "运行日志" }),
                H("button", {
                  class: "bossAssistant-link-btn",
                  text: "清空",
                  onclick: () => {
                    y.innerHTML = "";
                  },
                }),
              ]),
              isJobsPage = t(),
              g = e(),
              p = [];
            (isJobsPage
              ? p.push(
                  O("职位筛选"),
                  c,
                  educationPicker,
                  O("AI 职位筛查"),
                  aiSettings,
                  O("Boss 活跃度（可多选）"),
                  s,
                  l,
                )
              : g &&
                p.push(
                  H("div", {
                    class: "bossAssistant-tip",
                    text: "当前在沟通页面，自动遍历会话并发送附件简历",
                  }),
                ),
              isJobsPage && p.push(O("投递节奏"), u),
              p.push(m, d, b, y));
            const h = H("div", { class: "bossAssistant-body" }, p),
              w = H("div", { id: "bossAssistant-panel" }, [i, h]);
            (document.body.appendChild(w),
              document.body.appendChild(r),
              F("bossAssistant-include", (a.includeKeywords || []).join(",")),
              F("bossAssistant-location", (a.locationKeywords || []).join(",")),
              F("bossAssistant-experience-years", a.experienceYears ?? ""),
              F("bossAssistant-ai-endpoint", a.aiEndpoint || "https://api.openai.com/v1/chat/completions"),
              F("bossAssistant-ai-model", a.aiModel || "gpt-4o-mini"),
              F("bossAssistant-ai-resume", a.aiResumeText || ""),
              F("bossAssistant-ai-prompt", a.aiPrompt || ""),
              F(
                "bossAssistant-exclude-title",
                (a.excludeTitleKeywords || []).join(","),
              ),
              F(
                "bossAssistant-exclude-company",
                (a.excludeCompanyKeywords || []).join(","),
              ),
              F("bossAssistant-salary-min", a.salaryMin ?? ""),
              F("bossAssistant-salary-max", a.salaryMax ?? ""));
            (F("bossAssistant-daily", a.dailyLimit ?? 200),
              F("bossAssistant-interval-min", a.intervalMin ?? 3),
              F("bossAssistant-interval-max", a.intervalMax ?? 5),
              [
                "bossAssistant-include",
                "bossAssistant-location",
                "bossAssistant-experience-years",
                "bossAssistant-education-bachelor",
                "bossAssistant-education-junior",
                "bossAssistant-education-unlimited",
                "bossAssistant-education-master",
                "bossAssistant-ai-screening",
                "bossAssistant-ai-endpoint",
                "bossAssistant-ai-model",
                "bossAssistant-ai-key",
                "bossAssistant-ai-clear-key",
                "bossAssistant-ai-resume",
                "bossAssistant-ai-prompt",
                "bossAssistant-exclude-title",
                "bossAssistant-exclude-company",
                "bossAssistant-salary-min",
                "bossAssistant-salary-max",
                "bossAssistant-skip-processed",
                "bossAssistant-salary-unknown",
                "bossAssistant-auto-resume",
                "bossAssistant-daily",
                "bossAssistant-interval-min",
                "bossAssistant-interval-max",
              ].forEach((t) => {
                const e = document.getElementById(t);
                if (!e) return;
                const n = (e.type, "change");
                e.addEventListener(n, () => Y());
              }),
              (function (t, e) {
                let n,
                  a,
                  o,
                  r,
                  i = !1;
                (e.addEventListener("mousedown", (e) => {
                  if (e.target.closest("button")) return;
                  ((i = !0), (n = e.clientX), (a = e.clientY));
                  const c = t.getBoundingClientRect();
                  ((o = c.left),
                    (r = c.top),
                    (t.style.right = "auto"),
                    (document.body.style.userSelect = "none"));
                }),
                  document.addEventListener("mousemove", (e) => {
                    if (!i) return;
                    let c = o + (e.clientX - n),
                      s = r + (e.clientY - a);
                    ((c = Math.max(0, Math.min(window.innerWidth - 80, c))),
                      (s = Math.max(0, Math.min(window.innerHeight - 40, s))),
                      (t.style.left = c + "px"),
                      (t.style.top = s + "px"));
                  }),
                  document.addEventListener("mouseup", () => {
                    ((i = !1), (document.body.style.userSelect = ""));
                  }));
              })(w, i),
              X(await Storage.initToday()),
              W());
          })().then(async () => {
            (f(`✅ Boss直聘投递助手已加载（${r}）`),
              e() &&
                (!(await Storage.getConfig()).autoSendResume ||
                  a ||
                  o ||
                  (f("🤖 已开启自动发附件简历，自动启动…"), V())));
          });
        }
      } else J();
    else setTimeout(Q, 300);
  }
  (chrome.runtime.onMessage.addListener((t, e, n) => {
    switch (t.type) {
      case "PING":
        n({ status: "ok" });
        break;
      case "TOGGLE_PANEL": {
        const t = document.getElementById("bossAssistant-panel"),
          e = document.getElementById("bossAssistant-mini");
        if (t && e) {
          const n = "none" === t.style.display;
          ((t.style.display = n ? "flex" : "none"),
            (e.style.display = n ? "none" : "flex"));
        }
        break;
      }
      case "STOP_BATCH":
        ((a = !1), (r = !0), (i = ""), W());
        break;
    }
  }),
    (function () {
      watchChatQuotaDialog();
      Q();
      let t = location.href;
      new MutationObserver(() => {
        location.href !== t && ((t = location.href), Q());
      }).observe(document, { subtree: !0, childList: !0 });
    })());
})();
