# ProofOfWork.Tracker

## Overview

ProofOfWork.Tracker is a Flask-based web dashboard designed for monitoring Bitcoin mining statistics from multiple mining pools including CKPool (solo), ViaBTC, Braiins (SlushPool), and Kano. It uses a normalized API architecture with per-pool adapters to fetch and present raw mining data in a user-friendly dashboard with visualizations, real-time updates, and persistent user preferences. The application aims to provide comprehensive insights into mining operations, including solo mining odds, profitability analysis, best-share tracking, and real-time Bitcoin network health.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend utilizes a Single-Page Application (SPA) pattern with a server-rendered HTML page (`templates/index.html`) enhanced by vanilla JavaScript. Client-side state management is handled via `localStorage` for user preferences. Data visualization is powered by Chart.js, loaded via CDN, and an auto-refresh mechanism uses JavaScript timer-based polling. The UI features a dark theme, responsive design optimized for mobile, and interactive elements for solo mining odds and revenue calculation.

### Backend Architecture

The backend is built with the Flask microframework. A core feature is the multi-pool adapter architecture within the `pools/` package, supporting CKPool, ViaBTC, Braiins, and Kano. This system provides normalized API endpoints (`/api/pool/<pool>/summary` and `/api/pool/<pool>/user`) that return consistent JSON schemas regardless of the upstream API structure, allowing for easy integration of new pools. A legacy API proxy pattern exists for CKPool. The backend includes a data transformation layer for processing and normalizing raw data. Environment configuration is managed via environment variables (e.g., `CKPOOL_BASE_URL`).

### Key Features & Design Choices

-   **Multi-Pool Support**: Normalized API across various mining pools.
-   **Bitcoin Network Health Panel**: Displays transaction fees, pending transactions, mining difficulty trend, and estimated block reward, with dynamic summary messages and color-coded indicators.
-   **Solo Mining Odds Calculator**: Uses Poisson distribution to calculate block-finding probabilities based on user hashrate and network difficulty, with contextual summaries.
-   **Revenue & Breakeven Panel**: Provides profitability analysis based on hashrate, electricity costs, and hardware investment, with persistent user inputs.
-   **Best-Share Tracker**: Stores and visualizes historical best share progression with PostgreSQL persistence and a confetti celebration for new records.
-   **Real-time Block Information**: Displays current block height, countdown to the next block, and the last block winner.
-   **UI/UX**: Dark theme, responsive design, interactive hashrate selector, persistent user preferences via `localStorage`.

## External Dependencies

### Third-Party APIs

-   **CKPool API (`solo.ckpool.org`)**: Primary data source for CKPool mining statistics.
-   **ViaBTC API**: Data source for ViaBTC mining statistics.
-   **Braiins (SlushPool) API**: Data source for Braiins mining statistics.
-   **KanoPool API**: Data source for KanoPool mining statistics.
-   **mempool.space API**: Provides Bitcoin network data (transaction fees, mempool, difficulty adjustments, block information).
-   **CoinGecko API**: Fetches real-time BTC prices (EUR and USD).

### Python Libraries

-   **Flask**: Web framework.
-   **Requests**: HTTP client for API interactions.
-   **Gunicorn**: WSGI HTTP server for production deployment.
-   **SQLAlchemy**: ORM for database interactions (specifically for Best-Share Tracker).

### Frontend Libraries (CDN)

-   **Chart.js**: For data visualization (hashrate charts, best share sparkline).

### Storage

-   **Browser `localStorage`**: Persists user preferences (e.g., BTC address, auto-refresh settings, revenue calculator inputs).
-   **PostgreSQL**: Database for persisting Best-Share Tracker history.