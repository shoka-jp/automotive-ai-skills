#!/usr/bin/env python3
"""Repository consistency checks for automotive-ai-skills.

Run from the repository root (CI runs it on every push/PR):

    python scripts/validate_repo.py

Checks:
  1. data/known-issues/index.yaml <-> entry files are in sync (both directions)
  2. index.yaml rows carry the required fields with a valid severity, and `filed`
     has the filing date of each notice number: the one that the entry states
     beside the number in both languages, and that data/known-issues/source-facts.json
     has for a source with exactly this notice; both language files of an entry have the same
     links, whole dates, model codes and numbers from 100 on, as many points, table rows and
     boxes in each section, and `last_verified` as the day on which the sources were checked;
     the entry of a notice has the same
     title in its heading and in index.yaml; an entry without checked sources has its row
     in the table of community entries of README.md and README.ja.md, which is written by hand
  3. every skill folder has README.md / README.ja.md / SKILL.md / skill.yaml,
     and skill.yaml `name` matches the folder name
  4. skill.yaml `languages.es` is declared iff README.es.md exists
  5. .claude-plugin/plugin.json and marketplace.json versions match and are
     not older than the latest CHANGELOG release
  6. the skills tables in skills/README.md, skills/README.ja.md and README.md list exactly the
     skill folders that exist
  7. every skill card on the landing page (index.html) shows ES in its
     language label iff the skill has README.es.md
  8. every skill can be packaged for Claude.ai (scripts/package_skills.py):
     a valid name and a description of at most 200 characters, from
     SKILL.md or skill.yaml `claude_ai_description`
  9. every file that scripts/build_brief_data.py makes from the data is up to date: the bundle,
     the pages of the cars and their list in cars/README.md and README.ja.md, the tables by maker
     in data/known-issues/README.md and README.ja.md, the numbers on the quality page
     (docs/quality*.md), the table of the makers' recall lookups (docs/recall-lookups*.md) and
     _data/page_languages.json. The builder also stops at a mistake in the data, for example in
     _data/recall_lookups.yml, a profile without a lookup, or signs in index.yaml that the
     texts of the entry do not have
  10. no front matter default in _config.yml has a wildcard in its path, because Jekyll 3
      then needs minutes to build the site
  11. no file has marks of a merge conflict
  12. in every known-issue entry and both templates, the problem stands before the scope

Exit code 0 = all checks pass; 1 = at least one failure (each printed, and shown on the page of
the pull request in GitHub Actions).
"""

import calendar
import datetime
import itertools
import json
import re
import subprocess
import sys
from pathlib import Path

import yaml

import build_brief_data
import build_entry_lists

ROOT = Path(__file__).resolve().parent.parent
ERRORS: list[str] = []

REQUIRED_INDEX_FIELDS = [
    "id", "title", "make", "platform", "models", "years", "severity",
    "tags", "files",
]
VALID_SEVERITIES = {"critical", "major", "annoyance"}
REQUIRED_SKILL_FILES = ["README.md", "README.ja.md", "SKILL.md", "skill.yaml"]


def fail(message: str) -> None:
    ERRORS.append(message)


# How an entry states the filing date of a notice: "3765 (filed 2016-03-03", "4361, filed on 2018-11-01" or, as the text
# of a source link, "recall 5416, 2023-11-22]"; in Japanese "3765（2016年3月3日届出", "2016年10月12日届出のリコール3905" or
# "届出番号5416（2023年11月22日）". The first day of the work or a correction is worded differently and cannot pass for it.
ISO_DATE = r"(\d{4})-(\d\d)-(\d\d)"
JAPANESE_DATE = r"(\d{4})年(\d{1,2})月(\d{1,2})日"
FILING_DATE = {
    "en": [rf"NUMBER,? \(?filed (?:on )?{ISO_DATE}", rf"NUMBER(?: \([^()\n]*\))?, {ISO_DATE}\]"],
    "ja": [rf"NUMBER（{JAPANESE_DATE}届出", rf"{JAPANESE_DATE}届出の[^\d\n]{{0,10}}NUMBER",
           rf"NUMBER（(?:[^（）\d\n]*、)?{JAPANESE_DATE}）"],
}
# The Consumer Affairs Agency gives the first day of the work (対応開始日) and not the filing date.
WITHOUT_FILING_DATE = "https://www.recall.caa.go.jp/"


