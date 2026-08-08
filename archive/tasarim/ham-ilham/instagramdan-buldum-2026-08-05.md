Review our codebase to identify async operations that do not properly handle client cancellation, leading to orphaned background tasks (zombie processes/queries).

### Background & Context
When a client closes a page, navigates away, or aborts an HTTP request, background operations (e.g., database queries, external API calls, heavy CPU/memory computations) often continue running on the server until completion unless explicitly canceled. We need to audit and enforce proper cancellation mechanics to save server resources and prevent unnecessary load.

### Key Objectives & Audit Criteria
1. **Identify Uncanceled Async Tasks:** Scan API routes, controllers, and background workers for long-running async tasks or external network requests (e.g., database reads/writes, HTTP fetch calls, heavy data processing) that ignore cancellation signals.
2. **Implement Language/Framework Native Cancellation:**
   - **Node.js / JS / TS:** Propagate `AbortController` / `AbortSignal` to fetch calls, DB drivers, or async pipelines.
   - **C# / .NET:** Pass `CancellationToken` down to async methods and check `CancellationToken.IsCancellationRequested` or call `ThrowIfCancellationRequested()`.
   - **Java:** Handle `Future.cancel()` / `Thread.currentThread().isInterrupted()` or reactive signals (e.g., Mono/Flux cancellation).
   - **Python (asyncio):** Handle `asyncio.Task.cancel()` and clean up resources within `asyncio.CancelledError` blocks.
3. **Safety Check (Critical Operations):** Ensure transactional or state-critical operations (e.g., payment processing, order generation, database commits) are **NOT** naively aborted mid-flight if doing so creates partial writes or data inconsistencies. Apply cancellation only to safe, read-heavy, or non-atomic tasks, or wrap critical tasks in proper database transactions/cleanup handlers.

### Required Deliverables
1. List all high-risk endpoints or async routines currently prone to running as orphaned tasks upon client disconnect.
2. Refactor these instances to accept and react to client/request cancellation signals properly.
3. Provide a brief breakdown of the changes made and highlight any critical stateful paths intentionally left non-cancelable for data consistency.

Audit our request processing pipeline and existing middleware setup to ensure all authentication, authorization, rate limiting, and global request/response handling are centralized and correctly ordered.

### Background & Context
Handling cross-cutting concerns (like token validation, role checks, rate limits, logging, and response formatting) inside individual route handlers leads to redundant code, high maintenance overhead, and dangerous security gaps if an endpoint misses a check. We need to centralize these responsibilities into an ordered middleware pipeline so that incoming requests are validated *before* reaching core business logic.

### Key Objectives & Pipeline Audit
1. **Audit Route Handlers for Redundant Logic:** Scan controllers and route handlers to identify repeated checks (e.g., manual JWT decoding, role checks, IP rate limiting) that should be stripped out and delegated to global or route-level middleware.
2. **Verify & Enforce Middleware Pipeline Order:** Ensure the execution flow follows a strict logical sequence. Standard recommended order:
   - **Rate Limiting:** Drop abusive/throttled traffic before wasting CPU on token validation.
   - **Authentication:** Verify identity (e.g., validate JWT/session) and attach the user context to the request.
   - **Authorization:** Check permissions/roles against the authenticated user context.
   - **Logging & Tracing:** Record structured request metadata (or initialize request correlation IDs early in the stack).
3. **Centralize Response & Error Handling:** Ensure outbound responses, global error catching, custom header injections, and payload formatting are handled uniformly at the middleware layer rather than duplicated across endpoints.
4. **Identify Security Gaps:** Check for any exposed or unprotected endpoints that were accidentally left out of the middleware execution chain.

### Required Deliverables
1. A summary of endpoints currently performing redundant guard/validation logic inside business handlers.
2. A refactored or proposed middleware configuration/pipeline showing the exact execution order.
3. Code changes centralizing authentication, authorization, and error handling for affected routes while maintaining clean, isolated route controllers.

Audit our repository configuration and initialize a project-level steering file (such as `project rules` or `BehaviorSkillsClaude.md`) to establish persistent behavioral rules and execution constraints for Claude Code.

### Background & Context
During multi-step AI-assisted development sessions, LLM coding assistants can drift from initial constraints—overcomplicating lightweight tasks, declaring incomplete features as finished, hallucinating non-existent library APIs, or ignoring explicit architectural instructions. We need to define a single, persistent root configuration file that enforces strict operational rules across all Claude Code CLI sessions.

