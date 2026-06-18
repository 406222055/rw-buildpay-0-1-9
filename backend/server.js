const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 4317);
const ROOT = path.resolve(__dirname, "..");
const FRONTEND_DIR = path.join(ROOT, "frontend");
const DATA_FILE = process.env.BUILDPAY_DATA_FILE || path.join(__dirname, "data", "store.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const REVIEW_DECISIONS = {
  approved: "验收通过",
  rejected: "退回整改"
};

function now() {
  return new Date().toISOString();
}

function makeId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

function seedData() {
  const time = now();
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().split("T")[0];
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
  const inThreeDays = new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0];

  return {
    users: [
      { id: "u-owner", name: "林业主", role: "owner", title: "建设单位项目经理" },
      { id: "u-contractor", name: "周承包", role: "contractor", title: "施工单位负责人" },
      { id: "u-supervisor", name: "许监理", role: "supervisor", title: "监理工程师" },
      { id: "u-finance", name: "陈财务", role: "finance", title: "结算专员" }
    ],
    projects: [
      {
        id: "p-river",
        code: "GC-2026-017",
        name: "河岸步道改造工程",
        owner: "东城建设办",
        contractor: "启明市政",
        supervisor: "正衡监理",
        contractAmount: 1280000,
        paidAmount: 384000,
        settlementAmount: 0,
        progress: 62,
        stage: "基础与铺装",
        status: "in_progress",
        statusText: "施工中",
        riskLevel: "中",
        deadline: "2026-07-22",
        updatedAt: time,
        progressReports: [
          {
            id: "r-seed-1",
            progress: 62,
            stage: "基础与铺装",
            summary: "主路基层完成，亲水平台钢构安装完成 70%。",
            blockers: "夜间噪声审批未批复，西侧铺装班组暂缓进场。",
            reporter: "周承包",
            createdAt: time
          }
        ],
        acceptanceRequests: [],
        settlementRequests: [],
        inspectionRecords: [
          {
            id: "i-seed-1",
            problemDescription: "西侧边坡临边防护缺失，存在人员坠落风险。",
            rectificationRequirement: "立即搭设高度不低于1.2米的防护栏杆，刷红白警示漆，设置警示标识。",
            deadline: twoDaysAgo,
            status: "overdue",
            statusText: "逾期未回复",
            reportedBy: "许监理",
            reportedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
            rectificationReply: "",
            rectifiedBy: "",
            rectifiedAt: ""
          },
          {
            id: "i-seed-2",
            problemDescription: "部分钢材堆放未架空，直接接触地面，存在锈蚀风险。",
            rectificationRequirement: "采用木方或型钢垫高架空堆放，离地高度不小于30cm，做好防雨覆盖。",
            deadline: inThreeDays,
            status: "pending",
            statusText: "待整改",
            reportedBy: "许监理",
            reportedAt: yesterday,
            rectificationReply: "",
            rectifiedBy: "",
            rectifiedAt: ""
          },
          {
            id: "i-seed-3",
            problemDescription: "现场临时用电线缆私拉乱接，部分线缆破损裸露。",
            rectificationRequirement: "立即整改，线缆采用穿管或桥架敷设，破损线缆全部更换，配电箱加装漏电保护器。",
            deadline: nextWeek,
            status: "rectified",
            statusText: "已整改待核验",
            reportedBy: "许监理",
            reportedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
            rectificationReply: "已按要求完成整改，所有破损线缆已更换，配电箱已加装漏电保护器。",
            rectifiedBy: "周承包",
            rectifiedAt: new Date(Date.now() - 2 * 86400000).toISOString()
          }
        ],
        events: [
          { id: makeId("e"), type: "立项", actor: "系统", message: "项目已进入施工进度跟踪。", createdAt: time }
        ]
      },
      {
        id: "p-school",
        code: "GC-2026-021",
        name: "实验小学教学楼修缮",
        owner: "城南教育局",
        contractor: "荣筑工程",
        supervisor: "信合监理",
        contractAmount: 760000,
        paidAmount: 228000,
        settlementAmount: 0,
        progress: 100,
        stage: "竣工资料",
        status: "acceptance_requested",
        statusText: "待验收",
        riskLevel: "低",
        deadline: "2026-06-29",
        updatedAt: time,
        progressReports: [
          {
            id: "r-seed-2",
            progress: 100,
            stage: "竣工资料",
            summary: "屋面防水、墙面修补和电路整理均已完成。",
            blockers: "等待建设单位组织联合验收。",
            reporter: "周承包",
            createdAt: time
          }
        ],
        acceptanceRequests: [
          {
            id: "a-seed-1",
            scope: "教学楼二至四层修缮工程",
            evidence: "竣工图、材料合格证、现场照片已提交。",
            status: "pending",
            statusText: "待验收",
            requestedBy: "周承包",
            requestedAt: time,
            reviewedBy: "",
            reviewedAt: "",
            comment: ""
          }
        ],
        settlementRequests: [],
        inspectionRecords: [
          {
            id: "i-seed-4",
            problemDescription: "三层走廊灯具安装高度不足，存在碰撞风险。",
            rectificationRequirement: "调整灯具安装高度至2.8米以上，或采用防护型灯具。",
            deadline: nextWeek,
            status: "confirmed",
            statusText: "已确认",
            reportedBy: "许监理",
            reportedAt: new Date(Date.now() - 15 * 86400000).toISOString(),
            rectificationReply: "已将走廊灯具全部调整至2.9米高度，满足安全要求。",
            rectifiedBy: "周承包",
            rectifiedAt: new Date(Date.now() - 12 * 86400000).toISOString()
          }
        ],
        events: [
          { id: makeId("e"), type: "验收申请", actor: "周承包", message: "提交教学楼二至四层修缮工程验收。", createdAt: time }
        ]
      }
    ]
  };
}