def filing_dates(text: str, number: str, lang: str) -> set[str]:
    own = rf"(?<!\d){re.escape(number.removeprefix('改-'))}(?!\d)"
    return {f"{year}-{int(month):02d}-{int(day):02d}" for pattern in FILING_DATE[lang]
            for year, month, day in re.findall(pattern.replace("NUMBER", own), text)}


def is_iso_date(text: str) -> bool:
    try:
        return datetime.date.fromisoformat(text).isoformat() == text
    except ValueError:
        return False


def notice_date_problems(row: dict, texts: dict[str, str], facts: dict) -> list[str]:
    """Compare the filing dates of an index row with the entry's texts and with the stored facts of its sources."""
    # Without quotes, YAML reads a notice number as a number and a date as a date.
    numbers = [str(number) for number in row.get("campaign_ids") or []]
    filed = {str(number): str(date) for number, date in (row.get("filed") or {}).items()}
    problems = []
    if sorted(filed) != sorted(numbers):
        problems.append(f"filed must have the filing date of each notice ({', '.join(numbers) or 'none'}), "
                        f"but it has {', '.join(filed) or 'none'}")
    for number, date in filed.items():
        if not is_iso_date(date):
            problems.append(f"filed: '{date}' for notice {number} is not a date (YYYY-MM-DD)")
            continue
        for lang, text in texts.items():
            stated = filing_dates(text, number, lang)
            if stated != {date}:
                example = "3765 (filed 2016-03-03)" if lang == "en" else "3765（2016年3月3日届出）"
                problems.append(f"filed has {date} for notice {number}, but the {lang} text has "
                                f"{', '.join(sorted(stated)) or 'no filing date beside the number'} (write it like {example})")
        for url, source in facts.items():
            notices = {fact for fact in source["facts"] if fact.startswith("notice:")}
            if (row.get("id") in source["entries"] and notices == {f"notice:{number.removeprefix('改-')}"}
                    and f"date:{date}" not in source["facts"] and not url.startswith(WITHOUT_FILING_DATE)):
                problems.append(f"filed has {date} for notice {number}, but {url} names this notice without this date "
                                "(data/known-issues/source-facts.json)")
    return problems


# What the two language files of an entry must share. These ways to write it count as the same: 2019-08-21, 21 August 2019 and
# 「2019年8月21日」; 571,000 and 「57万1千」. A range of codes needs a range in the other language, and a list needs a list.
# "360-degree" is a word and not a number. Years, numbers below 100, "12V" and "4WD" are left out as well: one language often
# leaves them to the context or writes them in words.
LINK = r"https?://[^\s)<>|]+"
JAPANESE_DAY = r"(?:(\d{4})年)?(?:(\d{1,2})月|(?<=日[〜～]))(\d{1,2})日(以降|まで)?"
ENGLISH_DAY = rf"(\d{{1,2}}) ({'|'.join(calendar.month_name[1:])}) (\d{{4}})"
DAY = r"\d{4}-\d\d-\d\d(?:以降|まで)?"
TEN_THOUSANDS = r"(\d[\d,]*(?:\.\d+)?)(?:[〜～](\d[\d,]*(?:\.\d+)?))?万(?:(\d)千)?"
NUMBER_OR_CODE = r"(?<![\dA-Za-z.,])(?:\d{1,3}(?:,\d{3})+|[\dA-Z]*\d[\dA-Z]*|[A-Z]{2,3}(?=-))(?!\d|-[a-z])"
NOT_COMPARED = r"(?:19|20)\d\d|\d+(?:[A-Z]|WD)|\d\d?|[A-Z]\d"


