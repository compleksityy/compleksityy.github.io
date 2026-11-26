# compleksity

A simple personal portfolio built with HTML, CSS and JavaScript.

## Run locally
Open `index.html` in a browser. No build tools or dependencies are required. The repository list needs an internet connection to load from GitHub.

## Automatic projects
The projects section fetches public repositories from the GitHub API for `compleksityy`.

It automatically:
- Adds newly created public repositories.
- Uses each repository's GitHub description as its description on the site.
- Shows the primary programming language and last updated month.
- Removes repositories that are deleted or made private from the next successful refresh.
- Skips forks and this portfolio repository.
- Caches the result in the visitor's browser for five minutes and falls back to cached data if GitHub is temporarily unavailable.

Use the refresh control to bypass the five-minute cache. No GitHub token or backend is required because the site only requests public repository information.

GitHub's unauthenticated API has a per-IP rate limit. For a personal portfolio with normal traffic, the five-minute browser cache should be sufficient. If traffic grows significantly, move the request to a GitHub Actions-generated JSON file or a small server-side endpoint.

## Site icon
The favicon and the small marks in the header and footer use the same image URL as the previous portfolio.

## Deploy
Replace the files in the root of `compleksityy.github.io` and commit to `main`.
