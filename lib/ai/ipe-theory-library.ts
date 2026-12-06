export type IpeTheoryId =
  | "economic-nationalism"
  | "liberal-institutionalism"
  | "structuralism-dependency-gvc"
  | "hegemonic-stability"
  | "two-level-games"
  | "geoeconomics-economic-statecraft"
  | "open-economy-politics"
  | "complex-interdependence"
  | "strategic-trade"
  | "regulatory-arbitrage-trade-diversion"
  | "strategic-hedging"
  | "institutional-political-economy"
  | "developmental-state"
  | "structural-power";

export type IpeTheoryCard = {
  id: IpeTheoryId;
  nameVi: string;
  nameEn: string;
  family: string;
  coreMechanism: string;
  causalChain: string[];
  diagnosticQuestions: string[];
  vietnamTransmissionChannels: string[];
  policyQuestions: string[];
  limits: string[];
  triggerTerms: string[];
  counterFrames: IpeTheoryId[];
  canonicalAttributions: Array<{ authors: string; year: number; work: string }>;
  evidencePolicy: "analytical_framework_only";
};

export const IPE_LIBRARY_VERSION = "ipe-policy-v1-2026-12-06";

export const IPE_THEORY_LIBRARY: IpeTheoryCard[] = [
  {
    id: "economic-nationalism",
    nameVi: "Chủ nghĩa kinh tế dân tộc và lợi ích tương đối",
    nameEn: "Economic Nationalism",
    family: "power",
    coreMechanism: "Nhà nước sử dụng thương mại, đầu tư và công nghiệp để củng cố năng lực quốc gia, giảm lệ thuộc chiến lược và bảo vệ lợi ích tương đối.",
    causalChain: ["cạnh tranh quyền lực", "xác định ngành chiến lược", "can thiệp thương mại hoặc công nghiệp", "dịch chuyển chi phí và năng lực giữa các nước"],
    diagnosticQuestions: ["Ngành hoặc đầu vào nào bị coi là chiến lược?", "Chủ thể đang theo đuổi lợi ích tuyệt đối hay lợi ích tương đối?", "Mức lệ thuộc nào bị coi là rủi ro an ninh?"],
    vietnamTransmissionChannels: ["tiếp cận thị trường", "sàng lọc đầu tư", "nội địa hóa", "kiểm soát xuất khẩu", "dịch chuyển chuỗi cung ứng"],
    policyQuestions: ["Việt Nam cần giảm lệ thuộc ở khâu nào?", "Can thiệp nào tạo năng lực mà không khóa chặt nguồn lực?"],
    limits: ["Dễ đánh giá thấp chi phí bảo hộ và trả đũa", "Không tự chứng minh mọi chính sách đều có động cơ an ninh"],
    triggerTerms: ["an ninh kinh tế", "tự chủ", "bảo hộ", "công nghiệp chiến lược", "friendshoring", "de-risking", "kiểm soát xuất khẩu", "nội địa hóa", "techno-mercantilism", "trọng thương công nghệ"],
    counterFrames: ["liberal-institutionalism", "open-economy-politics"],
    canonicalAttributions: [
      { authors: "Friedrich List", year: 1841, work: "The National System of Political Economy" },
      { authors: "Robert Gilpin", year: 1987, work: "The Political Economy of International Relations" },
    ],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "liberal-institutionalism",
    nameVi: "Chủ nghĩa tự do thể chế và chế độ quốc tế",
    nameEn: "Liberal Institutionalism",
    family: "institutions",
    coreMechanism: "Thể chế giảm chi phí giao dịch, cung cấp thông tin, giám sát cam kết và tạo kỳ vọng lặp lại, qua đó hỗ trợ hợp tác dù không có chính phủ thế giới.",
    causalChain: ["lợi ích chung có điều kiện", "quy tắc và thông tin", "giảm bất định và chi phí vi phạm", "hợp tác bền hơn"],
    diagnosticQuestions: ["Quy tắc nào đang ràng buộc hành vi?", "Cơ chế giám sát và giải quyết tranh chấp còn hiệu lực không?", "Khoảng trống thể chế nằm ở đâu?"],
    vietnamTransmissionChannels: ["WTO và FTA", "tiêu chuẩn", "giải quyết tranh chấp", "hợp tác khu vực", "khả năng dự báo chính sách"],
    policyQuestions: ["Diễn đàn nào giúp Việt Nam gia tăng tiếng nói?", "Quy tắc nào cần được tận dụng hoặc cập nhật?"],
    limits: ["Thể chế có thể phản ánh phân bổ quyền lực", "Không loại bỏ xung đột lợi ích phân bổ"],
    triggerTerms: ["wto", "fta", "asean", "thể chế", "luật lệ", "cam kết", "hợp tác", "đa phương", "tranh chấp"],
    counterFrames: ["economic-nationalism", "hegemonic-stability"],
    canonicalAttributions: [{ authors: "Robert O. Keohane", year: 1984, work: "After Hegemony" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "structuralism-dependency-gvc",
    nameVi: "Cấu trúc, phụ thuộc và quản trị chuỗi giá trị toàn cầu",
    nameEn: "Structuralism, Dependency and Global Value Chains",
    family: "production",
    coreMechanism: "Vị trí trong cấu trúc sản xuất và quyền lực của doanh nghiệp dẫn dắt quyết định phần giá trị được giữ lại, khả năng nâng cấp và mức dễ tổn thương của nền kinh tế tham gia.",
    causalChain: ["phân công sản xuất bất cân xứng", "quyền lực quản trị chuỗi", "phân bổ giá trị và tri thức", "khả năng hoặc bẫy nâng cấp"],
    diagnosticQuestions: ["Ai đặt tiêu chuẩn và kiểm soát thị trường đầu ra?", "Việt Nam đang ở khâu nào và giữ lại bao nhiêu năng lực?", "Rào cản nâng cấp là vốn, công nghệ, kỹ năng hay quyền lực thị trường?"],
    vietnamTransmissionChannels: ["giá trị gia tăng nội địa", "liên kết FDI–doanh nghiệp trong nước", "chuyển giao công nghệ", "tiêu chuẩn nhà cung cấp", "phụ thuộc đầu vào"],
    policyQuestions: ["Công cụ nào tạo liên kết và học hỏi thực chất?", "Nên ưu tiên nâng cấp quy trình, sản phẩm, chức năng hay liên ngành?"],
    limits: ["Cấu trúc luận, phụ thuộc và GVC là các truyền thống gần nhau nhưng không đồng nhất", "Không suy ra nâng cấp chỉ từ tăng xuất khẩu hoặc FDI đăng ký"],
    triggerTerms: ["chuỗi giá trị", "chuỗi cung ứng", "fdi", "gia công", "giá trị gia tăng", "nâng cấp", "liên kết", "chuyển giao công nghệ", "xuất khẩu"],
    counterFrames: ["strategic-trade", "institutional-political-economy"],
    canonicalAttributions: [
      { authors: "Raúl Prebisch", year: 1950, work: "The Economic Development of Latin America and Its Principal Problems" },
      { authors: "Fernando Henrique Cardoso and Enzo Faletto", year: 1979, work: "Dependency and Development in Latin America" },
      { authors: "Gary Gereffi, John Humphrey and Timothy Sturgeon", year: 2005, work: "The Governance of Global Value Chains" },
    ],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "hegemonic-stability",
    nameVi: "Ổn định bá quyền",
    nameEn: "Hegemonic Stability Theory",
    family: "system",
    coreMechanism: "Một cường quốc có năng lực và động cơ cung cấp hàng hóa công quốc tế có thể duy trì độ mở và ổn định; suy giảm cam kết hoặc cạnh tranh quyền lực làm tăng phân mảnh.",
    causalChain: ["phân bổ quyền lực hệ thống", "cung cấp hoặc rút hàng hóa công", "thay đổi độ tin cậy của trật tự", "điều chỉnh của các nước nhỏ"],
    diagnosticQuestions: ["Ai đang cung cấp thị trường, thanh khoản, an ninh và quy tắc?", "Cam kết của nước dẫn dắt thay đổi ra sao?", "Có liên minh hoặc thiết chế thay thế không?"],
    vietnamTransmissionChannels: ["độ mở thương mại", "ổn định tài chính", "an ninh hàng hải", "phân mảnh tiêu chuẩn", "chi phí phòng ngừa"],
    policyQuestions: ["Việt Nam cần đa dạng hóa dựa trên kịch bản trật tự nào?", "Hàng hóa công khu vực nào cần được củng cố?"],
    limits: ["Tranh luận về việc bá quyền là điều kiện cần hay đủ", "Không giải thích đầy đủ chính trị trong nước"],
    triggerTerms: ["trật tự quốc tế", "bá quyền", "mỹ trung", "phân mảnh", "hàng hóa công", "lãnh đạo toàn cầu", "đồng đô la"],
    counterFrames: ["liberal-institutionalism", "open-economy-politics"],
    canonicalAttributions: [{ authors: "Charles P. Kindleberger", year: 1973, work: "The World in Depression, 1929–1939" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "two-level-games",
    nameVi: "Trò chơi hai cấp",
    nameEn: "Two-Level Games",
    family: "bargaining",
    coreMechanism: "Nhà đàm phán đồng thời thương lượng quốc tế và duy trì liên minh chấp thuận trong nước; quy mô tập hợp thỏa thuận khả thi quyết định dư địa cam kết.",
    causalChain: ["lợi ích trong nước", "tập hợp chấp thuận", "đòn bẩy đàm phán quốc tế", "phê chuẩn và thực thi"],
    diagnosticQuestions: ["Nhóm nào phải chấp thuận hoặc có thể phủ quyết?", "Chi phí điều chỉnh được phân bổ cho ai?", "Cam kết quốc tế làm thay đổi liên minh trong nước thế nào?"],
    vietnamTransmissionChannels: ["đàm phán FTA", "cam kết khí hậu", "cải cách quy định", "phân bổ chi phí chuyển đổi", "phối hợp liên ngành"],
    policyQuestions: ["Cần gói bù đắp hoặc lộ trình nào để mở rộng đồng thuận?", "Tín hiệu trong nước ảnh hưởng vị thế đàm phán ra sao?"],
    limits: ["Không thay thế phân tích quyền lực vật chất", "Khó xác định tập hợp chấp thuận nếu thiếu dữ liệu về lợi ích và phủ quyết"],
    triggerTerms: ["đàm phán", "phê chuẩn", "lợi ích nhóm", "đồng thuận", "liên ngành", "cam kết quốc tế", "cải cách trong nước"],
    counterFrames: ["economic-nationalism", "open-economy-politics"],
    canonicalAttributions: [{ authors: "Robert D. Putnam", year: 1988, work: "Diplomacy and Domestic Politics: The Logic of Two-Level Games" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "geoeconomics-economic-statecraft",
    nameVi: "Địa kinh tế, công cụ kinh tế và phụ thuộc bị vũ khí hóa",
    nameEn: "Geoeconomics and Economic Statecraft",
    family: "power",
    coreMechanism: "Nhà nước khai thác thị trường, tài chính, công nghệ và vị trí nút mạng để tạo sức ép hoặc thay đổi hành vi chiến lược của đối tác.",
    causalChain: ["bất cân xứng mạng lưới", "kiểm soát nút hoặc thị trường", "đe dọa hay áp dụng cưỡng chế", "điều chỉnh hành vi và tái cấu trúc mạng"],
    diagnosticQuestions: ["Ai kiểm soát nút mạng, dữ liệu, thanh toán hoặc công nghệ?", "Mức thay thế và chi phí thoát phụ thuộc là bao nhiêu?", "Đối tác có khả năng trả đũa hay chuyển mạng không?"],
    vietnamTransmissionChannels: ["trừng phạt thứ cấp", "kiểm soát công nghệ", "thanh toán", "logistics", "sàng lọc đầu tư", "tuân thủ chuỗi cung ứng"],
    policyQuestions: ["Cần bản đồ phụ thuộc và phương án dự phòng nào?", "Làm sao giảm rủi ro mà không tự cô lập?"],
    limits: ["Không gán động cơ cưỡng chế nếu nguồn không hỗ trợ", "Đa dạng hóa có chi phí và có thể tạo phụ thuộc mới"],
    triggerTerms: ["trừng phạt", "địa kinh tế", "economic statecraft", "weaponized interdependence", "chip", "bán dẫn", "thanh toán", "công nghệ", "cưỡng chế", "nút mạng"],
    counterFrames: ["complex-interdependence", "liberal-institutionalism"],
    canonicalAttributions: [
      { authors: "David A. Baldwin", year: 1985, work: "Economic Statecraft" },
      { authors: "Henry Farrell and Abraham L. Newman", year: 2019, work: "Weaponized Interdependence: How Global Economic Networks Shape State Coercion" },
    ],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "open-economy-politics",
    nameVi: "Kinh tế chính trị của lợi ích phân bổ trong nền kinh tế mở",
    nameEn: "Open Economy Politics",
    family: "domestic-politics",
    coreMechanism: "Cú sốc quốc tế tạo bên được và bên mất; lợi ích vật chất, tổ chức chính trị và thể chế trong nước chuyển các tác động phân bổ thành chính sách đối ngoại kinh tế.",
    causalChain: ["cú sốc giá hoặc thương mại", "phân bổ lợi ích", "tổ chức và liên minh", "lựa chọn thể chế và chính sách"],
    diagnosticQuestions: ["Ngành, yếu tố sản xuất và địa phương nào được hoặc mất?", "Nhóm nào có năng lực tổ chức?", "Thể chế nào tổng hợp hoặc chặn lợi ích?"],
    vietnamTransmissionChannels: ["phân bổ theo ngành", "việc làm và kỹ năng", "địa phương", "doanh nghiệp nhà nước và tư nhân", "bồi hoàn điều chỉnh"],
    policyQuestions: ["Ai chịu chi phí và cần cơ chế chuyển đổi nào?", "Thiết kế tham vấn nào giảm thiên lệch lợi ích?"],
    limits: ["Giả định lợi ích vật chất có thể bỏ sót ý tưởng và bản sắc", "Cần dữ liệu phân bổ cụ thể, không suy luận từ tổng kim ngạch"],
    triggerTerms: ["lợi ích nhóm", "ngành", "việc làm", "phân bổ", "bên được", "bên mất", "địa phương", "liên minh", "doanh nghiệp"],
    counterFrames: ["economic-nationalism", "institutional-political-economy"],
    canonicalAttributions: [
      { authors: "Ronald Rogowski", year: 1989, work: "Commerce and Coalitions" },
      { authors: "David A. Lake", year: 2009, work: "Open Economy Politics: A Critical Review" },
    ],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "complex-interdependence",
    nameVi: "Phụ thuộc lẫn nhau phức hợp và bất cân xứng",
    nameEn: "Complex Interdependence",
    family: "networks",
    coreMechanism: "Nhiều kênh quan hệ và không có thứ bậc vấn đề cố định làm gia tăng hợp tác, nhưng bất cân xứng về độ nhạy/tính dễ tổn thương và liên kết vấn đề vẫn tạo quyền lực mặc cả.",
    causalChain: ["mạng lưới liên kết đa kênh", "độ nhạy trước cú sốc", "khả năng thay thế khác nhau", "liên kết nhượng bộ giữa các lĩnh vực", "quyền lực từ bất cân xứng"],
    diagnosticQuestions: ["Bên nào nhạy cảm hơn trong ngắn hạn?", "Bên nào khó thay thế hơn trong dài hạn?", "Chủ thể mạnh đang liên kết thuế quan, xuất xứ, an ninh hay công nghệ để tạo đòn bẩy nào?"],
    vietnamTransmissionChannels: ["thương mại", "đầu tư", "kiều hối và tài chính", "công nghệ", "ngoại giao đa phương", "logistics"],
    policyQuestions: ["Cần giảm tính dễ tổn thương nào trước?", "Kênh quan hệ nào có thể tạo đòn bẩy hoặc phương án thay thế?"],
    limits: ["Liên kết không đồng nghĩa với hòa bình", "Cần tách độ nhạy ngắn hạn khỏi tính dễ tổn thương dài hạn"],
    triggerTerms: ["phụ thuộc", "bất cân xứng", "mạng lưới", "kết nối", "thương mại đầu tư", "dễ tổn thương", "đa dạng hóa", "liên kết vấn đề", "issue linkage", "điều tra xuất xứ", "phòng vệ thương mại"],
    counterFrames: ["geoeconomics-economic-statecraft", "economic-nationalism"],
    canonicalAttributions: [{ authors: "Robert O. Keohane and Joseph S. Nye", year: 1977, work: "Power and Interdependence" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "strategic-trade",
    nameVi: "Thương mại chiến lược và lợi thế quy mô",
    nameEn: "Strategic Trade Theory",
    family: "industrial-policy",
    coreMechanism: "Trong ngành có lợi thế quy mô, ngoại ứng và cạnh tranh không hoàn hảo, can thiệp có chọn lọc có thể dịch chuyển lợi nhuận hoặc tạo năng lực, nhưng sai thông tin và trả đũa dễ làm mất lợi ích.",
    causalChain: ["lợi thế quy mô hoặc ngoại ứng", "can thiệp có chọn lọc", "thay đổi đầu tư và thị phần", "lợi ích tiềm năng hoặc thất bại chính sách"],
    diagnosticQuestions: ["Có ngoại ứng học hỏi hoặc lợi thế người đi đầu không?", "Nhà nước có thông tin và cơ chế kỷ luật đủ không?", "Nguy cơ trả đũa và vận động lợi ích là gì?"],
    vietnamTransmissionChannels: ["chính sách công nghiệp", "hỗ trợ R&D", "mua sắm công", "cụm ngành", "cạnh tranh trợ cấp"],
    policyQuestions: ["Công cụ ngang hay chọn lọc phù hợp hơn?", "Tiêu chí dừng hỗ trợ và đo năng lực là gì?"],
    limits: ["Đòi hỏi thông tin cao", "Dễ bị chi phối bởi lợi ích nhóm và phản ứng trả đũa"],
    triggerTerms: ["trợ cấp", "chính sách công nghiệp", "quy mô", "r&d", "ngành mũi nhọn", "cạnh tranh không hoàn hảo", "cụm ngành"],
    counterFrames: ["open-economy-politics", "liberal-institutionalism"],
    canonicalAttributions: [{ authors: "James Brander and Barbara Spencer", year: 1985, work: "Export Subsidies and International Market Share Rivalry" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "regulatory-arbitrage-trade-diversion",
    nameVi: "Chênh lệch quy định, dịch chuyển thương mại và rủi ro trung chuyển",
    nameEn: "Regulatory Arbitrage and Trade Diversion",
    family: "trade-governance",
    coreMechanism: "Chênh lệch chế độ quản lý và hàng rào thương mại làm doanh nghiệp tái định tuyến thương mại, tái cấu trúc pháp nhân hoặc chuyển công đoạn tối thiểu; điều này tạo cơ hội chuyển hướng nhưng cũng làm tăng rủi ro xuất xứ, trung chuyển và lách kiểm soát.",
    causalChain: ["chênh lệch thuế/quy định", "động cơ tái định tuyến", "dịch chuyển thương mại hoặc pháp nhân", "tăng giám sát xuất xứ và nguy cơ biện pháp thứ cấp"],
    diagnosticQuestions: ["Dòng hàng thay đổi do năng lực sản xuất hay chênh lệch quy định?", "Mức chuyển đổi thực chất tại Việt Nam là bao nhiêu?", "Tiêu chí xuất xứ, chủ sở hữu hưởng lợi và điểm kiểm soát nào đang được siết?"],
    vietnamTransmissionChannels: ["chuyển hướng đơn hàng", "điều tra xuất xứ", "công ty vỏ bọc", "lách trừng phạt", "hải quan và dữ liệu chủ sở hữu", "uy tín thị trường"],
    policyQuestions: ["Cần cơ chế sàng lọc và truy xuất nào để phân biệt đầu tư thực chất với trung chuyển?", "Làm sao tận dụng trade diversion mà không tích lũy rủi ro pháp lý?"],
    limits: ["Dịch chuyển thương mại không đồng nghĩa với dịch chuyển năng lực", "Regulatory arbitrage là cơ chế hành vi, không phải mọi tái cấu trúc doanh nghiệp đều là lách luật"],
    triggerTerms: ["trung chuyển", "lẩn tránh", "lách", "xuất xứ", "công ty vỏ bọc", "trade diversion", "dịch chuyển thương mại", "regulatory arbitrage", "hải quan", "trừng phạt"],
    counterFrames: ["structuralism-dependency-gvc", "institutional-political-economy"],
    canonicalAttributions: [{ authors: "Jacob Viner", year: 1950, work: "The Customs Union Issue" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "strategic-hedging",
    nameVi: "Phòng ngừa rủi ro chiến lược và đa dạng hóa có chọn lọc",
    nameEn: "Strategic Hedging",
    family: "foreign-economic-policy",
    coreMechanism: "Quốc gia duy trì các lựa chọn đối nghịch có kiểm soát—gắn kết, bảo hiểm, đa dạng hóa và tránh liên kết cứng—để hạn chế rủi ro khi ý đồ và phân bổ quyền lực còn bất định.",
    causalChain: ["bất định chiến lược", "tránh lựa chọn phe cứng", "đa dạng hóa quan hệ và năng lực dự phòng", "duy trì dư địa điều chỉnh"],
    diagnosticQuestions: ["Bất định nào chưa thể giải quyết bằng cam kết đơn tuyến?", "Các trụ cột gắn kết và bảo hiểm có cân bằng không?", "Lựa chọn nào làm giảm hay thu hẹp chủ quyền chính sách?"],
    vietnamTransmissionChannels: ["đa dạng hóa thị trường", "đối tác công nghệ", "ngoại giao kinh tế", "tiêu chuẩn cạnh tranh", "hạ tầng chiến lược", "dư địa đàm phán"],
    policyQuestions: ["Danh mục đối tác và nền tảng dự phòng nào giữ được dư địa chính sách?", "Ngưỡng nào buộc phải điều chỉnh mức gắn kết hoặc bảo hiểm?"],
    limits: ["Hedging không đồng nghĩa với trung lập hoặc cân bằng cơ học", "Chiến lược có thể mất hiệu lực nếu chi phí mơ hồ tăng hoặc các bên ép lựa chọn"],
    triggerTerms: ["hedging", "phòng ngừa chiến lược", "cân bằng", "đa dạng hóa đối tác", "không chọn phe", "tự chủ chiến lược", "dư địa chính sách", "ngoại giao kinh tế"],
    counterFrames: ["economic-nationalism", "hegemonic-stability"],
    canonicalAttributions: [{ authors: "Cheng-Chwee Kuik", year: 2008, work: "The Essence of Hedging: Malaysia and Singapore’s Response to a Rising China" }],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "institutional-political-economy",
    nameVi: "Kinh tế chính trị thể chế và tính bổ trợ thể chế",
    nameEn: "Institutional Political Economy",
    family: "institutions",
    coreMechanism: "Luật chơi, năng lực thực thi và tính bổ trợ giữa các thể chế định hình chi phí giao dịch, động cơ đầu tư và khả năng thích nghi của nền kinh tế.",
    causalChain: ["thiết kế và chất lượng thể chế", "động cơ và chi phí giao dịch", "hành vi doanh nghiệp và nhà nước", "kết quả phát triển và khả năng thích ứng"],
    diagnosticQuestions: ["Nút thắt là quy định, phối hợp hay năng lực thực thi?", "Các thể chế bổ trợ hay triệt tiêu nhau?", "Ai có quyền và nguồn lực thực hiện?"],
    vietnamTransmissionChannels: ["chất lượng quy định", "phối hợp trung ương–địa phương", "thực thi", "môi trường đầu tư", "năng lực dữ liệu"],
    policyQuestions: ["Cần sửa luật, quy trình hay năng lực tổ chức?", "Thiết kế nào tạo cam kết, trách nhiệm giải trình và vốn tín nhiệm thể chế với nhà đầu tư/đối tác?"],
    limits: ["Khái niệm rộng, cần chỉ rõ thể chế và cơ chế", "Không đồng nhất mô hình thể chế giữa các nước"],
    triggerTerms: ["thể chế", "thực thi", "phối hợp", "năng lực nhà nước", "quy định", "cải cách", "môi trường đầu tư", "tín nhiệm thể chế", "institutional trust capital"],
    counterFrames: ["open-economy-politics", "structural-power"],
    canonicalAttributions: [
      { authors: "Douglass C. North", year: 1990, work: "Institutions, Institutional Change and Economic Performance" },
      { authors: "Peter A. Hall and David Soskice", year: 2001, work: "Varieties of Capitalism" },
    ],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "developmental-state",
    nameVi: "Nhà nước kiến tạo phát triển và kỷ luật chính sách công nghiệp",
    nameEn: "Developmental State",
    family: "industrial-policy",
    coreMechanism: "Bộ máy có năng lực, gắn kết nhưng đủ tự chủ với doanh nghiệp có thể điều phối đầu tư, học hỏi và nâng cấp nếu hỗ trợ đi kèm mục tiêu, giám sát và kỷ luật kết quả.",
    causalChain: ["năng lực quan liêu và phối hợp", "ưu tiên có chọn lọc", "hỗ trợ có điều kiện", "học hỏi, xuất khẩu và nâng cấp"],
    diagnosticQuestions: ["Cơ quan nào có năng lực điều phối?", "Hỗ trợ có điều kiện đo lường và cơ chế rút lui không?", "Đối thoại công–tư có tránh bị chi phối không?"],
    vietnamTransmissionChannels: ["chính sách công nghiệp", "phát triển nhà cung cấp", "kỹ năng", "tín dụng và hạ tầng", "đổi mới sáng tạo"],
    policyQuestions: ["Nhiệm vụ nào phù hợp với năng lực nhà nước hiện có?", "Kỷ luật hiệu quả và lộ trình rút hỗ trợ được thiết kế thế nào?"],
    limits: ["Không thể sao chép máy móc mô hình Đông Á", "Nguy cơ ưu đãi kéo dài và bị chi phối"],
    triggerTerms: ["nhà nước kiến tạo", "công nghiệp hóa", "nâng cấp", "nhà cung cấp", "năng lực nhà nước", "hỗ trợ có điều kiện", "kỷ luật xuất khẩu"],
    counterFrames: ["open-economy-politics", "institutional-political-economy"],
    canonicalAttributions: [
      { authors: "Chalmers Johnson", year: 1982, work: "MITI and the Japanese Miracle" },
      { authors: "Alice H. Amsden", year: 1989, work: "Asia's Next Giant" },
      { authors: "Robert Wade", year: 1990, work: "Governing the Market" },
    ],
    evidencePolicy: "analytical_framework_only",
  },
  {
    id: "structural-power",
    nameVi: "Quyền lực cấu trúc trong an ninh, sản xuất, tài chính và tri thức",
    nameEn: "Structural Power",
    family: "power",
    coreMechanism: "Quyền lực lớn nhất nằm ở khả năng định hình cấu trúc mà trong đó các chủ thể khác phải lựa chọn, đặc biệt qua an ninh, sản xuất, tài chính và tri thức.",
    causalChain: ["kiểm soát cấu trúc nền", "định hình phạm vi lựa chọn", "phân bổ rủi ro và lợi ích", "tái tạo quyền lực"],
    diagnosticQuestions: ["Ai định hình luật chơi và khả năng lựa chọn?", "Cấu trúc tài chính, sản xuất hay tri thức nào tạo lệ thuộc?", "Việt Nam có thể thay đổi vị trí cấu trúc bằng cách nào?"],
    vietnamTransmissionChannels: ["tài chính quốc tế", "tiêu chuẩn công nghệ", "tri thức và dữ liệu", "mạng sản xuất", "an ninh kinh tế"],
    policyQuestions: ["Năng lực cấu trúc nào cần xây dựng thay vì chỉ ứng phó sự kiện?", "Liên minh hoặc tiêu chuẩn nào mở rộng phạm vi lựa chọn?"],
    limits: ["Khó đo lường trực tiếp", "Cần gắn khái niệm rộng với chỉ báo quan sát được"],
    triggerTerms: ["quyền lực cấu trúc", "tài chính", "tri thức", "tiêu chuẩn", "dữ liệu", "sản xuất", "an ninh", "luật chơi", "đạo luật an ninh quốc gia", "trợ cấp công nghiệp", "định chuẩn công nghệ"],
    counterFrames: ["institutional-political-economy", "complex-interdependence"],
    canonicalAttributions: [{ authors: "Susan Strange", year: 1988, work: "States and Markets" }],
    evidencePolicy: "analytical_framework_only",
  },
];
