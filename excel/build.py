# -*- coding: utf-8 -*-
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import *
from openpyxl.utils import get_column_letter
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

FILL = {
 "teal":"B2DFDB","orange":"FFE0B2","purple":"E1BEE7","blue":"BBDEFB","green":"C8E6C9",
 "magenta":"F8BBD0","yellow":"FFF9C4","lightblue":"E3F2FD","lightgreen":"E8F5E9","lightpurple":"F3E5F5","gray":"E0E0E0",
}
THIN = Side(style="thin", color="D0D0D0")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top", horizontal="right")
CENTER = Alignment(horizontal="center", vertical="top")
FONT = "Arial"

wb = Workbook()
wb.remove(wb.active)

def sheet(name, widths):
    ws = wb.create_sheet(name)
    ws.sheet_view.rightToLeft = True
    for col, w in widths.items():
        ws.column_dimensions[col].width = w
    return ws

def put(ws, top, rows, col0=1):
    for i, row in enumerate(rows):
        for j, v in enumerate(row):
            if v is None: continue
            c = ws.cell(row=top+i, column=col0+j, value=v)
            c.font = Font(name=FONT, size=11)
            c.alignment = WRAP

def title(ws, cell, size=14):
    ws[cell].font = Font(name=FONT, size=size, bold=True)
    ws[cell].alignment = Alignment(horizontal="right", vertical="center")

def header(ws, rng, color):
    for row in ws[rng]:
        for c in row:
            c.fill = PatternFill("solid", fgColor=FILL[color])
            c.font = Font(name=FONT, size=11, bold=True)
            c.alignment = Alignment(wrap_text=True, vertical="center", horizontal="center")
            c.border = BORDER

def table(ws, rng):
    for row in ws[rng]:
        for c in row: c.border = BORDER

def bold(ws, rng):
    for row in ws[rng]:
        for c in row: c.font = Font(name=FONT, size=11, bold=True)

def center(ws, rng):
    for row in ws[rng]:
        for c in row: c.alignment = CENTER

def fill(ws, rng, color):
    for row in ws[rng]:
        for c in row: c.fill = PatternFill("solid", fgColor=FILL[color])

# 1 الفكرة والقوانين
ws = sheet("الفكرة والقوانين", {"A": 24, "B": 95})
put(ws, 1, IDEA); title(ws, "A1", 18); ws["A2"].font = Font(name=FONT, size=12, italic=True, color="555555")
header(ws, "A4:B4", "teal"); table(ws, f"A4:B{len(IDEA)}"); bold(ws, f"A5:A{len(IDEA)}")
fill(ws, f"A19:A{len(IDEA)}", "lightblue")
ws.freeze_panes = "A5"

# 2 تسلسل الفتح
ws = sheet("تسلسل الفتح", {"A": 26, "B": 26, "C": 55, "D": 12, "E": 38, "F": 38})
put(ws, 1, SEQ); title(ws, "A1")
header(ws, "A3:F3", "teal"); table(ws, "A4:F13"); bold(ws, "A4:A13"); center(ws, "D4:D13"); bold(ws, "D4:D13")
for r in (7, 9, 11, 13): ws[f"A{r}"].fill = PatternFill("solid", fgColor=FILL["lightpurple"])
title(ws, "A15", 12); bold(ws, "A16:A21"); table(ws, "A16:B21")
for r in range(16, 22): ws.merge_cells(f"B{r}:F{r}")
ws.freeze_panes = "B4"

# 3 دليل العمدة
ws = sheet("دليل العمدة", {"A": 30, "B": 90})
put(ws, 1, GUIDE); title(ws, "A1")
header(ws, "A3:B3", "green"); table(ws, f"A3:B{len(GUIDE)}"); bold(ws, f"A4:A{len(GUIDE)}")

# 4 الجانب الإبداعي
ws = sheet("الجانب الإبداعي", {"A": 24, "B": 70, "C": 26, "D": 48})
put(ws, 1, CREATIVE); title(ws, "A1")
header(ws, "A3:D3", "purple"); table(ws, "A3:D14"); bold(ws, "A4:A14")
title(ws, "A16", 12); header(ws, "A17:D17", "orange"); table(ws, "A17:D22"); bold(ws, "A18:A22")

