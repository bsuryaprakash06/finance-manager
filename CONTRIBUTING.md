# Contributing to Finance Manager

Thank you for contributing! Please follow the guidelines below to keep the codebase clean and secure.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.local.example` to `.env.local` and configure local values. Never commit `.env.local`.
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Verification Before Opening a PR

Run TypeScript type-checking and a production build locally:

```bash
npx tsc --noEmit
npm run build
```

## Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` for new features
- `fix:` for bug fixes
- `docs:` for documentation changes
- `style:` for styling/CSS updates
- `refactor:` for code refactoring
- `chore:` for maintenance tasks
