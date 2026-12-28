# Road matrix and polyline cache

**contract_version:** `"1.0.0"` · **Tables:** `road_matrix_cache`, `route_polylines`

## 1. What is cached

18 containers and 2 depots make 20 sites. That is a 20 x 20 matrix (400 elements) and 380 directed legs. Both directions are stored because Amman has many one-way roads.

## 2. The committed cache

`data/amman-road-cache.json` ships with the repository, so a new database has real road data without any key. It was built by `scripts/build-road-cache.mjs` from the public OSRM server over OpenStreetMap data (ODbL, attribution shown on the map). OSRM and ORS both route over OpenStreetMap, but their numbers are not identical. Each row records its `source`.

The speeds are free-flow car speeds. They do not include Amman traffic or truck limits.

## 3. Refresh with OpenRouteService

`npm run routes:precache` rebuilds the cache with `ORS_API_KEY`.

| Call | Needed | Free limit | Share |
| :--- | :-: | :-: | :-: |
| Matrix V2 | 1 request, 400 elements | 500 per day, 3,500 elements | 0.2% of requests |
| Directions V2 | 380 requests | 2,000 per day, 40 per min | 19% of the day |

One Directions call every 1.8 s is 33.3 per minute, so a full run takes about 11.4 min. A run that stops part way skips the legs it already has.

## 4. During live use

- A leg that is missing from the cache is requested from Directions after an ORS solve, and saved for next time.
- `CACHED_2OPT` uses only saved legs. It never calls the network.
- A leg that is still missing is marked `DEGRADED_GEOMETRY`. Straight lines are never drawn as if they were roads.
- Moving a container's coordinates needs a cache rebuild.