# 5 بنود الكسب
ws = sheet("بنود الكسب", {"A": 36, "B": 40, "C": 22, "D": 48, "E": 40})
put(ws, 1, EARN); title(ws, "A1")
header(ws, "A3:E3", "teal"); table(ws, "A3:E12"); center(ws, "B4:D12"); bold(ws, "C4:C12")
title(ws, "A14", 12); header(ws, "A15:E15", "green"); table(ws, "A15:E18"); bold(ws, "A16:A18")
for r in (20, 21): ws.merge_cells(f"B{r}:E{r}"); ws[f"A{r}"].font = Font(name=FONT, bold=True)

# 6 مباني الحي
ws = sheet("مباني الحي", {"A":22,"B":9,"C":9,"D":12,"E":8,"F":11,"G":19,"H":19,"I":19,"J":10,"K":10,"L":10,"M":10,"N":40,"O":46,"P":34})
ws["A1"] = f"مباني الحي — {len(HAY)} مبنى مترابطة بمنطق البناء الحقيقي: الماء والحجر ← المصانع ← الشبكات والطرق ← البيوت والمزارع ← سلاسل الطعام والمحلات ← المسجد والمدرسة والجامع"
title(ws, "A1")
ws["A2"] = "«باقي للبناء» يحسب المتطلبات الناقصة تلقائياً حين تُعلَّم «مبني؟». وعمود «ليش؟» يظهر للطالب بجانب كل مبنى في الموقع."
hdr = ["المبنى","الفئة","مبني؟","باقي للبناء","السعر","مدة البناء","متطلب ١","متطلب ٢","متطلب ٣","دخل يومي للحي","استهلاك كهرباء","نقاط المستوى","يُفتح في المستوى","يفتح لك","ليش هذي المتطلبات؟","ميزة خاصة"]
put(ws, 3, [hdr]); header(ws, "A3:P3", "orange")
first, last = 4, 3 + len(HAY)
rng = f"$A${first}:$A${last+16}"; crng = f"$C${first}:$C${last+16}"
def missing(col, r):
    return f'IFERROR(IF({col}{r}="",0,IF(INDEX({crng},MATCH({col}{r},{rng},0)),0,1)),0)'
for i, (n, cat, pr, tm, r1, r2, r3, inc, con, pts, lvl, why, perk) in enumerate(HAY):
    r = first + i
    vals = [n, cat, False, None, pr, tm, r1, r2, r3, inc, con, pts, lvl, None, why, perk or "—"]
    for j, v in enumerate(vals):
        if v is None: continue
        ws.cell(row=r, column=j+1, value=v)
    ws.cell(row=r, column=4, value=f'=IF(C{r},"مبني",{missing("G",r)}+{missing("H",r)}+{missing("I",r)})')
    ws.cell(row=r, column=14, value=f'=IFERROR(TEXTJOIN("، ",TRUE,FILTER($A${first}:$A${last},($G${first}:$G${last}=A{r})+($H${first}:$H${last}=A{r})+($I${first}:$I${last}=A{r}))),"—")')
    for c in range(1, 17):
        cell = ws.cell(row=r, column=c); cell.font = Font(name=FONT, size=11); cell.alignment = WRAP; cell.border = BORDER
center(ws, f"B{first}:F{last}"); center(ws, f"J{first}:M{last}")
bold(ws, f"A{first}:A{last}"); bold(ws, f"D{first}:D{last}"); bold(ws, f"M{first}:M{last}")
fill(ws, f"D{first}:D{last}", "lightgreen"); fill(ws, f"M{first}:M{last}", "lightblue"); fill(ws, f"P{first}:P{last}", "yellow")
dv = DataValidation(type="list", formula1='"TRUE,FALSE"', allow_blank=True); ws.add_data_validation(dv); dv.add(f"C{first}:C{last}")
sr = last + 2
ws[f"A{sr}"] = "كلفة الحي كاملاً"; ws[f"B{sr}"] = f"=SUM(E{first}:E{last})"
ws[f"A{sr+1}"] = "دخل الحي المكتمل يومياً"; ws[f"B{sr+1}"] = f"=SUM(J{first}:J{last})"
ws[f"A{sr+2}"] = "استهلاكه اليومي"; ws[f"B{sr+2}"] = f"=SUM(K{first}:K{last})"
ws[f"A{sr+3}"] = "نقاط المستوى من المباني"; ws[f"B{sr+3}"] = f"=SUM(L{first}:L{last})"
bold(ws, f"A{sr}:B{sr+3}")
ws.freeze_panes = "B4"

