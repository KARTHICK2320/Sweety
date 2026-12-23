# Component command-line reference

Run these PowerShell commands from the project root. `code -g` opens a file in VS Code; `rg` searches source text.

| Area | Open command |
| --- | --- |
| Login page | `code -g sweety-frontend/src/pages/Login.jsx` |
| Register page | `code -g sweety-frontend/src/pages/Register.jsx` |
| Readings dashboard | `code -g sweety-frontend/src/pages/Readings.jsx` |
| Reports page | `code -g sweety-frontend/src/pages/Reports.jsx` |
| 404 page | `code -g sweety-frontend/src/pages/NotFound.jsx` |
| Reading progress panel | `code -g sweety-frontend/src/components/ReadingProgress.jsx` |
| Time-slot reading card | `code -g sweety-frontend/src/components/ReadingCard.jsx` |
| Add/edit reading form | `code -g sweety-frontend/src/components/ReadingForm.jsx` |
| Report statistics card | `code -g sweety-frontend/src/components/ReportCard.jsx` |
| Dashboard summary and quick reports | `code -g sweety-frontend/src/components/DashboardSummary.jsx` |
| Recent readings | `code -g sweety-frontend/src/components/RecentReadings.jsx` |
| Monthly progress | `code -g sweety-frontend/src/components/MonthlyProgress.jsx` |
| Shared application layout/navigation | `code -g sweety-frontend/src/layouts/AppLayout.jsx` |
| Reading storage and CRUD behavior | `code -g sweety-frontend/src/hooks/useReadings.js` |
| Theme behavior | `code -g sweety-frontend/src/hooks/ThemeContext.jsx` |
| Mock data, validation, report calculations | `code -g sweety-frontend/src/data/mockReadings.js` |
| Design tokens | `code -g sweety-frontend/src/styles/tokens.css` |
| Component and responsive styles | `code -g sweety-frontend/src/styles/global.css` |

To find the styling for the screenshot's tracker panel:

```powershell
rg -n "reading-progress" sweety-frontend/src/styles/global.css
```
