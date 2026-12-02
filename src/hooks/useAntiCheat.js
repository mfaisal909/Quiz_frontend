import { useCallback, useEffect, useRef, useState } from 'react';
import { attemptApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';

const MESSAGES = {
  'tab-switch': 'Warning! You have left the quiz screen. This activity is being monitored.',
  'window-blur': 'The examination window lost focus.',
  'fullscreen-exit': 'You exited fullscreen examination mode.',
  'fullscreen-request-denied': 'Fullscreen examination mode could not be enabled.',
  'copy-attempt': 'You attempted to copy content from the quiz.',
  'paste-attempt': 'You attempted to paste external answers into the quiz.',
  other: 'Suspicious examination activity was detected.'
};

const AUTO_EVENTS = new Set(['tab-switch', 'window-blur', 'fullscreen-exit']);

export function useAntiCheat({
  enabled,
  attemptId,
  initialViolations = 0,
  initialMaxViolations = 0,
  onAutoSubmit,
  onViolationFailure
}) {
  const [violations, setViolations] = useState(initialViolations);
  const [maxViolations, setMaxViolations] = useState(initialMaxViolations);
  const [warning, setWarning] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  const enabledRef = useRef(false);
  const finishedRef = useRef(false);
  const reportingRef = useRef(false);
  const lastAutoEventRef = useRef(0);
  const onAutoSubmitRef = useRef(onAutoSubmit);
  const onViolationFailureRef = useRef(onViolationFailure);

  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit;
    onViolationFailureRef.current = onViolationFailure;
  }, [onAutoSubmit, onViolationFailure]);

  useEffect(() => {
    setViolations(initialViolations);
  }, [initialViolations]);

  useEffect(() => {
    setMaxViolations(initialMaxViolations);
  }, [initialMaxViolations]);

  const stopMonitoring = useCallback(() => {
    enabledRef.current = false;
  }, []);

  const record = useCallback(
    async (type, details = '') => {
      if (!enabledRef.current || finishedRef.current || !attemptId) return;

      const now = Date.now();
      if (AUTO_EVENTS.has(type)) {
        if (now - lastAutoEventRef.current < 1200) return;
        lastAutoEventRef.current = now;
      }

      if (reportingRef.current) return;
      reportingRef.current = true;

      try {
        const response = await attemptApi.reportViolation(attemptId, { type, details });
        const payload = response.data?.data || {};

        if (typeof payload.violationsCount === 'number') setViolations(payload.violationsCount);
        if (typeof payload.maxViolations === 'number') setMaxViolations(payload.maxViolations);

        if (payload.autoSubmitted || payload.submitted) {
          finishedRef.current = true;
          enabledRef.current = false;
          setWarning({
            auto: true,
            type,
            message: response.data?.message || MESSAGES[type] || MESSAGES.other,
            count: payload.violationsCount ?? violations + 1,
            max: payload.maxViolations ?? maxViolations,
            resultId: payload.resultId || null
          });
          onAutoSubmitRef.current?.(payload);
          return;
        }

        setWarning({
          auto: false,
          type,
          message: MESSAGES[type] || MESSAGES.other,
          count: payload.violationsCount ?? violations + 1,
          max: payload.maxViolations ?? maxViolations,
          remaining: payload.remaining
        });
      } catch (error) {
        if (error?.response?.status === 409) {
          const payload = error.response.data?.data || {};
          finishedRef.current = true;
          enabledRef.current = false;
          setWarning({
            auto: true,
            type,
            message: error.response.data?.message || 'This attempt has already been submitted.',
            count: payload.violationsCount ?? violations,
            max: payload.maxViolations ?? maxViolations,
            resultId: payload.resultId || null
          });
          onAutoSubmitRef.current?.(payload);
        } else {
          onViolationFailureRef.current?.(getErrorMessage(error));
        }
      } finally {
        reportingRef.current = false;
      }
    },
    [attemptId, violations, maxViolations]
  );

  const requestFullscreen = useCallback(
    async ({ reportFailure = true } = {}) => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
        setIsFullscreen(true);
        return true;
      } catch {
        setIsFullscreen(Boolean(document.fullscreenElement));
        if (reportFailure) {
          await record('fullscreen-request-denied', 'The browser blocked the fullscreen request.');
        }
        return false;
      }
    },
    [record]
  );

  const dismissWarning = useCallback(() => {
    setWarning((current) => (current?.auto ? current : null));
  }, []);

  useEffect(() => {
    if (!enabled) {
      enabledRef.current = false;
      return undefined;
    }

    enabledRef.current = true;
    finishedRef.current = false;
    setIsFullscreen(Boolean(document.fullscreenElement));

    const handleVisibility = () => {
      if (document.hidden) {
        record('tab-switch', 'The quiz tab became hidden.');
      }
    };

    const handleBlur = () => {
      record('window-blur', 'The browser window lost focus.');
    };

    const handleFullscreenChange = () => {
      const fullscreen = Boolean(document.fullscreenElement);
      setIsFullscreen(fullscreen);
      if (!fullscreen) {
        record('fullscreen-exit', 'Fullscreen mode was exited.');
      }
    };

    const handleCopy = () => record('copy-attempt', 'A copy action was detected.');
    const handlePaste = () => record('paste-attempt', 'A paste action was detected.');

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
    };
  }, [enabled, record]);

  return {
    violations,
    maxViolations,
    warning,
    isFullscreen,
    record,
    requestFullscreen,
    dismissWarning,
    stopMonitoring
  };
}
