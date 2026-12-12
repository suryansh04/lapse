import { createContext } from 'react';

// Kept apart from AuthProvider.jsx so Vite hot reload works (that file exports only a component).
export const AuthContext = createContext(null);
