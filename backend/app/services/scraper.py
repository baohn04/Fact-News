from newspaper import Article


def fetch_article_content(url: str) -> tuple[str, str]:
    """
    Sử dụng thư viện newspaper3k để cào dữ liệu bài báo.
    Tự động xử lý tiêu đề và nội dung bài viết từ nhiều nguồn khác nhau.
    """
    try:
        # Khởi tạo đối tượng Article
        article = Article(url)

        # Tải tài nguyên
        article.download()

        # Phân tích cú pháp (Parse)
        article.parse()

        title = article.title
        text = article.text

        if not text:
            raise Exception("Không tìm thấy nội dung bài báo tại URL này.")

        return title, text

    except Exception as e:
        # Nếu có lỗi (URL sai, timeout, chặn bot...)
        raise Exception(f"Lỗi khi truy cập bài báo: {str(e)}")
