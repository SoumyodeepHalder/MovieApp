from django.urls import path

from . import views

urlpatterns = [
    path("home/", views.home),
    path("search/", views.search),
    path("providers/<str:media>/", views.providers),
    path("genres/<str:media>/", views.genres),
    path("browse/<str:media>/", views.browse),
    path("title/<str:media>/<int:pk>/", views.title),
    path("tv/<int:pk>/season/<int:season_number>/", views.season),
]
