# DevAi

Không gian ôn tập trắc nghiệm bằng tiếng Việt. Ứng dụng có thư viện bài mẫu, chế độ khách, tài khoản cá nhân, trình tạo đề và lịch sử kết quả.

## Chạy trên máy

Cần Node.js 22.13 trở lên.

1. Mở PowerShell trong thư mục DevAi.
2. Chạy `npm ci` để cài thư viện lần đầu.
3. Chạy `npm start` hoặc `node server.js`.
4. Mở [http://localhost:3000](http://localhost:3000).

Trên Windows, bạn cũng có thể mở tệp `Chay-DevAi.cmd`. Tệp sẽ cài thư viện nếu cần.

## Sử dụng

- Khách có thể thử bài mẫu ngay. Tiến độ khách được lưu trong trình duyệt.
- Chọn **Khách** ở góc trên bên phải để mở trang đăng nhập hoặc tạo tài khoản. Tài khoản có dữ liệu học tập riêng, lưu trong thư mục `data` của ứng dụng.
- **Kho bài tập** hỗ trợ lọc theo môn và tìm kiếm. Chọn bài để làm từng câu và nộp bài xem lời giải.
- **Đề của tôi** cho phép tạo câu trắc nghiệm một đáp án, đúng/sai và trả lời ngắn. Có thể đặt thời gian từ 1 đến 180 phút.
- Chọn **Sửa đề** để chỉnh đề đã lưu. Bảng kiểm tra đánh dấu ✓ cho câu hoàn chỉnh và ! cho câu cần sửa. Chọn một số câu để chuyển đến câu đó.
- Khi sửa đề đã giao hoặc đã có lượt làm, DevAi lưu bản sửa thành đề mới và giữ nguyên kết quả của bản cũ. Hãy chọn **Giao đề** cho bản mới nếu cần.
- Đăng nhập, chọn **Giao đề** để tạo mã và liên kết. Học viên mở **Vào làm bài**, nhập mã và tên. Bài được lưu trong lúc làm, tự nộp khi hết giờ.
- Người tạo mở **Đề của tôi → Đề đã giao → Bài nộp** để xem điểm và chi tiết. Đáp án ngắn được đối chiếu theo văn bản, bỏ qua chữ hoa và khoảng trắng thừa.
- **Kết quả học tập** hiển thị lịch sử và đáp án.

## Nhập đề từ tệp

Mở **Đề của tôi → Nhập từ tệp** để chọn hoặc kéo thả DOCX, PDF, TXT, PNG, JPG hay WebP, tối đa 12 MB. PDF hỗ trợ tối đa 30 trang, trong đó tối đa 10 trang ảnh được OCR. OCR tiếng Việt và tiếng Anh chạy trên máy chủ DevAi.

DevAi tìm câu hỏi dạng `Câu 1.`, các lựa chọn `A. B. C. D.`, dấu ✓, đáp án in đậm hoặc tô màu trong Word và bảng đáp án như `1.B 2.C`. Một số phép tính đơn giản và câu trùng thư viện được gợi ý tự động. Câu chưa xác định được đáp án cần chọn trong màn hình xem lại. OCR và gợi ý có thể sai, hãy kiểm tra trước khi lưu.

Văn bản nhập được lưu tạm trong tab trình duyệt để có thể khôi phục khi tải lại trang.

Ví dụ văn bản

```text
Câu 1. Tính 2 + 3?
A. 4
B. 5
Đáp án: B
```

## Dùng trong cùng mạng LAN

Trên Windows, mở `Chay-DevAi-LAN.cmd` và dùng địa chỉ mạng LAN được hiển thị để mở DevAi. Người học trên cùng mạng có thể mở địa chỉ đó và nhập mã. Hãy dùng địa chỉ LAN khi sao chép liên kết chia sẻ. Nếu cổng 3000 đang được dùng, hãy dừng phiên DevAi cũ trước.

Mặc định ứng dụng chỉ chạy trên máy cục bộ. Để truy cập từ Internet cần triển khai trên máy chủ có Node.js và ổ đĩa lưu dữ liệu lâu dài. Có thể đổi cổng bằng biến môi trường `PORT`.

## Giao diện và bài được giao

Nhập mã tại **Vào làm bài** để xem thông tin đề. Chọn phạm vi bài học, thi thử hoặc luyện tập, thứ tự câu và đáp án. Màn làm bài có phiếu trả lời, bộ lọc, đánh dấu và nút nộp ở đầu trang lẫn phiếu trả lời. Chế độ luyện tập hiển thị phản hồi khi chọn đáp án.

Khi nhập Word có tiêu đề dạng `Bài 11: ...`, DevAi giữ tên bài học cho từng câu. Với đề cũ chưa có nhóm, có thể sửa trường **Nhóm / bài học** rồi giao bản mới.

## Triển khai Vercel

1. Dùng toàn bộ thư mục DevAi, gồm `api`, `public`, `database.js`, `server.js` và `vercel.json`.
2. Tạo một cơ sở dữ liệu libSQL trên Turso. Trong phần Environment Variables của dự án Vercel, đặt `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN` theo thông tin của cơ sở dữ liệu.
3. Triển khai lại dự án. Bản này dùng cơ sở dữ liệu ngoài khi chạy trên Vercel. SQLite trong `/tmp` chỉ phù hợp cho tệp tạm.
4. Tạo và giao lại đề nếu dữ liệu cũ chỉ nằm trong SQLite tạm. Bản cập nhật không tự chuyển dữ liệu từ cơ sở dữ liệu cũ.

Nếu một lượt làm cũ không còn trên máy chủ, mở lại liên kết `#take/...` trong đúng tab đã làm bài. Khi trình duyệt còn lưu đáp án, trang sẽ cho nhập mã đề để tạo lượt mới và khôi phục lựa chọn. Cần kiểm tra đúng đề và thứ tự câu. Thời gian của lượt mới sẽ bắt đầu lại. Nếu mã đề cũ cũng mất, hãy giao lại đúng đề trước khi khôi phục.

Tham khảo [Vercel Functions](https://vercel.com/docs/functions/runtimes/node-js), [quy tắc route Vercel](https://vercel.com/docs/routing/rewrites) và [libSQL HTTP API](https://github.com/tursodatabase/libsql/blob/main/docs/HTTP_V2_SPEC.md).
