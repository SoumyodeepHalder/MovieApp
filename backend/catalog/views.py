from functools import wraps

from django.conf import settings
from django.http import Http404, JsonResponse
from django.views.decorators.http import require_GET

from . import tmdb

MEDIA_TYPES = ("movie", "tv")
SORTS = {
    "popular": {"movie": "popularity.desc", "tv": "popularity.desc"},
    "rating": {"movie": "vote_average.desc", "tv": "vote_average.desc"},
    "newest": {"movie": "primary_release_date.desc", "tv": "first_air_date.desc"},
}


def api(view):
    @require_GET
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if "media" in kwargs and kwargs["media"] not in MEDIA_TYPES:
            raise Http404
        try:
            return JsonResponse(view(request, *args, **kwargs))
        except tmdb.TMDBError as error:
            return JsonResponse({"error": str(error)}, status=error.status)

    return wrapper


def number(value, default=None, low=1, high=10**9):
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return default
    return parsed if low <= parsed <= high else default


def card(item, media=None):
    """Reduce a TMDB movie or show to what a poster card needs."""
    date = item.get("release_date") or item.get("first_air_date") or ""
    return {
        "id": item["id"],
        "media": media or item.get("media_type"),
        "title": item.get("title") or item.get("name") or "Untitled",
        "year": date[:4],
        "rating": round(item.get("vote_average") or 0, 1),
        "poster": item.get("poster_path"),
        "backdrop": item.get("backdrop_path"),
        "overview": item.get("overview") or "",
    }


def cards(data, media=None):
    return [
        card(item, media)
        for item in data.get("results", [])
        if not item.get("adult") and (media or item.get("media_type") in MEDIA_TYPES)
    ]


@api
def home(request):
    region = settings.TMDB_REGION
    trending = cards(tmdb.get("/trending/all/week"))
    sections = [
        ("Popular movies", "movie", "/movie/popular", {"region": region}),
        ("Popular series", "tv", "/tv/popular", {}),
        ("Now in cinemas", "movie", "/movie/now_playing", {"region": region}),
        ("Top rated movies", "movie", "/movie/top_rated", {}),
        ("Top rated series", "tv", "/tv/top_rated", {}),
    ]
    rows = [{"title": "Trending this week", "items": trending}]
    rows += [
        {"title": title, "items": cards(tmdb.get(path, **params), media)}
        for title, media, path, params in sections
    ]
    return {"hero": [i for i in trending if i["backdrop"]][:5], "rows": rows}


@api
def providers(request, media):
    data = tmdb.get(f"/watch/providers/{media}", watch_region=settings.TMDB_REGION)
    ranked = sorted(data.get("results", []), key=lambda p: p.get("display_priority", 999))
    return {
        "region": settings.TMDB_REGION,
        "results": [
            {"id": p["provider_id"], "name": p["provider_name"], "logo": p.get("logo_path")}
            for p in ranked[:18]
        ],
    }


@api
def genres(request, media):
    return {"results": tmdb.get(f"/genre/{media}/list").get("genres", [])}


@api
def browse(request, media):
    sort = request.GET.get("sort")
    sort = sort if sort in SORTS else "popular"
    page = number(request.GET.get("page"), 1, high=500)
    provider = number(request.GET.get("provider"))
    year = number(request.GET.get("year"), low=1900, high=2100)
    params = {
        "page": page,
        "sort_by": SORTS[sort][media],
        "include_adult": "false",
        "with_genres": number(request.GET.get("genre")),
        "primary_release_year" if media == "movie" else "first_air_date_year": year,
    }
    if sort == "rating":
        params["vote_count.gte"] = 200  # ignore titles with only a few votes
    if sort == "newest":
        params["vote_count.gte"] = 10
    if provider:
        params["with_watch_providers"] = provider
        params["watch_region"] = settings.TMDB_REGION
    data = tmdb.get(f"/discover/{media}", **params)
    return {
        "page": page,
        "total_pages": min(data.get("total_pages", 1), 500),
        "results": cards(data, media),
    }


@api
def search(request):
    query = request.GET.get("q", "").strip()[:100]
    page = number(request.GET.get("page"), 1, high=500)
    if not query:
        return {"page": 1, "total_pages": 0, "results": []}
    data = tmdb.get("/search/multi", query=query, page=page, include_adult="false")
    return {
        "page": page,
        "total_pages": min(data.get("total_pages", 1), 500),
        "results": cards(data),
    }


@api
def title(request, media, pk):
    data = tmdb.get(
        f"/{media}/{pk}",
        append_to_response="credits,videos,recommendations,watch/providers",
    )
    videos = [
        v for v in data.get("videos", {}).get("results", [])
        if v.get("site") == "YouTube" and v.get("type") in ("Trailer", "Teaser")
    ]
    # Official trailers first, teasers last.
    videos.sort(key=lambda v: (v["type"] != "Trailer", not v.get("official")))

    region = data.get("watch/providers", {}).get("results", {}).get(settings.TMDB_REGION, {})
    watch = {
        kind: [
            {"id": p["provider_id"], "name": p["provider_name"], "logo": p.get("logo_path")}
            for p in region.get(kind, [])
        ]
        for kind in ("flatrate", "free", "ads", "rent", "buy")
    }
    runtimes = data.get("episode_run_time") or []
    return {
        **card(data, media),
        "tagline": data.get("tagline") or "",
        "runtime": data.get("runtime") or (runtimes[0] if runtimes else None),
        "genres": data.get("genres", []),
        "trailer": videos[0]["key"] if videos else None,
        "cast": [
            {"id": c["id"], "name": c["name"], "role": c.get("character"), "photo": c.get("profile_path")}
            for c in data.get("credits", {}).get("cast", [])[:12]
        ],
        "seasons": [
            {"number": s["season_number"], "name": s["name"], "episodes": s.get("episode_count", 0)}
            for s in data.get("seasons", [])
        ],
        "watch": watch,
        "watch_link": region.get("link"),
        "region": settings.TMDB_REGION,
        "similar": cards(data.get("recommendations", {}), media)[:12],
    }


@api
def season(request, pk, season_number):
    data = tmdb.get(f"/tv/{pk}/season/{season_number}")
    return {
        "episodes": [
            {
                "number": e["episode_number"],
                "name": e.get("name") or "",
                "overview": e.get("overview") or "",
                "date": e.get("air_date") or "",
                "still": e.get("still_path"),
            }
            for e in data.get("episodes", [])
        ]
    }
