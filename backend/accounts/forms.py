from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User

from .models import WatchlistItem


class SignupForm(UserCreationForm):
    email = forms.EmailField(required=True)

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ("username", "email")

    def clean_email(self):
        email = self.cleaned_data["email"].lower()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("An account with this email already exists.")
        return email


class WatchlistForm(forms.ModelForm):
    # TMDB paths look like /abc123.jpg. Anything else is refused.
    poster = forms.RegexField(r"^/[\w-]+\.\w+$", max_length=100, required=False)
    rating = forms.FloatField(min_value=0, max_value=10, required=False)
    tmdb_id = forms.IntegerField(min_value=1, max_value=2**31 - 1)

    class Meta:
        model = WatchlistItem
        fields = ("media", "tmdb_id", "title", "year", "rating", "poster")

    def clean_rating(self):
        return self.cleaned_data["rating"] or 0