function ensureStore() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(seedData(), null, 2), "utf8");
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error("请求体过大"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("JSON 格式不正确"));
      }
    });
    req.on("error", reject);
  });
}

function refreshInspectionStatus(project) {
  if (!project.inspectionRecords) {
    project.inspectionRecords = [];
  }
  const today = new Date().toISOString().split("T")[0];
  project.inspectionRecords.forEach(record => {
    if (record.status === "pending" && record.deadline < today) {
      record.status = "overdue";
      record.statusText = "逾期未回复";
    }
  });
}

function publicProject(project) {
  refreshInspectionStatus(project);
  const latestAcceptance = project.acceptanceRequests[project.acceptanceRequests.length - 1] || null;
  const latestSettlement = project.settlementRequests[project.settlementRequests.length - 1] || null;
  const overdueCount = project.inspectionRecords.filter(r => r.status === "overdue").length;
  return {
    ...project,
    latestAcceptance,
    latestSettlement,
    unpaidAmount: Math.max(project.contractAmount - project.paidAmount, 0),
    overdueInspectionCount: overdueCount
  };
}

function findProject(store, id) {
  return store.projects.find(project => project.id === id);
}

function refreshProjectStatus(project) {
  const latestAcceptance = project.acceptanceRequests[project.acceptanceRequests.length - 1];
  const latestSettlement = project.settlementRequests[project.settlementRequests.length - 1];

  if (latestSettlement?.status === "paid") {
    project.status = "settled";
    project.statusText = "已结算";
    return;
  }
  if (latestSettlement?.status === "pending") {
    project.status = "settlement_requested";
    project.statusText = "待结算";
    return;
  }
  if (latestAcceptance?.status === "approved") {
    project.status = "accepted";
    project.statusText = "验收通过";
    return;
  }
  if (latestAcceptance?.status === "pending") {
    project.status = "acceptance_requested";
    project.statusText = "待验收";
    return;
  }
  if (latestAcceptance?.status === "rejected") {
    project.status = "rectifying";
    project.statusText = "整改中";
    return;
  }
  project.status = project.progress >= 100 ? "ready_acceptance" : "in_progress";
  project.statusText = project.progress >= 100 ? "可申请验收" : "施工中";
}

