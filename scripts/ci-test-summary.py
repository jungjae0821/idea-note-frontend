import os
import xml.etree.ElementTree as ET
from pathlib import Path


report = Path("test-results.xml")
lines = ["### 프론트 테스트 결과", ""]

if report.is_file():
    cases = list(ET.parse(report).iter("testcase"))
    failures = sum(case.find("failure") is not None or case.find("error") is not None for case in cases)
    skipped = sum(case.find("skipped") is not None for case in cases)
    passed = len(cases) - failures - skipped
    lines.extend([
        "| 전체 | 통과 | 실패 | 건너뜀 |",
        "| ---: | ---: | ---: | ---: |",
        f"| {len(cases)} | {passed} | {failures} | {skipped} |",
    ])
else:
    lines.append("테스트 결과 파일이 생성되지 않았습니다. 실행 로그를 확인하세요.")

with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a", encoding="utf-8") as summary:
    summary.write("\n".join(lines) + "\n")
