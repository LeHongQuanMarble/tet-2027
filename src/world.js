// Tết 2027 (Đinh Mùi): grab a Tết item with a closed hand, carry it, open the hand over the right tray. Pure: no DOM.
export const W = 1280;
export const H = 720;
export const ITEM_R = 46;
export const GRAB_R = 70;
export const DWELL = 0.5;
export const KEY_HOME = { x: 640, y: 652 };
// first-person depth: things float from far (z 9) towards you; within reach (z <= 3.4) a closed hand takes them
export const F = 900, Z_REF = 2, Z_SPAWN = 9, Z_REACH = 3.4, Z_HOLD = 1.8, Z_MISS = 0.9;
export const project = (wx, wy, z, camX = 0) => ({ x: W / 2 + (wx * F) / z - camX / z, y: H / 2 + (wy * F) / z, s: Z_REF / z });

export const BASKETS = [
  { id: 'fruit', name: 'Mâm ngũ quả', icon: '🍊', x: 60, y: 550, w: 260, h: 150 },
  { id: 'cake', name: 'Bánh & mứt', icon: '🍬', x: 360, y: 550, w: 260, h: 150 },
  { id: 'flower', name: 'Hoa Tết', icon: '🌸', x: 660, y: 550, w: 260, h: 150 },
  { id: 'decor', name: 'Lì xì & đèn', icon: '🏮', x: 960, y: 550, w: 260, h: 150 },
];
export const MISS_Y = 520;

export const ITEMS = [
  { id: 'chuoi', name: 'Nải chuối', glyph: '🍌', basket: 'fruit', fact: 'Nải chuối xanh ôm ấp nhau, mong cả nhà sum vầy.' },
  { id: 'cam', name: 'Quả cam', glyph: '🍊', basket: 'fruit', fact: 'Cam, quất vàng rực tượng trưng cho may mắn và tài lộc.' },
  { id: 'xoai', name: 'Quả xoài', glyph: '🥭', basket: 'fruit', fact: 'Miền Nam hay chơi "cầu – dừa – đủ – xoài – sung" (cầu sung vừa đủ xài).' },
  { id: 'dua', name: 'Dưa hấu', glyph: '🍉', basket: 'fruit', fact: 'Dưa hấu ruột đỏ: đầu năm mua dưa lấy lộc.' },
  { id: 'dua_dua', name: 'Quả dừa', glyph: '🥥', basket: 'fruit', fact: 'Dừa trong mâm ngũ quả miền Nam, mang ý "cầu vừa đủ xài".' },
  { id: 'banhchung', name: 'Bánh chưng', draw: 'banhchung', basket: 'cake', fact: 'Bánh chưng xanh gói bằng lá dong, món không thể thiếu ngày Tết.' },
  { id: 'banhtet', name: 'Bánh tét', draw: 'banhtet', basket: 'cake', fact: 'Bánh tét hình trụ dài là bánh Tết của miền Trung và miền Nam.' },
  { id: 'mut', name: 'Mứt Tết', glyph: '🍬', basket: 'cake', fact: 'Mứt gừng, mứt dừa, mứt bí… mời khách đến chơi nhà.' },
  { id: 'keo', name: 'Kẹo', glyph: '🍡', basket: 'cake', fact: 'Khay bánh kẹo ngọt ngào đón khách ngày xuân.' },
  { id: 'dao', name: 'Hoa đào', glyph: '🌸', basket: 'flower', fact: 'Hoa đào hồng thắm là biểu tượng của mùa xuân miền Bắc.' },
  { id: 'mai', name: 'Hoa mai', glyph: '🌼', basket: 'flower', fact: 'Hoa mai vàng là biểu tượng của mùa xuân miền Nam.' },
  { id: 'vantho', name: 'Hoa vạn thọ', glyph: '🏵️', basket: 'flower', fact: 'Vạn thọ cầu chúc sống lâu, mạnh khỏe.' },
  { id: 'bohoa', name: 'Bó hoa', glyph: '💐', basket: 'flower', fact: 'Hoa tươi làm cho nhà cửa thêm rạng rỡ đón xuân.' },
  { id: 'lixi', name: 'Bao lì xì', glyph: '🧧', basket: 'decor', fact: 'Lì xì mang may mắn, tiền tuổi mới cho các em nhỏ.' },
  { id: 'den', name: 'Đèn lồng', glyph: '🏮', basket: 'decor', fact: 'Đèn lồng đỏ treo trước nhà xua điều xui, đón điều lành.' },
  { id: 'phaohoa', name: 'Pháo hoa', glyph: '🎆', basket: 'decor', fact: 'Pháo hoa rực rỡ đêm giao thừa, chào năm mới.' },
  { id: 'de', name: 'Dê vàng', glyph: '🐐', basket: 'decor', fact: 'Tết 2027 là năm Đinh Mùi: con Dê hiền lành, chăm chỉ.' },
];
export const LUCKY = { id: 'lucky', name: 'Lì xì may mắn', draw: 'lucky', basket: null, lucky: true, fact: 'Lì xì may mắn: thả vào mâm nào cũng được điểm!' };


