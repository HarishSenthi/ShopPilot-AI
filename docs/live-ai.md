# ShopPilot customer and finance reviews

## Windows demo

Run Start-ShopPilot.cmd once to create .env.demo and start the sample store.
Use Stop-ShopPilot.cmd to stop it. Add ADAPTION_API_KEY privately to .env.demo
with access to the two training runs and final stack. Run Start-Trained-Agents.cmd.
The first launch downloads several GB of model weights. Allow enough memory for
the Qwen base, both adapters and Docker services. CPU generation can be slow.
Use only on a local machine. The demo enables development authentication.

## Existing Docker Compose deployment

Set ADAPTION_API_KEY in the ignored root .env or deployment secrets and run

```sh
docker compose -f docker-compose.yml -f compose.specialists.yaml up --build -d
```

The override defaults ADAPTION_MODEL to stack/business-final-decision-maker unless
set in the environment. It uses the model currently configured on that stack.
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

Check the specialists container logs for two successful POST requests per answer.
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
