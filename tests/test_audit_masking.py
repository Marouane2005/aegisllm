"""Stored payloads are masked per JSON value, and bad client input cannot drop an audit row."""

import json
import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest
from sqlalchemy import select

from app.db.models import AuditLog, AuditPayload
from app.db.session import AsyncSessionLocal
from app.services.audit_service import mask_payload, model_label

MULTILINE = (
    "call me\n415-555-2671\n"
    "ssn\n123-45-6789\n"
    'config: api_key="abcdefghijklmnopqrstuvwxyz123456"\n'
    "iban\tDE89370400440532013000"
)
SECRETS = ["415-555-2671", "123-45-6789", "abcdefghijklmnopqrstuvwxyz123456", "DE89370400440532013000"]


def test_json_body_is_masked_per_value():
    raw = json.dumps({"messages": [{"role": "user", "content": MULTILINE}]})
    masked = mask_payload(raw)
    assert masked is not None
    for secret in SECRETS:
        assert secret not in masked
    # Still valid JSON with the structure intact.
    content = json.loads(masked)["messages"][0]["content"]
    assert "[PHONE_REDACTED]" in content and "[SSN_REDACTED]" in content


def test_plain_text_body_is_masked():
    masked = mask_payload(MULTILINE)
    assert masked is not None
    for secret in SECRETS:
        assert secret not in masked


@pytest.mark.parametrize("text", [None, "", '"just a json string 415-555-2671"', "42"])
def test_non_container_values(text):
    masked = mask_payload(text)
    if text:
        assert "415-555-2671" not in (masked or "")
    else:
        assert masked == text


@pytest.mark.parametrize(
    "value,expected",
    [
        ("gpt-4o-mini", "gpt-4o-mini"),
        (None, "unknown"),
        ("", "unknown"),
        ("  ", "unknown"),
        (123, "unknown"),
        (["a"], "unknown"),
        ("m" * 300, "m" * 100),
    ],
)
def test_model_label(value, expected):
    assert model_label(value) == expected


def _upstream_returning(payload: dict):
    response = MagicMock()
    response.status_code = 200
    response.json.return_value = payload
    response.text = json.dumps(payload)
    client = MagicMock()
    client.build_request = httpx.Client().build_request
    client.send = AsyncMock(return_value=response)
    client.is_closed = False
    return client


async def _public(host, port):
    return ["104.18.6.192"]


async def _only_row(project_id):
    async with AsyncSessionLocal() as session:
        log = (await session.execute(select(AuditLog).where(AuditLog.project_id == uuid.UUID(project_id)))).scalar_one()
        payload = (await session.execute(select(AuditPayload).where(AuditPayload.audit_log_id == log.id))).scalar_one()
    return log, payload


@pytest.mark.asyncio
async def test_proxied_multiline_pii_is_not_stored(client, project_with_key):
    _, api_key, project_id = project_with_key
    upstream = _upstream_returning(
        {
            "choices": [{"message": {"content": "noted:\n415-555-2671"}}],
            "usage": {"prompt_tokens": 3, "completion_tokens": 2},
        }
    )
    with (
        patch("app.services.proxy_service._get_client", return_value=upstream),
        patch("app.services.ssrf_guard._resolve", _public),
    ):
        resp = await client.post(
            "/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": "gpt-4o-mini", "messages": [{"role": "user", "content": MULTILINE}]},
        )
    assert resp.status_code == 200
    log, payload = await _only_row(project_id)
    assert log.action_taken == "masked"
    for secret in SECRETS:
        assert secret not in payload.masked_request
    assert "415-555-2671" not in payload.masked_response


@pytest.mark.asyncio
async def test_overlong_model_name_still_writes_audit_row(client, project_with_key):
    _, api_key, project_id = project_with_key
    upstream = _upstream_returning({"choices": [{"message": {"content": "ok"}}], "usage": {}})
    with (
        patch("app.services.proxy_service._get_client", return_value=upstream),
        patch("app.services.ssrf_guard._resolve", _public),
    ):
        resp = await client.post(
            "/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": "x" * 500, "messages": [{"role": "user", "content": "hi"}]},
        )
    assert resp.status_code == 200
    log, _ = await _only_row(project_id)
    assert log.model == "x" * 100


@pytest.mark.asyncio
@pytest.mark.parametrize("messages", ["hello", [1, 2], [None], {"role": "user"}])
async def test_malformed_messages_are_400(client, project_with_key, messages):
    _, api_key, _ = project_with_key
    resp = await client.post(
        "/v1/chat/completions",
        headers={"Authorization": f"Bearer {api_key}"},
        json={"model": "gpt-4o-mini", "messages": messages},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_null_text_part_is_ignored_not_500(client, project_with_key):
    _, api_key, project_id = project_with_key
    upstream = _upstream_returning({"choices": [{"message": {"content": "ok"}}], "usage": {}})
    content = [{"type": "text", "text": None}, {"type": "text", "text": "mail a@b.co"}]
    with (
        patch("app.services.proxy_service._get_client", return_value=upstream),
        patch("app.services.ssrf_guard._resolve", _public),
    ):
        resp = await client.post(
            "/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": "gpt-4o-mini", "messages": [{"role": "user", "content": content}]},
        )
    assert resp.status_code == 200
    forwarded = json.loads(upstream.send.call_args.args[0].content)
    parts = forwarded["messages"][0]["content"]
    assert parts[0] == {"type": "text", "text": None}
    assert parts[1]["text"] == "mail [EMAIL_REDACTED]"
