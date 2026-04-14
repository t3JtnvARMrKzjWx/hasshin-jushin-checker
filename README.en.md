# Hasshin Jushin Checker

A minimal Chrome / Edge extension prototype that checks **readability**, **misreading risk**, and **likely audience reception** before posting on social media.

This is not just a proofreading tool.  
It is a prototype for checking **not only what you want to say, but how it may be read**.

## Purpose

On social platforms, even a factually correct message can fail because:

- it is too abstract for general readers,
- the subject is too broad and triggers unnecessary backlash,
- the tone feels overly categorical or hostile,
- high-literacy readers understand it one way while broader audiences read something else.

This extension aims to provide a lightweight pre-post check for such risks.

## Current Features

- Pulls text from likely post input fields on the current page
- Performs a lightweight heuristic analysis
- Displays:
  - readability
  - misreading risk
  - audience-layer notes
  - rewrite suggestions (official / broad audience / low-friction)

## Current Limitations

This is a **rule-based MVP**. It is still weak at:

- deep contextual understanding
- sarcasm and indirect tone detection
- political or cultural nuance analysis
- estimating actual flame-up probability
- precise audience cluster simulation

## Possible Next Steps

- LLM API integration
- Better support for X / Threads / Facebook / others
- More detailed audience-type analysis
- Templates for official communication
- Learning from posting history
- Better risk visualization
- Team workflow / approval integration

## Installation

1. Clone this repository or download it as a zip
2. Open Chrome or Edge
3. Go to the extensions page
4. Enable Developer Mode
5. Click “Load unpacked”
6. Select this folder

## Usage

1. Open a posting page
2. Open the extension popup
3. Click **Get current post text**  
   or paste text manually
4. Click **Analyze**
5. Review the results and revise before posting

## Design Principle

This project is **not** meant to rank people by intelligence.  
Its purpose is to reduce misunderstanding and friction by modeling **different reading layers and reception patterns**.

So the UI uses neutral labels such as:

- standard reading layer
- high-literacy layer
- emotional reaction risk
- likely misreading points

## Disclaimer

This tool does not replace final human judgment.  
Posting decisions, legal review, brand review, and risk acceptance remain the responsibility of the poster or organization.

## Contributions Welcome

This repository is a scaffold. Useful contributions include:

- UI improvements
- better input field detection
- better heuristics
- multi-language support
- LLM integration
- tests
- OSS polish

## License

MIT License
