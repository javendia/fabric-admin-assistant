# Contributing

Thanks for helping improve J.A.R.V.I.S.. For a significant change, open an issue first to discuss the proposed behavior and scope.

## Development setup

1. Install Docker Engine with the Docker Compose plugin.
2. Follow [Configuration](docs/CONFIGURATION.md) to create `.env` with the required service credentials.
3. Start the development container with `docker compose up --build`.
4. Open `http://localhost:5173` in a browser on the host. The source directory is mounted into the container.

## Before you submit

- Keep changes focused and follow the existing TypeScript and React patterns.
- Update the relevant English documentation when behavior, setup, or configuration changes.
- Don't commit `.env`, credentials, generated `dist/`, or local dependency folders.
- With the container running, run `docker compose exec jarvis npm run build` and describe the checks you completed in your pull request.
- There isn't a test or lint script configured in `package.json` yet. Include reproduction steps for behavior changes that can't be covered by the current build.

## Pull requests

Use a clear title and explain the problem, the change, and how you verified it. Include screenshots for visible interface changes and call out any security, permission, or configuration impact. Link related issues when applicable.

Keep documentation concise and task-oriented. Use sentence-case headings, working relative links, and examples that match the current code. These conventions follow the [Microsoft Writing Style Guide](https://learn.microsoft.com/en-us/style-guide/) and GitHub's guidance for [READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) and [contributor guidelines](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors).
