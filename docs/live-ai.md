# ShopPilot customer and finance reviews

## Windows demo

1. Start Docker Desktop and run `Start-Trained-Agents.cmd` from the repo root.
   It creates `.env.demo` from the blank `.env.demo.example` if needed.
2. In the private `.env.demo`, fill in `ADAPTION_API_KEY` with access to both
   runs and the summary stack. If upgrading an older demo, set
   `ADAPTION_MODEL=stack/shoppilot-qwen-summary` to select Qwen.
   Existing files are preserved. Shell variables take priority.
3. Save and rerun `Start-Trained-Agents.cmd`. Open [Copilot](http://127.0.0.1:3000/copilot)
   and ask “Should I discount products that expire soon given my cash reserve?”
   Stop the demo with `Stop-ShopPilot.cmd`.

Keep both example files blank of credentials. Never put keys in frontend
variables or force-add ignored files. Git ignores local env files but cannot
prevent someone from pasting a key into tracked code.

The first launch downloads several GB of model weights. Allow enough memory for
the Qwen base, both adapters and Docker services. CPU generation can be slow.
Use only on a local machine. The demo enables development authentication.

## Existing Docker Compose deployment

Set ADAPTION_API_KEY in the ignored root .env or deployment secrets and run

```sh
docker compose -f docker-compose.yml -f compose.specialists.yaml up --build -d
```

The override defaults ADAPTION_MODEL to stack/shoppilot-qwen-summary unless
set in the environment. The root .env.example sets a direct model ID, so replace
that value with the stack ID above if using a copy. The stack uses qwen3.5-397b.
The private worker downloads the following completed Qwen/Qwen3.5-2B runs
using the official Adaption SDK and caches their PEFT adapters in a Docker volume.

| Role | Dataset | Run |
| --- | --- | --- |
| Customer | local_market_customer_sim | 8f211af9-3704-4c3e-a516-af470bdb3652 |
| Finance | indian_msme_finance_sft | ff0007ed-ba1e-4b61-96ce-28fb437570de |

Ask Copilot a question or generate a new action plan. Both reviews use the same
shop context. The backend dispatches them concurrently and the CPU worker
serializes generation to keep adapters isolated. The final model receives
the facts and advisory opinions separately. It cannot alter optimizer results
or approve purchases. Marketing Studio and existing inventory logic stay intact.

For the Windows demo, check the backend log after asking a question.

```powershell
docker compose -p shoppilot-demo --env-file .env.demo -f compose.demo.yaml -f compose.specialists.yaml logs --tail 100 backend
```

Look for `Reviews included for summary: customer, finance` and confirm
`provider: adaption` on the same Copilot answer.
The Copilot provider label alone only confirms final inference. A failed review
is omitted. Failed final generation falls back to the existing deterministic answer.
The worker requires a tar archive containing adapter_config.json and
adapter_model.safetensors for each run. A missing or incompatible checkpoint
prevents trained mode startup. The ordinary launcher works without these weights.

## Optional hosted specialists

Without the override, use CUSTOMER_MODEL and FINANCE_MODEL for deployed Adaption
model IDs. For an external shared chat server set SPECIALIST_CHAT_URL to its full
HTTPS chat completions URL and SPECIALIST_API_KEY to its own credential.
Only use trusted hosts authorized for shop data. Keep secrets out of Git and
frontend settings. Blank model IDs skip the corresponding hosted review.
