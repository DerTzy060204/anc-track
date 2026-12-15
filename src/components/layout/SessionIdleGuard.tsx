import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { useAuthStore } from '../../store/authStore';

const warningAfterMs = 14 * 60 * 1000;
const logoutAfterWarningMs = 60 * 1000;

export function SessionIdleGuard() {
  const { isAuthenticated, initializeAuth, logout } = useAuthStore();
  const [warningOpen, setWarningOpen] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningRef = useRef(false);
  const scheduleWarningRef = useRef<() => void>(() => undefined);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) return;

    const clearTimers = () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (logoutTimer.current) clearTimeout(logoutTimer.current);
    };
    const logoutForInactivity = async () => {
      clearTimers();
      warningRef.current = false;
      setWarningOpen(false);
      try {
        await logout();
      } catch (error) {
        console.error('Unable to close the inactive server session.', error);
      }
      navigate('/login', { replace: true });
    };
    const scheduleWarning = () => {
      if (warningRef.current) return;
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        warningRef.current = true;
        setWarningOpen(true);
        logoutTimer.current = setTimeout(() => void logoutForInactivity(), logoutAfterWarningMs);
      }, warningAfterMs);
    };
    scheduleWarningRef.current = scheduleWarning;

    const activityEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach((event) => window.addEventListener(event, scheduleWarning, { passive: true }));
    scheduleWarning();

    return () => {
      clearTimers();
      scheduleWarningRef.current = () => undefined;
      activityEvents.forEach((event) => window.removeEventListener(event, scheduleWarning));
    };
  }, [isAuthenticated, navigate, logout]);

  const staySignedIn = async () => {
    try {
      await initializeAuth();
      if (useAuthStore.getState().isAuthenticated) {
        warningRef.current = false;
        setWarningOpen(false);
        scheduleWarningRef.current();
      } else {
        navigate('/login', { replace: true });
      }
    } catch (error) {
      console.error('Unable to renew the active session.', error);
      await logout();
      navigate('/login', { replace: true });
    }
  };

  return (
    <Dialog open={warningOpen} onOpenChange={() => undefined}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Session expiring soon</DialogTitle>
          <DialogDescription>
            You will be signed out after 15 minutes of inactivity. Choose “Stay signed in” within one minute to continue.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" onClick={() => void staySignedIn()}>Stay signed in</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
