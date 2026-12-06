# يبني site/index.html من القالب بحقن الشعار
import pathlib
d = pathlib.Path(__file__).parent / "site"
tpl = (d / "index.tpl.html").read_text(encoding="utf-8")
mark = (d / "mark.svg.txt").read_text(encoding="utf-8")
html = tpl.replace("%MARK%", mark)
(d / "index.html").write_text(html, encoding="utf-8")
# نسخة المعلمين: نفس الموقع، تبدأ من أول البناء والمستخدم عمدة وأمين معاً (تُنشر صفحةً مستقلة باسم index.html)
(d / "teacher.html").write_text(html.replace('<script src="data.js"></script>', '<script>window.OMDA_MODE="teacher"</script><script src="data.js"></script>', 1).replace("<title>", "<title>نسخة المعلمين — ", 1), encoding="utf-8")
print("built site/index.html + site/teacher.html")
