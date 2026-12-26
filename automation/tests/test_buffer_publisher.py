"""Tests unitarios para BufferPublisher (GraphQL + tus upload: X hilo, TikTok e Instagram Reels)."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from typing import Any

from automation.buffer_publisher import (
    BUFFER_GRAPHQL_URL,
    BUFFER_UPLOAD_URL,
    BufferPublisher,
    build_profile_url,
    build_x_thread_texts,
)


class _FakeResp:
    def __init__(self, status_code: int, payload: dict[str, Any], headers: dict[str, str] | None = None) -> None:
        self.status_code = status_code
        self._payload = payload
        self.headers = headers or {}
        self.text = str(payload)

    def json(self) -> dict[str, Any]:
        return self._payload


class _FakeHttpSession:
    def __init__(self) -> None:
        self.upload_calls: list[dict[str, Any]] = []
        self.graphql_calls: list[dict[str, Any]] = []
        self._post_counter = 0

    def post(self, url: str, *, headers: dict[str, str] | None = None, json: dict[str, Any] | None = None, data: Any = None, timeout: int = 60) -> _FakeResp:
        if url == BUFFER_UPLOAD_URL:
            self.upload_calls.append({"headers": headers or {}, "size": len(data or b"")})
            return _FakeResp(201, {"id": "asset_video_001", "status": "ready", "type": "video"})

        if url == BUFFER_GRAPHQL_URL:
            query = str((json or {}).get("query") or "")
            variables = (json or {}).get("variables") or {}
            self.graphql_calls.append({"query": query, "variables": variables})
            if "GetOrganizations" in query:
                return _FakeResp(200, {"data": {"account": {"organizations": [{"id": "org_123", "name": "VotoClaro"}]}}})
            if "GetChannels" in query:
                return _FakeResp(
                    200,
                    {
                        "data": {
                            "channels": [
                                {"id": "ch_x", "name": "aquienvoto_ar", "displayName": "X", "service": "twitter", "isQueuePaused": False},
                                {"id": "ch_tt", "name": "aquienvoto.ar", "displayName": "TikTok", "service": "tiktok", "isQueuePaused": False},
                                {"id": "ch_ig", "name": "aquienvoto.ar", "displayName": "Instagram", "service": "instagram", "isQueuePaused": False},
                            ]
                        }
                    },
                )
            if "CreatePost" in query:
                self._post_counter += 1
                return _FakeResp(
                    200,
                    {
                        "data": {
                            "createPost": {
                                "post": {
                                    "id": f"buf_post_{self._post_counter}",
                                    "status": "scheduled",
                                    "dueAt": "2026-12-27T15:00:00.000Z",
                                }
                            }
                        }
                    },
                )
        raise AssertionError(f"Unexpected POST url={url}")


class TestBufferPublisher(unittest.TestCase):
    def test_x_thread_keeps_link_only_in_reply(self) -> None:
        profile_url = build_profile_url("https://aquienvoto.com.ar/", "javier-milei")
        post1, post2 = build_x_thread_texts(
            personaje_nombre="Javier Milei",
            titulo="Superávit fiscal vs. consumo #Shorts",
            quote="El equilibrio fiscal es innegociable.",
            profile_url=profile_url,
            tags=["Economia", "Shorts", "Argentina"],
        )
        self.assertNotIn("http", post1)
        self.assertNotIn("#Shorts", post1)
        self.assertLessEqual(len(post1), 280)
        self.assertIn("https://aquienvoto.com.ar/perfiles/javier-milei", post2)
        self.assertLessEqual(len(post2), 280)

    def test_publishes_x_thread_tiktok_and_instagram_reusing_single_upload(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            short_mp4 = Path(tmp) / "clip_short.mp4"
            short_mp4.write_bytes(b"FAKE_SHORT_MP4_BYTES")
            landscape_mp4 = Path(tmp) / "clip.mp4"
            landscape_mp4.write_bytes(b"FAKE_16X9_MP4_BYTES")

            fake_http = _FakeHttpSession()
            pub = BufferPublisher("buf_key_test", share_mode="addToQueue", session=fake_http)

            results = pub.publish_to_connected_channels(
                short_mp4=short_mp4,
                landscape_mp4=landscape_mp4,
                personaje_nombre="Javier Milei",
                politician_id="javier-milei",
                titulo="Superávit fiscal vs. caída del consumo",
                quote="El déficit cero es la base del programa.",
                site_url="https://aquienvoto.com.ar/",
                tags=["Economia", "Argentina"],
            )

            # Solo 1 subida tus: el mismo asset_id se reutiliza en X, TikTok e Instagram
            self.assertEqual(len(fake_http.upload_calls), 1)
            self.assertEqual(set(results.keys()), {"twitter", "tiktok", "instagram"})
            self.assertEqual(results["twitter"]["post_id"], "buf_post_1")
            self.assertEqual(results["tiktok"]["post_id"], "buf_post_2")
            self.assertEqual(results["instagram"]["post_id"], "buf_post_3")

            create_inputs = [
                c["variables"]["input"]
                for c in fake_http.graphql_calls
                if "CreatePost" in c["query"]
            ]
            self.assertEqual(len(create_inputs), 3)

            # X: hilo de 2 posts con video en Post 1 y link en Post 2
            x_input = create_inputs[0]
            self.assertEqual(x_input["channelId"], "ch_x")
            thread = x_input["metadata"]["twitter"]["thread"]
            self.assertEqual(len(thread), 2)
            self.assertEqual(thread[0]["text"], x_input["text"])
            self.assertEqual(thread[0]["assets"][0]["video"]["id"], "asset_video_001")
            self.assertNotIn("http", thread[0]["text"])
            self.assertIn("https://aquienvoto.com.ar/perfiles/javier-milei", thread[1]["text"])

            # TikTok: video 9:16 con thumbnailOffset
            tt_input = create_inputs[1]
            self.assertEqual(tt_input["channelId"], "ch_tt")
            self.assertEqual(tt_input["assets"][0]["video"]["id"], "asset_video_001")
            self.assertEqual(tt_input["assets"][0]["video"]["metadata"]["thumbnailOffset"], 2000)

            # Instagram: Reel + primer comentario con fuentes
            ig_input = create_inputs[2]
            self.assertEqual(ig_input["channelId"], "ch_ig")
            self.assertEqual(ig_input["metadata"]["instagram"]["type"], "reel")
            self.assertTrue(ig_input["metadata"]["instagram"]["shouldShareToFeed"])
            self.assertIn("https://aquienvoto.com.ar/perfiles/javier-milei", ig_input["metadata"]["instagram"]["firstComment"])


if __name__ == "__main__":
    unittest.main()
