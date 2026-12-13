let nextTemporaryId = -1;
/** Negative IDs cannot collide with persisted database IDs. */
export function temporaryId() {
	return nextTemporaryId--;
}
