import { create } from 'zustand';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

interface Profile {
  full_name: string;
  role: 'admin' | 'leader' | 'collaborator';
  team_id?: string;
  avatar_url?: string;
  is_active: boolean;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  init: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  loading: true,
  initialized: false,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  init: () => {
    onAuthStateChanged(auth, (user) => {
      set({ user, loading: !user, initialized: true });
      if (user) {
        const path = `profiles/${user.uid}`;
        onSnapshot(doc(db, 'profiles', user.uid), (doc) => {
          if (doc.exists()) {
            set({ profile: doc.data() as Profile, loading: false });
          } else {
            set({ profile: null, loading: false });
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, path);
        });
      } else {
        set({ profile: null, loading: false });
      }
    });
  },
}));
