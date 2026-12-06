# يبني site/index.html من القالب بحقن الشعار
import pathlib
d = pathlib.Path(__file__).parent / "site"
tpl = (d / "index.tpl.html").read_text(encoding="utf-8")
mark = (d / "mark.svg.txt").read_text(encoding="utf-8")
(d / "index.html").write_text(tpl.replace("%MARK%", mark), encoding="utf-8")
print("built site/index.html")
