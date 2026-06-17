import type {
  CategoryData,
  CommentData,
  DashboardStats,
  DistrictData,
  DistrictStats,
  NotificationData,
  ReportData,
  ReportPriority,
  ReportStatus,
  VoteData,
  WeeklySummary,
} from "../../shared/types";

export type DemoUser = {
  id: number;
  openId: string;
  name: string;
  email: string | null;
  loginMethod: string | null;
  role: "user" | "admin";
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
};

type DemoState = {
  users: DemoUser[];
  reports: ReportData[];
  comments: CommentData[];
  votes: VoteData[];
  notifications: NotificationData[];
  weeklySummaries: WeeklySummary[];
};

const baseDate = new Date("2026-06-01T08:00:00.000Z");

const createDemoUser = (overrides: Partial<DemoUser> = {}): DemoUser => ({
  id: overrides.id ?? 1,
  openId: overrides.openId ?? "demo-user",
  name: overrides.name ?? "Demo User",
  email: overrides.email ?? "demo@walkwise.local",
  loginMethod: overrides.loginMethod ?? "demo",
  role: overrides.role ?? "admin",
  createdAt: overrides.createdAt ?? baseDate,
  updatedAt: overrides.updatedAt ?? baseDate,
  lastSignedIn: overrides.lastSignedIn ?? baseDate,
});

const createDemoCategories = (): CategoryData[] => [
  {
    id: 1,
    slug: "road_damage",
    nameTh: "ถนนและพื้นผิว",
    nameEn: "Road Damage",
    descriptionTh: "ปัญหาถนนและพื้นผิว",
    descriptionEn: "Road and surface issues",
    icon: "traffic-cone",
    color: "#f59e0b",
  },
  {
    id: 2,
    slug: "trash",
    nameTh: "ขยะและสิ่งแวดล้อม",
    nameEn: "Waste & Environment",
    descriptionTh: "ปัญหาขยะและสิ่งแวดล้อม",
    descriptionEn: "Waste and environmental issues",
    icon: "trash-2",
    color: "#10b981",
  },
  {
    id: 3,
    slug: "flooding",
    nameTh: "น้ำท่วม",
    nameEn: "Flooding",
    descriptionTh: "ปัญหาน้ำท่วมและระบบระบายน้ำ",
    descriptionEn: "Flooding and drainage issues",
    icon: "droplets",
    color: "#3b82f6",
  },
  {
    id: 4,
    slug: "accessibility",
    nameTh: "การเข้าถึง",
    nameEn: "Accessibility",
    descriptionTh: "สิ่งอำนวยความสะดวกสำหรับทุกคน",
    descriptionEn: "Accessibility and inclusive design",
    icon: "accessibility",
    color: "#8b5cf6",
  },
  {
    id: 5,
    slug: "street_lights",
    nameTh: "ไฟส่องสว่าง",
    nameEn: "Street Lighting",
    descriptionTh: "ปัญหาไฟส่องสว่างและความปลอดภัย",
    descriptionEn: "Street lighting and safety issues",
    icon: "lightbulb",
    color: "#f97316",
  },
  {
    id: 6,
    slug: "public_safety",
    nameTh: "ความปลอดภัยสาธารณะ",
    nameEn: "Public Safety",
    descriptionTh: "พื้นที่เสี่ยงและความปลอดภัยของผู้ใช้ทาง",
    descriptionEn: "Public safety and hazard concerns",
    icon: "shield-alert",
    color: "#ef4444",
  },
];

const createDemoDistricts = (): DistrictData[] => [
  { id: 1, nameTh: "ปทุมวัน", nameEn: "Pathum Wan", code: "PTW", latitude: "13.746", longitude: "100.534" },
  { id: 2, nameTh: "พญาไท", nameEn: "Phaya Thai", code: "PYT", latitude: "13.780", longitude: "100.540" },
  { id: 3, nameTh: "คลองเตย", nameEn: "Khlong Toei", code: "KLT", latitude: "13.723", longitude: "100.569" },
  { id: 4, nameTh: "ธนบุรี", nameEn: "Thon Buri", code: "TNB", latitude: "13.721", longitude: "100.490" },
  { id: 5, nameTh: "บางรัก", nameEn: "Bang Rak", code: "BRK", latitude: "13.728", longitude: "100.524" },
  { id: 6, nameTh: "จตุจักร", nameEn: "Chatuchak", code: "CTK", latitude: "13.806", longitude: "100.553" },
  { id: 7, nameTh: "ดินแดง", nameEn: "Din Daeng", code: "DND", latitude: "13.769", longitude: "100.552" },
  { id: 8, nameTh: "หลักสี่", nameEn: "Lak Si", code: "LKS", latitude: "13.883", longitude: "100.573" },
  { id: 9, nameTh: "สาทร", nameEn: "Sathon", code: "STN", latitude: "13.721", longitude: "100.536" },
  { id: 10, nameTh: "สัมมากร", nameEn: "Samphanthawong", code: "SMG", latitude: "13.728", longitude: "100.512" },
];

