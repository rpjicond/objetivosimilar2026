import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';

const ADMIN_EMAILS = [
  'juremadireito27@gmail.com',
  'ronaldopaulino32@hotmail.com',
  'comercial@objetivosimilar.com',
  'comercial@objetivosimilar.pt',
  'geral@objetivosimilar.pt',
  'ronaldojiconda@gmail.com'
].map(email => email.trim().toLowerCase());

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u?.email) {
        const normalizedUserEmail = u.email.trim().toLowerCase();
        const isUserAdmin = ADMIN_EMAILS.some(adminEmail => 
          adminEmail.trim().toLowerCase() === normalizedUserEmail
        );
        setIsAdmin(isUserAdmin);
        console.log(`Auth check: ${normalizedUserEmail} -> Admin: ${isUserAdmin}`);
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { user, loading, isAdmin };
}
