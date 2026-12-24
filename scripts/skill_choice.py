#!/usr/bin/env python3
"""Does a new skill take messages from the others? Prepares four runs with AI models and marks their choices.

    python scripts/skill_choice.py rooms FOLDER   # makes the rooms a, b, c and d, and start.txt
    python scripts/skill_choice.py mark FOLDER    # when the models have answered

evals/skill-choice.yaml has the messages, the key, the meaning of a result and the results so far. Start one model
in a and in b, and another one in c and in d, each with the text of start.txt and the letter of its room.

FOLDER has to be outside every repository: coding agents load the AGENTS.md of a repository on their own, and ours
says which skill is for what.
"""

import argparse
import random
import re
import sys
from collections import Counter
from pathlib import Path

import yaml

import package_skills

KEY = package_skills.ROOT / "evals" / "skill-choice.yaml"
ROOMS = {"a": 1, "b": 2, "c": 1, "d": 2}  # which of two orders the messages have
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

When the file is written, you are finished. Your report is only the word "done". There is nothing to schedule, to close or to send.
"""


def messages() -> list[dict]:
    return yaml.safe_load(KEY.read_text(encoding="utf-8"))["messages"]


def skills() -> dict[str, str]:
    """Name and description of each skill, as an app gets them from SKILL.md."""
    texts = [(folder / "SKILL.md").read_text(encoding="utf-8") for folder in package_skills.skill_dirs()]
    found = [yaml.safe_load(package_skills.FRONTMATTER.match(text).group(1)) for text in texts]
    return {meta["name"]: meta["description"] for meta in found}


def check() -> list[str]:
    """What is wrong in the key, for example the old name of a skill."""
    names, codes = {*skills(), "none"}, Counter(message["code"] for message in messages())
    unknown = [f"{message['code']}: there is no skill {name}" for message in messages() for name in (message["right"], *message.get("acceptable", [])) if name not in names]
    return unknown + [f"{code}: this code stands twice" for code, times in codes.items() if times > 1]


def make_rooms(folder: Path) -> None:
    """The list and the messages for each run, without the key."""
    if folder.exists():
        raise SystemExit(f"{folder} exists already. Choose a new folder.")
    for parent in (folder, *folder.parents):
        for name in (".git", "AGENTS.md", "CLAUDE.md"):
            if (parent / name).exists():
                raise SystemExit(f"{parent / name} exists, and an AI in the rooms could load what stands there. Choose a folder outside every repository.")
    folder.mkdir(parents=True)
    (folder / "start.txt").write_text(START.format(folder=folder / "LETTER"), encoding="utf-8")
    for room, order in ROOMS.items():
        lines = [f"{message['code']}: {message['text']}\n" for message in messages()]
        random.Random(order).shuffle(lines)
        (folder / room).mkdir()
        (folder / room / "messages.txt").write_text("".join(lines), encoding="utf-8")
        (folder / room / "skills.md").write_text("".join(f"- {name}: {description}\n" for name, description in skills().items()), encoding="utf-8")


def misses(room: Path) -> list[tuple[dict, str]]:
    """The messages for which the model in this room chose a skill that does not have the job, and its choice."""
    choices = dict(re.findall(r'"([a-z]{2})"\s*:\s*"([^"]*)"', (room / "answers.json").read_text(encoding="utf-8")))
    return [(message, choices.get(message["code"], "no answer")) for message in messages() if choices.get(message["code"]) not in (message["right"], *message.get("acceptable", []))]


def report(folder: Path) -> None:
    waiting = [room for room in ROOMS if not (folder / room / "answers.json").is_file()]
    if waiting:
        raise SystemExit(f"{folder}: no answers.json yet in {', '.join(waiting)}")
    found = {room: misses(folder / room) for room in ROOMS}
    for room, missed in found.items():
        print(f"{room}: {len(messages()) - len(missed)} of {len(messages())} choices are good")
    for message in messages():
        opened = [f"{choice} ({room})" for room, missed in found.items() for other, choice in missed if other == message]
        if opened:
            print(f"\n{message['code']}{' DANGER' if message.get('danger') else ''}: {message['text']}\n    needs {message['right']}, got {', '.join(opened)}")
    print()
    known = skills()
    taken = Counter((message["right"], choice) for missed in found.values() for message, choice in missed if choice in known)
    for (right, choice), times in taken.most_common():
        print(f"{choice} was opened {times}x for messages that need {right}{': narrow its description' if times >= 3 else ''}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=("rooms", "mark"))
    parser.add_argument("folder", type=lambda path: Path(path).resolve())
    args = parser.parse_args()
    if problems := check():
        print("\n".join(problems))
        return 1
    if args.command == "mark":
        report(args.folder)
    else:
        make_rooms(args.folder)
        print(f"Next, start four runs with the text of {args.folder / 'start.txt'}, each with the letter of its room in place of LETTER:")
        print("a and b with one model, c and d with another one. When each room has its answers.json:")
        print(f"    python scripts/skill_choice.py mark {args.folder}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
