import { useNavigate } from 'react-router-dom';
import { useRepos } from '@/db/hooks';
import type { StartSessionInput } from '@/db/repositories';

/** Avvia (o riprende) una sessione e apre la schermata della sessione. */
export function useStartSession() {
  const repos = useRepos();
  const navigate = useNavigate();
  return async (input: StartSessionInput = {}) => {
    await repos.sessions.start(input);
    navigate('/sessione');
  };
}
