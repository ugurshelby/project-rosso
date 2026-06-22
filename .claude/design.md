# ROSSO: DESIGN SYSTEM & AGENT INSTRUCTION MANUAL (design.md)

> **AGENT DIRECTIVE:** This document outlines the strict UI/UX guidelines for the "Rosso" project. It merges Skeuomorphism, Neobrutalism, and Memphis design styles into a "Modern Industrial Sophistication" aesthetic. You must follow these rules strictly for all frontend generation, CSS styling, and component creation. Do not use generic AI styling [6]; adhere to the specified constraints.

## 1. CORE DESIGN PHILOSOPHY & PSYCHOLOGY
Rosso is not just a website; it is a "Music Data Laboratory" and a "Premium Hi-Fi Vault". 
*   **The Halo Effect (50ms Rule):** The UI must instantly convey authority, technical precision, and luxury [5]. The Hero sections must be meticulously clean to establish absolute trust [7].
*   **Cognitive Fluency (Whitespace):** Do not clutter [8]. Use extreme whitespace (negative space) around all components. In physical terms, crowded spaces mean "cheap/discount", whereas isolated objects in wide spaces mean "luxury/gallery" [1, 9]. 
*   **The Peak-End Rule (Micro-interactions):** The static interface is a lab; the interactions are the "sparks". Use purposeful micro-interactions (like the Amber glow) to create moments of delight [10].

## 2. HARMONIZING THE TRI-STYLE SYSTEM (Stillerin Çatışmasını Önleme Kuralları)
To prevent Skeuomorphism, Neobrutalism, and Memphis from clashing, each style has a strictly fenced domain:

*   **Neobrutalism (For Structure & Data):** Use for layout, cards, and data tables. Apply thick, high-contrast, confident borders. This provides the brutalist "Archive/Lab" structure [11].
*   **Skeuomorphism (For Interaction Only):** Use *only* on interactive elements (buttons, switches, gauges). Apply subtle "pressed/in-set" (inner shadow) or "raised/out-set" (drop shadow/bevel) effects. This gives the user the feeling of "physical manipulation" of music data. **Rule:** Never apply skeuomorphism to layout containers; never apply brutalist flat borders to interactive knobs. Do not mix icon styles inconsistently [12].
*   **Memphis (For Emotion & Motion Only):** Use *only* in background layers of "celebratory" or data-heavy summary screens (like the Recap/Dashboard). Use low-opacity, transparent, subtly moving geometric shapes (e.g., data flow zig-zags) to break the static brutalist layout without increasing cognitive load [8]. 

## 3. COLOR PALETTE & LIGHTING (60-30-10 Kuralı)
Follow the 60-30-10 distribution rule strictly to maintain visual hierarchy [13].
*   **60% Base (Dark Mode):** Deep, neutral dark tones (e.g., almost black, dark charcoal). 
*   **30% Secondary:** Muted industrial grays for structural brutalist borders and panel backgrounds.
*   **10% Accent (Amber "Light"):** Use Amber strictly as an accent/light source. 
*   **Interaction Lighting (The Amber Glow):** On "hover" or "active" states, add a subtle, blurred Amber glow (drop-shadow/box-shadow with high blur radius) behind buttons or specific data nodes. It must feel like an analog bulb lighting up, making the interface a "living organism".
*   **Prohibition:** NEVER use "Ghost Buttons" (buttons with only outlines and no fill), as they destroy conversion and clickability [14]. Call to actions must be highly visible [15].

## 4. TYPOGRAPHY: THE ARCHIVAL INDEX [11]
Typography must separate readable data from technical atmosphere.
*   **Body & Descriptions:** Use a clean, modern Sans-Serif font (e.g., Inter, SF Pro). Must be highly legible. Always prioritize scannability (bold key terms, keep paragraphs short) [16].
*   **Technical Headers & Metadata:** Use a Monospace font (typewriter style) with wide letter-spacing (tracking). Apply this to sections like "initiation protocol", "vault access", data labels, and timestamps. This enforces the "Archival/Laboratory" identity.
*   **Hierarchy:** Enforce strict visual hierarchy (Size and Weight). Make H1s distinctly large. Do not rely on users reading in an "F-pattern"; guide their eyes through size and contrast [15, 17].

## 5. SPECIFIC SCREEN DIRECTIVES
### 5.1. Recap Screen -> "The Dashboard"
*   Transform standard data visualization into physical instrumentation.
*   Display raw data (e.g., platform matches, loss percentages) using skeuomorphic gauges, dials, or analog radio frequency scales.
*   Behind these gauges, deploy the **Memphis** elements (transparent, moving geometric shapes) to represent chaotic data energy being "processed" by the precise analog instruments.

### 5.2. Migration & Analytics Forms (3-Step Processes)
*   Enclose steps in heavily bordered, high-contrast Neobrutalist containers.
*   Use "raised/out-set" skeuomorphic icons for the migration/automation steps so the user feels they are physically plugging in cables or pressing physical archive buttons.

## 6. ACCESSIBILITY & PERFORMANCE
*   **Accessibility First:** Ensure the thick Neobrutalist borders and Amber text meet WCAG contrast ratios. Interactive elements (skeuomorphic buttons) must have a minimum touch target size of 44x44pt [18, 19].
*   **Performance:** The Memphis background animations must be optimized (e.g., CSS transforms or lightweight SVG animations) to ensure the page loads in under 3 seconds [20]. Do not use overly complex 3D rendering that bloats the site [21].

## 7. CLAUDE / AGENT IMPLEMENTATION RULES
*   When generating Tailwind/CSS, always define custom utility classes for the `amber-glow` and `brutalist-border`.
*   Keep the DOM structure clean. Implement Whitespace using rem-based padding/margin utilities comprehensively (e.g., `p-12`, `gap-8`). 
*   Always include `aria-labels` on the skeuomorphic elements.