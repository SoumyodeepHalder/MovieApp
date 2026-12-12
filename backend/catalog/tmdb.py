"""Small TMDB client. The API credentials never leave the server."""
import hashlib
import json

import requests
from django.conf import settings
from django.core.cache import cache


class TMDBError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status


def get(path, **params):
    params = {k: v for k, v in params.items() if v not in (None, "")}
    raw = json.dumps([path, params], sort_keys=True)
    key = "tmdb:" + hashlib.sha256(raw.encode()).hexdigest()
    cached = cache.get(key)
    if cached is not None:
        return cached

    headers = {"Accept": "application/json"}
    query = dict(params)
    if settings.TMDB_READ_TOKEN:
        headers["Authorization"] = f"Bearer {settings.TMDB_READ_TOKEN}"
    elif settings.TMDB_API_KEY:
        query["api_key"] = settings.TMDB_API_KEY
    else:
        raise TMDBError("TMDB credentials are missing. Add them to backend/.env.", 500)

    try:
        response = requests.get(
            f"{settings.TMDB_BASE_URL}{path}", params=query, headers=headers, timeout=10
        )
    except requests.RequestException:
        # Don't pass the exception text on: it can contain the API key.
        raise TMDBError("Could not reach TMDB. Check your internet connection or DNS.")

    if response.status_code == 404:
        raise TMDBError("Not found.", 404)
    if response.status_code == 401:
        raise TMDBError("TMDB rejected the API credentials.")
    if not response.ok:
        raise TMDBError(f"TMDB returned HTTP {response.status_code}.")

    data = response.json()
    cache.set(key, data, settings.TMDB_CACHE_SECONDS)
    return data
