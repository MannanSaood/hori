import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase/client';

const buildQuery = (collectionName, options = {}) => {
  let ref = collection(db, collectionName);

  // Apply where clauses first (required for composite indexes)
  if (options.where) {
    const whereArgs = Array.isArray(options.where[0])
      ? options.where
      : [options.where];
    whereArgs.forEach((args) => {
      ref = query(ref, where(...args));
    });
  }

  // Then apply orderBy
  if (options.orderBy) {
    const orderArgs = Array.isArray(options.orderBy[0])
      ? options.orderBy
      : [options.orderBy];
    orderArgs.forEach((args) => {
      ref = query(ref, orderBy(...args));
    });
  }

  return ref;
};

const useFirestoreCollection = (collectionName, fallback = [], options = {}) => {
  const [data, setData] = useState([]); // Start with empty array, not fallback
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const memoisedFallback = useMemo(() => fallback, [fallback]);

  // Create a stable key for options to track changes
  // This ensures the effect re-runs when query parameters change
  const optionsKey = useMemo(() => {
    if (!options || Object.keys(options).length === 0) return '';
    const whereKey = options.where ? `${options.where[0]}_${options.where[1]}_${options.where[2]}` : '';
    const orderByKey = options.orderBy ? `${options.orderBy[0]}_${options.orderBy[1]}` : '';
    return `${whereKey}_${orderByKey}`;
  }, [options]);

  useEffect(() => {
    if (!collectionName) {
      setLoading(false);
      return () => {};
    }

    setLoading(true);
    setError(null);
    
    const q = buildQuery(collectionName, options);
    
    let fallbackUnsubscribe = null;
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          // Use empty array instead of fallback when query returns empty
          // This allows us to distinguish between "no data" and "loading"
          setData([]);
        } else {
          const fetchedData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          setData(fetchedData);
        }
        setLoading(false);
      },
      (firestoreError) => {
        // Check if this is an index error
        if (firestoreError.code === 'failed-precondition' && firestoreError.message?.includes('index')) {
          console.warn(`[useFirestoreCollection] Index required for ${collectionName}. Creating fallback query without orderBy...`);
          
          // Try querying without orderBy as a fallback
          const fallbackOptions = { ...options };
          delete fallbackOptions.orderBy;
          
          if (fallbackOptions.where) {
            const fallbackQuery = buildQuery(collectionName, fallbackOptions);
            
            fallbackUnsubscribe = onSnapshot(
              fallbackQuery,
              (snapshot) => {
                if (snapshot.empty) {
                  setData([]);
                } else {
                  // Sort client-side if we have orderBy in original options
                  let fetchedData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                  
                  if (options.orderBy && options.orderBy[0]) {
                    const [field, direction = 'asc'] = options.orderBy;
                    fetchedData.sort((a, b) => {
                      const aVal = a[field] || '';
                      const bVal = b[field] || '';
                      const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
                      return direction === 'desc' ? -comparison : comparison;
                    });
                  }
                  
                  setData(fetchedData);
                }
                setLoading(false);
              },
              (fallbackError) => {
                console.error(`Failed to load collection "${collectionName}" even with fallback query`, fallbackError);
                setData(memoisedFallback);
                setError(firestoreError); // Keep original error for reference
                setLoading(false);
              },
            );
            
            return; // Don't set error state, fallback query is running
          }
        }
        
        console.error(`Failed to load collection "${collectionName}"`, firestoreError);
        console.error('Query options:', options);
        
        // Show helpful message for index errors
        if (firestoreError.code === 'failed-precondition' && firestoreError.message?.includes('index')) {
          console.error(
            '\n⚠️ FIREBASE INDEX REQUIRED\n',
            'Please create the required composite index in Firebase Console.\n',
            'The error message above contains a direct link to create it.\n',
            'Or go to: https://console.firebase.google.com/project/hori-c4823/firestore/indexes\n',
          );
        }
        
        setData(memoisedFallback);
        setError(firestoreError);
        setLoading(false);
      },
    );

    return () => {
      unsubscribe();
      if (fallbackUnsubscribe) {
        fallbackUnsubscribe();
      }
    };
  }, [collectionName, memoisedFallback, options, optionsKey]);

  // Return the fetched data directly - let the component decide on fallback
  // This ensures we always show Firebase data when available
  return { data, loading, error };
};

export default useFirestoreCollection;

