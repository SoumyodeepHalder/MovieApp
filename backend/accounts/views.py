import json
from functools import wraps

from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm
from django.db import IntegrityError
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .forms import SignupForm, WatchlistForm
from .models import WatchlistItem

WATCHLIST_LIMIT = 500


def error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def csrf_failure(request, reason=""):
    return error("Your session token expired. Refresh the page and try again.", 403)


def body(request):
    try:
        data = json.loads(request.body or b"{}")
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def user_payload(user):
    if not user.is_authenticated:
        return {"user": None}
    return {"user": {"id": user.id, "username": user.username, "email": user.email}}


def signed_in(view):
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return error("Please log in.", 401)
        return view(request, *args, **kwargs)

    return wrapper


@never_cache
@require_GET
@ensure_csrf_cookie  # the frontend calls this first and gets its CSRF cookie
def me(request):
    return JsonResponse(user_payload(request.user))


@never_cache
@require_POST
def signup(request):
    form = SignupForm(body(request))
    if not form.is_valid():
        return JsonResponse({"errors": form.errors}, status=400)
    try:
        user = form.save()
    except IntegrityError:
        return JsonResponse({"errors": {"username": ["That username is taken."]}}, status=400)
    login(request, user)
    return JsonResponse(user_payload(user), status=201)


@never_cache
@require_POST
def log_in(request):
    form = AuthenticationForm(request, data=body(request))
    if not form.is_valid():
        return error("Wrong username or password.")
    login(request, form.get_user())
    return JsonResponse(user_payload(request.user))


@never_cache
@require_POST
def log_out(request):
    logout(request)
    return JsonResponse({"user": None})


@never_cache
@require_http_methods(["GET", "POST"])
@signed_in
def watchlist(request):
    items = request.user.watchlist
    if request.method == "GET":
        return JsonResponse({"results": [item.as_card() for item in items.all()]})

    data = body(request)
    form = WatchlistForm({**data, "tmdb_id": data.get("id"), "poster": data.get("poster") or ""})
    if not form.is_valid():
        return JsonResponse({"errors": form.errors}, status=400)
    fields = form.cleaned_data
    key = {"media": fields.pop("media"), "tmdb_id": fields.pop("tmdb_id")}
    if not items.filter(**key).exists() and items.count() >= WATCHLIST_LIMIT:
        return error(f"Your watchlist is full ({WATCHLIST_LIMIT} titles).")
    item, created = items.get_or_create(**key, defaults=fields)
    return JsonResponse(item.as_card(), status=201 if created else 200)


@never_cache
@require_http_methods(["DELETE"])
@signed_in
def watchlist_item(request, media, tmdb_id):
    # Filtering by user means nobody can delete another person's entry.
    WatchlistItem.objects.filter(user=request.user, media=media, tmdb_id=tmdb_id).delete()
    return JsonResponse({"removed": True})
