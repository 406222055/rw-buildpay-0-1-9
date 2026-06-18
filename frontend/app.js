const state = {
  data: null,
  selectedProjectId: "",
  selectedUserId: "u-contractor"
};

const els = {
  stats: document.querySelector("#stats"),
  roleSelect: document.querySelector("#roleSelect"),
  projectList: document.querySelector("#projectList"),
  projectSummary: document.querySelector("#projectSummary"),
  flow: document.querySelector("#flow"),
  updatedAt: document.querySelector("#updatedAt"),
  timeline: document.querySelector("#timeline"),
  toast: document.querySelector("#toast"),
  reloadBtn: document.querySelector("#reloadBtn"),
  progressForm: document.querySelector("#progressForm"),
  acceptanceForm: document.querySelector("#acceptanceForm"),
  reviewForm: document.querySelector("#reviewForm"),
  settlementForm: document.querySelector("#settlementForm"),
  payForm: document.querySelector("#payForm"),
  inspectionList: document.querySelector("#inspectionList"),
  inspectionForm: document.querySelector("#inspectionForm"),
  rectifyForm: document.querySelector("#rectifyForm"),
  rectifyRecordSelect: document.querySelector("#rectifyRecordSelect"),
  inspectionHint: document.querySelector("#inspectionHint")
};

function money(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0
  }).format(value);
}

function dateTime(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function showToast(message, type = "info") {
  els.toast.textContent = message;
  els.toast.style.background = type === "error" ? "#9a3412" : "#111827";
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 2800);
}

function currentProject() {
  return state.data?.projects.find(project => project.id === state.selectedProjectId) || state.data?.projects[0];
}

function currentUser() {
  return state.data?.users.find(user => user.id === state.selectedUserId) || state.data?.users[0];
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "请求失败");
  }
  return payload;
}

async function loadData(keepSelection = true) {
  state.data = await request("/api/overview");
  if (!keepSelection || !state.data.projects.some(project => project.id === state.selectedProjectId)) {
    state.selectedProjectId = state.data.projects[0]?.id || "";
  }
  render();
}

function badgeClass(status) {
  if (["accepted", "settled"].includes(status)) return "green";
  if (["acceptance_requested", "settlement_requested", "ready_acceptance"].includes(status)) return "amber";
  if (["rectifying"].includes(status)) return "red";
  return "";
}

function inspectionBadgeClass(status) {
  if (status === "confirmed") return "green";
  if (status === "rectified") return "blue";
  if (status === "pending") return "amber";
  if (status === "overdue") return "red";
  return "";
}

function inspectionStatusText(status) {
  const map = {
    pending: "待整改",
    overdue: "逾期未回复",
    rectified: "已整改待核验",
    confirmed: "已确认"
  };
  return map[status] || status;
}

function renderStats() {
  const { stats } = state.data;
  const overdueClass = stats.overdueInspections > 0 ? " overdue" : "";
  els.stats.innerHTML = [
    ["项目数", stats.projectCount, ""],
    ["合同总额", money(stats.totalContract), ""],
    ["已付金额", money(stats.totalPaid), ""],
    ["待验收", stats.pendingAcceptance, ""],
    ["待结算", stats.pendingSettlement, ""],
    ["逾期问题", stats.overdueInspections, overdueClass]
  ]
    .map(([label, value, cls]) => `<div class="stat${cls}"><span>${label}</span><strong>${value}</strong></div>`)
    .join("");
}

function renderUsers() {
  els.roleSelect.innerHTML = state.data.users
    .map(user => `<option value="${user.id}">${user.name}｜${user.title}</option>`)
    .join("");
  els.roleSelect.value = state.selectedUserId;
}

function renderProjectList() {
  els.projectList.innerHTML = state.data.projects
    .map(project => {
      const active = project.id === state.selectedProjectId ? " active" : "";
      return `
        <button class="project-card${active}" type="button" data-project-id="${project.id}">
          <strong>${project.name}</strong>
          <div class="project-meta">
            <span>${project.code} · ${project.owner}</span>
            <span class="badge ${badgeClass(project.status)}">${project.statusText}</span>
            <span>${project.stage} · ${project.progress}%</span>
          </div>
        </button>
      `;
    })
    .join("");
}

function renderSummary(project) {
  const overdueTag = project.overdueInspectionCount > 0
    ? `<div class="overdue-tag">${project.overdueInspectionCount} 项问题逾期未整改</div>`
    : "";
  els.projectSummary.innerHTML = `
    <div class="summary-grid">
      <div class="summary-main">
        <h2>${project.name}</h2>
        <p>${project.code} · ${project.contractor} · ${project.supervisor}</p>
        <div class="progress-bar"><div class="progress-fill" style="width:${project.progress}%"></div></div>
        ${overdueTag}
      </div>
      <div class="mini"><span>合同金额</span><strong>${money(project.contractAmount)}</strong></div>
      <div class="mini"><span>已支付</span><strong>${money(project.paidAmount)}</strong></div>
      <div class="mini"><span>截止日期</span><strong>${project.deadline}</strong></div>
    </div>
  `;
  els.updatedAt.textContent = `更新于 ${dateTime(project.updatedAt)}`;
}

