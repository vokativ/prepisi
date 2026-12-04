#!/usr/bin/env python3
"""Local lookup index over a private copy of Matica srpska, Recnik srpskoga
jezika (2011), used only to verify spellings in research notes.

The dictionary text is NOT part of this repository. Put the files into
research/cache/rsj2011/ (git-ignored):

    rsj2011.pdf           (default source; 1530 pages, ClearScan text layer read
                           with `pdftotext -bbox-layout`)
    rsj2011.epub          (archive.org OCR, one paragraph per page, no entry markup)
    rsj2011_djvu.txt      (archive.org OCR with line breaks)

Usage:
    python3 scripts/rsj-index.py build [--source pdf|djvu|epub]
    python3 scripts/rsj-index.py query word [word ...] [--prefix] [--fulltext] [--raw]

PDF source. The text layer is far better than the archive.org OCR. Roman-font
text (headwords, "-а, -о", "-ема м", gender and language tags) is exact. The
dictionary's italic text (definitions) uses a broken glyph mapping: т/ш both
come out as ш/Ш, п as й, д as g, г as "i / l / т, / r, ј/љ/њ as ЈЬ/НJ, м as
".м", and Latin lookalikes replace Cyrillic letters (H=н, O=о, U=и, Y=у ...).
Pages are re-assembled column by column from the line boxes; an entry starts at
a line that is indented against its column (the dictionary indents the first
line of each entry), so entry boundaries are reliable. The head word is stored
exactly (headword) and normalised (headword_norm: lowercase, stress marks and
ё removed); variants after "и" or in parentheses ("амён и амен", "амбулантни
(амбулантскй)") are stored as extra rows. `text` is the raw layer; `text_fixed`
is a best-effort glyph repair of the italic part only (the ш-vs-т ambiguity is
resolved by a rule: ш, except that "шш" -> "шт" and Ш/ш before љ stay ш, so
expect errors). Quote spellings and paradigms from the exact roman part, and
read the raw text before relying on a repaired definition. `page` is the printed
page number of the book (PDF page minus 2).

The djvu/epub sources are uncorrected OCR (т/ш/ф, г/ћ, ј/1, е/б, а/4 confused,
no entry markup); their entry splitting is heuristic and a miss is only weak
evidence. They are kept for comparison only.
"""

import argparse
import html
import re
import sqlite3
import subprocess
import sys
import unicodedata
import zipfile
from html.parser import HTMLParser
from pathlib import Path

CACHE = Path(__file__).resolve().parent.parent / "research" / "cache" / "rsj2011"
PDF = CACHE / "rsj2011.pdf"
EPUB = CACHE / "rsj2011.epub"
DJVU = CACHE / "rsj2011_djvu.txt"
DB = CACHE / "rsj2011.sqlite"

# OCR confusions of the archive.org scans (djvu/epub sources only): accented vowels come out as б/д/6/0
# (хдби, џбз, самилбст), т as ш/ф, г as ћ, ј as 1, а as 4. Used only for the
# ocr-fuzzy fallback, whose hits are candidates to confirm by hand.
CONFUSABLE = {
    "а": "ад4", "е": "ебз3", "и": "иш1", "о": "обд06", "у": "уд", "т": "тшф",
    "г": "гћ", "ј": "ј1", "б": "б6", "н": "нп", "п": "пн", "л": "лј",
}