def shared_facts(text: str, lang: str) -> set[str]:
    """The links, whole dates, model codes and numbers from 100 on of a text, written in the same way for both languages."""
    facts = set(re.findall(LINK, text))
    text = re.sub(rf"{LINK}|\]\([^)]*\)", " ", text)
    year = month = "0"

    def day(match: re.Match) -> str:  # 「2019年8月21日〜9月9日」 and 「9月2日〜4日」 leave out what stays the same.
        nonlocal year, month
        year, month = match[1] or year, match[2] or month
        return f" {year}-{int(month):02d}-{int(match[3]):02d}{match[4] or ''} "

    def in_digits(match: re.Match) -> str:  # 「57万1千台」 is 571,000 and 「3〜8万円」 30,000 to 80,000.
        numbers = [float(n.replace(",", "")) for n in match.group(1, 2) if n]
        return " ".join(f"{round(n * 10_000) + int(match[3] or 0) * 1_000:,}" for n in numbers) + " "

    if lang == "ja":
        text = re.sub(TEN_THOUSANDS, in_digits, re.sub(JAPANESE_DAY, day, text))
    else:
        text = re.sub(ENGLISH_DAY, lambda m: f"{m[3]}-{list(calendar.month_name).index(m[2]):02d}-{int(m[1]):02d}", text)
    facts.update(re.findall(DAY, text))
    words = re.findall(NUMBER_OR_CODE, re.sub(DAY, " ", text))
    return facts | {word for word in words if not re.fullmatch(NOT_COMPARED, word)}


def shape(text: str) -> list[tuple[str, str]]:
    """The heading of each section, and how many points, table rows and lines that begin or end a box follow it."""
    def count(mark: str, part: str) -> int:
        return len(re.findall(mark, part, re.MULTILINE))
    return [(part.split("\n")[0], f"{count('^- ', part)} points, {count('^[|]', part)} table rows, {count('^```', part)} box lines")
            for part in text.split("\n## ")]


def language_problems(row: dict, texts: dict[str, str]) -> list[str]:
    """Compare the two language files of an entry: a wrong digit in one of them shows as something that only one has."""
    if set(texts) != {"en", "ja"}:
        return []
    names = {"en": "the English text", "ja": "the Japanese text", **(row.get("files") or {})}
    english, japanese = (shared_facts(texts[lang], lang) for lang in ("en", "ja"))
    # 「2020年12月23日以降」 can be "after 2020-12-22" in English, and 「2026年3月31日まで」 "before 2026-04-01".
    for fact in [fact for fact in japanese if fact.endswith(("以降", "まで"))]:
        japanese.remove(fact)
        date, step = fact[:10], datetime.timedelta(-1 if fact.endswith("以降") else 1)
        next_to_it = str(datetime.date.fromisoformat(date) + step) if is_iso_date(date) else date
        japanese.add(next_to_it if date not in english and next_to_it in english else date)
    problems = [f"{names[lang]} has {', '.join(sorted(facts))}, {names[second]} does not. Write it like 12,345, 2019-08-21 or "
                "2019年8月21日. If you cannot write the other language, say so in the pull request."
                for lang, second, facts in (("en", "ja", english - japanese), ("ja", "en", japanese - english)) if facts]
    for (heading, here), (_, there) in itertools.zip_longest(shape(texts["en"]), shape(texts["ja"]), fillvalue=("the end", "no section")):
        if here != there:
            problems.append(f"the two language files differ at '{heading}': {here} in {names['en']}, {there} in {names['ja']}")
            break
    checked = row.get("last_verified")
    for lang, words in (("en", "Sources checked"), ("ja", "出典確認日")):
        if checked and f"{words}: {checked}" not in texts[lang]:
            problems.append(f"last_verified is {checked}, but {names[lang]} does not say '{words}: {checked}'")
    return problems


