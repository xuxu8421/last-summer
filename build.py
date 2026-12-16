"""Pack the playable story into one local HTML file with no external dependencies."""
import base64
import json
from pathlib import Path
import re
import wave

ROOT = Path(__file__).resolve().parent


def load(path):
    return (ROOT / path).read_text(encoding="utf-8")


def uri(path, mime):
    payload = base64.b64encode((ROOT / path).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{payload}"


def assets():
    lines, audio = {}, {}
    for row in load("dialog.txt").splitlines():
        key, speaker, en, zh = row.split("|")
        if not re.fullmatch(r"[a-z][0-9]+", key) or key in lines or not all([speaker, en, zh]):
            raise ValueError(f"Bad or duplicate cue: {key}")
        lines[key] = [speaker, en, zh]
        wav = f"audio/{key}.wav"
        with wave.open(str(ROOT / wav)) as f:
            if not f.getnframes():
                raise ValueError(f"Empty cue: {key}")
        audio[key] = uri(wav, "audio/wav")
    images = {k: uri(f"art/{k}.png", "image/png") for k in ["cover", "cast", "shots"]}
    return dict(**images, lines=lines, audio=audio)


if __name__ == "__main__":
    data = json.dumps(assets(), ensure_ascii=False, separators=(",", ":"))
    js = "const media=" + data + ";\n" + load("story.js") + "\n" + load("game.js")
    html = load("index.html").replace("/* STYLE */", load("style.css"))
    html = html.replace("/* GAME */", js.replace("</script", r"<\/script"))
    output = ROOT / "dist/index.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(html, encoding="utf-8")
    print(f"Built {output.name} ({output.stat().st_size:,} bytes)")
