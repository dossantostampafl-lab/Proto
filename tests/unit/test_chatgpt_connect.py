# Adapted original offline tests; github.com/dossantostampafl-lab/the-creation-os
# at commit 595b867e942fadab5668edaea0bf44af227fffb8.
from __future__ import annotations

import base64
import hashlib
import json
import time
from pathlib import Path

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

from services.chatgpt import chatgpt_connect
from services.chatgpt.chatgpt_connect import (
    ISSUER,
    _granted_scopes,
    _inside_git_checkout,
    _load_or_create_host_id,
    _profile_credentials_path,
    _validate_id_token,
)


def test_default_chatgpt_credentials_path_stays_outside_checkout(
    monkeypatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(Path, "home", classmethod(lambda cls: tmp_path))

    path = _profile_credentials_path()

    assert (
        path
        == tmp_path / ".config" / "proto" / "chatgpt" / "profiles" / "default" / "credentials.json"
    )
    assert path.is_absolute()


def test_chatgpt_host_id_is_persisted_before_credentials_exist(tmp_path: Path) -> None:
    output = tmp_path / "credentials.json"

    first = _load_or_create_host_id(output, {})
    second = _load_or_create_host_id(output, {})

    assert first.startswith("urn:uuid:")
    assert second == first
    assert (tmp_path / "host-id").read_text(encoding="utf-8").strip() == first


def test_saved_remote_profile_does_not_overwrite_the_browser_hosts_identity(tmp_path: Path) -> None:
    output = tmp_path / "credentials.json"
    local_host_id = _load_or_create_host_id(output, {})
    remote_host_id = "urn:uuid:11111111-1111-4111-8111-111111111111"
    credentials = {"ext_agent_host_id": remote_host_id}

    selected_host_id = _load_or_create_host_id(output, credentials)

    assert selected_host_id == remote_host_id
    assert (tmp_path / "host-id").read_text(encoding="utf-8").strip() == local_host_id


def test_plan_permission_comes_only_from_token_response_scopes() -> None:
    assert _granted_scopes({"scope": "openid profile chatgpt.tokens.use.direct"}) == {
        "openid",
        "profile",
        "chatgpt.tokens.use.direct",
    }

    with pytest.raises(RuntimeError, match="did not return granted scopes"):
        _granted_scopes({})


def test_credentials_destination_inside_git_checkout_is_rejected_by_guard(tmp_path: Path) -> None:
    checkout = tmp_path / "repo"
    checkout.mkdir()
    (checkout / ".git").mkdir()

    assert _inside_git_checkout(checkout / "credentials.json")
    assert not _inside_git_checkout(tmp_path / "outside" / "credentials.json")


def _signed_id_token(monkeypatch, *, access_token: str) -> str:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    private_pem = private_key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ).decode()
    public_pem = (
        private_key.public_key()
        .public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)
        .decode()
    )
    public_jwk = {
        **json.loads(
            jwt.algorithms.RSAAlgorithm.to_jwk(
                serialization.load_pem_public_key(public_pem.encode())
            )
        ),
        "kid": "test-key",
    }
    transport = httpx.MockTransport(
        lambda request: httpx.Response(200, json={"keys": [public_jwk]})
    )
    real_client = httpx.Client
    monkeypatch.setattr(
        chatgpt_connect.httpx,
        "Client",
        lambda **kwargs: real_client(transport=transport, **kwargs),
    )
    now = int(time.time())
    return jwt.encode(
        {
            "iss": ISSUER,
            "aud": "oaiapp_test",
            "sub": "user-123",
            "nonce": "nonce-1",
            "at_hash": base64.urlsafe_b64encode(hashlib.sha256(access_token.encode()).digest()[:16])
            .decode()
            .rstrip("="),
            "iat": now,
            "exp": now + 600,
        },
        private_pem,
        algorithm="RS256",
        headers={"kid": "test-key"},
    )


def test_id_token_with_at_hash_is_validated_against_the_access_token(monkeypatch) -> None:
    id_token = _signed_id_token(monkeypatch, access_token="access-1")

    claims = _validate_id_token(
        id_token, client_id="oaiapp_test", nonce="nonce-1", access_token="access-1"
    )

    assert claims["sub"] == "user-123"
    assert "at_hash" in claims


def test_id_token_bound_to_another_access_token_is_rejected(monkeypatch) -> None:
    id_token = _signed_id_token(monkeypatch, access_token="access-1")

    with pytest.raises(jwt.InvalidTokenError):
        _validate_id_token(
            id_token, client_id="oaiapp_test", nonce="nonce-1", access_token="other-access"
        )


def test_paste_mode_reads_back_only_the_matching_loopback_callback(capsys) -> None:
    from services.chatgpt.chatgpt_connect import _pasted_callback

    good = "http://127.0.0.1:1455/auth/callback?code=abc&state=S1&client_id=app_1"
    assert _pasted_callback("https://auth.example/authorize", "S1", read=lambda _: good) == {
        "code": "abc",
        "state": "S1",
        "client_id": "app_1",
    }
    assert "https://auth.example/authorize" in capsys.readouterr().out
    for bad in (
        "https://evil.example/auth/callback?code=abc&state=S1",
        "http://127.0.0.1:1455/other?code=abc&state=S1",
        "http://127.0.0.1:1455/auth/callback?code=abc&state=OTHER",
        "http://127.0.0.1:1455/auth/callback?code=a&code=b&state=S1",
    ):
        with pytest.raises(RuntimeError):
            _pasted_callback("https://auth.example/authorize", "S1", read=lambda _, b=bad: b)