function createDemoUsers(): DemoUser[] {
  const names = [
    "Siriwan Rattanakul",
    "Kittisak Lertchai",
    "Pimchanok Suwannarat",
    "Anan Yodchai",
    "Thitiporn Boonmee",
    "Chaiyaporn Kittiwong",
    "Waranya Jantrakul",
    "Thanawat Srisuk",
    "Jiraporn Saengchai",
    "Suthep Nopparat",
    "Rattana Sirikham",
    "Narong Khunthong",
    "Supaporn Preecha",
    "Kritsada Rungsri",
    "Boonmee Charoensuk",
    "Preecha Tansakul",
    "Ornicha Yensabai",
    "Maliwan Srisang",
    "Teerapong Vongsa",
  ];

  return [
    createDemoUser({ id: 1, role: "admin", openId: "demo-admin", name: "Admin User", email: "admin@walkwise.local" }),
    ...names.map((name, index) =>
      createDemoUser({
        id: index + 2,
        openId: `demo-user-${index + 2}`,
        name,
        email: `${name.toLowerCase().replace(/\s+/g, ".")}@walkwise.local`,
        role: "user",
        createdAt: new Date(baseDate.getTime() - (index + 1) * 24 * 60 * 60 * 1000),
        updatedAt: new Date(baseDate.getTime() - (index + 1) * 24 * 60 * 60 * 1000),
        lastSignedIn: new Date(baseDate.getTime() - index * 6 * 60 * 60 * 1000),
      })
    ),
  ];
}

