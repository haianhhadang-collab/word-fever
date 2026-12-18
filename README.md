# Word Fever – Ghép chữ tiếng Anh

Game ghép chữ tiếng Anh trên bàn cờ, cùng thể loại Scrabble, cho 2 đến 4 người, chơi chung một máy theo lượt hoặc mỗi người một máy qua mã phòng. Mỗi ghế chọn Người hoặc Máy (dễ, vừa, khó). Giao diện lấy cảm hứng từ không khí của Balatro (khối bo góc tối, ô điểm xanh × ô nhân đỏ, nút màu đổ bóng đặc, chữ pixel, nền xoáy màu); tên, luật điểm, bố cục ô thưởng và hình vẽ đều tự làm.

## Chơi ngay

- Bản web: https://haianhhadang-collab.github.io/word-fever/
- Tải APK Android: https://github.com/haianhhadang-collab/word-fever/releases/latest

## Chạy thử
- `node word-fever/serve.js` → http://localhost:5210 (hoặc chọn `word-fever` trong `.claude/launch.json`).
- Có thể mở thẳng `word-fever/www/index.html`; chạy không cần mạng (từ điển và phông chữ nằm sẵn trong `www/`), trừ chế độ nhiều máy.

## Bản Android (APK)
- Build: chạy `word-fever/build-apk.ps1` (PowerShell) → `WordFever.apk` ở thư mục gốc dự án (khoảng 2,7 MB, phần lớn là nghĩa tiếng Việt). Script gắn tạm ổ ảo S:/T:/U:/V: vì đường dẫn có dấu tiếng Việt; cần Android SDK (`ANDROID_HOME`) và JDK 17.
- Vỏ `android/` (gói `vn.edu.wordfever`, Android 8 trở lên): WebView chạy `www/` qua `https://appassets.androidplatform.net/` để localStorage (lưu ván) chạy ổn định; chỉ xin quyền Internet cho chế độ nhiều máy, còn lại chạy offline.
- Đọc to bằng TextToSpeech của Android (WebView không có `speechSynthesis`); `fx.js` tự dùng `window.AndroidTTS` khi có.
- Nút Back: đóng bảng đang mở → trong ván thì mở bảng Tùy chọn → màn thiết lập về màn chính → ở màn chính thì thoát app. Rời app giữa ván: lưu ván và mở bảng Tùy chọn; âm thanh tắt khi app ẩn, bật lại khi quay về.
- Điện thoại (cạnh ngắn dưới 600 dp) giữ màn dọc vì xoay ngang quá thấp cho bàn và giá chữ; máy tính bảng xoay tự do.
- `www/compat.js` bù cho WebView cũ chưa cập nhật (Chrome dưới 84 chưa có `gap` trong flex); CSS viết đủ `top/right/bottom/left` thay cho `inset` (Chrome dưới 87 không hiểu).
- Bản release ký bằng khóa debug để cài thử ngay; đưa lên Google Play thì phải thay khóa riêng.

## Cách chơi
- Mỗi người 7 quân chữ. Đặt chữ thành từ tiếng Anh trên một hàng ngang hoặc dọc, nối với chữ đã có. Từ đầu tiên đi qua ô ★ (ô này nhân đôi từ).
- Điểm từ = **điểm chữ** (tổng điểm quân, ô ×2/×3 CHỮ nhân điểm quân) × **hệ số nhân** (ô ×2/×3 TỪ). Tùy chọn "thưởng từ dài": từ chính 5 chữ +1 nhân, 6 chữ +2… Dùng hết 7 quân: +50.
- Quân trắng ★ thay mọi chữ, 0 điểm. Có thể đổi chữ (mất lượt) hoặc bỏ lượt (bấm hai lần để chắc chắn).
- Ván hết khi túi hết chữ và có người đặt hết quân (người đó được cộng tổng chữ còn lại của người khác), hoặc cả bàn không ghi điểm 2 vòng liền. Chữ còn trong giá bị trừ.
- Điều khiển: kéo thả quân; hoặc chạm quân rồi chạm ô; chạm quân đang đặt để nhấc về. Máy tính: bấm ô trống rồi gõ chữ (bấm lại ô để đổi hướng →/↓), Enter chơi, Backspace nhấc, Space trộn, Esc thu về.

