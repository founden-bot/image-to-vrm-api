# image-to-vrm-api

**Turn one picture into a rigged VRM avatar from your own app.** The avatar has a full skeleton, blinks, and moves its mouth, so lip sync works at once. You get VRM 0.x and VRM 1.0, and FBX, PMX and GLB of the same character.

![The drawing on the left, the avatar made from it in the small app of this repository on the right](examples/picture-to-avatar.jpg)

This repository holds three small examples for the [Almighty image to VRM API](https://almighty.you/image-to-vrm-api):

| File | What it does |
| --- | --- |
| [`demo/`](demo) | A web page with three-vrm: shows an avatar, moves its mouth with your microphone, orders one from a picture and swaps it in |
| [`order.mjs`](order.mjs) | The same order from a terminal, Node 20 or newer, nothing to install |
| [`order.py`](order.py) | The same in Python 3.9 or newer, nothing to install |

[日本語の説明](#日本語)

## Who pays

Please read this first, because it decides whether the API fits your app.

- **You pay nothing and need no key.** Your user opens a link, sees the avatar move in 3D, and pays $5 only if they keep it (in their own currency). If they do not keep it, they pay nothing.
- **So a person looks at each avatar.** It cannot work through a list by itself at night.
- The code here is MIT. The service that makes the avatar is Almighty's and is not in this repository.

## Try the web page

```bash
git clone https://github.com/founden-bot/image-to-vrm-api
cd image-to-vrm-api
python3 -m http.server 8000 --directory demo
```

Open <http://localhost:8000>. It starts with a finished avatar, so the display and the lip sync can be tested without ordering anything.

## Order from a terminal

```bash
node order.mjs examples/singer.png --name Aria
# or
python3 order.py examples/singer.png --name Aria
```

It prints a link. Open it, look at the avatar, and decide. Once it is kept, the files land in `avatar/`.

Options: `--description "..."` (with or without a picture), `--made-for vrm`, `--language ja` (the language of the page your user opens), `--out folder`.

## The two requests

```bash
curl -X POST https://almighty.you/api/v1/characters \
  -F picture=@examples/singer.png \
  -F name=Aria \
  -F made_for=vrm
```

The answer holds `open_url` (the link for your user) and `status_url` (for your app). Read `status_url` every 15 seconds or so. Its `status` ends at one of these:

| `status` | Meaning |
| --- | --- |
| `ready` | Kept and paid. `files` lists every file with its own download address |
| `let_go` | Your user did not keep it and paid nothing |
| `refunded` | The avatar could not be made and the money went back |
| `expired` | Nobody opened the link in time |

Every field is in the [OpenAPI file](https://almighty.you/openapi.json). Requests are accepted from any website, so it works from the browser too.

## Which file to load

- **VRM 1.0** for three-vrm and new UniVRM projects.
- **VRM 0.x** for VSeeFace, which does not read 1.0.
- three-vrm turns a 0.x avatar with its back to you. `VRMUtils.rotateVRM0(vrm)` fixes that, and it does nothing to a 1.0 file.
- In a 0.x avatar the arms swing the other way around the same axis. `demo/app.js` reads `vrm.meta.metaVersion` to lower them on the right side.

## What it does not do

- It makes one standing character with two arms and two legs. Animals and vehicles do not get a VRM.
- The picture is a PNG, JPG or WebP of up to 2.5 MB.
- It is no dressing room: there is no editor with hair and clothes to pick from.
- Links and files do not wait forever. Copy the files to your own storage once they are ready.

## You already have a GLB or FBX?

Then you do not need this API. [fbx-to-vrm](https://github.com/founden-bot/fbx-to-vrm) is a free, open-source program that turns a rigged FBX or GLB into a VRM with one command, and the [converter page](https://almighty.you/glb-to-vrm) does it in the browser.

## 日本語

**画像1枚から、まばたきと口パクつきのVRMアバターを作るAPIのサンプルです。** VRM 0.xと1.0のほか、同じキャラクターのFBX・PMX・GLBも受け取れます。

- **開発者の負担はなく、APIキーも不要です。** ユーザーがリンクを開き、3Dで動くアバターを見て、気に入ったときだけ支払います。残さなければ0円です。
- そのため、リストを無人でまとめて処理することはできません。
- `demo/`はthree-vrmを使った小さなWebページです。アバターの表示、マイクでのリップシンク、画像からの注文、できたアバターへの入れ替えまで入っています。
- 注文に`language=ja`を付けると、ユーザーに見せるページが日本語になります。

くわしい説明：[画像からVRMを作るAPI](https://almighty.you/ja/image-to-vrm-api)

## Licence

The code is MIT. The sample avatar and the drawing are Almighty's own and free to use, also in paid work, with credit to Almighty.
