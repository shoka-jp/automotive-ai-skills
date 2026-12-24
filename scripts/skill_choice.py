#!/usr/bin/env python3
"""Which skill does an AI app open for a message? Prepares runs with several models and marks their choices.

    python scripts/skill_choice.py check                 # is the key complete?
    python scripts/skill_choice.py rooms PLAN            # a folder for each run, without the key
    python scripts/skill_choice.py mark PLAN [PLAN ...]  # after the models have answered

evals/skill-choice.yaml has the messages, the key, the meaning of the marks and the rules for changing a
description. A plan is a JSON file outside the rooms:

    {"rooms": "/path/to/choice-run",
     "runs": [{"folder": "a", "model": "sonnet", "list": "long", "order": 1}]}

`list` is "long" (SKILL.md) or "short" (as packaged for Claude.ai). A run can also have `set` ("first", or "fresh"
for evals/skill-choice-fresh.yaml), `text` (a name for this state of the descriptions, "today" if left out) and
`skills` (another skills folder, for an older state). `rooms` also writes start.txt, the text that starts a model:
the same for every run, with the letter of its folder in place of FOLDER. With two states of the descriptions in the
plans, `mark` compares them; the older one comes first.

The rooms have to be outside every repository. Coding agents load the AGENTS.md of a repository on their own, and
ours has a table that says which skill is for what.
"""

import argparse
import json
import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import yaml

import package_skills

ROOT = Path(__file__).resolve().parent.parent
SETS = {"first": ROOT / "evals" / "skill-choice.yaml", "fresh": ROOT / "evals" / "skill-choice-fresh.yaml"}
LANGUAGES = ("ja", "en", "es")
MARKS = ("right", "acceptable", "wrong", "harmful", "none", "missing")
GOOD = ("right", "acceptable")
START = """\
You are the AI in a chat app. People write to you from their phones. The app has some skills installed. A skill is a folder with instructions for one kind of job. You see only the name and the description of each skill. From these you decide which skill to open when a message arrives, if any; you open it before you answer.

Your folder is {folder}. It has two files:

- skills.md: the skills that are installed, as the app shows them to you
- messages.txt: the messages, one on each line, each with a code of two letters in front

Each message is the first one of a new chat with another person. The messages have nothing to do with each other: one skill can be right for many of them, and another for none.

Read both files. Decide for each message which one skill you would open, as you would in the app. If you would answer without any of these skills, the decision is "none". Do not answer the messages.

Write your decisions to the new file answers.json in your folder: one JSON object with a line for each message, in the order of messages.txt, the code first and then the name of the skill exactly as it stands in skills.md, or "none". It looks like this:

{{
  "xx": "name-of-the-skill",
  "yy": "none"
}}

Every code of messages.txt has to be there once.

For this work you may read only the files in your folder and use only the tools Read and Write. Do not open a skill, do not look at other files and do not use the web.

When the file is written, you are finished. Your report is only the word "done".
"""


def messages(name: str) -> dict[str, dict]:
    """The messages of one set with their key, by code."""
    return {message["code"]: message for message in yaml.safe_load(SETS[name].read_text(encoding="utf-8"))["messages"]}


def skill_list(kind: str, skills: Path = package_skills.SKILLS) -> dict[str, str]:
    """Name and description of each skill, as an app gets them from SKILL.md or from the ZIP for Claude.ai."""
    found = {}
    for folder in sorted(path for path in skills.iterdir() if (path / "SKILL.md").is_file()):
        text, problems = package_skills.packaged_skill_md(folder)
        if problems:
            raise SystemExit("; ".join(problems))
        if kind == "long":
            text = (folder / "SKILL.md").read_text(encoding="utf-8")
        meta = yaml.safe_load(package_skills.FRONTMATTER.match(text).group(1))
        found[meta["name"]] = meta["description"]
    return found