def check_known_issues_index() -> None:
    ki_dir = ROOT / "data" / "known-issues"
    index_path = ki_dir / "index.yaml"
    index = build_brief_data.read_yaml(index_path)
    entries = index.get("entries", index) if isinstance(index, dict) else index
    if not isinstance(entries, list):
        fail(f"{index_path}: expected a list of entries")
        return
    facts = json.loads((ki_dir / "source-facts.json").read_text(encoding="utf-8"))

    listed_files: set[str] = set()
    by_hand = {name: build_entry_lists.by_hand((ki_dir / name).read_text(encoding="utf-8")) for name in build_entry_lists.LISTS.values()}
    for row in entries:
        row_id = row.get("id", "<missing id>")
        for field in REQUIRED_INDEX_FIELDS:
            if field not in row:
                fail(f"index.yaml [{row_id}]: missing field '{field}'")
        severity = row.get("severity")
        if severity not in VALID_SEVERITIES:
            fail(f"index.yaml [{row_id}]: invalid severity '{severity}' "
                 f"(expected one of {sorted(VALID_SEVERITIES)})")
        files = row.get("files") or {}
        texts: dict[str, str] = {}
        for lang in ("en", "ja"):
            rel = files.get(lang)
            if not rel:
                fail(f"index.yaml [{row_id}]: missing files.{lang}")
                continue
            listed_files.add(rel)
            if not (ki_dir / rel).is_file():
                fail(f"index.yaml [{row_id}]: files.{lang} -> '{rel}' does not exist")
                continue
            texts[lang] = (ki_dir / rel).read_text(encoding="utf-8")
            # Only a community entry, without checked sources, has a row by hand. The others stand in the generated tables.
            name = build_entry_lists.LISTS[lang]
            if (f"](./{rel})" in by_hand[name]) == bool(row.get("evidence_type")):
                fail(f"data/known-issues/{name}: {rel} has evidence_type, so take its row out of the table of community entries"
                     if row.get("evidence_type") else
                     f"data/known-issues/{name}: no row for {rel}. Add one to the table of community entries by hand, "
                     "or give the entry evidence_type and its sources in index.yaml")
            # The entry of a notice has one title. Older community entries and the comparison of the Step WGN
            # transmissions have a shorter one in the index.
            heading = texts[lang].split("\n")[0].removeprefix("# ")
            if lang == "en" and row.get("evidence_type") not in (None, "manufacturer_specification") and row.get("title") != heading:
                fail(f"index.yaml [{row_id}]: title differs from the heading of {rel}: '{heading}'")
        for problem in notice_date_problems(row, texts, facts) + language_problems(row, texts):
            fail(f"index.yaml [{row_id}]: {problem}")

    on_disk = {
        p.name for p in ki_dir.glob("*.md")
        if not p.name.startswith(("README", "TEMPLATE"))
    }
    for name in sorted(on_disk - listed_files):
        fail(f"data/known-issues/{name}: entry file not registered in index.yaml")
    for name in sorted(listed_files - on_disk):
        fail(f"index.yaml lists '{name}' but the file is not on disk")


def skill_dirs() -> list[Path]:
    skills_root = ROOT / "skills"
    return sorted(p for p in skills_root.iterdir() if p.is_dir())


def check_skill_folders() -> None:
    for skill in skill_dirs():
        for required in REQUIRED_SKILL_FILES:
            if not (skill / required).is_file():
                fail(f"skills/{skill.name}: missing {required}")
        yaml_path = skill / "skill.yaml"
        if not yaml_path.is_file():
            continue
        meta = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        if meta.get("name") != skill.name:
            fail(f"skills/{skill.name}/skill.yaml: name '{meta.get('name')}' "
                 f"!= folder name '{skill.name}'")
        declares_es = bool((meta.get("languages") or {}).get("es"))
        has_es = (skill / "README.es.md").is_file()
        if declares_es and not has_es:
            fail(f"skills/{skill.name}: skill.yaml declares languages.es "
                 f"but README.es.md is missing")
        if has_es and not declares_es:
            fail(f"skills/{skill.name}: README.es.md exists but skill.yaml "
                 f"does not declare languages.es")


