import { useEffect, useState } from 'react';
import { startInstallPromptCapture, getInstallPrompt, onInstallPromptChange, clearInstallPrompt } from '../utils/installPrompt';

// The saved install prompt (or null) — re-renders when Chrome offers it.
export default function useInstallPrompt() {
  const [prompt, setPrompt] = useState(() => { startInstallPromptCapture(); return getInstallPrompt(); });
  useEffect(() => onInstallPromptChange(setPrompt), []);
  return [prompt, clearInstallPrompt];
}