CYR = "а-яђјљњћџ"
LANG = r"(?:енгл|ентл|енг|фр|лат|грч|итал|тур|нем|рус|ар|шп|пољ|мађ|перс|санскрт|скраћ|рум|хол|шв|амер|јап|кин|порт)"
# Grammar and etymology tags that follow a headword. Gender letters are often
# glued to the next token by the OCR (мент, хардверм).
TAGS = (
    rf"[мжс]?{LANG}\b|[мжсх](?![{CYR}])|прил|прид|гл\.|несвр|свр|узв|пред|речца|везн|зам|непром|"
    r"сзв|збирн|мн\.|ген\.|јек|в\.|уп\."
)
START = re.compile(
    rf"(?:^|(?<=[.;:!?)»] ))"
    rf"(?P<head>[{CYR}][{CYR}\-]*+(?:\s?[¹²³⁴⁵⁶⁷⁸⁹])?)[!1-9]?"
    rf"(?P<tail>,\s*-|\s*\(|\s*(?:{TAGS})(?![{CYR}])"
    rf"|\s+и\s+[{CYR}\-]+[!1-9]?(?=,\s*-|\s*\(|\s*(?:{TAGS})(?![{CYR}])))",
    re.M | re.I,
)
PAGE_HEADER = re.compile(r"^[А-ЯЂЈЉЊЋЏ]+\s*[–—-]\s*[А-ЯЂЈЉЊЋЏ]+\s+\d+\s")
PAGE_HEADER_LINE = re.compile(r"^\s*(?:\d+\s+)?[А-ЯЂЈЉЊЋЏ][А-ЯЂЈЉЊЋЏ ]*\s*[–—-]\s*[А-ЯЂЈЉЊЋЏ][А-ЯЂЈЉЊЋЏ ]*\s*(?:\d+)?\s*$")
WORDISH = re.compile(rf"[{CYR}]{{3,}}", re.I)


def norm(text: str) -> str:
    """Lowercase, strip combining marks (stress, accents) and hyphenation."""
    text = unicodedata.normalize("NFD", text.lower().replace("ё", "е"))
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = unicodedata.normalize("NFC", text)
    return re.sub(r"[\s¹²³⁴⁵⁶⁷⁸⁹]+", "", text).strip("-")


def fuzzy_regex(text: str) -> "re.Pattern[str]":
    parts = []
    for ch in norm(text):
        parts.append("[" + re.escape(ch + CONFUSABLE.get(ch, "")) + "]" if ch in CONFUSABLE else re.escape(ch))
    return re.compile("".join(parts))


class PageText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.out, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "head", "b"):
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style", "head", "b") and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def epub_pages():
    with zipfile.ZipFile(EPUB) as z:
        names = [n for n in z.namelist() if re.fullmatch(r"EPUB/page_\d+\.html", n)]
        for name in sorted(names, key=lambda n: int(re.search(r"(\d+)", n).group(1))):
            parser = PageText()
            parser.feed(z.read(name).decode("utf-8", "replace"))
            text = " ".join("".join(parser.out).split())
            yield PAGE_HEADER.sub("", text, count=1)


def djvu_pages():
    raw = DJVU.read_text(encoding="utf-8", errors="replace")
    for page in raw.split("\x0c"):
        lines = [ln.strip() for ln in page.splitlines()]
        lines = [
            ln for ln in lines
            if ln and not PAGE_HEADER_LINE.match(ln) and not re.fullmatch(r"[\d\s]+", ln) and WORDISH.search(ln)
        ]
        # Join hyphenated line breaks, keep other line breaks as entry-start hints.
        yield re.sub(r"(?<=[{0}])-\n(?=[{0}])".format(CYR), "", "\n".join(lines))


# --- PDF source -----------------------------------------------------------

PAGE_OFFSET = 2  # printed page = PDF page - 2
COLUMN_SPLIT = 270.0  # x (pt) separating the left and right column; page width ~585
HEADER_Y = 56.0  # lines above this are the running header (and the page number)
INDENT = 6.0  # an entry's first line is indented at least this much (pt) against its column
WORD_GAP = 0.5  # glyph runs closer than this (pt) are one word (pdftotext splits "фр.", "пр ил.")

PDF_LINE = re.compile(r'<line xMin="([\d.]+)" yMin="([\d.]+)"[^>]*>(.*?)</line>', re.S)
PDF_WORD = re.compile(r'<word xMin="([\d.]+)"[^>]*xMax="([\d.]+)"[^>]*>([^<]*)</word>')
# Roman head words keep a few glyph errors: ш is often the Latin letter "m" (mеф,
# агробиолоmкй), stress marks leave ":" behind. HEAD_REPAIR undoes those two.
HEAD_LETTER = "А-Яа-яЂђЈјЉљЊњЋћЏџm"
HEAD_CHARS = rf"[{HEAD_LETTER}\u0300-\u036fё:\-]+"
HEAD_WORD = re.compile(rf"^\.?([{HEAD_LETTER}][{HEAD_LETTER}\u0300-\u036fё:\-]*)")
HEAD_REPAIR = str.maketrans({"m": "ш", ":": None})
# Tags that end an entry's head part: gender and part of speech, roman font.
POS_TAGS = {"м", "ж", "с", "мн", "мн.", "прил.", "прид.", "узв.", "везн.", "пред.", "речца", "зам.", "непром.",
            "несвр.", "свр.", "евр.", "неевр.", "сзв.", "скр.", "скраћ.", "х"}

