// Ngôn ngữ giao diện. Khóa là câu tiếng Việt gốc; {0}, {1} là chỗ điền. Thiếu bản dịch thì giữ tiếng Việt.
(function () {
  "use strict";
  const EN = {
    "Word Fever – Ghép chữ tiếng Anh": "Word Fever – English word game",
    "ghép chữ tiếng Anh · 2–4 người": "English word building · 2–4 players",
    "CHƠI": "PLAY", "CHƠI NHIỀU MÁY": "MULTIPLAYER", "TIẾP TỤC": "CONTINUE", "LUẬT CHƠI": "HOW TO PLAY", "ÂM THANH": "SOUND",
    "ÂM THANH: BẬT": "SOUND: ON", "ÂM THANH: TẮT": "SOUND: OFF", "NGÔN NGỮ: TIẾNG VIỆT": "LANGUAGE: ENGLISH",
    "NGƯỜI CHƠI": "PLAYERS", "TÙY CHỌN": "OPTIONS", "BẢN ĐỒ": "MAP", "◀ QUAY LẠI": "◀ BACK", "BẮT ĐẦU": "START",
    "Đặt chữ lên bàn": "Place your letters", "Điểm lượt": "Turn score", "GỢI Ý": "HINT", "GỢI Ý ({0})": "HINT ({0})",
    "CHƠI TỪ": "PLAY WORD", "Giá chữ": "Rack", "Trộn": "Shuffle", "Thu về": "Recall", "ĐỔI CHỮ": "SWAP", "BỎ LƯỢT": "PASS", "NHẬT KÝ": "LOG",
    "Người": "Human", "Máy dễ": "Easy bot", "Máy vừa": "Medium bot", "Máy khó": "Hard bot", "Trống": "Empty",
    "Máy Rùa": "Turtle Bot", "Máy Cú": "Owl Bot", "Máy Cáo": "Fox Bot", "Bạn": "You", "Người {0}": "Player {0}", "Người chơi {0}": "Player {0}",
    "Không": "None", "3 lần": "3 times", "5 lần": "5 times", "Không giới hạn": "Unlimited", "Tắt": "Off", "Bật": "On",
    "60 giây": "60 sec", "90 giây": "90 sec", "2 phút": "2 min",
    "Được!": "Good!", "Hay lắm!": "Great!", "Tuyệt!": "Awesome!", "Xuất sắc!": "Excellent!", "Siêu đỉnh!": "Amazing!", "Huyền thoại!": "Legendary!",
    "Đổi hình": "Change picture", "Tên người chơi {0}": "Name of player {0}",
    "Thưởng từ dài (+1 nhân mỗi chữ từ chữ thứ 5)": "Long word bonus (+1 mult per letter from the 5th)",
    "Gợi ý mỗi người": "Hints per player", "Giờ mỗi lượt": "Turn timer", "Che giá chữ khi đổi lượt": "Hide rack between turns",
    "Cỡ bàn": "Board size", "Bối cảnh": "Theme", "Lưới": "Grid", "ô": "cells", "Túi chữ": "Letter bag", "quân": "tiles",
    "×2 chữ": "×2 letter", "×3 chữ": "×3 letter", "×2 từ": "×2 word", "×3 từ": "×3 word", "CHỮ": "LTR", "TỪ": "WORD",
    "Tí hon": "Tiny", "Nhỏ": "Small", "Vừa": "Medium", "Chuẩn": "Standard", "Lớn": "Large", "Khổng lồ": "Giant",
    "Vuông": "Square", "Tròn": "Circle", "Trám": "Diamond", "Tam giác": "Triangle", "Bình hành": "Slanted", "Chữ nhật ngang": "Wide", "Chữ nhật dọc": "Tall",
    "Lục giác": "Hexagon", "Chữ thập": "Cross", "Trái tim": "Heart", "Ngôi sao": "Star", "Vành khuyên": "Ring", "Đồng hồ cát": "Hourglass",
    "Sòng ngọc": "Emerald table", "Biển sâu": "Deep sea", "Rừng rậm": "Jungle", "Sa mạc": "Desert", "Núi lửa": "Volcano", "Băng giá": "Ice", "Vũ trụ": "Space", "Kẹo ngọt": "Candy",
    "{0} chữ": "{0} tiles", "Lượt của bạn": "Your turn", "Máy đang chơi": "Bot is playing", "Đang chờ": "Waiting", "Vòng {0}": "Round {0}", "mất mạng": "offline",
    "ĐỔI {0} CHỮ": "SWAP {0}", "HỦY": "CANCEL", "CHẮC CHƯA?": "SURE?", "Chọn chữ muốn đổi": "Pick tiles to swap",
    "từ dài +{0} nhân": "long word +{0} mult", "+{0} từ phụ: {1}": "+{0} cross words: {1}", "+{0} dùng hết chữ": "+{0} all tiles used",
    "chạm để xem chữ": "tap to see your letters", "Hết giờ! Mất lượt": "Time is up! Turn lost", "Đặt chữ lên bàn trước đã nhé": "Place some letters first",
    "Nước đi chưa hợp lệ": "That move is not valid yet", "{0} bỏ lượt": "{0} passed", "{0} đổi {1} chữ": "{0} swapped {1} tiles", "bỏ lượt": "passed", "đổi {0} chữ": "swapped {0} tiles",
    "Túi đã hết chữ, không đổi được": "The bag is empty, you cannot swap", "Chạm vào chữ muốn đổi, rồi bấm ĐỔI": "Tap the tiles to swap, then press SWAP", "Túi chỉ còn {0} chữ": "Only {0} tiles left in the bag",
    "Đang nghĩ…": "Thinking…", "Đặt chữ…": "Placing tiles…", "+{0} từ dài": "+{0} long word", "+{0} DÙNG HẾT CHỮ!": "+{0} ALL TILES USED!", "{0} từ": "{0} words", "cả lượt {0}": "turn total {0}",
    "Quân ★ thay chữ nào?": "Which letter is the ★ tile?", "Thôi": "Cancel", "Không có chữ {0} trong giá": "No letter {0} in your rack",
    "Đang tìm từ…": "Looking for words…", "Không tìm được từ nào. Thử đổi chữ nhé!": "No word found. Try swapping tiles!", "Gợi ý: {0} ({1} điểm) — bấm CHƠI TỪ để đánh": "Hint: {0} ({1} points) — press PLAY WORD",
    "Ván đã kết thúc": "Game over", "{0} THẮNG!": "{0} WINS!", "hay nhất: {0} ({1})": "best: {0} ({1})", "+{0} nhờ đặt hết chữ": "+{0} for going out", "{0} vì còn chữ trong giá": "{0} for tiles left",
    "NGHĨA CÁC TỪ TRONG VÁN": "WORDS IN THIS GAME, IN VIETNAMESE", "Đang mở từ điển…": "Opening the dictionary…", "chưa có nghĩa trong từ điển": "not in the Vietnamese dictionary", "từ gốc: {0}": "from: {0}",
    "Chạm vào từ để nghe đọc": "Tap a word to hear it",
    "CHƠI LẠI": "PLAY AGAIN", "ĐỔI BẢN ĐỒ": "CHANGE MAP", "MÀN CHÍNH": "MAIN MENU", "RỜI PHÒNG": "LEAVE ROOM", "Chờ chủ phòng mở ván mới…": "Waiting for the host to start a new game…",
    "Từ điển Anh–Việt: Skypedia, dựa trên MinhQND Dictionary (CC BY-SA 4.0)": "English–Vietnamese dictionary: Skypedia, based on MinhQND Dictionary (CC BY-SA 4.0)",
    "ĐÃ HIỂU": "GOT IT", "BẬT": "ON", "TẮT": "OFF", "Âm thanh: {0}": "Sound: {0}", "Nhạc nền: {0}": "Music: {0}", "Đọc to từ: {0}": "Read words: {0}", "Hiệu ứng: NHANH": "Effects: FAST", "Hiệu ứng: THƯỜNG": "Effects: NORMAL", "Giao diện: TIẾNG VIỆT": "Interface: ENGLISH",
    "TIẾP TỤC CHƠI": "BACK TO GAME", "VỀ MÀN CHÍNH": "MAIN MENU", "BỎ VÁN NÀY": "QUIT THIS GAME", "Không mở được ván đã lưu": "Could not open the saved game",
    // Luật
    "Ô này không đặt được": "You cannot place a tile here", "Đặt chữ trên cùng một hàng hoặc một cột": "Place letters in one row or one column", "Các chữ phải liền nhau, không để ô trống ở giữa": "Letters must touch, with no gaps",
    "Từ đầu tiên phải đi qua ô ★": "The first word must cross the ★ square", "Từ cần ít nhất 2 chữ": "A word needs at least 2 letters", "Chữ phải nối với chữ đã có trên bàn": "Letters must join letters on the board", "Từ phải nối với chữ đã có trên bàn": "The word must join letters on the board",
    "{0} không có trong từ điển": "{0} not in the dictionary",
    // Phòng
    "Tên của bạn": "Your name", "TẠO PHÒNG": "CREATE ROOM", "VÀO PHÒNG": "JOIN ROOM", "Mã phòng": "Room code", "hoặc vào phòng của bạn bè": "or join a friend's room",
    "Mỗi người một máy, cần có mạng. Một người tạo phòng, chọn bản đồ rồi đọc mã cho các bạn.": "One device each, internet needed. One player creates a room, picks the map and shares the code.",
    "Thiếu thư viện chơi mạng": "Network library is missing", "Đang tạo phòng…": "Creating the room…", "Đang vào phòng {0}…": "Joining room {0}…", "Mã phòng gồm 6 chữ số": "The room code has 6 digits",
    "Không thấy phòng {0}. Kiểm tra lại mã nhé.": "Room {0} not found. Check the code.", "Không kết nối được. Kiểm tra mạng rồi thử lại nhé.": "Could not connect. Check the internet and try again.",
    "Phòng đã đủ người": "The room is full", "Phòng đang chơi dở, chờ ván sau nhé": "The game has started, join the next one", "Hai máy khác phiên bản, hãy cập nhật game": "Different game versions, please update", "Chủ phòng đã mời bạn ra": "The host removed you",
    "Chủ phòng đã đóng phòng": "The host closed the room", "Mất kết nối, đang nối lại…": "Connection lost, reconnecting…", "Không nối lại được với phòng": "Could not reconnect to the room",
    "PHÒNG": "ROOM", "Chờ người vào…": "Waiting for a player…", "Chờ người": "Open seat", "chủ phòng": "host", "bạn": "you", "Mời ra": "Remove", "Cần ít nhất 2 người chơi": "At least 2 players are needed", "Chờ chủ phòng bắt đầu…": "Waiting for the host to start…",
    "{0} vào phòng": "{0} joined", "{0} rời phòng": "{0} left", "{0} mất kết nối": "{0} lost connection", "{0} đã nối lại": "{0} is back", "Nước đi không khớp, đã cập nhật lại bàn": "Move out of sync, board refreshed", "Đang gửi…": "Sending…"
  };
  const L = { en: false, EN };
  L.T = function (s) {
    const a = arguments; let x = L.en && Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s;
    return x.replace(/\{(\d)\}/g, (_, i) => a[+i + 1] === undefined ? "" : a[+i + 1]);
  };
  // Tên mặc định thì dịch, tên người chơi tự đặt thì giữ nguyên.
  L.ten = function (n) {
    const m = /^(Người|Người chơi) (\d)$/.exec(n); if (m) return L.T(m[1] + " {0}", m[2]);
    return /^(Bạn|Máy Rùa|Máy Cú|Máy Cáo)$/.test(n) ? L.T(n) : n;
  };
  // Chữ viết sẵn trong index.html: nhớ câu gốc để đổi qua lại.
  let goc = null;
  L.dat = function (en) {
    L.en = !!en;
    document.documentElement.lang = en ? "en" : "vi";
    if (!goc) {
      goc = []; const w = document.createTreeWalker(document.getElementById("app"), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const s = w.currentNode.nodeValue.trim(); if (EN[s]) goc.push([w.currentNode, s]); }
    }
    goc.forEach(([n, s]) => { n.nodeValue = L.T(s); });
    document.querySelectorAll("[data-ph]").forEach(e => { e.placeholder = L.T(e.dataset.ph); });
    document.title = L.T("Word Fever – Ghép chữ tiếng Anh");
  };
  window.LANG = L; window.T = L.T;
})();