function createDemoReports(users: DemoUser[]): ReportData[] {
  const categories = createDemoCategories();
  const districts = createDemoDistricts();
  const titles = [
    "หลุมบนถนนสุขุมวิท 21",
    "ถังขยะล้นริมทางเท้า",
    "น้ำท่วมขังหน้าสถานีรถไฟฟ้า",
    "ป้ายจราจรเสียที่แยกอโศก",
    "ไฟส่องสว่างพังริมทางเดิน",
    "สะพานลอยชำรุดหลังฝนตก",
    "ทางเท้าบางส่วนถล่ม",
    "ท่อระบายน้ำอุดตันหน้าตลาด",
    "รั้วเหล็กชำรุดใกล้สวนสาธารณะ",
    "ฝ้าเพดานร่วงในศาลาว่าการ",
    "ปัญหาความลาดชันทางขึ้นสะพานลอย",
    "ล้อรถกระทบหลุมบนถนนวิภาวดี",
    "ก๊อกน้ำรั่วทำให้พื้นลื่น",
    "สัญญาณไฟจราจรไม่ทำงาน",
    "ขยะทิ้งบริเวณลานจอดรถ",
    "การเข้าถึงรถเข็นลำบากบริเวณทางขึ้น",
    "โคมไฟดับยาวในซอยประชาอุทิศ",
    "น้ำซึมจากท่อแตกริมถนน",
    "สายไฟร่วงใกล้ป้ายรถเมล์",
    "วัสดุก่อสร้างทิ้งไว้ริมทาง",
    "พื้นทางเดินแตกในตลาดนัด",
    "ทางจักรยานชำรุดจากการใช้งาน",
    "ฝุ่นละอองจากงานก่อสร้าง",
    "ตู้กดน้ำชำรุดที่โรงเรียน",
    "รางระบายน้ำอุดตันหน้าบ้าน",
    "แผงกั้นถนนหลุดจากที่นั่ง",
    "เก้าอี้สนามหายไปจากสวน",
    "ป้ายบอกทางมืดในยามค่ำคืน",
    "แสงไฟนับถอยหลังไม่ทำงาน",
    "แบริเออร์หินล้มทับทางเท้า",
    "หอพักมีพื้นลื่นจากน้ำรั่ว",
    "จักรยานถูกทิ้งในทางเดิน",
    "ท่อไอเสียรั่วในสะพานลอย",
    "ต้นไม้ล้มขวางทางเท้า",
    "สนามเด็กเล่นมีพื้นแตก",
    "ป้ายเตือนแสงสว่างไม่ชัด",
    "ทางสัญจรไม่ปลอดภัยช่วงฝนตก",
    "เต็นท์จำหน่ายอาหารรุกทางเท้า",
    "อุปกรณ์แสงสว่างชำรุดที่สถานีรถเมล์",
    "สี่แยกมีน้ำท่วมจากการระบายน้ำไม่ดี",
    "ทางลูกรังกร่อนบริเวณชุมชน",
    "ตลิ่งพังจากน้ำซัด",
    "ไฟส่องสว่างดับตามซอยยาว",
    "ทางขึ้นลิฟต์ไม่เอื้ออำนวย",
    "เสียงดังจากงานก่อสร้างยาวนาน",
    "มีสัตว์สุนัข roaming ติดอยู่ในท่อ",
  ];
  const descriptions = [
    "มีผลกระทบต่อผู้ใช้ทางและล้อรถทุกวัน",
    "ส่งผลต่อความปลอดภัยโดยเฉพาะตอนค่ำคืน",
    "ที่นี่มีผู้ใช้ทางจำนวนมากในช่วงชั่วโมงเร่งด่วน",
    "เห็นได้ชัดจากการสังเกตและเริ่มมีเสียงร้องเรียน",
    "ต้องการการตรวจสอบโดยเร็วเพื่อป้องกันอุบัติเหตุ",
    "สถานการณ์ลุกลามและมีผลต่อชุมชนโดยรอบ",
    "ประชาชนใช้เส้นทางนี้ทุกวันและรู้สึกไม่ปลอดภัย",
    "ปัญหานี้สร้างความรำคาญและเพิ่มความเสี่ยง",
    "คาดว่าสามารถแก้ไขได้ในระยะสั้นหากรับทราบเร็ว",
    "ผู้ใช้งานต้องอ้อมและใช้ทางเลี่ยงเพิ่มขึ้น",
  ];
  const statuses: ReportStatus[] = ["pending", "in_progress", "resolved", "citizen_verification", "closed", "rejected"];
  const priorities: ReportPriority[] = ["low", "medium", "high", "critical"];

  return Array.from({ length: 50 }, (_, index) => {
    const category = categories[(index + 2) % categories.length];
    const district = districts[index % districts.length];
    const status = statuses[index % statuses.length];
    const priority = priorities[(index + 1) % priorities.length];
    const createdAt = new Date(baseDate.getTime() - index * 22 * 60 * 60 * 1000);
    const resolvedAt = status === "resolved" || status === "closed" ? new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000) : null;
    const impactScore = priority === "critical" ? 88 + (index % 4) * 2 : priority === "high" ? 70 + (index % 5) : priority === "medium" ? 48 + (index % 4) : 26 + (index % 3);
    const user = users[(index + 1) % users.length];

    return {
      id: index + 1,
      title: titles[index],
      description: `${descriptions[index % descriptions.length]} (${district.nameTh})`,
      categoryId: category.id,
      latitude: (13.7 + (index % 10) * 0.008).toFixed(4),
      longitude: (100.5 + (index % 7) * 0.006).toFixed(4),
      address: `${district.nameTh} ${index + 1} ${index % 2 === 0 ? "ซอย" : "ถนน"}`,
      district: district.nameTh,
      status,
      priority,
      impactScore,
      impactFactors: {
        voteScore: 2 + (index % 6),
        accessibilityImpact: index % 3 === 0 ? 12 : 6,
        severityLevel: 10 + (index % 8) * 3,
        proximityScore: 10 + (index % 5) * 2,
        totalScore: impactScore,
      },
      aiCategorySuggestion: category.slug,
      aiPrioritySuggestion: priority,
      aiSeverityScore: Math.min(99, impactScore + 4),
      aiSummary: `${category.nameTh} ที่ต้องการพิจารณาโดยเร็ว`,
      upvoteCount: 0,
      commentCount: 0,
      userId: user.id,
      assignedTo: index % 4 === 0 ? 1 : null,
      resolvedAt,
      verifiedAt: status === "citizen_verification" ? createdAt : null,
      closedAt: status === "closed" ? createdAt : null,
      createdAt,
      updatedAt: createdAt,
      statusHistory: [
        {
          id: index + 100,
          reportId: index + 1,
          fromStatus: null,
          toStatus: status,
          changedBy: user.id,
          note: "Report created",
          createdAt,
        },
      ],
    };
  });
}

