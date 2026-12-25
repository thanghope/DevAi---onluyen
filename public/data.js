const q = (text, options, correct, explanation) => ({ text, options, correct, explanation });
export const library = [
  {
    id: 'math-10', subject: 'Toán học', title: 'Hàm số bậc hai',
    description: 'Ôn tập đỉnh, trục đối xứng và đồ thị parabol.', grade: 'Lớp 10', minutes: 8, color: 'violet',
    questions: [
      q('Đồ thị của hàm số y = ax² + bx + c (a ≠ 0) là gì?', ['Đường thẳng', 'Parabol', 'Đường tròn', 'Elip'], 1, 'Đồ thị của hàm số bậc hai là một parabol.'),
      q('Trục đối xứng của y = x² − 4x + 1 là đường thẳng nào?', ['x = −2', 'x = 4', 'x = 2', 'x = 1'], 2, 'Trục đối xứng có hoành độ x = −b/(2a) = 2.'),
      q('Giá trị nhỏ nhất của y = x² − 4x + 1 là bao nhiêu?', ['−3', '3', '1', '−4'], 0, 'Ta có y = (x − 2)² − 3 nên giá trị nhỏ nhất là −3.'),
      q('Parabol y = −2x² + 3 mở về phía nào?', ['Bên phải', 'Bên trái', 'Phía trên', 'Phía dưới'], 3, 'Hệ số a < 0 nên parabol mở xuống.'),
      q('Đỉnh của parabol y = (x + 1)² + 2 là điểm nào?', ['(1; 2)', '(−1; 2)', '(−1; −2)', '(2; 1)'], 1, 'Dạng đỉnh y = (x − h)² + k có đỉnh (h; k).')
    ]
  },
  {
    id: 'physics-10', subject: 'Vật lý', title: 'Chuyển động thẳng',
    description: 'Luyện các công thức vận tốc và gia tốc.', grade: 'Lớp 10', minutes: 8, color: 'mint',
    questions: [
      q('Đơn vị vận tốc trong hệ SI là gì?', ['m/s', 'm/s²', 'km', 'N'], 0, 'Vận tốc được đo bằng mét trên giây.'),
      q('Một vật đi 100 m trong 20 s với tốc độ không đổi. Tốc độ là bao nhiêu?', ['2 m/s', '5 m/s', '20 m/s', '2000 m/s'], 1, 'Tốc độ bằng quãng đường chia thời gian.'),
      q('Gia tốc cho biết điều gì?', ['Độ dài quãng đường', 'Khối lượng vật', 'Mức thay đổi vận tốc theo thời gian', 'Thời gian chuyển động'], 2, 'Gia tốc đặc trưng cho sự biến thiên vận tốc theo thời gian.'),
      q('Vật chuyển động đều có vận tốc như thế nào?', ['Tăng đều', 'Giảm đều', 'Luôn bằng 0', 'Không đổi'], 3, 'Trong chuyển động thẳng đều, vận tốc không đổi.'),
      q('Một vật có v₀ = 2 m/s, a = 3 m/s². Sau 2 s, vận tốc là bao nhiêu?', ['5 m/s', '8 m/s', '10 m/s', '12 m/s'], 1, 'Áp dụng v = v₀ + at = 8 m/s.')
    ]
  },
  {
    id: 'english-10', subject: 'Tiếng Anh', title: 'Present Simple Tense',
    description: 'Củng cố cách dùng thì hiện tại đơn qua ví dụ.', grade: 'Lớp 10', minutes: 6, color: 'peach',
    questions: [
      q('She ___ to school every day.', ['go', 'goes', 'going', 'gone'], 1, 'Với chủ ngữ she, động từ go thêm -es.'),
      q('They ___ football on Sundays.', ['plays', 'playing', 'play', 'is play'], 2, 'Với they, dùng động từ nguyên mẫu play.'),
      q('He ___ like coffee.', ['does not', 'do not', 'is not', 'not does'], 0, 'Câu phủ định với he dùng does not + động từ nguyên mẫu.'),
      q('___ you speak English?', ['Does', 'Are', 'Do', 'Is'], 2, 'Câu hỏi với you dùng trợ động từ do.'),
      q('Which sentence describes a daily habit?', ['I am sleeping now.', 'I drink water every morning.', 'I will travel tomorrow.', 'I was reading.'], 1, 'Thì hiện tại đơn diễn tả thói quen lặp lại.')
    ]
  },
  {
    id: 'chemistry-10', subject: 'Hóa học', title: 'Cấu tạo nguyên tử',
    description: 'Tìm hiểu proton, neutron và electron.', grade: 'Lớp 10', minutes: 7, color: 'blue',
    questions: [
      q('Hạt mang điện tích âm là gì?', ['Proton', 'Neutron', 'Electron', 'Hạt nhân'], 2, 'Electron mang điện tích âm.'),
      q('Số hiệu nguyên tử bằng số hạt nào?', ['Proton', 'Neutron', 'Nucleon', 'Phân tử'], 0, 'Số hiệu nguyên tử bằng số proton.'),
      q('Nguyên tử trung hòa có số electron như thế nào so với proton?', ['Nhiều hơn', 'Ít hơn', 'Bằng nhau', 'Không liên quan'], 2, 'Điện tích âm và dương cân bằng.'),
      q('Hạt nhân nguyên tử gồm những hạt nào?', ['Electron và proton', 'Proton và neutron', 'Electron và neutron', 'Chỉ electron'], 1, 'Hạt nhân gồm proton và neutron.'),
      q('Nguyên tử có 6 proton thuộc nguyên tố nào?', ['Oxygen', 'Hydrogen', 'Nitrogen', 'Carbon'], 3, 'Carbon có số hiệu nguyên tử 6.')
    ]
  },
  {
    id: 'biology-10', subject: 'Sinh học', title: 'Cấu trúc tế bào',
    description: 'Ôn lại các bào quan và chức năng của tế bào.', grade: 'Lớp 10', minutes: 7, color: 'rose',
    questions: [
      q('Bào quan nào tạo phần lớn ATP trong tế bào nhân thực hiếu khí?', ['Ti thể', 'Ribosome', 'Nhân', 'Bộ máy Golgi'], 0, 'Ti thể là nơi diễn ra phần lớn hô hấp tế bào hiếu khí.'),
      q('Ribosome có chức năng chính là gì?', ['Tổng hợp protein', 'Dự trữ nước', 'Phân chia nhân', 'Quang hợp'], 0, 'Ribosome tổng hợp protein.'),
      q('Đặc điểm nổi bật của tế bào thực vật là gì?', ['Không có màng', 'Có thành cellulose', 'Không có ribosome', 'Không có DNA'], 1, 'Thành tế bào thực vật chứa cellulose.'),
      q('Thông tin di truyền chủ yếu nằm ở đâu trong tế bào nhân thực?', ['Nhân', 'Màng', 'Ribosome', 'Không bào'], 0, 'Phần lớn DNA nằm trong nhân.'),
      q('Lục lạp thực hiện quá trình nào?', ['Hô hấp', 'Quang hợp', 'Tiêu hóa', 'Dịch mã'], 1, 'Lục lạp là nơi diễn ra quang hợp.')
    ]
  },
  {
    id: 'math-basic', subject: 'Toán học', title: 'Phương trình bậc hai',
    description: 'Thực hành biệt thức và nghiệm phương trình.', grade: 'Lớp 10', minutes: 8, color: 'violet',
    questions: [
      q('Biệt thức Δ của ax² + bx + c = 0 là gì?', ['b² + 4ac', 'b² − 4ac', 'a² − 4bc', '2a − b'], 1, 'Công thức biệt thức là Δ = b² − 4ac.'),
      q('Phương trình x² − 9 = 0 có nghiệm nào?', ['±3', '±9', '3 và 0', 'Không có nghiệm'], 0, 'x² = 9 nên x = ±3.'),
      q('Nếu Δ < 0 thì phương trình có bao nhiêu nghiệm thực?', ['Hai', 'Một', 'Không', 'Vô số'], 2, 'Biệt thức âm nên không có nghiệm thực.'),
      q('Nghiệm kép khi nào?', ['Δ > 0', 'Δ = 0', 'Δ < 0', 'a = 0'], 1, 'Khi Δ = 0, phương trình có nghiệm kép.'),
      q('Tổng hai nghiệm của x² − 5x + 6 = 0 là bao nhiêu?', ['−5', '6', '5', '−6'], 2, 'Theo hệ thức Viète, tổng hai nghiệm bằng −b/a = 5.')
    ]
  }
];
