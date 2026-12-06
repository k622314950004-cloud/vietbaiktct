import type { ArticleSection } from "./types";

export type PolicyAdvisoryAudit = {
  status: "passed" | "warning" | "failed";
  checks: {
    title: boolean;
    noForbiddenFormality: boolean;
    executiveSummary: boolean;
    eventAnalysis: boolean;
    scenarioAndTimeline: boolean;
    coordinationAndLongTermPolicy: boolean;
  };
  errors: string[];
  warnings: string[];
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/\s*\/\s*/g, " / ")
    .replace(/\s*&\s*/g, " & ")
    .replace(/\s+/g, " ");
}

function sectionBy(sections: ArticleSection[], pattern: RegExp) {
  return sections.find((section) => pattern.test(normalize(section.heading)));
}

function tableRows(value: string, headerFragment: string) {
  const lines = value.split("\n").map((line) => normalize(line).trim());
  const header = lines.findIndex((line) => line.startsWith("|") && line.includes(headerFragment));
  if (header < 0) return 0;
  let rows = 0;
  for (let index = header + 2; index < lines.length && lines[index].startsWith("|"); index += 1) rows += 1;
  return rows;
}

export function auditPolicyAdvisory(title: string, dek: string, sections: ArticleSection[], usedTheoryNames: string[] = []): PolicyAdvisoryAudit {
  const errors: string[] = [];
  const warnings: string[] = [];
  const normalizedTitle = normalize(title);
  const normalizedHeader = normalize(`${title}\n${dek}`);
  const visibleText = normalize([title, dek, ...sections.flatMap((section) => [section.heading, section.body])].join("\n"));
  const forbiddenFormality = /kinh gui|nguoi bao cao|kinh trinh|noi nhan|bo truong|pho thu tuong|thu truong/;
  const theoryInTitle = /kinh te chinh tri quoc te|ktctqt|\bipe\b|weaponized interdependence|structural power|asymmetric interdependence|regulatory arbitrage|strategic hedging|farrell|newman|keohane|nye|susan strange/;
  const journalisticMetadata = /ngay dang|thoi gian doc|ban phan tich|theo phong vien/;
  const retrievedTheoryInHeader = usedTheoryNames.map(normalize).some((name) => normalizedHeader.includes(name) || normalizedHeader.includes(name.split(/ va |,/)[0]));
  const titleOk = Boolean(title.trim()) && !title.includes("?") && !theoryInTitle.test(normalizedHeader) && !retrievedTheoryInHeader && !forbiddenFormality.test(normalizedHeader);
  if (!titleOk) errors.push("Tiêu đề hoặc mô tả đầu báo cáo còn dấu hỏi, danh xưng trình/nhận hoặc tên môn học/lý thuyết.");
  const noForbiddenFormality = !forbiddenFormality.test(visibleText) && !journalisticMetadata.test(visibleText);
  if (!noForbiddenFormality) errors.push("Văn bản còn thể thức trình/nhận, danh xưng chức vụ hoặc metadata báo chí bị cấm.");

  const summary = sectionBy(sections, /tom tat dieu hanh/);
  const summaryBullets = summary?.body.split(/\n/).filter((line) => /^\s*[-•]\s+/.test(line)).length || 0;
  const executiveSummary = Boolean(summary && summaryBullets >= 3 && summaryBullets <= 4);
  if (!executiveSummary) errors.push("Tóm tắt điều hành phải có đúng 3–4 gạch đầu dòng.");

  const partOne = sectionBy(sections, /phan i\..*danh gia tac dong/);
  const partOneBody = partOne?.body || "";
  const normalizedPartOne = partOneBody.split("\n").map(normalize).join("\n");
  const theoryLabels = usedTheoryNames.map(normalize).flatMap((name) => [name, name.split(/ va |,/)[0]]).filter((name) => name.length >= 8);
  const eventHeading = /^\s*(?:#{1,6}\s*)?(?:\*\*)?su kien\s+\d+/imu;
  const eventBlocks = normalizedPartOne.split(/(?=^\s*(?:#{1,6}\s*)?(?:\*\*)?su kien\s+\d+)/gimu).filter((block) => eventHeading.test(block));
  const eventsComplete = eventBlocks.length > 0 && eventBlocks.every((block) => {
    const subpart = (letter: string) => new RegExp(`(?:^|\\n)\\s*(?:#{1,6}\\s*)?(?:\\*\\*)?${letter}\\)`, "m");
    const theoryAnalysis = block.match(/(?:^|\n)\s*(?:#{1,6}\s*)?(?:\*\*)?b\)([\s\S]*?)(?=(?:^|\n)\s*(?:#{1,6}\s*)?(?:\*\*)?c\))/m)?.[1] || "";
    return subpart("a").test(block)
      && subpart("b").test(block)
      && subpart("c").test(block)
      && subpart("d").test(block)
      && theoryLabels.some((label) => theoryAnalysis.includes(label))
      && block.includes("nhom nganh / linh vuc")
      && block.includes("chieu huong tac dong")
      && block.includes("co che tac dong va bieu hien cu the")
      && /\[r\d+(?:\s*,\s*r\d+)*\]/i.test(block)
      && tableRows(block, "nhom nganh / linh vuc") >= 3;
  });
  const eventAnalysis = Boolean(partOne && eventsComplete);
  if (!eventAnalysis) errors.push("Phần I chưa có sự kiện đi đủ a–d, chưa nêu khung lý thuyết đã dùng hoặc thiếu bảng tác động ba cột theo ngành.");

  const partTwo = sectionBy(sections, /phan ii\..*kich ban/);
  const partTwoText = normalize(partTwo?.body || "");
  const preScenarioTable = (partTwo?.body || "").split("|")[0];
  const cognitiveWarnings = preScenarioTable.split("\n").filter((line) => /^\s*[-•]\s+/.test(line)).length;
  const scenarioAndTimeline = Boolean(partTwo
    && cognitiveWarnings >= 2 && cognitiveWarnings <= 3
    && partTwoText.includes("cong cu phap ly & dau hieu nhan dien")
    && partTwoText.includes("tac dong chuoi cung ung / thi truong")
    && partTwoText.includes("rui ro & ap luc toi viet nam")
    && partTwoText.includes("trong tam ung pho vi mo")
    && partTwoText.includes("moc thoi gian")
    && partTwoText.includes("su kien phap ly / chinh sach")
    && /kich ban[^.\n|]{0,80}(?:co so|kha nang cao nhat|xac suat cao nhat)/.test(partTwoText)
    && tableRows(partTwo?.body || "", "kich ban") >= 3
    && tableRows(partTwo?.body || "", "moc thoi gian") >= 1);
  if (!scenarioAndTimeline) errors.push("Phần II chưa đủ ma trận ba kịch bản, kịch bản cơ sở/khả năng cao nhất và bảng lộ trình giám sát.");

  const partThree = sectionBy(sections, /phan iii\..*ket luan/);
  const partThreeText = normalize(partThree?.body || "");
  const stakeholderGroups = [
    /dieu phoi lien nganh trung uong|lien nganh trung uong/,
    /quan ly dau tu|chinh quyen dia phuong/,
    /ngoai giao kinh te|thuong mai quoc te/,
    /tap doan|doanh nghiep nganh hang|hiep hoi/,
  ];
  const policySubsections = [1, 2, 3].every((number) => new RegExp(`(?:^|\\n)#{2,4}\\s*${number}\\.`, "m").test(partThree?.body || ""));
  const longTermBlock = (partThree?.body || "").split(/(?:^|\n)#{2,4}\s*3\./m)[1] || "";
  const longTermDirections = longTermBlock.split("\n").filter((line) => /^\s*[-•]\s+/.test(line)).length;
  const coordinationAndLongTermPolicy = Boolean(partThree
    && policySubsections
    && stakeholderGroups.every((pattern) => pattern.test(partThreeText))
    && partThreeText.includes("khoi chu the thuc thi")
    && partThreeText.includes("nhiem vu trong tam")
    && partThreeText.includes("san pham / cong cu cot loi")
    && partThreeText.includes("tien do uu tien")
    && /trung.*dai han/.test(partThreeText)
    && longTermDirections >= 3 && longTermDirections <= 4
    && tableRows(partThree?.body || "", "khoi chu the thuc thi") >= 4);
  if (!coordinationAndLongTermPolicy) errors.push("Phần III chưa đủ bốn khối chủ thể, ma trận trách nhiệm và hàm ý trung–dài hạn.");

  if (sections.length !== 4) errors.push(`Báo cáo phải có đúng 4 section cấp cao; hiện có ${sections.length}.`);
  if (!/tac dong|danh gia|dinh huong|ung pho|giai phap/.test(normalizedTitle)) {
    warnings.push("Tiêu đề nên thể hiện rõ đánh giá tác động, định hướng ứng phó hoặc giải pháp chính sách.");
  }
  return {
    status: errors.length ? "failed" : warnings.length ? "warning" : "passed",
    checks: { title: titleOk, noForbiddenFormality, executiveSummary, eventAnalysis, scenarioAndTimeline, coordinationAndLongTermPolicy },
    errors,
    warnings,
  };
}
