FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt waitress==3.0.2
COPY bakery/ bakery/
COPY public/ public/
USER 10001:10001
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --retries=6 CMD ["python","-c","import urllib.request; urllib.request.urlopen('http://127.0.0.1:3000/health',timeout=4)"]
CMD ["waitress-serve","--listen=0.0.0.0:3000","--threads=6","bakery.http:app"]