## Bản đồ
- 13 hình: vuông, tròn, trám, tam giác, bình hành, chữ nhật ngang, chữ nhật dọc, lục giác, chữ thập, trái tim, ngôi sao, vành khuyên, đồng hồ cát.
- 6 cỡ: Tí hon (9), Nhỏ (11), Vừa (13), Chuẩn (15), Lớn (19), Khổng lồ (23). Lưới thật co giãn theo hình (ví dụ chữ nhật ngang cỡ Chuẩn là 23×11).
- Ô thưởng đặt tự động, đối xứng, theo các tia bắn từ tâm, nên hợp với mọi hình; bàn ít ô nhân từ (chữ thập, tí hon) được bù thêm ô ×2 TỪ.
- Túi chữ co giãn theo số ô (khoảng 48% số ô, tối thiểu 7 × số người + 14 quân, tối đa 250). Điểm và tỉ lệ chữ tự đặt (`www/boards.js`).
- 8 bối cảnh: Sòng ngọc, Biển sâu, Rừng rậm, Sa mạc, Núi lửa, Băng giá, Vũ trụ, Kẹo ngọt. Mỗi bối cảnh đổi màu nền xoáy, màu bàn và vật trang trí trôi.

## Hiệu ứng khi xây được từ
- Từng quân nảy lên kèm "+điểm" (xanh), ô nhân từ bật "×2/×3" (đỏ), tiếng tích tắc cao dần, rồi "= điểm từ" (vàng).
- Bảng chúc mừng theo bậc điểm: Được! / Hay lắm! / Tuyệt! / Xuất sắc! / Siêu đỉnh! / Huyền thoại!, kèm nghĩa tiếng Việt (và hình nếu từ có trong bộ từ của dự án), máy đọc to từ tiếng Anh.
- Pháo giấy, rung màn hình, nền xoáy nhanh lên theo điểm; lượt từ 40 điểm thì khung điểm bốc lửa; bậc cao có mưa pháo giấy.
- Cuối ván: bảng xếp hạng, từ hay nhất của mỗi người, và nghĩa tiếng Việt của mọi từ đã chơi, kể cả từ phụ (chạm để nghe). Từ biến đổi ghi thêm từ gốc.

## Máy chơi và gợi ý
- Sinh mọi nước đi hợp lệ bằng thuật toán neo + cây tiền tố, chạy trên bàn mọi hình (`www/ai.js`). Bàn Khổng lồ mất tối đa khoảng 0,4 giây một nước.
- Máy khó: điểm cao nhất, có tính chữ giữ lại. Máy vừa: nhóm điểm cao. Máy dễ: điểm vừa phải, từ ngắn, ưu tiên từ quen.
- "Độ quen" của từ: có trong bộ từ vựng của trẻ (lấy từ Lumi) là quen nhất; từ có ít nhất 2 dạng biến thể trong từ điển (-s, -ed, -ing, -er…) coi là từ gốc thông dụng. Gợi ý cho người chơi ưu tiên từ quen, miễn điểm không kém quá xa.
- Gợi ý: 0, 3, 5 lần hoặc không giới hạn mỗi người; gợi ý đặt sẵn quân lên bàn, bấm CHƠI TỪ để đánh.

## Chơi nhiều máy
- Màn chính → CHƠI NHIỀU MÁY. Một người TẠO PHÒNG, chọn bản đồ, cỡ, bối cảnh, tùy chọn; người khác nhập mã 6 chữ số để vào. Ghế trống có thể cho máy chơi. Cần từ 2 ghế để bắt đầu.
- Cần Internet. Nối thẳng các máy bằng WebRTC, dùng máy chủ ghép nối công cộng của PeerJS; mạng chặn WebRTC (một số mạng trường học, cơ quan) có thể không vào được phòng.
- Máy chủ phòng giữ ván, kiểm lại mọi nước đi; mỗi máy khách chỉ nhận giá chữ của mình. Chủ phòng đóng game thì phòng hết.
- Rớt mạng: máy khách tự nối lại tối đa 2 phút, tải lại trang rồi nhập lại mã thì về đúng ghế. Đến lượt người vắng quá 25 giây, hoặc người đã rời phòng, thì máy đánh hộ.
- Ván nhiều máy không ghi đè ván một máy đang lưu.

## Ngôn ngữ và nghĩa của từ
- Nút NGÔN NGỮ ở màn chính hoặc trong TÙY CHỌN: toàn bộ giao diện tiếng Việt hoặc tiếng Anh. Nghĩa của từ luôn là tiếng Việt.
- Nghĩa có cho 123.032 trong 168.440 từ của từ điển luật (khoảng 73%); từ hiếm không có thì ghi "chưa có nghĩa trong từ điển". Máy dễ, máy vừa và gợi ý ưu tiên từ có nghĩa.

