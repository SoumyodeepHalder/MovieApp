from django.contrib.auth.models import User
from django.test import Client, TestCase

PASSWORD = "river-lamp-4821"
MOVIE = {"id": 7, "media": "movie", "title": "A Film", "year": "2025", "rating": 7.2, "poster": "/a.jpg"}


class AccountTests(TestCase):
    def post(self, url, data, client=None):
        return (client or self.client).post(url, data, content_type="application/json")

    def signup(self, name="asha", email="asha@example.com", client=None):
        return self.post(
            "/api/auth/signup/",
            {"username": name, "email": email, "password1": PASSWORD, "password2": PASSWORD},
            client,
        )

    def test_signup_logs_in_and_hashes_password(self):
        self.assertEqual(self.signup().status_code, 201)
        self.assertEqual(self.client.get("/api/auth/me/").json()["user"]["username"], "asha")
        self.assertNotIn(PASSWORD, User.objects.get().password)

    def test_signup_rejects_duplicates_and_weak_passwords(self):
        self.signup()
        errors = self.signup("ASHA", "ASHA@example.com", Client()).json()["errors"]
        self.assertIn("username", errors)
        self.assertIn("email", errors)
        weak = self.post("/api/auth/signup/", {
            "username": "ravi", "email": "r@example.com", "password1": "12345", "password2": "12345"})
        self.assertEqual(weak.status_code, 400)
        self.assertEqual(User.objects.count(), 1)

    def test_login_and_logout(self):
        User.objects.create_user("asha", password=PASSWORD)
        wrong = self.post("/api/auth/login/", {"username": "asha", "password": "nope"})
        self.assertEqual(wrong.status_code, 400)
        right = self.post("/api/auth/login/", {"username": "asha", "password": PASSWORD})
        self.assertEqual(right.status_code, 200)
        self.post("/api/auth/logout/", {})
        self.assertIsNone(self.client.get("/api/auth/me/").json()["user"])

    def test_watchlist_requires_login(self):
        self.assertEqual(self.client.get("/api/watchlist/").status_code, 401)
        self.assertEqual(self.post("/api/watchlist/", MOVIE).status_code, 401)
        self.assertEqual(self.client.delete("/api/watchlist/movie/7/").status_code, 401)

    def test_watchlist_is_saved_once_and_private(self):
        self.signup()
        self.assertEqual(self.post("/api/watchlist/", MOVIE).status_code, 201)
        self.assertEqual(self.post("/api/watchlist/", MOVIE).status_code, 200)
        self.assertEqual(self.client.get("/api/watchlist/").json()["results"], [MOVIE])

        other = Client()
        self.signup("ravi", "ravi@example.com", other)
        self.assertEqual(other.get("/api/watchlist/").json()["results"], [])
        other.delete("/api/watchlist/movie/7/")
        self.assertEqual(len(self.client.get("/api/watchlist/").json()["results"]), 1)

        self.client.delete("/api/watchlist/movie/7/")
        self.assertEqual(self.client.get("/api/watchlist/").json()["results"], [])

    def test_watchlist_rejects_bad_data(self):
        self.signup()
        for bad in ({**MOVIE, "media": "person"}, {**MOVIE, "id": -1},
                    {**MOVIE, "poster": "https://evil.example/x.png"}, {}):
            self.assertEqual(self.post("/api/watchlist/", bad).status_code, 400, bad)

    def test_csrf_token_is_required(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(self.signup(client=client).status_code, 403)
        client.get("/api/auth/me/")
        response = client.post(
            "/api/auth/signup/",
            {"username": "asha", "email": "a@example.com", "password1": PASSWORD, "password2": PASSWORD},
            content_type="application/json",
            headers={"X-CSRFToken": client.cookies["csrftoken"].value},
        )
        self.assertEqual(response.status_code, 201)