# 7 مباني المدينة
ws = sheet("مباني المدينة", {"A": 20, "B": 9, "C": 11, "D": 40, "E": 20, "F": 48, "G": 40, "H": 16})
ws["A1"] = f"مباني المدينة — {len(CITY)} مبنى تُبنى من صندوق المدينة بقرار أمين المدينة، ودخلها للمدينة كلها"; title(ws, "A1")
ws["A2"] = "«في ٥٠٪ من الأحياء» = لا يُبنى حتى يبني نصف عمد المدينة ذلك المبنى في أحيائهم، والموقع يعرض العدّاد تحته."
put(ws, 3, [["المبنى","السعر","مدة البناء","يتطلب قبله","دخل يومي","ليش هذي المتطلبات؟","ميزة خاصة","يُفتح في مرحلة المدينة"]]); header(ws, "A3:H3", "purple")
put(ws, 4, [list(c) for c in CITY]); cl = 3 + len(CITY)
table(ws, f"A4:H{cl}"); bold(ws, f"A4:A{cl}"); center(ws, f"B4:C{cl}"); center(ws, f"E4:E{cl}"); bold(ws, f"B4:B{cl}")
fill(ws, f"H4:H{cl}", "lightblue"); fill(ws, f"G4:G{cl}", "yellow")
for i, c in enumerate(CITY):
    if c[0] in ("شركة الكهرباء", "ساهر", "رسوم المواقف"): ws[f"A{4+i}"].fill = PatternFill("solid", fgColor=FILL["lightgreen"])
ws[f"A{cl+2}"] = "كلفة المدينة كاملة"; ws[f"B{cl+2}"] = f"=SUM(B4:B{cl})"; bold(ws, f"A{cl+2}:B{cl+2}")
put(ws, cl+3, CITY_NOTES)
for i in range(len(CITY_NOTES)):
    r = cl + 3 + i; ws.merge_cells(f"B{r}:H{r}"); ws[f"A{r}"].font = Font(name=FONT, bold=True); ws[f"B{r}"].alignment = WRAP
ws.freeze_panes = "B4"

# 8 مستويات الحي
ws = sheet("مستويات الحي", {"A": 3, "B": 26, "C": 30, "D": 16, "E": 12, "F": 50, "G": 18})
ws["B2"] = "مستويات الحي — كل إجراء يرفع نقاط الحي، والنقاط ترفعه إلى مستوى أعلى"; title(ws, "B2")
ws["B4"] = "مصادر نقاط المستوى — كل ما يفعله الطالب يرفع حيّه"; title(ws, "B4", 12)
put(ws, 5, LEVELS_SRC, col0=2); header(ws, "B5:E5", "teal"); table(ws, "B5:E11"); bold(ws, "B6:B11")
ws["B13"] = "مستويات الحي السبعة — يرتفع تلقائياً ولا ينزل أبداً"; title(ws, "B13", 12)
put(ws, 14, LEVELS, col0=2); header(ws, "B14:G14", "blue"); table(ws, "B14:G21"); center(ws, "B15:E21"); center(ws, "G15:G21"); bold(ws, "C15:C21")
put(ws, 23, LEVELS_NOTES, col0=2)
for r in (23, 24): ws.merge_cells(f"C{r}:G{r}"); ws[f"B{r}"].font = Font(name=FONT, bold=True)

# 9 ميزان الصعوبة
ws = sheet("ميزان الصعوبة", {"A": 34, "B": 22, "C": 18, "D": 22, "E": 34, "F": 52})
put(ws, 1, BALANCE); title(ws, "A1")
header(ws, "A3:F3", "teal"); table(ws, "A3:F6"); bold(ws, "A4:A6")
header(ws, "A8:C8", "orange"); table(ws, "A8:C11"); bold(ws, "A9:A11"); center(ws, "B9:C11")
header(ws, "A13:F13", "purple"); table(ws, "A13:F16"); bold(ws, "A14:A16"); center(ws, "B14:D16")
title(ws, "A18", 12)
for r in range(19, 25): ws.merge_cells(f"B{r}:F{r}"); ws[f"A{r}"].font = Font(name=FONT, bold=True); ws[f"B{r}"].alignment = WRAP; ws.row_dimensions[r].height = 34