## Tùy chọn khác
- Giờ mỗi lượt (tắt, 60, 90, 120 giây), che giá chữ khi đổi lượt (khi có từ 2 người thật), âm thanh, nhạc nền tự tổng hợp, đọc to, tốc độ hiệu ứng.
- Ván đang chơi tự lưu vào trình duyệt sau mỗi lượt; màn chính có nút TIẾP TỤC.

## Tệp
- `www/index.html`, `style.css`, `fonts.css`, `compat.js` (bù flex gap cho WebView cũ)
- `www/boards.js` – hình dạng, cỡ, bối cảnh, ô thưởng, điểm và tỉ lệ chữ, túi chữ
- `www/dict.js` – từ điển ENABLE (public domain), 168.440 từ 2–15 chữ, nén tiền tố (530 KB); đã bỏ một số từ thô tục
- `www/vocab.js` – 370 từ có nghĩa tiếng Việt và hình (lấy từ `lumi/www/words.js`)
- `www/nghia.js` – nghĩa tiếng Việt, rút gọn từ [skypediacode/english-vietnamese-dictionary](https://github.com/skypediacode/english-vietnamese-dictionary) (dựa trên MinhQND Dictionary), giấy phép **CC BY-SA 4.0**, ghi nguồn ở `www/nghia-NGUON.txt`; nạp khi mở ván
- `www/tra.js` – tra nghĩa, suy từ gốc · `www/lang.js` – bảng dịch giao diện · `www/net.js` – kết nối phòng
- `www/lib/peerjs.min.js` – PeerJS (MIT)
- `www/lexicon.js` – giải nén từ điển, dựng cây tiền tố khi cần
- `www/rules.js` – luật, kiểm tra nước đi, tính điểm, lượt, kết thúc ván
- `www/ai.js` – sinh nước đi, máy chơi, gợi ý
- `www/fx.js` – nền xoáy WebGL, pháo giấy, chữ bay, rung, âm thanh và nhạc WebAudio, đọc to Web Speech
- `www/ui.js` – màn chính, thiết lập, màn chơi, kéo thả, gõ phím, hoạt ảnh tính điểm, kết quả
- `www/fonts/` – Handjet (chữ, có dấu tiếng Việt) và Jersey 10 (chữ số, vì số 0 của Handjet có chấm giữa dễ nhầm với 8); cả hai SIL OFL (tệp `OFL-handjet.txt`, `OFL-jersey10.txt` cùng thư mục), tải từ Google Fonts
- `tools/build-data.js` – dựng `dict.js` và `vocab.js` từ `tools/enable1.txt` và bộ từ Lumi (cần thư mục `lumi/` đặt cạnh `word-fever/`, như trong dự án gốc; repo này đã có sẵn `dict.js`, `vocab.js` nên không cần chạy lại)
- `tools/test-ai.js` – cho các máy tự đấu trên mọi hình, kiểm tra từng nước đều hợp lệ và điểm khớp: `node word-fever/tools/test-ai.js "" l`
- `tools/build-nghia.py` – dựng `nghia.js` từ tệp `dictionary_en_vi.db` và `tools/nghia-tay.txt` (nghĩa tự soạn, đè lên nguồn); `tools/do-nghia.js` – đo độ phủ, tra thử
- `tools/show-boards.js` – in bàn ra dạng chữ: `node word-fever/tools/show-boards.js l heart`

- `android/` – vỏ Android (WebView + TextToSpeech); `build-apk.ps1` – build APK

## GitHub
- Repo: https://github.com/haianhhadang-collab/word-fever (nhánh `main`).
- GitHub Actions: mỗi lần đẩy lên `main` thì tự build APK (tải ở mục Artifacts của lượt chạy) và tự cập nhật bản web trên GitHub Pages.
- APK do Actions build ký bằng khóa debug của máy chủ GitHub, khác khóa ở máy nhà, nên không cài đè được lên bản đã cài từ Releases; chỉ dùng để thử. Bản phát hành (Releases) đính APK build ở máy nhà: `gh release create vX.Y WordFever.apk`.

## Chưa làm
- APK đã có trên thư mục Drive "game học tập" (27/11/2026).
- Chưa thử trên điện thoại thật; đã thử trình duyệt (1280×760, 375×812) và APK trên máy ảo Android 11 (điện thoại 1080×2340, máy tính bảng 1600×2560 xoay ngang).
