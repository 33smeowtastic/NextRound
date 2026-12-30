import { uiText, dimensionLabel } from "./language.js";
import { helpTip } from "./help-ui.js";
/** Opportunity forms and comparisons; all dynamic HTML goes through caller-owned escaping. */
import {
  DEFAULT_PUBLIC_DIMENSIONS,
  getTrack,
  isPublicJob,
  organizationKind,
  statusesFor,
  trackLabel,
  TAG_SCORE_RULES,
  opportunityIntentValues,
  formatSalaryRange,
  parseSalaryRange,
} from "./opportunity.js";
import { scoreJob } from "./core.js";

const JOB_CONDITION_FIELDS = [
  ["hoursWeek", uiText("每周实际工作"), ` ${uiText("小时")}`],
  ["commute", uiText("单程通勤"), ""],
  ["schedule", uiText("工作时间与双休"), ""],
  ["overtime", uiText("加班与工作强度"), ""],
  ["benefits", uiText("福利与社保公积金"), ""],
  ["offerNotes", uiText("Offer 与薪资结构"), ""],
  ["notes", uiText("备注与信息来源"), ""],
];

/** Bring older structured working-condition fields into the editable tag list once. */
export function editableJobTags(row = {}) {
  const tags = (row.tags || []).map((tag) => typeof tag === "string" ? { name: tag, color: "blue" } : tag);
  if (row.conditionTagsMigrated || isPublicJob(row)) return tags;
  for (const [field, label, suffix] of JOB_CONDITION_FIELDS) {
    const value = row[field];
    if (value === undefined || value === null || String(value).trim() === "") continue;
    const name = `${label}：${String(value).trim()}${suffix}`;
    if (!tags.some((tag) => tag.name === name)) tags.push({ id: `condition-${field}`, name, color: "blue" });
  }
  return tags;
}

/** Infer an editable estimate from a V4 monthly range; never replace an entered value. */
export function inferMonthlySalary(row = {}) {
  if (Object.hasOwn(row, "salaryMonthly")) return row.salaryMonthly ?? "";
  const low = Number(row.salaryMin), high = Number(row.salaryMax);
  if (Number.isFinite(low) && low > 0 && Number.isFinite(high) && high >= low) return Math.round((low + high) / 2);
  if (Number.isFinite(low) && low > 0 && !row.salaryMax) return low;
  const salary = String(row.salary || row.v4Source?.salary || "").trim();
  const monthlyPattern = /(\d+(?:\.\d+)?)\s*(?:[-–—~～至]\s*(\d+(?:\.\d+)?))?\s*(k|千|万|w|元)(?!\s*\/\s*年)/i;
  let match = monthlyPattern.exec(salary);
  if (!match) {
    const salaryLine = String(row.jd || "").split(/\r?\n|；/).find((line) =>
      /(?:薪资|薪酬|月薪|工资|待遇)/.test(line) && !/(?:年薪|年包|\/\s*年)/.test(line) && monthlyPattern.test(line));
    match = salaryLine ? monthlyPattern.exec(salaryLine) : null;
  }
  if (!match || /(?:年薪|年包|\/\s*年)/.test(salary)) return "";
  const unit = /^(?:万|w)$/i.test(match[3]) ? 10000 : match[3] === "元" ? 1 : 1000;
  const min = Number(match[1]) * unit, max = match[2] ? Number(match[2]) * unit : min;
  return max >= min ? Math.round((min + max) / 2) : "";
}

