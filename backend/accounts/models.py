from django.conf import settings
from django.db import models


class WatchlistItem(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="watchlist"
    )
    media = models.CharField(max_length=5, choices=[("movie", "Movie"), ("tv", "Series")])
    tmdb_id = models.PositiveIntegerField()
    # A copy of what the poster card shows, so listing needs no TMDB calls.
    title = models.CharField(max_length=300)
    year = models.CharField(max_length=4, blank=True)
    rating = models.FloatField(default=0)
    poster = models.CharField(max_length=100, blank=True)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "media", "tmdb_id"], name="one_entry_per_title")
        ]

    def as_card(self):
        return {
            "id": self.tmdb_id,
            "media": self.media,
            "title": self.title,
            "year": self.year,
            "rating": self.rating,
            "poster": self.poster or None,
        }