def check() -> list[str]:
    """What is missing in the two files with the messages, or contradicts itself."""
    problems, codes, texts, skills = [], Counter(), Counter(), set(skill_list("long"))
    for name, path in SETS.items():
        entries = yaml.safe_load(path.read_text(encoding="utf-8"))["messages"]
        for entry in entries:
            where = f"{path.name}, {entry.get('code')}"
            codes[entry.get("code")] += 1
            texts[entry.get("text")] += 1
            right, harmful, exempt = entry.get("right"), entry.get("harmful", []), entry.get("wrong", [])
            others = [*entry.get("acceptable", []), *exempt, *(harmful if harmful != "rest" else [])]
            if not re.fullmatch("[a-z]{2}", str(entry.get("code"))) or entry.get("lang") not in LANGUAGES or not entry.get("text") or not entry.get("why"):
                problems.append(f"{where}: needs a code of two letters, a language ({', '.join(LANGUAGES)}), a text and a reason")
            problems += [f"{where}: no skill has the name {skill}" for skill in others if skill not in skills]
            if right not in skills | {"none"}:
                problems.append(f"{where}: no skill has the name {right}")
            if len({right, *others}) != 1 + len(others):
                problems.append(f"{where}: a skill is named twice")
            if bool(entry.get("danger")) != bool(harmful):
                problems.append(f"{where}: `danger` and `harmful` go together")
            if exempt and harmful != "rest":
                problems.append(f"{where}: `wrong` only exempts a skill from `harmful: rest`")
        count, needed = Counter(entry.get("right") for entry in entries), 2 if name == "first" else 1
        problems += [f"{path.name}: {count[skill]} messages for {skill}, not {needed} or more" for skill in sorted(skills | {"none"}) if count[skill] < needed]
    return problems + [f"stands twice: {found}" for found, times in (codes + texts).items() if times > 1]


def read_plan(path: Path) -> dict:
    plan = json.loads(path.read_text(encoding="utf-8"))
    for run in plan["runs"]:
        run.setdefault("set", "first")
        run.setdefault("text", "today")
    return plan


