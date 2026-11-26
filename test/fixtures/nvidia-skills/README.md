# Offline NVIDIA skill fixtures

These are synthetic SKILL.md stand-ins for deterministic, offline tests.
They are not upstream NVIDIA skill bodies and must not be used as
documentation for real workflows.

Tests set SHADDAI_NVIDIA_SKILLS_ROOT to this directory so `npm test`
and `npm run test:nvidia` do not depend on a catalog at ~/.agents/skills.
