#!/usr/bin/env python3
"""Import the latest three Instagram posts with Meta Business Discovery."""
import argparse
import base64
from datetime import datetime
import html
import json
import os
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


def request(url, data=None, headers=None):
    if urlsplit(url).scheme != "https":
        raise ValueError("Expected an HTTPS URL.")
    with urlopen(Request(url, data=data, headers=headers or {}), timeout=60) as response:
        return response.read(), response.headers.get_content_type()


def latest(args):
    fields = (
        f"business_discovery.username({args.username})"
        "{media.limit(3){id,caption,media_type,media_url,timestamp,permalink,"
        "children{id,media_type,media_url}}}"
    )
    query = urlencode({"fields": fields, "access_token": os.environ["META_ACCESS_TOKEN"]})
    data, _ = request(f"https://graph.facebook.com/{args.api_version}/{args.account_id}?{query}")
    return json.loads(data)["business_discovery"]["media"].get("data", [])


def upload(path, name, data, private_key):
    # ImageKit Upload v1 supports base64 file data in a multipart field.
    import uuid

    boundary = uuid.uuid4().hex
    fields = {
        "file": base64.b64encode(data).decode("ascii"),
        "fileName": name,
        "folder": path,
        "useUniqueFileName": "false",
        "overwriteFile": "false",
    }
    body = "".join(
        f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'
        for key, value in fields.items()
    ) + f"--{boundary}--\r\n"
    credential = base64.b64encode(f"{private_key}:".encode()).decode("ascii")
    result, _ = request("https://upload.imagekit.io/api/v1/files/upload", body.encode(), {
        "Authorization": f"Basic {credential}",
        "Content-Type": f"multipart/form-data; boundary={boundary}",
    })
    if json.loads(result).get("filePath") != f"{path}/{name}":
        raise ValueError(f"ImageKit returned an unexpected path for {name}.")


def import_post(post, args):
    post_id = post["id"]
    if not re.fullmatch(r"[0-9]+", post_id):
        raise ValueError("Unexpected Instagram post ID.")
    if any((ROOT / "_posts").glob(f"*-instagram-{post_id}.md")):
        print(f"Already imported {post_id}")
        return
    if post["media_type"] == "IMAGE":
        images = [post]
    elif post["media_type"] == "CAROUSEL_ALBUM":
        images = [child for child in post["children"]["data"] if child["media_type"] == "IMAGE"]
        if len(images) != len(post["children"]["data"]):
            print(f"Skipping video slides in {post_id}")
        if post["children"].get("paging", {}).get("next"):
            raise ValueError("Instagram returned a partial carousel.")
    else:
        images = []
    if not images:
        print(f"Skipping {post_id} because it has no image slides")
        return

    date = datetime.fromisoformat(post["timestamp"])
    caption = post.get("caption", "")
    title = next((line.strip() for line in caption.splitlines() if line.strip()), "Instagram photo post")
    media = []
    for index, image in enumerate(images, start=1):
        data, content_type = request(image["media_url"])
        extension = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}.get(content_type)
        if not extension:
            raise ValueError(f"Unsupported image type {content_type}.")
        name = f"instagram-{post_id}-{index}{extension}"
        if args.imagekit:
            upload(args.imagekit_folder.rstrip("/") + "/photos", name, data,
                   os.environ["IMAGEKIT_PRIVATE_KEY"])
        else:
            local = ROOT / "assets" / "photos" / name
            local.parent.mkdir(parents=True, exist_ok=True)
            local.write_bytes(data)
        media.append({"src": f"/assets/photos/{name}", "alt": ""})

    # JSON values are valid YAML front matter. Quote the caption as literal HTML
    # so markup and Liquid tags in an Instagram caption cannot run in Jekyll.
    metadata = {
        "title": title[:100],
        "date": date.isoformat(),
        "section": args.section,
        "summary": caption,
        "instagram_url": post["permalink"],
        "photos": media,
    }
    front_matter = "\n".join(f"{key}: {json.dumps(value, ensure_ascii=False)}"
                              for key, value in metadata.items())
    quoted = html.escape(caption).replace("{", "&#123;").replace("}", "&#125;")
    body = "<p>" + quoted.replace("\n", "<br>\n") + "</p>\n" if caption else ""
    target = ROOT / "_posts" / f"{date.date()}-instagram-{post_id}.md"
    with target.open("x", encoding="utf-8") as file:
        file.write(f"---\n{front_matter}\n---\n\n{body}")
    print(target.relative_to(ROOT))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("username", help="Instagram professional account username")
    parser.add_argument("--account-id", required=True, help="Your connected Instagram account ID")
    parser.add_argument("--api-version", required=True, help="Graph API version enabled for your app")
    parser.add_argument("--section", default="journal")
    parser.add_argument("--imagekit", action="store_true", help="Upload images to ImageKit")
    parser.add_argument("--imagekit-folder", default="/afterlight")
    args = parser.parse_args()
    args.username = args.username.removeprefix("@")
    if not (re.fullmatch(r"[a-zA-Z0-9_.]+", args.username)
            and re.fullmatch(r"[0-9]+", args.account_id)
            and re.fullmatch(r"v[0-9]+\.[0-9]+", args.api_version)):
        parser.error("Use a username, numeric account ID, and a version formatted as vNN.N.")
    try:
        for post in latest(args)[:3]:
            import_post(post, args)
    except HTTPError as error:
        # Never print the request URL because it can contain the Meta token.
        explanation = " Rate limit reached." if error.code == 429 else ""
        sys.exit(f"Import stopped after HTTP {error.code}.{explanation}")
    except (URLError, OSError, ValueError, KeyError) as error:
        sys.exit(f"Import stopped: {error}")


if __name__ == "__main__":
    main()