### Key Objectives & Core Constraints to Enforce
1. **Prevent Task Over-Engineering:** Require minimal, idiomatic, and simple implementations. Prohibit introducing unnecessary abstraction layers, external packages, or complex architectural shifts unless explicitly requested.
2. **Strict Instruction Adherence & Grounding:** Force strict compliance with active prompt requirements. Prohibit inventing APIs, non-existent SDK methods, or unverified package utilities; mandate relying on real, verified dependencies present in the project tree.
3. **Verified Task Completion:** Ban reporting tasks as complete when work remains unfinished. Require clear verification (e.g., executing relevant tests, checking type definitions, or running build scripts) before marking a deliverable as done.
4. **Context & Style Alignment:** Centralize core project conventions (e.g., directory structure, naming rules, tech stack choices, preferred testing frameworks) to eliminate repetitive system-prompting in everyday tasks.

### Required Deliverables
1. A production-ready `project rules` (or equivalent behavioral rules file) tailored to this repository and placed in the project root.
2. Clear, prioritized sections covering:
   - Core Behavioral Rules (simplicity, hallucination prevention, completion criteria).
   - Environment & Tooling Constraints (build commands, linting, test scripts).
   - Codebase Style & Architectural Patterns.
3. Verification that Claude Code correctly ingests and respects these rules at session start without conflicting with existing workspace settings.

Audit our UI component system and refine/implement our Context Menu implementation to ensure robust viewport collision handling, intent-based action grouping, robust submenu interaction, full keyboard accessibility, and mobile long-press parity.

### Background & Context
A context menu should function as a complete UX engineering system rather than a naive absolute-positioned popup list. Unhandled edge-cases—such as menus clipping off-screen, submenus closing during diagonal mouse movement, unorganized flat lists, or missing touch/keyboard accessibility—severely degrade application usability. We need to audit our existing context menu architecture against modern web/desktop interaction standards.

### Key Objectives & UX Standards to Enforce
1. **Collision Handling & Viewport Anchoring:**
   - Measure available screen real estate dynamically before rendering.
   - Automatically flip axes (top-to-bottom, left-to-right) or clamp coordinates so the menu remains fully visible within the viewport bounds relative to the cursor anchor point.
2. **Intent-Based Action Structuring:**
   - Group actions visually using semantic dividers (e.g., standard file/object ops, sharing actions, secondary utilities).
   - Separate high-friction or destructive actions (e.g., Delete, Revoke) into a distinct section at the bottom using explicit destructive styling indicators.
3. **Submenu Hover Intent ("Safe Triangle"):**
   - Implement dynamic hit-testing (or use established pointer-tracking algorithms/libraries) to create an invisible triangular safe area between the active trigger and open submenu.
   - Prevent premature submenu closure when the cursor moves diagonally toward the submenu pane.
4. **Keyboard & Screen Reader Accessibility:**
   - Support full arrow key navigation (`Up`/`Down` for items, `Right` to expand submenu, `Left` to collapse back).
   - Enable typeahead jump-to-item using keypresses (e.g., press `D` to highlight Duplicate).
   - Handle the `Escape` key gracefully to close only the active focus level before closing the parent menu.
5. **Cross-Platform Mobile Parity:**
   - Abstract the menu trigger mechanism to support both desktop right-click (`contextmenu` event) and mobile long-press gestures.
   - Render actions consistently across viewports (e.g., standard contextual dropdown on desktop vs. touch-friendly bottom sheet overlay on mobile screens).

### Required Deliverables
1. An audit of our current context menu component(s) highlighting gaps in accessibility, collision logic, submenu stability, or mobile adaptation.
2. Refactored context menu component code (or integration of a compliant headless UI primitive like Radix UI / Floating UI) meeting all 5 UX requirements.
3. Demonstration or test verification showing correct viewport clamping, safe-triangle pointer behavior, arrow-key focus traps, and touch/long-press behavior.

Audit our web/mobile application interfaces to identify high-latency operations and implement perceptual UX patterns—specifically Skeleton Screens, Optimistic UI updates, and Non-Linear Progress Indicators—to make the application feel immediate and responsive.

### Background & Context
Actual network latency or heavy backend processing cannot always be eliminated, but user perception of speed depends heavily on interface feedback. Relying on blank states, blocking spinners, or waiting for full server round-trips before updating the UI creates a sluggish user experience. We need to audit key user journeys and implement frontend perceptual techniques so the app feels instant, predictable, and responsive.

### Key Objectives & UX Engineering Principles
1. **Implement Skeleton Screens for Data Loading:**
   - Replace blocking full-page spinners or blank whitespace with structural skeleton loaders matching the incoming content layout (e.g., text lines, card containers, avatar circles).
   - Ensure skeletons flash instantly on route transitions or data queries to ground the user’s visual expectation and reduce perceived wait times.
