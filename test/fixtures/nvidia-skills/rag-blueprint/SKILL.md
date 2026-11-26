# NVIDIA RAG Blueprint

Offline test fixture for the rag-blueprint skill id.

This file exists so MCP self-tests can fetch a skill body without a
locally installed skill catalog. It is not the upstream skill document.

## Fixture notes

- Skill id: rag-blueprint
- Purpose: satisfy body-read assertions in mcp-server-rag.js --self-test
  and test-nvidia-unified.js
