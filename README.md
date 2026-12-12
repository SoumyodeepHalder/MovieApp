# MovieApp

Movie and TV discovery site: React + Bootstrap frontend, Django backend, TMDB data.

It shows official YouTube trailers and links to licensed services. It does not host or
stream movies.

## Run it

You need Python 3.10+ and Node 20.19+ (or 22.12+).

**Terminal 1: backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate         # creates db.sqlite3
python manage.py runserver
```

**Terminal 2: frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Settings (`backend/.env`)

Your TMDB credentials are already filled in. `TMDB_REGION` (default `IN`) controls the
provider filter and "Where to watch"; change it to `PK`, `US` and so on, then restart Django.

`.env` is listed in `.gitignore`. Keep it out of public repositories.

## Features

- Rotating hero banner and rows for trending, popular, in cinemas and top rated
- Filter by streaming provider, genre and year; sort; pagination
- Search for movies and series
- Detail pages with trailer, cast, where to watch, seasons and episodes, recommendations
- Sign up, log in and log out
- A private watchlist for each account, stored in SQLite
- TMDB key stays on the server; responses are cached for 10 minutes

## Accounts and data

Everything about users is in `backend/db.sqlite3`:

| Table | Contents |
| --- | --- |
| `auth_user` | username, email, hashed password |
| `django_session` | who is logged in |
| `accounts_watchlistitem` | each user's saved titles |

Back up that file to keep your users, and keep it out of Git (`.gitignore` already does).
There is no password reset or limit on repeated login attempts yet; add both before
opening the site to the public.

## Tests

```bash
cd backend && python manage.py test
```

## Troubleshooting

**"Could not reach TMDB"**: some internet providers, including some in India, block
`api.themoviedb.org`. Try a different network or a public DNS resolver such as 1.1.1.1 or 8.8.8.8.

## Deploy on Render

One Render service runs the whole site: the `Dockerfile` builds the React app, and Django
serves it together with the API.

1. Put the project on GitHub, with the `reelnook` folder as the repository root. `.env` and
   `db.sqlite3` are in `.gitignore`, so your keys are not uploaded.

   ```bash
   cd reelnook
   git init && git add . && git commit -m "ReelNook"
   # create an empty repository on github.com, then:
   git remote add origin https://github.com/YOUR-NAME/reelnook.git
   git branch -M main && git push -u origin main
   ```

2. On render.com choose **New > Blueprint**, pick the repository and continue. Render reads
   `render.yaml`, which sets the free plan, a generated `DJANGO_SECRET_KEY` and
   `DJANGO_DEBUG=0`.
3. When asked, paste `TMDB_READ_TOKEN` and `TMDB_API_KEY` (the values in `backend/.env`),
   then click **Apply**. The first build takes a few minutes.
4. Open the `https://reelnook-xxxx.onrender.com` address Render shows.

Things to know about the free plan:

- The service falls asleep after about 15 minutes without visitors. The next visit takes
  around a minute to wake it, so open the link yourself shortly before showing it to anyone.
- The disk is temporary. Every restart or redeploy starts with an empty `db.sqlite3`, so
  accounts and watchlists are erased. Fine for a demo; to keep data you would need a paid
  plan with a persistent disk, or a hosted database.
- To change the country used for "Where to watch", edit `TMDB_REGION` in the Render
  dashboard under Environment.

Keep the TMDB and JustWatch credit in the footer: their terms require it.