2. **Apply Optimistic UI Updates for Low-Risk Actions:**
   - Audit user interactions (e.g., toggle buttons, likes/bookmarks, inline edits, non-critical status updates, item additions) where backend failure rates are low.
   - Mutate UI state locally and immediately upon user action before awaiting API resolution.
   - Build robust rollback mechanisms (e.g., toast alerts with auto-revert state) to gracefully handle rare server-side failures or network drops.
3. **Use Non-Linear & Micro-Feedback Progress Indicators:**
   - For file uploads, complex async computations, or multi-step processing tasks, implement non-linear progress animations (e.g., rapid initial movement up to ~70-80% followed by a gradual crawl) to leverage psychological momentum.
   - Provide clear micro-copy or dynamic stage labels (e.g., "Uploading...", "Processing...", "Finishing up...") rather than static linear progress indicators.
4. **Combined Pipeline Verification:**
   - Review high-friction actions (e.g., file uploads, media posts, form submissions) to combine instant layout placeholders, optimistic state updates, and dynamic progress feedback into a cohesive flow.

### Required Deliverables
1. An audit listing core views and action triggers currently bottlenecked by blocking spinners or unhandled network latency.
2. Refactored UI components incorporating skeleton fallbacks, optimistic mutation patterns with automatic rollback capabilities, and dynamic progress indicators.
3. Demonstration or visual comparison verifying that key user flows provide instant visual feedback without breaking data consistency during network failures.

Audit our web application's CSS and interactive component styles to eliminate "sticky hover" bugs on mobile devices, ensure touch targets meet accessibility standards, and restructure hidden hover actions for touch interfaces.

### Background & Context
Relying on `:hover` states to reveal critical actions (e.g., favorite, delete, quick view, action menus) works well on desktop, but breaks on touch-screen devices. Mobile browsers simulate hover by triggering `:hover` on the first tap without executing the click event, requiring a frustrating "second tap" from the user. We need to audit our design system and utility classes to ensure touch inputs and desktop mouse interactions are handled cleanly according to capability rather than device user-agents.

### Key Objectives & UX Engineering Fixes
1. **Scope Hover Effects using Media Queries:**
   - Audit all CSS/Tailwind `:hover` rules across cards, tables, and item lists.
   - Restructure hover styles using native capability queries—specifically `@media (hover: hover) and (pointer: fine)`—so hover effects, transitions, and hover-revealed triggers only apply on devices with true precision pointing devices.
   - Use `@media (pointer: coarse)` to explicitly target touch-first viewports without relying on fragile JavaScript user-agent detection.
2. **Expose Primary Actions on Mobile:**
   - Ensure critical user actions are never hidden behind hover-only states on mobile screens.
   - For touch viewports, move primary actions into persistently visible element layers, mobile swipe-action triggers, or accessible context sheets / action sheets.
3. **Enforce Minimum 44x44px Touch Targets:**
   - Audit small visual components (e.g., 16-20px icons, close buttons, action menus, toggles).
   - Ensure touch targets meet the minimum recommended 44x44px hit area by applying structural padding, invisible touch-area pseudos (`::before`/`::after`), or larger container dimensions while keeping the visual icon size intact.
4. **Touch-First Gesture & Sheet Adapters:**
   - Abstract hover-revealed desktop popups into mobile-native tap patterns, long-press actions, or bottom sheets on small screens.

### Required Deliverables
1. An audit report of components currently impacted by sticky hover, hidden primary actions, or undersized touch target hitboxes.
2. Refactored CSS/component code replacing raw `:hover` states with pointer/hover capability queries.
3. Verification that interactive elements work seamlessly across both touch (single-tap resolution, 44px hit areas) and desktop mouse environments without sticky states.

Audit our application's form and text editor persistence mechanisms to refactor/implement a robust, 5-pillar Autosave UX Engineering System—covering debouncing, explicit state transitions, offline queuing, conflict resolution, and exit guards.

### Background & Context
Naively firing API calls on every keystroke or relying on simple "save on blur" patterns leads to server spam, silent data loss during network drops, and user distrust when saving state is unclear. A production-grade autosave system must function as a reliable state machine that safely queues local edits, handles offline scenarios gracefully, prevents multi-tab overwrites, and transparently communicates status to the user.

### Key Objectives & UX Engineering Pillars
1. **Debounced Network Writes:**
   - Implement timing-controlled saves (e.g., 800ms to 1200ms debounce window after the last user input).
   - Ensure input events reset the timer cleanly, sending a single consolidated payload once typing pauses.
