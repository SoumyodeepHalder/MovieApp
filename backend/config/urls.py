from django.conf import settings
from django.http import Http404, HttpResponse
from django.urls import include, path, re_path
from django.views.decorators.http import require_safe


@require_safe
def frontend(request, path=""):
    """Any page that is not an API call gets the React app, which then shows the right screen."""
    index = settings.FRONTEND_DIST / "index.html"
    if not index.is_file():
        raise Http404("The frontend is not built. Run npm run build in the frontend folder.")
    return HttpResponse(index.read_text(encoding="utf-8"), content_type="text/html")


urlpatterns = [
    path("api/", include("accounts.urls")),
    path("api/", include("catalog.urls")),
    re_path(r"^(?!api/)(?P<path>.*)$", frontend),
]