function createDemoComments(reports: ReportData[], users: DemoUser[]): CommentData[] {
  const comments: CommentData[] = [];
  const contentPool = [
    "มีประชาชนรายงานเหมือนกันในพื้นที่นี้",
    "ควรมีทีมเข้าตรวจสอบในสัปดาห์หน้า",
    "ตอนนี้สถานการณ์เริ่มดีขึ้นแล้ว",
    "ขอบคุณที่ช่วยติดตามปัญหานี้",
    "มีผลกระทบต่อผู้สูงอายุและเด็ก",
    "แนะนำให้เพิ่มรั้วกั้นเพื่อความปลอดภัย",
    "ผู้ใช้ทางต้องใช้เส้นทางเลี่ยงมากขึ้น",
    "เห็นปัญหานี้เป็นประจำทุกเดือน",
    "พยายามรายงานให้หน่วยงานรับทราบเร็ว",
    "ช่วยติดตามต่อเนื่องด้วยครับ",
  ];

  reports.forEach((report, index) => {
    for (let offset = 0; offset < 2; offset += 1) {
      const createdAt = new Date(report.createdAt.getTime() + (offset + 1) * 3 * 60 * 60 * 1000);
      comments.push({
        id: comments.length + 1,
        reportId: report.id,
        userId: users[(index + offset + 1) % users.length].id,
        content: contentPool[(index + offset) % contentPool.length],
        parentId: null,
        isModerated: false,
        createdAt,
        updatedAt: createdAt,
      });
    }
  });

  return comments;
}

function createDemoVotes(reports: ReportData[], users: DemoUser[]): VoteData[] {
  const votes: VoteData[] = [];
  reports.forEach((report, index) => {
    for (let offset = 0; offset < 4; offset += 1) {
      const createdAt = new Date(report.createdAt.getTime() + (offset + 1) * 2 * 60 * 60 * 1000);
      votes.push({
        id: votes.length + 1,
        reportId: report.id,
        userId: users[(index + offset + 2) % users.length].id,
        createdAt,
      });
    }
  });
  return votes;
}

const createDemoNotifications = (users: DemoUser[], reports: ReportData[]): NotificationData[] => {
  const notifications: NotificationData[] = [];
  reports.slice(0, 10).forEach((report, index) => {
    notifications.push({
      id: index + 1,
      userId: users[(index + 1) % users.length].id,
      reportId: report.id,
      type: report.priority === "critical" ? "status_update" : "system",
      titleTh: report.priority === "critical" ? "รายงานมีความสำคัญสูง" : "มีรายงานใหม่ในพื้นที่ของคุณ",
      titleEn: report.priority === "critical" ? "High-priority report" : "New report nearby",
      contentTh: `มีการอัปเดตสำหรับ ${report.title}`,
      contentEn: `There is an update for ${report.title}`,
      isRead: index % 3 !== 0,
      createdAt: new Date(report.createdAt.getTime() + 6 * 60 * 60 * 1000),
    });
  });
  return notifications;
};

const createDemoWeeklySummaries = (): WeeklySummary[] => [
  {
    id: 1,
    weekStart: new Date("2026-06-01T00:00:00.000Z"),
    weekEnd: new Date("2026-06-07T23:59:59.000Z"),
    summaryTh: "สัปดาห์นี้มีปัญหาถนน น้ำท่วม และไฟส่องสว่างที่ต้องติดตามต่อเนื่องในหลายเขต",
    summaryEn: "This week saw continued issues in road repairs, flooding hotspots, and street lighting in several districts.",
    insights: { hotspots: ["คลองเตย", "พญาไท", "ปทุมวัน"] },
    createdAt: new Date("2026-06-08T08:00:00.000Z"),
  },
  {
    id: 2,
    weekStart: new Date("2026-06-08T00:00:00.000Z"),
    weekEnd: new Date("2026-06-14T23:59:59.000Z"),
    summaryTh: "ชุมชนรายงานปัญหาเพิ่มขึ้นในพื้นที่แออัดและเขตธุรกิจหลัก",
    summaryEn: "Community reports increased in dense commercial and transit areas.",
    insights: { hotspots: ["สาทร", "บางรัก", "ธนบุรี"] },
    createdAt: new Date("2026-06-15T08:00:00.000Z"),
  },
];

