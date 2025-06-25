
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Header } from '@/components/layout/Header';
import { DesignGrid } from '@/components/library/DesignGrid';
import { EmptyLibrary } from '@/components/library/EmptyLibrary';

export interface Design {
  id: string;
  prompt: string;
  assetUrl: string;
  placements: string[];
  mockups: Array<{placement: string, url: string}>;
  createdAt: any;
}

const Library = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [designs, setDesigns] = useState<Design[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
      if (!user) {
        navigate('/auth');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'designs'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const designsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Design[];
      
      setDesigns(designsData);
    });

    return () => unsubscribe();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-4">
              Your Design Library
            </h1>
            <p className="text-xl text-gray-300">
              All your created designs in one place
            </p>
          </div>

          {designs.length > 0 ? (
            <DesignGrid designs={designs} />
          ) : (
            <EmptyLibrary onCreateNew={() => navigate('/design')} />
          )}
        </div>
      </div>
    </div>
  );
};

export default Library;
