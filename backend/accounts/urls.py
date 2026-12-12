from django.urls import path

from . import views

urlpatterns = [
    path("auth/me/", views.me),
    path("auth/signup/", views.signup),
    path("auth/login/", views.log_in),
    path("auth/logout/", views.log_out),
    path("watchlist/", views.watchlist),
    path("watchlist/<str:media>/<int:tmdb_id>/", views.watchlist_item),
]
