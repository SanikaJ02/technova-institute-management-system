import useAsync from "./useAsync";
import { batchApi, facultyApi, studentApi } from "../services/endpoints";
import { indexById } from "../utils/ids";

// Students, faculty and batches are referenced by id all over the system
// (student -> batch, batch -> faculty, ...). This loads all three once and
// returns id -> record maps so pages can show names instead of raw ids.
export default function useLookups() {
    const state = useAsync(
        () => Promise.all([studentApi.list(), facultyApi.list(), batchApi.list()]),
        []
    );

    const [students, faculty, batches] = state.data || [[], [], []];

    return {
        loading: state.loading && !state.data,
        error: state.error,
        reload: state.reload,
        students,
        faculty,
        batches,
        studentMap: indexById(students),
        facultyMap: indexById(faculty),
        batchMap: indexById(batches)
    };
}