# 10 الألقاب والتقييم
ws = sheet("الألقاب والتقييم", {"A": 3, "B": 28, "C": 32, "D": 40, "E": 42, "F": 42})
ws["B2"] = "الألقاب والتقييم — كل لقب يمنحه النظام تلقائياً، لا المعلم"; title(ws, "B2")
ws["B4"] = "الألقاب — تُمنح تلقائياً من النظام بلا قرار بشري"; title(ws, "B4", 12)
put(ws, 5, TITLES_TBL, col0=2); header(ws, "B5:F5", "blue"); table(ws, "B5:F9"); bold(ws, "B6:B9")
ws["B11"] = "التقييم الشخصي — ١٥٪ من النتيجة، رقم واحد متطوّر يضعه المعلم لا درجة أسبوعية مستقلة"; title(ws, "B11", 12)
put(ws, 12, PERSONAL, col0=2); header(ws, "B12:D12", "green"); table(ws, "B12:D16"); bold(ws, "B13:B16"); center(ws, "C13:C16")
ws["B17"] = "مجموع التقييم الشخصي"; ws["C17"] = "=SUM(C13:C16)"; ws["D17"] = "رقم واحد من ٢٠، يعدّله المعلم متى شاء ويُعلن مع سببه"; bold(ws, "B17:C17"); center(ws, "C17:C17")
ws["B19"] = "الجوائز في نهاية المسابقة"; title(ws, "B19", 12)
put(ws, 20, PRIZES, col0=2); header(ws, "B20:D20", "orange"); table(ws, "B20:D25"); bold(ws, "B21:B25")
put(ws, 27, [WHY_WEEKLY], col0=2); ws.merge_cells("C27:F27"); ws["B27"].font = Font(name=FONT, bold=True)

# 11 المساعدات والعروض

# 12 لوحة التحكم والإحصائيات
ws = sheet("لوحة التحكم والإحصائيات", {"A": 42, "B": 55, "C": 30, "D": 26})
put(ws, 1, ADMIN); title(ws, "A1")
for r in (3, 9, 18, 27): title(ws, f"A{r}", 12)
header(ws, "A4:C4", "blue"); table(ws, "A4:C7"); bold(ws, "A5:A7")
header(ws, "A10:B10", "teal"); table(ws, "A10:B16"); bold(ws, "A11:A16")
header(ws, "A19:B19", "teal"); table(ws, "A19:B25"); bold(ws, "A20:A25")
header(ws, "A28:D28", "purple"); table(ws, "A28:D37"); bold(ws, "D29:D37"); fill(ws, "D29:D37", "yellow")
ws.merge_cells("B39:D39"); ws["A39"].font = Font(name=FONT, bold=True)

# 13 سجل الطلاب
ws = sheet("سجل الطلاب", {"A": 34, "B": 14, "C": 13, "D": 16, "E": 18, "F": 14, "G": 16, "H": 16, "I": 18, "J": 16})
ws["A1"] = "سجل الطلاب — الخلايا الصفراء يرصدها المعلم (أو يسحبها الموقع تلقائياً)، والبقية تُحسب"; title(ws, "A1")
put(ws, 3, [["العمدة","المدينة","رصيد الدينار","مستوى الحي (نقاط)","مستوى بداية الأسبوع","تطوّر الأسبوع","عمدة الأسبوع","محوَّل للمدينة","التقييم الشخصي (٢٠)","النتيجة (١٠٠)"]])
header(ws, "A3:J3", "teal")
r = 4
for cityname, names in STUDENTS.items():
    for n in names:
        ws.cell(row=r, column=1, value=n); ws.cell(row=r, column=2, value=cityname)
        for c in (3, 4, 5, 8, 9): ws.cell(row=r, column=c, value=0)
        ws.cell(row=r, column=6, value=f"=D{r}-E{r}")
        ws.cell(row=r, column=7, value=f'=IF(AND(F{r}>0,F{r}=MAXIFS($F$4:$F$46,$B$4:$B$46,B{r})),"عمدة الأسبوع","")')
        ws.cell(row=r, column=10, value=f"=IFERROR(ROUND(D{r}/MAXIFS($D$4:$D$46,$B$4:$B$46,B{r})*85+I{r}/20*15,1),0)")
        r += 1
table(ws, "A3:J46"); center(ws, "B4:J46"); fill(ws, "C4:E46", "yellow"); fill(ws, "H4:I46", "yellow")
fill(ws, "G4:G46", "lightgreen"); bold(ws, "G4:G46"); bold(ws, "J4:J46")
ws.freeze_panes = "B4"

