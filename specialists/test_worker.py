"""Exercise the real SDK download path without model weights or credentials."""

import io
import tarfile

import httpx
import pytest
from adaption import Adaption
from worker import ADAPTER_FILES, RUNS, checkpoint


def archive(names):
    data = io.BytesIO()
    with tarfile.open(fileobj=data, mode="w:gz") as bundle:
        for name in names:
            item = tarfile.TarInfo("nested/" + name)
            item.size = 4
            bundle.addfile(item, io.BytesIO(b"test"))
    return data.getvalue()


def test_isolated_checkpoints_and_cache(tmp_path):
    requests = []

    def download(request):
        requests.append(request.url.path)
        return httpx.Response(
            200, content=archive(ADAPTER_FILES | {"../../unexpected.py"})
        )

    transport = httpx.MockTransport(download)
    with Adaption(
        api_key="test-only", http_client=httpx.Client(transport=transport)
    ) as client:
        for role, run in RUNS.items():
            directory = checkpoint(client, role, tmp_path)
            assert directory == tmp_path / run
            assert {path.name for path in directory.iterdir()} == ADAPTER_FILES
            assert checkpoint(client, role, tmp_path) == directory
    assert requests == [
        f"/api/v1/autoscientist/{run}/download" for run in RUNS.values()
    ]


def test_partial_download_is_never_cached(tmp_path):
    def download(request):
        return httpx.Response(200, content=archive(["adapter_config.json"]))

    transport = httpx.MockTransport(download)
    with (
        Adaption(
            api_key="test-only", http_client=httpx.Client(transport=transport)
        ) as client,
        pytest.raises(RuntimeError, match="Expected PEFT"),
    ):
        checkpoint(client, "finance", tmp_path)
    assert not list(tmp_path.iterdir())
