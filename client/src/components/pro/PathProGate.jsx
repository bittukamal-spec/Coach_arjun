import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { translations } from '../../i18n/translations';
import usePlan from '../../hooks/usePlan';
import { usePath } from '../path/pathData';
import { lockedForTrial } from '../../utils/trialLock';
import ProLockedScreen from './ProLockedScreen';

// Training-plan pages during the free trial (founder, Dec 2026): only the
// first chapter's Level 1 is open; anything else shows the Pro lock screen.
// The server refuses those steps too (POST /api/path/steps → PRO_REQUIRED).
export default function PathProGate({ children }) {
  const { chapterKey } = useParams();
  const [params] = useSearchParams();
  const level = Number(params.get('level')) || 1;
  const { locked } = usePlan();
  const { path } = usePath();
  const { language } = useAuth();
  const t = (translations[language] || translations.en).pro || translations.en.pro;
  if (locked && path && lockedForTrial(path, chapterKey, level)) {
    return <ProLockedScreen title={t.unlockChapter} line={t.unlockChapterLine} backTo="/train" />;
  }
  return children;
}