export function jobTagInputRow(tag = {}, esc = (value) => String(value ?? ""), sourceIndex = "") {
  const color = ["green", "red", "yellow", "blue"].includes(tag.color) ? tag.color : "blue";
  const id = tag.id || (sourceIndex === "" ? globalThis.crypto?.randomUUID?.() || `job-tag-${Date.now()}-${Math.random().toString(36).slice(2)}` : "");
  return `<div class="job-tag-row" data-job-tag-row><input type="hidden" name="jobTagId" value="${esc(id)}"><input type="hidden" name="jobTagIndex" value="${esc(sourceIndex)}"><input name="jobTagName" aria-label="${uiText("标签名称")}" maxlength="160" value="${esc(tag.name || "")}" placeholder="${uiText("输入标签内容")}"><select name="jobTagColor" aria-label="${uiText("标签颜色")}">${[["green", uiText("利好")], ["red", uiText("风险")], ["yellow", uiText("风险 · 待核实")], ["blue", uiText("参考")]].map(([value, label]) => `<option value="${value}" ${color === value ? "selected" : ""}>${label}</option>`).join("")}</select><button type="button" class="icon-btn job-tag-remove" data-action="job-tag-remove" aria-label="${uiText("删除标签")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6h14M9 6V4h6v2M7 6l1 14h8l1-14M10 10v7M14 10v7"/></svg></button></div>`;
}

/** Parse editable tag rows while retaining imported IDs, details and legacy score metadata. */
export function parseEditableJobTags(formData, previousTags = [], makeId = () => crypto.randomUUID()) {
  const names = formData.getAll("jobTagName"), colors = formData.getAll("jobTagColor"), ids = formData.getAll("jobTagId"), indices = formData.getAll("jobTagIndex");
  const result = [], used = new Set();
  for (let i = 0; i < names.length; i++) {
    const name = String(names[i] || "").trim(), color = String(colors[i] || "blue"), id = String(ids[i] || "").trim();
    if (!name) continue;
    if (!["green", "red", "yellow", "blue"].includes(color)) throw new Error(uiText("标签颜色无效"));
    const indexText = String(indices[i] ?? "").trim(), index = Number(indexText);
    const previous = (id && previousTags.find((tag) => tag?.id === id)) || (indexText && Number.isInteger(index) && index >= 0 ? previousTags[index] : null);
    const base = previous && typeof previous === "object" ? previous : {};
    const finalId = id || base.id || (base.weight !== undefined && ["red", "green"].includes(color) ? "" : makeId());
    if (finalId && used.has(finalId)) throw new Error(uiText("标签 ID 重复"));
    if (finalId) used.add(finalId);
    const tag = { ...base, ...(finalId ? { id: finalId } : {}), name, color };
    if (!finalId) delete tag.id;
    if (!["green", "red"].includes(color) || finalId && !base.id) delete tag.weight;
    if (color !== "red") delete tag.veto;
    result.push(tag);
  }
  return result;
}

function valueOptions(entries, selected, esc) {
  return entries
    .map(
      ([value, label]) =>
        `<option value="${esc(value)}" ${value === selected ? "selected" : ""}>${esc(label)}</option>`,
    )
    .join("");
}
function decisionOptions(current, publicMode, options) {
  const values = publicMode
    ? [
        "还在考虑",
        "计划报考",
        "优先选择",
        "继续备考",
        "接受录用",
        "放弃机会",
        "暂缓",
      ]
    : ["还在考虑", "优先选择", "接受 Offer", "拒绝 Offer", "暂缓"];
  if (current && !values.includes(current)) values.push(current);
  return options(values, current || "还在考虑");
}
function dimensionsFor(state, publicMode) {
  return publicMode
    ? state.settings.publicDimensions || DEFAULT_PUBLIC_DIMENSIONS
    : state.settings.dimensions;
}
function ratingsMarkup(row, dimensions, ctx, fallback = null) {
  return dimensions
    .map((dimension) =>
      ctx.textField(
        "rating-" + dimension.id,
        uiText("{0}（0 至 10）", ctx.esc(dimensionLabel(dimension))),
        row.ratings?.[dimension.id] ?? fallback?.[dimension.id] ?? "",
        "number",
        'min="0" max="10" step="0.5"',
      ),
    )
    .join("");
}
function historyMarkup(row, esc) {
  return `<h3 class="subhead">${uiText("状态足迹")}</h3>${(row.history || [])
      .map(
        (entry) =>
          `<p class="trace">${esc(String(entry.at || "").replace("T", " "))} · ${esc(uiText(entry.status))}</p>`,
      )
      .join("") || `<p class="trace">${uiText("首次保存与之后的状态变更会自动记录。")}</p>`}`;
}

