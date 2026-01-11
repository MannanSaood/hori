import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/client';

const useFirestoreDocument = (collectionName, documentId, fallback = null) => {
  const [data, setData] = useState(fallback);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!collectionName || !documentId) return () => {};

    const docRef = doc(db, collectionName, documentId);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({ id: snapshot.id, ...snapshot.data() });
        } else {
          setData(fallback);
        }
        setLoading(false);
      },
      (firestoreError) => {
        console.error(`Failed to load document ${collectionName}/${documentId}`, firestoreError);
        setData(fallback);
        setError(firestoreError);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [collectionName, documentId, fallback]);

  return { data, loading, error };
};

export default useFirestoreDocument;