# 12 ترتيب المدن
ws = sheet("ترتيب المدن", {"A": 22, "B": 14, "C": 18, "D": 16, "E": 16, "F": 18, "G": 16, "H": 22})
ws["A1"] = "ترتيب المدن — يُحدَّث ويُعلن أمام الطلاب كل أسبوع"; title(ws, "A1")
put(ws, 3, [["المدينة","عدد الطلاب","مجموع نقاط المستوى","أعلى مستوى حي","متوسط المستوى","تحويلات الأحياء","رصيد الصندوق","أمين المدينة الحالي"]])
header(ws, "A3:H3", "magenta")
for i, c in enumerate(["أول متوسط", "ثاني متوسط", "ثالث متوسط"]):
    r = 4 + i; S = "'سجل الطلاب'"
    ws[f"A{r}"] = c
    ws[f"B{r}"] = f"=COUNTIF({S}!$B$4:$B$46,A{r})"
    ws[f"C{r}"] = f"=SUMIF({S}!$B$4:$B$46,A{r},{S}!$D$4:$D$46)"
    ws[f"D{r}"] = f"=MAXIFS({S}!$D$4:$D$46,{S}!$B$4:$B$46,A{r})"
    ws[f"E{r}"] = f"=IFERROR(ROUND(C{r}/B{r},0),0)"
    ws[f"F{r}"] = f"=SUMIF({S}!$B$4:$B$46,A{r},{S}!$E$4:$E$46)"
    ws[f"G{r}"] = 0
table(ws, "A3:H6"); center(ws, "B4:G6"); bold(ws, "A4:A6"); bold(ws, "E4:E6"); fill(ws, "G4:H6", "yellow")
put(ws, 9, CITY_RANK_NOTES)
for i in range(len(CITY_RANK_NOTES)):
    rr = 9 + i; ws.merge_cells(f"B{rr}:H{rr}"); ws[f"A{rr}"].font = Font(name=FONT, bold=True)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "مسابقة العمدة - النظام الكامل.xlsx")
os.makedirs(os.path.dirname(out), exist_ok=True)
# ===== أوراق الإضافات الجديدة =====
def autosheet(name, widths, data, color, top=1):
    ws = sheet(name, widths); ncol = len(widths); L = get_column_letter
    put(ws, top, data); title(ws, f"A{top}")
    i = 1
    while i < len(data):
        row = data[i]; r = top + i
        filled = [v is not None for v in row]
        if not any(filled): i += 1; continue
        if filled[0] and not any(filled[1:]):
            title(ws, f"A{r}", 12)
            # header row follows?
            if i+1 < len(data) and sum(v is not None for v in data[i+1]) >= 2 and all((isinstance(v,str) and len(v) <= 25) or v is None for v in data[i+1]):
                nxt = data[i+1]; last = max(j for j,v in enumerate(nxt) if v is not None)
                header(ws, f"A{r+1}:{L(last+1)}{r+1}", color)
                j = i + 2
                while j < len(data) and any(v is not None for v in data[j]) and not (data[j][0] is not None and not any(v is not None for v in data[j][1:])):
                    table(ws, f"A{top+j}:{L(last+1)}{top+j}"); ws[f"A{top+j}"].font = Font(name=FONT, size=11, bold=True)
                    lastfilled = max(k for k,v in enumerate(data[j]) if v is not None)
                    if lastfilled < last and lastfilled >= 1: ws.merge_cells(f"{L(lastfilled+1)}{top+j}:{L(last+1)}{top+j}")
                    j += 1
                i = j; continue
        if filled[0] and filled[1] and not any(filled[2:]) and ncol > 2:
            ws.merge_cells(f"B{r}:{L(ncol)}{r}"); ws[f"A{r}"].font = Font(name=FONT, size=11, bold=True); table(ws, f"A{r}:{L(ncol)}{r}"); ws.row_dimensions[r].height = 34
        i += 1
    return ws