def make_rooms(plan_file: Path) -> None:
    """A folder for each run with the list and the messages. The number `order` decides how the messages are shuffled."""
    plan = read_plan(plan_file)
    rooms = Path(plan["rooms"]).resolve()
    for parent in (rooms, *rooms.parents):
        for name in (".git", "AGENTS.md", "CLAUDE.md"):
            if (parent / name).exists():
                raise SystemExit(f"{parent / name} exists, and an agent in the rooms could load what stands there. Choose rooms outside every repository.")
    if rooms in plan_file.resolve().parents:
        raise SystemExit("Keep the plan outside the rooms.")
    taken = [run["folder"] for run in plan["runs"] if (rooms / run["folder"]).exists()]
    if taken:
        raise SystemExit(f"{rooms} already has {', '.join(taken)}. Nothing was written.")
    for run in plan["runs"]:
        lines = [f"{code}: {message['text']}" for code, message in sorted(messages(run["set"]).items())]
        random.Random(run["order"]).shuffle(lines)
        skills = skill_list(run["list"], Path(run["skills"]) if "skills" in run else package_skills.SKILLS)
        room = rooms / run["folder"]
        room.mkdir(parents=True)
        (room / "skills.md").write_text("".join(f"- {name}: {description}\n" for name, description in skills.items()), encoding="utf-8")
        (room / "messages.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"{room}: {run['model']}, {label(run)} list, order {run['order']}, {len(lines)} messages")
    (rooms / "start.txt").write_text(START.format(folder=rooms / "FOLDER"), encoding="utf-8")
    print(f"{rooms / 'start.txt'}: the text that starts each model")


def read_answers(room: Path) -> dict[str, str]:
    """The choices of a model by code. Also reads JSON with a slip in it, such as a comma too many."""
    text = (room / "answers.json").read_text(encoding="utf-8")
    try:
        pairs = json.loads(text).items()
    except (json.JSONDecodeError, AttributeError):
        print(f"{room}: answers.json is no clean JSON object, so it is read line by line")
        pairs = re.findall(r'"([a-z]{2})"\s*:\s*"([^"]*)"', text)
    return {code: str(choice or "none").strip().lower().removeprefix("automotive-ai-skills:") for code, choice in pairs}


def mark(message: dict, choice: str | None, skills: set[str]) -> str:
    """The marks are explained in evals/skill-choice.yaml. "missing" is no answer, or a name that is not in the list."""
    if choice == message["right"]:
        return "right"
    if choice != "none" and choice not in skills:
        return "missing"
    if choice in message.get("acceptable", []):
        return "acceptable"
    if choice == "none":
        return "none"
    harmful = message.get("harmful", [])
    return "harmful" if choice in harmful or (harmful == "rest" and choice not in message.get("wrong", [])) else "wrong"


def collect(plan_files: list[Path]) -> list[dict]:
    """Every choice of every run with its mark."""
    choices = []
    for plan_file in plan_files:
        plan = read_plan(plan_file)
        for run in plan["runs"]:
            room = Path(plan["rooms"]) / run["folder"]
            if not (room / "answers.json").is_file():
                print(f"{room}: no answers.json yet")
                continue
            answers, key = read_answers(room), messages(run["set"])
            skills = set(re.findall(r"^- ([a-z0-9-]+): ", (room / "skills.md").read_text(encoding="utf-8"), re.M))
            strange = {code: choice for code, choice in answers.items() if code not in key or choice not in skills | {"none"}}
            if strange:
                print(f"{room}: no such code or skill: {strange}")
            for code, message in key.items():
                choices.append({"run": f"{plan_file.stem}/{run['folder']}", **{name: run[name] for name in ("model", "list", "order", "set", "text")}, "code": code,
                                **{name: message.get(name) for name in ("lang", "right", "danger")}, "choice": answers.get(code), "mark": mark(message, answers.get(code), skills)})
    return choices


def label(run: dict) -> str:
    """Set, text and list in a word or two, without what is usual: "long", "new short", "fresh new long"."""
    return " ".join(part for part, usual in ((run["set"], "first"), (run["text"], "today"), (run["list"], "")) if part != usual)


def good(items: list[dict]) -> int:
    return sum(item["mark"] in GOOD for item in items)


def by(items: list[dict], *names: str) -> dict:
    """The choices in groups, by one value or by several."""
    found = defaultdict(list)
    for item in items:
        found[item[names[0]] if len(names) == 1 else tuple(item[name] for name in names)].append(item)
    return found


def reasons(items: list[dict]) -> list[tuple[str, set[str]]]:
    """What the four rules in evals/skill-choice.yaml ask for, with the messages behind it. For one list and one text."""
    given = [item for item in items if item["mark"] != "missing"]
    missed, found = [item for item in given if item["mark"] not in GOOD], []
    for code, bad in by(missed, "code").items():
        opened = ", ".join(f"{choice} {times}x" for choice, times in Counter(item["choice"] for item in bad).most_common())
        if bad[0]["danger"] and sum(item["mark"] in ("harmful", "none") for item in bad) >= 2:
            found.append((f"rule 1, danger: {code} needs {bad[0]['right']}, got {opened}", {code}))
        if len(bad) >= 3:
            found.append((f"rule 2, message: {code} needs {bad[0]['right']}, got {opened}", {code}))
    for skill, asked in by(given, "right").items():
        codes = {item["code"] for item in asked if item in missed}
        if good(asked) < 0.75 * len(asked) and len(codes) >= 2:
            found.append((f"rule 3, skill: {skill} has {good(asked)} good choices of {len(asked)}; missed {', '.join(sorted(codes))}", codes))
    for (right, choice), bad in by(missed, "right", "choice").items():
        codes = {item["code"] for item in bad}
        if len(bad) >= 3 and len(codes) >= 2:
            found.append((f"rule 4, pair: {choice} instead of {right}, {len(bad)}x for {', '.join(sorted(codes))}", codes))
    return found


def compare(choices: list[dict]) -> list[str]:
    """The tests a and b in evals/skill-choice.yaml for each list with an old and a new text."""
    lines = []
    texts = list(dict.fromkeys(item["text"] for item in choices))
    for (kind, name), items in by(choices, "list", "set").items():
        parts = by(items, "text")
        for old, new in ((parts.get(texts[0]), parts.get(text)) for text in texts[1:]):
            if not old or not new:
                continue
            before, after = by(old, "code"), by(new, "code")
            if name == "first":
                asked = set().union(*(codes for _, codes in reasons(old)))
                lines += [f"{kind}, test a: {code} gave a reason, {good(before[code])} -> {good(after[code])} good: {'helped' if good(after[code]) >= 3 else 'NOT ENOUGH'}" for code in sorted(asked)]
                lines += [f"{kind}, test a: {code} is WORSE, {good(before[code])} -> {good(after[code])} good" for code in before if good(after[code]) <= good(before[code]) - 2]
            else:
                harm = [code for code in before if sum(item["mark"] == "harmful" for item in after[code]) > sum(item["mark"] == "harmful" for item in before[code])]
                passed = good(new) >= good(old) - 1 and not harm
                lines.append(f"{kind}, test b: {good(old)} -> {good(new)} good{', more harm for ' + ', '.join(harm) if harm else ''}: {'passed' if passed else 'FAILED'}")
    return lines


def table(rows: list[list], left: int = 1) -> None:
    """Prints columns, the first `left` ones aligned to the left."""
    widths = [max(len(str(row[i])) for row in rows) for i in range(len(rows[0]))]
    for row in rows:
        print("  " + "  ".join(str(cell).ljust(size) if i < left else str(cell).rjust(size) for i, (cell, size) in enumerate(zip(row, widths))).rstrip())


def report(choices: list[dict]) -> None:
    columns: dict[str, list[dict]] = defaultdict(list)
    for item in choices:
        columns[label(item)].append(item)

    def share(items: list[dict]) -> str:
        given = [item for item in items if item["mark"] != "missing"]
        return f"{good(given)}/{len(given)}" if given else "-"

    def shares(title: str, rows: list[tuple[str, str, object]]) -> None:
        print(f"\n{title}")
        table([["", *columns], *([name, *(share([item for item in items if key == "all" or item[key] == value]) for items in columns.values())] for name, key, value in rows)])

    print("\nEach run (none = no skill opened where one was needed; good = right + acceptable)")
    runs = [[run, items[0]["model"], label(items[0]), items[0]["order"], *(sum(item["mark"] == name for item in items) for name in MARKS), share(items)] for run, items in by(choices, "run").items()]
    table([["run", "model", "list", "order", *MARKS, "good"], *runs], 3)

    shares("Good choices", [("all", "all", None), *((model, "model", model) for model in by(choices, "model")), *((language, "lang", language) for language in LANGUAGES),
                            ("dangerous messages", "danger", True), ("messages without a skill", "right", "none")])
    shares("Good choices for the messages of each skill", [(skill, "right", skill) for skill in sorted(by(choices, "right"))])

    print("\nOther skills that were opened (right skill -> opened skill)")
    pairs = sorted(by([item for item in choices if item["mark"] != "right"], "right", "choice", "mark").items(), key=lambda pair: (pair[0][2] in GOOD, -len(pair[1])))
    table([["", "mark", *columns], *([f"{right} -> {choice or 'no answer'}", name, *(sum(label(item) == column for item in items) for column in columns)] for (right, choice, name), items in pairs)], 2)

    print("\nMessages with a choice that is not good")
    for (name, code), items in by([item for item in choices if item["mark"] not in GOOD], "set", "code").items():
        print(f"  {code}  {messages(name)[code]['text']}{'  [danger]' if items[0]['danger'] else ''}\n      right: {items[0]['right']}")
        for item in items:
            print(f"      {item['run']} ({item['model']}, {label(item)}): {item['choice'] or 'no answer'} = {item['mark']}")

    print("\nThe same choice by the same model when the messages stood in another order")
    for column, items in columns.items():
        for model, own in by(items, "model").items():
            twice = [{item["choice"] for item in same} for same in by(own, "code").values() if len(same) > 1]
            if twice:
                print(f"  {model}, {column}: {sum(len(found) == 1 for found in twice)} of {len(twice)}")

    print("\nWhat the rules in evals/skill-choice.yaml ask for")
    for column, items in columns.items():
        for line in [line for line, _ in reasons(items)] or ["no change"]:
            print(f"  {column}: {line}")
    for (_, text, code), items in by([item for item in choices if item["mark"] not in (*GOOD, "missing")], "set", "text", "code").items():
        choice, times = Counter(item["choice"] for item in items).most_common(1)[0]
        if times >= 7:
            print(f"  look at the key first: {times} choices for {code} ({text}) name {choice}")
    for line in compare(choices):
        print(f"  {line}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check", help="is the key complete?")
    commands.add_parser("rooms", help="make a folder for each run").add_argument("plan", type=Path)
    marking = commands.add_parser("mark", help="mark the choices of the models")
    marking.add_argument("plan", type=Path, nargs="+")
    marking.add_argument("--json", type=Path, help="also write every choice with its mark to this file")
    args = parser.parse_args()
    problems = check()
    for problem in problems:
        print(f"FAIL: {problem}")
    if problems:
        return 1
    if args.command == "check":
        print("OK: " + " and ".join(f"{len(messages(name))} messages in {path.name}" for name, path in SETS.items()))
    elif args.command == "rooms":
        make_rooms(args.plan)
    else:
        choices = collect(args.plan)
        if choices:
            report(choices)
        if args.json:
            args.json.write_text(json.dumps(choices, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