def parse_version(text: str) -> tuple[int, ...]:
    return tuple(int(part) for part in text.split("."))


def check_versions() -> None:
    plugin = json.loads((ROOT / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
    marketplace = json.loads((ROOT / ".claude-plugin" / "marketplace.json").read_text(encoding="utf-8"))
    plugin_ver = plugin.get("version")
    market_ver = (marketplace.get("metadata") or {}).get("version")
    if plugin_ver != market_ver:
        fail(f"version mismatch: plugin.json={plugin_ver} "
             f"marketplace.json metadata.version={market_ver}")

    changelog = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    released = re.findall(r"^## \[(\d+\.\d+\.\d+)\]", changelog, flags=re.MULTILINE)
    if not released:
        fail("CHANGELOG.md: no release headings found")
        return
    latest = released[0]
    if plugin_ver and parse_version(plugin_ver) < parse_version(latest):
        fail(f"plugin.json version {plugin_ver} is older than the latest "
             f"CHANGELOG release {latest}")


def check_skill_tables() -> None:
    folders = {p.name for p in skill_dirs()}

    skills_index = (ROOT / "skills" / "README.md").read_text(encoding="utf-8")
    index_links = set(re.findall(r"\]\(\./([a-z0-9-]+)/\)", skills_index))
    if index_links != folders:
        fail(f"skills/README.md table out of sync: missing={sorted(folders - index_links)} "
             f"extra={sorted(index_links - folders)}")

    japanese_index = (ROOT / "skills" / "README.ja.md").read_text(encoding="utf-8").split("\n## ")[0]
    japanese_links = set(re.findall(r"\]\(\./([a-z0-9-]+)/README\.ja\.md\)", japanese_index))
    if japanese_links != folders:
        fail(f"skills/README.ja.md table out of sync: missing={sorted(folders - japanese_links)} "
             f"extra={sorted(japanese_links - folders)}")

    root_readme = (ROOT / "README.md").read_text(encoding="utf-8")
    readme_links = set(re.findall(r"\]\(\./skills/([a-z0-9-]+)/\)", root_readme))
    if readme_links != folders:
        fail(f"README.md skills table out of sync: missing={sorted(folders - readme_links)} "
             f"extra={sorted(readme_links - folders)}")


LANDING_CARD = re.compile(
    r"href=\"\{\{ '/skills/([a-z0-9-]+)/' \| relative_url \}\}\"[\s\S]*?"
    r"<span class=\"langs\">([^<]*)</span>"
)


def check_landing_languages() -> None:
    folders = {p.name for p in skill_dirs()}
    landing = (ROOT / "index.html").read_text(encoding="utf-8")
    seen: set[str] = set()
    for name, langs in LANDING_CARD.findall(landing):
        seen.add(name)
        if name not in folders:
            continue
        shows_es = "ES" in {part.strip() for part in langs.split("·")}
        has_es = (ROOT / "skills" / name / "README.es.md").is_file()
        if has_es and not shows_es:
            fail(f"index.html: skill card '{name}' has README.es.md but its "
                 f"language label is '{langs.strip()}' (add ES)")
        if shows_es and not has_es:
            fail(f"index.html: skill card '{name}' shows ES but "
                 f"skills/{name}/README.es.md does not exist")
    missing = folders - seen
    if missing:
        fail(f"index.html: no skill card with a language label for {sorted(missing)}")


def check_claude_ai_packaging() -> None:
    sys.path.insert(0, str(ROOT / "scripts"))
    import package_skills  # noqa: E402  (a sibling script, not an installed module)

    problems = package_skills.check()
    for problem in problems:
        fail(f"Claude.ai packaging: {problem}")
    if problems:
        return
    # Build every ZIP into a temporary folder and read it back as Claude would.
    import tempfile
    import zipfile

    with tempfile.TemporaryDirectory() as tmp:
        for folder in package_skills.skill_dirs():
            archive = zipfile.ZipFile(package_skills.build(folder, Path(tmp)))
            names = archive.namelist()
            if not names or any(not n.startswith(f"{folder.name}/") or n.count("/") != 1 for n in names):
                fail(f"Claude.ai packaging: {folder.name}.zip must hold only the folder {folder.name}/ and its files")
                continue
            text = archive.read(f"{folder.name}/SKILL.md").decode("utf-8")
            meta = yaml.safe_load(text.split("---\n")[1])
            if meta.get("name") != folder.name or len(meta.get("description", "")) > package_skills.MAX_DESCRIPTION:
                fail(f"Claude.ai packaging: {folder.name}.zip has a SKILL.md Claude.ai would refuse")
            if f"{folder.name}/README.md" not in names:
                fail(f"Claude.ai packaging: {folder.name}.zip lacks README.md, which SKILL.md asks Claude to read")


def check_generated_files() -> None:
    try:
        names = build_brief_data.outdated(build_brief_data.build())
    except (KeyError, TypeError, AttributeError) as error:  # data in a form that the builder does not expect
        fail(f"scripts/build_brief_data.py stops: {type(error).__name__}: {error}")
        return
    if names:
        fail(build_brief_data.advice(names))


def wildcard_defaults(config: dict) -> list[str]:
    """Jekyll 3 searches the whole source tree for such a path each time it looks up a default, about 30 times
    for each page. Four of them took two thirds of the build time."""
    paths = [str((row.get("scope") or {}).get("path", "")) for row in config.get("defaults") or []]
    return [path for path in paths if "*" in path]


def check_site_defaults() -> None:
    for path in wildcard_defaults(build_brief_data.read_yaml(ROOT / "_config.yml")):
        fail(f"_config.yml: the default for '{path}' slows the site build down; name the files or folders without '*'")


def check_conflict_marks() -> None:
    """Two branches with new data also meet in texts that no other check reads, such as CHANGELOG.md."""
    found = subprocess.run(["git", "grep", "-nIE", "--untracked", "^(<{7}|>{7}) "], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    for line in found.stdout.splitlines():
        path, number, _ = line.split(":", 2)
        fail(f"{path}: line {number} is a mark of a merge conflict")


FIRST_SECTION = {"en": "## The issue", "ja": "## 問題の内容"}


def check_problem_first() -> None:
    """Right below the title a reader meets what can happen, and only then which cars and dates are covered."""
    for path in sorted((ROOT / "data" / "known-issues").glob("*.md")):
        if path.name in ("README.md", "README.ja.md"):
            continue
        issue = FIRST_SECTION["ja" if path.name.endswith(".ja.md") else "en"]
        # The first heading and not only the order: no other check reads the headings of a community entry.
        found = re.search(r"^## .*", path.read_text(encoding="utf-8"), re.M)
        if not found or found.group() != issue:
            instead = f', not with "{found.group()}"' if found else ""
            fail(f'data/known-issues/{path.name}: begin with the section "{issue}"{instead}; its first sentence says what can happen, and the scope comes after it')


def main() -> int:
    for check in (check_known_issues_index, check_skill_folders, check_versions, check_skill_tables, check_landing_languages,
                  check_claude_ai_packaging, check_generated_files, check_site_defaults, check_conflict_marks,
                  check_problem_first):
        try:
            check()
        except (AssertionError, ValueError, FileNotFoundError) as error:  # these messages name the place
            if str(error) not in ERRORS:
                fail(str(error))
    if ERRORS:
        print(f"FAIL: {len(ERRORS)} problem(s) found\n")
        for err in ERRORS:
            print("  - " + err.replace("\n", "\n    "))
        print()
        for err in ERRORS:
            build_brief_data.annotate(err)
        return 1
    print("OK: all repository consistency checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
