# Component command-line reference

Run these PowerShell commands from the project root. `code -g` opens a file in VS Code; `rg` searches source text.

| Area | Open command |
| --- | --- |
| Login page | `code -g src/pages/Login.jsx` |
| Register page | `code -g src/pages/Register.jsx` |
| Readings dashboard | `code -g src/pages/Readings.jsx` |
| Reports page | `code -g src/pages/Reports.jsx` |
| 404 page | `code -g src/pages/NotFound.jsx` |
| Reading progress panel | `code -g src/components/ReadingProgress.jsx` |
| Time-slot reading card | `code -g src/components/ReadingCard.jsx` |
| Add/edit reading form | `code -g src/components/ReadingForm.jsx` |
| Report statistics card | `code -g src/components/ReportCard.jsx` |
| Dashboard summary and quick reports | `code -g src/components/DashboardSummary.jsx` |
| Recent readings | `code -g src/components/RecentReadings.jsx` |
| Monthly progress | `code -g src/components/MonthlyProgress.jsx` |
| Shared application layout/navigation | `code -g src/layouts/AppLayout.jsx` |
| Reading storage and CRUD behavior | `code -g src/hooks/useReadings.js` |
| Theme behavior | `code -g src/hooks/ThemeContext.jsx` |
| Mock data, validation, report calculations | `code -g src/data/mockReadings.js` |
| Design tokens | `code -g src/styles/tokens.css` |
| Component and responsive styles | `code -g src/styles/global.css` |

To find the styling for the screenshot's tracker panel:

```powershell
rg -n "reading-progress" src/styles/global.css
```