2. **Explicit Status Pill (State Machine):**
   - Model the status indicator as a deterministic finite state machine with clear, visual states: `Unsaved Changes` -> `Saving...` -> `Saved` -> `Offline (Pending)` -> `Error`.
   - Never mock or spoof a "Saved" state before the backend HTTP 200/201 acknowledgment or local offline storage lock is confirmed.
3. **Offline Queue & Local Persistence:**
   - Intercept network drops (`navigator.onLine` / fetch failures) and persist pending mutations locally (e.g., via `IndexedDB` or `localStorage`).
   - Display an offline badge indicating queued edits (e.g., "3 unsaved edits stored offline").
   - Automatically drain and flush the pending queue in FIFO (first-in, first-out) order as soon as connection is re-established.
4. **Multi-Tab Conflict Resolution:**
   - Detect concurrent edits across browser tabs/sessions (e.g., using timestamps, vector clocks, or `BroadcastChannel` APIs).
   - Prevent silent "last-write-wins" data overwrites by either performing automatic merging or presenting an explicit conflict-resolution modal before saving.
5. **Unsaved Exit Navigation Guard:**
   - Attach browser exit listeners (`beforeunload` event) and router navigation guards whenever dirty/unsaved state exists.
   - Prompt users with a confirmation dialog before closing the tab or navigating away while a save operation is in flight or pending.

### Required Deliverables
1. An architectural audit of all existing form/document auto-persistence logic across the codebase.
2. Refactored state machine and hook/component code managing debounced saves, local queue fallbacks, and exit protection.
3. Demonstration verifying that offline edits flush correctly upon reconnect, multi-tab conflicts are guarded, and the status indicator reliably reflects reality.

Audit our UI component system and refine/implement our Context Menu implementation to ensure robust viewport collision handling, intent-based action grouping, robust submenu interaction, full keyboard accessibility, and mobile long-press parity.

### Background & Context
A context menu should function as a complete UX engineering system rather than a naive absolute-positioned popup list. Unhandled edge-cases—such as menus clipping off-screen, submenus closing during diagonal mouse movement, unorganized flat lists, or missing touch/keyboard accessibility—severely degrade application usability. We need to audit our existing context menu architecture against modern web/desktop interaction standards.

### Key Objectives & UX Standards to Enforce
1. **Collision Handling & Viewport Anchoring:**
   - Measure available screen real estate dynamically before rendering.
   - Automatically flip axes (top-to-bottom, left-to-right) or clamp coordinates so the menu remains fully visible within the viewport bounds relative to the cursor anchor point.
2. **Intent-Based Action Structuring:**
   - Group actions visually using semantic dividers (e.g., standard file/object ops, sharing actions, secondary utilities).
   - Separate high-friction or destructive actions (e.g., Delete, Revoke) into a distinct section at the bottom using explicit destructive styling indicators.
3. **Submenu Hover Intent ("Safe Triangle"):**
   - Implement dynamic hit-testing (or use established pointer-tracking algorithms/libraries) to create an invisible triangular safe area between the active trigger and open submenu.
   - Prevent premature submenu closure when the cursor moves diagonally toward the submenu pane.
4. **Keyboard & Screen Reader Accessibility:**
   - Support full arrow key navigation (`Up`/`Down` for items, `Right` to expand submenu, `Left` to collapse back).
   - Enable typeahead jump-to-item using keypresses (e.g., press `D` to highlight Duplicate).
   - Handle the `Escape` key gracefully to close only the active focus level before closing the parent menu.
5. **Cross-Platform Mobile Parity:**
   - Abstract the menu trigger mechanism to support both desktop right-click (`contextmenu` event) and mobile long-press gestures.
   - Render actions consistently across viewports (e.g., standard contextual dropdown on desktop vs. touch-friendly bottom sheet overlay on mobile screens).

### Required Deliverables
1. An audit of our current context menu component(s) highlighting gaps in accessibility, collision logic, submenu stability, or mobile adaptation.
2. Refactored context menu component code (or integration of a compliant headless UI primitive like Radix UI / Floating UI) meeting all 5 UX requirements.
3. Demonstration or test verification showing correct viewport clamping, safe-triangle pointer behavior, arrow-key focus traps, and touch/long-press behavior.

Audit our application's notification layer to refactor/implement a unified Notification UX System, enforcing the "severity dictates the surface" pattern across Toasts, Banners, Modals, and Badges, alongside strict lifecycle and stacking behaviors.

### Background & Context
Treating notifications as ad-hoc popups leads to user interruption fatigue, overlapping UI elements, or missed critical alerts. A production-grade notification system must match the message's severity level to the correct visual surface (Toast, Banner, Modal, or Badge), manage auto-dismissal lifecycles predictably, and prevent visual clutter through controlled stacking rules.