export function organizationEditor(row, ctx) {
  const {
    state,
    isNew,
    textField,
    area,
    selectField,
    options,
    btn,
    esc,
    badge,
  } = ctx;
  const publicMode = organizationKind(row) === "public";
  const noun = publicMode ? uiText("招录单位") : uiText("公司");
  const dimensions = dimensionsFor(state, publicMode);
  const basic = [
    selectField(
      "kind",
      uiText("档案类型"),
      valueOptions(
        [
          ["enterprise", uiText("企业求职")],
          ["public", uiText("公务员 / 事业单位招录")],
        ],
        organizationKind(row),
        esc,
      ),
    ),
    textField("name", uiText("{0}名称 *", noun), row.name, "text", "required full"),
    textField(
      "industry",
      publicMode ? uiText("单位类型 / 领域（自行填写）") : uiText("行业"),
      row.industry,
    ),
    textField("location", uiText("城市 / 地点"), row.location),
    textField(
      "website",
      publicMode ? uiText("单位官网 / 招录入口") : uiText("官网 / 链接"),
      row.website,
      "url",
      "full",
    ),
    area("facts", uiText("已确认信息 · 请注明来源"), row.facts),
    area(
      "claims",
      publicMode ? uiText("公告 / 经办方说法 · 尚待核实") : uiText("招聘方说法 · 尚待确认"),
      row.claims,
    ),
    area("assumptions", uiText("个人推测 · 非事实"), row.assumptions),
    area(
      "focus",
      publicMode ? uiText("职位要求与备考关注点") : uiText("公司关注的能力"),
      row.focus,
    ),
    area(
      "strengths",
      publicMode
        ? uiText("个人优势自评 · 不代表考官认可")
        : uiText("招聘方认可的优势 · 原话与来源"),
      row.strengths,
    ),
    area(
      "weaknesses",
      publicMode
        ? uiText("待改进项自评 · 不代表考官评价")
        : uiText("招聘方指出的不足 · 原话与来源"),
      row.weaknesses,
    ),
    area(
      "feedback",
      publicMode ? uiText("自行核实的招录信息 · 记录原文与来源") : uiText("其他明确招聘反馈"),
      row.feedback,
    ),
  ].join("");
  const jobs = state.jobs.filter((job) => job.companyId === row.id);
  return `${publicMode ? `<p class="note">${uiText("笔试、面试、排名和资格信息请分别记录在招录职位中。这里的自评与文字记录不会增加招录流程分。")}</p>` : ""}
    <div class="form-grid">${basic}</div>
    <h3 class="subhead">${uiText("影响选择的标签")}</h3>
    ${helpTip(uiText("每行：标签名, green / red / yellow / blue。旧版带独立权重的标签可继续保留第三列分值及红色 veto；V4 标准标签按设置页的四色规则计分。"), uiText("标签颜色与评分说明"))}
    <textarea name="tagRules" aria-label="${uiText("四色标签配置")}">${esc(
      (row.tags || [])
        .map(
          (tag) =>
            `${tag.name}, ${tag.color}${tag.weight === undefined ? "" : `, ${tag.weight}`}${tag.veto ? ", veto" : ""}`,
        )
        .join("\n"),
    )}</textarea>
    <h3 class="subhead">${publicMode ? uiText("个人报考意向") : uiText("个人就职意向")}</h3>
    <div class="form-grid">${ratingsMarkup(row, dimensions, ctx)}
      ${selectField("decision", uiText("当前决定"), decisionOptions(row.decision, publicMode, options))}
      ${area("decisionNotes", uiText("决定理由与备注"), row.decisionNotes)}
    </div><h3 class="subhead">${uiText("关联{0}", publicMode ? uiText("招录职位") : uiText("岗位"))}</h3>
    ${jobs.map((job) => `<div class="row"><div class="grow"><button type="button" class="row-title" data-action="edit" data-kind="jobs" data-id="${esc(job.id)}">${esc(job.title)}</button><p class="trace">${esc(trackLabel(job, row))}</p></div>${badge(uiText(job.status || "关注"))}</div>`).join("") || `<p class="muted">${uiText("保存{0}后可添加{1}。", noun, publicMode ? uiText("招录职位") : uiText("岗位"))}</p>`}
    ${!isNew ? btn(publicMode ? uiText("为此单位添加职位") : uiText("为此公司添加岗位"), "new-job", "small secondary", `data-company="${esc(row.id)}"`) : ""}`;
}

