import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../services/api";

// Loads data with an async function and exposes { data, loading, error, reload }.
//  - re-runs when `deps` change or reload() is called
//  - keeps the previous data visible while reloading
//  - ignores results of outdated requests
export default function useAsync(asyncFn, deps = []) {
    const fnRef = useRef(asyncFn);
    const [tick, setTick] = useState(0);
    const [result, setResult] = useState({ key: null, data: null, error: "" });

    useEffect(() => {
        fnRef.current = asyncFn;
    });

    const key = `${tick}|${JSON.stringify(deps)}`;

    useEffect(() => {
        let cancelled = false;

        Promise.resolve()
            .then(() => fnRef.current())
            .then((data) => {
                if (!cancelled) setResult({ key, data, error: "" });
            })
            .catch((err) => {
                if (!cancelled) {
                    setResult((prev) => ({ key, data: prev.data, error: getErrorMessage(err, err?.message) }));
                }
            });

        return () => {
            cancelled = true;
        };
    }, [key]);

    const reload = useCallback(() => setTick((t) => t + 1), []);

    return {
        data: result.data,
        error: result.key === key ? result.error : "",
        loading: result.key !== key,
        reload
    };
}
