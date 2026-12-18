# Dựng www/nghia.js: nghĩa tiếng Việt ngắn cho các từ trong từ điển của game.
# Chạy: python -I word-fever/tools/build-nghia.py <đường dẫn dictionary_en_vi.db> [--thieu N]
# Nguồn: github.com/skypediacode/english-vietnamese-dictionary (CC BY-SA 4.0, xem www/nghia-NGUON.txt).
import sqlite3, sys, re, os, collections
sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__)); www = os.path.join(here, "..", "www")

def tu_game():
    s = open(os.path.join(www, "dict.js"), encoding="utf-8").read()
    s = s[s.index('"') + 1:s.rindex('"')]
    out, cur, prev = [], "", ""
    for ch in s:
        if ch < "a":
            if cur: out.append(cur); prev = cur
            cur = prev[:ord(ch) - 65]
        else: cur += ch
    out.append(cur); return out

XAU = re.compile(r"(?<!\w)(cứt|đái|ỉa|đĩ|điếm|hiếp dâm|cưỡng dâm|giao cấu|giao hợp|tình dục|khiêu dâm|dâm|dương vật|âm đạo|âm hộ|tinh dịch|tinh hoàn|thủ dâm|đồng tính|đít|mông đít|gái điếm|nhà thổ|cực khoái|bìu dái|trinh tiết|bao cao su|lồn|cặc|đụ|địt|nứng|kích dục|ma cô|nhà chứa|loạn luân|lầu xanh)(?!\w)", re.I)
BO = re.compile(r"viết tắt|Ã|�|^\W*$|\bĐ [a-zà-ỹ]|tk\.|^xem\b|thuộc về tên|^\(?như\)?\s|^như\b|^\W*cũng\b", re.I)
GOC = re.compile(r"(?:số nhiều|quá khứ|phân từ|hiện tại|ngôi thứ|so sánh|cấp cao|dạng|thời)[^.;]*?\bcủa\s+(?:động từ\s+|từ\s+|danh từ\s+|tính từ\s+|to\s+)?['\"“]?([a-z]{2,15})\b", re.I)

ANH = re.compile(r"\b(the|of|by|that is|with|for|to be|sb|sth|somebody|something)\b", re.I)

def gon(d):
    d = re.sub(r"\([^()]*\)", " ", d); d = re.sub(r"\([^()]*\)", " ", d); d = re.sub(r"\[[^\]]*\]|[()\[\]]", " ", d)
    d = re.sub(r"\s+", " ", d).strip(" .;,:-…\"")
    d = re.sub(r"\s+([,;.])", r"\1", d)
    phan = [x.strip(" .,") for x in re.split(r"[;.]", d) if x.strip(" .,")]
    d = phan[0] if phan else ""
    if len(d) > 46:
        cat = d[:46]; k = cat.rfind(",")
        if k >= 8: d = cat[:k]
        elif len(d) > 80: return ""
    return d[:1].lower() + d[1:]

def main(db, thieu):
    ws = tu_game(); wset = set(ws)
    c = sqlite3.connect(db); nghia = {}; goc = {}
    gop = collections.defaultdict(list)
    for w, pos, d in c.execute("select w.word,d.pos,d.definition from words w join word_definitions x on x.word_id=w.id join definitions d on d.id=x.definition_id order by x.id"):
        if re.fullmatch(r"[a-z]{2,15}", w): gop[w].append((pos, d))
    for w, ds in gop.items():
        if w not in wset: continue
        lay, dem, xau = [], collections.Counter(), False
        for i, (pos, d) in enumerate(ds):
            m = GOC.search(d)
            if m and m.group(1).lower() != w:
                if i == 0 or w not in goc: goc.setdefault(w, m.group(1).lower())
                continue
            if XAU.search(d): xau = True; continue
            if BO.search(d) or pos == "idiom": continue
            g = gon(d)
            if len(g) < 2 or g in lay or g.lower() == w or ANH.search(g) or "vị ngữ" in g or "\\" in g: continue
            if dem[pos] >= (2 if not lay or len(dem) == 1 else 1): continue
            if len("; ".join(lay + [g])) > 72: continue
            dem[pos] += 1; lay.append(g)
            if len(lay) >= 3: break
        if lay: nghia[w] = "; ".join(lay)
    # Từ tự soạn (hai chữ, từ hay gặp mà nguồn thiếu) đè lên nguồn.
    tay = {}
    f = os.path.join(here, "nghia-tay.txt")
    if os.path.exists(f):
        for line in open(f, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#"):
                w, v = line.split("=", 1); tay[w.strip()] = v.strip()
    for w, v in tay.items():
        if w not in wset: print("từ tay không có trong từ điển:", w); continue
        goc.pop(w, None); nghia[w] = v
    # Dạng bất quy tắc: chỉ ghi từ gốc. Từ vừa có nghĩa riêng vừa là dạng biến đổi thì ưu tiên dạng ở dòng đầu.
    for w, g in list(goc.items()):
        if g not in nghia or (w in nghia and not GOC.search(gop[w][0][1])): goc.pop(w); continue
        nghia[w] = "=" + g
    out = "\n".join(w + "\t" + nghia[w].replace("\\", "").replace("`", "'").replace("${", "") for w in sorted(nghia))
    open(os.path.join(www, "nghia.js"), "w", encoding="utf-8", newline="\n").write(
        "// Nghĩa tiếng Việt, rút gọn từ english-vietnamese-dictionary của Skypedia (dựa trên MinhQND Dictionary). Giấy phép CC BY-SA 4.0, xem nghia-NGUON.txt.\n"
        "// Mỗi dòng: từ<tab>nghĩa; \"=go\" nghĩa là dạng biến đổi của go.\nwindow.NGHIA_GOI=`" + out + "`;\nwindow.NGHIA_XONG&&window.NGHIA_XONG();\n")
    print("có nghĩa riêng:", len(nghia), "dạng trỏ về gốc:", len(goc), "KB:", os.path.getsize(os.path.join(www, "nghia.js")) // 1024)
main(sys.argv[1], 0)
