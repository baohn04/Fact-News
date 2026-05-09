"""
test_analyze.py — Pytest test cases cho endpoint /api/v1/phan-tich.
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_analyze_missing_input():
    """Trả về 400 khi không truyền url lẫn content."""
    response = client.post("/api/v1/phan-tich", json={})
    assert response.status_code == 400


def test_analyze_with_content():
    """Trả về 200 khi truyền content hợp lệ."""
    payload = {
        "title": "Breaking news",
        "content": "This is a sample news article content for testing purposes.",
    }
    response = client.post("/api/v1/phan-tich", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "fake_probability" in data
    assert "real_probability" in data
    assert data["label"] in ("FAKE", "REAL")