# Italic-font glyph mapping (see docstring). Multi-character sequences first.
ITALIC_SEQ = [
    ("iй", "т"), ('"i', "г"), ("т,", "г"), ("ЈЬ", "љ"), ("Jb", "љ"), ("JЬ", "љ"), ("НJ", "њ"), ("HJ", "њ"),
    (".м", "м"), (".m", "м"), ("i", "г"),
]
ITALIC_CHAR = str.maketrans({
    "й": "п", "Й": "п", "g": "д", "l": "г", "r": "г", "h": "ћ", "H": "н", "O": "о", "o": "о", "Y": "у", "y": "у",
    "M": "м", "a": "а", "A": "а", "e": "е", "E": "е", "p": "р", "P": "р", "c": "с", "C": "с", "x": "х", "X": "х",
    "u": "и", "U": "и", "T": "т", "B": "в", "K": "к", "k": "к", "m": "м", "I": "и", "b": "б", "Б": "б",
    "G": "г", "D": "д", "N": "н", "L": "л", "Ь": "", "Ш": "ш",
})
ITALIC_MARK = re.compile(r"[A-Za-zйЙШЬ]|\"i|т,|\.м")


def italic_repair(token: str) -> str:
    """Best-effort repair of one italic-font token. Plain t/ш are ambiguous (both
    arrive as ш/Ш): ш, except "шш" -> "шт"; ш before љ/ЈЬ stays ш; the rest -> т."""
    t = token
    for a, b in ITALIC_SEQ:
        t = t.replace(a, b)
    t = t.translate(ITALIC_CHAR)
    out = []
    for i, ch in enumerate(t):
        if ch == "ш":
            nxt = t[i + 1] if i + 1 < len(t) else ""
            prev = t[i - 1] if i else ""
            if prev == "ш" and nxt != "ш" and out and out[-1] == "ш":
                out.append("т")  # шш -> шт
            elif nxt == "ш" or nxt in "љ" or token[i:i + 2] in ("шЈ", "ШЈ"):
                out.append("ш")
            else:
                out.append("т")
        else:
            out.append(ch)
    return "".join(out)


def repair_text(text: str) -> str:
    """Repair an entry: the head part (up to and including the first gender /
    part-of-speech tag, roman font) only gets the head glyph fixes (m -> ш); the
    rest is the italic part and goes through italic_repair."""
    tokens = text.split(" ")
    zone = next((i for i, tok in enumerate(tokens) if i and tok.lower() in POS_TAGS), None)
    if zone is None:
        return text
    head = [t.translate(HEAD_REPAIR) if re.search(r"[А-Яа-я]", t) else t for t in tokens[: zone + 1]]
    return " ".join(head + [italic_repair(tok) for tok in tokens[zone + 1:]])


def pdf_lines(chunk: str):
    """Yield (x, y, text) for each text line of one <page> chunk, words glued by gap."""
    for m in PDF_LINE.finditer(chunk):
        words = PDF_WORD.findall(m.group(3))
        parts, prev_end = [], None
        for x0, x1, w in words:
            w = html.unescape(w)
            if prev_end is not None and float(x0) - prev_end >= WORD_GAP:
                parts.append(" ")
            parts.append(w)
            prev_end = float(x1)
        yield float(m.group(1)), float(m.group(2)), "".join(parts)


def pdf_pages():
    """Yield (printed_page, [(is_entry_start, text) in reading order]) per PDF page."""
    proc = subprocess.Popen(
        ["pdftotext", "-bbox-layout", str(PDF), "-"], stdout=subprocess.PIPE, text=True, encoding="utf-8")
    buf, index = [], 0
    for line in proc.stdout:
        if "<page " in line:
            if buf:
                index += 1
                yield pdf_page(index, "".join(buf))
            buf = []
        if buf or "<page " in line:
            buf.append(line)
    if buf:
        yield pdf_page(index + 1, "".join(buf))
    proc.wait()