function createInitialDemoState(): DemoState {
  const users = createDemoUsers();
  const reports = createDemoReports(users);
  const comments = createDemoComments(reports, users);
  const votes = createDemoVotes(reports, users);
  const notifications = createDemoNotifications(users, reports);

  reports.forEach((report) => {
    report.commentCount = comments.filter((comment) => comment.reportId === report.id).length;
    report.upvoteCount = votes.filter((vote) => vote.reportId === report.id).length;
  });

  return {
    users,
    reports,
    comments,
    votes,
    notifications,
    weeklySummaries: createDemoWeeklySummaries(),
  };
}

let demoState: DemoState = createInitialDemoState();

export function resetDemoData() {
  demoState = createInitialDemoState();
}

export function seedDemoData() {
  if (demoState.reports.length === 0) {
    demoState = createInitialDemoState();
  }
  return demoState;
}

export function getDemoCategories(): CategoryData[] {
  return createDemoCategories();
}

export function getDemoDistricts(): DistrictData[] {
  return createDemoDistricts();
}

export function getDemoReports(opts: { limit?: number; offset?: number; categoryId?: number; status?: string; userId?: number; district?: string; search?: string } = {}) {
  let items = [...demoState.reports];
  if (opts.categoryId) items = items.filter((report) => report.categoryId === opts.categoryId);
  if (opts.status) items = items.filter((report) => report.status === opts.status);
  if (opts.userId) items = items.filter((report) => report.userId === opts.userId);
  if (opts.district) items = items.filter((report) => report.district === opts.district);
  if (opts.search) {
    const q = opts.search.toLowerCase();
    items = items.filter((report) => report.title.toLowerCase().includes(q) || report.description.toLowerCase().includes(q));
  }
  return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(opts.offset || 0, (opts.offset || 0) + (opts.limit || 50));
}

export function getDemoReportById(id: number) {
  return demoState.reports.find((report) => report.id === id) ?? null;
}

export function getDemoReportWithDetails(id: number) {
  const report = getDemoReportById(id);
  if (!report) return null;
  const category = getDemoCategories().find((item) => item.id === report.categoryId) ?? null;
  const user = demoState.users.find((item) => item.id === report.userId) ?? null;
  return {
    ...report,
    images: [],
    user,
    category,
    statusHistory: (report.statusHistory ?? []).map((entry) => ({
      ...entry,
      status: entry.toStatus,
      changedAt: entry.createdAt,
    })),
  };
}

export function createDemoReport(data: {
  title: string;
  description: string;
  categoryId: number;
  latitude: string;
  longitude: string;
  address?: string;
  district?: string;
  priority?: ReportPriority;
  userId: number;
  aiCategorySuggestion?: string;
  aiPrioritySuggestion?: string;
  aiSeverityScore?: number;
  aiSummary?: string;
  impactScore?: number;
  impactFactors?: any;
}) {
  const newId = Math.max(...demoState.reports.map((report) => report.id), 0) + 1;
  const createdAt = new Date();
  const newReport: ReportData = {
    id: newId,
    title: data.title,
    description: data.description,
    categoryId: data.categoryId,
    latitude: data.latitude,
    longitude: data.longitude,
    address: data.address ?? null,
    district: data.district ?? null,
    status: "pending",
    priority: data.priority ?? "medium",
    impactScore: data.impactScore ?? 0,
    impactFactors: data.impactFactors ?? null,
    aiCategorySuggestion: data.aiCategorySuggestion ?? null,
    aiPrioritySuggestion: data.aiPrioritySuggestion ?? null,
    aiSeverityScore: data.aiSeverityScore ?? null,
    aiSummary: data.aiSummary ?? null,
    upvoteCount: 0,
    commentCount: 0,
    userId: data.userId,
    assignedTo: null,
    resolvedAt: null,
    verifiedAt: null,
    closedAt: null,
    createdAt,
    updatedAt: createdAt,
    statusHistory: [
      {
        id: newId + 1000,
        reportId: newId,
        fromStatus: null,
        toStatus: "pending",
        changedBy: data.userId,
        note: "Report created",
        createdAt,
      },
    ],
  };
  demoState.reports.unshift(newReport);
  return newId;
}

