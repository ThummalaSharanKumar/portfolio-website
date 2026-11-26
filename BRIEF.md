# BRIEF: Sharan Kumar Thummala, portfolio (v2, 2026-11-22)

## What the user asked for
- Keep background animations, add animations that follow the cursor.
- Clearer content: About, Projects, Education, Experience, Skills, Contact.
- Order the information the way hiring managers scan it. Make it feel magical.
- Earlier choices still hold: email, LinkedIn and GitHub only (no phone), no paid image generation.

## Section order (recruiter scan order)
1. Hero: name, availability, one-line pitch, two actions (projects, contact), GitHub and LinkedIn.
2. About: short bio plus quick facts (location, degree, CGPA, focus, what they're looking for).
3. Projects, as case studies (problem, what I built, result) with stack and code links:
   Nod Pass (startup, co-founder, nodpass.org; repo private so no code link); RegOps; Financial Regulation Platform + live TWRR demo; Mentor's Eye (live); HSI brain tumour; matching platform.
4. Experience as a timeline.
5. Education, research and certifications.
6. Skills, grouped.
7. Contact: email, copy email, GitHub, LinkedIn.

## Motion
- Background: a constellation field of drifting points (canvas). Near the cursor, points gather, turn amber and link up. Two slow glow fields lean toward the cursor.
- Cursor: a trailing ring (the real cursor stays), hero letters lift and glow under the pointer, card spotlight + border light + 3D tilt, magnetic buttons.
- Scroll: Lenis smooth scroll; masked word reveals on headings; pinned TWRR ledger; HSI bands fold 826 to 15; experience timeline line draws.
- Reduced motion: no smooth scroll, static field, no entrance animations.

## Stack
Plain HTML/CSS/JS. GSAP 3.13 (ScrollTrigger, SplitText), Lenis 1.1.13, from CDNs. No build step.

## Update 2026-11-26
- Added Nod Pass as the first project (case study plus a real run from the demo network) and as the first Experience entry.
- WorldLynk entry now covers operations plus platform maintenance and development since Nov 2026. Never publish WorldLynk security details.