export function jobEditor(row, ctx) {
  const { state, textField, area, selectField, options, opts, esc } = ctx;
  const organization = state.companies.find(
    (item) => item.id === row.companyId,
  );
  const publicMode = organization ? organizationKind(organization) === "public" : isPublicJob(row);
  const track = !organization ? getTrack(row) : publicMode
    ? row.track === "public-institution"
      ? "public-institution"
      : "civil-service"
    : "enterprise";
  const effective = { ...row, track };
  const states = statusesFor(effective, organization);
  const status = states.includes(row.status) ? row.status : publicMode ? "关注" : "未沟通";
  const fields = [
    textField(
      "title",
      publicMode ? uiText("招录职位名称 *") : uiText("岗位名称 *"),
      row.title,
      "text",
      "required full",
    ),
    textField(
      "companyName",
      publicMode ? uiText("招录单位名称 *") : uiText("公司名称 *"),
      row.companyName ?? organization?.name ?? "",
      "text",
      `required autocomplete="organization" placeholder="${uiText("可直接输入新名称")}"`,
    ),
    selectField(
      "companyId",
      uiText("关联已有公司 / 单位（可选）"),
      opts(state.companies, row.companyId, "name", uiText("按名称新建或匹配")),
    ),
    selectField(
      "track",
      publicMode ? uiText("招录类型") : uiText("岗位类型"),
      valueOptions(
        !organization
          ? [["enterprise", uiText("企业求职")], ["civil-service", uiText("公务员招录")], ["public-institution", uiText("事业单位招录")]]
          : publicMode
          ? [
              ["civil-service", uiText("公务员招录")],
              ["public-institution", uiText("事业单位招录")],
            ]
          : [["enterprise", uiText("企业求职")]],
        track,
        esc,
      ),
    ),
    selectField(
      "status",
      publicMode ? uiText("招录流程") : uiText("求职状态"),
      options(states, status),
    ),
    textField("location", uiText("工作地点"), row.location),
  ];
  if (publicMode) {
    fields.push(
      textField("examName", uiText("考试 / 招录项目名称"), row.examName),
      textField(
        "examYear",
        uiText("招录年度（自行填写）"),
        row.examYear,
        "number",
        'min="1" max="9999" step="1"',
      ),
      textField("positionCode", uiText("职位代码"), row.positionCode),
      textField(
        "vacancies",
        uiText("计划人数（自行核实）"),
        row.vacancies,
        "number",
        'min="0" step="1"',
      ),
      area("eligibility", uiText("报考资格与限制 · 自行核实原文"), row.eligibility),
      temporalField(
        "applicationDeadline",
        uiText("报名截止时间"),
        row.applicationDeadline,
        ctx,
        true,
      ),
      temporalField("writtenDate", uiText("笔试日期"), row.writtenDate, ctx, false),
      textField(
        "writtenScore",
        uiText("笔试成绩（按原始口径填写）"),
        row.writtenScore,
        "number",
        'min="0" step="any"',
      ),
      textField(
        "interviewScore",
        uiText("面试成绩（按原始口径填写）"),
        row.interviewScore,
        "number",
        'min="0" step="any"',
      ),
      textField(
        "finalScore",
        uiText("综合成绩（按原始口径填写）"),
        row.finalScore,
        "number",
        'min="0" step="any"',
      ),
      textField(
        "rank",
        uiText("排名（自行填写）"),
        row.rank,
        "number",
        'min="1" step="1"',
      ),
      textField(
        "interviewFormat",
        uiText("面试形式（以本人核实材料为准）"),
        row.interviewFormat,
        "text",
        "full",
      ),
      textField("website", uiText("公告 / 招录信息链接"), row.website, "url", "full"),
      area("jd", uiText("公告 / 职位要求原文"), row.jd),
      area("examNotes", uiText("成绩口径、公告来源与招录备注"), row.examNotes),
      area("remarks", uiText("其他备注"), row.remarks),
      area("notes", uiText("补充记录与信息来源"), row.notes),
    );
  } else {
    fields.push(
      area("jd", uiText("JD 原文"), row.jd),
      textField("salaryMin", uiText("税前月薪下限（元）"), row.salaryMin ?? row.salaryMonthly ?? "", "number", 'min="0"'),
      textField("salaryMax", uiText("税前月薪上限（元）"), row.salaryMax ?? row.salaryMonthly ?? "", "number", 'min="0"'),
      textField(
        "months",
        uiText("年薪月数"),
        row.months ?? parseSalaryRange(row.salary)?.months ?? 12,
        "number",
        'min="1" max="36"',
      ),
    );
  }
  const dimensions = dimensionsFor(state, publicMode);
  const editableTags = editableJobTags(row);
  const tagsMarkup = `<section class="job-tag-editor"><div class="job-tag-editor-heading"><h3 class="subhead">${uiText("岗位标签")}</h3><button type="button" class="btn small secondary" data-action="job-tag-add">${uiText("＋ 添加标签")}</button></div><p class="trace">${uiText("可直接修改名称和颜色；绿色为利好，红色与黄色为风险，蓝色为参考。")}</p><div class="job-tag-list" data-job-tag-list>${editableTags.map((tag, index) => jobTagInputRow(tag, esc, index < (row.tags || []).length ? index : "")).join("")}</div></section>`;
  return `${publicMode ? `<p class="note">${uiText("招录流程仅记录当前进展。各类成绩不预设满分或换算规则，不自动推断入围或录用结果；资格条件与时间请自行核实。")}</p>` : ""}
    <div class="form-grid">${fields.join("")}</div>
    ${tagsMarkup}
    <details class="editor-section"><summary>${uiText("本岗位个人评价与决定")}</summary>${helpTip(uiText("可分别评价同一公司或单位的不同岗位。未单独评分时引用组织评价；开始单独评分后，未填维度暂按 0 分。"), uiText("岗位评价说明"))}
      <div class="form-grid" style="margin-top:15px">${ratingsMarkup(row, dimensions, ctx)}
      ${selectField("decision", uiText("本岗位决定"), decisionOptions(row.decision, publicMode, options))}
      ${area("decisionNotes", uiText("本岗位决定理由"), row.decisionNotes)}
      </div>
    </details>${historyMarkup(row, esc)}${v4ImportDetails(row, organization, esc)}`;
}