export function updateDemoReport(id: number, data: Partial<ReportData> & { impactScore?: number; impactFactors?: any }) {
  const index = demoState.reports.findIndex((report) => report.id === id);
  if (index === -1) return;
  demoState.reports[index] = {
    ...demoState.reports[index],
    ...data,
    updatedAt: new Date(),
  };
}

export function changeDemoReportStatus(reportId: number, newStatus: ReportStatus, changedBy: number, note?: string) {
  const report = demoState.reports.find((item) => item.id === reportId);
  if (!report) throw new Error("Report not found");
  const oldStatus = report.status;
  report.status = newStatus;
  report.updatedAt = new Date();
  report.statusHistory = [
    ...(report.statusHistory ?? []),
    {
      id: Date.now(),
      reportId,
      fromStatus: oldStatus,
      toStatus: newStatus,
      changedBy,
      note: note ?? null,
      createdAt: new Date(),
    },
  ];
  return { oldStatus, newStatus };
}

export function deleteDemoReport(id: number) {
  demoState.reports = demoState.reports.filter((report) => report.id !== id);
  demoState.comments = demoState.comments.filter((comment) => comment.reportId !== id);
  demoState.votes = demoState.votes.filter((vote) => vote.reportId !== id);
  demoState.notifications = demoState.notifications.filter((notification) => notification.reportId !== id);
}

export function getDemoReportImages(_reportId: number) {
  return [];
}

export function addDemoReportImage(_data: { reportId: number; imageUrl: string; fileKey: string; caption?: string }) {
  return undefined;
}

export function getDemoComments(reportId: number) {
  return demoState.comments
    .filter((comment) => comment.reportId === reportId && !comment.isModerated)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((comment) => ({
      ...comment,
      user: demoState.users.find((user) => user.id === comment.userId) ?? null,
    }));
}

export function getAllDemoComments(opts: { limit?: number; offset?: number; moderated?: boolean } = {}) {
  let items = [...demoState.comments];
  if (opts.moderated !== undefined) {
    items = items.filter((comment) => comment.isModerated === opts.moderated);
  }
  return items
    .slice(opts.offset || 0, (opts.offset || 0) + (opts.limit || 50))
    .map((comment) => ({
      ...comment,
      user: demoState.users.find((user) => user.id === comment.userId) ?? null,
    }));
}

export function addDemoComment(data: { reportId: number; userId: number; content: string; parentId?: number }) {
  const createdAt = new Date();
  const item: CommentData = {
    id: Date.now(),
    reportId: data.reportId,
    userId: data.userId,
    content: data.content,
    parentId: data.parentId ?? null,
    isModerated: false,
    createdAt,
    updatedAt: createdAt,
  };
  demoState.comments.unshift(item);
  const report = demoState.reports.find((entry) => entry.id === data.reportId);
  if (report) {
    report.commentCount += 1;
  }
  return item;
}

export function deleteDemoComment(id: number, reportId: number) {
  demoState.comments = demoState.comments.filter((comment) => comment.id !== id);
  const report = demoState.reports.find((entry) => entry.id === reportId);
  if (report) {
    report.commentCount = Math.max(report.commentCount - 1, 0);
  }
}

export function moderateDemoComment(id: number) {
  const comment = demoState.comments.find((entry) => entry.id === id);
  if (!comment) return;
  comment.isModerated = true;
  comment.updatedAt = new Date();
  const report = demoState.reports.find((entry) => entry.id === comment.reportId);
  if (report) {
    report.commentCount = Math.max(report.commentCount - 1, 0);
  }
}

export function toggleDemoVote(reportId: number, userId: number) {
  const existing = demoState.votes.find((vote) => vote.reportId === reportId && vote.userId === userId);
  if (existing) {
    demoState.votes = demoState.votes.filter((vote) => vote.id !== existing.id);
    const report = demoState.reports.find((entry) => entry.id === reportId);
    if (report) {
      report.upvoteCount = Math.max(report.upvoteCount - 1, 0);
    }
    return false;
  }
  const createdAt = new Date();
  demoState.votes.push({ id: Date.now(), reportId, userId, createdAt });
  const report = demoState.reports.find((entry) => entry.id === reportId);
  if (report) {
    report.upvoteCount += 1;
  }
  return true;
}

export function getDemoUserVotes(userId: number) {
  return demoState.votes.filter((vote) => vote.userId === userId);
}

