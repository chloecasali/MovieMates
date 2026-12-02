ci:
	npm run typecheck && \
	npm run lint -- --no-cache && \
	npx prettier --check .