function v4ImportDetails(job, organization, esc) {
  if (!job.v4Source) return "";
  const raw = job.v4Source;
  const fields = [
    [uiText("招聘平台"), raw.platform], [uiText("薪酬原文"), raw.salary], [uiText("地点"), raw.city || raw.location],
    [uiText("经验要求"), raw.experience], [uiText("学历要求"), raw.education], [uiText("投递日期"), raw.applied_date],
    [uiText("状态备注"), raw.status_notes], [uiText("JD 摘要"), raw.jd_summary], [uiText("岗位推荐依据"), raw.recommendation],
    [uiText("待补强项目"), raw.upskilling], [uiText("来源资料"), raw.source],
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");
  const present = (value) => typeof value === "string" ? esc(value) : `<pre>${esc(JSON.stringify(value, null, 2))}</pre>`;
  return `<details class="editor-section opportunity-import-details"><summary>${uiText("V4 导入资料与来源")}</summary><dl>${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${present(value)}</dd></div>`).join("")}</dl>${organization?.v4Source ? `<details><summary>${uiText("公司原始资料")}</summary><pre>${esc(JSON.stringify(organization.v4Source, null, 2))}</pre></details>` : ""}<details><summary>${uiText("岗位完整原始 JSON")}</summary><pre>${esc(JSON.stringify(raw, null, 2))}</pre></details></details>`;
}

function temporalField(name, label, value, ctx, defaultTime) {
  const withTime = value ? String(value).includes("T") : defaultTime;
  return ctx.textField(
    name,
    label,
    localInputDate(value, withTime),
    withTime ? "datetime-local" : "date",
    withTime ? 'step="any"' : "",
  );
}

function localInputDate(value, withTime = false) {
  if (!value) return "";
  const source = String(value);
  if (!withTime) return source.slice(0, 10);
  // Existing local values stay local; UTC imports are displayed in local device time.
  if (!/[zZ]|[+-]\d{2}:\d{2}$/.test(source)) return source;
  const date = new Date(source);
  if (!Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, -1);
}

function tagBadges(tags, { badge }) {
  return (tags || []).map((tag) => {
    return badge(tag.name, Object.hasOwn(TAG_SCORE_RULES, tag.color) ? tag.color : "blue");
  }).join("");
}
function mergeTags(job, organization) {
  const tags = new Map((organization.tags || []).map((tag) => [tag.id || tag.name, tag]));
  for (const tag of job.tags || []) if (tag && typeof tag === "object") tags.set(tag.id || tag.name, tag);
  return [...tags.values()];
}
function trashIcon() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function opportunityHeader(job, organization, { esc, badge }) {
  const publicMode = isPublicJob(job, organization);
  return `<header class="company-card-top opportunity-card-heading"><div class="grow"><h2 class="opportunity-card-title"><button type="button" class="row-title" data-action="edit" data-kind="jobs" data-id="${esc(job.id)}">${esc(job.title || (publicMode ? uiText("未命名职位") : uiText("未命名岗位")))}</button></h2><button type="button" class="opportunity-organization" data-action="edit" data-kind="companies" data-id="${esc(organization.id)}">${esc(organization.name || uiText("未命名单位"))}</button></div><button type="button" class="icon-btn opportunity-trash" data-action="trash-list-record" data-kind="jobs" data-id="${esc(job.id)}" aria-label="${uiText("删除 {0}", esc(job.title || uiText("岗位")))}" title="${uiText("删除")}">${trashIcon()}</button></header><div class="badges">${badge(uiText(job.status || (publicMode ? "关注" : "未沟通")), job.status === "结束" || job.status === "不通过" ? "neutral" : "")}${badge(trackLabel(job, organization), "neutral")}</div>`;
}
function scoreSlider(job, field, title, value, manual, esc) {
  const id = esc(job.id);
  return `<div class="opportunity-slider"><label><span class="opportunity-slider-heading"><span>${title}</span><output data-opportunity-output="${field}" data-job-id="${id}">${esc(value)}</output><small>/ 100</small></span><input type="range" min="0" max="100" step="1" value="${esc(value)}" data-opportunity-score="${field}" data-job-id="${id}" aria-label="${esc(title)}：${esc(job.title || uiText("岗位"))}"></label><div class="opportunity-slider-footer"><span class="opportunity-score-source" data-opportunity-source="${field}" data-job-id="${id}">${manual ? uiText("已手动调整") : uiText("按当前规则计算")}</span><button type="button" class="text-btn" data-action="reset-opportunity-score" data-field="${field}" data-job-id="${id}">${uiText("恢复规则分")}</button></div></div>`;
}
/** Shared job-first card; ctx.content may add caller-owned, already-escaped markup. */
export function opportunityCard(job, organization, ctx) {
  organization ||= { id: job.companyId || "", name: job.companyName || job.company || uiText("未填写公司"), tags: [] };
  const { esc, btn, badge } = ctx;
  const score = ctx.score || scoreJob(job, organization, ctx.state?.settings);
  const values = opportunityIntentValues(job, score);
  const publicMode = isPublicJob(job, organization);
  const location = job.location || organization.location;
  const salary = formatSalaryRange(job);
  const facts = [location, publicMode ? job.examName || job.positionCode : salary ? uiText("月薪 {0}", salary) : ""];
  const content = ctx.content ?? `<div class="opportunity-summary-scores"><div><span>${publicMode ? uiText("个人报考意向") : uiText("个人就职意向")}</span><strong>${esc(values.personal)}<small>/ 100</small></strong></div><div><span>${publicMode ? uiText("单位意向") : uiText("企业意向")}</span><strong>${esc(values.employer)}<small>/ 100</small></strong></div></div>${score.veto ? badge(uiText("一票否决"), "red") : ""}<div class="badges opportunity-tags">${tagBadges(mergeTags(job, organization), ctx)}</div><div class="button-row">${btn(uiText("查看岗位"), "edit", "small secondary", `data-kind="jobs" data-id="${esc(job.id)}"`)}${btn(uiText("专项训练"), "company-train", "small secondary", `data-id="${esc(organization.id)}" data-job="${esc(job.id)}"`)}</div>`;
  return `<article class="company-card opportunity-card${ctx.decision ? " decision-card" : ""}" data-opportunity-card="${esc(job.id)}">${ctx.selectCard?.(job) || ""}${opportunityHeader(job, organization, ctx)}${facts.some(Boolean) ? `<div class="opportunity-card-meta">${facts.filter(Boolean).map(value => `<span>${esc(value)}</span>`).join("")}</div>` : ""}${content}</article>`;
}
export function decisionMarkup(ctx) {
  const { state, esc, btn, badge, pageHead } = ctx;
  const mode = ctx.extra?.mode || ctx.mode || (typeof ctx.extra === "string" ? ctx.extra : "") || "enterprise";
  const publicMode = mode === "public";
  const dimensions = dimensionsFor(state, publicMode);
  const rows = state.jobs.map(job => {
    const organization = state.companies.find(item => item.id === job.companyId);
    if (!organization || isPublicJob(job, organization) !== publicMode) return null;
    const evidence = state.interviews.filter(item => item.companyId === organization.id && item.jobId === job.id);
    const confirmed = evidence.filter(item => item.feedbackSource !== "个人复盘");
    const profile = publicMode ? organization : { ...organization,
      strengths: [organization.strengths, ...confirmed.map(item => item.strengths)].filter(Boolean).join("；"),
      weaknesses: [organization.weaknesses, ...confirmed.map(item => item.weaknesses)].filter(Boolean).join("；"),
      feedback: [organization.feedback, ...confirmed.map(item => item.feedback)].filter(Boolean).join("；"),
    };
    return { job, organization, evidence, score: scoreJob(job, profile, state.settings) };
  }).filter(Boolean);
  const display = (value, suffix = "") => value === undefined || value === null || value === "" ? uiText("未记录") : esc(value) + suffix;
  const fact = (title, value) => `<div><dt>${title}</dt><dd>${value}</dd></div>`;
  const cards = rows.map(({ job, organization, evidence, score }) => {
    const values = opportunityIntentValues(job, score);
    const sliders = `<div class="opportunity-sliders">${scoreSlider(job, "personalIntent", publicMode ? uiText("个人报考意向") : uiText("个人就职意向"), values.personal, values.personalManual, esc)}${scoreSlider(job, "employerIntent", publicMode ? uiText("单位意向（个人判断）") : uiText("企业意向"), values.employer, values.employerManual, esc)}</div>`;
    const ratings = job.ratings || organization.ratings || {};
    let details = dimensions.map(dimension => fact(`${esc(dimensionLabel(dimension))} <small>${uiText("权重 {0}", esc(dimension.weight))}</small>`, ratings[dimension.id] === undefined ? uiText("未评分") : `${esc(ratings[dimension.id])} / 10`)).join("");
    details += fact(uiText("工作地点"), display(job.location || organization.location));
    if (publicMode) {
      details += fact(uiText("招录流程进展"), `${display(score.progress ?? score.interest)} / 100`);
      for (const [title, field] of [[uiText("招录项目"), "examName"], [uiText("招录年度"), "examYear"], [uiText("职位代码"), "positionCode"], [uiText("计划人数"), "vacancies"], [uiText("笔试成绩"), "writtenScore"], [uiText("面试成绩"), "interviewScore"], [uiText("综合成绩"), "finalScore"], [uiText("排名"), "rank"], [uiText("报名截止"), "applicationDeadline"], [uiText("笔试日期"), "writtenDate"], [uiText("面试形式"), "interviewFormat"], [uiText("报考资格"), "eligibility"], [uiText("招录备注与来源"), "examNotes"]]) details += fact(title, display(job[field]));
    } else {
      details += fact(uiText("税前年包"), score.annual === null ? uiText("未记录") : `¥ ${esc(score.annual.toLocaleString("zh-CN"))}`);
      details += fact(uiText("估算实际时薪"), score.hourly === null ? uiText("薪资或工时未记录") : `¥ ${esc(score.hourly.toFixed(1))} / h`);
      details += fact(uiText("Offer 信息"), display(job.offerNotes));
    }
    const sourceButton = evidence.length ? btn(uiText("查看本岗位原始记录"), "trace", "small secondary", `data-ids="${esc(evidence.map(item => item.id).join(","))}"`) : btn(publicMode ? uiText("查看单位记录") : uiText("查看公司记录"), "edit", "small secondary", `data-kind="companies" data-id="${esc(organization.id)}"`);
    const reasons = publicMode ? score.reasons.filter(reason => !reason.startsWith("年包按月薪")) : score.reasons;
    const content = `${sliders}${score.veto ? `<div>${badge(uiText("一票否决"), "red")}</div>` : ""}<div class="badges opportunity-tags">${tagBadges(mergeTags(job, organization), ctx)}</div><details class="opportunity-details"><summary>${uiText("条件、评分依据与原始记录")}</summary><dl class="opportunity-facts">${details}</dl><div class="details-copy">${reasons.map(esc).join("<br>")}</div><div class="button-row">${sourceButton}</div></details><div class="button-row">${btn(uiText("编辑岗位与决定"), "edit", "small secondary", `data-kind="jobs" data-id="${esc(job.id)}"`)}</div>`;
    return opportunityCard(job, organization, { ...ctx, score, content, decision: true });
  }).join("");
  const tab = (track, label) => `<button type="button" data-action="decision-track" data-track="${track}" class="${mode === track ? "active" : ""}" aria-pressed="${mode === track}">${label}</button>`;
  const tabs = `<div class="tabs" aria-label="${uiText("比较类型")}">${tab("enterprise", uiText("企业求职"))}${tab("public", uiText("公务员 / 事业单位"))}</div>`;
  const empty = `<div class="empty"><h3>${publicMode ? uiText("让每个报考选择更有依据") : uiText("选择真正适合您的机会")}</h3><p>${uiText("添加岗位，直接填写公司或单位名称，再比较条件与意向。")}</p>${btn(publicMode ? uiText("添加招录职位") : uiText("添加岗位"), "new-job", "small secondary")}</div>`;
  const explanation = publicMode ? uiText("意向可以按个人判断手动调整；恢复规则分后，个人意向按评价维度和标签计算，单位意向显示本岗位流程规则分。流程分不代表成绩、排名或录用概率，原始成绩分别保留。") : uiText("意向可以按个人判断手动调整；恢复规则分后，使用本岗位评价、标签、进展与明确反馈重新计算。企业意向不是真实录用概率。年包与时薪为税前估算。");
  return pageHead(uiText("决策中心"), publicMode ? uiText("按职位记录报考意向与招录进展。") : uiText("按岗位比较条件，调整双方意向。"), btn(uiText("调整评分规则"), "go-settings", "secondary")) + tabs + `<div class="opportunity-help">${helpTip(explanation, uiText("意向调整与评分说明"))}</div>` + (rows.length ? `<div class="company-grid opportunity-grid decision-grid">${cards}</div>` : empty);
}