### Key Objectives & UX Architecture Rules
1. **Severity-to-Surface Mapping:**
   - **Toasts (Low Severity / Operational Feedback):** Use non-blocking, temporary toasts for non-critical confirmations (e.g., "Copied to clipboard", "Settings saved"). Ensure they auto-dismiss cleanly without requiring explicit user interaction.
   - **Banners (Medium Severity / System Context):** Position persistent, non-blocking top-of-screen or inline banners for contextual/system alerts (e.g., "Subscription renewal pending", "API key expiring"). Require manual dismissal or resolution.
   - **Modals (High Severity / Destructive & Guarded Actions):** Restrict blocking modal overlays strictly to critical user interventions requiring explicit confirmation (e.g., destructive actions, unsaved data overwrite warnings, payment failures). Prohibit using modals for passive informational alerts.
   - **Badges (Low Severity / Passive Updates):** Utilize quiet, persistent indicator dots or counters (e.g., unread message counts, background job completions) attached to navigation icons or workspace headers.
2. **Lifecycle & Persistence Controls:**
   - Configure dynamic display durations based on content length and severity (e.g., standard text toasts auto-dismiss in 4-5s; error toasts remain until dismissed or timed out with clear action targets).
   - Ensure interactive notifications pause their auto-dismiss timers on mouse hover or focus.
3. **Stacking & Queue Management:**
   - Prevent UI overlap and "trainwreck" visual noise by implementing a deterministic notification manager/queue.
   - Limit visible simultaneous toasts (e.g., max 3 active toasts at once) and slide/fade out older items gracefully as new ones enter.
4. **Accessibility & Focus Management:**
   - Ensure modals trap focus appropriately and handle `Escape` key dismissal.
   - Assign proper ARIA attributes (`role="status"`, `role="alert"`, `aria-live`) to toast and banner containers so screen readers receive appropriate urgency signals.

### Required Deliverables
1. An audit of all notification triggers, popups, and alert components across the codebase, identifying instances where severity and UI surface are mismatched.
2. A unified Notification Provider / Manager component (or integration of a compliant library like Sonner / Radix Toast) configured with strict surface, stacking, and auto-dismissal rules.
3. Code refactoring replacing misplaced alerts/modals with correct surfaces across key user workflows.

Audit our application's key UI patterns and navigation workflows against Jakob's Law to identify non-standard interface conventions, reduce cognitive friction, and align desktop and mobile interactions with platform expectations.

### Background & Context
Users spend most of their time on other applications, causing them to form mental models about where core controls live (e.g., shopping cart top-right on desktop, primary actions in reachable bottom bars on mobile, top-left brand logos linking home). Breaking established platform conventions for the sake of novelty forces users to learn a custom interface, creating unnecessary cognitive load. Innovation should focus on unique value propositions rather than reinventing foundational UI patterns.

### Key Objectives & UX Standards to Enforce
1. **Audit Core Structural Conventions:**
   - Scan key layout structures (e.g., header navigation, search bars, user profiles, shopping carts/checkouts, settings menus) across desktop and mobile views.
   - Flag any custom UI placements or non-standard visual patterns that deviate from established web/mobile design conventions.
2. **Align Platform & Device Mental Models:**
   - **Desktop Conventions:** Ensure primary navigation, user profile menus, notification triggers, and utility icons (like search or cart) reside in standard header locations (e.g., cart/profile in top-right).
   - **Mobile / Ergonomic Adaptations:** Audit touch ergonomics to ensure high-frequency triggers adapt to mobile platform norms (e.g., bottom tab bars, floating action buttons, thumb-reachable bottom sheets) rather than strictly forcing desktop top-header positioning onto smaller screens.
3. **Normalize Standard Micro-Interactions:**
   - Verify that standard affordances behave predictably (e.g., clicking logo returns home, search input supports `Cmd+K`/`Ctrl+K` shortcuts, primary CTA buttons occupy expected visual hierarchy).
4. **Isolate Creative Innovation:**
   - Standardize routine components (forms, navigation, tables, action placement) to minimize learning curves, preserving custom or creative UI elements solely for unique feature workflows that add distinct product value.

### Required Deliverables
1. An audit report of current pages or UI components where layout positioning, navigation patterns, or component behaviors violate common mental models.
2. Refactored UI layouts aligning desktop headers, mobile navigation bars, and utility placement with standard web/mobile design patterns.
3. Verification that routine user journeys (e.g., search, account management, checkout/submission flows) can be executed intuitively without extra cognitive friction.

