#!/usr/bin/env python3
"""Orders a VRM avatar from a picture (or a description) and downloads the files once its owner keeps it.

Python 3.9 or newer, nothing to install:  python3 order.py drawing.png --name Kit
"""
import argparse
import json
import mimetypes
import os
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

API = os.environ.get("ALMIGHTY_API", "https://almighty.you/api/v1/characters")
EVERY_SECONDS = float(os.environ.get("POLL_SECONDS", "15"))
AGENT = {"User-Agent": "image-to-vrm-api-example"}


def multipart(fields, picture):
    edge = uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(f'--{edge}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    if picture:
        kind = mimetypes.guess_type(picture.name)[0] or "application/octet-stream"
        head = f'--{edge}\r\nContent-Disposition: form-data; name="picture"; filename="picture"\r\nContent-Type: {kind}\r\n\r\n'
        parts.append(head.encode() + picture.read_bytes() + b"\r\n")
    parts.append(f"--{edge}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={edge}"


def ask(url, data=None, kind=None):
    request = urllib.request.Request(url, data=data, headers={**AGENT, **({"Content-Type": kind} if kind else {})})
    try:
        with urllib.request.urlopen(request, timeout=60) as answer:
            return json.load(answer)
    except urllib.error.HTTPError as error:
        raise SystemExit(json.load(error).get("error", str(error)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("picture", nargs="?", type=Path)
    parser.add_argument("--name", default="")
    parser.add_argument("--description", default="")
    parser.add_argument("--made-for", default="vrm")
    parser.add_argument("--language", default="en")
    parser.add_argument("--out", type=Path, default=Path("avatar"))
    args = parser.parse_args()
    if not args.picture and not args.description:
        parser.error("give a picture or a --description")

    fields = {"name": args.name, "description": args.description, "made_for": args.made_for, "language": args.language}
    order = ask(API, *multipart({key: value for key, value in fields.items() if value}, args.picture))
    print(f"Open this link, look at the avatar and decide:\n\n  {order['open_url']}\n")

    said = ""
    while True:
        now = ask(order["status_url"])
        if now["status"] != said:
            said = now["status"]
            print(said.replace("_", " "))
        if said == "ready":
            args.out.mkdir(parents=True, exist_ok=True)
            for file in now["files"]:
                # The name comes from the internet, so only its last part is used.
                to = args.out / Path(file["name"]).name
                with urllib.request.urlopen(urllib.request.Request(file["url"], headers=AGENT), timeout=300) as got:
                    to.write_bytes(got.read())
                print(f"  {to}  ({file['about']})")
            return
        if said in ("let_go", "refunded", "expired"):
            raise SystemExit(now["message"])
        time.sleep(EVERY_SECONDS)


if __name__ == "__main__":
    main()
