## FinTrack Enhancement Prioritization

### Tier 1: Immediate Impact & High Value

1.  **Highlight Language Selection:**
    *   **Why:** Already implemented but not visible. Making it prominent has a *huge* impact on accessibility and user adoption in a multilingual market with minimal development effort. It's a quick win with high user value.
    *   **Effort:** Low (mostly UI adjustments).
2.  **Transaction Import (CSV Upload):**
    *   **Why:** Manual data entry is a major pain point in any budgeting app. CSV import significantly reduces friction and improves user experience immediately. Bank sync is more complex, but CSV is a great first step.
    *   **Effort:** Medium (backend parsing, frontend upload UI).
3.  **Recurring Transactions Management:**
    *   **Why:** Automates a common financial task, improves forecasting accuracy, and reduces user effort. It's a foundational piece for more advanced automation.
    *   **Effort:** Medium (new model, CRUD API, UI).

### Tier 2: Significant Value & Strategic Differentiation

4.  **Net Worth Tracking:**
    *   **Why:** Provides a more holistic financial picture beyond just budgeting. It's a key feature for users serious about long-term financial health and can be a strong differentiator.
    *   **Effort:** Medium (new models for assets/liabilities, API, UI, calculations).
5.  **Personalized Insights & Recommendations:**
    *   **Why:** Moves the app from a data display tool to a proactive financial advisor. This is where "smart" comes in and significantly increases user engagement and perceived value.
    *   **Effort:** High (requires analysis of user data, rule-based or simple ML logic, notification triggers).

### Tier 3: Long-Term Vision & Robustness

6.  **Transaction Import (Bank Sync via API):
    *   **Why:** While high value, it's also high complexity due to third-party integrations, security, and compliance. It's a game-changer but should be tackled once the core is solid.
    *   **Effort:** Very High.
7.  **Debt Management Tools:**
    *   **Why:** Addresses a critical need for many users. Can be integrated once net worth and recurring transactions are solid.
    *   **Effort:** Medium to High.
8.  **Automated Testing & Dockerization:**
    *   **Why:** Essential for long-term maintainability, scalability, and reducing bugs. While not a direct user-facing feature, it's crucial for the app's health and future development speed. Should be integrated continuously.
    *   **Effort:** Ongoing/Medium.
9.  **Financial Education Content:**
    *   **Why:** Adds significant value as a platform, but can be integrated incrementally.
    *   **Effort:** Medium (content creation/curation, UI).
10. **Premium Features (Monetization):**
    *   **Why:** This is a business model decision. It should be considered once you have a strong set of free features that attract users and a clear understanding of what users would pay for.
    *   **Effort:** High (payment integration, feature gating).

# Goal Feature Enhancement Plan

## Phase 1: Core UX & Functionality Improvements

These changes will make the feature more engaging and useful right away.

### 1. Visual Progress Bars
- **What:** Replace the "Progress: X%" text with a graphical progress bar for each goal.
- **Why:** Provides an immediate, intuitive visual representation of progress.

### 2. "Add Contribution" Functionality
- **What:** Add an "Add Contribution" button to each goal to log a new contribution.
- **Why:** Creates a more realistic user flow than manually editing the total amount.
- **Backend Impact:** Requires a new API endpoint (`POST /api/goals/<id>/contribute`).

### 3. Contribution History
- **What:** Create a new database table to log every contribution. Allow users to view a history of their contributions.
- **Why:** Provides valuable feedback and a sense of accomplishment.
- **Backend Impact:** Requires a new `GoalContribution` model and an endpoint to fetch the history.

## Phase 2: Advanced Features (Future Consideration)

- **Goal Categorization & Icons:** Allow users to categorize goals (e.g., "Vacation," "Emergency Fund").
- **Automated Progress Tracking:** Link goals to specific savings accounts or budgets.
- **Smart Suggestions:** Recommend contribution amounts and timelines.

# Recurring Transactions Management

## Feature Description

This feature allows users to define and manage transactions that occur on a regular schedule (e.g., monthly rent, weekly salary, daily coffee subscription). By tracking recurring transactions, users can automate their financial planning, improve forecasting accuracy, and gain better insight into their predictable income and expenses.

## Core Functionality

-   **CRUD Operations:** Users can Create, Read, Update, and Delete recurring transaction entries.
-   **Detailed Scheduling:** Each recurring transaction includes:
    *   A description (e.g., "Monthly Rent", "Gym Membership").
    *   An amount.
    *   A frequency (e.g., "daily", "weekly", "monthly", "yearly").
    *   A start date.
    *   An optional end date.
    *   An optional link to a `BudgetItem` for automatic categorization.
-   **Categorization:** Recurring transactions can be assigned to specific budget items, ensuring that predictable income and expenses are automatically factored into budget tracking.

## Value Proposition

-   **Automated Planning:** Reduces manual data entry for regular financial events.
-   **Improved Forecasting:** Provides a clearer picture of future cash flow by accounting for predictable transactions.
-   **Better Budget Adherence:** Helps users stay on track with their budgets by pre-populating expected recurring items.

## Future Enhancements

-   **Automatic Transaction Generation:** Automatically create `Transaction` records in the main transactions list based on the recurring schedule.
-   **Calendar View:** Visualize recurring transactions on a calendar for better planning.
-   **Reminders/Notifications:** Alert users about upcoming recurring transactions.