# ShopPilot AI

ShopPilot AI helps a fictional grocery shop coordinate inventory, demand, finance, and marketing decisions within a budget. The planned demo uses synthetic data and records decisions for review.

The planned stack is React, Vite, and Tailwind for the frontend, FastAPI and Pydantic for the backend, SQLite for local development, and Python for the decision agents.

## Team workflow

| Branch | Work area |
| --- | --- |
| `feat/frontend` | Frontend, demo documentation, and integration |
| `feat/backend` | API, database, and backend deployment |
| `feat/agents` | Decision agents and agent tests |

```sh
git clone https://github.com/HarishSenthi/ShopPilot-AI.git
cd ShopPilot-AI
git switch feat/frontend  # Use your assigned branch.
```

Read [AGENTS.md](AGENTS.md), the [API contract](contracts/api.md), and the [JSON examples](contracts/examples.json) before implementing your module. Open pull requests into `main` and sync with `origin/main` before merging.

The repository starts with the shared contract and directory structure. Application build and run commands will be added with the implementation.
