# Contributing to CrewBee

Thank you for your interest in contributing to **CrewBee**!

## High-Value Ways to Contribute

You do not need to modify CrewBee's core runtime projection layer to make an immediate impact:

1. **Share or refine specialized Agent Teams** — Coding, Code Review, Bug Triage, ReleaseOps, Documentation, or ResearchOps Team definitions (`team.manifest.yaml`, `team.policy.yaml`, `*.agent.md`). Share your setups in [GitHub Discussions](https://github.com/CrewBeeLab/CrewBee/discussions)!
2. **Verify multi-harness source previews** — Test adapters under [`docs/harnesses/PREVIEW.md`](docs/harnesses/PREVIEW.md) (`Claude Code`, `Cursor`, `Gemini CLI`, `GitHub Copilot CLI`, `Antigravity`, `Kimi Code`, `DeepSeek`, `Qwen Code`, etc.) and report reproducible commit-pinned receipts.
3. **Improve guides, diagnostics, and bug fixes** — See [`docs/developer/README.md`](docs/developer/README.md) and [`docs/developer/contributing.en.md`](docs/developer/contributing.en.md).

## Pull Request Checklist

1. Target `dev` for multi-harness preview work, or open an issue first for non-trivial core changes. Promotion to `main` requires passing OpenCode 1.x / 2.x compatibility and package-allowlist checks.
2. Run local verification before opening a PR:
   ```bash
   npm run typecheck
   npm test
   npm run smoke:package
   ```
3. Keep claims evidence-backed: clearly separate stable OpenCode capabilities from source-only previews or roadmap ideas.

## Developer Certificate of Origin (DCO) & Licensing

By submitting a Pull Request or patch to this repository, you certify under the [Developer Certificate of Origin (DCO 1.1)](https://developercertificate.org/) that you have the right to submit the contribution and agree that your contribution is licensed under the repository's [`LICENSE`](LICENSE) (MIT). Brand and trademark usage remains governed by [`TRADEMARKS.md`](TRADEMARKS.md).
