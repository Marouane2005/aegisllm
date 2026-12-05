## What

## Why

## How to test

- [ ] `pytest` against Postgres
- [ ] `ruff check`, `ruff format --check` and `mypy`
- [ ] Frontend `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm run build` if `frontend/` changed
- [ ] `alembic check` if a model or migration changed
- [ ] `python scripts/check_env_example.py` if a setting was added

## Notes

Call out anything this does not cover. If the injection corpus score moved, paste the precision and recall line from `tests/test_injection_corpus.py`.
