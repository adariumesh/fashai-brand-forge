# GEMINI.md – Code Polishing Instructions for Gemini CLI

## Objective
- Review the entire repository for code issues, including even minor warnings, code smells, and style inconsistencies.
- Apply fixes automatically where possible.
- If an error recurs after a fix attempt, try a different approach. If still unresolved, skip that instance and log the details.

## Workflow Instructions
1. **Scan all files** in the repository for:
   - Compilation/interpreter warnings (even minor)
   - Linting/style issues
   - Deprecated patterns or APIs
   - Potential bugs or anti-patterns

2. **For each issue:**
   - Attempt an automated fix.
   - If the fix fails or the error recurs:
     - Try an alternative solution.
     - If still unresolved, skip the issue and note it for reporting.

3. **Logging and Reporting:**
   - For every change or skipped issue, record:
     - File and line number
     - Type of issue
     - Action taken (fixed, alternative fix, skipped)
   - At the end of the process, generate a summary report in a file (e.g., `gemini_summary.md`), listing:
     - All changes made
     - Issues skipped and reasons
     - Recommendations for manual review

## Code Style & Quality Rules
- Follow [your preferred style guide] (e.g., PEP8 for Python, Google Java Style, etc.).
- Ensure all code passes linting and static analysis checks.
- Prefer clear, concise, and maintainable code.
- Add or update docstrings/comments as needed.

## Special Instructions
- Do not make changes that alter business logic unless explicitly fixing a bug.
- If a tool or dependency is missing, log the requirement and skip the related fix.
- Use the WriteFile tool to save the summary report as `gemini_summary.md`.

## Example Summary Entry
File: src/utils/helpers.py

Issue: Unused import warning

Action: Removed unused import

Status: Fixed

File: src/main.py

Issue: Deprecated API usage

Action: Tried fix, error persisted; tried alternative, still failed

Status: Skipped (see details)

text
undefined