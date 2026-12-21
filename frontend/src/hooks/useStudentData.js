import useAsync from "./useAsync";
import { admissionApi } from "../services/endpoints";

// All batches (open and full) + the logged-in student's own applications
export default function useStudentData() {
    const state = useAsync(
        () => Promise.all([admissionApi.openBatches(), admissionApi.mine()]),
        []
    );

    const [batches, applications] = state.data || [[], []];

    return {
        loading: state.loading && !state.data,
        error: state.error && !state.data ? state.error : "",
        reload: state.reload,
        // every batch, open ones first; full/closed ones have admissionOpen === false
        batches,
        // only the batches a student can currently apply to
        openBatches: batches.filter((b) => b.admissionOpen),
        applications
    };
}
