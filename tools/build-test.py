"""Туршилтын хуулбар үүсгэнэ: python tools/build-test.py <эх index.html> <гаралт test/index.html>

Туршилтын хуудас /test/ хавтсанд байрлах тул зураг, бичлэг зэрэг файлуудыг
"../" замаар үндсэн хавтаснаас авна. Туршилтын горим (хадгалахгүй) нь
index.html дотроо /test/ хаягийг таньж автоматаар асна.
"""
import json
import os
import re
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")

ASSETS = r"(intro\d?\.(?:mp4|m4a)|logo\.png|emblem\.webp|flag-mn\.svg|icon-[a-z0-9]+\.png|zagvar-[a-z-]+\.docx)"


def main(src, out):
    s = open(src, encoding="utf-8").read()
    s, n1 = re.subn(r'(["\'])(?:\./)?' + ASSETS, r"\1../\2", s)
    s, n2 = re.subn(r"url\((?:\./)?" + ASSETS, r"url(../\1", s)
    if "SGA_TEST" not in s:
        sys.exit("Алдаа: эх файлд туршилтын горим (SGA_TEST) алга")
    open(out, "w", encoding="utf-8", newline="").write(s)
    if os.path.basename(out) == "index.html":  # утсанд мэдэгдэл турших хэсэг: test/ дотроо тусдаа sw.js, manifest.json
        root, d = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."), os.path.dirname(out) or "."
        shutil.copyfile(os.path.join(root, "sw.js"), os.path.join(d, "sw.js"))
        m = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
        m["name"] = m["short_name"] = "ШГА ТУРШИЛТ"
        for i in m["icons"]:
            i["src"] = "../" + i["src"]
        json.dump(m, open(os.path.join(d, "manifest.json"), "w", encoding="utf-8", newline=""), ensure_ascii=False, indent=2)
    print(f"OK: {out} ({n1 + n2} файлын зам засав)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