function renderFlow(project) {
  const indexByStatus = {
    in_progress: 0,
    ready_acceptance: 1,
    acceptance_requested: 1,
    rectifying: 0,
    accepted: 2,
    settlement_requested: 3,
    settled: 4
  };
  const activeIndex = indexByStatus[project.status] ?? 0;
  const steps = ["施工进度", "申请验收", "验收通过", "申请结算", "完成结算"];
  els.flow.innerHTML = steps
    .map((name, index) => {
      const cls = index < activeIndex ? "done" : index === activeIndex ? "current" : "";
      return `<div class="flow-step ${cls}"><span>步骤 ${index + 1}</span><strong>${name}</strong></div>`;
    })
    .join("");
}

function renderInspectionList(project) {
  const records = [...(project.inspectionRecords || [])].sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt));
  const user = currentUser();

  els.inspectionHint.textContent = records.length > 0
    ? `共 ${records.length} 条记录，待整改 ${records.filter(r => r.status === "pending" || r.status === "overdue").length} 项`
    : "现场问题跟踪与整改管理";

  if (records.length === 0) {
    els.inspectionList.innerHTML = `<div class="inspection-empty">暂无巡检记录</div>`;
    return;
  }

  els.inspectionList.innerHTML = `
    <div class="inspection-list">
      ${records
        .map(record => {
          const overdueBadge = record.status === "overdue" ? '<span class="overdue-warning">已逾期</span>' : "";
          const canConfirm = (user.role === "supervisor" || user.role === "owner") && record.status === "rectified";
          const canRectify = user.role === "contractor" && (record.status === "pending" || record.status === "overdue");
          const confirmButton = canConfirm
            ? `<button type="button" class="secondary" data-confirm="${record.id}">确认整改完成</button>`
            : "";
          const rectifyButton = canRectify
            ? `<button type="button" data-rectify="${record.id}">填写整改回复</button>`
            : "";

          const replySection = record.rectificationReply
            ? `<div class="inspection-reply">
                <p><span class="label">整改回复：</span>${record.rectificationReply}</p>
                <p style="margin-top: 6px; color: var(--muted); font-size: 13px;">
                  回复人：${record.rectifiedBy} · ${dateTime(record.rectifiedAt)}
                </p>
              </div>`
            : "";

          return `
            <div class="inspection-item ${record.status}">
              <div class="inspection-head">
                <strong>${record.problemDescription}</strong>
                <span class="badge ${inspectionBadgeClass(record.status)}">${inspectionStatusText(record.status)}</span>
              </div>
              <div class="inspection-meta">
                <span>提交人：${record.reportedBy}</span>
                <span>提交时间：${dateTime(record.reportedAt)}</span>
                <span>整改期限：${record.deadline}</span>
                ${overdueBadge}
              </div>
              <div class="inspection-content">
                <p><span class="label">整改要求：</span>${record.rectificationRequirement}</p>
                ${replySection}
              </div>
              ${(confirmButton || rectifyButton) ? `
                <div class="inspection-actions">
                  ${rectifyButton}
                  ${confirmButton}
                </div>
              ` : ""}
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderTimeline(project) {
  const events = [...project.events].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  els.timeline.innerHTML = `
    <div class="timeline">
      ${events
        .map(event => `
          <div class="event">
            <strong>${event.type}</strong>
            <p>${event.actor}：${event.message}</p>
            <time>${dateTime(event.createdAt)}</time>
          </div>
        `)
        .join("")}
    </div>
  `;
}

function setFormDisabled(form, disabled) {
  form.setAttribute("aria-disabled", disabled ? "true" : "false");
  [...form.elements].forEach(element => {
    if (element.tagName !== "BUTTON") return;
    element.disabled = disabled;
  });
}