ws = autosheet("المساعدات والعروض", {"A": 26, "B": 60, "C": 18, "D": 20, "E": 48}, HELPS, "green")
header(ws, "A3:E3", "green")
for r in range(4, 7): table(ws, f"A{r}:E{r}"); ws[f"A{r}"].font = Font(name=FONT, size=11, bold=True)
ws = autosheet("الانطلاقة", {"A": 26, "B": 64, "C": 30, "D": 44}, OPENING, "orange")
ws = autosheet("منطق الدخل", {"A": 34, "B": 30, "C": 55, "D": 42}, INCOME, "orange")
ws = autosheet("عالم الحي", {"A": 26, "B": 62, "C": 30, "D": 50}, LIFE, "green")
ws = autosheet("تصميم المدينة", {"A": 28, "B": 60, "C": 26, "D": 34}, DESIGN, "orange")
ws = autosheet("أمن المدينة", {"A": 26, "B": 60, "C": 30, "D": 44}, SECURITY, "magenta")
ws = autosheet("القيود وأوقات اللعب", {"A": 26, "B": 60, "C": 28, "D": 50}, LIMITS, "magenta")
header(ws, "A3:D3", "magenta")
for r in range(4, 12): table(ws, f"A{r}:D{r}"); ws[f"A{r}"].font = Font(name=FONT, size=11, bold=True)
ws = autosheet("المركز الإعلامي", {"A": 24, "B": 58, "C": 22, "D": 26, "E": 32}, MEDIA, "blue")
header(ws, "A3:E3", "blue")
_me = 4
while MEDIA[_me-1][0] is not None: _me += 1
for r in range(4, _me): table(ws, f"A{r}:E{r}"); ws[f"A{r}"].font = Font(name=FONT, size=11, bold=True)

# تحدي الكلمة
from quran_q import Q
_n = len(CHALLENGE); _bf = _n + 2; _bl = _bf + len(Q) - 1
_ch = [[(v.format(bank_first=_bf, bank_last=_bl) if isinstance(v, str) and "{bank_first}" in v else v) for v in row] for row in CHALLENGE]
ws = autosheet("تحدي الكلمة", {"A": 26, "B": 26, "C": 14, "D": 46, "E": 24, "F": 24}, _ch, "green")
for r in range(5, 10): center(ws, f"B{r}:B{r}"); ws[f"B{r}"].font = Font(name=FONT, size=11, bold=True)
fill(ws, "B9:B9", "yellow")
dvc = DataValidation(type="list", formula1='"مفعّل,موقوف"', allow_blank=False); ws.add_data_validation(dvc); dvc.add("B5")
put(ws, _bf - 1, [CHALLENGE_HDR]); header(ws, f"A{_bf-1}:F{_bf-1}", "green")
put(ws, _bf, [[i+1, w, sura, ok, x1, x2] for i, (w, sura, ok, x1, x2) in enumerate(Q)])
table(ws, f"A{_bf}:F{_bl}"); center(ws, f"A{_bf}:C{_bl}"); bold(ws, f"B{_bf}:B{_bl}"); fill(ws, f"D{_bf}:D{_bl}", "lightgreen")
for r in range(_bf, _bl+1): ws[f"B{r}"].font = Font(name=FONT, size=13, bold=True)
CH_DAY = "'تحدي الكلمة'!$B$9"; CH_N = "'تحدي الكلمة'!$B$8"; CH_ON = "'تحدي الكلمة'!$B$5"; CH_W = f"'تحدي الكلمة'!$B${_bf}:$B${_bl}"

# حسابات الطلاب
ws = sheet("حسابات العمد", {"A": 10, "B": 30, "C": 14, "D": 18, "E": 14, "F": 14, "G": 18, "H": 11, "I": 13, "J": 14, "K": 13, "L": 13, "M": 11, "N": 28, "O": 16})
ws["A1"] = "حسابات العمد — صورة من صفحة الحسابات في الموقع. الرمادي يملؤه الموقع تلقائياً، والأصفر يعدّله المعلم"; title(ws, "A1")
ws["A2"] = "كلمة المرور لا تُحفظ هنا أبداً: تُدار من الموقع (إعادة تعيين ← كلمة مؤقتة تُطبع على الصك)."
put(ws, 3, [ACCOUNTS_HDR + ["سؤال اليوم في التحدي", "رقم الطالب في نشيط"]]); header(ws, "A3:O3", "teal")
r = 4; grade = {"أول متوسط": 1, "ثاني متوسط": 2, "ثالث متوسط": 3}
for cityname, names in STUDENTS.items():
    for k, n in enumerate(names, 1):
        num = grade[cityname]*100 + k
        q = f"MOD(({r}-4)*2+{CH_DAY}-1,{CH_N})+1"
        put(ws, r, [[num, n, cityname, "مدينة " + cityname, f"omda{num}", "••••••", "لم يدخل بعد", 0, 0, "—", 0, 60, False, f'=IF({CH_ON}="مفعّل",{q}&" — "&INDEX({CH_W},{q}),"التحدي موقوف")']])
        r += 1
