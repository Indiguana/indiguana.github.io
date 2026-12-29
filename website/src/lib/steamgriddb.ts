const apiKey = import.meta.env.STEAMGRIDDB_API_KEY;

interface SgdbSearchResult {
	id: number;
	name: string;
}

interface SgdbArt {
	url: string;
}

let warnedMissingKey = false;

/** Tall 2:3 box art, for the grid cards. */
export function fetchCoverUrl(title: string): Promise<string | null> {
	return fetchArtUrl(title, "grids", "600x900");
}

/** Wide art, for the currently-playing banner. */
export function fetchHeroUrl(title: string): Promise<string | null> {
	return fetchArtUrl(title, "heroes", "3840x1240,1920x620");
}

async function fetchArtUrl(title: string, kind: "grids" | "heroes", dimensions: string): Promise<string | null> {
	if (!title) return null;
	if (!apiKey) {
		if (!warnedMissingKey) {
			console.warn("STEAMGRIDDB_API_KEY is not set — skipping cover art lookups.");
			warnedMissingKey = true;
		}
		return null;
	}
	try {
		const searchRes = await fetch(`https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent(title)}`, {
			headers: { Authorization: `Bearer ${apiKey}` },
		});
		if (!searchRes.ok) {
			console.warn(`SteamGridDB search failed for "${title}": ${searchRes.status}`);
			return null;
		}
		const searchJson = await searchRes.json();
		const results: SgdbSearchResult[] = searchJson.data ?? [];
		if (results.length === 0) {
			console.warn(`SteamGridDB found no games for "${title}"`);
			return null;
		}
		const gameId = results[0].id;

		const artRes = await fetch(`https://www.steamgriddb.com/api/v2/${kind}/game/${gameId}?dimensions=${dimensions}&limit=1`, {
			headers: { Authorization: `Bearer ${apiKey}` },
		});
		if (!artRes.ok) {
			console.warn(`SteamGridDB ${kind} lookup failed for "${title}": ${artRes.status}`);
			return null;
		}
		const artJson = await artRes.json();
		const art: SgdbArt[] = artJson.data ?? [];
		return art[0]?.url ?? null;
	} catch (err) {
		console.warn(`SteamGridDB lookup errored for "${title}":`, err);
		return null;
	}
}