export const BTN = { x: W / 2 - 170, y: 455, r: 46 };

export function basketAt(x, y, pad = 24) {
  return BASKETS.find((b) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) || null;
}

/** Where the question and its answer panels sit (game units); the DOM overlay and the drop test both use this. */
export function gateLayout(n) {
  const big = n <= 4, h = big ? 110 : 84, gap = big ? 20 : 16, y0 = big ? 330 : 310;
  const panels = [];
  for (let i = 0; i < n; i++) panels.push({ x: i % 2 ? 645 : 145, y: y0 + Math.floor(i / 2) * (h + gap), w: 490, h });
  return { box: { x: 120, y: 92, w: 1040, h: y0 - 92 - 14 }, panels };
}
export function panelAt(layout, x, y) {
  return layout.panels.findIndex((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
}


// ---- Chương 3: gói bánh chưng ----
export const INGREDIENTS = {
  la: { id: 'la', name: 'Lá dong', glyph: '🍃', fact: 'Lá dong rửa sạch, lót dưới và phủ lên trên để bánh xanh đẹp.' },
  gao: { id: 'gao', name: 'Gạo nếp', glyph: '🍚', fact: 'Gạo nếp ngâm kỹ cho bánh dẻo thơm.' },
  dau: { id: 'dau', name: 'Đậu xanh', glyph: '🫘', fact: 'Đậu xanh đồ chín, tán nhuyễn làm nhân bánh.' },
  thit: { id: 'thit', name: 'Thịt ba chỉ', glyph: '🥩', fact: 'Thịt ba chỉ ướp tiêu, hành làm nhân béo bùi.' },
  lat: { id: 'lat', name: 'Lạt tre', glyph: '🧵', fact: 'Lạt tre buộc chặt bánh trước khi luộc cả đêm.' },
};
export const RECIPE = ['la', 'gao', 'dau', 'thit', 'lat'];
export const DECOYS = [{ id: 'cam', name: 'Quả cam', glyph: '🍊', fact: '' }, { id: 'keo', name: 'Kẹo', glyph: '🍬', fact: '' }, { id: 'hoa', name: 'Hoa đào', glyph: '🌸', fact: '' }];
export const MOLD = { id: 'mold', name: 'Khuôn bánh', icon: '🟩', x: 430, y: 520, w: 420, h: 170 };

// ---- Chương 2: quét nhà ----
export const SWEEP_FACTS = [
  'Cuối năm dọn sạch nhà cửa để quét đi điều xui, đón may mắn.',
  'Lau bàn thờ và các đồ thờ cúng trước ngày 23 tháng Chạp.',
  'Người Việt thường dọn nhà xong trước Giao thừa; mùng Một kiêng quét nhà kẻo quét mất lộc.',
  'Treo câu đối và đèn lồng sau khi nhà đã sạch sẽ.',
];

// ---- Chương 4: ném lì xì ----
export const THROW_FACTS = [
  'Lì xì mừng tuổi đầu năm, chúc điều may mắn cho cả năm.',
  'Hộp lộc đầu xuân: ai trúng lộc năm nay sẽ gặp nhiều niềm vui.',
  'Mùng Một chúc Tết người lớn tuổi, nhận lì xì đỏ đầy may mắn.',
];
export const Z_TARGET = 6;