def pdf_page(index: int, chunk: str):
    header, left, right = [], [], []
    for x, y, text in pdf_lines(chunk):
        if y < HEADER_Y:
            header.append((x, text))
        elif x < COLUMN_SPLIT:
            left.append((x, y, text))
        else:
            right.append((x, y, text))
    # The printed number sits in the running header; fall back to the constant offset
    # when it is missing or garbled (a stray digit from a misread glyph).
    number = max(index - PAGE_OFFSET, 0)
    m = re.search(r"\b\d+\b", " ".join(t for _, t in sorted(header)))
    if m and abs(int(m.group()) - number) <= 2:
        number = int(m.group())
    ordered = []
    for column in (left, right):
        column.sort(key=lambda r: r[1])
        if not column:
            continue
        xs = sorted(r[0] for r in column)
        base = xs[len(xs) // 10]  # 10th percentile: continuation lines are flush with the column edge
        for x, _y, text in column:
            ordered.append((x - base >= INDENT, text))
    return number, ordered


def join_lines(lines):
    """Join column lines into one text; a soft hyphen at a line end glues the halves."""
    text = ""
    for ln in lines:
        ln = ln.strip()
        text = text[:-1] + ln if text.endswith("\u00ad") else (text + " " + ln if text else ln)
    return " ".join(text.split())


def pdf_entries():
    """Yield (page, headword, pos_hint, text, text_fixed) from the PDF text layer."""
    cur = None  # [page, lines]
    for page, ordered in pdf_pages():
        for is_start, text in ordered:
            if is_start and HEAD_WORD.match(text):
                if cur:
                    yield from emit(cur[0], join_lines(cur[1]))
                cur = [page, [text]]
            elif cur:
                cur[1].append(text)
    if cur:
        yield from emit(cur[0], join_lines(cur[1]))


def emit(page, text):
    m = HEAD_WORD.match(text)
    head, rest = m.group(1).translate(HEAD_REPAIR), text[m.end():]
    hint = next((t for t in (tok.strip(",;").lower() for tok in rest.split(" ")[:14]) if t in POS_TAGS), None)
    if hint is None and re.match(r",\s*-\S+,\s*-", rest):
        hint = "прид."  # adjective paradigm "-а, -о" with no tag
    fixed = repair_text(text)
    yield page, head, hint, text, fixed
    # variants: "амён и амен узв.", "амбулантни (амбулантскй), -а, -о"
    for pattern in (rf"\s+и\s+({HEAD_CHARS})(?=,|\s|$)", rf"\s+\(({HEAD_CHARS})\)"):
        v = re.match(pattern, rest)
        variant = v.group(1).translate(HEAD_REPAIR) if v else None
        if v and norm(variant) != norm(head):
            yield page, variant, hint, text, fixed


def entries_from(pages):
    """Split the running dictionary text into (headword, pos_hint, text).

    A headword whose last letter is a glued gender mark (хардверм, џбзм) is also
    emitted without it.
    """
    stream = "\n".join(pages) if pages is not None else ""
    starts = [(m.start("head"), m.group("head"), m.group("tail").strip()) for m in START.finditer(stream)]
    for i, (pos, head, tail) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else len(stream)
        body = " ".join(stream[pos:end].split())
        hint = tail.lstrip(", -(").strip() or None
        head = head.strip()
        yield head, hint, body
        if len(head) > 3 and head[-1] in "мжсх" and (tail.startswith("(") or re.match(LANG, tail) or not tail):
            yield head[:-1], head[-1], body


def build(source: str) -> None:
    src = {"pdf": PDF, "epub": EPUB, "djvu": DJVU}[source]
    if not src.exists():
        sys.exit(f"missing {src}; see the module docstring for the download")
    if source == "pdf":
        rows = pdf_entries()
    else:
        pages = epub_pages() if source == "epub" else djvu_pages()
        rows = ((None, head, hint, text, text) for head, hint, text in entries_from(pages))
    DB.unlink(missing_ok=True)
    con = sqlite3.connect(DB)
    con.execute(
        "CREATE TABLE entries(id INTEGER PRIMARY KEY, page INTEGER, headword TEXT, headword_norm TEXT,"
        " pos_hint TEXT, text TEXT, text_fixed TEXT)"
    )
    con.execute("CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT)")
    count = 0
    for page, headword, hint, text, fixed in rows:
        count += 1
        con.execute(
            "INSERT INTO entries(page, headword, headword_norm, pos_hint, text, text_fixed) VALUES(?,?,?,?,?,?)",
            (page, headword, norm(headword), hint, text, fixed),
        )
    con.execute("INSERT INTO meta VALUES('source', ?)", (source,))
    con.execute("CREATE INDEX entries_norm ON entries(headword_norm)")
    try:
        con.execute(
            "CREATE VIRTUAL TABLE entries_fts USING fts5(headword, text, text_fixed, content='entries', content_rowid='id')")
        con.execute("INSERT INTO entries_fts(rowid, headword, text, text_fixed) SELECT id, headword, text, text_fixed FROM entries")
        fts = "yes"
    except sqlite3.OperationalError:
        fts = "no (FTS5 unavailable; --fulltext falls back to LIKE)"
    con.commit()
    con.close()
    print(f"built {DB} from {source}: {count} entries; FTS5: {fts}")


def excerpt(text: str, width: int = 160) -> str:
    return text if len(text) <= width else text[:width].rstrip() + "..."


def show(rows, label, raw: bool = False):
    for _id, page, head, pos, text, fixed in rows:
        where = f"p.{page} " if page is not None else ""
        print(f"  [{label}] #{_id} {where}{head} ({pos or '-'}): {excerpt(text if raw else fixed)}")


def query(words, prefix: bool, fulltext: bool, raw: bool) -> None:
    if not DB.exists():
        sys.exit(f"missing {DB}; run `build` first")
    con = sqlite3.connect(DB)
    source = (con.execute("SELECT value FROM meta WHERE key='source'").fetchone() or ["?"])[0]
    cols = "id, page, headword, pos_hint, text, text_fixed"
    for word in words:
        n = norm(word)
        print(f"{word}  (norm={n}, source={source})")
        rows = con.execute(f"SELECT {cols} FROM entries WHERE headword_norm=? ORDER BY id", (n,)).fetchall()
        show(rows, "exact", raw)
        if not rows and source != "pdf":
            pattern = fuzzy_regex(word)
            fuzzy = [row for row in con.execute(f"SELECT {cols} FROM entries") if pattern.fullmatch(norm(row[2]))]
            show(fuzzy[:10], "ocr-fuzzy", raw)
        if prefix:
            show(con.execute(
                f"SELECT {cols} FROM entries WHERE headword_norm LIKE ? ESCAPE '\\' AND headword_norm<>? ORDER BY headword_norm LIMIT 40",
                (n.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%", n),
            ).fetchall(), "prefix", raw)
        if fulltext:
            try:
                hits = con.execute(
                    "SELECT e.id, e.page, e.headword, e.pos_hint, e.text, e.text_fixed FROM entries_fts f JOIN entries e ON e.id=f.rowid"
                    " WHERE entries_fts MATCH ? ORDER BY rank LIMIT 20", (f'"{n}"',)).fetchall()
            except sqlite3.OperationalError:
                hits = con.execute(
                    f"SELECT {cols} FROM entries WHERE text LIKE ? OR text_fixed LIKE ? LIMIT 20",
                    (f"%{word}%", f"%{word}%")).fetchall()
            show(hits, "text", raw)
        if not rows:
            print("  (no exact headword)")
    con.close()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build", help="parse the local copy into rsj2011.sqlite")
    b.add_argument("--source", choices=("pdf", "epub", "djvu"), default="pdf")
    q = sub.add_parser("query", help="look words up")
    q.add_argument("words", nargs="+")
    q.add_argument("--prefix", action="store_true", help="also list headwords starting with the word")
    q.add_argument("--fulltext", action="store_true", help="also search entry bodies")
    q.add_argument("--raw", action="store_true", help="show the raw text layer instead of the glyph-repaired text")
    args = ap.parse_args()
    if args.cmd == "build":
        build(args.source)
    else:
        query(args.words, args.prefix, args.fulltext, args.raw)


if __name__ == "__main__":
    main()
