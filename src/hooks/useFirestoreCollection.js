import { useEffect, useMemo, useState, useRef } from 'react';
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

  // Store fallback in ref to access inside effect without triggering it
  const fallbackRef = useRef(fallback);
  useEffect(() => { fallbackRef.current = fallback; }, [fallback]);

  useEffect(() => {
    if (!collectionName) {
      setLoading(false);
      return () => { };
    }

    setLoading(true);
    setError(null);

    // We use the options object directly, but trust optionsKey to carry the semantic changes
    const q = buildQuery(collectionName, options);

    let fallbackUnsubscribe = null;

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          setData([]);
        } else {
          const fetchedData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          setData(fetchedData);
        }
        setLoading(false);
      },
      (firestoreError) => {
        // ... (Error handling logic unchanged, just swapping memoisedFallback with fallbackRef.current if needed)
        // Actually, to minimize code changes in this replace block, I'll copy the logic but use fallbackRef.current

        if (firestoreError.code === 'failed-precondition' && firestoreError.message?.includes('index')) {
          // ... (Index logic)
          console.warn(`[useFirestoreCollection] Index required for ${collectionName}. Creating fallback query without orderBy...`);
          const fallbackOptions = { ...options };
          delete fallbackOptions.orderBy;

          if (fallbackOptions.where) {
            const fallbackQuery = buildQuery(collectionName, fallbackOptions);
            fallbackUnsubscribe = onSnapshot(fallbackQuery, (snapshot) => {
              if (snapshot.empty) setData([]);
              else {
                let fetchedData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                if (options.orderBy && options.orderBy[0]) {
                  const [field, direction = 'asc'] = options.orderBy;
                  fetchedData.sort((a, b) => {
                    const aVal = a[field] || '';
                    const bVal = b[field] || '';
                    return direction === 'desc'
                      ? (aVal > bVal ? -1 : 1)
                      : (aVal > bVal ? 1 : -1);
                  });
                }
                setData(fetchedData);
              }
              setLoading(false);
            }, (fbError) => {
              setData(fallbackRef.current);
              setError(firestoreError);
              setLoading(false);
            });
            return;
          }
        }

        console.error(`Failed to load collection "${collectionName}"`, firestoreError);
        setData(fallbackRef.current);
        setError(firestoreError);
        setLoading(false);
      },
    );

    return () => {
      unsubscribe();
      if (fallbackUnsubscribe) fallbackUnsubscribe();
    };
  }, [collectionName, optionsKey]); // Removed options and fallback from deps

  // Return the fetched data directly - let the component decide on fallback
  // This ensures we always show Firebase data when available
  return { data, loading, error };
};

export default useFirestoreCollection;