function appendEvent(project, type, actor, message) {
  project.events.unshift({
    id: makeId("e"),
    type,
    actor,
    message,
    createdAt: now()
  });
}

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label}不能为空`);
  }
  return value.trim();
}

function requireNumber(value, label, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new Error(`${label}必须在 ${min} 到 ${max} 之间`);
  }
  return number;
}

async function handleApi(req, res, pathname) {
  const store = readStore();

  if (req.method === "GET" && pathname === "/api/overview") {
    const totalContract = store.projects.reduce((sum, item) => sum + item.contractAmount, 0);
    const totalPaid = store.projects.reduce((sum, item) => sum + item.paidAmount, 0);
    const pendingAcceptance = store.projects.filter(item => item.status === "acceptance_requested").length;
    const pendingSettlement = store.projects.filter(item => item.status === "settlement_requested").length;
    const publicProjects = store.projects.map(publicProject);
    const overdueInspections = publicProjects.reduce((sum, item) => sum + (item.overdueInspectionCount || 0), 0);
    sendJson(res, 200, {
      projects: publicProjects,
      users: store.users,
      stats: {
        projectCount: store.projects.length,
        totalContract,
        totalPaid,
        pendingAcceptance,
        pendingSettlement,
        overdueInspections,
        averageProgress: Math.round(store.projects.reduce((sum, item) => sum + item.progress, 0) / store.projects.length)
      }
    });
    return;
  }

  const match = pathname.match(/^\/api\/projects\/([^/]+)\/(progress|acceptance|acceptance-review|settlement|settlement-pay|inspection|inspection-rectify|inspection-confirm)$/);
  if (!match || req.method !== "POST") {
    sendError(res, 404, "接口不存在");
    return;
  }

  const project = findProject(store, decodeURIComponent(match[1]));
  if (!project) {
    sendError(res, 404, "项目不存在");
    return;
  }

  try {
    const body = await parseBody(req);
    const action = match[2];

    if (action === "progress") {
      if (project.status === "settled") {
        throw new Error("已结算项目不能继续上报进度");
      }
      const progress = requireNumber(body.progress, "进度", 0, 100);
      const stage = requireText(body.stage, "当前阶段");
      const summary = requireText(body.summary, "进度说明");
      const blockers = typeof body.blockers === "string" ? body.blockers.trim() : "";
      const reporter = requireText(body.reporter, "上报人");
      project.progress = progress;
      project.stage = stage;
      project.updatedAt = now();
      project.progressReports.unshift({
        id: makeId("r"),
        progress,
        stage,
        summary,
        blockers,
        reporter,
        createdAt: project.updatedAt
      });
      refreshProjectStatus(project);
      appendEvent(project, "进度上报", reporter, `更新到 ${progress}%：${summary}`);
    }

    if (action === "acceptance") {
      if (project.progress < 100) {
        throw new Error("进度未达到 100%，不能申请验收");
      }
      const pending = project.acceptanceRequests.some(item => item.status === "pending");
      if (pending) {
        throw new Error("已有待处理的验收申请");
      }
      const accepted = project.acceptanceRequests.some(item => item.status === "approved");
      if (accepted) {
        throw new Error("项目已验收通过，不能重复申请");
      }
      const scope = requireText(body.scope, "验收范围");
      const evidence = requireText(body.evidence, "验收资料");
      const requestedBy = requireText(body.requestedBy, "申请人");
      project.acceptanceRequests.push({
        id: makeId("a"),
        scope,
        evidence,
        status: "pending",
        statusText: "待验收",
        requestedBy,
        requestedAt: now(),
        reviewedBy: "",
        reviewedAt: "",
        comment: ""
      });
      refreshProjectStatus(project);
      appendEvent(project, "验收申请", requestedBy, `提交验收：${scope}`);
    }

    if (action === "acceptance-review") {
      const pending = project.acceptanceRequests.find(item => item.status === "pending");
      if (!pending) {
        throw new Error("没有待处理的验收申请");
      }
      const decision = requireText(body.decision, "验收结论");
      if (!REVIEW_DECISIONS[decision]) {
        throw new Error("验收结论只能是 approved 或 rejected");
      }
      const reviewedBy = requireText(body.reviewedBy, "验收人");
      const comment = requireText(body.comment, "验收意见");
      pending.status = decision;
      pending.statusText = REVIEW_DECISIONS[decision];
      pending.reviewedBy = reviewedBy;
      pending.reviewedAt = now();
      pending.comment = comment;
      refreshProjectStatus(project);
      appendEvent(project, REVIEW_DECISIONS[decision], reviewedBy, comment);
    }

    if (action === "settlement") {
      const accepted = project.acceptanceRequests.some(item => item.status === "approved");
      if (!accepted) {
        throw new Error("项目未验收通过，不能申请结算");
      }
      const pending = project.settlementRequests.some(item => item.status === "pending");
      if (pending) {
        throw new Error("已有待处理的结算申请");
      }
      const paid = project.settlementRequests.some(item => item.status === "paid");
      if (paid) {
        throw new Error("项目已结算，不能重复申请");
      }
      const requestedAmount = requireNumber(body.requestedAmount, "申请结算金额", 1, project.contractAmount);
      const deduction = requireNumber(body.deduction || 0, "扣减金额", 0, requestedAmount);
      const reason = requireText(body.reason, "结算说明");
      const requestedBy = requireText(body.requestedBy, "申请人");
      project.settlementRequests.push({
        id: makeId("s"),
        requestedAmount,
        deduction,
        finalAmount: requestedAmount - deduction,
        reason,
        status: "pending",
        statusText: "待结算",
        requestedBy,
        requestedAt: now(),
        paidBy: "",
        paidAt: "",
        payComment: ""
      });
      refreshProjectStatus(project);
      appendEvent(project, "结算申请", requestedBy, `申请结算 ${requestedAmount - deduction} 元。`);
    }

    if (action === "settlement-pay") {
      const pending = project.settlementRequests.find(item => item.status === "pending");
      if (!pending) {
        throw new Error("没有待确认的结算申请");
      }
      const paidBy = requireText(body.paidBy, "确认人");
      const payComment = requireText(body.payComment, "确认说明");
      pending.status = "paid";
      pending.statusText = "已结算";
      pending.paidBy = paidBy;
      pending.paidAt = now();
      pending.payComment = payComment;
      project.settlementAmount = pending.finalAmount;
      project.paidAmount = Math.min(project.contractAmount, project.paidAmount + pending.finalAmount);
      refreshProjectStatus(project);
      appendEvent(project, "结算确认", paidBy, payComment);
    }

    if (action === "inspection") {
      const problemDescription = requireText(body.problemDescription, "问题描述");
      const rectificationRequirement = requireText(body.rectificationRequirement, "整改要求");
      const deadline = requireText(body.deadline, "整改期限");
      const reportedBy = requireText(body.reportedBy, "提交人");
      const today = new Date().toISOString().split("T")[0];
      const status = deadline < today ? "overdue" : "pending";
      const statusText = deadline < today ? "逾期未回复" : "待整改";
      if (!project.inspectionRecords) {
        project.inspectionRecords = [];
      }
      project.inspectionRecords.unshift({
        id: makeId("i"),
        problemDescription,
        rectificationRequirement,
        deadline,
        status,
        statusText,
        reportedBy,
        reportedAt: now(),
        rectificationReply: "",
        rectifiedBy: "",
        rectifiedAt: ""
      });
      refreshInspectionStatus(project);
      appendEvent(project, "巡检记录", reportedBy, `新增巡检问题：${problemDescription.slice(0, 50)}${problemDescription.length > 50 ? "..." : ""}`);
    }

    if (action === "inspection-rectify") {
      const recordId = requireText(body.recordId, "记录ID");
      if (!project.inspectionRecords) {
        project.inspectionRecords = [];
      }
      const record = project.inspectionRecords.find(item => item.id === recordId);
      if (!record) {
        throw new Error("巡检记录不存在");
      }
      if (record.status !== "pending" && record.status !== "overdue") {
        throw new Error("该记录已处理，不能重复回复");
      }
      const rectificationReply = requireText(body.rectificationReply, "整改回复");
      const rectifiedBy = requireText(body.rectifiedBy, "回复人");
      record.rectificationReply = rectificationReply;
      record.rectifiedBy = rectifiedBy;
      record.rectifiedAt = now();
      record.status = "rectified";
      record.statusText = "已整改待核验";
      refreshInspectionStatus(project);
      appendEvent(project, "整改回复", rectifiedBy, `回复巡检问题：${record.problemDescription.slice(0, 50)}${record.problemDescription.length > 50 ? "..." : ""}`);
    }

    if (action === "inspection-confirm") {
      const recordId = requireText(body.recordId, "记录ID");
      if (!project.inspectionRecords) {
        project.inspectionRecords = [];
      }
      const record = project.inspectionRecords.find(item => item.id === recordId);
      if (!record) {
        throw new Error("巡检记录不存在");
      }
      if (record.status !== "rectified") {
        throw new Error("该记录未提交整改，不能确认");
      }
      const confirmedBy = requireText(body.confirmedBy, "确认人");
      record.status = "confirmed";
      record.statusText = "已确认";
      refreshInspectionStatus(project);
      appendEvent(project, "整改确认", confirmedBy, `确认整改完成：${record.problemDescription.slice(0, 50)}${record.problemDescription.length > 50 ? "..." : ""}`);
    }

    project.updatedAt = now();
    writeStore(store);
    sendJson(res, 200, { project: publicProject(project), statsUpdatedAt: now() });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

function serveStatic(req, res, pathname) {
  const requested = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(FRONTEND_DIR, requested));
  if (!filePath.startsWith(FRONTEND_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === "OPTIONS") {
    sendJson(res, 204, {});
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    handleApi(req, res, url.pathname).catch(error => sendError(res, 500, error.message));
    return;
  }
  serveStatic(req, res, url.pathname);
});

ensureStore();
server.listen(PORT, "127.0.0.1", () => {
  console.log(`rw-buildpay server listening at http://127.0.0.1:${PORT}`);
});
