FROM mysql:8.4
WORKDIR /import
ADD --checksum=sha256:11d70b63250769e313c12e99f3330ab398e7bb0ea768531298a94cce3a99c18f https://yo-1.ct.ntust.edu.tw/Courses/SE/2026Final/data/data.tsv /import/data.tsv
COPY import.sh *.sql ./
ENTRYPOINT ["bash", "import.sh"]
