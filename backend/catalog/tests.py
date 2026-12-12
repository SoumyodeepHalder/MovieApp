from unittest.mock import Mock, patch

import requests
from django.core.cache import cache
from django.test import SimpleTestCase, override_settings


def reply(payload, status=200):
    return Mock(status_code=status, ok=status < 400, json=Mock(return_value=payload))


@override_settings(TMDB_READ_TOKEN="token", TMDB_API_KEY="secret-key", TMDB_REGION="IN")
class ApiTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    @patch("catalog.tmdb.requests.get")
    def test_search_drops_people_and_adult_titles(self, get):
        get.return_value = reply({"total_pages": 1, "results": [
            {"id": 1, "media_type": "movie", "title": "A", "release_date": "2024-02-01"},
            {"id": 2, "media_type": "person", "name": "B"},
            {"id": 3, "media_type": "movie", "title": "C", "adult": True},
        ]})
        results = self.client.get("/api/search/?q=a").json()["results"]
        self.assertEqual([r["id"] for r in results], [1])
        self.assertEqual(results[0]["year"], "2024")

    @patch("catalog.tmdb.requests.get")
    def test_browse_by_provider_uses_region_and_ignores_bad_input(self, get):
        get.return_value = reply({"total_pages": 900, "results": []})
        body = self.client.get("/api/browse/tv/?provider=8&sort=junk&page=abc").json()
        params = get.call_args.kwargs["params"]
        self.assertEqual(params["watch_region"], "IN")
        self.assertEqual(params["sort_by"], "popularity.desc")
        self.assertEqual(params["page"], 1)
        self.assertEqual(body["total_pages"], 500)

    @patch("catalog.tmdb.requests.get")
    def test_title_picks_official_trailer_and_regional_providers(self, get):
        get.return_value = reply({
            "id": 5, "title": "X",
            "videos": {"results": [
                {"site": "YouTube", "type": "Teaser", "key": "teaser", "official": True},
                {"site": "YouTube", "type": "Trailer", "key": "trailer", "official": True},
            ]},
            "watch/providers": {"results": {"IN": {"flatrate": [
                {"provider_id": 8, "provider_name": "Netflix"}]}}},
        })
        body = self.client.get("/api/title/movie/5/").json()
        self.assertEqual(body["trailer"], "trailer")
        self.assertEqual(body["watch"]["flatrate"][0]["name"], "Netflix")

    @patch("catalog.tmdb.requests.get")
    def test_responses_are_cached(self, get):
        get.return_value = reply({"genres": []})
        self.client.get("/api/genres/movie/")
        self.client.get("/api/genres/movie/")
        self.assertEqual(get.call_count, 1)

    @patch("catalog.tmdb.requests.get")
    def test_network_error_does_not_leak_credentials(self, get):
        get.side_effect = requests.ConnectionError("url?api_key=secret-key")
        response = self.client.get("/api/home/")
        self.assertEqual(response.status_code, 502)
        self.assertNotIn("secret-key", response.content.decode())

    @patch("catalog.tmdb.requests.get")
    def test_not_found_passes_through(self, get):
        get.return_value = reply({}, 404)
        self.assertEqual(self.client.get("/api/title/movie/1/").status_code, 404)

    def test_unknown_media_type_and_post_are_rejected(self):
        self.assertEqual(self.client.get("/api/browse/person/").status_code, 404)
        self.assertEqual(self.client.post("/api/home/").status_code, 405)