function renderForms(project) {
  const user = currentUser();
  els.progressForm.progress.value = project.progress;
  els.progressForm.stage.value = project.stage;
  els.progressForm.summary.value = "";
  els.progressForm.blockers.value = "";

  els.acceptanceForm.scope.value = project.name;
  els.acceptanceForm.evidence.value = "";
  els.reviewForm.comment.value = "";
  els.settlementForm.requestedAmount.value = Math.max(project.contractAmount - project.paidAmount, 1);
  els.settlementForm.deduction.value = 0;
  els.settlementForm.reason.value = "";
  els.payForm.payComment.value = "";

  els.inspectionForm.problemDescription.value = "";
  els.inspectionForm.rectificationRequirement.value = "";
  els.inspectionForm.deadline.value = "";
  els.rectifyForm.rectificationReply.value = "";

  const hasPendingAcceptance = project.acceptanceRequests.some(item => item.status === "pending");
  const hasApprovedAcceptance = project.acceptanceRequests.some(item => item.status === "approved");
  const hasPendingSettlement = project.settlementRequests.some(item => item.status === "pending");
  const hasPaidSettlement = project.settlementRequests.some(item => item.status === "paid");

  const pendingRecords = (project.inspectionRecords || []).filter(
    item => item.status === "pending" || item.status === "overdue"
  );
  els.rectifyRecordSelect.innerHTML = '<option value="">请选择待整改问题</option>' +
    pendingRecords.map(record =>
      `<option value="${record.id}">${record.problemDescription.slice(0, 30)}${record.problemDescription.length > 30 ? "..." : ""}</option>`
    ).join("");

  setFormDisabled(els.progressForm, project.status === "settled" || user.role !== "contractor");
  setFormDisabled(els.acceptanceForm, project.progress < 100 || hasPendingAcceptance || hasApprovedAcceptance || user.role !== "contractor");
  setFormDisabled(els.reviewForm, !hasPendingAcceptance || (user.role !== "supervisor" && user.role !== "owner"));
  setFormDisabled(els.settlementForm, !hasApprovedAcceptance || hasPendingSettlement || hasPaidSettlement || user.role !== "contractor");
  setFormDisabled(els.payForm, !hasPendingSettlement || user.role !== "finance");
  setFormDisabled(els.inspectionForm, user.role !== "supervisor");
  setFormDisabled(els.rectifyForm, pendingRecords.length === 0 || user.role !== "contractor");
}

function render() {
  if (!state.data) return;
  const project = currentProject();
  renderStats();
  renderUsers();
  renderProjectList();
  renderSummary(project);
  renderFlow(project);
  renderInspectionList(project);
  renderTimeline(project);
  renderForms(project);
}

async function postAction(path, body) {
  const payload = await request(path, {
    method: "POST",
    body: JSON.stringify(body)
  });
  state.data.projects = state.data.projects.map(project => (project.id === payload.project.id ? payload.project : project));
  render();
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function bindEvents() {
  els.roleSelect.addEventListener("change", event => {
    state.selectedUserId = event.target.value;
    render();
  });

  els.reloadBtn.addEventListener("click", () => {
    loadData(true).then(() => showToast("已刷新")).catch(error => showToast(error.message, "error"));
  });

  els.projectList.addEventListener("click", event => {
    const card = event.target.closest("[data-project-id]");
    if (!card) return;
    state.selectedProjectId = card.dataset.projectId;
    render();
  });

  els.progressForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.progressForm);
    body.progress = Number(body.progress);
    body.reporter = user.name;
    try {
      await postAction(`/api/projects/${project.id}/progress`, body);
      showToast("进度已提交");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.acceptanceForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.acceptanceForm);
    body.requestedBy = user.name;
    try {
      await postAction(`/api/projects/${project.id}/acceptance`, body);
      showToast("验收申请已提交");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.reviewForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.reviewForm);
    body.reviewedBy = user.name;
    try {
      await postAction(`/api/projects/${project.id}/acceptance-review`, body);
      showToast("验收结论已提交");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.settlementForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.settlementForm);
    body.requestedAmount = Number(body.requestedAmount);
    body.deduction = Number(body.deduction || 0);
    body.requestedBy = user.name;
    try {
      await postAction(`/api/projects/${project.id}/settlement`, body);
      showToast("结算申请已提交");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.payForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.payForm);
    body.paidBy = user.name;
    try {
      await postAction(`/api/projects/${project.id}/settlement-pay`, body);
      showToast("结算已确认");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.inspectionForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.inspectionForm);
    body.reportedBy = user.name;
    try {
      await postAction(`/api/projects/${project.id}/inspection`, body);
      showToast("巡检记录已提交");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.rectifyForm.addEventListener("submit", async event => {
    event.preventDefault();
    const project = currentProject();
    const user = currentUser();
    const body = formData(els.rectifyForm);
    body.rectifiedBy = user.name;
    try {
      await postAction(`/api/projects/${project.id}/inspection-rectify`, body);
      showToast("整改回复已提交");
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  els.inspectionList.addEventListener("click", async event => {
    const rectifyBtn = event.target.closest("[data-rectify]");
    const confirmBtn = event.target.closest("[data-confirm]");

    if (rectifyBtn) {
      const recordId = rectifyBtn.dataset.rectify;
      els.rectifyRecordSelect.value = recordId;
      els.rectifyForm.scrollIntoView({ behavior: "smooth", block: "center" });
      els.rectifyForm.querySelector("textarea").focus();
      return;
    }

    if (confirmBtn) {
      const recordId = confirmBtn.dataset.confirm;
      const project = currentProject();
      const user = currentUser();
      if (!confirm("确认该问题已整改完成？")) return;
      try {
        await postAction(`/api/projects/${project.id}/inspection-confirm`, {
          recordId,
          confirmedBy: user.name
        });
        showToast("整改已确认");
      } catch (error) {
        showToast(error.message, "error");
      }
    }
  });
}

bindEvents();
loadData(false).catch(error => showToast(error.message, "error"));
