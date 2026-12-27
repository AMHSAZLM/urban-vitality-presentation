"""合并发布：Python 3.13 + Node.js；相对本脚本定位，不向 01 / 02 写入任何文件。"""
from pathlib import Path
import base64
import gzip
import json
import re
import shutil
import subprocess

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
DATA = ROOT / 'assets/deck-data.json.gz'
IMAGES = ROOT / 'assets/photos'
OUT = ROOT / 'dist/index.html'


def encode(raw):
    return base64.b64encode(raw).decode('ascii')


def build():
    shell = (SRC / 'shell.html').read_text('utf8')
    app = (SRC / 'app.js').read_text('utf8')
    for tag in ('__APP__', '__IMAGES__', '__DATA__'):
        if shell.count(tag) != 1:
            raise ValueError('模板占位符必须唯一：' + tag)
    files = sorted(IMAGES.glob('*.jpg'))
    slots = sorted(re.findall(r'data-photo="([^"]+)"', shell))
    if len(files) != 20 or slots != [f.name for f in files]:
        raise ValueError('照片与图位未一一对应')
    images = {}
    for f in files:
        jpg = f.read_bytes()
        if not jpg.startswith(b'\xff\xd8\xff') or b'\xff\xd9' not in jpg:
            raise ValueError(f.name)
        images[f.name] = 'data:image/jpeg;base64,' + encode(jpg)
    if re.findall(r'class="slide pre-slide" id="(pre\d+)"', shell) != [f'pre{i:02}' for i in range(1,11)]:
        raise ValueError('前置页顺序错误')
    template = shell.replace('__APP__', app)
    if (re.search(r'https?://|@import\b|url\(\s*[^#]|\bfetch\s*\(|\bXMLHttpRequest\b|//cdn\.', template, re.I)
            or re.search(r'\b(?:src|href|poster)\s*=\s*["\'](?!#|data:)', shell, re.I)):
        raise ValueError('存在外部资源引用')
    node = shutil.which('node') or shutil.which('node.exe')
    if not node:
        raise RuntimeError('PATH 中找不到 Node.js')
    subprocess.run([node, '--check', str(SRC / 'app.js')], check=True)
    full_js = template.rsplit('<script>', 1)[1].split('</script>', 1)[0]
    subprocess.run([node, '--check', '-'], input=full_js.encode('utf8'), check=True)
    compressed = DATA.read_bytes()
    raw = gzip.decompress(compressed)
    figures = json.loads(raw)['figures']
    if not figures or not all(src.startswith('data:image/') for src in figures.values()):
        raise ValueError('研究原图必须全部内联')
    text = template.replace('__DATA__', encode(compressed)).replace('__IMAGES__', json.dumps(images,ensure_ascii=False))
    if any(tag in text for tag in ('__DATA__', '__IMAGES__', '__APP__')):
        raise ValueError('未替换的占位符')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix('.html.tmp')
    tmp.write_bytes(text.encode('utf8'))
    tmp.replace(OUT)
    print(f'node --check x2 OK | JPG {len(images)}/20 | figures {len(figures)} | data {len(raw)} -> gzip {len(compressed)} | external 0')
    print(OUT, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
