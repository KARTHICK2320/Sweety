import { useEffect } from 'react';

export default function usePageTitle(pageTitle) {
  useEffect(() => {
    document.title = `${pageTitle} | Sweety Blood Glucose Tracker`;
  }, [pageTitle]);
}