last = r - 1
table(ws, f"A4:O{last}"); fill(ws, f"O4:O{last}", "yellow"); center(ws, f"A4:A{last}"); center(ws, f"C4:N{last}"); fill(ws, f"N4:N{last}", "lightgreen"); bold(ws, f"B4:B{last}")
fill(ws, f"G4:K{last}", "lightpurple"); fill(ws, f"L4:M{last}", "yellow")
dv = DataValidation(type="list", formula1='"نشط,للمشاهدة فقط,موقوف,لم يدخل بعد"', allow_blank=True); ws.add_data_validation(dv); dv.add(f"G4:G{last}")
dv2 = DataValidation(type="list", formula1='"TRUE,FALSE"', allow_blank=True); ws.add_data_validation(dv2); dv2.add(f"M4:M{last}")
ws.freeze_panes = "C4"
r = last + 2
ws[f"A{r}"] = "ملخص"; title(ws, f"A{r}", 12)
put(ws, r+1, [["دخلوا اليوم", f'=COUNTIF(H4:H{last},">0")'], ["لم يدخلوا منذ أسبوع", f'=COUNTIF(I4:I{last},0)'], ["موقوفون", f'=COUNTIF(G4:G{last},"موقوف")'], ["صكوك محددة للطباعة", f"=COUNTIF(M4:M{last},TRUE)"]], col0=2)
bold(ws, f"B{r+1}:B{r+4}")
r = r + 6
ws[f"A{r}"] = "كيف تعمل الصفحة؟"; title(ws, f"A{r}", 12)
for i, (a, b) in enumerate(ACCOUNTS_NOTES):
    rr = r + 1 + i
    ws[f"A{rr}"] = a; ws[f"C{rr}"] = b
    ws.merge_cells(f"A{rr}:B{rr}"); ws.merge_cells(f"C{rr}:M{rr}")
    ws[f"A{rr}"].font = Font(name=FONT, size=11, bold=True); ws[f"A{rr}"].alignment = WRAP; ws[f"C{rr}"].alignment = WRAP; ws[f"C{rr}"].font = Font(name=FONT, size=11)
    ws.row_dimensions[rr].height = 34
    table(ws, f"A{rr}:M{rr}")

ws = autosheet("الرصيد اليدوي والإشعارات", {"A": 28, "B": 66, "C": 30, "D": 40}, MANUAL, "green")
ws = autosheet("الانتخابات", {"A": 26, "B": 62, "C": 26, "D": 30}, ELECTION, "purple")
ws = autosheet("الإعدادات", {"A": 36, "B": 40, "C": 34, "D": 32}, SETTINGS, "gray")
header(ws, "A3:D3", "gray")
_sl = 4
while SETTINGS[_sl-1][0] is not None: _sl += 1
for r in range(4, _sl): table(ws, f"A{r}:D{r}"); ws[f"A{r}"].font = Font(name=FONT, size=11, bold=True)
center(ws, f"B4:D{_sl-1}")
ws = autosheet("الربط مع نشيط", {"A": 26, "B": 46, "C": 46, "D": 36}, NASHEET, "teal")
ws = sheet("نموذج الصك", {"A": 26, "B": 50})
put(ws, 1, DEED); title(ws, "A1"); header(ws, "A3:B3", "orange"); table(ws, f"A3:B{len(DEED)}"); bold(ws, f"A4:A{len(DEED)}")

order = ["الفكرة والقوانين","الانطلاقة","تسلسل الفتح","دليل العمدة","الجانب الإبداعي","بنود الكسب","منطق الدخل","مباني الحي","مباني المدينة","عالم الحي","تصميم المدينة","أمن المدينة","مستويات الحي","ميزان الصعوبة","الألقاب والتقييم","المساعدات والعروض","لوحة التحكم والإحصائيات","الرصيد اليدوي والإشعارات","الإعدادات","الربط مع نشيط","الانتخابات","القيود وأوقات اللعب","المركز الإعلامي","تحدي الكلمة","سجل الطلاب","حسابات العمد","نموذج الصك","ترتيب المدن"]
wb._sheets = [wb[n] for n in order]
wb.save(out); print(out)