export function buildDemoDashboardStats(): DashboardStats {
  const monthlyTrends = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const count = demoState.reports.filter((report) => report.createdAt.toISOString().slice(0, 7) === monthKey).length;
    return { month: monthKey, count };
  });
  const categoryBreakdown = demoState.reports.reduce<Record<string, { categoryId: number; slug: string; count: number }>>((acc, report) => {
    const category = getDemoCategories().find((item) => item.id === report.categoryId);
    const key = report.categoryId.toString();
    if (!acc[key]) {
      acc[key] = { categoryId: report.categoryId, slug: category?.slug || "", count: 0 };
    }
    acc[key].count += 1;
    return acc;
  }, {});
  const districtBreakdown = demoState.reports.reduce<Record<string, number>>((acc, report) => {
    const district = report.district || "Unknown";
    acc[district] = (acc[district] || 0) + 1;
    return acc;
  }, {});
  return {
    totalReports: demoState.reports.length,
    resolvedReports: demoState.reports.filter((report) => report.status === "resolved" || report.status === "closed").length,
    pendingReports: demoState.reports.filter((report) => report.status === "pending").length,
    inProgressReports: demoState.reports.filter((report) => report.status === "in_progress").length,
    closedReports: demoState.reports.filter((report) => report.status === "closed").length,
    activeUsers: demoState.users.length,
    monthlyTrends,
    categoryBreakdown: Object.values(categoryBreakdown),
    districtBreakdown: Object.entries(districtBreakdown).map(([district, count]) => ({ district, count })),
  };
}

export function getDemoDistrictStats(): DistrictStats[] {
  const districtMap = demoState.reports.reduce<Record<string, { totalReports: number; resolvedReports: number }>>((acc, report) => {
    const district = report.district || "Unknown";
    if (!acc[district]) acc[district] = { totalReports: 0, resolvedReports: 0 };
    acc[district].totalReports += 1;
    if (report.status === "resolved" || report.status === "closed") acc[district].resolvedReports += 1;
    return acc;
  }, {});
  return Object.entries(districtMap).map(([district, stats]) => ({
    district,
    totalReports: stats.totalReports,
    resolvedReports: stats.resolvedReports,
    avgResolutionDays: null,
    topCategory: null,
  }));
}

export function getDemoUserNotifications(userId: number) {
  return demoState.notifications.filter((notification) => notification.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export function markDemoNotificationRead(id: number) {
  const notification = demoState.notifications.find((entry) => entry.id === id);
  if (notification) notification.isRead = true;
}

export function createDemoNotification(data: { userId: number; reportId?: number; type: NotificationData["type"]; titleTh: string; titleEn: string; contentTh?: string; contentEn?: string }) {
  const notification: NotificationData = {
    id: Date.now(),
    userId: data.userId,
    reportId: data.reportId ?? null,
    type: data.type,
    titleTh: data.titleTh,
    titleEn: data.titleEn,
    contentTh: data.contentTh ?? null,
    contentEn: data.contentEn ?? null,
    isRead: false,
    createdAt: new Date(),
  };
  demoState.notifications.unshift(notification);
  return notification;
}

export function getDemoLatestWeeklySummary() {
  return demoState.weeklySummaries[0] ?? null;
}

export function saveDemoWeeklySummary(data: { weekStart: Date; weekEnd: Date; summaryTh: string; summaryEn: string; insights?: any }) {
  const summary: WeeklySummary = {
    id: Date.now(),
    weekStart: data.weekStart,
    weekEnd: data.weekEnd,
    summaryTh: data.summaryTh,
    summaryEn: data.summaryEn,
    insights: data.insights ?? null,
    createdAt: new Date(),
  };
  demoState.weeklySummaries.unshift(summary);
  return summary;
}

export function getDemoAllUsers(opts: { limit?: number; offset?: number } = {}) {
  return demoState.users.slice(opts.offset || 0, (opts.offset || 0) + (opts.limit || 50));
}

export function getDemoReportCountByStatus() {
  return [
    { status: "pending", count: demoState.reports.filter((report) => report.status === "pending").length },
    { status: "in_progress", count: demoState.reports.filter((report) => report.status === "in_progress").length },
    { status: "resolved", count: demoState.reports.filter((report) => report.status === "resolved").length },
    { status: "citizen_verification", count: demoState.reports.filter((report) => report.status === "citizen_verification").length },
    { status: "closed", count: demoState.reports.filter((report) => report.status === "closed").length },
    { status: "rejected", count: demoState.reports.filter((report) => report.status === "rejected").length },
  ];
}
