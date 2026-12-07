"""Туршилтын хуулбар үүсгэнэ: python tools/build-test.py <эх index.html> <гаралт test/index.html>

Туршилтын хуудас /test/ хавтсанд байрлах тул зураг, бичлэг зэрэг файлуудыг
"../" замаар үндсэн хавтаснаас авна. Туршилтын горим (хадгалахгүй) нь
index.html дотроо /test/ хаягийг таньж автоматаар асна.
"""
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

ASSETS = r"(intro\d?\.(?:mp4|m4a)|logo\.png|emblem\.webp|flag-mn\.svg|icon-[a-z0-9]+\.png|manifest\.json|zagvar-[a-z-]+\.docx)"


def main(src, out):
    s = open(src, encoding="utf-8").read()
    s, n1 = re.subn(r'(["\'])(?:\./)?' + ASSETS, r"\1../\2", s)
    s, n2 = re.subn(r"url\((?:\./)?" + ASSETS, r"url(../\1", s)
    if "SGA_TEST" not in s:
        sys.exit("Алдаа: эх файлд туршилтын горим (SGA_TEST) алга")
    open(out, "w", encoding="utf-8", newline="").write(s)
    print(f"OK: {out} ({n1 + n2} файлын зам засав)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
