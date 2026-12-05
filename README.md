# OshudhSathi · ওষুধসাথী

OshudhSathi shows how a patient in Bangladesh could report symptoms in Bangla and how a rural drug shop could check for danger signs and document a tablet sample that warrants follow-up. The proposal supports UN SDG Target 3.8 on access to safe, effective and affordable essential medicines.

[Open the live Round 1 prototype](https://oshudhsathi.adribmahmud.workers.dev/)

## Run the Round 1 walkthrough

```sh
bun install --frozen-lockfile
bun run dev
```

Run `bun run lint` to check types and `bun run build` to produce static files in `dist/`. Serve that directory with any static host. There are no environment variables or API keys.

- The prototype opens with **Full story**. Use the close button to reach the role picker. The story follows Rupa and Habib through seven chapters, from a Bangla voice report to the pharmacy’s review. You can play, pause, step through, restart or jump to a chapter. This player uses the original animation and browser assets from the team’s `final_prototype.zip`.
- **General user** offers eight bilingual patient stories. Select a story, then play it or step through its report, evidence and next action. The phone and system stages stay in sync. Completed triage stories can open the corresponding case at the pharmacy counter.
- **Pharmacy counter** animates two supplied Bangla reports into structured facts and a rule-based decision. Start with **Antibiotic request** and select **Read the follow-up**. The new report changes the danger sign and the decision. **Check this case** carries that report into the full checklist.
- **Triage** walks through three supplied cases in Bangla or English. Selecting a danger sign shows the referral pathway. The examples illustrate the interface and are not clinical instructions.
- **Pill screening** compares two supplied optical profiles against a reference. The 3D reader illustrates the hardware. The score is the sum of absolute differences over all 48 bins divided by the reference total. The threshold is for the example. Optical screening cannot verify chemical composition.
- **Review** lists the latest recorded decision per case, the signs behind it, and any sample flagged in the open session. Record a triage decision, then select **Explore pill screening** to open Sample B. Run the screening, flag the sample and select **Open session review**. Refreshing clears the session.

The published frontend loads only static assets. The story plays scripted interactions with supplied example data. It uses no backend, database, AI model, external API, microphone access or real-world referral/notification service.

## Sources and tools

- The optical reader is based on Fatima, Fajardo, Sadhu and Grover, [Disintegration fingerprinting](https://www.medrxiv.org/content/10.1101/2025.08.15.25333621v1), Grover Lab, UC Riverside. The sample arrays and example threshold came with the original project. The homepage image is a still of the project’s own Three.js reader, captured while viewing Sample A at minute 9.
- Case concepts come from the project's existing materials, which reference WHO IMCI general danger signs and DGHS Bangladesh's 2021 standard treatment guidelines on antibiotic use.
- The initial source came from a Google AI Studio export. OpenAI Codex assisted with the redesign and testing. No fully AI-generated images or videos are included in this frontend.
- The frontend uses React, Vite, Three.js, Tailwind CSS, and Lucide. DM Sans, Newsreader and Hind Siliguri are bundled under their SIL Open Font licenses in `src/fonts/`.

The project code uses the [MIT License](LICENSE).
