import os
import json
import re
from urllib.parse import urlparse
from app.core.config import settings

# Đường dẫn đến tệp tin database nguồn tin
SOURCES_DB_PATH = os.path.join(settings.BASE_DIR, "data", "sources_db.json")


def load_sources_db() -> list:
    if not os.path.exists(SOURCES_DB_PATH):
        return []
    try:
        with open(SOURCES_DB_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"[Source Evaluator] Lỗi đọc database nguồn tin: {e}")
        return []


def _build_alias_to_domain() -> dict:
    """
    Build ánh xạ (alias → domain) động từ trường 'aliases' trong sources_db.json.
    Không còn hardcode — khi thêm nguồn mới vào DB, chỉ cần bổ sung aliases là hệ thống
    tự nhận diện được từ văn bản.
    """
    sources = load_sources_db()
    mapping = {}
    for source in sources:
        domain = source.get("domain", "").strip().lower()
        for alias in source.get("aliases", []):
            mapping[alias.strip().lower()] = domain
    return mapping


def clean_domain(url: str) -> str:
    """Trích xuất và chuẩn hóa domain từ URL"""
    if not url or url.strip() in ["", "nan", "no_url"]:
        return ""
    try:
        parsed = urlparse(url)
        netloc = parsed.netloc or parsed.path
        if ":" in netloc:
            netloc = netloc.split(":")[0]
        domain = netloc.replace("www.", "").strip().lower()
        return domain
    except Exception as e:
        print(f"[Source Evaluator] Lỗi bóc tách domain: {e}")
        return ""


def extract_url_from_text(text: str) -> str:
    """Tìm kiếm liên kết URL thô nằm trong văn bản bằng Regex"""
    if not text:
        return ""
    # Regex tìm định dạng URL phổ biến
    url_pattern = r"(https?://[^\s]+|www\.[^\s]+)"
    urls = re.findall(url_pattern, text)
    if urls:
        return urls[0].strip()  # Trả về URL đầu tiên tìm thấy
    return ""


def extract_source_from_text(text: str) -> str:
    """Trích xuất tên nguồn từ chữ ký nguồn ở đầu hoặc cuối văn bản bằng Regex"""
    if not text or len(text.strip()) < 10:
        return ""

    text_clean = text.strip()

    # Build ánh xạ alias → domain động từ DB
    alias_to_domain = _build_alias_to_domain()

    # Định dạng: WASHINGTON, May 24 (Reuters) - ...
    isot_match = re.search(r"^([^\(]+)\s*\((.*?)\)\s*-\s*", text_clean)
    if isot_match:
        source_candidate = isot_match.group(2).strip().lower()
        if source_candidate in alias_to_domain:
            return alias_to_domain[source_candidate]

    # Quét 150 ký tự cuối bài viết
    tail_text = text_clean[-150:]
    pattern = r"(?:Theo|Nguồn|Ảnh|Video):\s*([A-Za-zÀ-ỹ\s]+)"
    match = re.search(pattern, tail_text, re.IGNORECASE)
    if match:
        source_candidate = match.group(1).strip().lower()
        # Loại bỏ các tiền tố báo chí thừa thãi
        source_candidate = re.sub(
            r"^(báo|trang\s*tin|kênh|đài|ảnh|video)\s*", "", source_candidate
        )
        if source_candidate in alias_to_domain:
            return alias_to_domain[source_candidate]

    return ""


def evaluate_source(url_str: str, text_content: str = "") -> dict:
    """
    Đánh giá độ tin cậy của nguồn tin từ URL hoặc trích xuất từ văn bản thô.

    Trả về dict chứa:
    - score: float (0.0 đến 1.0) hoặc None (nếu nhập thủ công)
    - name: str (Tên nguồn tin) hoặc None
    - type: str ('official', 'social_media', 'blog', 'unknown', 'manual')
    - description: str (Mô tả chi tiết)
    - domain: str (Tên miền)
    """
    domain = clean_domain(url_str)
    extracted_via = "url"  # Nhận diện phương thức trích xuất

    # Trường hợp nhập văn bản nhập từ input
    if not domain and text_content:
        # Tìm liên kết URL thô nằm lồng bên trong bài viết
        found_url = extract_url_from_text(text_content)
        if found_url:
            domain = clean_domain(found_url)
            extracted_via = "regex_url"

        # Nếu không có URL thô, tìm ký tên nguồn ở đầu/cuối bài
        if not domain:
            found_domain = extract_source_from_text(text_content)
            if found_domain:
                domain = found_domain
                extracted_via = "regex_heuristics"

    # Nếu cuối cùng vẫn không tìm thấy domain nào
    if not domain:
        return {
            "score": None,
            "name": None,
            "type": "manual",
            "description": "Văn bản nhập trực tiếp, không có liên kết nguồn.",
            "domain": "",
        }

    sources = load_sources_db()

    # Tra cứu trong cơ sở dữ liệu
    for source in sources:
        db_domain = source.get("domain", "").strip().lower()
        if domain == db_domain or domain.endswith("." + db_domain):
            score = source.get("score", 0.5)
            name = source.get("name", source.get("domain"))
            stype = source.get("type", "unknown")
            desc = source.get("description", "Nguồn tin đã được ghi nhận.")

            # Gắn nhãn phương thức trích xuất vào mô tả để người dùng trực quan thấy
            if extracted_via == "regex_url":
                desc = f"[Phát hiện URL trong bài]: {desc}"
            elif extracted_via == "regex_heuristics":
                desc = f"[Phát hiện nguồn trong bài viết]: {desc}"

            return {
                "score": score,
                "name": name,
                "type": stype,
                "description": desc,
                "domain": domain,
            }

    # Nguồn tin mới -> TỰ ĐỘNG BỔ SUNG
    new_source = {
        "domain": domain,
        "name": domain,
        "aliases": [],
        "score": 0.5,
        "type": "unknown",
        "description": "Trang web tự phát hoặc chưa được xác minh uy tín.",
    }

    sources.append(new_source)
    try:
        with open(SOURCES_DB_PATH, "w", encoding="utf-8") as f:
            json.dump(sources, f, ensure_ascii=False, indent=2)
        print(
            f"[Source Evaluator] Đã tự động phát hiện và thêm nguồn tin mới vào danh bạ: {domain}"
        )
    except Exception as e:
        print(f"[Source Evaluator] Lỗi tự động lưu nguồn tin mới: {e}")

    desc = "Trang web tự phát hoặc chưa được xác minh uy tín."
    if extracted_via == "regex_url":
        desc = f"[Phát hiện URL trong bài]: {desc}"
    elif extracted_via == "regex_heuristics":
        desc = f"[Phát hiện nguồn trong bài viết]: {desc}"

    return {
        "score": 0.5,
        "name": domain,
        "type": "unknown",
        "description": desc,
        "domain": domain,
    }
