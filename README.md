# OmniDesk Widget & Hub
Electron + React + TypeScript + Vite + Recharts + systeminformation.

    npm install
    npm run dev      # hub + live reload
    npm run build    # dist installer (NSIS) + portable .exe in /release

Market prices: set an API URL in Settings (JSON like {"usd":95000,"gold18":4300000}, values in Toman).
Without it, the app shows cached or demo data. Weather uses Open-Meteo (no key).
