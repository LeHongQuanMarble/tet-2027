// The story of Tết 2027 (Đinh Mùi). Each chapter: a card, sorting until the quota, an ice gate (the Bộ đề's questions), a card.
export const CHAPTERS = [
  { name: 'Chợ Tết', mode: 'sort', foes: { every: 11, max: 2, brute: 0 }, when: '23 tháng Chạp · Đinh Mùi 2027 sắp về', quota: 3, level: { speed: 62, every: 2.3, max: 4 },
    intro: ['Mụ Đông Giá thổi gió buốt, đóng băng cả mùa xuân.', 'Dê Vàng phải gom đủ đồ Tết để thắp lại ngọn lửa xuân.', 'Đồ Tết bay lại gần: nắm tay lấy, xòe tay thả vào đúng mâm!'],
    outro: ['Chợ Tết đã đủ đầy, băng trên cổng chợ nứt ra.', 'Dê Vàng tiến về phía ngôi nhà.'] },
  { name: 'Dọn nhà', mode: 'sweep', foes: { every: 9, max: 3, brute: 0.2 }, when: '28 Tết · nhà cửa tinh tươm', quota: 3, level: { every: 1.6, max: 5 },
    intro: ['Nhà cửa đầy bụi mạng nhện của Mụ Đông Giá.', 'XÒE bàn tay rồi QUÉT qua đám bụi để dọn sạch.', 'Đừng quét mất những đồng lộc vàng nhé!'],
    outro: ['Ngôi nhà rực rỡ hoa và đèn lồng.', 'Đêm giao thừa đang đến gần.'] },
  { name: 'Gói bánh chưng', mode: 'wrap', foes: { every: 8, max: 3, brute: 0.3 }, when: 'Đêm 30 Tết · nồi bánh chưng giao thừa', quota: 5, level: { speed: 70, every: 2.0, max: 5 },
    intro: ['Cả nhà quây quần gói bánh chưng chờ giao thừa.', 'Nguyên liệu bay lại: nắm tay lấy đúng thứ tự công thức', 'rồi xòe tay thả vào khuôn bánh. Sai thứ tự là hỏng bánh!'],
    outro: ['Pháo hoa bừng sáng cả bầu trời!', 'Chỉ còn một cổng băng cuối cùng.'] },
  { name: 'Mụ Đông Giá', mode: 'boss', boss: true, foes: null, when: 'Mùng 1 Tết Đinh Mùi · 6/2/2027', quota: 5, level: { speed: 0, every: 1, max: 1 },
    intro: ['Mụ Đông Giá hiện ra, phóng những mảnh băng về phía bạn!', 'NẮM lì xì, VUNG TAY rồi xòe ra để ném trúng Mụ.', 'Mảnh băng bay tới: chém bay bằng tay không.'],
    outro: ['Băng tan, hoa nở, xuân về khắp nơi!', 'Mụ Đông Giá hóa thành làn gió ấm.'] },
];
export const END_LINES = ['Vạn sự như ý · An khang thịnh vượng', 'Chúc cả lớp một năm Đinh Mùi thật vui và học giỏi!'];

/** Which chapters get a gate, and with which questions: few questions go to the later chapters, many are spread (at most 3 a gate). */
export function planGates(questions) {
  const n = questions.length, gates = [[], [], [], []];
  if (n === 0) return gates;
  const slots = n >= 4 ? null : [[], [3], [1, 3], [1, 2, 3]][n];
  if (slots) slots.forEach((c, i) => gates[c].push(questions[i]));
  else {
    const size = Math.min(3, Math.ceil(n / 4));
    for (let c = 0; c < 4; c++) gates[c] = questions.slice(c * size, (c + 1) * size);
  }
  return gates;
}
